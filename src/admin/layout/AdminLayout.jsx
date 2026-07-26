import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { signOut } from '../api'

const links = [
  { to: '/admin', label: 'Entries', end: true },
  { to: '/admin/institutions', label: 'Institutions', end: false },
  { to: '/admin/settings', label: 'Settings', end: false },
]

function NavItem({ to, end, label, onNavigate }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        `block rounded-sm px-3 py-2 text-[13px] font-semibold tracking-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 ${
          isActive ? 'bg-pine-800 text-white' : 'text-ink/75 hover:bg-chalk hover:text-ink'
        }`
      }
    >
      {label}
    </NavLink>
  )
}

export default function AdminLayout() {
  const { user } = useOutletContext()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()

  useEffect(() => setSidebarOpen(false), [pathname])

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [sidebarOpen])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setSidebarOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const handleSignOut = async () => {
    await signOut()
    navigate('/admin/login', { replace: true })
  }

  const sidebarNav = (
    <nav className="space-y-1 p-3" aria-label="Admin">
      {links.map((l) => (
        <NavItem key={l.to} {...l} onNavigate={() => setSidebarOpen(false)} />
      ))}
    </nav>
  )

  return (
    <div className="min-h-screen bg-chalk font-body text-ink">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-sm focus:bg-white focus:px-4 focus:py-2 focus:font-display focus:font-semibold focus:text-ink"
      >
        Skip to content
      </a>

      {/* Topbar */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-white px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-expanded={sidebarOpen}
            aria-controls="admin-sidebar"
            className="grid h-9 w-9 place-items-center rounded-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600/40 lg:hidden"
          >
            <span className="sr-only">{sidebarOpen ? 'Close menu' : 'Open menu'}</span>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M2 5h16M2 10h16M2 15h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
          <span className="font-display text-[13px] font-bold uppercase tracking-[0.14em] text-ink">
            Admin
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden text-[13px] text-muted sm:inline">{user?.username}</span>
          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-sm border border-line px-3 py-1.5 text-[13px] font-semibold text-ink transition-colors hover:bg-chalk focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600/40"
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="flex">
        {/* Desktop sidebar */}
        <aside
          id="admin-sidebar"
          className="hidden w-56 shrink-0 border-r border-line bg-white lg:block"
        >
          {sidebarNav}
        </aside>

        {/* Mobile slide-over sidebar */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-30 lg:hidden">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setSidebarOpen(false)}
              className="absolute inset-0 bg-ink/40"
            />
            <aside className="relative h-full w-64 border-r border-line bg-white shadow-lg">
              {sidebarNav}
            </aside>
          </div>
        )}

        <main id="admin-main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <Outlet context={{ user }} />
        </main>
      </div>
    </div>
  )
}
