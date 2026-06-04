import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import type { Expense } from "@/types/expense";

function startOfWeek(date: Date) {
  const result = new Date(date);
  const day = result.getDay();
  const diff = result.getDate() - day;
  result.setDate(diff);
  result.setHours(0, 0, 0, 0);
  return result;
}

function dateOnly(date: Date) {
  return date.toISOString().slice(0, 10);
}

export async function GET() {
  const { supabase, user, response } = await requireUser();
  if (response) return response;

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const weekStart = startOfWeek(now);

  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .eq("user_id", user.id)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const expenses = (data ?? []) as Expense[];
  const totalThisMonth = expenses
    .filter((expense) => expense.date >= dateOnly(monthStart))
    .reduce((sum, expense) => sum + Number(expense.amount), 0);
  const totalThisWeek = expenses
    .filter((expense) => expense.date >= dateOnly(weekStart))
    .reduce((sum, expense) => sum + Number(expense.amount), 0);

  const spendingByCategory = expenses.reduce<Record<string, number>>((acc, expense) => {
    acc[expense.category] = (acc[expense.category] || 0) + Number(expense.amount);
    return acc;
  }, {});

  return NextResponse.json({
    totalThisMonth,
    totalThisWeek,
    spendingByCategory,
    recentExpenses: expenses.slice(0, 8)
  });
}
