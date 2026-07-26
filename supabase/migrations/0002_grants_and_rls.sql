-- RLS + grants. This is the file that actually protects the data.
--
-- Two independent layers, both required to succeed for any operation:
--   1. GRANT — can this Postgres role even attempt this statement, on this
--      table/column, at all?
--   2. RLS POLICY — given the grant allows it, which rows are visible/
--      affected?
-- Both are written deliberately explicit rather than assumed, because
-- Supabase's auto-expose defaults have changed across project ages and a
-- `db diff` or dashboard toggle can silently re-grant things later.
--
-- Critical: `authenticated` in Supabase means "anyone holding a valid JWT,"
-- not "the one admin." Every admin-facing policy below gates on is_admin()
-- (a server-set app_metadata claim a user cannot set on themselves) — never
-- on auth.role() = 'authenticated' alone. Public sign-up must ALSO be
-- disabled in the dashboard (Auth → Settings) as a second, independent
-- layer — belt-and-suspenders, not either/or.

alter table entries enable row level security;
alter table rosters enable row level security;
alter table participants enable row level security;
alter table settings enable row level security;
alter table audit_log enable row level security;

-- Explicit blank slate — don't assume one.
revoke all on all tables in schema public from public, anon, authenticated;

-- ============================================================
-- is_admin() — the one real gate for every admin policy below.
-- ============================================================

create or replace function is_admin()
returns boolean
language sql
stable
security invoker
set search_path = pg_catalog
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
$$;

revoke all on function is_admin() from public;
grant execute on function is_admin() to authenticated;

-- The one admin's app_metadata.role is set to 'admin' manually, once, via
-- the SQL editor using the service role — never through a client-writable
-- path like user_metadata, which a user can edit on themselves:
--
--   update auth.users
--   set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'::jsonb
--   where email = 'the-admin-email@example.com';

-- ============================================================
-- anon (the public registration form)
-- ============================================================

-- entries / rosters / participants: NO grants at all, on purpose — not
-- INSERT-only. The only legitimate write path is the submit-entry Edge
-- Function's service-role client, which bypasses RLS entirely. Granting
-- anon INSERT here would be pure attack surface: a direct PostgREST insert
-- could set payment_status='paid'/status='approved' itself, or inject
-- participants into another institution's roster by guessing a uuid, with
-- none of submit_entry_tx's validation or payment verification in the way.

grant select on settings to anon;

create policy anon_read_public_settings on settings
  for select
  to anon
  using (is_public = true);

-- audit_log: no grants, no policies for anon — fully locked.

-- ============================================================
-- authenticated (admin, gated by is_admin())
-- ============================================================

grant select on entries to authenticated;

create policy admin_read_entries on entries
  for select
  to authenticated
  using (is_admin());

-- Column-level privilege, enforced independently of and before RLS. The
-- table-level revoke MUST precede the column-level grant — doing it the
-- other order (grant all, then revoke one column) does not work.
revoke update on entries from authenticated;
grant update (status) on entries to authenticated;

create policy admin_update_entry_status on entries
  for update
  to authenticated
  using (is_admin())
  with check (is_admin());

grant select on rosters to authenticated;

create policy admin_read_rosters on rosters
  for select
  to authenticated
  using (is_admin());

grant select on participants to authenticated;

create policy admin_read_participants on participants
  for select
  to authenticated
  using (is_admin());

-- No DELETE grant anywhere for anon or authenticated, on any table — not
-- even settings, despite looser "full access to settings" phrasing
-- elsewhere. Deletion stays a manual service-role operation.
grant select, insert, update on settings to authenticated;

create policy admin_read_settings on settings
  for select
  to authenticated
  using (is_admin());

create policy admin_write_settings on settings
  for insert
  to authenticated
  with check (is_admin());

create policy admin_update_settings on settings
  for update
  to authenticated
  using (is_admin())
  with check (is_admin());

grant select on audit_log to authenticated;

create policy admin_read_audit_log on audit_log
  for select
  to authenticated
  using (is_admin());

-- ============================================================
-- Audit trail for admin status changes.
--
-- Approving/rejecting an entry happens via a direct `authenticated` UPDATE
-- through PostgREST, and authenticated has no INSERT grant on audit_log —
-- so without this trigger, the single most sensitive action in the system
-- would leave no trail. security definer lets it write to audit_log
-- regardless of the low-privilege caller.
-- ============================================================

create or replace function log_entry_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into audit_log (actor, action, entity_type, entity_id, metadata)
  values (
    coalesce(auth.uid()::text, 'unknown'),
    'entry.status_updated',
    'entry',
    new.id,
    jsonb_build_object('from', old.status, 'to', new.status)
  );
  return new;
end;
$$;

-- Defense-in-depth: Supabase auto-exposes public-schema functions as RPC
-- endpoints by default, so explicitly deny direct client invocation of a
-- trigger function that isn't meant to be called ad hoc.
revoke all on function log_entry_status_change() from public, anon, authenticated;

create trigger entries_log_status_change
  after update of status on entries
  for each row
  when (old.status is distinct from new.status)
  execute function log_entry_status_change();
