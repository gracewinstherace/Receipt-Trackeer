import type { Category } from "@/lib/categories";

export type ExpenseSource = "manual" | "receipt";

export type Expense = {
  id: string;
  user_id: string;
  merchant: string;
  amount: number;
  date: string;
  category: Category;
  notes: string | null;
  receipt_image_url: string | null;
  source: ExpenseSource;
  created_at: string;
  updated_at: string;
};

export type ReceiptParseResult = {
  merchant: string | null;
  date: string | null;
  amount: number | null;
  category: Category;
  notes: string | null;
};

export type ReceiptParse = {
  id: string;
  user_id: string;
  image_url: string;
  raw_response: unknown;
  extracted_merchant: string | null;
  extracted_amount: number | null;
  extracted_date: string | null;
  extracted_category: Category;
  extracted_notes: string | null;
  created_at: string;
};
