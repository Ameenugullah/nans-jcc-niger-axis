import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { categories } from '../config/competition'
import { supabase } from '../lib/supabaseClient'
import { usePublicSettings } from '../hooks/usePublicSettings'
import {
  clearActiveRef,
  clearDraft,
  getActiveRef,
  loadDraft,
  saveDraft,
  setActiveRef,
} from '../lib/draftStorage'
import {
  emptyOfficial,
  emptyParticipant,
  officialReducer,
  rosterReducer,
} from '../lib/rosterReducer'
import {
  dateOfBirth,
  email as emailRule,
  matricNumber,
  nigerianPhone,
  required,
  runAll,
} from '../lib/validation'
import { Alert, Button, Container, Pending, Spinner } from '../components/ui'
import { FieldGrid, PhoneField, SelectField, TextField } from '../components/form'
import { ErrorSummary, FieldSlot, UndoBanner } from '../components/register'
import CategorySection from '../components/register/CategorySection'
import ProgressTabs from '../components/register/ProgressTabs'

const INSTITUTION_TYPES = [
  'University',
  'Polytechnic',
  'College of Education',
  'Monotechnic',
  'Other tertiary institution',
]

const [footballCat, basketballCat, sackRaceCat] = categories

const stripPlayer = (p) => ({ ...p, errors: {}, touched: {} })
const stripOfficial = (o) => ({ ...o, errors: {}, touched: {} })

function isParticipantValid(p, hasPositions) {
  if (runAll(p.name, [required('Name')])) return false
  if (runAll(p.matric, [matricNumber])) return false
  if (hasPositions && runAll(p.position, [required('Position')])) return false
  if (runAll(p.dob, [dateOfBirth])) return false
  return true
}

function isOfficialValid(o, needsRole) {
  if (runAll(o.name, [required('Official name')])) return false
  if (needsRole && runAll(o.role, [required('Role')])) return false
  if (runAll(o.phone, [nigerianPhone])) return false
  return true
}

function categoryComplete(players, official, category) {
  if (players.length < category.min) return false
  if (!players.every((p) => isParticipantValid(p, !!category.positions))) return false
  if (!isOfficialValid(official, category.officialRoles.length > 1)) return false
  return true
}

/** Touches + validates every field of a category, dispatching the results so errors render, and returns whether it was already valid. A skipped category is never validated — it can't block Continue/Submit. */
function touchAndValidateCategory(players, dispatch, official, officialDispatch, category, isSkipped) {
  if (isSkipped) return true

  let valid = true

  players.forEach((p) => {
    const checks = {
      name: [required('Name')],
      matric: [matricNumber],
      dob: [dateOfBirth],
    }
    if (category.positions) checks.position = [required('Position')]
    Object.entries(checks).forEach(([field, validators]) => {
      const message = runAll(p[field], validators)
      dispatch({ type: 'touchField', id: p.id, field })
      dispatch({ type: 'validateField', id: p.id, field, message })
      if (message) valid = false
    })
  })
  if (players.length < category.min) valid = false

  const officialChecks = {
    name: [required('Official name')],
    phone: [nigerianPhone],
  }
  if (category.officialRoles.length > 1) officialChecks.role = [required('Role')]
  Object.entries(officialChecks).forEach(([field, validators]) => {
    const message = runAll(official[field], validators)
    officialDispatch({ type: 'touchField', field })
    officialDispatch({ type: 'validateField', field, message })
    if (message) valid = false
  })

  return valid
}

function buildProblemMessage(category, players) {
  if (players.length < category.min) {
    return `${category.label} needs at least ${category.min} participants (currently ${players.length}).`
  }
  return `${category.label} has one or more incomplete or invalid fields — check the official and roster.`
}

export default function Register() {
  const navigate = useNavigate()
  const { competition } = usePublicSettings()

  const [phase, setPhase] = useState('payment')
  const [paymentRef, setPaymentRef] = useState(null)
  // Sent with the final submit-entry call so a retried request (e.g. after
  // a lost response) can never create a second full duplicate registration
  // — the backend dedupes on this key, not on payload contents.
  const [idempotencyKey, setIdempotencyKey] = useState(null)
  // Reaching the Paystack callback URL proves nothing on its own — Paystack
  // redirects back on failure/cancellation the same way it does on success.
  // This only ever becomes true after a server-side verify-payment call
  // confirms the transaction actually succeeded; nothing advances to the
  // rosters phase or is treated as a valid session without it.
  const [paymentVerified, setPaymentVerified] = useState(false)

  // ── Payment phase state ──────────────────────────────────────────
  const [values, setValues] = useState({
    institution: '',
    institutionType: '',
    campus: '',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
  })
  const [touched, setTouched] = useState({})
  const [paying, setPaying] = useState(false)
  const [paymentError, setPaymentError] = useState('')

  const set = (k) => (v) => setValues((s) => ({ ...s, [k]: v }))
  const blur = (k) => () => setTouched((s) => ({ ...s, [k]: true }))

  const paymentRules = {
    institution: [required('Institution name')],
    institutionType: [required('Institution type')],
    campus: [required('Campus or LGA')],
    contactName: [required('Contact name')],
    contactPhone: [nigerianPhone],
    contactEmail: [emailRule],
  }
  const errors = useMemo(() => {
    const out = {}
    for (const [k, fns] of Object.entries(paymentRules)) {
      const e = runAll(values[k], fns)
      if (e) out[k] = e
    }
    return out
  }, [values])

  // ── Roster phase state — one reducer per category ────────────────
  const [footballPlayers, footballDispatch] = useReducer(rosterReducer, footballCat.min, (min) =>
    Array.from({ length: min }, emptyParticipant),
  )
  const [basketballPlayers, basketballDispatch] = useReducer(
    rosterReducer,
    basketballCat.min,
    (min) => Array.from({ length: min }, emptyParticipant),
  )
  const [sackPlayers, sackDispatch] = useReducer(rosterReducer, sackRaceCat.min, (min) =>
    Array.from({ length: min }, emptyParticipant),
  )

  const [footballOfficial, footballOfficialDispatch] = useReducer(
    officialReducer,
    footballCat.officialRoles,
    (roles) => emptyOfficial(roles.length === 1 ? roles[0] : ''),
  )
  const [basketballOfficial, basketballOfficialDispatch] = useReducer(
    officialReducer,
    basketballCat.officialRoles,
    (roles) => emptyOfficial(roles.length === 1 ? roles[0] : ''),
  )
  const [sackOfficial, sackOfficialDispatch] = useReducer(
    officialReducer,
    sackRaceCat.officialRoles,
    (roles) => emptyOfficial(roles.length === 1 ? roles[0] : ''),
  )

  const [expanded, setExpanded] = useState({ football: true, basketball: false, sackRace: false })
  // Categories are optional — an institution can pay once and enter as few
  // as one. Skipping a category never clears its data, only excludes it
  // from validation and from the final submission payload.
  const [skipped, setSkipped] = useState({ football: false, basketball: false, sackRace: false })
  const [problems, setProblems] = useState([])
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [pendingUndo, setPendingUndo] = useState(null)
  const undoTimerRef = useRef(null)

  const footballSectionRef = useRef(null)
  const basketballSectionRef = useRef(null)
  const sackRaceSectionRef = useRef(null)
  const sectionRefs = {
    football: footballSectionRef,
    basketball: basketballSectionRef,
    sackRace: sackRaceSectionRef,
  }

  const footballPlayersRef = useRef(footballPlayers)
  footballPlayersRef.current = footballPlayers
  const basketballPlayersRef = useRef(basketballPlayers)
  basketballPlayersRef.current = basketballPlayers
  const sackPlayersRef = useRef(sackPlayers)
  sackPlayersRef.current = sackPlayers

  // ── Resume an in-progress session, or verify one just returning ──
  // from Paystack. These are two different situations:
  //
  //  - A `?reference=`/`?trxref=` in the URL means we just landed back from
  //    Paystack's hosted checkout. Paystack redirects to the callback URL
  //    on failure and cancellation exactly the same way it does on success
  //    (their own docs say so explicitly) — so this alone proves nothing.
  //    It must be verified server-side before anything advances.
  //  - No URL param, but a stored active reference, means we're resuming a
  //    session that was already verified in a previous visit — safe to
  //    restore directly, gated on the draft's own `verified` flag rather
  //    than merely existing (an abandoned payment attempt also leaves a
  //    stored reference behind, and that must never be trusted).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const urlRef = params.get('reference') || params.get('trxref')

    const cleanUrl = () => {
      const url = new URL(window.location.href)
      url.searchParams.delete('reference')
      url.searchParams.delete('trxref')
      window.history.replaceState({}, '', url)
    }

    const restoreFromDraft = (draft) => {
      setValues(draft.values)
      setExpanded(draft.expanded)
      // draft.skipped may be absent on a draft saved before categories
      // became optional — default to nothing skipped rather than crash.
      setSkipped(draft.skipped || { football: false, basketball: false, sackRace: false })
      setIdempotencyKey(draft.idempotencyKey)
      footballDispatch({ type: 'restore', players: draft.football.players.map(stripPlayer) })
      basketballDispatch({ type: 'restore', players: draft.basketball.players.map(stripPlayer) })
      sackDispatch({ type: 'restore', players: draft.sackRace.players.map(stripPlayer) })
      footballOfficialDispatch({ type: 'restore', official: stripOfficial(draft.football.official) })
      basketballOfficialDispatch({
        type: 'restore',
        official: stripOfficial(draft.basketball.official),
      })
      sackOfficialDispatch({ type: 'restore', official: stripOfficial(draft.sackRace.official) })
    }

    if (urlRef) {
      setPhase('verifying')
      ;(async () => {
        let verified = false
        try {
          const { data, error } = await supabase.functions.invoke('verify-payment', {
            body: { reference: urlRef },
          })
          verified = !error && data?.verified === true
        } catch {
          verified = false
        }

        cleanUrl()
        const draft = loadDraft(urlRef)

        if (!verified) {
          // Do not advance, do not show a reference, do not treat this as
          // a valid session — only the institution/contact values (if any
          // were saved) are worth keeping, so the applicant isn't made to
          // retype them before trying payment again.
          if (draft?.values) setValues(draft.values)
          setPaymentError('Payment was not completed. Please try again below.')
          setPhase('payment')
          return
        }

        if (draft) restoreFromDraft(draft)
        else setIdempotencyKey(crypto.randomUUID())

        setPaymentVerified(true)
        setPaymentRef(urlRef)
        setActiveRef(urlRef)
        setPhase('rosters')
      })()
      return
    }

    const ref = getActiveRef()
    if (!ref) return
    const draft = loadDraft(ref)
    // A stored reference with no `verified` flag is an abandoned or never-
    // confirmed attempt (e.g. the Paystack tab was closed without ever
    // returning) — never resume straight into the rosters phase from that.
    // Still worth restoring the institution/contact fields so a retry
    // doesn't mean retyping them, same courtesy as the failed-payment path.
    if (!draft?.verified) {
      if (draft?.values) setValues(draft.values)
      return
    }

    restoreFromDraft(draft)
    setPaymentVerified(true)
    setPaymentRef(ref)
    setActiveRef(ref)
    setPhase('rosters')
  }, [])

  const buildDraft = useCallback(
    () => ({
      values,
      expanded,
      skipped,
      idempotencyKey,
      verified: paymentVerified,
      football: { players: footballPlayers.map(stripPlayer), official: stripOfficial(footballOfficial) },
      basketball: {
        players: basketballPlayers.map(stripPlayer),
        official: stripOfficial(basketballOfficial),
      },
      sackRace: { players: sackPlayers.map(stripPlayer), official: stripOfficial(sackOfficial) },
    }),
    [
      values,
      expanded,
      skipped,
      idempotencyKey,
      paymentVerified,
      footballPlayers,
      basketballPlayers,
      sackPlayers,
      footballOfficial,
      basketballOfficial,
      sackOfficial,
    ],
  )

  // Debounced persistence
  useEffect(() => {
    if (phase !== 'rosters' || !paymentRef) return undefined
    const timer = setTimeout(() => saveDraft(paymentRef, buildDraft()), 450)
    return () => clearTimeout(timer)
  }, [phase, paymentRef, buildDraft])

  // Unconditional flush when the tab is backgrounded/closed — the debounce
  // above would otherwise create exactly the data-loss window this feature
  // exists to close.
  useEffect(() => {
    if (phase !== 'rosters' || !paymentRef) return undefined
    const flush = () => saveDraft(paymentRef, buildDraft())
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', flush)
    }
  }, [phase, paymentRef, buildDraft])

  const payAndContinue = async () => {
    setPaymentError('')
    if (Object.values(errors).some(Boolean)) {
      setTouched({
        institution: true,
        institutionType: true,
        campus: true,
        contactName: true,
        contactPhone: true,
        contactEmail: true,
      })
      setPaymentError('Check the highlighted fields before continuing.')
      return
    }
    setPaying(true)
    try {
      // The fee lives server-side in `settings` — this call never sends an
      // amount, so nothing here can set its own price.
      const { data, error } = await supabase.functions.invoke('initialise-payment', {
        body: { contactEmail: values.contactEmail, callbackOrigin: window.location.origin },
      })
      if (error) throw error

      const { authorizationUrl, reference } = data
      const key = crypto.randomUUID()

      // Persist the draft under this reference before leaving the page —
      // real payment means a full-page redirect to Paystack's hosted
      // checkout and back, so this can't wait for the debounced effect.
      setActiveRef(reference)
      saveDraft(reference, { ...buildDraft(), idempotencyKey: key })

      window.location.href = authorizationUrl
    } catch (err) {
      setPaymentError(err?.message || 'Payment could not be started. Try again in a moment.')
      setPaying(false)
    }
  }

  const toggleExpand = (key) => setExpanded((prev) => ({ ...prev, [key]: !prev[key] }))
  const toggleSkip = (key) => setSkipped((prev) => ({ ...prev, [key]: !prev[key] }))

  const requestRemoveFootball = useCallback((player) => {
    const index = footballPlayersRef.current.findIndex((p) => p.id === player.id)
    footballDispatch({ type: 'remove', id: player.id })
    setPendingUndo({ categoryKey: 'football', player, index })
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    undoTimerRef.current = setTimeout(() => setPendingUndo(null), 6000)
  }, [])

  const requestRemoveBasketball = useCallback((player) => {
    const index = basketballPlayersRef.current.findIndex((p) => p.id === player.id)
    basketballDispatch({ type: 'remove', id: player.id })
    setPendingUndo({ categoryKey: 'basketball', player, index })
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    undoTimerRef.current = setTimeout(() => setPendingUndo(null), 6000)
  }, [])

  const requestRemoveSackRace = useCallback((player) => {
    const index = sackPlayersRef.current.findIndex((p) => p.id === player.id)
    sackDispatch({ type: 'remove', id: player.id })
    setPendingUndo({ categoryKey: 'sackRace', player, index })
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    undoTimerRef.current = setTimeout(() => setPendingUndo(null), 6000)
  }, [])

  const handleUndo = () => {
    if (!pendingUndo) return
    const dispatchByKey = {
      football: footballDispatch,
      basketball: basketballDispatch,
      sackRace: sackDispatch,
    }
    dispatchByKey[pendingUndo.categoryKey]({
      type: 'insertAt',
      index: pendingUndo.index,
      player: pendingUndo.player,
    })
    setPendingUndo(null)
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
  }

  const categoryMap = {
    football: {
      players: footballPlayers,
      dispatch: footballDispatch,
      official: footballOfficial,
      officialDispatch: footballOfficialDispatch,
      category: footballCat,
    },
    basketball: {
      players: basketballPlayers,
      dispatch: basketballDispatch,
      official: basketballOfficial,
      officialDispatch: basketballOfficialDispatch,
      category: basketballCat,
    },
    sackRace: {
      players: sackPlayers,
      dispatch: sackDispatch,
      official: sackOfficial,
      officialDispatch: sackOfficialDispatch,
      category: sackRaceCat,
    },
  }

  const scrollToSection = (key) => {
    requestAnimationFrame(() => {
      sectionRefs[key].current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  const attemptSubmit = async () => {
    setSubmitError('')

    if (categories.every((cat) => skipped[cat.key])) {
      setSubmitError('Enter at least one category before submitting.')
      return
    }

    const results = categories.map((cat) => {
      const c = categoryMap[cat.key]
      const valid = touchAndValidateCategory(
        c.players,
        c.dispatch,
        c.official,
        c.officialDispatch,
        cat,
        skipped[cat.key],
      )
      return { key: cat.key, valid }
    })
    const invalid = results.filter((r) => !r.valid)

    if (invalid.length > 0) {
      setProblems(
        invalid.map((r) => ({
          key: r.key,
          message: buildProblemMessage(categoryMap[r.key].category, categoryMap[r.key].players),
        })),
      )
      const firstKey = invalid[0].key
      setExpanded((prev) => ({ ...prev, [firstKey]: true }))
      scrollToSection(firstKey)
      return
    }

    setProblems([])
    setSubmitting(true)
    try {
      const rosterPayload = (players, official) => ({
        official: { name: official.name, role: official.role, phone: official.phone },
        participants: players.map((p) => ({
          name: p.name,
          matric: p.matric,
          position: p.position,
          dob: p.dob,
        })),
      })

      const rosters = {}
      const counts = {}
      categories.forEach((cat) => {
        if (skipped[cat.key]) return
        const c = categoryMap[cat.key]
        rosters[cat.key] = rosterPayload(c.players, c.official)
        counts[cat.key] = c.players.length
      })

      const { data, error } = await supabase.functions.invoke('submit-entry', {
        body: {
          institution: {
            name: values.institution,
            type: values.institutionType,
            campus: values.campus,
          },
          contact: {
            name: values.contactName,
            phone: values.contactPhone,
            email: values.contactEmail,
          },
          paymentReference: paymentRef,
          idempotencyKey,
          rosters,
        },
      })
      if (error) throw error

      clearDraft(paymentRef)
      clearActiveRef()
      navigate('/register/success', {
        state: {
          institution: values.institution,
          contactName: values.contactName,
          contactEmail: values.contactEmail,
          entryReference: data.reference,
          paymentReference: paymentRef,
          counts,
        },
      })
    } catch (err) {
      setSubmitError(err?.message || 'Your entry could not be submitted. Try again in a moment.')
      setSubmitting(false)
    }
  }

  const handleContinue = (categoryKey) => {
    const c = categoryMap[categoryKey]
    const valid = touchAndValidateCategory(
      c.players,
      c.dispatch,
      c.official,
      c.officialDispatch,
      c.category,
      skipped[categoryKey],
    )
    if (!valid) {
      scrollToSection(categoryKey)
      return
    }
    if (categoryKey === 'sackRace') {
      attemptSubmit()
      return
    }
    const idx = categories.findIndex((cat) => cat.key === categoryKey)
    const nextKey = categories[idx + 1].key
    setExpanded((prev) => ({ ...prev, [categoryKey]: false, [nextKey]: true }))
    scrollToSection(nextKey)
  }

  const onJumpToProblem = (key) => {
    setExpanded((prev) => ({ ...prev, [key]: true }))
    scrollToSection(key)
  }

  const undoMessage = pendingUndo
    ? `Removed ${pendingUndo.player.name.trim() || 'participant'} from ${categoryMap[pendingUndo.categoryKey].category.label} `
    : ''

  const completeMap = {
    football: categoryComplete(footballPlayers, footballOfficial, footballCat),
    basketball: categoryComplete(basketballPlayers, basketballOfficial, basketballCat),
    sackRace: categoryComplete(sackPlayers, sackOfficial, sackRaceCat),
  }
  const countsMap = {
    football: footballPlayers.length,
    basketball: basketballPlayers.length,
    sackRace: sackPlayers.length,
  }

  if (phase === 'verifying') {
    return (
      <div className="grid min-h-screen place-items-center bg-chalk px-5">
        <div className="text-center">
          <Spinner label="Confirming your payment" />
          <p className="mt-4 text-sm text-muted">Confirming your payment — this only takes a moment.</p>
        </div>
      </div>
    )
  }

  if (phase === 'payment') {
    return (
      <div className="bg-chalk">
        <div className="border-b border-line bg-white">
          <Container className="py-12 sm:py-14">
            <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
              Institution entry · {competition.year}
            </p>
            <h1 className="mt-3 max-w-2xl font-display text-3xl font-extrabold leading-[1.05] tracking-tightest text-ink sm:text-4xl">
              Register your institution
            </h1>
            <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-muted">
              One payment covers football, basketball and sack race — enter
              any or all of them. You'll choose right after paying.
            </p>
          </Container>
        </div>

        <Container className="py-10 sm:py-12">
          <div className="rounded-sm border border-line bg-white p-6 sm:p-9">
            {paymentError && (
              <div className="mb-6">
                <Alert kind="error" title="Not submitted">
                  {paymentError}
                </Alert>
              </div>
            )}

            <h2 className="font-display text-[13px] font-bold uppercase tracking-[0.1em] text-muted">
              Institution
            </h2>
            <div className="mt-4 space-y-5">
              <FieldGrid>
                <FieldSlot>
                  <TextField
                    label="Institution name"
                    required
                    placeholder="e.g. Federal University of Technology, Minna"
                    value={values.institution}
                    onChange={set('institution')}
                    onBlur={blur('institution')}
                    error={errors.institution}
                    touched={touched.institution}
                  />
                </FieldSlot>
                <FieldSlot>
                  <SelectField
                    label="Institution type"
                    required
                    options={INSTITUTION_TYPES}
                    value={values.institutionType}
                    onChange={set('institutionType')}
                    onBlur={blur('institutionType')}
                    error={errors.institutionType}
                    touched={touched.institutionType}
                  />
                </FieldSlot>
              </FieldGrid>
              <FieldGrid cols={1}>
                <FieldSlot>
                  <TextField
                    label="Campus or LGA"
                    required
                    placeholder="e.g. Bosso, Minna"
                    value={values.campus}
                    onChange={set('campus')}
                    onBlur={blur('campus')}
                    error={errors.campus}
                    touched={touched.campus}
                  />
                </FieldSlot>
              </FieldGrid>
            </div>

            <h2 className="mt-8 font-display text-[13px] font-bold uppercase tracking-[0.1em] text-muted">
              Contact person
            </h2>
            <p className="mt-1 text-sm text-muted">
              Who the organisers should reach about this entry. Each category's
              coach or manager is added separately, after payment.
            </p>
            <div className="mt-4 space-y-5">
              <FieldGrid>
                <FieldSlot>
                  <TextField
                    label="Full name"
                    required
                    value={values.contactName}
                    onChange={set('contactName')}
                    onBlur={blur('contactName')}
                    error={errors.contactName}
                    touched={touched.contactName}
                  />
                </FieldSlot>
                <FieldSlot>
                  <TextField
                    label="Email address"
                    required
                    type="email"
                    placeholder="name@institution.edu.ng"
                    value={values.contactEmail}
                    onChange={set('contactEmail')}
                    onBlur={blur('contactEmail')}
                    error={errors.contactEmail}
                    touched={touched.contactEmail}
                  />
                </FieldSlot>
              </FieldGrid>
              <FieldGrid cols={1}>
                <FieldSlot>
                  <PhoneField
                    label="Phone number"
                    required
                    value={values.contactPhone}
                    onChange={set('contactPhone')}
                    onBlur={blur('contactPhone')}
                    error={errors.contactPhone}
                    touched={touched.contactPhone}
                  />
                </FieldSlot>
              </FieldGrid>
            </div>

            <div className="mt-8 rounded-sm border border-dashed border-line bg-chalk p-5">
              <h2 className="font-display text-[13px] font-bold uppercase tracking-[0.1em] text-muted">
                Payment
              </h2>
              <p className="mt-2 text-sm text-muted">
                One payment lets you enter any of the three categories. Amount:{' '}
                <Pending>{competition.entryFee}</Pending>
              </p>
            </div>

            <div className="mt-8 flex justify-end border-t border-line pt-6">
              <Button type="button" onClick={payAndContinue} disabled={paying}>
                {paying ? <Spinner label="Processing payment" /> : null}
                {paying ? 'Processing…' : 'Pay and continue'}
              </Button>
            </div>
          </div>
        </Container>
      </div>
    )
  }

  return (
    <div className="bg-chalk pb-16">
      <ProgressTabs
        categories={categories}
        sectionRefs={sectionRefs}
        completeMap={completeMap}
        countsMap={countsMap}
        skippedMap={skipped}
      />

      <Container className="pt-8">
        <div className="mb-6">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">
            Entry · {values.institution}
          </p>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink">
            Add your rosters
          </h1>
          <p className="mt-2 text-sm text-muted">
            Payment reference <span className="font-semibold text-ink">{paymentRef}</span>. Enter
            at least one category, and complete every category you choose to
            enter, before you can submit.
          </p>
        </div>

        <ErrorSummary problems={problems} onJump={onJumpToProblem} />

        {submitError && (
          <div className="mb-6">
            <Alert kind="error" title="Not submitted">
              {submitError}
            </Alert>
          </div>
        )}

        <UndoBanner message={undoMessage} onUndo={handleUndo} onDismiss={() => setPendingUndo(null)} />

        <div className="space-y-4">
          <CategorySection
            category={footballCat}
            sectionRef={footballSectionRef}
            players={footballPlayers}
            dispatch={footballDispatch}
            official={footballOfficial}
            officialDispatch={footballOfficialDispatch}
            expanded={expanded.football}
            onToggleExpand={() => toggleExpand('football')}
            onAdd={() => footballDispatch({ type: 'add' })}
            onRemoveRequest={requestRemoveFootball}
            onContinue={() => handleContinue('football')}
            isLast={false}
            nextLabel={basketballCat.label}
            complete={completeMap.football}
            skipped={skipped.football}
            onToggleSkip={() => toggleSkip('football')}
          />
          <CategorySection
            category={basketballCat}
            sectionRef={basketballSectionRef}
            players={basketballPlayers}
            dispatch={basketballDispatch}
            official={basketballOfficial}
            officialDispatch={basketballOfficialDispatch}
            expanded={expanded.basketball}
            onToggleExpand={() => toggleExpand('basketball')}
            onAdd={() => basketballDispatch({ type: 'add' })}
            onRemoveRequest={requestRemoveBasketball}
            onContinue={() => handleContinue('basketball')}
            isLast={false}
            nextLabel={sackRaceCat.label}
            complete={completeMap.basketball}
            skipped={skipped.basketball}
            onToggleSkip={() => toggleSkip('basketball')}
          />
          <CategorySection
            category={sackRaceCat}
            sectionRef={sackRaceSectionRef}
            players={sackPlayers}
            dispatch={sackDispatch}
            official={sackOfficial}
            officialDispatch={sackOfficialDispatch}
            expanded={expanded.sackRace}
            onToggleExpand={() => toggleExpand('sackRace')}
            onAdd={() => sackDispatch({ type: 'add' })}
            onRemoveRequest={requestRemoveSackRace}
            onContinue={() => handleContinue('sackRace')}
            isLast
            complete={completeMap.sackRace}
            skipped={skipped.sackRace}
            onToggleSkip={() => toggleSkip('sackRace')}
          />
        </div>

        {submitting && (
          <div className="mt-6 flex justify-end">
            <Spinner label="Submitting your entry" />
          </div>
        )}
      </Container>
    </div>
  )
}
