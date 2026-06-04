create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  merchant text not null,
  amount numeric(12, 2) not null check (amount > 0),
  date date not null,
  category text not null check (
    category in (
      'Food',
      'Coffee',
      'Groceries',
      'Transport',
      'School',
      'Subscriptions',
      'Shopping',
      'Other'
    )
  ),
  notes text,
  receipt_image_url text,
  source text not null check (source in ('manual', 'receipt')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.receipt_parses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  image_url text not null,
  raw_response jsonb not null,
  extracted_merchant text,
  extracted_amount numeric(12, 2),
  extracted_date date,
  extracted_category text not null default 'Other' check (
    extracted_category in (
      'Food',
      'Coffee',
      'Groceries',
      'Transport',
      'School',
      'Subscriptions',
      'Shopping',
      'Other'
    )
  ),
  extracted_notes text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, email)
  values (new.id, coalesce(new.email, ''))
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

insert into public.users (id, email, created_at)
select id, coalesce(email, ''), created_at
from auth.users
on conflict (id) do update set email = excluded.email;

alter table public.users enable row level security;
alter table public.expenses enable row level security;
alter table public.receipt_parses enable row level security;

drop policy if exists "Users can read themselves" on public.users;
create policy "Users can read themselves"
on public.users for select
using (auth.uid() = id);

drop policy if exists "Users can read their expenses" on public.expenses;
create policy "Users can read their expenses"
on public.expenses for select
using (auth.uid() = user_id);

drop policy if exists "Users can insert their expenses" on public.expenses;
create policy "Users can insert their expenses"
on public.expenses for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update their expenses" on public.expenses;
create policy "Users can update their expenses"
on public.expenses for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete their expenses" on public.expenses;
create policy "Users can delete their expenses"
on public.expenses for delete
using (auth.uid() = user_id);

drop policy if exists "Users can read their receipt parses" on public.receipt_parses;
create policy "Users can read their receipt parses"
on public.receipt_parses for select
using (auth.uid() = user_id);

drop policy if exists "Users can insert their receipt parses" on public.receipt_parses;
create policy "Users can insert their receipt parses"
on public.receipt_parses for insert
with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Users can upload their receipts" on storage.objects;
create policy "Users can upload their receipts"
on storage.objects for insert
with check (
  bucket_id = 'receipts'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can update their receipts" on storage.objects;
create policy "Users can update their receipts"
on storage.objects for update
using (
  bucket_id = 'receipts'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can delete their receipts" on storage.objects;
create policy "Users can delete their receipts"
on storage.objects for delete
using (
  bucket_id = 'receipts'
  and auth.uid()::text = (storage.foldername(name))[1]
);
