// The public registration submission. This is a public endpoint that can
// write several hundred rows per call, so it's rate-limited by IP, and it
// re-validates everything server-side — client validation is a convenience,
// not a control. The actual atomicity/enforcement boundary is the
// submit_entry_tx Postgres function this calls; this file's own validation
// exists only to fail fast with a clean error message.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders, jsonResponse } from '../_shared/cors.ts'
import { CATEGORY_BOUNDS, CATEGORY_KEYS, HAS_POSITIONS } from '../_shared/categories.ts'

const PAYSTACK_SECRET_KEY = Deno.env.get('PAYSTACK_SECRET_KEY')!
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

const RATE_LIMIT_MAX = 8
const RATE_LIMIT_WINDOW_SECONDS = 900 // 15 minutes

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function nonEmpty(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0
}

function validatePayload(body: any): string | null {
  const institution = body.institution ?? {}
  const contact = body.contact ?? {}

  if (!nonEmpty(institution.name)) return 'Institution name is required'
  if (!nonEmpty(institution.type)) return 'Institution type is required'
  if (!nonEmpty(institution.campus)) return 'Campus or LGA is required'
  if (!nonEmpty(contact.name)) return 'Contact name is required'
  if (!nonEmpty(contact.phone)) return 'Contact phone is required'
  if (!nonEmpty(contact.email) || !EMAIL_RE.test(contact.email)) return 'A valid contact email is required'
  if (!nonEmpty(body.paymentReference)) return 'Payment reference is required'
  if (!nonEmpty(body.idempotencyKey) || !UUID_RE.test(body.idempotencyKey)) {
    return 'A valid idempotency key is required'
  }

  const rosters = body.rosters ?? {}
  const presentKeys = CATEGORY_KEYS.filter((key) => rosters[key])
  if (presentKeys.length === 0) {
    return 'Enter at least one category before submitting.'
  }

  for (const key of presentKeys) {
    const roster = rosters[key]
    const official = roster.official ?? {}
    if (!nonEmpty(official.name)) return `${key} official name is required`
    if (!nonEmpty(official.role)) return `${key} official role is required`
    if (!nonEmpty(official.phone)) return `${key} official phone is required`

    const participants = Array.isArray(roster.participants) ? roster.participants : null
    if (!participants) return `${key} participants must be a list`

    const { min, max } = CATEGORY_BOUNDS[key]
    if (participants.length < min || participants.length > max) {
      return `${key} must have between ${min} and ${max} participants (got ${participants.length})`
    }

    for (const p of participants) {
      if (!nonEmpty(p.name)) return `Every ${key} participant needs a name`
      if (!nonEmpty(p.matric)) return `Every ${key} participant needs a matric number`
      if (!nonEmpty(p.dob) || Number.isNaN(Date.parse(p.dob))) {
        return `Every ${key} participant needs a valid date of birth`
      }
      if (HAS_POSITIONS[key] && !nonEmpty(p.position)) {
        return `Every ${key} participant needs a position`
      }
    }
  }

  return null
}

function toRpcPayload(body: any) {
  const rosters: Record<string, unknown> = {}
  for (const key of CATEGORY_KEYS) {
    const roster = body.rosters[key]
    if (!roster) continue // category is optional — omit it entirely, not just empty
    rosters[key] = {
      official: {
        name: roster.official.name.trim(),
        role: roster.official.role.trim(),
        phone: roster.official.phone.trim(),
      },
      participants: roster.participants.map((p: any) => ({
        name: p.name.trim(),
        matric_number: p.matric.trim(),
        position: HAS_POSITIONS[key] ? p.position.trim() : null,
        date_of_birth: p.dob,
      })),
    }
  }
  return {
    institution_name: body.institution.name.trim(),
    institution_type: body.institution.type.trim(),
    campus: body.institution.campus.trim(),
    contact_name: body.contact.name.trim(),
    contact_phone: body.contact.phone.trim(),
    contact_email: body.contact.email.trim(),
    payment_reference: body.paymentReference.trim(),
    rosters,
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
    const { data: withinLimit, error: rateLimitError } = await supabase.rpc(
      'check_and_increment_rate_limit',
      { p_key: `submit-entry:${ip}`, p_max: RATE_LIMIT_MAX, p_window_seconds: RATE_LIMIT_WINDOW_SECONDS },
    )
    if (rateLimitError) {
      console.error('rate limit check failed', rateLimitError)
      return jsonResponse({ error: 'Unexpected error. Try again in a moment.' }, 500)
    }
    if (!withinLimit) {
      return jsonResponse({ error: 'Too many attempts. Try again in a few minutes.' }, 429)
    }

    const body = await req.json().catch(() => null)
    if (!body) return jsonResponse({ error: 'Invalid request body' }, 400)

    const validationError = validatePayload(body)
    if (validationError) return jsonResponse({ error: validationError }, 400)

    // Never trust a payment reference from the client — verify it against
    // Paystack's own record before creating anything.
    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(body.paymentReference)}`,
      { headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}` } },
    )
    const verifyData = await verifyRes.json()
    if (!verifyRes.ok || verifyData?.data?.status !== 'success') {
      return jsonResponse({ error: 'Payment could not be verified for this reference.' }, 402)
    }

    const rpcPayload = toRpcPayload(body)

    const { data, error } = await supabase.rpc('submit_entry_tx', {
      payload: rpcPayload,
      p_idempotency_key: body.idempotencyKey,
    })

    if (error) {
      // Unique violation on payment_reference: this reference already
      // backs a different entry — a replay or reused reference, not a
      // legitimate resubmission (a genuine retry reuses the same
      // idempotency key and is handled inside submit_entry_tx itself).
      if (error.code === '23505' && error.message?.includes('payment_reference')) {
        return jsonResponse({ error: 'This payment has already been used for a submission.' }, 409)
      }
      console.error('submit_entry_tx failed', error)
      return jsonResponse({ error: error.message || 'Could not submit your entry.' }, 400)
    }

    return jsonResponse({ reference: data.reference, entryId: data.entry_id })
  } catch (err) {
    console.error(err)
    return jsonResponse({ error: 'Unexpected error submitting your entry.' }, 500)
  }
})
