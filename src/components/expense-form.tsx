"use client";

import { categories, type Category } from "@/lib/categories";
import { Button } from "@/components/ui/button";
import { Field, Input, Label, Select, Textarea } from "@/components/ui/form";
import { toDateInputValue } from "@/lib/utils";

export type ExpenseFormState = {
  merchant: string;
  amount: string;
  date: string;
  category: Category;
  notes: string;
};

type ExpenseFormProps = {
  value: ExpenseFormState;
  onChange: (value: ExpenseFormState) => void;
  onSubmit: () => void;
  submitLabel: string;
  isSubmitting?: boolean;
  disabled?: boolean;
};

export const emptyExpenseForm: ExpenseFormState = {
  merchant: "",
  amount: "",
  date: toDateInputValue(),
  category: "Other",
  notes: ""
};

export function ExpenseForm({
  value,
  onChange,
  onSubmit,
  submitLabel,
  isSubmitting = false,
  disabled = false
}: ExpenseFormProps) {
  function update<K extends keyof ExpenseFormState>(
    key: K,
    nextValue: ExpenseFormState[K]
  ) {
    onChange({ ...value, [key]: nextValue });
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <Field>
        <Label htmlFor="merchant">Merchant</Label>
        <Input
          id="merchant"
          value={value.merchant}
          onChange={(event) => update("merchant", event.target.value)}
          placeholder="Corner Market"
          required
          disabled={disabled}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <Label htmlFor="amount">Amount</Label>
          <Input
            id="amount"
            type="number"
            min="0.01"
            step="0.01"
            value={value.amount}
            onChange={(event) => update("amount", event.target.value)}
            placeholder="24.50"
            required
            disabled={disabled}
          />
        </Field>
        <Field>
          <Label htmlFor="date">Date</Label>
          <Input
            id="date"
            type="date"
            value={value.date}
            onChange={(event) => update("date", event.target.value)}
            required
            disabled={disabled}
          />
        </Field>
      </div>

      <Field>
        <Label htmlFor="category">Category</Label>
        <Select
          id="category"
          value={value.category}
          onChange={(event) => update("category", event.target.value as Category)}
          disabled={disabled}
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </Select>
      </Field>

      <Field>
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={value.notes}
          onChange={(event) => update("notes", event.target.value)}
          placeholder="Optional context"
          disabled={disabled}
        />
      </Field>

      <Button type="submit" disabled={disabled || isSubmitting}>
        {isSubmitting ? "Saving..." : submitLabel}
      </Button>
    </form>
  );
}
