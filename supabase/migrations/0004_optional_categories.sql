-- Categories are now optional — an institution can pay once and enter as
-- few as one of football/basketball/sackRace. Supersedes the "all three
-- mandatory" enforcement in 0003_submit_entry_tx.sql. `create or replace`
-- on the same function name/signature — this is the live enforcement
-- boundary, not the Edge Function's own (now-loosened) validation.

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
  v_present_keys  text[];
  -- Whitelist reference only now — no longer what's iterated over, since
  -- not every category is required to be present.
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

  v_present_keys := array(select jsonb_object_keys(payload -> 'rosters'));

  -- At least one category is required — paying and entering zero is not a
  -- valid entry. Categories are optional beyond that; not all three.
  if v_present_keys is null or array_length(v_present_keys, 1) is null then
    raise exception 'at least one category is required';
  end if;

  -- Whitelist check: without this, a typo'd or crafted category name would
  -- look up NULL bounds below, and `v_count < NULL` evaluates to NULL (not
  -- true) in Postgres — the size check would silently PASS for a bogus
  -- category instead of failing.
  foreach v_category in array v_present_keys loop
    if not (v_category = any(category_keys)) then
      raise exception 'unknown category %', v_category;
    end if;
  end loop;

  -- The actual enforcement boundary for roster sizes — the Edge Function's
  -- own check is a convenience for a fast, clean error message; this is
  -- what a client cannot bypass. Sizes are maximums; only falling under
  -- the minimum is rejected.
  foreach v_category in array v_present_keys loop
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

  foreach v_category in array v_present_keys loop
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
    jsonb_build_object('reference', v_reference, 'categories', to_jsonb(v_present_keys))
  );

  return jsonb_build_object('reference', v_reference, 'entry_id', v_entry_id, 'deduplicated', false);
end;
$$;

-- Grant is unchanged from 0003 but restated for clarity — create or
-- replace preserves existing grants in Postgres, this is a no-op safety
-- net, not a functional change.
revoke all on function submit_entry_tx(jsonb, uuid) from public, anon, authenticated;
grant execute on function submit_entry_tx(jsonb, uuid) to service_role;
