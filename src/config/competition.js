/**
 * FESTIVAL DETAILS
 *
 * Values under "From the brief" are confirmed.
 * Everything else is empty, waiting on the association. Fill a value in and
 * it appears on the site automatically. Leave it empty and the site shows a
 * neutral dash instead of inventing something.
 */

export const competition = {
  // ── From the brief. Confirmed. ───────────────────────────────────
  title: 'NANS JCC Niger Axis Sports Festival 1.0',
  shortTitle: 'Sports Festival 1.0',
  year: '2026',
  tagline: 'One State. One Student Community. One Champion. Remontada Viva Aluta.',
  intro:
    'Bringing tertiary institutions across Niger State together through football, basketball and sack race — competition, community and sportsmanship.',
  eligibilityNote: 'Open to eligible tertiary institutions across Niger State',
  sports: 'Football, Basketball, Sack race',

  // ── Fill these in ────────────────────────────────────────────────
  registrationOpens: '',      // e.g. '1 September 2026'
  registrationDeadline: '',   // e.g. '30 September 2026'
  openingDate: '',            // e.g. '12 October 2026'
  closingDate: '',
  venue: '',                  // e.g. 'Bosso Campus Stadium, Minna'
  hostInstitution: '',
  format: '',                 // e.g. 'Group stage into knockout'
  institutionCap: '',         // e.g. '16 institutions'
  entryFee: '',               // e.g. 'NGN 5,000 per institution'
}

/**
 * The three categories every paying institution enters. Sizes are
 * MAXIMUMS — a roster under the max is valid and never treated as an
 * error. Only falling under `min` blocks submission. Sack race's `min`
 * equals its `max`, so it is rendered as exactly three fixed slots with
 * no add/remove controls at all.
 *
 * `positions: null` means the category has no positional role (sack race
 * is an individual race entry, not a team sport with positions).
 */
export const categories = [
  {
    key: 'football',
    label: 'Football',
    min: 11,
    max: 22,
    officialRoles: ['Coach', 'Manager'],
    positions: ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'],
  },
  {
    key: 'basketball',
    label: 'Basketball',
    min: 5,
    max: 12,
    officialRoles: ['Coach'],
    positions: ['Guard', 'Forward', 'Center'],
  },
  {
    key: 'sackRace',
    label: 'Sack race',
    min: 3,
    max: 3,
    officialRoles: ['Coach'],
    positions: null,
  },
]

/** Cards on the competition overview. Empty values render as a dash. */
export const overviewFacts = [
  { label: 'Festival', value: competition.title },
  { label: 'Sports', value: competition.sports },
  { label: 'State', value: 'Niger State, Nigeria' },
  { label: 'Format', value: competition.format },
  { label: 'Venue', value: competition.venue },
  { label: 'Opening date', value: competition.openingDate },
  { label: 'Registration closes', value: competition.registrationDeadline },
  { label: 'Entry fee', value: competition.entryFee },
]

/**
 * Eligibility criteria.
 * The first two come from the brief. Add the association's real rules to
 * the empty ones — or delete them if only two rules apply.
 */
export const eligibility = [
  {
    title: 'A tertiary institution in Niger State',
    body: 'Universities, polytechnics, colleges of education and monotechnics located in Niger State.',
    verified: true,
  },
  {
    title: 'One entry per institution',
    body: 'Each institution submits a single entry covering all three categories — football, basketball and sack race.',
    verified: true,
  },
  {
    title: '',   // e.g. 'Registered students only'
    body: '',    // e.g. 'Every participant must be a currently enrolled student.'
    verified: false,
  },
  {
    title: '',   // e.g. 'Roster sizes'
    body: '',
    verified: false,
  },
]

/** The registration steps, previewed on the home page. */
export const registrationSteps = [
  {
    n: 1,
    title: 'Institution & payment',
    body: 'Tell us which institution you represent, add a contact, and complete the one payment that covers all three categories.',
  },
  {
    n: 2,
    title: 'Football roster',
    body: 'Add your football official and up to 22 players.',
  },
  {
    n: 3,
    title: 'Basketball roster',
    body: 'Add your basketball official and up to 12 players.',
  },
  {
    n: 4,
    title: 'Sack race roster',
    body: 'Add your sack race official and exactly 3 participants.',
  },
]
