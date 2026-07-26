/**
 * sessionStorage helper for in-progress registration drafts, keyed by
 * payment reference. This is a deliberate exception to avoiding browser
 * storage elsewhere in this codebase — that avoidance is about session
 * tokens/credentials; draft form data is a different concern, and losing a
 * half-filled 37-participant submission is the worse failure. The payment
 * reference itself is not treated as a credential — the backend still
 * verifies it server-side.
 *
 * Every call is wrapped defensively: private-browsing/storage-disabled
 * environments simply mean the draft won't persist, not a crash.
 */

const ACTIVE_KEY = 'nja-festival-draft-active'
const DRAFT_PREFIX = 'nja-festival-draft:'

export function getActiveRef() {
  try {
    return sessionStorage.getItem(ACTIVE_KEY)
  } catch {
    return null
  }
}

export function setActiveRef(ref) {
  try {
    sessionStorage.setItem(ACTIVE_KEY, ref)
  } catch {
    // storage unavailable — draft simply won't persist
  }
}

export function clearActiveRef() {
  try {
    sessionStorage.removeItem(ACTIVE_KEY)
  } catch {
    // ignore
  }
}

export function saveDraft(ref, data) {
  try {
    sessionStorage.setItem(`${DRAFT_PREFIX}${ref}`, JSON.stringify(data))
  } catch {
    // ignore
  }
}

export function loadDraft(ref) {
  try {
    const raw = sessionStorage.getItem(`${DRAFT_PREFIX}${ref}`)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function clearDraft(ref) {
  try {
    sessionStorage.removeItem(`${DRAFT_PREFIX}${ref}`)
  } catch {
    // ignore
  }
}
