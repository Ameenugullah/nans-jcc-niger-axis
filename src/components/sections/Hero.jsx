import logo from '../../assets/logo.png'
import { competition } from '../../config/competition'
import { Button, Container } from '../ui'

/**
 * Signature element: three offset ring clusters — one per festival
 * category (football, basketball, sack race) — rather than any single
 * sport's court or pitch markings. Line work in the crest's own gold, so
 * it reads as festival branding without depicting one sport over another.
 */
function FestivalMarks() {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 1200 620"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F0DCA8" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#F0DCA8" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <g stroke="url(#fade)" strokeWidth="1.5" fill="none">
        <circle cx="210" cy="180" r="150" />
        <circle cx="210" cy="180" r="96" />
        <circle cx="640" cy="460" r="170" />
        <circle cx="640" cy="460" r="110" />
        <circle cx="1010" cy="150" r="132" />
        <circle cx="1010" cy="150" r="82" />
      </g>
    </svg>
  )
}

const taglineLines = competition.tagline
  .split('. ')
  .map((line, i, all) => (i < all.length - 1 ? `${line}.` : line))

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-pine-900">
      <FestivalMarks />
      {/* low-contrast neutral texture, not tied to any one sport's surface */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        aria-hidden="true"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg,#fff 0 90px,transparent 90px 180px)',
        }}
      />

      <Container className="relative py-20 sm:py-24 lg:py-28">
        <div className="max-w-3xl">
          <div className="flex items-center gap-4 animate-rise">
            <img
              src={logo}
              alt=""
              width="72"
              height="72"
              className="h-16 w-16 shrink-0 sm:h-[72px] sm:w-[72px]"
            />
            <div className="min-w-0">
              <p className="font-display text-[15px] font-extrabold leading-tight tracking-tight text-white sm:text-lg">
                <span className="text-gold-400">NANS JCC</span> Niger Axis
              </p>
              <p className="text-[13px] leading-snug text-white/55">
                National Association of Nigerian Students · Joint Campus Council
              </p>
            </div>
          </div>

          <p
            className="mt-10 font-display text-xs font-semibold uppercase tracking-[0.2em] text-gold-400 animate-rise"
            style={{ animationDelay: '80ms' }}
          >
            Niger State · {competition.year}
          </p>

          <h1
            className="mt-4 font-display text-[32px] font-extrabold leading-[1.08] tracking-tightest text-white animate-rise sm:text-[44px] lg:text-[52px]"
            style={{ animationDelay: '140ms' }}
          >
            {taglineLines.map((line, i) => (
              <span key={line}>
                {i === taglineLines.length - 1 ? (
                  <span className="text-gold-400">{line}</span>
                ) : (
                  line
                )}
                {i < taglineLines.length - 1 && <br />}
              </span>
            ))}
          </h1>

          <p
            className="mt-6 max-w-xl text-[17px] leading-relaxed text-white/75 animate-rise sm:text-lg"
            style={{ animationDelay: '200ms' }}
          >
            {competition.intro}
          </p>

          <p
            className="mt-3 font-display text-sm font-semibold tracking-tight text-white/90 animate-rise"
            style={{ animationDelay: '240ms' }}
          >
            {competition.title}
          </p>

          <div
            className="mt-9 flex flex-col gap-3 animate-rise sm:flex-row"
            style={{ animationDelay: '300ms' }}
          >
            <Button to="/register" size="lg">
              Register your institution
            </Button>
            <Button to="/competition" variant="outline" size="lg">
              Learn about the festival
            </Button>
          </div>

          <p
            className="mt-7 inline-flex items-center gap-2.5 border-l-2 border-gold-500 pl-3 text-[13px] text-white/60 animate-rise"
            style={{ animationDelay: '360ms' }}
          >
            {competition.eligibilityNote}
          </p>
        </div>
      </Container>
    </section>
  )
}
