import { Link } from 'react-router-dom'
import {
  competition,
  buildOverviewFacts,
  eligibility,
  registrationSteps,
} from '../../config/competition'
import { association, founders, isTBC } from '../../config/association'
import { usePublicSettings } from '../../hooks/usePublicSettings'
import { Button, Card, Container, Pending, PitchRule, SectionHeader } from '../ui'

/* ---------------------------------------------------------------- About */

export function About() {
  return (
    <section className="bg-white py-20 sm:py-24">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <div>
            <SectionHeader
              eyebrow="About the festival"
              title="A unifying platform, founded by students, for students."
            />
            <div className="mt-6 space-y-5 text-[17px] leading-relaxed text-muted">
              <p>
                The {competition.title} was founded during the tenure of{' '}
                {founders[0].name}, {founders[0].role}, and {founders[1].name}{' '}
                (popularly known as {founders[1].alias}), {founders[1].role}.
              </p>
              <p>
                This festival was envisioned as a unifying platform to promote
                sportsmanship, solidarity, and advocacy among Niger State's
                tertiary institutions. It brings together thousands of youths
                and students cutting across campuses to celebrate athletic
                excellence, foster unity, and strengthen the collective voice
                of the student community.
              </p>
              <p>
                More than just a competition, the festival embodies the spirit
                of teamwork, resilience, and service. It stands as a symbol of
                renewed student energy and purpose, reinforcing the mantra:
              </p>
            </div>

            <blockquote className="mt-7 border-l-2 border-gold-500 pl-5">
              <p className="font-display text-xl font-bold leading-snug tracking-tight text-ink sm:text-2xl">
                "{competition.tagline}"
              </p>
            </blockquote>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                h: 'Institutions',
                p: 'Universities, polytechnics, colleges of education and monotechnics across the state.',
              },
              {
                h: 'Students',
                p: 'Rosters made up of registered students representing their own campus.',
              },
              {
                h: 'Sportsmanship',
                p: 'Competitive football, basketball and sack race played to the spirit of fair play.',
              },
              {
                h: 'Community',
                p: 'Fixtures that bring campuses, staff and supporters together across three categories.',
              },
            ].map((c) => (
              <Card key={c.h} className="flex flex-col justify-between">
                <span
                  aria-hidden="true"
                  className="mb-4 inline-block h-8 w-8 rounded-full border-2 border-gold-500"
                />
                <div>
                  <h3 className="font-display text-lg font-bold tracking-tight text-ink">
                    {c.h}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{c.p}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------- Overview */

export function CompetitionOverview() {
  const { competition: liveCompetition } = usePublicSettings()
  const overviewFacts = buildOverviewFacts(liveCompetition)
  return (
    <section className="bg-chalk py-20 sm:py-24">
      <Container>
        <SectionHeader
          eyebrow="Competition"
          title="What we can confirm so far"
          lead="Details still being finalised by the association are marked. This page updates as they are confirmed."
        />
        <dl className="mt-10 grid gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {overviewFacts.map((f) => (
            <div key={f.label} className="bg-white p-5">
              <dt className="font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                {f.label}
              </dt>
              <dd className="mt-2 font-display text-[15px] font-bold leading-snug tracking-tight text-ink">
                <Pending>{f.value}</Pending>
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  )
}

/* ---------------------------------------------------------- Eligibility */

export function Eligibility({ compact = false }) {
  return (
    <section className={`bg-white ${compact ? 'py-16' : 'py-20 sm:py-24'}`}>
      <Container>
        <SectionHeader
          eyebrow="Eligibility"
          title="Can your institution enter?"
          lead="Read this before you start the form — it takes a minute and saves your institution a rejected entry."
        />
        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {eligibility
            .filter((e) => e.title && e.title.trim())
            .map((e) => (
            <li key={e.title}>
              <Card className="flex h-full gap-4">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                    e.verified ? 'bg-pine-800 text-white' : 'border border-dashed border-gold-500 text-gold-600'
                  }`}
                >
                  <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true">
                    <path
                      d="M2.5 6.8 5 9.3l5.5-5.6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <div>
                  <h3 className="font-display text-base font-bold tracking-tight text-ink">
                    {e.title}
                  </h3>
                  {e.body && e.body.trim() && (
                    <div className="mt-1.5 text-sm leading-relaxed text-muted">
                      {e.body}
                    </div>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-muted">
          Unsure whether you qualify?{' '}
          <Link to="/contact" className="font-semibold text-pine-700 underline underline-offset-2">
            Ask the organisers
          </Link>{' '}
          before submitting.
        </p>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------- How to register */

export function HowToRegister() {
  return (
    <section className="bg-chalk py-20 sm:py-24">
      <Container>
        <SectionHeader
          eyebrow="Registration"
          title="One payment, one sitting, three categories"
          lead="Have your rosters to hand before you start. You will need each participant's matric number for football, basketball and sack race."
        />
        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {registrationSteps.map((s) => (
            <li key={s.n}>
              <Card className="h-full">
                <span className="font-display text-4xl font-extrabold leading-none tracking-tightest text-gold-500">
                  {String(s.n).padStart(2, '0')}
                </span>
                <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-ink">
                  {s.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
              </Card>
            </li>
          ))}
        </ol>
        <PitchRule className="mt-12" />
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------- CTA band */

export function CtaBand() {
  return (
    <section className="relative overflow-hidden bg-pine-800 py-20 sm:py-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg,#fff 0 70px,transparent 70px 140px)',
        }}
      />
      <Container className="relative text-center">
        <h2 className="mx-auto max-w-2xl font-display text-3xl font-extrabold leading-[1.05] tracking-tightest text-white sm:text-5xl">
          Your institution. Your festival.{' '}
          <span className="text-gold-400">Your moment.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-white/75">
          Entries are open to tertiary institutions across Niger State. One
          payment covers football, basketball and sack race — put your
          institution forward in any or all of them.
        </p>
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <Button to="/register" size="lg">
            Register your institution
          </Button>
          <Button to="/eligibility" variant="outline" size="lg">
            Check eligibility first
          </Button>
        </div>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------- Contact */

export function Contact() {
  const rows = [
    { label: 'Email', value: association.email, href: (v) => `mailto:${v}` },
    { label: 'Phone', value: association.phonePrimary, href: (v) => `tel:${v}` },
    { label: 'Alt. phone', value: association.phoneSecondary, href: (v) => `tel:${v}` },
    { label: 'Office', value: association.address },
  ]
  return (
    <section className="bg-white py-20 sm:py-24">
      <Container>
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <SectionHeader
            eyebrow="Contact"
            title="Talk to the organisers"
            lead="Questions about eligibility, fixtures or your entry — the Joint Campus Council secretariat can help."
          />
          <dl className="divide-y divide-line border-y border-line">
            {rows.map((r) => (
              <div key={r.label} className="flex items-baseline gap-6 py-4">
                <dt className="w-24 shrink-0 font-display text-[13px] font-semibold uppercase tracking-[0.14em] text-muted">
                  {r.label}
                </dt>
                <dd className="text-[15px] text-ink">
                  {isTBC(r.value) ? (
                    <Pending>{r.value}</Pending>
                  ) : r.href ? (
                    <a className="underline underline-offset-2" href={r.href(r.value)}>
                      {r.value}
                    </a>
                  ) : (
                    r.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Container>
    </section>
  )
}
