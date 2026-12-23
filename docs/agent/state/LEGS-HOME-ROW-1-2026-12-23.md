SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — E-Legs Back to Home lands on Home (LEGS-HOME-ROW-1) (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23
**Job:** `LEGS-HOME-ROW-1`, one row from the `LEGS-WALK-2026-12-23.md` findings (finding 3 only).
**Base:** fresh `AskKim/A3-5` `origin/main` `0ad5df0cc`. One commit carries the code fix, the test, this page, the screenshot and the docs index rows. No other finding from that walk changed. No route, constant, control or label was added or renamed. No gate, cap, ceiling, deploy file, prompt, `AGENTS.md` or `AskKim/Pedigree` changed.
**Which file was wrong:** `src/components/routes/e-legs.tsx:41` (`onBackToHub={() => navigate('dashboard')}`), not the button. `src/components/ELegsScreen.tsx` only renders `Back to Home` and calls the `onBackToHub` prop the route hands it (the button moved to lines 399–408 as the file grew; the walk cited 361–365). The other `Back to Home` controls land on Home through `navigate('home')` / `ROUTES.home`; the E-Legs route alone sent it to the Species Hub (`dashboard`).
**Fix:** `src/components/routes/e-legs.tsx:41` now reads `onBackToHub={() => navigate('home')}`. Same prop name, same button label, no new route helper, constant or control.
**Audit build walked:** `npm run build:audit` on the base tree plus this fix (base `/`, entry `assets/index-DC4RbEJt.js`, `builtAt` `2026-12-23T06:07:10.622Z`, commit `a636e57d`, PWA precache 154 entries / 6461.87 KiB). The audit build is used because the keeper build omits the hidden `e-legs` chunk; the browser-local module override `pedigree.dev.moduleStatusOverrides.v1 = {"e-legs":"active"}` turned `e-legs` on and changed no source.
**Browser:** Playwright Chromium in the chat cloud browser at `390 × 844`, Rabbit sample workspace (Getting Started → Finish with sample herd). Service worker unregistered for the check so the hidden-route 404 fallback did not answer `/e-legs/` on this audit build.
**Screenshot (1 PNG):** `docs/agent/state/legs-home-row-1-2026-12-23/390-elegs-back-to-home.png`.

## PART 1 — FOR HUMANS

### What the control does now

On the E-Legs screen the `Back to Home` button now lands on Home, the All Species screen, not on the Species Hub:

| Step | URL | Title | Heading |
| --- | --- | --- | --- |
| Before pressing `Back to Home` | `/e-legs/` | `E-Legs — The Free Pedigree Project` | `E-Legs — Rabbit` |
| After pressing `Back to Home` at 390 | `/` | `All Species — The Free Pedigree Project` | `My Workspace — All Species` |

![390 after Back to Home: All Species Home at /](./legs-home-row-1-2026-12-23/390-elegs-back-to-home.png)

Before the fix the same press went to `/dashboard/`, `Species Hub — The Free Pedigree Project`, heading `Species Hub` (finding 3 of `LEGS-WALK-2026-12-23.md`).

**Console:** the preview host gives a `403` on `/manifest.webmanifest` and the Cloudflare beacon is blocked by the app CSP (both preview-host facts seen on the walk page); no app-origin console error and no page error.

### What this row leaves alone

Findings 1, 2, 4, 5, 6, 7 and 8 from `LEGS-WALK-2026-12-23.md` are untouched. The button label stays `Back to Home`. No route, constant or control is added.

## PART 2 — FOR AI / DEVELOPERS

- **Change, `src/components/routes/e-legs.tsx:41`:** `onBackToHub={() => navigate('dashboard')}` becomes `onBackToHub={() => navigate('home')}`. `src/components/ELegsScreen.tsx` is unchanged.
- **Test:** `src/components/__tests__/routeTable.test.tsx` — new case `sends the E-Legs Back to Home control to Home, not the Species Hub`; it mounts the E-Legs route, clicks `Back to Home` and expects `context.navigate` to have been called with `'home'`.
- **Red first:** on the base tree with only the test file changed, `npx vitest run src/components/__tests__/routeTable.test.tsx` → 1 failed / 36 passed (the new case read `- "home"` / `+ "dashboard"`). After the fix: 37 passed (37).
- **Typecheck and build:** `npx tsc --noEmit` exit 0; `npm run build:audit` exit 0.
- **Gates:** `npm run verify:gates` PASS and `npm run verify:agent-doc-links` PASS on the final tree.
- **Landing:** one commit, landed through the Merge Train (`npm run land`).
