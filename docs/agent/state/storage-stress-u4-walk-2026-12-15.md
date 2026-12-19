SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — the Storage Stress keeper walk and U4 close

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Row U4 of `workorder-unreachable-screens` asked whether the Storage Stress page existed and had been
looked at in a browser. The page landed from pull request #27 (`src/components/StorageStressPage.tsx`,
commits `2608387f6` through `1cb568c01`). On 2026-12-15 I walked it in the audit build of `main`
`be4d6ccbe0e0fd4f470e93969ae0a44cfe9d79da` (the merged tree after `main` moved again), at 390 × 844
and at 1280 × 900, with `admin` on through the app's browser-local override. The release build at the
same tip also passed `npm run build` and `npm run verify:chunks`.

**What the page showed before any run.** Heading `Storage Stress`, its description and `Back to
Admin`, then the red `Start over: erase everything in this browser` panel, `Workspace: Storage Stress`
with `Keeper rows found there: 0. Rows Clear will remove now: 0.`, and `Write a set` with the device
line `Tier 5 · Desktop / Laptop · ~8 GB browser RAM · 4 CPU threads · 3586 MB JS heap limit`. The
four sizes (Small marked `DEFAULT`, Medium, Large, Detonate), `Find the edge`, `Export the bloat
workspace`, the greyed `Clear the marked rows`, and `Tools on other sites` all rendered. At 390 the
size cards stack in one column; at 1280 they pair in two columns (Small/Medium and Large/Detonate)
and the page reads cleanly. There was no sideways scroll at either width (`scrollWidth = clientWidth`,
390 = 390 and 1280 = 1280) and no page error.

**Sizes, one at a time, with Clear between each:**

- **Small:** 361 rows in 0.2 seconds at both widths (1,473 rows/s at 390; 1,467 at 1280), 3.5 MiB of
  database writes, 2.7 MiB shown as space used. Clear asked `Remove 361 marked rows?` and reported
  `Cleared — Removed 361 rows and 12 KiB in 170 ms` at 390 and 211 ms at 1280.
- **Medium:** 1,771 rows in 0.5 seconds at 390 and 0.6 seconds at 1280, 16 MiB of writes, 9.1 MiB
  shown as space used. Clear asked `Remove 1,771 marked rows?` and reported `Removed 1,771 rows and
  0 B` (372 ms at 390; 421 ms at 1280).
- **Large:** 5,901 rows in 1.4 seconds at both widths, 55 MiB of writes, 29 MiB shown as space used.
  Clear asked `Remove 5,901 marked rows?` and reported `Removed 5,901 rows and 0 B` (1.0 s at 390;
  1.1 s at 1280).

The `0 B` reading after Medium and Large is the browser-estimate reading already recorded in
`AskKim/buffy` `agent/PHONE_TEST_LIST.md` step 6; it is not a new defect. After the third Clear,
`Rows Clear will remove now: 0` and the Clear button was disabled.

**The refusal.** Before pressing Detonate, `navigator.storage.estimate` was set in the test page to
100 MiB free (test-page override only; no source change and no data written). The Detonate question
read `Write the Detonate set? It writes 23,501 rows and needs about 189 MiB...`. Pressing `Yes, write
Detonate` showed `Not started. This device has 100 MiB free and this set needs about 189 MiB; clear
the marked rows or run a smaller set.` and left `Rows Clear will remove now: 0`.

**The cap.** The merged tree also carries the new Find the edge cap. Opening its question (then
cancelling, so nothing was written) read: `Find where this phone stops? It writes up to 93,031 rows
in 13 growing batches of 200 to 25,973 animals (about 946 MiB on disk if it reaches that size), and
stops the moment the browser refuses or reaches the tool's cap: 100,000 rows or 2.0 GiB written by
the run, whichever comes first.` The cap question is captured at both widths; the full growth run is
left to the phone test list, not this desktop walk.

**What U4 changed.** The stale wording that said Storage Stress was absent or unmerged is gone from
`docs/decisions/decisions.json`, `src/app/moduleHiderIds.ts`, `AskKim/buffy` `audits/AUDIT_BUILD_SCREENS.md`,
`docs/agent/README.md` and `docs/README.md`. The plan row is `[DONE]` with this walk as evidence, and
`next_action` moves to V1. `scripts/verify-dev-preview-admin.ts` already named Storage Stress in its
PASS line and was not changed. No page behaviour changed, and no budget, gate, floor or allowlist
moved. No failing check was added first because U4 is wording and evidence, not a behaviour change.

**What waits on Kim:** V1, the teamwork viewer, waits for the `0.1.0-alpha.3` tag. Nothing else on
this plan is open.

## PART 2 — FOR AI / DEVELOPERS

- Walk build: `npm run build:audit` at `be4d6ccbe0e0fd4f470e93969ae0a44cfe9d79da` (the merged tree);
  `dist/hidden-omitted.json` was `{"omitted":[],"auditBuild":true,"stubs":[]}`; `dist/build.json` was
  `commit=be4d6ccb, appVersion=0.1.0-alpha.3, dev=false`; served at `http://127.0.0.1:4173` with
  `npx vite preview --host 0.0.0.0 --port 4173 --strictPort`.
- Release baseline at the same tip before edits: `npm run build` exit 0; `npm run verify:chunks`
  PASS — 109 chunks, 628 static edges, 0 distinct cycles, largest code chunk 372 KiB
  (`index-Cm0ybaMA.js`), precache 129 entries / 4404 KiB, boot 26 chunks / 1196 KiB.
- Walk driver: Playwright Chromium headless, fresh contexts at 390 × 844 and 1280 × 900,
  `serviceWorkers: 'block'`, empty workspace after setup, `localStorage['pedigree.dev.moduleStatusOverrides.v1']`
  set to `{"admin":"active"}` before load. Door: `s` → Settings → Admin → Storage Stress. Setup used
  the getting-started flow with the `empty` mode.
- Refusal exercise: the page reads `navigator.storage.estimate()` through `STORAGE_STRESS_STORAGE_PORT.readStorageEstimate`.
  The test page replaced `navigator.storage.estimate` with `{quota: 70 GiB, usage: 70 GiB - 100 MiB}`
  after the three Clear runs; Detonate then refused before writing. No app source or build was changed
  for the refusal.
- Screenshots, 14 files under `docs/agent/state/`:
  - 390 × 844: [before](./shots-storage-stress-390-before.png),
    [Small](./shots-storage-stress-390-small.png),
    [Medium](./shots-storage-stress-390-medium.png),
    [Large](./shots-storage-stress-390-large.png),
    [Cleared](./shots-storage-stress-390-cleared.png),
    [refusal](./shots-storage-stress-390-refusal.png),
    [Find the edge question](./shots-storage-stress-390-edge-question.png).
  - 1280 × 900: [before](./shots-storage-stress-1280-before.png),
    [Small](./shots-storage-stress-1280-small.png),
    [Medium](./shots-storage-stress-1280-medium.png),
    [Large](./shots-storage-stress-1280-large.png),
    [Cleared](./shots-storage-stress-1280-cleared.png),
    [refusal](./shots-storage-stress-1280-refusal.png),
    [Find the edge question](./shots-storage-stress-1280-edge-question.png).
- Changed wording:
  - `docs/decisions/decisions.json` — the `2026-12-13-dev-preview-two-build-split` decision now says
    the page lives in the tree and opens from the Admin room.
  - `src/app/moduleHiderIds.ts` — header comment now says the page lives in
    `src/components/StorageStressPage.tsx` and is carried by builds that keep `admin` on.
  - `AskKim/buffy` `audits/AUDIT_BUILD_SCREENS.md` — table, findings, and the Storage Stress section
    now record the present page and this walk, keeping the 2026-12-13 absence as history.
  - `docs/agent/README.md`, `docs/README.md` — report summary corrected; state page listed.
  - `docs/plans/workorder-unreachable-screens.yaml` — U4 `[DONE]`, `verified` updated, `next_action`
    moved to V1.
  - `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md`, `docs/agent/state/REMAINING_WORK.md`,
    `src/app/adminPlanRunSummary.ts` — regenerated from the edited ledger and docs.
- Proof run:
  - Focused Storage Stress suites: 11 files, 65 tests passed.
  - Neighbouring module-hider, module-hidability, module-changelog and doc-claims suites: 4 files, 44
    tests passed.
  - `npx tsc --noEmit` exit 0.
  - `npm run build` exit 0; `npm run verify:chunks` PASS: 109 chunks, 628 static edges, 0 distinct
    cycles, largest code chunk 372 KiB, precache 129 entries / 4404 KiB, boot 26 chunks / 1197 KiB on
    the final merged tree (the walk build `be4d6ccbe` measured 1196 KiB; main's install hint added
    1 KiB). The two warnings are the boot closure under budget and the boot allowlist naming 27
    hidden modules; both are allowed on this tree.
  - `npm run verify:hidden-omission` exit 0.
  - `npm run verify:decisions` PASS; `npm run verify:dev-preview-admin` PASS; `npm run
    check:doc-claims` PASS (1090 sources); `npm run verify:gates` PASS; `npm run
    verify:bundle-budget` PASS in both directions (dev preview 116 chunks / 671 edges / 373 KiB /
    131 precache entries / 4410 KiB / boot 26 chunks / 1201 KiB; keeper 109 / 628 / 372 / 129 /
    4404 / 26 / 1196).
  - No budget, gate, floor or allowlist changed.
- Byte cost: U4 itself changed no page behaviour; the merged tree carries main's Find the edge cap
  and the `(includes rewrites)` wording. Release numbers stayed 109 chunks / 628 static edges /
  372 KiB / 129 precache entries / 26 boot chunks (1197 KiB on the final merged tree). The merged tree had one red test:
  `storageStressPage.edge.test.tsx` still expected the old `Bytes written by this run:` label; it now
  expects `(includes rewrites)`.
- What is left: U4 is closed. V1 waits for the `0.1.0-alpha.3` tag; it is the only open row.
