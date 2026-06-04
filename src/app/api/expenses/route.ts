import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { expensePayloadSchema } from "@/lib/validators";

export async function GET() {
  const { supabase, user, response } = await requireUser();
  if (response) return response;

  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .eq("user_id", user.id)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ expenses: data ?? [] });
}

export async function POST(request: NextRequest) {
  const { supabase, user, response } = await requireUser();
  if (response) return response;

  const json = await request.json().catch(() => null);
  const parsed = expensePayloadSchema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid expense payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("expenses")
    .insert({
      ...parsed.data,
      notes: parsed.data.notes || null,
      receipt_image_url: parsed.data.receipt_image_url || null,
      user_id: user.id
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ expense: data }, { status: 201 });
}
