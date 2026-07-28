import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getEntry, updateEntryStatus } from '../api'
import { useAdminQuery } from '../lib/useAdminQuery'
import { categories } from '../../config/competition'
import { Alert, Button, EmptyState } from '../../components/ui'
import { DeniedScreen, LoadingScreen, StatusBadge } from '../components'

export default function EntryDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const fetchEntry = useCallback(() => getEntry(id), [id])
  const { status, data: entry, error, refetch } = useAdminQuery(fetchEntry, [id])

  const [pendingAction, setPendingAction] = useState(null)
  const [actionError, setActionError] = useState('')
  const [localStatus, setLocalStatus] = useState(null)

  // Reset per-entry local state when navigating between entries, so a
  // previous entry's optimistic status/error doesn't leak into the next.
  useEffect(() => {
    setPendingAction(null)
    setActionError('')
    setLocalStatus(null)
  }, [id])

  const currentStatus = localStatus ?? entry?.status

  const act = async (nextStatus) => {
    const previous = currentStatus
    setActionError('')
    setPendingAction(nextStatus)
    setLocalStatus(nextStatus)
    try {
      const updated = await updateEntryStatus(id, nextStatus)
      setLocalStatus(updated.status)
    } catch (err) {
      setLocalStatus(previous)
      if (err.status === 401) {
        navigate('/admin/login', { replace: true })
        return
      }
      if (err.status === 403) {
        setActionError('You do not have permission to change this entry.')
      } else {
        setActionError(err.message || `Could not ${nextStatus === 'approved' ? 'approve' : 'reject'} this entry.`)
      }
    } finally {
      setPendingAction(null)
    }
  }

  if (status === 'loading') return <LoadingScreen label="Loading entry" />
  if (status === 'denied') return <DeniedScreen>You do not have permission to view this entry.</DeniedScreen>
  if (status === 'error') {
    return (
      <Alert kind="error" title="Could not load this entry">
        {error?.message || 'Something went wrong. Try again in a moment.'}
      </Alert>
    )
  }
  if (!entry) return <EmptyState title="Entry not found" />

  return (
    <div className="space-y-6">
      <Link
        to="/admin"
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-pine-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600/40"
      >
        ← Back to entries
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-gold-600">
            {entry.reference}
          </p>
          <h1 className="mt-1 font-display text-xl font-extrabold tracking-tight text-ink">
            {entry.institution}
          </h1>
        </div>
        <div className="flex items-center gap-3" role="status">
          <StatusBadge status={entry.paymentStatus} />
          <StatusBadge status={currentStatus} />
        </div>
      </div>

      {actionError && (
        <Alert kind="error" title="Action failed">
          {actionError}
        </Alert>
      )}

      {entry.paymentStatus !== 'paid' && (
        <Alert kind="error" title="Payment not confirmed">
          This entry's payment status is "{entry.paymentStatus}", not "paid". Approving is
          disabled until Paystack confirms payment.
        </Alert>
      )}

      <div className="flex flex-wrap gap-3">
        <Button
          variant="solid"
          disabled={pendingAction !== null || currentStatus === 'approved' || entry.paymentStatus !== 'paid'}
          onClick={() => act('approved')}
        >
          {pendingAction === 'approved' ? 'Approving…' : 'Approve'}
        </Button>
        <Button
          variant="ghost"
          disabled={pendingAction !== null || currentStatus === 'rejected'}
          onClick={() => act('rejected')}
        >
          {pendingAction === 'rejected' ? 'Rejecting…' : 'Reject'}
        </Button>
        <Button variant="ghost" onClick={refetch} disabled={pendingAction !== null}>
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-sm border border-line bg-white p-5">
          <h2 className="font-display text-[13px] font-bold uppercase tracking-[0.1em] text-muted">
            Institution
          </h2>
          <dl className="mt-3 space-y-2 text-[14px]">
            <div>
              <dt className="text-muted">Name</dt>
              <dd className="font-semibold text-ink">{entry.institution}</dd>
            </div>
            <div>
              <dt className="text-muted">Type</dt>
              <dd className="text-ink">{entry.institutionType}</dd>
            </div>
            <div>
              <dt className="text-muted">Campus / LGA</dt>
              <dd className="text-ink">{entry.campus}</dd>
            </div>
            <div>
              <dt className="text-muted">Submitted</dt>
              <dd className="text-ink">{entry.submittedAt}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-sm border border-line bg-white p-5">
          <h2 className="font-display text-[13px] font-bold uppercase tracking-[0.1em] text-muted">
            Contact
          </h2>
          <dl className="mt-3 space-y-2 text-[14px]">
            <div>
              <dt className="text-muted">Name</dt>
              <dd className="font-semibold text-ink">{entry.contact.name}</dd>
            </div>
            <div>
              <dt className="text-muted">Phone</dt>
              <dd className="text-ink">{entry.contact.phone}</dd>
            </div>
            <div>
              <dt className="text-muted">Email</dt>
              <dd className="text-ink">{entry.contact.email}</dd>
            </div>
            <div>
              <dt className="text-muted">Payment reference</dt>
              <dd className="font-semibold text-ink">{entry.paymentReference}</dd>
            </div>
          </dl>
        </section>
      </div>

      {categories.map((category) => {
        const roster = entry.rosters[category.key]

        if (!roster) {
          return (
            <section
              key={category.key}
              className="rounded-sm border border-dashed border-line bg-white p-5"
            >
              <h2 className="font-display text-[13px] font-bold uppercase tracking-[0.1em] text-muted">
                {category.label}
              </h2>
              <p className="mt-2 text-sm text-muted">Not entered for this category.</p>
            </section>
          )
        }

        return (
          <section key={category.key} className="rounded-sm border border-line bg-white">
            <div className="border-b border-line px-5 py-3">
              <h2 className="font-display text-[13px] font-bold uppercase tracking-[0.1em] text-muted">
                {category.label} ({roster.players.length})
              </h2>
              <p className="mt-1 text-[13px] text-ink">
                Official: <span className="font-semibold">{roster.official.name}</span>
                {' · '}
                {roster.official.role} · {roster.official.phone}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line text-[12px] uppercase tracking-[0.06em] text-muted">
                    <th scope="col" className="px-5 py-3 font-semibold">Name</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Matric number</th>
                    {category.positions && (
                      <th scope="col" className="px-5 py-3 font-semibold">Position</th>
                    )}
                    <th scope="col" className="px-5 py-3 font-semibold">Date of birth</th>
                  </tr>
                </thead>
                <tbody>
                  {roster.players.map((p) => (
                    <tr key={p.id} className="border-b border-line last:border-0">
                      <td className="px-5 py-3">{p.name}</td>
                      <td className="px-5 py-3">{p.matric}</td>
                      {category.positions && <td className="px-5 py-3">{p.position}</td>}
                      <td className="px-5 py-3">{p.dob}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )
      })}
    </div>
  )
}
