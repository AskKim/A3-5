SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — the Judge's Notebook default door, U5 re-check

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Row U5 of `workorder-unreachable-screens` said the Judge's Notebook had no door under default
settings. The source fix had already landed on `main` in commit `970517f42` (recorded by
`999ec33c3`) when this run opened the row: the empty-species card and both pulse-strip tiles now
gate only on `isAppRouteEnabled('judge')`, so `settings.enableJudgeNotebook` no longer decides
whether the Rabbit Hub shows the button. This run re-checked that shape against the decisions, ran
the required proofs, and saved the browser evidence under the path this work order asked for.

**Shape (a) is kept; shape (b) was rejected on evidence.** Shape (a) leaves `judge` `hidden` and gates the hub door on `isAppRouteEnabled('judge')`, so the door shows only where the module is on. Shape (b) was a keeper-facing door for the hidden module. The owner's live decision
`2026-12-14-five-hidden-modules-are-not-a-bundle` keeps `judge` `hidden` for now. The door does not
fight that: it is drawn only when `isAppRouteEnabled('judge')` is true, so a keeper build (where
`judge` is `hidden`) shows no Judge's Notebook door at all. With default settings (the notebook
setting off, no judging records) and the `judge` module active in the audit build, the Rabbit Hub
shows the door and clicking it opens the screen's own activation page with the Enable button. The
door is honest where it appears; the module was not turned on and no keeper route names a hidden
screen.

**What the audit-build look showed at 390 × 844 and 1280 × 900:** on a fresh workspace at default
settings with the browser-local override `{"judge":"active"}`, the empty Rabbit Hub showed the
`Judge's Notebook (0)` button at both widths. Clicking it opened `The Judge's Notebook` activation
page with the `Enable The Judge's Notebook` button at both widths. After loading the sample herd,
the seeded Rabbit Hub showed the `Judge's Notebook` tile (`0 shows · 0 clubs`) at both widths.
There was no sideways scroll (`scrollWidth = clientWidth`: 390 = 390, 1280 = 1280) and no page
error or console error at either width.

**Proof run on `main` `4bd14acba`:** `npm run build:audit` passed (`auditBuild: true`, `omitted: []`),
the focused tests passed (2 files, 71 tests), `npx tsc --noEmit` exited 0, `npm run build` exited 0,
`npm run verify:chunks` passed on the keeper build at base `/` (108 chunks, 630 static edges, largest
371 KiB, 129 precache entries / 4584 KiB, boot 25 chunks / 1213 KiB), `npm run verify:hidden-omission`
passed, and `npm run verify:gates` passed. No source file changed in this run; this run added the
browser evidence, the report correction and the state/plan/wire record.

**The six screenshots** are in `docs/agent/state/unreachable-u5-2026-12-15/`:
`u5-390-hub-empty.png`, `u5-390-activation.png`, `u5-390-hub-seeded.png`,
`u5-1280-hub-empty.png`, `u5-1280-activation.png` and `u5-1280-hub-seeded.png`.

**What waits:** V1, the teamwork viewer, waits for the `0.1.0-alpha.3` tag. No other row on this
plan is open.

## PART 2 — FOR AI / DEVELOPERS

- Source fix already on `main`: `970517f42` (`fix(hub): show the Judge's Notebook door when judge is on`)
  and its row/report close `999ec33c3`. No app source was edited in this run.
- Walk build: `npm run build:audit` at `4bd14acba014e9dc4a5b9f21ee379e067adee7d6`; `dist/hidden-omitted.json`
  read `{"omitted":[],"auditBuild":true,"stubs":[]}`; `dist/build.json` read `commit=4bd14acb`,
  `appVersion=0.1.0-alpha.3`, `dev=false`; served with `npx vite preview --port 3011 --host 0.0.0.0`
  (`PREVIEW_ALLOWED_HOSTS` set, `--bypass-lock`).
- Walk driver: Playwright Chromium headless through `scripts/browser-harness.ts`, fresh contexts at
  390 × 844 and 1280 × 900, `serviceWorkers: 'block'`, fresh profile finished through Getting Started
  with `empty` mode, and `localStorage['pedigree.dev.moduleStatusOverrides.v1']` set to
  `{"judge":"active"}` before load. Default settings held (the notebook switch was off; no judging
  records existed before the sample herd was loaded). Door: All Species → Rabbit `Open Hub` →
  `Judge's Notebook (0)` → activation page (`Enable The Judge's Notebook`); back to hub → `Add sample
  data` → seeded tile `Judge's Notebook` (`0 shows · 0 clubs`).
- Shape decision: `judge` stays `hidden` in `src/app/moduleHiderIds.ts` (`2026-12-14-five-hidden-modules-are-not-a-bundle`);
  the hub buttons in `src/components/SpeciesDashboardScreen.tsx:845` and
  `src/components/speciesDashboard/SpeciesPulseStrip.tsx:300,537` are gated only by
  `isAppRouteEnabled('judge')`, which is false in a keeper build where the module is hidden. Shape
  (b) was not needed because no keeper-facing door is added for the hidden module, and the audit
  build's active module gets a working door under default settings. The `enableJudgeNotebook`
  setting still controls the screen's own activation gate inside `JudgeNotebookScreen.tsx`; it no
  longer controls the hub door.
- Focused tests (existing default-settings pins added with `970517f42`): `npx vitest run
  src/components/__tests__/componentsScreenPanelsResiduals.test.tsx
  src/components/__tests__/speciesPulseStrip.render.test.tsx` — 2 files, 71 tests passed. No new
  source behaviour changed in this run, so there was no new red-first test to add; the existing
  tests fail if either hub door is put back behind `settings.enableJudgeNotebook`.
- Release build and gates on this tree: `npx tsc --noEmit` exit 0; `npm run build` exit 0;
  `npm run verify:chunks` PASS — 108 chunks, 630 static edges, 0 cycles, largest code chunk 371 KiB
  (`index-M6VTedxf.js`), precache 129 entries / 4584 KiB, boot 25 chunks / 1213 KiB (keeper build,
  base `/`); `npm run verify:hidden-omission` PASS — 16 hidden screens absent from dist and the
  precache, 129/133 precache entries, 108/112 chunks; `npm run verify:gates` PASS.
- Audit build size: `npm run build:audit` exit 0; PWA precache 158 entries (6382.14 KiB).
- Screenshots (6), all under `docs/agent/state/unreachable-u5-2026-12-15/`:
  - 390 × 844: [`u5-390-hub-empty.png`](./unreachable-u5-2026-12-15/u5-390-hub-empty.png),
    [`u5-390-activation.png`](./unreachable-u5-2026-12-15/u5-390-activation.png),
    [`u5-390-hub-seeded.png`](./unreachable-u5-2026-12-15/u5-390-hub-seeded.png).
  - 1280 × 900: [`u5-1280-hub-empty.png`](./unreachable-u5-2026-12-15/u5-1280-hub-empty.png),
    [`u5-1280-activation.png`](./unreachable-u5-2026-12-15/u5-1280-activation.png),
    [`u5-1280-hub-seeded.png`](./unreachable-u5-2026-12-15/u5-1280-hub-seeded.png).
- Report correction in this run: `AskKim/buffy` `audits/AUDIT_BUILD_SCREENS.md` item 3 now says the
  sweep's reach into the Notebook is written down by U6 (`scripts/fixtures/reflow-seed.json` sets
  `enableJudgeNotebook: true`), instead of calling it unwritten.
