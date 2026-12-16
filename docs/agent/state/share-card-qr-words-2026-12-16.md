SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — share card QR words, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Branch:** `fix/share-card-qr-words`
**Base:** `origin/main` `d4e760e19` (red; not landed)
**Images:** [`./share-card-qr-words-2026-12-16/`](./share-card-qr-words-2026-12-16/)

## PART 1 — FOR HUMANS

The share card's QR code only opens an animal profile in the app on the device that made the card.
It carries no pedigree; the `.HTML` card file does. The old words offered the QR as a handoff:
the card label read `Profile` and the accessible name read `QR code to open … profile`, while the
Exporters screen called it a `scannable QR profile badge` and `Optional Profile QR`.

Only the words changed. The QR still prints, generation depth is unchanged,
`PEDIGREE_QR_GENERATIONS` is unchanged, and no setting was added or changed.

### Old and new words

| Where | Old | New |
| --- | --- | --- |
| Card label under the QR | `Profile` | `App link` |
| Card QR accessible name | `QR code to open <name> profile` | `QR code for <name>: a link into the app on the device that made this card` |
| Card near the QR | (none) | `The QR code is a link into the app on the device that made this card. It is not a copy of the pedigree. This .HTML file carries the pedigree.` |
| Exporters screen note | `Zero external scripts or fonts; embeds optional portrait, workspace logo, and scannable QR profile badge.` | `Zero external scripts or fonts; embeds optional portrait, workspace logo, and a QR link that only opens the profile in the app on the device that made the card. This .HTML file carries the pedigree.` |
| Exporters screen schema field | `Optional Profile QR` | `Optional App Link QR (no pedigree)` |

### What I looked at in the browser

Audit build (`npm run build:audit`) on `http://127.0.0.1:3029`, seeded with the app's own Rabbit
herd backup, browser-local module override `{"pedigree-cards":"active"}`, Playwright Chromium at
390 × 844 and 1280 × 900:

- Share card screen (Print Preview, title `Shareable Pedigree Card — Herd Doe 001`) at both widths.
- The printed card itself at both widths: the `APP LINK` label, the new note under the hero, and
  the pedigree drawing all fit with no sideways scroll.
- Exporters screen card `Shareable Pedigree Card` at both widths: the new note and schema field
  wrap cleanly with no overflow.

Screenshots:

- [Share card screen 390 × 844](./share-card-qr-words-2026-12-16/screen-share-card-390x844.png)
- [Share card screen 1280 × 900](./share-card-qr-words-2026-12-16/screen-share-card-1280x900.png)
- [Card 390 × 844](./share-card-qr-words-2026-12-16/card-390x844.png)
- [Card 1280 × 900](./share-card-qr-words-2026-12-16/card-1280x900.png)
- [Exporters screen 390 × 844](./share-card-qr-words-2026-12-16/screen-exporters-share-card-390x844.png)
- [Exporters screen 1280 × 900](./share-card-qr-words-2026-12-16/screen-exporters-share-card-1280x900.png)

### Checks

- Red-first test: `says the share card QR is only a link on this device and the .HTML file carries
  the pedigree` failed on the old card with `expected '<!DOCTYPE html>…' to contain 'The QR code is
  a link into the app on…'` (`1 failed | 22 skipped`).
- After the fix: `src/domain/__tests__/syncAndExports.test.ts` 23 passed; 5 focused files 62 passed.
- `npx tsc --noEmit` exit 0.
- `npm run verify:bundle-budget` PASS in both directions (no ceiling changed).
- `npm run verify:reflow-browser` PASS — 30 rendered measurements.
- `npm run verify:gates`, `npm run audit:docs -- --check`, `npm run verify:wire-index` results are
  recorded on the wire entry and the final report.

## PART 2 — FOR AI / DEVELOPERS

- **Evidence:** measured QR handoff walk on `origin/main` `11d57db23`, recorded in
  `docs/agent/findings/QR_HANDOFF_2026-12-16.md` and
  `docs/agent/state/job-13-qr-handoff-2026-12-16.md` on branch `job-13-qr-handoff`. The QR decoded
  to `http://127.0.0.1:3013/pedigree/?route=herd&species=Rabbit&animalId=…`, identical at 3, 5 and
  8 generations, and carried no pedigree data.
- **Decision-row note:** the requested path `docs/agent/decisions/decisions.json` does not exist on
  this base, and row id `2026-12-16-counts-name-what-they-leave-out` is not present in
  `docs/decisions/decisions.json` or in any fetched branch. The wording follows the named rule and
  the task: say what the QR is and name what it leaves out (the pedigree file).
- **Source files:** `src/domain/shareablePedigreeCard.ts` (aria-label, `.qr-label`, new `.qr-note`,
  CSS), `src/domain/exporters/registry.ts` (`compatibilityNote`, `schemaFields`).
- **Test:** added one `it` in `src/domain/__tests__/syncAndExports.test.ts` beside the existing
  share-card test; it pins the card note, label, aria-label, and the exporter card words.
- **Commits:** `4281df732` (red-first test), `9052c0aab` (fix). Docs and wire commit follow.
- **Limits kept:** QR remains on the card; generation depth, `PEDIGREE_QR_GENERATIONS`, settings,
  budgets, ceilings, keep-off list, `prompts/master_system_prompt.md`, scorecard, deploy files and
  `AskKim/Pedigree` were not touched. `origin/main` `d4e760e19` is red (`Test, Typecheck & Build`
  and `build` failed in job 13's record), so the branch is not queued until a fresh fetch shows a
  green tip.
