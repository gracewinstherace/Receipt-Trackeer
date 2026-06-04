"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Label } from "@/components/ui/form";
import { ExpenseForm, emptyExpenseForm, type ExpenseFormState } from "@/components/expense-form";
import { StatusMessage } from "@/components/status-message";
import { handleUnauthorized } from "@/lib/client-auth";
import type { ReceiptParseResult } from "@/types/expense";

type UploadedReceipt = {
  imagePath: string;
  imageUrl: string;
  contentType: string;
};

function formFromParse(result: ReceiptParseResult): ExpenseFormState {
  return {
    merchant: result.merchant || "",
    amount: result.amount ? String(result.amount) : "",
    date: result.date || emptyExpenseForm.date,
    category: result.category || "Other",
    notes: result.notes || ""
  };
}

export default function ReceiptUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [uploaded, setUploaded] = useState<UploadedReceipt | null>(null);
  const [form, setForm] = useState<ExpenseFormState>(emptyExpenseForm);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  async function uploadAndParse() {
    if (!file) return;
    setError(null);
    setNotice(null);
    setIsUploading(true);

    const formData = new FormData();
    formData.append("receipt", file);

    const uploadResponse = await fetch("/api/receipts/upload", {
      method: "POST",
      body: formData
    });
    const uploadJson = await uploadResponse.json();
    setIsUploading(false);

    if (handleUnauthorized(uploadResponse, router)) {
      return;
    }

    if (!uploadResponse.ok) {
      setError(uploadJson.error || "Could not upload receipt.");
      return;
    }

    setUploaded(uploadJson);
    setIsParsing(true);
    const parseResponse = await fetch("/api/receipts/parse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(uploadJson)
    });
    const parseJson = await parseResponse.json();
    setIsParsing(false);

    if (handleUnauthorized(parseResponse, router)) {
      return;
    }

    if (!parseResponse.ok) {
      setError(parseJson.error || "Could not parse receipt.");
      setNotice(
        parseJson.fallback ||
          "The receipt image was uploaded. Fill in the expense form manually and save it."
      );
      return;
    }

    setForm(formFromParse(parseJson.extracted));
    setNotice(
      parseJson.warning ||
        "Review the extracted fields, edit anything that looks off, then save."
    );
  }

  async function saveExpense() {
    setIsSaving(true);
    setError(null);
    const response = await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        amount: Number(form.amount),
        notes: form.notes || null,
        receipt_image_url: uploaded?.imageUrl || null,
        source: "receipt"
      })
    });
    const json = await response.json();
    setIsSaving(false);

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
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Upload receipt</CardTitle>
          <p className="text-sm text-muted-foreground">
            Preview the image before sending it for server-side parsing.
          </p>
        </CardHeader>
        <CardContent className="grid gap-4">
          {error ? <StatusMessage type="error">{error}</StatusMessage> : null}
          {notice ? <StatusMessage>{notice}</StatusMessage> : null}

          <Field>
            <Label htmlFor="receipt">Receipt image</Label>
            <Input
              id="receipt"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => {
                setFile(event.target.files?.[0] || null);
                setUploaded(null);
                setNotice(null);
                setError(null);
              }}
            />
          </Field>

          {previewUrl ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-white">
              <img
                src={previewUrl}
                alt="Receipt preview"
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-lg border border-dashed border-border bg-white text-muted-foreground">
              <div className="grid justify-items-center gap-2 text-sm">
                <UploadCloud size={28} aria-hidden="true" />
                Select a receipt image
              </div>
            </div>
          )}

          <Button onClick={uploadAndParse} disabled={!file || isUploading || isParsing}>
            {isUploading ? "Uploading..." : isParsing ? "Parsing..." : "Upload and parse"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Confirm expense</CardTitle>
          <p className="text-sm text-muted-foreground">
            The parsed fields stay editable before saving.
          </p>
        </CardHeader>
        <CardContent>
          <ExpenseForm
            value={form}
            onChange={setForm}
            onSubmit={saveExpense}
            submitLabel="Confirm expense"
            isSubmitting={isSaving}
            disabled={!uploaded}
          />
        </CardContent>
      </Card>
    </div>
  );
}
