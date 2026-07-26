import { Link } from 'react-router-dom'
import logo from '../../assets/logo.png'
import { association, isTBC } from '../../config/association'
import { competition } from '../../config/competition'
import { Button, Container, Pending } from '../ui'

const nav = [
  { to: '/about', label: 'About' },
  { to: '/competition', label: 'Competition' },
  { to: '/eligibility', label: 'Eligibility' },
  { to: '/register', label: 'Register' },
  { to: '/contact', label: 'Contact' },
]

export default function Footer() {
  const year = new Date().getFullYear()
  const socials = Object.entries(association.socials).filter(([, v]) => !isTBC(v))

  return (
    <footer className="bg-pine-950 text-white/70">
      <Container className="py-14">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1.2fr]">
          <div>
            <div className="flex items-center gap-3">
              <img src={logo} alt="" width="52" height="52" className="h-12 w-12" />
              <div>
                <p className="font-display text-base font-extrabold leading-tight tracking-tight text-white">
                  <span className="text-gold-400">NANS JCC</span> Niger Axis
                </p>
                <p className="text-[13px] leading-tight text-white/55">
                  Joint Campus Council
                </p>
              </div>
            </div>
            <p className="mt-5 max-w-sm text-sm leading-relaxed">
              {association.fullName}. Organisers of the{' '}
              {competition.shortTitle} in Niger State, Nigeria.
            </p>
          </div>

          <nav aria-label="Footer">
            <h2 className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
              Pages
            </h2>
            <ul className="mt-4 space-y-2.5">
              {nav.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="text-sm text-white/70 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
              Contact
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              {!isTBC(association.email) && (
                <div>
                  <dt className="text-white/45">Email</dt>
                  <dd className="mt-0.5">
                    <a className="hover:text-white" href={`mailto:${association.email}`}>
                      {association.email}
                    </a>
                  </dd>
                </div>
              )}
              {!isTBC(association.phonePrimary) && (
                <div>
                  <dt className="text-white/45">Phone</dt>
                  <dd className="mt-0.5">
                    <a className="hover:text-white" href={`tel:${association.phonePrimary}`}>
                      {association.phonePrimary}
                    </a>
                  </dd>
                </div>
              )}
              {isTBC(association.email) && isTBC(association.phonePrimary) && (
                <p className="text-white/40">Contact details coming soon.</p>
              )}
            </dl>

            {socials.length > 0 && (
              <ul className="mt-5 flex gap-3">
                {socials.map(([k, v]) => (
                  <li key={k}>
                    <a href={v} className="text-sm capitalize hover:text-white">
                      {k}
                    </a>
                  </li>
                ))}
              </ul>
            )}

            <Button to="/register" size="sm" className="mt-6">
              Register your institution
            </Button>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-white/10 pt-6 text-[13px] text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {association.shortName}. All rights reserved.
          </p>
          <p>{competition.title}</p>
        </div>
      </Container>
    </footer>
  )
}
