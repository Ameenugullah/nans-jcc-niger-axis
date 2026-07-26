import { Container } from '../ui'

export default function PageHead({ eyebrow, title, lead }) {
  return (
    <div className="border-b border-line bg-white">
      <Container className="py-12 sm:py-16">
        {eyebrow && (
          <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-3 max-w-3xl font-display text-3xl font-extrabold leading-[1.05] tracking-tightest text-ink sm:text-[42px]">
          {title}
        </h1>
        {lead && (
          <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-muted">{lead}</p>
        )}
      </Container>
    </div>
  )
}
