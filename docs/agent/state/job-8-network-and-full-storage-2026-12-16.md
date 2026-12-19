SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — idle work job 8: network cut and loaded storage walk, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Branch:** `job-8-network-and-full-storage`
**Base:** fresh `origin/main` at `10664298f0367e1d92480b1fcd16d07f74de29af`, fetched 2026-12-16
**Findings page:** `JOB_8_NETWORK_AND_FULL_STORAGE_2026-12-16.md` — retired 2026-12-18; carried by docs/agent/state/job-8-network-and-full-storage-2026-12-16.md
**Screenshots:** [`./job-8-network-and-full-storage/`](./job-8-network-and-full-storage/)

## PART 1 — FOR HUMANS

Idle job 8 was walked at **390 × 844** in the cloud browser on the audit build of fresh main
`10664298f` (`assets/index-CdbpkXMJ.js`, 391,587 B), because the keeper build has no Admin or
Storage Stress page. The keeper path was: open the app, open the herd, open one animal, add a
weigh-in, log a breeding, open the calendar, export one document (CSV).

- **Run 1, network cut after the app loaded:** the path passed with **no stalls**. The same two
  saves took 237 ms (weigh-in) and 219 ms (breeding). **Offline reload works**: `/` reloaded from the
  service worker in 137 ms, and `/import-export/` reloaded after the saves with the same records
  (`2 animals · 1 breeding`, journal entry and breeding still there). Only background update checks
  failed in the console; no message reached the screen.
- **Run 2, storage loaded with the app's own Storage Stress tool:** the tool `Find the edge` stopped
  at its cap (`The tool stopped at its cap` / `Stopped at the tool's cap; this phone did not
  refuse.`), 11 of 13 batches, 41,083 rows, 2.0 GiB written, 269 MiB used of an 11.0 GiB browser
  quota (about 2.4%). **The device was not near full**, so the true full-storage case is still
  unmeasured.
- **Stalls seen in Run 2:** two slow saves, both with the button showing a spinner and busy label
  and no lost typing:
  1. **Worst — Breeding screen, `Log Rabbit Breeding`:** about **9.5 seconds** with `Saving Rabbit
     Breeding…`; the ledger still showed `(0)` / `No rabbit pairings recorded yet.` until it saved.
  2. **Herd → Bramble animal record, `Save Entry` in `Weights & Care Journal`:** about **8.0
     seconds** with `Saving...` before `Weight Check logged.` appeared.
- **No error a keeper cannot act on** was seen in either run.
- **Main was red at the base.** CI run `49712005183` on `10664298f` failed in job `Test, Typecheck &
  Build` at step `Verify every screen reflows at 400% and 200% zoom`. The branch is pushed and was
  not landed through the Merge Train.
- **No app code or copy changed.** Documentation and screenshots only.

## PART 2 — FOR AI / DEVELOPERS

- **Walk build:** `npm run build:audit` on fresh `origin/main` `10664298f`, `dist/build.json` entry
  `assets/index-CdbpkXMJ.js` (391,587 B), `commit: 10664298`, `auditBuild: true`. Keeper build on the
  same commit (`npm run build`) was `assets/index-B49vioCb.js`, 379,555 B; not walked.
- **Server/browser:** `npx vite preview --host 0.0.0.0 --port 3026 --strictPort --bypass-lock` on
  the chat preview host; cloud browser tab driven by `preview_playwright`, viewport 390 × 844 set
  in every script, Chrome 158 on Windows. App state reset per run with Settings → `Erase everything
  in this browser`. Admin switched on through the app's browser-local
  `pedigree.dev.moduleStatusOverrides.v1` override only for the Storage Stress page.
- **Run details:** see the findings page for the full per-step table, exact words, save timings,
  `navigator.storage.estimate()` readings, screenshots and the list of 25 PNGs under
  `docs/agent/state/job-8-network-and-full-storage/`.
- **Files changed:** `docs/agent/findings/JOB_8_NETWORK_AND_FULL_STORAGE_2026-12-16.md`, this page,
  `docs/agent/state/job-8-network-and-full-storage/` (25 PNGs), `docs/README.md` rows, and the wire
  entry. No source, test, plan, copy, budget, ceiling, gate, deploy, decision, scorecard or keep-off
  file changed.
- **Checks:** docs-only change; `npm run audit:docs -- --check` and `npm run verify:gates` results
  are recorded in the handoff. No full test suite was run.
- **Landing:** `origin/main` CI on `10664298f` is red (run `49712005183`, job `Test, Typecheck &
  Build`, step `Verify every screen reflows at 400% and 200% zoom`), so the branch is pushed with
  `cloud_git` and left from the Merge Train, per the brief.

### What needs a decision

- Whether the storage-nearly-full walk must be repeated on a phone or profile with a smaller quota
  (the desktop browser here has an 11.0 GiB quota and the app's Storage Stress `Find the edge`
  stops at 2.0 GiB written / 41,083 rows, only about 2.4% of quota), or whether to accept the loaded
  storage pass as the job's record.
- Whether the two 8–9.5-second saves on a 41,074-row workspace should become a defect/owner row for
  a later fix. **Answered 2026-12-16:** fixed in
  `docs/agent/findings/SLOW_SAVE_LOADED_STORE_2026-12-16.md` § *Before and after, same loaded store,
  click to success toast* / § *What changed* — `Save Entry` 8,369 -> 3,448 ms, `Log Rabbit Breeding`
  8,374 -> 3,237 ms, commit `5c9221a2c` on main, no ceiling changed.
