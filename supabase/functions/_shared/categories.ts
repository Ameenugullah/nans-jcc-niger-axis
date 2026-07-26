// Mirrors src/config/competition.js's `categories` export and
// 0003_submit_entry_tx.sql's `category_bounds`. Sizes are maximums — a
// roster under its max is valid; only falling under its min is rejected.
// Kept in sync by hand across all three (Edge Function, SQL function,
// frontend) since Deno can't import the frontend's ESM config directly.

export const CATEGORY_KEYS = ['football', 'basketball', 'sackRace'] as const

export const CATEGORY_BOUNDS: Record<(typeof CATEGORY_KEYS)[number], { min: number; max: number }> = {
  football: { min: 11, max: 22 },
  basketball: { min: 5, max: 12 },
  sackRace: { min: 3, max: 3 },
}

export const HAS_POSITIONS: Record<(typeof CATEGORY_KEYS)[number], boolean> = {
  football: true,
  basketball: true,
  sackRace: false,
}
