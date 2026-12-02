/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The rendered reflow sweep now finishes all 24 measurements instead of dying
 * after three, because each route gets its own browser and the container's missing fonts are named.
 * PART 2 — FOR AI / DEVELOPERS: IMP-448, allocated from `claims/IMP-448.json` (claimToken below).
 *
 * Two defects, one symptom. The sweep used one browser and two long-lived contexts for every route,
 * so a process that died took the rest of the run with it and reported `3 of 24` on a different
 * route each time. The death itself was Skia: `FATAL SkFontMgr_FontConfigInterface.cpp:163] Not
 * implemented` and SIGTRAP, because the container has no `/etc/fonts/fonts.conf` and no fonts, so
 * `bench`, `breeding`, `reports`, `memo` and `journal` aborted the moment text needed a fallback.
 * Each measurement now owns a browser (`--no-sandbox --disable-dev-shm-usage --disable-gpu`), gets
 * one bounded retry, and the sweep continues past a route that still dies; the gate points
 * `FONTCONFIG_FILE` at the per-user `fonts.conf` when the system one is missing and reports the
 * font install on a Skia abort. The full evidence lives in `reports/ci-health.md` (`REFLOW-BROWSER:
 * PASS — 24/24 in 21.2 s, 0 retries`) and the measured a11y rows in `reports/a11y-check.md`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_448: ImprovementEntry = {
  id: 'IMP-448',
  claimToken: '9c902621-d7d2-4361-a67f-2129f1901fab',
  title: 'The Reflow Sweep Finishes All 24 Measurements, And Its Font Crash Is Named',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'scripts/verify-reflow-browser.ts',
    'scripts/README.md',
    'scripts/chunk-budget.json',
    'src/components/HomeSpeciesScreen.tsx',
    'src/components/speciesDashboard/SpeciesPulseStrip.tsx',
    'prompts/preflight/uni/reports/ci-health.md',
    'prompts/preflight/uni/reports/a11y-check.md',
    'prompts/preflight/uni/reports/a11y-baseline.md',
    'prompts/preflight/uni/reports/_triage.md',
    'src/domain/improvements/entries/imp-448.ts',
    'src/domain/improvements/prose/imp-448.ts',
    'src/domain/improvements/rationales.ts',
    'src/domain/improvements/claims/IMP-448.json',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-reflow-browser.ts',
      requiredSubstrings: ['measureRoute', 'settleOnRouteTitle'],
    },
    {
      filePath: 'scripts/browser-harness.ts',
      requiredSubstrings: ['LAUNCH_ARGS', 'applyUserFontConfig', 'fontFailureHint', '--disable-dev-shm-usage'],
    },
    {
      filePath: 'prompts/preflight/uni/reports/ci-health.md',
      requiredSubstrings: ['REFLOW-BROWSER: PASS', '24/24 measurements', 'PERF: baseline recorded'],
    },
    {
      filePath: 'prompts/preflight/uni/reports/a11y-check.md',
      requiredSubstrings: ['24/24 rendered measurements', 'measured, PASS', 'KNOWN-OPEN: 1'],
    },
  ],
};
