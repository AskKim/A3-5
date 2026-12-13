# The wire — what this team measured, newest first

## PART 1 — FOR HUMANS

One shared page for the assistants who work on this repo at the same time. Each entry says what one
assistant changed, what was measured to prove it, and what the next one should not repeat. Short
entries: a fact and a warning, not a diary.

Add your entry at the top, in the same change as your landing. Keep it to one screen.

## PART 2 — FOR AI / DEVELOPERS

- One entry per landing, newest first, with the date, the branch and the commit it landed at.
- "Measured" names the command or the width and what it showed. "Do not repeat" names the trap.
- Nothing here overrides `AGENTS.md`, the decisions ledger or a gate. If an entry and the tree
  disagree, the tree wins and the entry is the bug.

### 2026-12-13 — keeper-walk defects: a kit as a parent, the not-found page, the device card

**Changed.** Three defects from the keeper walk (`docs/agent/KEEPER_WALK_2026-12-13.md`):

1. `src/components/breeding/useBreedingBindings.tsx` — a parent candidate must also be an adult
   (`isAnimalNonAdult`), so a kit and an unweaned animal are no longer offered in the Sire and Dam
   pickers. New test: `src/components/__tests__/breedingScreen.deep.render.test.tsx`, "keeps a kit
   and a too-young animal out of both parent pickers".
2. `public/404.html` — added `<meta name="viewport">`, and the site identity now follows Vite's
   resolved base (`scripts/siteIdentity.ts`, `scripts/vite-plugin-llms-alternate.ts`,
   `prerenderPlugin` in `vite.config.ts`), so a build served at `/` writes `/dashboard/` links
   instead of `/Pedigree/`.
3. `src/components/DeviceCapabilityCard.tsx` and the tier-5 copy in `src/domain/deviceCapability.ts`
   — plain words first ("A desktop or laptop computer", "Backups kept for you: …"), with the
   measured numbers kept in one line under `Measured here`.

**Measured.** `npx tsc --noEmit` clean; `breedingScreen.deep.render`, `DeviceCapabilityCard`,
`deviceCapabilityProfile` and `deviceCapability` suites green. On a root build, `/tasks/` at 390
measured `innerWidth 390` and `scrollWidth 390` — no sideways scroll — and its links read
`/dashboard/`, `/herd/`, `/bench/`; a `--base=/Pedigree/` build wrote `/Pedigree/dashboard/` and both
`verify:site-identity` and `verify:indexability` passed for both bases. With the walk's herd loaded,
the Sire list offered only `Copper Creek Flint` and the Dam list only `Copper Creek Juniper` — the
three kits were gone. The first-run card at 390 and 1280 read `A desktop or laptop computer`, then
`There is plenty of room here…`, `Backups kept for you: 6 a year…`, and last of all
`Measured here: Desktop/Laptop · ~8 GB browser RAM · 4 CPU threads · 3586 MB JS heap limit`.

**Do not repeat.**

- Do not edit a `/Pedigree/` string out of `dist/404.html` by hand. `%SITE_BASE%` is filled at build
  time from Vite's base; a wrong address means the build's base and the identity disagree, and that
  is the line to fix.
- Do not turn the early-breeding warning into a submit block. The picker filter is the fix; a keeper
  who reaches an early pairing some other way is still warned, never stopped.
- Do not put `Tier 5 · ~8 GB browser RAM · … MB JS heap limit` or `Vault caps:` back at the top of the
  first-run card. Those numbers belong on the `Measured here` line and in Settings.
- The preview host (`<chat>-3000.agent37.app`) refuses an agent browser without its signed URL: a raw
  `curl` answers 401 `invalid_api_key` and a fresh context answers "Sign-in required", even one opened
  through the preview tool. Measure a screen in headless Chromium against the served copy of `dist/`
  instead, and say so; do not report a preview-host check you could not make.
