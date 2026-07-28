// Starts a Paystack transaction. Reads the fee from `settings` server-side —
// never accepts an amount from the client, which would let anyone set their
// own price. Returns the Paystack authorization URL and reference; does not
// create anything in `entries` yet (that only happens once submit-entry
// succeeds, after rosters are filled).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders, jsonResponse } from '../_shared/cors.ts'

const PAYSTACK_SECRET_KEY = Deno.env.get('PAYSTACK_SECRET_KEY')!
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

// Explicit allowlist rather than trusting whatever origin the client sends —
// callback_url only affects where the paying user's own browser lands
// afterward, not access control, but an unvalidated origin here would still
// let a crafted request redirect a real payment reference to an attacker's
// domain. Add new deployment URLs here as they appear.
const ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'https://nans-jcc-niger-axis.vercel.app',
]

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  try {
    const body = await req.json().catch(() => ({}))
    const contactEmail = typeof body.contactEmail === 'string' ? body.contactEmail.trim() : ''
    if (!contactEmail) {
      return jsonResponse({ error: 'contactEmail is required' }, 400)
    }

    const requestedOrigin = typeof body.callbackOrigin === 'string' ? body.callbackOrigin : ''
    const origin = ALLOWED_ORIGINS.includes(requestedOrigin) ? requestedOrigin : ALLOWED_ORIGINS[0]

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    const { data: feeSetting, error: feeError } = await supabase
      .from('settings')
      .select('value')
      .eq('key', 'entry_fee_kobo')
      .single()

    const amountKobo = Number(feeSetting?.value)
    if (feeError || !Number.isFinite(amountKobo) || amountKobo <= 0) {
      // Entry fee is an open item the client hasn't confirmed yet — fail
      // loudly rather than charging an arbitrary/zero amount.
      return jsonResponse({ error: 'Entry fee is not configured yet.' }, 500)
    }

    const paystackRes = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: contactEmail,
        amount: amountKobo,
        // Explicit rather than relying on whatever's configured in the
        // Paystack dashboard — that setting is easy to leave unset or
        // pointed at the wrong environment, and the frontend needs to know
        // exactly what URL/params it's getting back on.
        callback_url: `${origin}/register`,
      }),
    })

    const paystackData = await paystackRes.json()
    if (!paystackRes.ok || !paystackData?.status) {
      console.error('Paystack initialize failed', paystackData)
      return jsonResponse({ error: 'Could not start payment. Try again in a moment.' }, 502)
    }

    return jsonResponse({
      authorizationUrl: paystackData.data.authorization_url,
      reference: paystackData.data.reference,
    })
  } catch (err) {
    console.error(err)
    return jsonResponse({ error: 'Unexpected error starting payment.' }, 500)
  }
})
