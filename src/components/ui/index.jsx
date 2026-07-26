import { Link } from 'react-router-dom'
import { isTBC } from '../../config/association'

export function Container({ className = '', children }) {
  return (
    <div className={`mx-auto w-full max-w-6xl px-5 sm:px-8 ${className}`}>{children}</div>
  )
}

const buttonBase =
  'inline-flex items-center justify-center gap-2 rounded-sm font-display font-semibold ' +
  'tracking-tight transition-colors duration-150 focus-visible:outline-none ' +
  'focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gold-500 ' +
  'disabled:opacity-55 disabled:cursor-not-allowed'

const buttonSizes = {
  sm: 'px-4 py-2 text-sm',
  md: 'px-6 py-3 text-[15px]',
  lg: 'px-8 py-4 text-base',
}

const buttonVariants = {
  primary: 'bg-gold-500 text-pine-950 hover:bg-gold-400 focus-visible:ring-offset-pine-900',
  solid: 'bg-pine-800 text-white hover:bg-pine-700 focus-visible:ring-offset-white',
  outline:
    'border border-white/35 text-white hover:bg-white/10 focus-visible:ring-offset-pine-900',
  ghost: 'border border-line text-ink hover:bg-chalk focus-visible:ring-offset-white',
}

export function Button({
  as = 'button',
  to,
  href,
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...rest
}) {
  const cls = `${buttonBase} ${buttonSizes[size]} ${buttonVariants[variant]} ${className}`
  if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>
  if (href) return <a href={href} className={cls} {...rest}>{children}</a>
  const Tag = as
  return <Tag className={cls} {...rest}>{children}</Tag>
}

export function Card({ className = '', children }) {
  return (
    <div className={`rounded-sm border border-line bg-white p-6 ${className}`}>{children}</div>
  )
}

/** Eyebrow + heading + optional lead paragraph. */
export function SectionHeader({ eyebrow, title, lead, tone = 'dark', align = 'left' }) {
  const isDark = tone === 'dark'
  return (
    <div className={`max-w-2xl ${align === 'center' ? 'mx-auto text-center' : ''}`}>
      {eyebrow && (
        <p
          className={`mb-3 font-display text-xs font-semibold uppercase tracking-[0.18em] ${
            isDark ? 'text-gold-600' : 'text-gold-400'
          }`}
        >
          {eyebrow}
        </p>
      )}
      <h2
        className={`font-display text-3xl font-extrabold leading-[1.08] tracking-tightest sm:text-4xl ${
          isDark ? 'text-ink' : 'text-white'
        }`}
      >
        {title}
      </h2>
      {lead && (
        <p
          className={`mt-4 text-[17px] leading-relaxed ${
            isDark ? 'text-muted' : 'text-white/70'
          }`}
        >
          {lead}
        </p>
      )}
    </div>
  )
}

/**
 * Renders a value, or a neutral dash when it hasn't been filled in yet.
 * Nothing is invented — an empty config value simply shows as "—".
 */
export function Pending({ children, className = '' }) {
  if (!isTBC(children)) return <span className={className}>{children}</span>
  return (
    <span className={`text-muted/50 ${className}`} title="Not confirmed yet">
      —
    </span>
  )
}

export function Alert({ kind = 'info', title, children }) {
  const tones = {
    info: 'border-line bg-chalk text-ink',
    error: 'border-clay/30 bg-clay/5 text-clay',
    success: 'border-pine-500/30 bg-pine-500/5 text-pine-700',
  }
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`rounded-sm border px-4 py-3 text-sm ${tones[kind]}`}
    >
      {title && <p className="font-display font-semibold">{title}</p>}
      {children && <div className={title ? 'mt-1' : ''}>{children}</div>}
    </div>
  )
}

export function Spinner({ label = 'Loading' }) {
  return (
    <span className="inline-flex items-center gap-2" role="status">
      <span
        aria-hidden="true"
        className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
      />
      <span className="sr-only">{label}</span>
    </span>
  )
}

export function EmptyState({ title, body, action }) {
  return (
    <div className="rounded-sm border border-dashed border-line px-6 py-10 text-center">
      <p className="font-display text-base font-semibold text-ink">{title}</p>
      {body && <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/** Pitch-line rule — the repeating structural motif, drawn from the sport. */
export function PitchRule({ className = '' }) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-line" />
      <span className="h-1.5 w-1.5 rotate-45 border border-gold-500" />
      <span className="h-px flex-1 bg-line" />
    </div>
  )
}
