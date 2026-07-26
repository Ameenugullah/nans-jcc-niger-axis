/**
 * ASSOCIATION IDENTITY
 *
 * VERIFIED values were read directly off the association crest supplied by
 * the client. Don't change them.
 *
 * Everything else is an empty string, waiting on the association. Fill a
 * value in and it appears on the site automatically — no other file needs
 * to change. Leave it empty and the site quietly omits it.
 */

export const TBC = ''

export const association = {
  // VERIFIED — read from the crest. Do not change.
  fullName:
    'National Association of Nigerian Students, Joint Campus Council (JCC) — Niger Axis',
  shortName: 'NANS JCC Niger Axis',
  initials: 'NANS JCC',
  axis: 'Niger Axis',

  // ── Fill these in ────────────────────────────────────────────────
  email: '',          // e.g. 'jccnigeraxis@gmail.com'
  phonePrimary: '',   // e.g. '08105171625'
  phoneSecondary: '',
  address: '',        // e.g. 'JCC Secretariat, Minna, Niger State'

  socials: {
    facebook: '',     // full URL, e.g. 'https://facebook.com/...'
    instagram: '',
    x: '',
    whatsapp: '',
  },
}

/**
 * Founders of the Sports Festival, client-supplied. Editable here in one
 * place rather than hardcoded into a component.
 */
export const founders = [
  {
    name: 'Comr. Lukman Aminu Gullah',
    role: 'Director of Sports & Socials',
  },
  {
    name: 'Comr. Mustapha Yunusa',
    alias: 'Mandate',
    role: 'Chairman, NANS JCC Niger Axis',
  },
]

/** True when a config value has not been filled in yet. */
export const isTBC = (v) => v === undefined || v === null || String(v).trim() === ''
