import { randomUUID } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxBytes = 8 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const { supabase, user, response } = await requireUser();
  if (response) return response;

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("receipt");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Receipt image is required." }, { status: 400 });
  }

  if (!allowedTypes.has(file.type)) {
    return NextResponse.json(
      { error: "Upload a JPEG, PNG, or WebP receipt image." },
      { status: 400 }
    );
  }

  if (file.size > maxBytes) {
    return NextResponse.json(
      { error: "Receipt image must be 8MB or smaller." },
      { status: 400 }
    );
  }

  const bucket = process.env.SUPABASE_RECEIPTS_BUCKET || "receipts";
  const extension = file.type.split("/")[1] || "jpg";
  const path = `${user.id}/${randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);

  return NextResponse.json({
    imagePath: path,
    imageUrl: data.publicUrl,
    contentType: file.type
  });
}
