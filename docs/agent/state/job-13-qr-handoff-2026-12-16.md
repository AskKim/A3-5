SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — idle job 13, the QR handoff, 2026-12-16

**Last-Edited Timestamp:** 2026-12-19
**Chat:** Freebuff (this chat)
**Branch:** `job-13-qr-handoff`
**Base:** fresh `origin/main` at `11d57db238726788d189c5d000b06bce0378dc2c` (`11d57db23`), fetched 2026-12-16;
**Merge bases:** fresh `origin/main` at `17cf3c13d` (green 12/12) merged before the first queue; after quarantine, `origin/main` `d4e760e19` merged into the branch keeping both sides of `docs/README.md`, `docs/agent/team/wire/bo.md` and `INDEX.md` and rebuilding the index; `d4e760e19` was red (`Test, Typecheck & Build` and `build` failed), so the branch was held; after main went green the branch merged `origin/main` again (`bcc6b3f6f`) and landed as `5083bc545`
**Findings page:** [`../../app/admin/QR_HANDOFF_2026-12-16.md`](../../app/admin/QR_HANDOFF_2026-12-16.md)
**Images:** [`./job-13-qr-handoff-2026-12-16/`](./job-13-qr-handoff-2026-12-16/)

## PART 1 — FOR HUMANS

This is the proof for idle job 13: *the QR handoff — what a buyer receives and what the importing
phone shows.* Look and record only — **no code, copy, gate, ceiling, count or budget changed.**

### What was proved

- **Decoded with a real decoder:** zxing-cpp 3.2.2 (Python 3.12 venv) on the 512 × 512 PNG of each
  card's own QR SVG. All three depths decoded to the **same single QR Code**, version 6, EC level M:
  `http://127.0.0.1:3013/pedigree/?route=herd&species=Rabbit&animalId=univ-rabbit-ixyniv`.
- **Three depths:** 3 Gen, 5 Gen, 8 Gen (the deepest offered) on the Pedigree screen, subject
  `Deep Root 8G` (`D8T-256`) in seeded workspace `Job 13 QR Herd`.
  - 3 Gen card: 14,994 B, `This document holds 3 generations. Drawing stopped at generation 3: you chose 3 generations for this document.`, 14 ancestors, no Gen 4+ section.
  - 5 Gen card: 17,361 B, `This document holds 5 generations.`, Gen 4–5 list 24 recorded ancestors (16 + 8).
  - 8 Gen card: 18,204 B, `This document holds 8 generations.`, Gen 4–8 list 31 recorded ancestors (16 + 8 + 4 + 2 + 1) = all 45 recorded ancestors.
  - QR SVG 6,222 B and PNG 3,941 B are identical at all three depths.
- **What arrives:** the QR carries only the URL to the seller's local animal profile. The `.HTML`
  card file carries the pedigree for the chosen depth and opens offline from disk with 0 http(s)
  requests, but its QR still points only at the profile URL.
- **What is missing:** the QR carries no pedigree data at all (no name, ancestors, COI or depth).
  The card omits the on-screen ARBA readiness card, the `Known 3-Gen: 14/14 (100%)` COI detail,
  the Show Honors line, the tree legend, the on-screen tree's 465 empty/Unknown slots, and puts
  Gen 4–8 in a collapsed list of name/tattoo/variety only (no weight, registration, honors or sex).
- **Buyer's phone:**
  - fresh phone online: gets `GETTING STARTED · STEP 1 OF 3`, address becomes `/`, and never
    shows the scan notice at 1–8 s;
  - buyer with own workspace (`Buyer Herd`, `Buyers Doe`, `BUY-001`): opens `/herd/` and shows a
    green banner `Scanned animal profile was not found in local records on this device (it may
    have been deleted or live on another device).` for 5 s, then Herd of their own 1 rabbit;
  - same buyer offline after app cache: loads Herd with `Offline Workspace Mode — all records saved
    locally on device.` and the same not-found banner;
  - fresh phone offline (dead link): Chrome error page, title `127.0.0.1`, `ERR_INTERNET_DISCONNECTED`;
  - seller's own seeded phone: opens `/herd/` directly to Deep Root 8G's profile — works only
    where the same record id exists locally.
- **Where it stops:** the QR does not change or stop with generation count; it is still printed at
  8 Gen, despite `PEDIGREE_QR_GENERATIONS = 3` not being applied to the card. It stops for a buyer
  at every depth, already at 3, because the URL has only the seller's local `animalId` and no
  pedigree.
- **Keeper default:** with no override the keeper build has no `Share Card` button, no
  `Shareable Card (.HTML)` toggle and no `Shareable Pedigree Card` hub card (`pedigree-cards` is
  hidden). The cards were made on `npm run build:audit` with the browser-local override
  `{"pedigree-cards":"active"}`. The keeper bundle still contains the builder through the shared
  exporter registry, so the same override exposes it there too.
- **Open with Kim — no decision needed today:** the QR module is not in the V3 tag. Three scope
  questions wait for Kim when the QR module is next worked on: (a) whether a share card should
  print a QR that opens nothing on a buyer's phone; (b) whether to enforce
  `PEDIGREE_QR_GENERATIONS = 3` on this QR or retire the rule; (c) whether a pedigree QR should
  be reachable in the keeper build. Buyer-facing card wording is fixed (`7c470ae21`): the card
  now says the QR is a link into the app on the device that made the card, not a copy of the
  pedigree, and that the `.HTML` file carries the pedigree.

### Files changed

- Added `docs/app/admin/QR_HANDOFF_2026-12-16.md`.
- Added this state page and 20 fresh image files under
  `docs/agent/state/job-13-qr-handoff-2026-12-16/`. The screenshot cleanup (`cba13e83d`) later
  deleted the 7 unreferenced seller 1280 screenshots; 13 image files remain (3 QR PNGs, 3 buyer
  card screenshots, 5 buyer screenshots, 2 keeper screenshots).
- Added two rows to `docs/README.md` (findings page and this state page).
- Appended one wire entry signed `bo` with `npm run wire:append -- --author bo ...` and ran
  `npm run wire:index`.
- Scratch scripts (`.scratch/`) are not committed.
- No file under `src/`, no gate, ceiling, count, budget, deploy file, keep-off list or keeper-facing
  word changed. `prompts/master_system_prompt.md`, the scorecard, deploy files, budgets and
  AskKim/Pedigree were not touched.

## PART 2 — FOR AI / DEVELOPERS

- **Build walked:** `npm run build:audit` entry `assets/index-dZwnn2-c.js`, `builtAt`
  2026-12-16T09:24:00.952Z, `commit: 11d57db2`, `dev: false`; keeper check `npm run build` entry
  `assets/index-Dad_vGRN.js`, `builtAt` 2026-12-16T09:34:03.430Z.
- **Server/browser:** `vite preview` port 3013 on 127.0.0.1; Playwright 1.65.2 / Chromium
  159.0.8154.6 at 1280 × 900 and 390 × 844 (mobile emulation for buyer tests).
- **Evidence JSON:** `.scratch/out/decode.json`, `qr-extract.json`, `seller-results.json`,
  `buyer-results.json`, `recheck-results.json` (not committed; values copied into the findings
  page). Probe: `decode_qr.py` uses `zxingcpp.read_barcodes(Image.open(png))`; prints text, bytes,
  EC level, contentType, symbologyIdentifier and corner positions. Each of the three PNGs returned
  `count: 1`, `format: "QR Code"`, `ecLevel: "M"`, `symbologyIdentifier: "]Q1"`.
- **Cards:** downloaded via the modal's `Save Web Page` button as
  `pedigree-card-d8t-256.html` at each depth. Saved temporarily under `.scratch/out/card-{3,5,8}gen.html`;
  not committed. QR extracted from `<div class="qr-wrap" data-qr-url="...">…<svg class="qr-svg">`
  and rendered at 512 × 512 with Playwright element screenshot. Card file offline runs used
  `file://` navigation with `context.setOffline(true)` at 390 × 844; zero http(s) requests after
  load.
- **Counts from card HTML:** depth 3: 14 node cards, 0 deep items; depth 5: 14 node cards,
  headings `Generation 4 (16 recorded)` and `Generation 5 (8 recorded)`, 24 `<li>`; depth 8: 14
  node cards, headings Gen 4 (16), Gen 5 (8), Gen 6 (4), Gen 7 (2), Gen 8 (1), 31 `<li>`.
- **On-screen counts:** 5 Gen initial `(15/63 cards rendered)`, 8 Gen initial `(15/511 cards
  rendered)`, after `Expand All Gen 4+` `(511/511 cards rendered)` with 46 recorded ancestor/subject
  card buttons and the rest empty slots. 3 Gen draws the 15 recorded cards without a lazy count.
- **Scanner note:** real phone-camera scanning and a published HTTPS origin were not tested; the
  dead-link screenshot used the full Chrome binary because Playwright's headless shell paints
  Chrome error pages blank. The decoded URL is loopback (`127.0.0.1:3013`) from this local build.
- **Checks on branch tip:** `npm run audit:docs -- --check` PASS (0 findings); `npm run
  verify:gates` PASS (static gates green; coverage CI-owned). No source change, so no committed
  build change exists. `origin/main` green at `11d57db23`: 12/12 check runs `success`, including
  `Test, Typecheck & Build` (run 49762182324, job 153299567739).
- **Commits:** `66ab73187` (findings, state, 20 images, README rows), `245402c17` (wire entry
  `bo` + rebuilt `INDEX.md`), `9fe75f210` (base/direction wording in the wire entry), `0f128a76f`
  (merge fresh green `origin/main` `17cf3c13d`, both README rows and bo wire entries kept),
  `ef33a2db6` (merge-base and landing notes), `a3d66decd` (merge `origin/main` `d4e760e19`
  keeping both sides and rebuilding the index after quarantine), `37cf9cfa3` (hold record),
  `bcc6b3f6f` (merge fresh `origin/main` after the red tip cleared), and `5083bc545` (Merge
  Train landing on `main`).
- **Landing:** **landed on `main` as merge commit `5083bc545`** (2026-12-16 11:10 UTC), merging
  `queue-1797419364357-bcc6b3f` at branch tip `bcc6b3f6f`. The first queue
  `queue-1797415219629-ef33a2d` (at `ef33a2d`) was pushed after a fresh fetch on green
  `origin/main` `17cf3c13d` (12/12 checks `success`) and was quarantined by the Merge Train for
  conflicts in `docs/README.md`, `docs/agent/team/wire/bo.md` and `docs/agent/team/wire/INDEX.md`
  as main advanced to `d4e760e19` (`failed-1797415219629-ef33a2d` preserved). Kept both sides,
  rebuilt the index, merged `d4e760e19` (`a3d66decd`), then took a fresh fetch and checked
  `origin/main`: `d4e760e19` was red (12 checks: 8 `success`, `build` failure in Deploy to GitHub
  Pages run 49770540479 step 5 `Run domain unit tests` with 5 failing test files, and
  `Test, Typecheck & Build` failure; deploy skipped). Per the landing rule (train only on green
  main) the second queue was NOT made then; after main went green the branch merged `origin/main`
  again (`bcc6b3f6f`) and the queue landed as `5083bc545`.
