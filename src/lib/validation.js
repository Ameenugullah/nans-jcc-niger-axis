/** Field-level validators. Each returns an error string, or '' when valid. */

export const required = (label) => (v) =>
  String(v ?? '').trim() ? '' : `${label} is required`

export const minLength = (n, label) => (v) =>
  String(v ?? '').trim().length >= n ? '' : `${label} must be at least ${n} characters`

export const email = (v) => {
  const s = String(v ?? '').trim()
  if (!s) return 'Email address is required'
  // Deliberately permissive: catches typos, rejects nothing legitimate.
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)
    ? ''
    : 'Enter a valid email address, like team@institution.edu.ng'
}

/** Nigerian mobile, entered without the +234 prefix the field supplies. */
export const nigerianPhone = (v) => {
  const digits = String(v ?? '').replace(/\D/g, '')
  if (!digits) return 'Phone number is required'
  const local = digits.replace(/^234/, '').replace(/^0/, '')
  if (local.length !== 10) return 'Enter a 10-digit number, like 803 123 4567'
  return ''
}

/** Matric numbers vary by institution, so we only check for substance. */
export const matricNumber = (v) => {
  const s = String(v ?? '').trim()
  if (!s) return 'Matric number is required'
  if (s.length < 4) return 'Enter the full matric number'
  return ''
}

export const dateOfBirth = (v) => {
  const s = String(v ?? '').trim()
  if (!s) return 'Date of birth is required'
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return 'Enter a valid date'
  const now = new Date()
  if (d > now) return 'Date of birth cannot be in the future'
  const age = (now - d) / (365.25 * 24 * 3600 * 1000)
  if (age < 14) return 'Player must be at least 14 years old'
  if (age > 45) return 'Check this date — it gives an age over 45'
  return ''
}

export const runAll = (value, validators = []) => {
  for (const fn of validators) {
    const err = fn(value)
    if (err) return err
  }
  return ''
}
