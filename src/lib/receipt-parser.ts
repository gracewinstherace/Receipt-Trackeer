import OpenAI from "openai";
import { receiptParseSchema } from "@/lib/validators";
import type { ReceiptParseResult } from "@/types/expense";

const prompt = `Extract expense data from this receipt image.
Use the final total paid as amount. If the receipt has multiple totals, prefer the amount actually paid.
Use dates in YYYY-MM-DD format. If unsure, use null for that field and category "Other".
Notes should be short and useful, such as payment method, tax/tip context, or "multiple items".`;

const receiptJsonSchema = {
  name: "receipt_parse",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      merchant: { type: ["string", "null"] },
      date: {
        type: ["string", "null"],
        pattern: "^\\d{4}-\\d{2}-\\d{2}$"
      },
      amount: {
        type: ["number", "null"],
        exclusiveMinimum: 0
      },
      category: {
        type: "string",
        enum: [
          "Food",
          "Coffee",
          "Groceries",
          "Transport",
          "School",
          "Subscriptions",
          "Shopping",
          "Other"
        ]
      },
      notes: { type: ["string", "null"], maxLength: 200 }
    },
    required: ["merchant", "date", "amount", "category", "notes"]
  }
} as const;

export function isReceiptParsingConfigured() {
  const apiKey = process.env.OPENAI_API_KEY;
  return Boolean(apiKey && apiKey !== "your-openai-api-key");
}

export async function parseReceiptImage(dataUrl: string): Promise<{
  extracted: ReceiptParseResult;
  raw: unknown;
}> {
  if (!isReceiptParsingConfigured()) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_RECEIPT_MODEL || "gpt-4o-mini",
    response_format: {
      type: "json_schema",
      json_schema: receiptJsonSchema
    },
    temperature: 0,
    messages: [
      {
        role: "system",
        content:
          "You are a receipt OCR parser. Extract only what is visible on the receipt image."
      },
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          {
            type: "image_url",
            image_url: { url: dataUrl }
          }
        ]
      }
    ]
  });

  const content = completion.choices[0]?.message.content;
  if (!content) {
    throw new Error("The receipt parser returned an empty response.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("The receipt parser returned invalid JSON.");
  }

  const extracted = receiptParseSchema.parse(parsed);
  return { extracted, raw: parsed };
}

export function bufferToDataUrl(buffer: ArrayBuffer, contentType: string) {
  const base64 = Buffer.from(buffer).toString("base64");
  return `data:${contentType};base64,${base64}`;
}
