"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ExpenseForm, emptyExpenseForm, type ExpenseFormState } from "@/components/expense-form";
import { StatusMessage } from "@/components/status-message";
import { handleUnauthorized } from "@/lib/client-auth";

export default function NewExpensePage() {
  const [form, setForm] = useState<ExpenseFormState>(emptyExpenseForm);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  async function submit() {
    setIsSubmitting(true);
    setError(null);
    const response = await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        amount: Number(form.amount),
        notes: form.notes || null,
        source: "manual"
      })
    });
    const json = await response.json();
    setIsSubmitting(false);

    if (handleUnauthorized(response, router)) {
      return;
    }

    if (!response.ok) {
      setError(json.error || "Could not save expense.");
      return;
    }

    router.push(`/expenses/${json.expense.id}`);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">New expense</CardTitle>
          <p className="text-sm text-muted-foreground">Enter the details yourself.</p>
        </CardHeader>
        <CardContent className="grid gap-4">
          {error ? <StatusMessage type="error">{error}</StatusMessage> : null}
          <ExpenseForm
            value={form}
            onChange={setForm}
            onSubmit={submit}
            submitLabel="Save expense"
            isSubmitting={isSubmitting}
          />
        </CardContent>
      </Card>
    </div>
  );
}
