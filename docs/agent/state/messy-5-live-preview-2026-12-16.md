SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — MESSY-5 proved on the live preview, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** Freebuff (this chat)
**Branch:** `docs/messy-5-live-preview-2026-12-16`
**Base:** fresh `origin/main` `8adb18b61`
**Live site:** `https://askkim.github.io/A3-5/` serving `assets/index-Bs57v6Jn.js`
(379,436 B; live `build.json` commit `8adb18b6`, built `2026-12-16T17:55:11.566Z`, `dev: false`)
**Defect:** MESSY-5 in `MESSY_DATA_2026-12-16.md` — retired 2026-12-18; fixed in `93e65e2e6`; see docs/agent/state/findings-retirement-landed-2026-12-18.md
**Earlier local proof:** [`messy-5-sex-warning-2026-12-16.md`](./messy-5-sex-warning-2026-12-16.md)

## PART 1 — FOR HUMANS

**Result: PASS on the live preview at 390 × 844 and 1280 × 900.**

### Live build arrived

- At **2026-12-16T17:53:55Z** the live `build.json` was still on `a6209417` with entry
  `assets/index-DpDAR39x.js` and built `2026-12-16T17:50:56.668Z` (before the fix).
- At **2026-12-16T17:55:39Z** the live `build.json` changed to `8adb18b6`, entry
  **`assets/index-Bs57v6Jn.js`**, built **`2026-12-16T17:55:11.566Z`**, `appVersion:
  0.1.0-alpha.3`, `dev: false`. The entry returned HTTP 200 with **379,436 bytes**.
- Commit `8adb18b61` (which contains the MESSY-5 fix `8d7e279a4`) is on main. The two live walk
  contexts loaded `assets/index-Bs57v6Jn.js` and `assets/ImportExportHubScreen-CuQIxsIM.js` with
  status 200.

### What the live walk showed

Fresh browser context per width, empty app storage, service workers blocked, live
`https://askkim.github.io/A3-5/import-export/`: onboarding `Use My Workspace` → `Use Rabbit` →
`Import my records` → `Finish and open Import`, then 2A `Import Herd Roster (.CSV)` with
`docs/fixtures/import-samples/messy-2026-12-16/number-as-word.csv` (`Name,Tattoo,Sex,Breed,DOB` /
`Number Sex,NUM-1,3,New Zealand Red,2023-10-05`).

- **Review warning (exact, both widths):**
  `In "number-as-word.csv", 1 sex value could not be read and was saved as Unknown.`
  The review also showed `Merge 1 Animals Into This App`; the warning card appeared once
  (`warningCount: 1` at both widths).
- **Toast after Merge (exact, both widths):**
  `Spreadsheet & JSON Pedigree Importer import complete: 1 new animal (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries. In "number-as-word.csv", 1 sex value could not be read and was saved as Unknown.`
- **Row stays and saves as `Unknown` (both widths):** Herd shows `Number Sex` / `NUM-1` /
  `Unknown · New Zealand Red · Active`, with `Viewing 1–1 of 1` (Rabbit, `Active (1)`).
- **Receipt (unchanged, both widths):**
  `Import receipt — Spreadsheet & JSON Pedigree Importer` /
  `Came in: 1 animal row from a 1-row file.` /
  `Already in your herd: 0 matched existing animals.` /
  `New animal added: 1.` /
  `Left out: 0 rows — every row had an animal name or ear tag.`
- **Page errors:** none. At both widths `pageErrors: []`, `consoleErrors: []`, and failed requests
  `[]`.
- **Walk starts:** 390 × 844 at `2026-12-16T17:57:45.137Z`; 1280 × 900 at
  `2026-12-16T17:57:54.133Z`.

### Screenshots (live site)

- [`live-390-review.png`](../../screenshots/messy-5-live-2026-12-16/live-390-review.png) — review
  warning and `Merge 1 Animals Into This App` at 390 × 844.
- [`live-1280-review.png`](../../screenshots/messy-5-live-2026-12-16/live-1280-review.png) — review
  warning and merge button at 1280 × 900.
- [`live-390-toast.png`](../../screenshots/messy-5-live-2026-12-16/live-390-toast.png) — toast with
  the warning sentence at 390 × 844.
- [`live-1280-toast.png`](../../screenshots/messy-5-live-2026-12-16/live-1280-toast.png) — toast with
  the warning sentence at 1280 × 900.
- [`live-390-herd.png`](../../screenshots/messy-5-live-2026-12-16/live-390-herd.png) — the kept
  `Number Sex` row with `Unknown · New Zealand Red · Active` at 390 × 844.
- [`live-1280-herd.png`](../../screenshots/messy-5-live-2026-12-16/live-1280-herd.png) — the kept
  row at 1280 × 900.

### Files touched and scope

This page, 6 screenshots under `docs/screenshots/messy-5-live-2026-12-16/`, the two README index
rows, and a LANDED bullet. No app code, test, wording, verdict, or `TAG_READINESS` file was changed.
No wire entry was signed.

## PART 2 — FOR AI / DEVELOPERS

- **Live `build.json` check:** `curl https://askkim.github.io/A3-5/build.json` at
  `2026-12-16T17:53:55Z` read `entry: assets/index-DpDAR39x.js`, `builtAt:
  2026-12-16T17:50:56.668Z`, `commit: a6209417`. At `17:55:39Z` it read `entry:
  assets/index-Bs57v6Jn.js`, `builtAt: 2026-12-16T17:55:11.566Z`, `commit: 8adb18b6`,
  `appVersion: 0.1.0-alpha.3`, `dev: false`. The live HTML references
  `/A3-5/assets/index-Bs57v6Jn.js`; `curl -o /dev/null -w '%{http_code} %{size_download}'` reported
  `200 379436`. `8adb18b61` contains code commit `8d7e279a4`.
- **Walk setup:** Playwright Chromium on the live `https://askkim.github.io/A3-5/import-export/`,
  fresh `browser.newContext({ viewport, serviceWorkers: 'block' })` per width, no reused storage.
  Onboarding `Use My Workspace` → `Use Rabbit` → `Import my records` → `Finish and open Import`;
  dismissed the first toast; 2A button `Import Herd Roster (.CSV)` file chooser set to
  `number-as-word.csv`; review warning located by exact text; clicked
  `Merge 1 Animals Into This App`; toast and receipt read from `body.innerText`; then navigated to
  `https://askkim.github.io/A3-5/herd/` in the same context for the persisted row.
- **Exact live values:** `warningCount: 1`;
  review warning `In "number-as-word.csv", 1 sex value could not be read and was saved as Unknown.`;
  toast `Spreadsheet & JSON Pedigree Importer import complete: 1 new animal (0 parent links), 0 weights saved on the animals, 0 breedings, 0 care journal entries. In "number-as-word.csv", 1 sex value could not be read and was saved as Unknown.`;
  receipt `Import receipt — Spreadsheet & JSON Pedigree Importer` / `Came in: 1 animal row from a 1-row file.` /
  `Already in your herd: 0 matched existing animals.` / `New animal added: 1.` /
  `Left out: 0 rows — every row had an animal name or ear tag.`; herd snippet
  `N Number Sex NUM-1 Unknown · New Zealand Red · Active Unweighed COI 0.0% · 0/14 Viewing 1–1 of 1`.
  At both widths `pageErrors`, `consoleErrors`, `failed` were `[]`; loaded responses included
  `index-Bs57v6Jn.js` (200) and `ImportExportHubScreen-CuQIxsIM.js` (200).
- **Live walk times:** 390 context started `2026-12-16T17:57:45.137Z`; 1280 context started
  `2026-12-16T17:57:54.133Z`. Both ended on `/A3-5/herd/`.
- **Files touched:** `docs/agent/state/messy-5-live-preview-2026-12-16.md`, 6 PNGs under
  `docs/screenshots/messy-5-live-2026-12-16/`, rows in `docs/README.md` and
  `docs/agent/README.md`, and a `docs/agent/team/LANDED.md` bullet. No app code, test, gate,
  deploy file, workflow, prompt, budget, ceiling, decision row, verdict, or `TAG_READINESS` file
  changed; no wire entry signed.
- **Checks:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
  `npm run check:doc-claims`, `npm run verify:gates`, and `git diff --check` run on this branch.
- **Pointer follow-up (2026-12-16):** `docs/agent/TAG_READINESS_2026-12-14.md` pointer lines `↳ 2` and `↳ 5` and the base-audit OPEN items note now record MESSY-5 fixed in `8d7e279a4` (landed `8adb18b61`) and walked on live build `8adb18b6` at both widths, with audit history and verdicts unchanged.
- **TAG_READINESS tip refresh (2026-12-16):** checked fresh `origin/main` `a89c85ef7`; all 129 backticked commits and 40 linked state pages are on `main`; the header now names this tip and the MESSY-data fixes and live walks, row 11's newest measured keeper build is `d2f73f963` (`index-BuXpJ-qX.js`, 378,394 B), and verdicts are unchanged.
- **Row 6 ruling follow-up (2026-12-16):** Bea's 12:30 Option A ruling keeps delete/restore behaviour and rewords `TAG_READINESS` row 6 to what truly comes back (Active with identity and links; weight, weight entries, care logs, notes, cage, owner and breeder stay cleared), with proof from `DELETE_RESTORE_WHOLE_2026-12-16.md` walked at 390×844 and 1280×900 on `bf15e7007`, the restore toast `Moved 1 animal back to Active herd. Details cleared by a delete stay cleared.` and its archived-profile banner; no app change.
- **Next exact step:** none. The live preview shows MESSY-5 working at both widths.
