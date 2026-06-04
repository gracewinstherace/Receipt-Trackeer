import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import {
  bufferToDataUrl,
  isReceiptParsingConfigured,
  parseReceiptImage
} from "@/lib/receipt-parser";

const parseRequestSchema = z.object({
  imagePath: z.string().min(1),
  imageUrl: z.string().url(),
  contentType: z.string().min(1).default("image/jpeg")
});

export async function POST(request: NextRequest) {
  const { supabase, user, response } = await requireUser();
  if (response) return response;

  const json = await request.json().catch(() => null);
  const parsed = parseRequestSchema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid receipt parse request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (!parsed.data.imagePath.startsWith(`${user.id}/`)) {
    return NextResponse.json({ error: "Receipt image is not accessible." }, { status: 403 });
  }

  const bucket = process.env.SUPABASE_RECEIPTS_BUCKET || "receipts";
  const { data: file, error: downloadError } = await supabase.storage
    .from(bucket)
    .download(parsed.data.imagePath);

  if (downloadError || !file) {
    return NextResponse.json(
      { error: downloadError?.message || "Could not load receipt image." },
      { status: 500 }
    );
  }

  if (!isReceiptParsingConfigured()) {
    return NextResponse.json(
      {
        error:
          "Receipt image uploaded, but AI parsing is not configured. Add a real OPENAI_API_KEY in .env.local and restart the dev server.",
        fallback: "You can still enter and save the expense manually."
      },
      { status: 503 }
    );
  }

  try {
    const dataUrl = bufferToDataUrl(await file.arrayBuffer(), parsed.data.contentType);
    const { extracted, raw } = await parseReceiptImage(dataUrl);

    const { data: receiptParse, error: insertError } = await supabase
      .from("receipt_parses")
      .insert({
        user_id: user.id,
        image_url: parsed.data.imageUrl,
        raw_response: raw,
        extracted_merchant: extracted.merchant,
        extracted_amount: extracted.amount,
        extracted_date: extracted.date,
        extracted_category: extracted.category,
        extracted_notes: extracted.notes
      })
      .select("*")
      .single();

    if (insertError) {
      return NextResponse.json({
        extracted,
        receiptParse: null,
        warning: `Receipt was parsed, but the parse log could not be saved: ${insertError.message}`
      });
    }

    return NextResponse.json({ extracted, receiptParse });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Receipt parsing failed.";
    return NextResponse.json(
      {
        error: `Could not parse this receipt. ${message}`,
        fallback: "You can still enter the expense manually."
      },
      { status: 502 }
    );
  }
}
