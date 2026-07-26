import { nigerianPhone, required, runAll } from '../../lib/validation'
import { FieldGrid, PhoneField, SelectField, TextField } from '../form'

/**
 * Reserves a fixed footprint for label + input + a potential TWO-line
 * wrapped hint (the existing email-format error message is long enough to
 * wrap at 390px in a single-column card), so whichever field sits inside
 * never shifts sibling content when a validation message appears or
 * disappears. Wraps every field call site in the registration flow rather
 * than touching the shared Hint/TextField internals.
 */
export function FieldSlot({ children, className = '' }) {
  return <div className={`min-h-[112px] ${className}`}>{children}</div>
}

/** Name / role / phone for one category's official (coach or manager). */
export function OfficialFields({ official, dispatch, officialRoles, categoryLabel }) {
  const set = (field) => (value) => dispatch({ type: 'update', field, value })
  const blur = (field, validators) => () => {
    dispatch({ type: 'touchField', field })
    dispatch({ type: 'validateField', field, message: runAll(official[field], validators) })
  }

  return (
    <FieldGrid>
      <FieldSlot>
        <TextField
          label={`${categoryLabel} official — full name`}
          required
          placeholder="Coach or manager's name"
          value={official.name}
          onChange={set('name')}
          onBlur={blur('name', [required('Official name')])}
          error={official.errors.name}
          touched={official.touched.name}
        />
      </FieldSlot>
      {officialRoles.length > 1 && (
        <FieldSlot>
          <SelectField
            label="Role"
            required
            options={officialRoles}
            value={official.role}
            onChange={set('role')}
            onBlur={blur('role', [required('Role')])}
            error={official.errors.role}
            touched={official.touched.role}
          />
        </FieldSlot>
      )}
      <FieldSlot>
        <PhoneField
          label="Phone number"
          required
          value={official.phone}
          onChange={set('phone')}
          onBlur={blur('phone', [nigerianPhone])}
          error={official.errors.phone}
          touched={official.touched.phone}
        />
      </FieldSlot>
    </FieldGrid>
  )
}

/** Dismissible inline removal-undo strip — never a blocking modal. */
export function UndoBanner({ message, onUndo, onDismiss }) {
  if (!message) return null
  return (
    <div
      role="status"
      className="mb-4 flex items-center justify-between gap-3 rounded-sm border border-gold-500/40 bg-gold-200/40 px-4 py-3 text-[14px] text-ink"
    >
      <span>{message}</span>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onUndo}
          className="min-h-11 rounded-sm px-3 font-display text-[13px] font-semibold text-pine-700 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600/40"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-sm text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600/40"
        >
          ×
        </button>
      </div>
    </div>
  )
}

/** Top-of-form problem list on a failed submit, one entry per category. */
export function ErrorSummary({ problems, onJump }) {
  if (!problems.length) return null
  return (
    <div role="alert" className="mb-6 rounded-sm border border-clay/30 bg-clay/5 px-5 py-4">
      <p className="font-display text-sm font-bold text-clay">
        {problems.length === 1
          ? '1 problem to fix before you can submit'
          : `${problems.length} problems to fix before you can submit`}
      </p>
      <ul className="mt-2 space-y-1.5 text-[14px] text-ink">
        {problems.map((p) => (
          <li key={p.key}>
            <button
              type="button"
              onClick={() => onJump(p.key)}
              className="rounded-sm text-left underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay/40"
            >
              {p.message}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
