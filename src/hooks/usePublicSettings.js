import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { competition as staticCompetition } from '../config/competition'

// Mirrors PUBLIC_SETTING_KEYS in src/admin/api.js — the only rows the
// `anon_read_public_settings` RLS policy (0002_grants_and_rls.sql) ever
// exposes. Every other competition/association field is intentionally
// static-config-only; widening this set does nothing without also
// widening that policy.
const PUBLIC_KEYS = new Set([
  'registrationOpens',
  'registrationDeadline',
  'openingDate',
  'closingDate',
  'venue',
  'entryFee',
])

// Module-scoped so every component sharing this hook reuses one fetch
// instead of firing a fresh request on every mount/route change.
let cache = null
let inFlight = null

function fetchPublicSettings() {
  if (cache) return Promise.resolve(cache)
  if (!inFlight) {
    inFlight = supabase
      .from('settings')
      .select('key, value')
      .then(({ data, error }) => {
        const overrides = {}
        if (!error) {
          for (const row of data || []) {
            if (PUBLIC_KEYS.has(row.key) && row.value) overrides[row.key] = row.value
          }
        }
        cache = { ...staticCompetition, ...overrides }
        return cache
      })
      .catch(() => {
        cache = staticCompetition
        return cache
      })
  }
  return inFlight
}

/**
 * Competition details for the public site: the static config, with
 * whatever the association has since set on the admin Settings page for
 * the six publicly-readable fields layered on top. Falls back to the
 * static values until the fetch resolves, or if it fails.
 */
export function usePublicSettings() {
  const [competition, setCompetition] = useState(cache || staticCompetition)

  useEffect(() => {
    let cancelled = false
    fetchPublicSettings().then((merged) => {
      if (!cancelled) setCompetition(merged)
    })
    return () => {
      cancelled = true
    }
  }, [])

  return { competition }
}
