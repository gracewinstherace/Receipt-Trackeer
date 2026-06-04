"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Plus, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusMessage } from "@/components/status-message";
import { categories } from "@/lib/categories";
import { handleUnauthorized } from "@/lib/client-auth";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Expense } from "@/types/expense";
import { useRouter } from "next/navigation";

type DashboardData = {
  totalThisMonth: number;
  totalThisWeek: number;
  spendingByCategory: Record<string, number>;
  recentExpenses: Expense[];
};

const categoryColors: Record<string, string> = {
  Food: "#0f766e",
  Coffee: "#b45309",
  Groceries: "#16a34a",
  Transport: "#2563eb",
  School: "#7c3aed",
  Subscriptions: "#db2777",
  Shopping: "#ea580c",
  Other: "#64748b"
};

function DonutChart({
  spendingByCategory
}: {
  spendingByCategory: Record<string, number>;
}) {
  const entries = categories
    .map((category) => ({
      category,
      value: Number(spendingByCategory[category] || 0),
      color: categoryColors[category]
    }))
    .filter((entry) => entry.value > 0)
    .sort((a, b) => b.value - a.value);

  const total = entries.reduce((sum, entry) => sum + entry.value, 0);
  const radius = 76;
  const circumference = 2 * Math.PI * radius;
  const segments = entries.reduce<
    Array<(typeof entries)[number] & { dash: number; offset: number }>
  >((acc, entry) => {
    const offset = acc.reduce((sum, segment) => sum + segment.dash, 0);
    const dash = (entry.value / total) * circumference;
    return [...acc, { ...entry, dash, offset }];
  }, []);

  if (total <= 0) {
    return (
      <div className="grid gap-4 md:grid-cols-[220px_1fr] md:items-center">
        <div className="relative mx-auto flex h-56 w-56 items-center justify-center rounded-full bg-slate-100">
          <div className="flex h-32 w-32 items-center justify-center rounded-full bg-white text-center shadow-sm">
            <div>
              <p className="text-xs text-muted-foreground">Total spent</p>
              <p className="text-xl font-semibold">{formatCurrency(0)}</p>
            </div>
          </div>
        </div>
        <StatusMessage>No category spending yet.</StatusMessage>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-[220px_1fr] md:items-center">
      <div className="relative mx-auto h-56 w-56">
        <svg viewBox="0 0 220 220" className="h-full w-full -rotate-90" role="img">
          <title>Total spending by category</title>
          <circle
            cx="110"
            cy="110"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="28"
          />
          {segments.map((entry) => (
              <circle
                key={entry.category}
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke={entry.color}
                strokeWidth="28"
                strokeDasharray={`${entry.dash} ${circumference - entry.dash}`}
                strokeDashoffset={-entry.offset}
                strokeLinecap="round"
              />
          ))}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-center">
          <div>
            <p className="text-xs text-muted-foreground">Total spent</p>
            <p className="text-2xl font-semibold">{formatCurrency(total)}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-3">
        {entries.slice(0, 5).map((entry) => (
          <div key={entry.category} className="grid gap-1">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="truncate">{entry.category}</span>
              </span>
              <span className="font-medium">{formatCurrency(entry.value)}</span>
            </div>
            <p className="pl-5 text-xs text-muted-foreground">
              {Math.round((entry.value / total) * 100)}% of total
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function loadDashboard() {
      setIsLoading(true);
      setError(null);
      const response = await fetch("/api/dashboard");
      const json = await response.json();
      setIsLoading(false);

      if (handleUnauthorized(response, router)) {
        return;
      }

      if (!response.ok) {
        setError(json.error || "Could not load dashboard.");
        return;
      }

      setData(json);
    }

    loadDashboard();
  }, [router]);

  const maxCategoryValue = useMemo(() => {
    if (!data) return 0;
    return Math.max(...Object.values(data.spendingByCategory), 0);
  }, [data]);

  if (isLoading) {
    return (
      <div className="grid gap-4">
        <div className="h-20 animate-pulse rounded-lg bg-white" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-32 animate-pulse rounded-lg bg-white" />
          <div className="h-32 animate-pulse rounded-lg bg-white" />
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            A clean view of recent spending and receipt-backed expenses.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/expenses/new">
            <Button variant="secondary">
              <Plus size={16} aria-hidden="true" />
              New expense
            </Button>
          </Link>
          <Link href="/receipts/upload">
            <Button>
              <UploadCloud size={16} aria-hidden="true" />
              Upload receipt
            </Button>
          </Link>
        </div>
      </div>

      {error ? <StatusMessage type="error">{error}</StatusMessage> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Total spent this month</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">
              {formatCurrency(data?.totalThisMonth || 0)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Total spent this week</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">
              {formatCurrency(data?.totalThisWeek || 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Total spending mix</CardTitle>
          <p className="text-sm text-muted-foreground">
            Top categories by total spending.
          </p>
        </CardHeader>
        <CardContent>
          <DonutChart spendingByCategory={data?.spendingByCategory || {}} />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Spending by category</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            {categories.map((category) => {
              const value = data?.spendingByCategory[category] || 0;
              const width = maxCategoryValue > 0 ? `${(value / maxCategoryValue) * 100}%` : "0%";
              return (
                <div key={category} className="grid gap-1">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span>{category}</span>
                    <span className="font-medium">{formatCurrency(value)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full"
                      style={{ width, backgroundColor: categoryColors[category] }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent expenses</CardTitle>
          </CardHeader>
          <CardContent>
            {data && data.recentExpenses.length > 0 ? (
              <div className="overflow-hidden rounded-md border border-border">
                {data.recentExpenses.map((expense) => (
                  <Link
                    key={expense.id}
                    href={`/expenses/${expense.id}`}
                    className="grid gap-1 border-b border-border bg-white p-3 text-sm last:border-b-0 hover:bg-slate-50 sm:grid-cols-[1fr_auto]"
                  >
                    <div>
                      <p className="font-medium">{expense.merchant}</p>
                      <p className="text-muted-foreground">
                        {formatDate(expense.date)} · {expense.category}
                      </p>
                    </div>
                    <p className="font-semibold">{formatCurrency(Number(expense.amount))}</p>
                  </Link>
                ))}
              </div>
            ) : (
              <StatusMessage>
                No expenses yet. Add one manually or upload a receipt to get started.
              </StatusMessage>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
