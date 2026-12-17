SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fix — the empty Archived list gave the wrong words and the wrong button

**Last-Edited Timestamp:** 2026-12-14
**Branch:** `fix/archived-empty-words`, cut from `origin/main` at
`517c42f1fe2403970a3a273a4b85570240ea20c9`
**Finding:** `AskKim/buffy` `audits/TAG_WALK_2026-12-14.md` finding 1,
`src/components/herd/HerdListCard.tsx:91` on the walked tip `84e9bb3a6`

## PART 1 — FOR HUMANS

With no animals in the workspace, the Archived list said the same thing as the empty herd — "No
rabbit in your herd yet. Add the first one to start." — and offered the same **Register First
Rabbit** button. A keeper looking at Archived was told the herd is empty, when the herd may be full
of animals and simply nothing has been archived. The button was worse: registering a rabbit puts it
in the active herd, so the control did not fill the list beside it.

The fix is words and one control, in one card:

- The Archived list with nothing archived now says: "No rabbit has been archived yet. Retired, sold
  and deceased records show here."
- The **Register First Rabbit** button is gone from that state. Nothing on this list can be done to
  fill it; a rabbit is archived from the active list.
- The real empty herd is untouched: same sentence, same button.

## PART 2 — FOR AI / DEVELOPERS

### The change

| File | Change |
| --- | --- |
| `src/components/herd/HerdListCard.tsx` | New `statusFilter` prop; `nothingArchived` = `statusFilter === 'Archived' && !animals.some(isAnimalArchived)`; the empty sentence picks its own words for it (when the search box is empty), and the register button now needs `animals.length === 0 && !nothingArchived`. |
| `src/components/HerdScreen.tsx` | Passes the existing `statusFilter` into the card. No state, count or filter changed. |
| `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx` | Two tests, one red on today's words, one guarding the empty herd. |

`nothingArchived` reads the roster with `isAnimalArchived` — the same rule `animalInHerdScope` uses
for the `Archived` scope — so the sentence only changes when the scope really has no record in it.
An Archived list narrowed by a category tab or a search keeps the filter message and its **Clear
Search** button.

### Tests

| Test | What it holds |
| --- | --- |
| `HerdScreen empty state under the Archived status > says nothing has been archived yet and offers no register button` | Red on the old card (`getByText` for the new sentence throws), green after. Also asserts the herd sentence and the register button are absent. |
| `HerdScreen empty state under the Archived status > leaves the empty herd words and its register button unchanged` | Active (empty roster): old sentence present, `Register First Rabbit` present, new sentence absent. |

### Gates

- `npx vitest run src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx` — 27/27 pass.
- `npx tsc --noEmit` — clean.
- Size: the change does not reach the keeper entry chunk. `npm run build` then `npm run verify:chunks`
  — PASS. The entry chunk is `index-V84Xtwc_.js`, 380,777 B = 371.85 KiB, unchanged (same bytes as a
  build of `origin/main` sources), so the 151 B against the 372 KiB ceiling is still there. The bytes
  land in the lazy herd route chunk, `HerdScreen-sxKo_9N-.js`, 131,240 B against 131,092 B on the same
  build with `origin/main`'s two files — 148 B. Precache 130 entries / 4,380 KiB of 4,488 KiB; boot 26
  chunks / 1,189 KiB of 1,213. No budget, ceiling or gate file was touched.
- `npm run verify:gates` — PASS (54 gates). It was red first on `audit:docs` (this page needed its
  `docs/README.md` row, now added), `verify:knowledge-base` (its line counts follow the source, so
  `npm run knowledge:write` re-recorded them) and `verify:agent-config` (no rules receipt in a fresh
  sandbox: `npm run rules:load`).

### The look

Built with `npm run build` on the branch tip, served with `npx vite preview --port 3007 --host
0.0.0.0 --strictPort` (base `/`), walked in the chat's browser at 390×844 and 1280×900, with
`window.innerWidth` read back as 390 and 1280. The workspace was made through Getting Started, step 3
"Add your first animal", so the species roster is empty.

| Width | `Herd status` | Card words | Card control |
| --- | --- | --- | --- |
| 390 | `Archived (0)` | "No rabbit has been archived yet. Retired, sold and deceased records show here." | none — `Register First Rabbit` count 0 |
| 1280 | `Archived (0)` | same sentence | none — count 0 |
| 390 | `Active (0)` | "No rabbit in your herd yet. Add the first one to start." | `Register First Rabbit` |
| 1280 | `Active (0)` | same sentence | `Register First Rabbit` |

The screen-level **Add Rabbit** button in the Herd header stays, as it did before this change and on
every status; it is not part of the empty state and opens the register dialog deliberately.
Screenshots: `docs/screenshots/fix-archived-empty-2026-12-14-390.png` and
`docs/screenshots/fix-archived-empty-2026-12-14-1280.png`.

### Not touched

No screen, field, setting or module was added. No count, filter, budget, ceiling, gate or deploy
file changed. Nothing was written to `docs/agent/team/wire/` or `docs/agent/team/ask/`.
