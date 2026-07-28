// Proof that the database is locked down, using only the anon key — the
// same key that ships to every browser. Every check here is expected to
// FAIL (denied, or zero rows) except the one explicitly marked as a
// positive-path check.
//
// Run: node --env-file=.env scripts/verify-rls.js
// (Node 20.6+; reads VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY from env —
// the same vars the frontend uses, loaded from .env via --env-file.)

import { createClient } from '@supabase/supabase-js'
import ws from 'ws'

const url = process.env.VITE_SUPABASE_URL
const anonKey = process.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  console.error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY in the environment.')
  console.error('Run as: node --env-file=.env scripts/verify-rls.js')
  process.exit(1)
}

// Node <22 has no native WebSocket global, which the client's realtime
// module requires at construction time even though this script never
// subscribes to anything — supplying `ws` here is the documented fix.
const supabase = createClient(url, anonKey, { realtime: { transport: ws } })

let failures = 0

function report(label, ok, detail) {
  const mark = ok ? 'PASS' : 'FAIL'
  if (!ok) failures += 1
  console.log(`[${mark}] ${label}${detail ? ' — ' + detail : ''}`)
}

// A blocked SELECT can show up two ways depending on whether it's stopped
// by a missing GRANT (an explicit error) or purely by an RLS policy with
// no matching rows (empty data, no error) — either is a correct "blocked"
// result for these tables, since anon has no grants on them at all here.
function selectIsBlocked(error, data) {
  return Boolean(error) || !data || data.length === 0
}

async function main() {
  console.log(`Testing anon-key lockdown against ${url}\n`)

  {
    const { data, error } = await supabase.from('entries').select('*')
    report('anon SELECT * FROM entries is blocked', selectIsBlocked(error, data), error?.message)
  }

  {
    const { data, error } = await supabase.from('participants').select('*')
    report('anon SELECT * FROM participants is blocked', selectIsBlocked(error, data), error?.message)
  }

  {
    const { data, error } = await supabase.from('rosters').select('*')
    report('anon SELECT * FROM rosters is blocked', selectIsBlocked(error, data), error?.message)
  }

  {
    const { data, error } = await supabase.from('audit_log').select('*')
    report('anon SELECT * FROM audit_log is blocked', selectIsBlocked(error, data), error?.message)
  }

  {
    const { data, error } = await supabase
      .from('entries')
      .update({ status: 'approved' })
      .eq('status', 'pending')
      .select()
    const blocked = Boolean(error) || !data || data.length === 0
    report('anon UPDATE entries.status is blocked', blocked, error?.message)
  }

  {
    // A scoped delete (even against a uuid that doesn't exist) — PostgREST
    // rejects any DELETE with no filter at all regardless of permissions,
    // so an unscoped call here would "pass" for the wrong reason and not
    // actually exercise the grant/RLS check.
    const { data, error } = await supabase
      .from('entries')
      .delete()
      .eq('id', '00000000-0000-0000-0000-000000000000')
      .select()
    const blocked = Boolean(error) || !data || data.length === 0
    report('anon DELETE FROM entries is blocked', blocked, error?.message)
  }

  {
    // Corrected from the brief's original "anon can INSERT into entries":
    // the real write path is the submit-entry Edge Function's service-role
    // client, so anon has zero grants here — an anon insert must fail.
    const { data, error } = await supabase.from('entries').insert({
      reference: 'RLS-TEST-SHOULD-NOT-EXIST',
      institution_name: 'RLS Test',
      institution_type: 'University',
      campus: 'Test',
      contact_name: 'Test',
      contact_phone: '0000000000',
      contact_email: 'test@example.com',
      payment_reference: 'RLS-TEST-PAY-SHOULD-NOT-EXIST',
    }).select()
    const blocked = Boolean(error) || !data || data.length === 0
    report('anon INSERT INTO entries is blocked', blocked, error?.message)
  }

  {
    const { data, error } = await supabase.from('settings').select('key, is_public')
    if (error) {
      report('anon SELECT on settings only returns public rows', false, error.message)
    } else {
      const leaked = (data || []).filter((row) => row.is_public !== true)
      report(
        'anon SELECT on settings only returns public rows',
        leaked.length === 0,
        leaked.length ? `${leaked.length} non-public row(s) visible: ${leaked.map((r) => r.key).join(', ')}` : `${data.length} public row(s) visible`,
      )
    }
  }

  console.log('')
  if (failures > 0) {
    console.error(`${failures} check(s) FAILED — the database is not locked down. Fix before going live.`)
    process.exit(1)
  }
  console.log('All checks passed — anon key cannot read, write, or delete protected data.')
}

main().catch((err) => {
  console.error('Script error:', err)
  process.exit(1)
})
