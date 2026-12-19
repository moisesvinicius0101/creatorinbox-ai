-- Optional. Apply only if the team adopts Supabase Auth and durable drafts.
-- Each row belongs to the signed-in user. Never store OAuth tokens here.
create table public.drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null check (char_length(subject) between 1 and 500),
  reply text not null check (char_length(reply) between 1 and 20000),
  created_at timestamptz not null default now()
);

alter table public.drafts enable row level security;
revoke all on table public.drafts from anon, authenticated;
grant select, insert, update, delete on table public.drafts to authenticated;

create policy "read own drafts" on public.drafts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own drafts" on public.drafts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own drafts" on public.drafts
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "delete own drafts" on public.drafts
  for delete to authenticated using ((select auth.uid()) = user_id);

create index drafts_user_id_idx on public.drafts(user_id);
