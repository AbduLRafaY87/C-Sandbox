-- Milestone 6: one encrypted AI provider key per student, readable only by the Edge Functions.

create table public.ai_provider_credentials (
  -- One connection at a time. Saving a new key replaces the old one, so no forgotten key stays behind.
  user_id uuid primary key references auth.users (id) on delete cascade,
  provider text not null check (provider in ('openai', 'gemini')),
  -- AES-256-GCM output, base64. The 16-byte authentication tag is the end of the ciphertext.
  ciphertext text not null,
  nonce text not null,
  key_version smallint not null check (key_version > 0),
  -- The last four characters, so that a student can recognise their key.
  key_hint text not null check (char_length(key_hint) = 4),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.ai_provider_credentials is 'Encrypted. The secret that decrypts it exists only in Edge Function secrets.';

create trigger ai_credentials_set_updated_at before update on public.ai_provider_credentials
  for each row execute function public.set_updated_at();

-- No browser role can touch this table, and there are no policies, so a mistaken grant would still show nothing.
alter table public.ai_provider_credentials enable row level security;
revoke all on public.ai_provider_credentials from anon, authenticated;
grant select, insert, update on public.ai_provider_credentials to service_role;

-- Safe facts about the caller's own key. Never the ciphertext or nonce.
create function public.my_ai_key()
returns table (provider text, key_hint text, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.provider, c.key_hint, c.updated_at from public.ai_provider_credentials c where c.user_id = (select auth.uid());
$$;
revoke execute on function public.my_ai_key() from public, anon;
grant execute on function public.my_ai_key() to authenticated;

-- Disconnect: removes the ciphertext and everything stored with it.
create function public.delete_my_ai_key() returns void
language sql security definer set search_path = '' as $$
  delete from public.ai_provider_credentials where user_id = (select auth.uid());
$$;
revoke execute on function public.delete_my_ai_key() from public, anon;
grant execute on function public.delete_my_ai_key() to authenticated;
