import { listInstitutions } from '../api'
import { useAdminQuery } from '../lib/useAdminQuery'
import { Alert, EmptyState } from '../../components/ui'
import { DeniedScreen, LoadingScreen, StatusBadge } from '../components'

export default function InstitutionsPage() {
  const { status, data: institutions, error } = useAdminQuery(() => listInstitutions(), [])

  if (status === 'loading') return <LoadingScreen label="Loading institutions" />
  if (status === 'denied') return <DeniedScreen>You do not have permission to view institutions.</DeniedScreen>
  if (status === 'error') {
    return (
      <Alert kind="error" title="Could not load institutions">
        {error?.message || 'Something went wrong. Try again in a moment.'}
      </Alert>
    )
  }
  if (!institutions?.length) {
    return <EmptyState title="No institutions yet" body="Institutions appear here once an entry is submitted." />
  }

  const groups = institutions.reduce((acc, inst) => {
    const list = acc[inst.type] || (acc[inst.type] = [])
    list.push(inst)
    return acc
  }, {})

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-extrabold tracking-tight text-ink">Institutions</h1>
        <p className="mt-1 text-sm text-muted">Read-only view of institutions with a submitted entry.</p>
      </div>

      {Object.entries(groups).map(([type, list]) => (
        <section key={type} className="rounded-sm border border-line bg-white">
          <h2 className="border-b border-line px-5 py-3 font-display text-[13px] font-bold uppercase tracking-[0.1em] text-muted">
            {type} ({list.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-line text-[12px] uppercase tracking-[0.06em] text-muted">
                  <th scope="col" className="px-5 py-3 font-semibold">Name</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Entries</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {list.map((inst) => (
                  <tr key={inst.name} className="border-b border-line last:border-0">
                    <td className="px-5 py-3">{inst.name}</td>
                    <td className="px-5 py-3">{inst.entryCount}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={inst.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  )
}
