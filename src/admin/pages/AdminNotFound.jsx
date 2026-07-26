import { Button } from '../../components/ui'

export default function AdminNotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-chalk px-5 text-center">
      <div>
        <p className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">
          404
        </p>
        <h1 className="mt-2 font-display text-xl font-extrabold tracking-tight text-ink">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-muted">This admin page doesn't exist.</p>
        <Button to="/admin" variant="solid" className="mt-6">
          Back to entries
        </Button>
      </div>
    </div>
  )
}
