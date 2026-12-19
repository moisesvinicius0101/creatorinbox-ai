-- Optional proposal. Review with the backend owner before applying.
-- The backend inserts AI results using a server-only credential.
create table public.email_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('gmail', 'outlook', 'demo')),
  provider_message_id text not null check (char_length(provider_message_id) between 1 and 512),
  subject text not null check (char_length(subject) <= 500),
  ai_category text not null check (ai_category in ('opportunity', 'suspicious', 'other')),
  ai_confidence real check (ai_confidence between 0 and 1),
  ai_result jsonb not null default '{}'::jsonb check (pg_column_size(ai_result) <= 16384),
  model_version text not null,
  human_tag text check (human_tag in ('suspicious', 'not-suspicious')),
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, provider, provider_message_id)
);

alter table public.email_reviews enable row level security;
revoke all on table public.email_reviews from anon, authenticated;
grant select on table public.email_reviews to authenticated;
-- Clients may override or reset the human tag and remove or restore a workspace item.
grant update (human_tag, removed_at) on public.email_reviews to authenticated;
create policy "read own reviews" on public.email_reviews
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "update own review overrides" on public.email_reviews
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create index email_reviews_user_created_idx on public.email_reviews(user_id, created_at desc);
