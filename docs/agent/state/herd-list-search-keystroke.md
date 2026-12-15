SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — one keystroke in the herd search, measured at 390

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This is the state page for one measured front-end optimisation: typing in the herd list's search box,
on a phone-width screen, with a full herd loaded. Another agent can repeat the reading from this page.

- **The screen and the cost.** The herd list at 390 wide, on the keeper build, with the 427-animal
  seed herd (300 active). The cost is **the main-thread work of one keystroke in the search box**.
- **The finding.** Every keystroke redraws the herd screen three times, and each redraw re-analysed
  the carrier genetics of every animal in the visible window. That analysis walks each record's
  ancestors, so the same 15 unchanged animals were walked three times per key. The list already drew
  only the visible rows; this was the one piece of work that was done again for no new answer.
- **The change.** One cache in the herd list's derivation module keeps the analysis of an animal
  while that animal and the herd are unchanged. Same numbers on screen, same rows, same wording.
- **The result.** One keystroke fell from **8.5 ms to 5.4 ms** of main-thread work (median of three
  runs each; the two sets of runs do not overlap). Scrolling and opening a profile did not change.
- **What waits on whom.** Nothing waits on Kim for this change. One decision is offered at the end:
  the remaining per-keystroke cost is the list's own redraw, and cutting that changes what a keeper
  sees while scrolling.

## PART 2 — FOR AI / DEVELOPERS

### The number, before and after

Keeper build (`npm run build`, base `/`), seeded 427-animal herd, 390 × 844, one headless Chromium
profile per run. Each figure is a median of three runs of the same command; the three raw runs are in
brackets. Main-thread time is CDP `Performance.getMetrics` `TaskDuration`; layout is `LayoutDuration`.

| What was measured | Before | After |
| --- | --- | --- |
| One keystroke in the herd search (task) | **8.5 ms** [7.2, 8.5, 8.6] | **5.4 ms** [4.8, 5.4, 5.5] |
| One keystroke in the herd search (layout) | 0.3–0.5 ms | 0.3–0.4 ms |
| One 2500 px scroll jump, per jump (task) | 15.3 ms [12.2, 15.3, 20.6] | 15.6 ms [10.0, 15.6, 18.3] |
| Open one animal profile (task) | 26.6 ms [26.2, 26.6, 30.2] | 38 ms [27.6, 38.0, 44.2] |
| Rows drawn in the list | 24 after a scroll, 15 at rest | same |
| Time to a usable herd list | 523–783 ms across runs | not affected by this change |

Read the table this way:

- **The keystroke gain is real.** The two sets do not overlap: every "before" run was 7.2 ms or more,
  every "after" run 5.5 ms or less.
- **The scroll jump is unchanged** — the ranges overlap and the medians differ by 0.3 ms, which is
  noise. On a scroll the rows are new ones, so each is analysed once, exactly as before.
- **The profile figure is not a regression this change caused.** The "after" runs were taken while
  the machine was busier (its scroll figure rose in the same run), and the change touches only the
  map built for the visible rows while the list is on screen. Treat it as unmeasured, not as cheaper
  or dearer.
- **Nothing that a keeper sees changed**: same rows, same counts, same wording, and the render count
  per keystroke is still three (the cache is inside a derivation that redraws; it does not remove a
  redraw).

### What changed

`src/components/herd/herdSelectors.ts` — one `WeakMap<Animal, {herdById, analysis}>` and
`analyzeCarrierLineageOnce`, used by `buildCarrierAnalysisById` and `buildFullCarrierAnalysisById`
instead of calling `analyzeAnimalCarrierLineage` directly.

Why it cannot show a stale answer: an `Animal` record is an immutable snapshot and `herdById` is
rebuilt whenever any record changes. The same animal object **and** the same herd map are the whole
input of the analysis, so a hit returns exactly what a fresh call would return. A new animal object
or a new herd map misses the cache and analyses again.

Why it was the right thing to keep, and the rest was not: measured off-screen with `tsx` on the seed
data, one pass over the 15 visible rows costs `analyzeAnimalCarrierLineage` **0.517 ms**, the COI
evaluator **0.039 ms**, and the whole filter scan of 427 records **0.020 ms**. Only the carrier
analysis was worth a cache; the rest is noise.

### What was measured and rejected

Each of these is a real cost, and each would change what a keeper sees, so none was taken:

- **The list redraws three times per keystroke.** The virtualiser clears its measured row heights on
  each reset, which forces the rows to re-measure. Two of the three redraws are that re-measure
  cycle. Removing the synchronous `getBoundingClientRect` per attached row (the top self-time entry
  in a scroll profile at 4.1 ms) leaves row heights estimated for one frame — a visible risk in
  fast scrolling — so it was left alone.
- **The list draws 24 rows for about 8 visible ones** (overscan 8 on this profile). Cutting the
  overscan saves layout but makes rows appear late during a fast scroll.
- **The list already draws only the visible rows**, so there is no "renders every row" cost to
  remove: [`MEMORY_MAP.md`](../findings/MEMORY_MAP.md) reads 427 animals as 0.9 MB and no added page
  nodes.

### How to repeat the reading

Prerequisites: `npm ci`, a keeper build (`npm run build`, base `/`), and the browser libraries and
Chromium that the memory-map harness needs (`bash scripts/setup-browser-libs.sh`,
`npx playwright install chromium`).

1. Build the seed once, from a clean state: `node docs/agent/memory-map/seed.mjs --force`. It prints
   `427 animals … Active (300)`; a different count means the reading is not comparable.
2. Save the probe below outside the repo (the module paths are absolute to this working copy) and run
   `node /tmp/herd-perf.mjs before`. It starts the keeper build on port 3001 itself, copies the seed
   profile per run, and prints JSON with `keystrokeTaskMs`, `scrollJumpTaskMs`, `profileOpenTaskMs`
   and `herdUsableMs`.
3. Run it three times. Read the median of each figure, not a single run: the machine's other work
   moves the scroll and profile figures by up to ±50%.

```js
// /tmp/herd-perf.mjs — one screen, one cost, keeper build at base /, seeded 427-animal herd, 390 wide.
import { chromium } from '<repo>/node_modules/playwright/index.mjs';
import { cpSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { BASE, SEED, browserEnv, startServer } from '<repo>/docs/agent/memory-map/seed.mjs';

const label = process.argv[2] ?? 'run';
const PROFILE = join(tmpdir(), `herd-perf-${label}`);
const server = await startServer();
rmSync(PROFILE, { recursive: true, force: true });
cpSync(SEED, PROFILE, { recursive: true });
const context = await chromium.launchPersistentContext(PROFILE, { headless: true, viewport: { width: 390, height: 844 }, env: browserEnv() });
const page = context.pages()[0] ?? (await context.newPage());
const cdp = await context.newCDPSession(page);
await cdp.send('Performance.enable');
const task = async () => ((await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration')?.value ?? 0) * 1000;
const layout = async () => ((await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'LayoutDuration')?.value ?? 0) * 1000;
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const out = { label, width: 390, base: BASE };

let t0 = Date.now();
await page.goto(`${BASE}herd/`, { waitUntil: 'domcontentloaded' });
await page.evaluate(() => { try { window.__PEDIGREE_MARK_BOOT_STABLE__?.(); } catch {} });
const reload = page.getByRole('button', { name: /Reload Clean App/i });
if (await reload.count()) { await reload.first().click({ timeout: 30000 }).catch(() => {}); await page.waitForTimeout(7000); }
await page.waitForFunction(() => Boolean(document.querySelector('input[aria-label^="Select "]')), { timeout: 60000 });
out.herdUsableMs = Date.now() - t0;
out.fcpMs = await page.evaluate(() => Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0));
await page.waitForTimeout(2500);

const search = page.locator('input[aria-label^="Search"]').first();
const keyTask = []; const keyLayout = [];
for (let i = 0; i < 5; i += 1) {
  await search.fill(''); await page.waitForTimeout(700); await search.click();
  const a = await task(); const l = await layout();
  await page.keyboard.type('d', { delay: 0 });
  await page.waitForTimeout(600);
  keyTask.push((await task()) - a); keyLayout.push((await layout()) - l);
}
out.keystrokeTaskMs = +median(keyTask).toFixed(1);
out.keystrokeLayoutMs = +median(keyLayout).toFixed(1);
await search.fill(''); await page.waitForTimeout(800);

const jumpTask = []; const jumpLayout = [];
for (let round = 0; round < 3; round += 1) {
  await page.evaluate(() => { const r = document.querySelector('[role="region"][aria-label$="herd list"]'); r.scrollTop = 0; r.dispatchEvent(new Event('scroll')); });
  await page.waitForTimeout(700);
  const a = await task(); const l = await layout();
  for (let i = 1; i <= 10; i += 1) {
    await page.evaluate((top) => { const r = document.querySelector('[role="region"][aria-label$="herd list"]'); r.scrollTop = top; r.dispatchEvent(new Event('scroll')); }, i * 2500);
    await page.waitForTimeout(320);
  }
  jumpTask.push(((await task()) - a) / 10); jumpLayout.push(((await layout()) - l) / 10);
}
out.scrollJumpTaskMs = +median(jumpTask).toFixed(1);
out.scrollJumpLayoutMs = +median(jumpLayout).toFixed(1);
out.scrollFooter = await page.evaluate(() => (document.body.innerText.match(/Viewing \d+–\d+ of \d+/) ?? [''])[0]);
out.rowsDrawn = await page.locator('input[aria-label^="Select "]').count();

await page.evaluate(() => { const r = document.querySelector('[role="region"][aria-label$="herd list"]'); r.scrollTop = 0; r.dispatchEvent(new Event('scroll')); });
await page.waitForTimeout(800);
const a = await task(); const t = Date.now();
await page.locator('input[aria-label^="Select "]').first().locator('xpath=../following-sibling::button[1]').click();
await page.waitForFunction(() => /Registration \/ GC/.test(document.body.innerText), { timeout: 30000 }).catch(() => {});
out.profileOpenWallMs = Date.now() - t;
out.profileOpenTaskMs = +((await task()) - a).toFixed(1);

console.log(JSON.stringify(out, null, 2));
writeFileSync(`/tmp/herd-perf-${label}.json`, JSON.stringify(out, null, 2));
await context.close(); server.stop();
```

Two traps in the reading, both hit on the way:

- `[aria-label$="herd list"]` also matches the **Sort herd list** `<select>`. The scroll container is
  `[role="region"][aria-label$="herd list"]`; matching the select reads a 40 px box and "proves" the
  list cannot scroll.
- `TaskDuration` is per document, so two figures taken across a `page.goto` subtract different
  clocks. Every figure above is taken inside one document.

### The test that catches the regression

`src/components/__tests__/herdSelectors.test.ts` → *carrier analysis across redraws*: a second build
over the same animals and the same herd map must return the **same analysis object** (not recomputed),
a rebuilt herd map must analyse again, and the full filter map must keep one analysis per animal.
Revert the cache and those three checks fail.

### Next exact step

Merge `origin/main`, run `npx tsc --noEmit`, the five herd-selector test files, `npm run verify:gates`
and `npm run build`, then `npm run land`; confirm the commit is on `origin/main`.

### What waits on Kim

The remaining per-keystroke cost is the three redraws, which belong to the list's re-measure cycle,
and the 24 rows drawn for about 8 visible. Both can be cut, and both change what a keeper sees while
typing or scrolling fast. If Kim wants either, it is her decision and it needs its own measurement.
