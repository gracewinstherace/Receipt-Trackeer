import { z } from "zod";
import { categories } from "@/lib/categories";

export const expensePayloadSchema = z.object({
  merchant: z.string().trim().min(1, "Merchant is required").max(120),
  amount: z.coerce.number().positive("Amount must be greater than zero"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  category: z.enum(categories),
  notes: z.string().trim().max(500).nullable().optional(),
  receipt_image_url: z.string().url().nullable().optional(),
  source: z.enum(["manual", "receipt"]).default("manual")
});

export const expensePatchSchema = expensePayloadSchema.partial();

export const receiptParseSchema = z.object({
  merchant: z.string().trim().nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  amount: z.number().positive().nullable(),
  category: z.enum(categories).catch("Other"),
  notes: z.string().trim().max(200).nullable()
});
