// Receives Paystack payment confirmation. This is a secondary reconciliation
// path, not the primary gate — submit-entry already verifies payment
// synchronously against Paystack's verify API before an entry is ever
// created. This webhook exists for payments that succeed but whose user
// never returns to finish filling rosters, so the money isn't silently
// unaccounted for.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const PAYSTACK_SECRET_KEY = Deno.env.get('PAYSTACK_SECRET_KEY')!
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

async function hmacSha512Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-512' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, enc.encode(message))
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

// A naive === string compare on a signature is a timing-attack hole —
// this always walks the full length regardless of where the first
// mismatched byte is.
function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  // Read the raw body text first — the signature is computed over the
  // exact bytes Paystack sent, before any JSON parsing.
  const rawBody = await req.text()
  const signatureHeader = req.headers.get('x-paystack-signature') || ''
  const expectedSignature = await hmacSha512Hex(PAYSTACK_SECRET_KEY, rawBody)

  if (!signatureHeader || !timingSafeEqualHex(signatureHeader, expectedSignature)) {
    return new Response('Invalid signature', { status: 401 })
  }

  let event: any
  try {
    event = JSON.parse(rawBody)
  } catch {
    return new Response('Invalid payload', { status: 400 })
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
  const reference = event?.data?.reference

  try {
    if (event?.event === 'charge.success' && reference) {
      // 'paid' is treated as monotonic/terminal: guard every transition
      // with payment_status <> 'paid' so this can only ever move a row
      // toward paid, never away from it, regardless of delivery order.
      const { data, error } = await supabase
        .from('entries')
        .update({ payment_status: 'paid' })
        .eq('payment_reference', reference)
        .neq('payment_status', 'paid')
        .select('id')

      if (error) {
        console.error('webhook update failed', error)
        return new Response('Internal error', { status: 500 })
      }

      if (!data || data.length === 0) {
        // No matching entry yet (or it was already paid) — don't silently
        // drop a real payment confirmation; log it for reconciliation.
        await supabase.from('audit_log').insert({
          actor: 'system:paystack-webhook',
          action: 'payment.confirmed_no_matching_entry',
          entity_type: 'payment_reference',
          entity_id: null,
          metadata: { reference },
        })
      }
    } else if (event?.event === 'charge.failed' && reference) {
      await supabase
        .from('entries')
        .update({ payment_status: 'failed' })
        .eq('payment_reference', reference)
        .neq('payment_status', 'paid')
    }

    return new Response('ok', { status: 200 })
  } catch (err) {
    console.error(err)
    return new Response('Internal error', { status: 500 })
  }
})
