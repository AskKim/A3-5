/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-448, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_448: ImprovementProse = {
  summary:
    'The rendered reflow gate kept reporting `3 of 24` measurements, at a different route each run, so every audit after it carried `verify:reflow-browser: UNVERIFIED`. It looked like flakiness; it was two deterministic defects wearing the same symptom. The sweep launched one browser and reused two contexts for twenty-four navigations, so when the process died the whole run died with it. The death itself came from Skia: `FATAL third_party/skia/src/ports/SkFontMgr_FontConfigInterface.cpp:163] Not implemented`, SIGTRAP, on exactly the screens that asked for a font fallback — this container ships Chromium and its libraries but no `/etc/fonts/fonts.conf` and no fonts, so `bench`, `breeding`, `reports`, `memo` and `journal` aborted while `home` and `settings` rendered. Each measurement now runs in a browser of its own, launched with `--no-sandbox --disable-dev-shm-usage --disable-gpu`, retried once, and closed in a `finally`; a route that still dies is reported with its name, viewport, attempt count and the decisive line, and the sweep continues. The gate points `FONTCONFIG_FILE` at a per-user `fonts.conf` when the system one is missing, and a Skia font abort now carries the install that fixes it. The repaired sweep then caught a real regression on the merged tree: a `-mx-1` negative margin pushed the same dashboard button 4 px past the viewport at 320 and 640 (`right=324`/`644`), so the margin box was removed in `HomeSpeciesScreen` and `SpeciesPulseStrip` rather than reported and left. The sweep measures 24 of 24 in 21.2 seconds with zero retries, and both reports carry the measured numbers instead of `UNVERIFIED`.',
  userIntent:
    'The owner asked for the campaign’s last red gate to be repaired as a robustness problem first, and for the reports to record what was actually observed rather than defaulting to `UNVERIFIED`.',
  restorePlaybook: [
    'Keep the per-route launch: sharing one browser is the defect, not an optimisation. `measureRoute` must keep its `finally { browser.close() }`, or one dead page takes the remaining routes with it again.',
    'Keep `LAUNCH_ARGS` (`--no-sandbox --disable-dev-shm-usage --disable-gpu`) and `applyUserFontConfig`: a CI runner has both a system fontconfig and fonts, a minimal container may have neither, and without the user `fonts.conf` fallback Skia aborts with `FATAL SkFontMgr_FontConfigInterface.cpp:163] Not implemented` on the first screen that needs a fallback.',
    'The retry is bounded at two attempts and a failure is recorded per route rather than thrown: a real layout defect must appear in the problems list beside the measured routes, not stop the run before the list exists.',
    'Do not remove the font hint from the failure message: `fonts-dejavu-core` (or `FONTCONFIG_FILE` pointing at a font directory) is the fix, and a bare `Target page, context or browser has been closed` costs the next reader the whole diagnosis again.',
    'Re-run `npm run build` before the gate and record the sweep count in `reports/ci-health.md`: the report is compared against `24/24` and the LCP/TBT/CLS baseline, so a regression is visible there even when CI is green.',
  ],
};
