// The backend engineer replaces the body of each function with a real
// request. Signatures and return shapes must not change.
//
// Every screen in src/admin talks to the server only through this file —
// no screen calls fetch directly, and no screen imports mocks.js.

import { supabase } from '../lib/supabaseClient'

export const USE_MOCKS = import.meta.env.DEV

function httpError(status, message) {
  const err = new Error(message)
  err.status = status
  return err
}

// Maps a Postgres/PostgREST error to the status codes the frontend already
// branches on. `42501` is Postgres's own permission-denied code (raised
// when a GRANT is missing, independent of RLS); a JWT-related message means
// the session has expired or was never valid.
function mapSupabaseError(error) {
  if (!error) return null
  if (error.code === '42501') return httpError(403, error.message)
  if (error.code === 'PGRST301' || /jwt/i.test(error.message || '')) {
    return httpError(401, error.message)
  }
  return httpError(500, error.message || 'Unexpected error')
}

const PUBLIC_SETTING_KEYS = new Set([
  'registrationOpens',
  'registrationDeadline',
  'openingDate',
  'closingDate',
  'venue',
  'entryFee',
])

// entries/rosters/participants rows come back snake_case from Postgres —
// this maps a joined entry row to the camelCase shape every admin screen
// already expects (unchanged from what mocks.js returned).
function mapEntryRow(row) {
  const rosters = {}
  for (const roster of row.rosters || []) {
    rosters[roster.category] = {
      official: {
        name: roster.official_name,
        role: roster.official_role,
        phone: roster.official_phone,
      },
      players: (roster.participants || []).map((p) => ({
        id: p.id,
        name: p.name,
        matric: p.matric_number,
        position: p.position,
        dob: p.date_of_birth,
      })),
    }
  }
  return {
    id: row.id,
    reference: row.reference,
    institution: row.institution_name,
    institutionType: row.institution_type,
    campus: row.campus,
    contact: {
      name: row.contact_name,
      phone: row.contact_phone,
      email: row.contact_email,
    },
    paymentReference: row.payment_reference,
    paymentStatus: row.payment_status,
    submittedAt: row.created_at?.slice(0, 10),
    status: row.status,
    rosters,
  }
}

export async function getSession() {
  if (import.meta.env.DEV) {
    const mocks = await import('./mocks')
    return mocks.getSession()
  }
  const { data, error } = await supabase.auth.getSession()
  if (error) throw mapSupabaseError(error)
  const session = data?.session
  if (!session) return null

  // authenticated !== admin — the one admin account is identified by a
  // server-set app_metadata claim (see is_admin() in 0002_grants_and_rls.sql),
  // never by merely holding a valid session.
  if (session.user?.app_metadata?.role !== 'admin') {
    throw httpError(403, 'Signed in, but this account is not an administrator.')
  }
  return { user: { username: session.user.email } }
}

export async function signIn(username, password) {
  if (import.meta.env.DEV) {
    const mocks = await import('./mocks')
    return mocks.signIn(username, password)
  }
  // Supabase Auth identifies by email — LoginPage now collects an email
  // address in this same positional slot.
  const { data, error } = await supabase.auth.signInWithPassword({
    email: username,
    password,
  })
  if (error) throw httpError(error.status || 401, error.message)
  return { user: { username: data.user.email } }
}

export async function signOut() {
  if (import.meta.env.DEV) {
    const mocks = await import('./mocks')
    return mocks.signOut()
  }
  const { error } = await supabase.auth.signOut()
  if (error) throw mapSupabaseError(error)
}

export async function listEntries(params = {}) {
  if (import.meta.env.DEV) {
    const mocks = await import('./mocks')
    return mocks.listEntries(params)
  }
  const { search = '', status = '', sort = 'date_desc', page = 1, pageSize = 20 } = params

  let query = supabase
    .from('entries')
    .select('id, reference, institution_name, contact_name, contact_email, contact_phone, created_at, payment_status, status, rosters(participants(count))', {
      count: 'exact',
    })

  if (search.trim()) {
    // PostgREST's or() filter string treats commas/parentheses as syntax
    // (condition separators/grouping) — a search value containing either
    // breaks the query unless wrapped in double quotes, with any literal
    // backslash/double-quote in the value itself escaped first. Several
    // real institution names in this dataset contain commas (e.g.
    // "Federal University of Technology, Minna"), so this isn't a
    // theoretical edge case — searching part of one would 400 without this.
    const escaped = search.trim().replace(/\\/g, '\\\\').replace(/"/g, '\\"')
    query = query.or(`institution_name.ilike."%${escaped}%",contact_name.ilike."%${escaped}%"`)
  }
  if (status) query = query.eq('status', status)

  if (sort === 'institution_asc') query = query.order('institution_name', { ascending: true })
  else if (sort === 'date_asc') query = query.order('created_at', { ascending: true })
  else query = query.order('created_at', { ascending: false })

  const start = (page - 1) * pageSize
  query = query.range(start, start + pageSize - 1)

  const { data, error, count } = await query
  if (error) throw mapSupabaseError(error)

  const items = (data || []).map((row) => ({
    id: row.id,
    reference: row.reference,
    institution: row.institution_name,
    contact: { name: row.contact_name, phone: row.contact_phone, email: row.contact_email },
    totalParticipants: (row.rosters || []).reduce((sum, r) => sum + (r.participants?.[0]?.count || 0), 0),
    submittedAt: row.created_at?.slice(0, 10),
    paymentStatus: row.payment_status,
    status: row.status,
  }))

  return { items, total: count ?? items.length, page }
}

export async function getEntry(id) {
  if (import.meta.env.DEV) {
    const mocks = await import('./mocks')
    return mocks.getEntry(id)
  }
  const { data, error } = await supabase
    .from('entries')
    .select('*, rosters(*, participants(*))')
    .eq('id', id)
    .single()

  if (error) {
    if (error.code === 'PGRST116') throw httpError(404, 'Entry not found')
    throw mapSupabaseError(error)
  }
  return mapEntryRow(data)
}

export async function updateEntryStatus(id, status) {
  if (import.meta.env.DEV) {
    const mocks = await import('./mocks')
    return mocks.updateEntryStatus(id, status)
  }
  // Only ever send the single column the server grants us — the column-
  // level privilege means anything else 403s outright, by design.
  const { data, error } = await supabase
    .from('entries')
    .update({ status })
    .eq('id', id)
    .select('*, rosters(*, participants(*))')
    .single()

  if (error) throw mapSupabaseError(error)
  return mapEntryRow(data)
}

export async function listInstitutions() {
  if (import.meta.env.DEV) {
    const mocks = await import('./mocks')
    return mocks.listInstitutions()
  }
  const { data, error } = await supabase
    .from('entries')
    .select('institution_name, institution_type, status')

  if (error) throw mapSupabaseError(error)

  return (data || []).map((row) => ({
    name: row.institution_name,
    type: row.institution_type,
    entryCount: 1,
    status: row.status,
  }))
}

export async function getSettings() {
  if (import.meta.env.DEV) {
    const mocks = await import('./mocks')
    return mocks.getSettings()
  }
  const { data, error } = await supabase.from('settings').select('key, value')
  if (error) throw mapSupabaseError(error)

  const settings = {}
  for (const row of data || []) settings[row.key] = row.value
  return settings
}

export async function saveSettings(patch) {
  if (import.meta.env.DEV) {
    const mocks = await import('./mocks')
    return mocks.saveSettings(patch)
  }
  const rows = Object.entries(patch).map(([key, value]) => ({
    key,
    value,
    is_public: PUBLIC_SETTING_KEYS.has(key),
  }))

  const { error } = await supabase.from('settings').upsert(rows, { onConflict: 'key' })
  if (error) throw mapSupabaseError(error)

  return getSettings()
}
