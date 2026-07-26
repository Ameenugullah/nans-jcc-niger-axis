import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { listEntries } from '../api'
import { useAdminQuery } from '../lib/useAdminQuery'
import { Alert, EmptyState } from '../../components/ui'
import { SelectField, TextField } from '../../components/form'
import { Pagination, StatsStrip, StatusBadge } from '../components'

const PAGE_SIZE = 20

// SelectField (from components/form) uses each option string as both the
// value and the displayed label, so status/sort keys are mapped to a
// friendlier label here rather than changing that shared component.
const STATUS_LABELS = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' }
const SORT_LABELS = {
  date_desc: 'Newest first',
  date_asc: 'Oldest first',
  institution_asc: 'Institution A–Z',
}

const labelFor = (map, key) => map[key] || ''
const keyForLabel = (map, label) => Object.keys(map).find((k) => map[k] === label) || ''

export default function EntriesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') || ''
  const status = searchParams.get('status') || ''
  const sort = searchParams.get('sort') || 'date_desc'
  const page = Number(searchParams.get('page')) || 1

  const [searchInput, setSearchInput] = useState(q)

  useEffect(() => setSearchInput(q), [q])

  useEffect(() => {
    const t = setTimeout(() => {
      if (searchInput !== q) {
        const next = new URLSearchParams(searchParams)
        if (searchInput) next.set('q', searchInput)
        else next.delete('q')
        next.set('page', '1')
        setSearchParams(next, { replace: true })
      }
    }, 300)
    return () => clearTimeout(t)
  }, [searchInput])

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.set('page', '1')
    setSearchParams(next)
  }

  const params = useMemo(
    () => ({ search: q, status, sort, page, pageSize: PAGE_SIZE }),
    [q, status, sort, page],
  )

  const { status: queryStatus, data, error } = useAdminQuery(
    () => listEntries(params),
    [q, status, sort, page],
  )

  const [stats, setStats] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function loadStats() {
      const { total } = await listEntries({ page: 1, pageSize: 1 })
      const { items } = await listEntries({ page: 1, pageSize: total || 1 })
      if (cancelled) return
      setStats({
        total: items.length,
        pending: items.filter((e) => e.status === 'pending').length,
        approved: items.filter((e) => e.status === 'approved').length,
        players: items.reduce((sum, e) => sum + e.totalParticipants, 0),
      })
    }
    loadStats().catch(() => {
      if (!cancelled) setStats(null)
    })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-extrabold tracking-tight text-ink">Entries</h1>
        <p className="mt-1 text-sm text-muted">Review and action submitted festival entries.</p>
      </div>

      <StatsStrip stats={stats} />

      <div className="grid gap-3 sm:grid-cols-[1fr_180px_200px]">
        <TextField
          label="Search"
          placeholder="Institution or contact name"
          value={searchInput}
          onChange={setSearchInput}
        />
        <SelectField
          label="Status"
          placeholder="All statuses"
          options={Object.values(STATUS_LABELS)}
          value={labelFor(STATUS_LABELS, status)}
          onChange={(label) => updateParam('status', keyForLabel(STATUS_LABELS, label))}
        />
        <SelectField
          label="Sort by"
          options={Object.values(SORT_LABELS)}
          value={labelFor(SORT_LABELS, sort)}
          onChange={(label) => updateParam('sort', keyForLabel(SORT_LABELS, label))}
        />
      </div>

      {queryStatus === 'loading' && (
        <div className="rounded-sm border border-line bg-white p-10 text-center text-sm text-muted">
          Loading entries…
        </div>
      )}

      {queryStatus === 'denied' && (
        <Alert kind="error" title="Access denied">
          Your account does not have permission to view entries.
        </Alert>
      )}

      {queryStatus === 'error' && (
        <Alert kind="error" title="Could not load entries">
          {error?.message || 'Something went wrong. Try again in a moment.'}
        </Alert>
      )}

      {queryStatus === 'success' && data.items.length === 0 && (
        <EmptyState
          title="No entries match your filters"
          body="Try a different search term or clear the status filter."
        />
      )}

      {queryStatus === 'success' && data.items.length > 0 && (
        <div className="rounded-sm border border-line bg-white">
          {/* Desktop table */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-line text-[12px] uppercase tracking-[0.06em] text-muted">
                  <th scope="col" className="px-4 py-3 font-semibold">Reference</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Institution</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Contact</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Participants</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Submitted</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Payment</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((e) => (
                  <tr key={e.id} className="border-b border-line last:border-0 hover:bg-chalk">
                    <td className="px-4 py-3">
                      <Link
                        to={`/admin/entries/${e.id}`}
                        className="font-semibold text-pine-700 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600/40"
                      >
                        {e.reference}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{e.institution}</td>
                    <td className="px-4 py-3">{e.contact.name}</td>
                    <td className="px-4 py-3">{e.totalParticipants}</td>
                    <td className="px-4 py-3">{e.submittedAt}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={e.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={e.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="divide-y divide-line sm:hidden">
            {data.items.map((e) => (
              <li key={e.id} className="p-4">
                <Link
                  to={`/admin/entries/${e.id}`}
                  className="font-display font-semibold text-pine-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600/40"
                >
                  {e.institution}
                </Link>
                <p className="mt-0.5 text-muted">{e.contact.name}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted">
                  <span>{e.reference}</span>
                  <span>{e.totalParticipants} participants</span>
                  <span>{e.submittedAt}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <StatusBadge status={e.paymentStatus} />
                  <StatusBadge status={e.status} />
                </div>
              </li>
            ))}
          </ul>

          <div className="px-4 py-4">
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={data.total}
              onPageChange={(p) => updateParam('page', String(p))}
            />
          </div>
        </div>
      )}
    </div>
  )
}
