-- Sports Festival schema. Five tables, uuid PKs, timestamptz throughout.
-- No RLS/grants here — that's 0002. This file only shapes the data.

create extension if not exists pgcrypto;

create table entries (
  id                  uuid primary key default gen_random_uuid(),
  reference           text not null unique,
  institution_name    text not null,
  institution_type    text not null,
  campus              text not null,
  contact_name        text not null,
  contact_phone       text not null,
  contact_email       text not null,
  -- One Paystack reference backs exactly one entry — unique so a replayed
  -- or reused reference hits a clean constraint violation, not a second
  -- successful registration, without a separate check-then-insert race.
  payment_reference   text not null unique,
  payment_status      text not null default 'pending'
                         check (payment_status in ('pending', 'paid', 'failed')),
  status              text not null default 'pending'
                         check (status in ('pending', 'approved', 'rejected')),
  -- Client-supplied idempotency key so a retried submit-entry call can never
  -- create a second full duplicate registration. See 0003_submit_entry_tx.sql.
  idempotency_key     uuid unique,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table rosters (
  id             uuid primary key default gen_random_uuid(),
  entry_id       uuid not null references entries(id) on delete cascade,
  category       text not null check (category in ('football', 'basketball', 'sackRace')),
  official_name  text not null,
  official_role  text not null,
  official_phone text not null,
  created_at     timestamptz not null default now(),
  unique (entry_id, category)
);

create table participants (
  id             uuid primary key default gen_random_uuid(),
  roster_id      uuid not null references rosters(id) on delete cascade,
  name           text not null,
  matric_number  text not null,
  -- Nullable: sack race has no positional role.
  position       text,
  date_of_birth  date not null,
  created_at     timestamptz not null default now()
);

create table settings (
  key         text primary key,
  value       jsonb not null,
  -- Drives the anon-readable allowlist in 0002 — never flip this on for
  -- anything beyond competition dates/venue/fee.
  is_public   boolean not null default false,
  updated_at  timestamptz not null default now()
);

create table audit_log (
  id           uuid primary key default gen_random_uuid(),
  actor        text not null,
  action       text not null,
  entity_type  text,
  entity_id    uuid,
  metadata     jsonb,
  created_at   timestamptz not null default now()
);

create index entries_status_idx on entries (status);
create index entries_payment_status_idx on entries (payment_status);
create index entries_created_at_idx on entries (created_at desc);
create index entries_institution_name_idx on entries (institution_name);
create index rosters_entry_id_idx on rosters (entry_id);
create index participants_roster_id_idx on participants (roster_id);

create or replace function set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger entries_set_updated_at
  before update on entries
  for each row
  execute function set_updated_at();

-- Backs the human-readable reference format (NJA-{year}-{padded}) generated
-- inside submit_entry_tx (0003).
create sequence if not exists entries_reference_seq;
