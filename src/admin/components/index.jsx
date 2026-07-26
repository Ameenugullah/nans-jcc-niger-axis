import { Alert, Spinner } from '../../components/ui'

const statusTones = {
  pending: 'bg-gold-200 text-gold-600',
  approved: 'bg-pine-500/15 text-pine-700',
  rejected: 'bg-clay/10 text-clay',
  paid: 'bg-pine-500/15 text-pine-700',
  unpaid: 'bg-clay/10 text-clay',
}

const statusLabels = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  paid: 'Paid',
  unpaid: 'Unpaid',
}

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[12px] font-semibold ${
        statusTones[status] || 'bg-line text-muted'
      }`}
    >
      {statusLabels[status] || status}
    </span>
  )
}

export function Pagination({ page, pageSize, total, onPageChange }) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  if (pageCount <= 1) return null

  return (
    <nav
      className="flex items-center justify-between gap-3 border-t border-line pt-4 text-[13px]"
      aria-label="Pagination"
    >
      <p className="text-muted">
        Page {page} of {pageCount} · {total} total
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="rounded-sm border border-line px-3 py-1.5 font-semibold text-ink transition-colors hover:bg-chalk disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600/40"
        >
          Previous
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          className="rounded-sm border border-line px-3 py-1.5 font-semibold text-ink transition-colors hover:bg-chalk disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600/40"
        >
          Next
        </button>
      </div>
    </nav>
  )
}

export function StatCard({ label, value }) {
  return (
    <div className="rounded-sm border border-line bg-white px-4 py-3">
      <p className="font-display text-xl font-extrabold tracking-tight text-ink">{value}</p>
      <p className="mt-0.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-muted">
        {label}
      </p>
    </div>
  )
}

export function StatsStrip({ stats }) {
  if (!stats) return null
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="status">
      <StatCard label="Total entries" value={stats.total} />
      <StatCard label="Pending" value={stats.pending} />
      <StatCard label="Approved" value={stats.approved} />
      <StatCard label="Total participants" value={stats.players} />
    </div>
  )
}

export function DeniedScreen({ children }) {
  return (
    <Alert kind="error" title="Access denied">
      {children || 'Your account does not have permission to view this.'}
    </Alert>
  )
}

export function LoadingScreen({ label = 'Loading' }) {
  return (
    <div className="grid min-h-[240px] place-items-center">
      <Spinner label={label} />
    </div>
  )
}
