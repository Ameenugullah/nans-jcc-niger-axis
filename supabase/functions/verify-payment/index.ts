// Called the moment a user returns from Paystack's hosted checkout — before
// the frontend trusts anything. Merely reaching the callback URL proves
// nothing: Paystack redirects back on failure, cancellation, and timeout
// exactly the same way it does on success (their own docs say so
// explicitly). This is a read-only check against Paystack's Verify
// Transaction API — it never writes to the database. The actual entry is
// still only ever created by submit-entry, which re-verifies independently
// at final submission; this function exists purely so the frontend can
// decide whether to advance to the roster screen or tell the applicant
// their payment did not go through.

import { corsHeaders, jsonResponse } from '../_shared/cors.ts'

const PAYSTACK_SECRET_KEY = Deno.env.get('PAYSTACK_SECRET_KEY')!

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  try {
    const body = await req.json().catch(() => null)
    const reference = typeof body?.reference === 'string' ? body.reference.trim() : ''
    if (!reference) return jsonResponse({ error: 'reference is required' }, 400)

    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}` } },
    )
    const verifyData = await verifyRes.json()
    const paystackStatus = verifyData?.data?.status ?? 'unknown'

    return jsonResponse({
      verified: verifyRes.ok && paystackStatus === 'success',
      status: paystackStatus,
    })
  } catch (err) {
    console.error(err)
    return jsonResponse({ error: 'Could not check payment status.' }, 500)
  }
})
