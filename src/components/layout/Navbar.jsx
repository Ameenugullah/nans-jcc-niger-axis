import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import logo from '../../assets/logo.png'
import { association } from '../../config/association'
import { Button, Container } from '../ui'

const links = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/competition', label: 'Competition' },
  { to: '/eligibility', label: 'Eligibility' },
  { to: '/contact', label: 'Contact' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-pine-900">
      <Container>
        <div className="flex h-[70px] items-center justify-between gap-4">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-2 focus-visible:ring-offset-pine-900"
          >
            <img
              src={logo}
              alt=""
              width="44"
              height="44"
              className="h-11 w-11 shrink-0"
            />
            <span className="font-display text-[15px] font-extrabold leading-none tracking-tight text-white sm:text-base">
              <span className="text-gold-400">NANS JCC</span> Niger Axis
            </span>
            <span className="sr-only">{association.fullName} — home</span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === '/'}
                className={({ isActive }) =>
                  `rounded-sm px-3 py-2 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 ${
                    isActive ? 'text-gold-400' : 'text-white/75 hover:text-white'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Button to="/register" size="sm" className="hidden sm:inline-flex">
              Register your institution
            </Button>

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              className="grid h-11 w-11 place-items-center rounded-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 lg:hidden"
            >
              <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
              <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
                {open ? (
                  <path
                    d="M5 5l12 12M17 5L5 17"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M3 6h16M3 11h16M3 16h16"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>
      </Container>

      {open && (
        <div id="mobile-menu" className="border-t border-white/10 bg-pine-900 lg:hidden">
          <Container className="py-4">
            <nav className="flex flex-col" aria-label="Mobile">
              {links.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.to === '/'}
                  className={({ isActive }) =>
                    `border-b border-white/10 py-3.5 font-display text-[15px] font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 ${
                      isActive ? 'text-gold-400' : 'text-white/85'
                    }`
                  }
                >
                  {l.label}
                </NavLink>
              ))}
            </nav>
            <Button to="/register" size="md" className="mt-5 w-full">
              Register your institution
            </Button>
          </Container>
        </div>
      )}
    </header>
  )
}
