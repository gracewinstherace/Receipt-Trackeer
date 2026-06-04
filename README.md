# ReceiptBuddy

ReceiptBuddy is a small full-stack MVP for tracking personal expenses manually or from receipt images. It uses Next.js, TypeScript, Tailwind CSS, Supabase Auth/Database/Storage, and OpenAI Vision for server-side receipt parsing.

## Features

- Sign up, log in, and log out with Supabase Auth.
- Manually create, edit, delete, and view expenses.
- Upload receipt images with a client-side preview.
- Store receipt images in Supabase Storage.
- Parse receipts server-side with OpenAI Vision and strict JSON output.
- Confirm parsed receipt fields in an editable form before saving.
- Dashboard cards for spending this month, spending this week, category totals, and recent expenses.

## Required environment variables

Copy `.env.example` to `.env.local` and fill in:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
OPENAI_API_KEY=sk-your-openai-key
OPENAI_RECEIPT_MODEL=gpt-4o-mini
SUPABASE_RECEIPTS_BUCKET=receipts
```

Only `NEXT_PUBLIC_*` values are exposed to the browser. `OPENAI_API_KEY` is used only in server-side API routes.

## Local setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Useful checks:

```bash
npm run typecheck
npm run lint
```

## Supabase setup

1. Create a Supabase project.
2. In Supabase SQL Editor, run `supabase/schema.sql`.
3. Confirm the `receipts` storage bucket exists and is public.
4. In Authentication settings, configure email confirmation according to your preference.
5. Add the Supabase URL and anon key to `.env.local`.

The SQL file creates:

- `public.users`, populated from `auth.users` by trigger.
- `public.expenses`.
- `public.receipt_parses`.
- Row-level security policies so users only access their own rows.
- A `receipts` storage bucket where users upload images under their own user ID folder.

## Receipt parsing

The upload flow calls two protected server routes:

1. `POST /api/receipts/upload` accepts a JPEG, PNG, or WebP image, validates type and size, uploads it to Supabase Storage, and returns its storage path and public URL.
2. `POST /api/receipts/parse` downloads the stored image server-side, converts it to a data URL, sends it to OpenAI Vision, validates the strict JSON response, and stores the raw and extracted parse data in `receipt_parses`.

The parser asks for this shape:

```json
{
  "merchant": "string or null",
  "date": "YYYY-MM-DD or null",
  "amount": "number or null",
  "category": "Food | Coffee | Groceries | Transport | School | Subscriptions | Shopping | Other",
  "notes": "short string or null"
}
```

If parsing fails, the UI shows a helpful error and keeps the confirmation form available so the user can manually enter the expense.

## API routes

- `POST /api/expenses`
- `GET /api/expenses`
- `GET /api/expenses/[id]`
- `PATCH /api/expenses/[id]`
- `DELETE /api/expenses/[id]`
- `POST /api/receipts/upload`
- `POST /api/receipts/parse`
- `GET /api/dashboard`

All API routes require the logged-in Supabase user and scope reads/writes by `user_id`.

## Manual testing

See `tests/manual-checklist.md` for the MVP test plan.
