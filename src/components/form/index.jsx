import { useId } from 'react'

const fieldBase =
  'w-full rounded-sm border bg-white px-3.5 py-2.5 text-[15px] text-ink ' +
  'placeholder:text-muted/55 transition-colors focus:outline-none focus:ring-2 ' +
  'focus:ring-pine-600/25 disabled:bg-chalk disabled:text-muted'

const borderFor = (error, touched) =>
  error && touched ? 'border-clay focus:border-clay' : 'border-line focus:border-pine-600'

function Label({ htmlFor, children, required }) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block font-display text-[13px] font-semibold tracking-tight text-ink"
    >
      {children}
      {required && (
        <span className="ml-1 text-clay" aria-hidden="true">
          *
        </span>
      )}
    </label>
  )
}

function Hint({ id, error, touched, help }) {
  if (error && touched)
    return (
      <p id={id} className="mt-1.5 text-[13px] text-clay">
        {error}
      </p>
    )
  if (help)
    return (
      <p id={id} className="mt-1.5 text-[13px] text-muted">
        {help}
      </p>
    )
  return null
}

export function TextField({
  label,
  value,
  onChange,
  onBlur,
  error,
  touched,
  help,
  required,
  type = 'text',
  ...rest
}) {
  const id = useId()
  const hintId = `${id}-hint`
  const invalid = Boolean(error && touched)
  return (
    <div>
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      <input
        id={id}
        type={type}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={invalid || undefined}
        aria-describedby={error || help ? hintId : undefined}
        className={`${fieldBase} ${borderFor(error, touched)}`}
        {...rest}
      />
      <Hint id={hintId} error={error} touched={touched} help={help} />
    </div>
  )
}

export function SelectField({
  label,
  value,
  onChange,
  onBlur,
  error,
  touched,
  help,
  required,
  options = [],
  placeholder = 'Select an option',
}) {
  const id = useId()
  const hintId = `${id}-hint`
  const invalid = Boolean(error && touched)
  return (
    <div>
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      <select
        id={id}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={invalid || undefined}
        aria-describedby={error || help ? hintId : undefined}
        className={`${fieldBase} ${borderFor(error, touched)} appearance-none bg-[length:16px] bg-[right_0.9rem_center] bg-no-repeat pr-10`}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='%235C6B63'%3E%3Cpath d='M5.5 7.5 10 12l4.5-4.5' stroke='%235C6B63' stroke-width='1.6' fill='none' stroke-linecap='round'/%3E%3C/svg%3E\")",
        }}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <Hint id={hintId} error={error} touched={touched} help={help} />
    </div>
  )
}

/** Phone entry with a fixed +234 prefix, matching the association's form. */
export function PhoneField({ label, value, onChange, onBlur, error, touched, help, required }) {
  const id = useId()
  const hintId = `${id}-hint`
  const invalid = Boolean(error && touched)
  return (
    <div>
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      <div
        className={`flex overflow-hidden rounded-sm border ${borderFor(error, touched)} bg-white focus-within:ring-2 focus-within:ring-pine-600/25`}
      >
        <span className="grid select-none place-items-center border-r border-line bg-chalk px-3 font-display text-[14px] font-semibold text-muted">
          +234
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="803 123 4567"
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          aria-invalid={invalid || undefined}
          aria-describedby={error || help ? hintId : undefined}
          className="w-full px-3.5 py-2.5 text-[15px] text-ink placeholder:text-muted/55 focus:outline-none"
        />
      </div>
      <Hint id={hintId} error={error} touched={touched} help={help} />
    </div>
  )
}

export function FieldGrid({ children, cols = 2 }) {
  return (
    <div className={`grid gap-5 ${cols === 2 ? 'sm:grid-cols-2' : ''}`}>{children}</div>
  )
}
