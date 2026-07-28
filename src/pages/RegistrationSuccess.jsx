import { Navigate, useLocation } from 'react-router-dom'
import { categories } from '../config/competition'
import { Button, Container, PitchRule } from '../components/ui'
import logo from '../assets/logo.png'

export default function RegistrationSuccess() {
  const { state } = useLocation()
  if (!state?.entryReference) return <Navigate to="/register" replace />

  const { entryReference, paymentReference, institution, contactName, contactEmail, counts } = state
  const enteredCategories = categories.filter((c) => counts[c.key] != null)
  const totalParticipants = enteredCategories.reduce((sum, c) => sum + (counts[c.key] || 0), 0)
  const categoryList = enteredCategories.map((c) => c.label.toLowerCase())
  const categorySummary =
    categoryList.length <= 1
      ? categoryList[0]
      : `${categoryList.slice(0, -1).join(', ')} and ${categoryList[categoryList.length - 1]}`

  return (
    <div className="bg-chalk py-16 sm:py-20">
      <Container>
        <div className="mx-auto max-w-2xl rounded-sm border border-line bg-white p-8 sm:p-12">
          <div className="flex items-center gap-4">
            <img src={logo} alt="" width="56" height="56" className="h-14 w-14" />
            <div>
              <p className="font-display text-sm font-extrabold tracking-tight text-ink">
                <span className="text-gold-600">NANS JCC</span> Niger Axis
              </p>
              <p className="text-[13px] text-muted">Entry received</p>
            </div>
          </div>

          <h1 className="mt-8 font-display text-3xl font-extrabold leading-tight tracking-tightest text-ink">
            Entry received
          </h1>
          <p className="mt-3 text-[17px] leading-relaxed text-muted">
            Your institution has been entered for {categorySummary}. Keep the
            reference below — quote it in any correspondence about this entry.
          </p>

          <div className="mt-8 rounded-sm border border-pine-800 bg-pine-800 px-5 py-4">
            <p className="font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-400">
              Entry reference
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold tracking-tight text-white">
              {entryReference}
            </p>
          </div>

          <dl className="mt-8 divide-y divide-line border-y border-line">
            {[
              ['Institution', institution],
              ['Contact', contactName],
              ['Confirmation sent to', contactEmail],
              ['Payment reference', paymentReference],
              ...enteredCategories.map((c) => [`${c.label} participants`, counts[c.key]]),
              ['Total participants', totalParticipants],
            ].map(([k, v]) => (
              <div key={k} className="flex items-baseline gap-6 py-3.5">
                <dt className="w-44 shrink-0 font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {k}
                </dt>
                <dd className="text-[15px] text-ink">{v}</dd>
              </div>
            ))}
          </dl>

          <PitchRule className="mt-8" />

          <h2 className="mt-8 font-display text-lg font-bold tracking-tight text-ink">
            What happens next
          </h2>
          <ol className="mt-3 space-y-2.5 text-[15px] leading-relaxed text-muted">
            <li>1. The organisers review your rosters against the entry rules.</li>
            <li>2. You are contacted on the number and email you supplied.</li>
            <li>3. Fixtures and venues are confirmed once entries close.</li>
          </ol>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button to="/" variant="solid">Back to home</Button>
            <Button to="/contact" variant="ghost">Contact the organisers</Button>
          </div>
        </div>
      </Container>
    </div>
  )
}
