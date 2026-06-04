"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ExpenseForm, type ExpenseFormState } from "@/components/expense-form";
import { StatusMessage } from "@/components/status-message";
import { handleUnauthorized } from "@/lib/client-auth";
import type { Expense } from "@/types/expense";

function formFromExpense(expense: Expense): ExpenseFormState {
  return {
    merchant: expense.merchant,
    amount: String(expense.amount),
    date: expense.date,
    category: expense.category,
    notes: expense.notes || ""
  };
}

export default function ExpenseDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [expense, setExpense] = useState<Expense | null>(null);
  const [form, setForm] = useState<ExpenseFormState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    async function loadExpense() {
      setIsLoading(true);
      setError(null);
      const response = await fetch(`/api/expenses/${params.id}`);
      const json = await response.json();
      setIsLoading(false);

      if (handleUnauthorized(response, router)) {
        return;
      }

      if (!response.ok) {
        setError(json.error || "Could not load expense.");
        return;
      }

      setExpense(json.expense);
      setForm(formFromExpense(json.expense));
    }

    loadExpense();
  }, [params.id, router]);

  async function save() {
    if (!form) return;
    setIsSaving(true);
    setError(null);
    setSuccess(null);
    const response = await fetch(`/api/expenses/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        amount: Number(form.amount),
        notes: form.notes || null
      })
    });
    const json = await response.json();
    setIsSaving(false);

    if (handleUnauthorized(response, router)) {
      return;
    }

    if (!response.ok) {
      setError(json.error || "Could not update expense.");
      return;
    }

    setExpense(json.expense);
    setForm(formFromExpense(json.expense));
    setSuccess("Expense updated.");
  }

  async function deleteExpense() {
    setIsDeleting(true);
    setError(null);
    const response = await fetch(`/api/expenses/${params.id}`, {
      method: "DELETE"
    });
    const json = await response.json();
    setIsDeleting(false);

    if (handleUnauthorized(response, router)) {
      return;
    }

    if (!response.ok) {
      setError(json.error || "Could not delete expense.");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  if (isLoading) {
    return <div className="h-80 animate-pulse rounded-lg bg-white" />;
  }

  if (!form) {
    return (
      <div className="mx-auto max-w-2xl">
        <StatusMessage type="error">{error || "Expense not found."}</StatusMessage>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Expense details</CardTitle>
          <p className="text-sm text-muted-foreground">
            Edit the saved expense or delete it.
          </p>
        </CardHeader>
        <CardContent className="grid gap-4">
          {error ? <StatusMessage type="error">{error}</StatusMessage> : null}
          {success ? <StatusMessage type="success">{success}</StatusMessage> : null}
          <ExpenseForm
            value={form}
            onChange={setForm}
            onSubmit={save}
            submitLabel="Save changes"
            isSubmitting={isSaving}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <Link href="/dashboard" className="text-sm font-medium text-muted-foreground">
              Back to dashboard
            </Link>
            <Button variant="danger" onClick={deleteExpense} disabled={isDeleting}>
              <Trash2 size={16} aria-hidden="true" />
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Receipt</CardTitle>
        </CardHeader>
        <CardContent>
          {expense?.receipt_image_url ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-white">
              <img
                src={expense.receipt_image_url}
                alt="Uploaded receipt"
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <StatusMessage>No receipt image attached to this expense.</StatusMessage>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
