SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# DURABLE-BACKUP-NOW-1 — state page

**Last-Edited Timestamp:** 2026-12-18
**Chat:** Freebuff (branch `freebuff/ada4e3bb5244d37fddb221a5`)
**Base:** fresh `origin/main` `8832d95da162c62f47679f00d7dc473ceb1b5ff4`
**Order:** `docs/plans/workorder-durable-backup-now-1.yaml` (D1 done, D2 post-tag)

## PART 1 — FOR HUMANS

Kim's tag bar line on 2026-12-17: we do not tag without Admin, Developer and at least one way to run
a backup fully durable. In her words: "if I can't run a backup then we don't deliver on our
promise." Admin and Developer durability already landed (`ADMIN-DEV-BULLETPROOF-1`). This order adds
the one durable backup action before the tag: **Back Up Now**.

**What it does.** It sits on the Admin screen as a rescue door, in the same always-cached rescue area
as Admin and Developer, not the boot shell. One press writes a full workspace backup file
(`pedigree-full-backup-<timestamp>.json`) to the device. It calls the existing backup builder and the
existing local file save, uses only local data, and makes no network request. Import/restore stays
after the tag by Bea's ruling.

**Red-first test.** `src/components/__tests__/adminRescueBackupNow.render.test.tsx` failed on current
main because the Admin screen had no Back Up Now button. After the change it passes (2 tests): with
`navigator.onLine` false and `fetch` as a tripwire, the button is enabled, clicking it saves a full
backup whose JSON parses back with the two-animal herd, `fetch` is never called, and the Admin rescue
chunk stays in the precache. Existing backup suites still pass.

**Stale two-build offline walk at 390 x 844.** Two dev preview builds were made from this branch on
base `/A3-5/`: build A is the feature build (`AdminScreen-CdtciaFn.js`), build B added the marker
`Rescue backup (second build)` (`AdminScreen-Bem8DMwz.js`). Build A was opened online once, the
sample rabbit herd was loaded (293 animals, 3 breedings), and its service worker installed. Build B
was then published and the browser went offline (emulated offline plus server sockets destroyed).
The old build A copy stayed in the precache and served the Herd page; the Admin header button on
Herd opened the old Admin screen (no `(second build)` text, `AdminScreen-CdtciaFn.js` loaded), and
Back Up Now saved a valid 293-animal full backup. Back to Settings, the Admin quick launcher opened
the same old Admin screen, and Back Up Now saved a second valid 293-animal full backup with the same
breeding count. Both presses reported `Saved pedigree-full-backup-… to this device (293 animals).`
No server answered during the offline walk (only seven failed `/sw.js` update probes were attempted),
and there were 0 page errors and 0 console errors. 18/18 checks passed.

**Measured budgets.** Kernel ceilings were not touched: keeper boot 1,213 KiB, dev preview boot
1,216 KiB, both still under their ceilings (keeper boot 25 chunks / 1213 KiB; dev preview boot 25
chunks / 1216 KiB). Back Up Now sits inside the already-precached `AdminScreen` chunk, so no new
chunk or precache entry joined and no precache ceiling was raised. The AdminScreen chunk grew by
2,175 B (193,347 B to 195,522 B). Dev preview measured 136 entries / 4922 KiB against the unchanged
137 / 4935 ceilings; keeper measured 129 entries / 4570 KiB against the unchanged 133 / 4639
ceilings (Admin is hidden in the keeper direction). Kim's 2026-12-17 ruling is recorded in both
build blocks of `scripts/chunk-budget.json`.

## PART 2 — FOR AI / DEVELOPERS

- **Files changed:** `src/components/AdminScreen.tsx` (Rescue backup card, `handleBackUpNow` calling
  `generateWorkspaceBackupJsonChunks` + `downloadTextChunks` + `formatTimestampedBackupSlug`, status
  and error lines); new `src/components/__tests__/adminRescueBackupNow.render.test.tsx`;
  `scripts/chunk-budget.json` (precache reasons in both build blocks, no ceiling moved);
  `docs/agent/V3_TAG.md`; new `docs/plans/workorder-durable-backup-now-1.yaml`; generated
  `docs/agent/state/REMAINING_WORK.md` and `src/app/adminPlanRunSummary.ts`; `docs/agent/team/wire/chats.md`
  and `wire/INDEX.md`; this state page and its README rows.
- **No new chunk, route, module id, or boot import.** The Admin route passes the live `snapshot` to
  `AdminScreen`; the button is disabled when no snapshot is supplied in a bare test. Imports used
  are the existing builder (`domain/syncAndExports`) and local save (`utils/webFileActions`), both
  already reachable from the Admin cluster. No network call is made by the handler.
- **Builds A and B (dev preview, base `/A3-5/`, `DEV_PAGES_REPO=AskKim/A3-5 GITHUB_REPOSITORY=AskKim/A3-5`):**
  - A `build.json` entry `assets/index-Bh9oQfuQ.js`, builtAt `2026-12-18T00:08:56.269Z`, commit
    `8832d95d`; `AdminScreen-CdtciaFn.js` 195,522 B sha256
    `449013d55cde0ef859a9c1526e0743ab916eda2e9380978449f0acd15cd2aee1`; entry sha256
    `3add8d92b431d90268bc9c416000eb84582c8f1c7210e986d667b586f5be97d0`; `sw.js` sha256
    `0e02b6794a351789c78bb0c5e00a6abed1c95e3ec2cf3c7ab75ac2be68a2374e`; precache 136 entries /
    5226.40 KiB raw.
  - B marker `(second build)` in the Rescue backup heading; entry `assets/index-Cp9B8UEN.js`,
    builtAt `2026-12-18T00:09:15.451Z`; `AdminScreen-Bem8DMwz.js` sha256
    `a0f703547be3ee65915fb33e39ba79df1a4c2c06ea17851fb59c807f34747f68`; entry sha256
    `4bce5edc15189c5829c34cffb8dbfdadb893710afa0a826f5aa29d55906a9adf`; `sw.js` sha256
    `23f21ad1b4e6239309047890063e520d35576ab7f1df07ff16ae95241057a32b`; precache 136 entries /
    5226.42 KiB raw.
- **Harness:** scratch Node static server on `127.0.0.1:43192` serving A then B at `/A3-5/`
  (`Cache-Control: no-store`, request log, socket destroy in offline mode), Playwright Chromium
  159 headless shell, viewport 390 x 844, `serviceWorkers: 'allow'`, `acceptDownloads: true`,
  timezone `America/Chicago`, `context.setOffline(true)`. Results: `18/18` checks; saved downloads
  `pedigree-full-backup-2026-12-17-181215.json` both from Herd and from Settings, 293 animals and 3
  breedings each; offline walk served 0 responses from the static server; 7 failed `/sw.js` probes
  attempted; precache stayed 136 entries. Builds, server, harness, downloads and results lived in
  gitignored/scratch paths and were removed before landing.
- **Limits:** desktop headless Chromium only (not a physical phone, installed PWA, iOS or Android);
  the walk used the dev preview direction where Admin is active; the keeper direction hides Admin
  and therefore emits no Back Up Now button, the same as Admin under ADMIN-DEV-BULLETPROOF-1;
  import/restore was not built (D2 waits for the tag).
