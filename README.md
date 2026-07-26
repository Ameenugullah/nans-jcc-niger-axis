# NANS JCC Niger Axis — Sports Festival 1.0

Institution registration platform for a three-category sports festival
(football, basketball, sack race). React 18 + Vite + Tailwind CSS + React
Router.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
```

```bash
npm run build    # production build → dist/
npm run preview  # serve the build locally
```

Node 18+ required.

## Fill in the blanks

All unconfirmed details are empty strings in two files. Fill one in and it
appears on the site straight away — nothing else needs changing. Leave it
empty and the site omits it cleanly (unfilled facts show a muted dash,
blank eligibility cards and empty social links don't render at all).

**`src/config/association.js`** — email, phone, address, social URLs, and the
festival's `founders`.

**`src/config/competition.js`** — registration dates, opening/closing dates,
venue, host institution, format, institution cap, entry fee, plus two blank
eligibility slots. The three category rosters (football, basketball, sack
race) — including their min/max sizes, official roles, and position lists —
live in the `categories` array in this file. Sizes are **maximums**; only
falling under the **minimum** blocks a submission.

Each empty field has a commented example showing the expected format.

The association name and crest are marked VERIFIED — they were read directly
off the supplied logo. Don't change those.

## Routes

```
/                   Home
/about              About the festival
/competition        Format, dates, venue
/eligibility        Who can enter
/register           Institution registration (payment, then 3 rosters)
/register/success   Confirmation + reference
/contact            Contact
*                   404
```

## Registration

Two phases in `src/pages/Register.jsx`:

1. **Payment** — institution details, one institution-level contact, and a
   simulated "pay and continue" step that mints a payment reference. No fee
   or provider is confirmed yet, so this is a placeholder — replace it with
   a real payment integration when one exists, and note the payment
   reference must be verified server-side, never trusted from the client.
2. **Rosters** — all three category rosters (football 11–22, basketball
   5–12, sack race exactly 3) on one page as a collapsible accordion, each
   with its own official and participant list (name, matric number,
   position, date of birth — sack race has no position field). All three
   are mandatory before submitting; a roster under its maximum is valid,
   only under its minimum blocks submission.

In-progress rosters persist to `sessionStorage`, keyed by the payment
reference, so a user can close the tab and pick back up — this is a
deliberate exception to browser-storage avoidance elsewhere in this codebase
(session tokens never belong in storage; draft form data is a different
concern, and losing a half-filled 37-participant form is the worse failure).

**It doesn't submit anywhere yet.** `Register.jsx` simulates both the
payment and the final submission and generates local reference numbers.
Replace those with real requests when you have endpoints.

## Assets

`src/assets/logo.png` — the supplied crest, background keyed to transparent
and padded, resized to 256px (93 kB, down from 638 kB). It came from a
736×741 JPEG cropped flush to the crest edge, so it's soft above ~128px.
Worth getting a vector original if the designer still has one.

No photography is bundled. The hero uses an abstract ring mark — one cluster
per festival category — in the crest's own gold, deliberately neutral rather
than depicting any one sport. It's in `src/components/sections/Hero.jsx`.

## Brand colours

Sampled from the crest, defined in `tailwind.config.js`:

| Token | Hex | Use |
|---|---|---|
| `pine-800` | `#023F04` | Crest ring green |
| `pine-900` | `#0B2E17` | Navbar, hero |
| `gold-500` | `#C8952B` | Primary CTA, accents |
| `clay` | `#C62828` | Errors, required marks |
| `chalk` | `#F6F7F4` | Page background |
| `ink` | `#12211A` | Body text |

## Note

This was verified by build and DOM testing, not in a real browser — check it
visually before it goes live. The registration form was built mobile-first
for 390px given the roster size (up to 37 participants across three
categories); it's worth a first look on a real phone, not just a desktop
emulator.
