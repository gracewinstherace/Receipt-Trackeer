# ReceiptBuddy Manual Test Checklist

## Auth

- Visit `/login`.
- Sign up with a new email and password.
- If email confirmation is enabled in Supabase, confirm the email and log in.
- Log out from the top navigation.
- Log back in and confirm `/dashboard` loads.

## Manual expense flow

- Go to `/expenses/new`.
- Submit an empty form and confirm validation prevents save.
- Create an expense with merchant, amount, date, category, and notes.
- Confirm the app redirects to `/expenses/[id]`.
- Edit the expense and confirm the changes persist.
- Return to `/dashboard` and confirm the expense appears in recent expenses.

## Receipt upload flow

- Go to `/receipts/upload`.
- Select a JPEG, PNG, or WebP receipt and confirm the preview renders.
- Click `Upload and parse`.
- Confirm the extracted fields appear in the editable confirmation form.
- Edit at least one field and save.
- Confirm the saved expense appears on `/dashboard`.
- Confirm the receipt image appears on the expense detail page.

## Error and empty states

- Load `/dashboard` with no expenses and confirm the empty state appears.
- Try uploading a non-image file and confirm a helpful error appears.
- Temporarily remove `OPENAI_API_KEY`, upload a receipt, and confirm the app allows manual fallback.
- Log out and try visiting `/dashboard`; confirm the app redirects to `/login`.

## User scoping

- Create two Supabase auth users.
- Add expenses under user A.
- Log in as user B and confirm user A expenses are not visible.
- Try fetching user A expense ID through `/api/expenses/[id]` while logged in as user B; confirm it returns not found.
