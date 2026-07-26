/**
 * Shared reducer for one category's participant roster, instantiated via
 * `useReducer` once per category (football/basketball/sack race) rather
 * than duplicating this logic three times.
 *
 * Validation state (`errors`/`touched`) is folded onto each participant
 * object rather than kept in a separate lookup keyed by id. A separately
 * maintained errors object rebuilt from the whole array on every blur would
 * get a new identity for every row, not just the touched one, which defeats
 * React.memo on every row in the roster. Keeping it on the row itself means
 * an update only ever changes the one object reference that actually changed.
 */

export function emptyParticipant() {
  return {
    id: crypto.randomUUID(),
    name: '',
    matric: '',
    position: '',
    dob: '',
    errors: {},
    touched: {},
  }
}

export function emptyOfficial(defaultRole = '') {
  return {
    name: '',
    role: defaultRole,
    phone: '',
    errors: {},
    touched: {},
  }
}

export function rosterReducer(state, action) {
  switch (action.type) {
    case 'add':
      return [...state, emptyParticipant()]
    case 'update':
      return state.map((p) =>
        p.id === action.id ? { ...p, [action.field]: action.value } : p,
      )
    case 'validateField':
      return state.map((p) =>
        p.id === action.id
          ? { ...p, errors: { ...p.errors, [action.field]: action.message } }
          : p,
      )
    case 'touchField':
      return state.map((p) =>
        p.id === action.id
          ? { ...p, touched: { ...p.touched, [action.field]: true } }
          : p,
      )
    case 'remove':
      return state.filter((p) => p.id !== action.id)
    case 'insertAt': {
      const next = [...state]
      next.splice(action.index, 0, action.player)
      return next
    }
    case 'restore':
      return action.players
    default:
      return state
  }
}

export function officialReducer(state, action) {
  switch (action.type) {
    case 'update':
      return { ...state, [action.field]: action.value }
    case 'validateField':
      return { ...state, errors: { ...state.errors, [action.field]: action.message } }
    case 'touchField':
      return { ...state, touched: { ...state.touched, [action.field]: true } }
    case 'restore':
      return action.official
    default:
      return state
  }
}
