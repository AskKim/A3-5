SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — growth chart decision (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Ruling:** `GROWTH-CHART-DECISION` — decided 2026-12-21. Source: Kim gave the call to Bea; Bea ruled.
**Job:** Defect `GROWTH-PROFILE-CHART-1` on fresh `origin/main` in `AskKim/A3-5`.
**Base:** fresh `origin/main` `59cd15cea` in `AskKim/A3-5`.

## PART 1 — FOR HUMANS

The weight trend chart on an animal record belongs to the growth module. While `growth` is hidden,
the animal record draws no weight trend chart. The weight and care entries stay readable in the
journal, and `Log weight or care` stays for every keeper.

The 2026-12-15 HIDE-GROWTH-1 removal of the Growth Chart button still holds. The weight log is not
a growth feature. No stored weights, growth curves or litter milestones move. `AskKim/staging`:
nothing claimed and nothing closed.

**What changed.** `src/components/herd/HerdCareJournal.tsx` now gates the `<WeightTrendSvg>` block on
`isAppRouteEnabled('growth')` as well as `weightPoints.length >= 2`. When growth is hidden, the
chart does not render; the entries list and the `Log weight or care` button render as before.

**The failing check.** `src/components/__tests__/herdRegistry.render.test.tsx`:
`hides the weight trend chart while growth is hidden and keeps the weight entries and log button`
failed on the old code (the chart rendered with growth hidden) and passes after the fix. It checks
both states: growth hidden draws no `Weight trend chart` image, growth forced on draws it, and the
weight entries and the button are present in both cases.

**Checks.** The new test failed on the old code (the `Weight trend chart` image rendered with
`growth` hidden) and passed after the fix. The focused care journal and herd suites passed
(5 files, 133 tests). `npx tsc --noEmit`, `npm run verify:gates`, `npm run preflight:lint`,
`npm run verify:wire`, `npm run verify:decisions`, `npm run audit:docs -- --check`,
`npm run verify:agent-index -- --gate`, `npm run verify:agent-doc-links` and
`npm run verify:live-docs` passed.

**Browser look (keeper build `dist/`, `vite preview` port 3035).** At 390x844 and 1280x900 on a
fresh workspace with animal Clover and two weight entries (`5 lb 2 oz`, `5 lb 4 oz`): the animal
record showed both weight entries and the `Log weight or care` button, drew no `Weight trend
chart` image, showed no `Growth Chart` button, and had no page or console errors. No sideways
scroll at either width.

## PART 2 — FOR AI / DEVELOPERS

- **Decision ledger:** `docs/decisions/decisions.json` row `2026-12-21-growth-chart-decision`
  (`GROWTH-CHART-DECISION`), level `rule`, status `active`, `where` this page.
- **Source change:** `src/components/herd/HerdCareJournal.tsx` line 244:
  `{isAppRouteEnabled('growth') && weightPoints.length >= 2 && (<WeightTrendSvg ... />)}`.
  Not touched: `MODULE_STATUS`, `MODULE_KEEP_OFF.md`, `WeightTrendSvg.tsx`, stored data and the
  Growth Chart button gate.
- **Test added:** one test in the animal page care log suite of
  `src/components/__tests__/herdRegistry.render.test.tsx` (red on old code, green after the fix).
- **Generated files:** `KNOWLEDGE_BASE.md` (decision count 120) and
  `docs/agent/rules/AGENT_READING_MAP.md` regenerated for the new ledger row.
- **Docs rows:** this page added to `docs/README.md`, `docs/agent/README.md` and
  `docs/agent/LIVE_DOCS.txt`.
- **No gate, ceiling, budget, master prompt, `release.yml`, live deploy, `AskKim/Pedigree`,
  `AskKim/A3-6` or `AskKim/staging` change.**
