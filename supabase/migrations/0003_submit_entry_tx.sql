-- Atomic submission + a small IP rate-limit helper for the submit-entry
-- Edge Function. Both are only ever touched by the service-role client.

-- ============================================================
-- Rate limiting (no external service — a public endpoint that writes
-- several hundred rows per call needs a ceiling, but nothing here
-- warrants pulling in Redis/Upstash).
-- ============================================================

create table if not exists rate_limits (
  key          text primary key,
  window_start timestamptz not null default now(),
  count        int not null default 0
);

alter table rate_limits enable row level security;
-- No policies, no grants to anon/authenticated — locked to service_role
-- (which bypasses RLS), same as audit_log.
revoke all on rate_limits from public, anon, authenticated;

create or replace function check_and_increment_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_count int;
begin
  insert into rate_limits (key, window_start, count)
  values (p_key, now(), 1)
  on conflict (key) do update
    set count = case
                  when rate_limits.window_start < now() - make_interval(secs => p_window_seconds)
                    then 1
                  else rate_limits.count + 1
                end,
        window_start = case
                  when rate_limits.window_start < now() - make_interval(secs => p_window_seconds)
                    then now()
                  else rate_limits.window_start
                end
  returning count into v_count;

  return v_count <= p_max;
end;
$$;

revoke all on function check_and_increment_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function check_and_increment_rate_limit(text, int, int) to service_role;

-- ============================================================
-- submit_entry_tx — the entire 1 + 3 + <=37 row insert in one call.
--
-- A plpgsql function body is implicitly one transaction: any raised
-- exception rolls back everything committed so far, so a partial
-- submission is structurally impossible — no manual compensating deletes
-- needed anywhere in the Edge Function.
--
-- security invoker, not definer: this is only ever called with the
-- service-role key, which already has BYPASSRLS, so there's no functional
-- difference today. The reason to still prefer invoker: if a future
-- migration or dashboard toggle ever accidentally re-granted EXECUTE to
-- authenticated (this has happened to Supabase projects), a definer
-- function owned by postgres would let that caller run the full
-- unrestricted insert AS postgres, bypassing every RLS policy in 0002.
-- With invoker, the same mistake only lets them run it as themselves —
-- who still has zero INSERT privilege on rosters/participants — so the
-- failure mode stays safe instead of catastrophic.
-- ============================================================

create or replace function submit_entry_tx(payload jsonb, p_idempotency_key uuid)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_entry_id      uuid;
  v_reference     text;
  v_existing_id   uuid;
  v_existing_ref  text;
  v_category      text;
  v_roster        jsonb;
  v_roster_id     uuid;
  v_participant   jsonb;
  v_min           int;
  v_max           int;
  v_count         int;
  category_keys   text[] := array['football', 'basketball', 'sackRace'];
  category_bounds jsonb := '{
    "football":   {"min": 11, "max": 22},
    "basketball": {"min": 5,  "max": 12},
    "sackRace":   {"min": 3,  "max": 3}
  }'::jsonb;
begin
  -- Idempotency: a retried call with the same key (e.g. after a timed-out
  -- response the caller never saw) returns the already-created entry
  -- instead of creating a duplicate registration.
  select id, reference into v_existing_id, v_existing_ref
  from entries where idempotency_key = p_idempotency_key;

  if found then
    return jsonb_build_object('reference', v_existing_ref, 'entry_id', v_existing_id, 'deduplicated', true);
  end if;

  -- All three categories are mandatory, not optional per category.
  if not (payload -> 'rosters' ?& category_keys) then
    raise exception 'all three categories (football, basketball, sackRace) are required';
  end if;

  -- The actual enforcement boundary for roster sizes — the Edge Function's
  -- own check is a convenience for a fast, clean error message; this is
  -- what a client cannot bypass. Sizes are maximums; only falling under
  -- the minimum is rejected.
  foreach v_category in array category_keys loop
    v_roster := payload -> 'rosters' -> v_category;
    v_min := (category_bounds -> v_category ->> 'min')::int;
    v_max := (category_bounds -> v_category ->> 'max')::int;
    v_count := jsonb_array_length(v_roster -> 'participants');
    if v_count < v_min or v_count > v_max then
      raise exception '% roster must have between % and % participants, got %',
        v_category, v_min, v_max, v_count;
    end if;
  end loop;

  v_reference := 'NJA-' || to_char(now(), 'YYYY') || '-'
    || lpad(nextval('entries_reference_seq')::text, 6, '0');

  -- payment_status is 'paid' here deliberately, not 'pending' — this
  -- function is only ever reached after the Edge Function has already
  -- verified the payment reference against Paystack's verify API.
  insert into entries (
    reference, institution_name, institution_type, campus,
    contact_name, contact_phone, contact_email,
    payment_reference, payment_status, idempotency_key
  ) values (
    v_reference,
    payload ->> 'institution_name', payload ->> 'institution_type', payload ->> 'campus',
    payload ->> 'contact_name', payload ->> 'contact_phone', payload ->> 'contact_email',
    payload ->> 'payment_reference', 'paid', p_idempotency_key
  )
  returning id into v_entry_id;

  foreach v_category in array category_keys loop
    v_roster := payload -> 'rosters' -> v_category;

    insert into rosters (entry_id, category, official_name, official_role, official_phone)
    values (
      v_entry_id, v_category,
      v_roster -> 'official' ->> 'name',
      v_roster -> 'official' ->> 'role',
      v_roster -> 'official' ->> 'phone'
    )
    returning id into v_roster_id;

    for v_participant in select * from jsonb_array_elements(v_roster -> 'participants') loop
      insert into participants (roster_id, name, matric_number, position, date_of_birth)
      values (
        v_roster_id,
        v_participant ->> 'name',
        v_participant ->> 'matric_number',
        v_participant ->> 'position',
        (v_participant ->> 'date_of_birth')::date
      );
    end loop;
  end loop;

  insert into audit_log (actor, action, entity_type, entity_id, metadata)
  values (
    'system:submit-entry', 'entry.created', 'entry', v_entry_id,
    jsonb_build_object('reference', v_reference)
  );

  return jsonb_build_object('reference', v_reference, 'entry_id', v_entry_id, 'deduplicated', false);
end;
$$;

-- Explicit, not assumed: only service_role may ever call this.
revoke all on function submit_entry_tx(jsonb, uuid) from public, anon, authenticated;
grant execute on function submit_entry_tx(jsonb, uuid) to service_role;
