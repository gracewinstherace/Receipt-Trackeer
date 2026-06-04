import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { expensePatchSchema } from "@/lib/validators";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, { params }: RouteContext) {
  const { supabase, user, response } = await requireUser();
  if (response) return response;
  const { id } = await params;

  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error) {
    return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  }

  return NextResponse.json({ expense: data });
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { supabase, user, response } = await requireUser();
  if (response) return response;
  const { id } = await params;

  const json = await request.json().catch(() => null);
  const parsed = expensePatchSchema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid expense payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("expenses")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  }

  return NextResponse.json({ expense: data });
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const { supabase, user, response } = await requireUser();
  if (response) return response;
  const { id } = await params;

  const { error } = await supabase
    .from("expenses")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
