// PLACEHOLDER DATA — development only.
// Never imported in a production build. Delete once the API is live.
//
// Loaded only by src/admin/api.js, only behind `if (import.meta.env.DEV)`,
// via a dynamic import — never imported directly by any screen.

import { categories, competition } from '../config/competition'
import { association } from '../config/association'

const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms))

function httpError(status, message) {
  const err = new Error(message)
  err.status = status
  return err
}

// Confirmed real institutions (user-provided).
const REAL_INSTITUTIONS = [
  { name: 'Federal University of Technology, Minna', type: 'University', campus: 'Bosso, Minna' },
  { name: 'Ibrahim Badamasi Babangida University, Lapai', type: 'University', campus: 'Lapai' },
  { name: 'Niger State Polytechnic, Zungeru', type: 'Polytechnic', campus: 'Zungeru' },
  { name: 'Federal Polytechnic, Bida', type: 'Polytechnic', campus: 'Bida' },
  { name: 'College of Education, Minna', type: 'College of Education', campus: 'Minna' },
]

// Synthetic — invented for volume, not verified real institutions. Built
// from real Niger State town names paired with generic type nouns, so the
// list stays geographically plausible without asserting a specific real
// campus exists.
const SAMPLE_INSTITUTIONS = [
  { name: 'Sample College of Education, Kontagora', type: 'College of Education', campus: 'Kontagora' },
  { name: 'Sample University of Science and Technology, Suleja', type: 'University', campus: 'Suleja' },
  { name: 'Sample Polytechnic, Agaie', type: 'Polytechnic', campus: 'Agaie' },
  { name: 'Sample College of Agriculture, Mokwa', type: 'Monotechnic', campus: 'Mokwa' },
  { name: 'Sample College of Health Technology, Zungeru', type: 'Monotechnic', campus: 'Zungeru' },
  { name: 'Sample School of Nursing and Midwifery, Minna', type: 'Monotechnic', campus: 'Minna' },
  { name: 'Sample College of Education, Kagara', type: 'College of Education', campus: 'Kagara' },
  { name: 'Sample Polytechnic, New Bussa', type: 'Polytechnic', campus: 'New Bussa' },
  { name: 'Sample University, Kontagora', type: 'University', campus: 'Kontagora' },
  { name: 'Sample College of Arts and Science, Bida', type: 'Other tertiary institution', campus: 'Bida' },
  { name: 'Sample Polytechnic, Lapai', type: 'Polytechnic', campus: 'Lapai' },
  { name: 'Sample College of Education, Agaie', type: 'College of Education', campus: 'Agaie' },
  { name: 'Sample School of Health Technology, Suleja', type: 'Monotechnic', campus: 'Suleja' },
  { name: 'Sample Polytechnic, Kagara', type: 'Polytechnic', campus: 'Kagara' },
  { name: 'Sample University, New Bussa', type: 'University', campus: 'New Bussa' },
  { name: 'Sample College of Nursing Sciences, Bida', type: 'Monotechnic', campus: 'Bida' },
  { name: 'Sample Polytechnic, Minna', type: 'Polytechnic', campus: 'Minna' },
  { name: 'Sample College of Education, Suleja', type: 'College of Education', campus: 'Suleja' },
  { name: 'Sample University of Agriculture, Mokwa', type: 'University', campus: 'Mokwa' },
]

const INSTITUTIONS = [...REAL_INSTITUTIONS, ...SAMPLE_INSTITUTIONS]

const STATUS_CYCLE = ['pending', 'approved', 'pending', 'rejected', 'approved', 'pending']

const letterFor = (i) => String.fromCharCode('A'.charCodeAt(0) + i)

function daysAgoISO(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().slice(0, 10)
}

function birthdateFor(seed) {
  const year = 2000 + (seed % 7) // ages roughly 19-26 against a 2026 festival
  const month = 1 + (seed % 12)
  const day = 1 + (seed % 27)
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

// Spelled-out numbers so roster names read as obviously synthetic
// placeholders ("Player One") rather than something that could be mistaken
// for a real roster export ("Player 1").
const NUMBER_WORDS = [
  'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen',
  'Eighteen', 'Nineteen', 'Twenty', 'Twenty-One', 'Twenty-Two', 'Twenty-Three',
]

function buildPlayers(entryIndex, categoryIndex, category, squadSize) {
  return Array.from({ length: squadSize }, (_, i) => ({
    id: `e${entryIndex}-c${categoryIndex}-p${i + 1}`,
    name: `Player ${NUMBER_WORDS[i] || i + 1}`,
    matric: `SAMPLE-${String(entryIndex + 1).padStart(2, '0')}${categoryIndex}${String(i + 1).padStart(3, '0')}`,
    position: category.positions ? category.positions[i % category.positions.length] : '',
    dob: birthdateFor(entryIndex * 31 + categoryIndex * 7 + i),
  }))
}

function buildRosters(entryIndex) {
  const rosters = {}
  categories.forEach((category, categoryIndex) => {
    // Categories are optional — a few mock entries are deliberately partial
    // so the admin "Not entered for this category" branch has something to
    // render in dev without needing a live partial submission.
    const everyFifthSkipsSackRace = entryIndex % 5 === 4 && categoryIndex === 2
    const everyNinthIsFootballOnly = entryIndex % 9 === 8 && categoryIndex >= 1
    if (everyFifthSkipsSackRace || everyNinthIsFootballOnly) return

    const span = category.max - category.min
    const squadSize =
      category.min + (span === 0 ? 0 : (entryIndex + categoryIndex * 2) % (span + 1))
    const letter = letterFor(entryIndex % 24)
    rosters[category.key] = {
      official: {
        name: `${category.label} Official ${letter}`,
        role: category.officialRoles[entryIndex % category.officialRoles.length],
        phone: `080${String(20000000 + entryIndex * 3 + categoryIndex).slice(0, 8)}`,
      },
      players: buildPlayers(entryIndex, categoryIndex, category, squadSize),
    }
  })
  return rosters
}

function totalParticipants(entry) {
  return Object.values(entry.rosters).reduce((sum, r) => sum + r.players.length, 0)
}

function buildEntries() {
  return INSTITUTIONS.map((inst, i) => {
    const letter = letterFor(i % 24)
    return {
      id: `entry-${i + 1}`,
      reference: `NJA-${competition.year}-${String(i + 1).padStart(6, '0')}`,
      institution: inst.name,
      institutionType: inst.type,
      campus: inst.campus,
      contact: {
        name: `Contact Person ${letter}`,
        phone: `080${String(10000000 + i).slice(0, 8)}`,
        email: `contact.${letter.toLowerCase()}@example.com`,
      },
      paymentReference: `NJA-${competition.year}-PAY-${(100000 + i).toString(36).toUpperCase()}`,
      paymentStatus: 'paid',
      submittedAt: daysAgoISO(3 + i * 2),
      status: STATUS_CYCLE[i % STATUS_CYCLE.length],
      rosters: buildRosters(i),
    }
  })
}

// In-memory mock state — resets on full page reload. Never persisted to
// browser storage; this is a dev-only stand-in for a server.
let entries = buildEntries()
let session = null

let settings = {
  registrationOpens: competition.registrationOpens,
  registrationDeadline: competition.registrationDeadline,
  openingDate: competition.openingDate,
  closingDate: competition.closingDate,
  venue: competition.venue,
  hostInstitution: competition.hostInstitution,
  format: competition.format,
  institutionCap: competition.institutionCap,
  entryFee: competition.entryFee,
  email: association.email,
  phonePrimary: association.phonePrimary,
  phoneSecondary: association.phoneSecondary,
  address: association.address,
  socialFacebook: association.socials.facebook,
  socialInstagram: association.socials.instagram,
  socialX: association.socials.x,
  socialWhatsapp: association.socials.whatsapp,
}

export async function getSession() {
  await delay(200)
  return session ? { user: session } : null
}

export async function signIn(username, password) {
  await delay(400)
  if (!username?.trim() || !password?.trim()) {
    throw httpError(400, 'Enter a username and password.')
  }
  session = { username: username.trim() }
  return { user: session }
}

export async function signOut() {
  await delay(150)
  session = null
}

export async function listEntries(params = {}) {
  await delay(300)
  const { search = '', status = '', sort = 'date_desc', page = 1, pageSize = 20 } = params

  let items = entries
  const q = search.trim().toLowerCase()
  if (q) {
    items = items.filter(
      (e) =>
        e.institution.toLowerCase().includes(q) || e.contact.name.toLowerCase().includes(q),
    )
  }
  if (status) {
    items = items.filter((e) => e.status === status)
  }

  items = [...items].sort((a, b) => {
    if (sort === 'institution_asc') return a.institution.localeCompare(b.institution)
    if (sort === 'date_asc') return a.submittedAt.localeCompare(b.submittedAt)
    return b.submittedAt.localeCompare(a.submittedAt) // date_desc, default
  })

  const total = items.length
  const start = (page - 1) * pageSize
  const pageItems = items.slice(start, start + pageSize).map((e) => ({
    id: e.id,
    reference: e.reference,
    institution: e.institution,
    contact: e.contact,
    totalParticipants: totalParticipants(e),
    submittedAt: e.submittedAt,
    paymentStatus: e.paymentStatus,
    status: e.status,
  }))

  return { items: pageItems, total, page }
}

export async function getEntry(id) {
  await delay(300)
  const entry = entries.find((e) => e.id === id)
  if (!entry) throw httpError(404, 'Entry not found')
  return entry
}

export async function updateEntryStatus(id, status) {
  await delay(400)
  const idx = entries.findIndex((e) => e.id === id)
  if (idx === -1) throw httpError(404, 'Entry not found')
  entries[idx] = { ...entries[idx], status }
  return entries[idx]
}

export async function listInstitutions() {
  await delay(250)
  return entries.map((e) => ({
    name: e.institution,
    type: e.institutionType,
    entryCount: 1,
    status: e.status,
  }))
}

export async function getSettings() {
  await delay(250)
  return { ...settings }
}

export async function saveSettings(patch) {
  await delay(400)
  settings = { ...settings, ...patch }
  return { ...settings }
}
