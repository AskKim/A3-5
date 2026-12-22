SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Idle work job 13 — the QR handoff: what a buyer receives and what the importing phone shows, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

### OPEN — no decision needed today

The QR module (`qr-codes`) is not in the V3 tag, so nothing here blocks the tag or needs a decision
today. The share card prints a QR that decodes to a local address and carries no pedigree data, so
it opens nothing on a buyer’s phone: onboarding, a five-second not-found banner, or a browser error.
The card words now say this honestly (landed `7c470ae21`). Three open scope questions for Kim, to
settle when the QR module is next worked on:

- (a) should the share card print a QR at all;
- (b) should `PEDIGREE_QR_GENERATIONS = 3` apply to the share card or be retired;
- (c) should the pedigree QR be reachable in the keeper build.

Idle job 13 of `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): "The QR handoff: what a buyer receives and what the
importing phone shows. Done when the file says what arrives, what is missing, and at what
generation count it stops."

**What was walked.** A seeded Rabbit workspace named `Job 13 QR Herd` (938 animals: the tracked
memory-map herd plus the 8-generation tree), subject **Deep Root 8G** (`D8T-256`, Buck, Active,
8 generations recorded). On the Pedigree screen I chose **3 Gen**, **5 Gen** and **8 Gen** (the
deepest the app offers), opened **Share Card**, downloaded the `.HTML` card each time, and decoded
the QR from the card's own PNG image with a real decoder (**zxing-cpp 3.2.2** with Pillow 13.0.0 in
Python 3.12). I then opened the decoded URL the way a buyer's phone would: a fresh browser profile
with no workspace, a buyer profile with its own workspace, the seller's own seeded profile, and a
fresh profile with the network cut.

### The answer in one paragraph

**The QR does not carry a pedigree. It carries one URL to the animal's profile in the app:**
`http://127.0.0.1:3013/pedigree/?route=herd&species=Rabbit&animalId=univ-rabbit-ixyniv`. That URL
is **identical at 3, 5 and 8 generations** — same text, same 6,222-byte SVG, same 3,941-byte PNG.
The shareable card file (`.HTML`) does carry the pedigree drawing for the chosen depth, and it
opens from disk with no network. But **the QR printed on it only opens the profile page**, and on
a buyer's phone that page has no record with the seller's `animalId`. **It stops working for a
buyer at every depth, already at 3.** No generation count stops the QR: the rule
`PEDIGREE_QR_GENERATIONS = 3` is not applied to this card, and the QR still prints at 8.

### What the QR decoder read

| Depth | Decoded text (all three identical) | QR SVG | QR PNG | Form |
| --- | --- | --- | --- | --- |
| 3 Gen | `http://127.0.0.1:3013/pedigree/?route=herd&species=Rabbit&animalId=univ-rabbit-ixyniv` | 6,222 B | 3,941 B | QR Code, version 6 (45×45 including 2-module quiet zone), EC level M, symbology `]Q1` |
| 5 Gen | same | 6,222 B | 3,941 B | same |
| 8 Gen | same | 6,222 B | 3,941 B | same |

Decoder: `zxingcpp.read_barcodes()` from **zxing-cpp 3.2.2** over the PNG rendered from each card's
own `<svg class="qr-svg">` at 512 × 512. Each image returned **exactly one** QR code. Files:
[`qr-3gen.webp`](../../agent/state/job-13-qr-handoff-2026-12-16/qr-3gen.webp),
[`qr-5gen.webp`](../../agent/state/job-13-qr-handoff-2026-12-16/qr-5gen.webp),
[`qr-8gen.webp`](../../agent/state/job-13-qr-handoff-2026-12-16/qr-8gen.webp).

### Per depth: what arrives, and what is missing

| Depth | What a buyer receives | What is in the card compared with the screen | What is missing compared with the pedigree on screen |
| --- | --- | --- | --- |
| **3 Gen** | Card file `pedigree-card-d8t-256.html` (14,994 B) + QR that opens the profile URL. Card sentence: `This document holds 3 generations. Drawing stopped at generation 3: you chose 3 generations for this document.` | Fixed Gen 1–3 grid, 14 ancestors (Gen 1–2 show weight and `Reg`, Gen 3 shows name and tattoo only). No Gen 4+ box. | The **QR carries nothing** of the pedigree. The card omits the on-screen ARBA readiness card, `Known 3-Gen: 14/14 (100%)`, the Show Honors line, and the on-screen tree controls/legend/unknown slots. |
| **5 Gen** | Same card filename with 17,361 B + the **same QR**. Card sentence: `This document holds 5 generations.` | Gen 1–3 grid (14 ancestors) + collapsed `Extended Ancestry (Gen 4–5: 24 recorded ancestors)` = 16 Gen 4 + 8 Gen 5. | Same QR gap (no pedigree data). The Gen 4–5 ancestors are only a collapsed list of name, tattoo and variety — no weight, registration, honors or sex; the on-screen 5-Gen tree shows `(15/63 cards rendered)` with expand buttons and full cards. |
| **8 Gen** (deepest) | Same card filename with 18,204 B + the **same QR**. Card sentence: `This document holds 8 generations.` | Gen 1–3 grid + collapsed `Extended Ancestry (Gen 4–8: 31 recorded ancestors)` = 16 Gen 4 + 8 Gen 5 + 4 Gen 6 + 2 Gen 7 + 1 Gen 8 (all 45 recorded ancestors of the subject). | Same QR gap. The on-screen 8-Gen tree expands to `(511/511 cards rendered)` — 46 recorded cards + 465 `Unknown` slots — while the card shows only the 45 recorded ancestors, in a collapsed text list, and shows none of the 465 empty slots; no ARBA readiness card, COI completeness caveat or tree legend. |

The card always calls the fixed grid `3-Generation Lineage Summary`; at 5 and 8 the deeper
generations are in a closed `<details>` block that a buyer may never open. The card file itself
has **zero network dependencies** (opened from `file://` at 390 × 844 with the network off: no
http(s) requests, card and QR render). Screenshots:
[3 Gen card](../../agent/state/job-13-qr-handoff-2026-12-16/buyer-card-3gen-offline-390.webp),
[5 Gen card](../../agent/state/job-13-qr-handoff-2026-12-16/buyer-card-5gen-offline-390.webp),
[8 Gen card](../../agent/state/job-13-qr-handoff-2026-12-16/buyer-card-8gen-offline-390.webp).

### Where it stops working as the depth grows

**It does not stop at a generation count.** The QR payload, SVG bytes and PNG bytes are identical
at 3, 5 and 8 generations, and the QR is still printed on the 8-generation card. The named rule
"a QR code stops at three" (`PEDIGREE_QR_GENERATIONS = 3` in `src/domain/pedigreeDepthRules.ts`)
is only declared and tested; the shareable card never reads it. For a buyer it is already broken
at **3 Gen**, because the URL carries no pedigree and no buyer device holds that `animalId`.

### Opening the URL the way a buyer's phone would

The decoded URL is a profile deep link (`route=herd`, `species=Rabbit`, `animalId=univ-rabbit-ixyniv`).
I opened the exact decoded URL in four states at 390 × 844:

| Phone state | What the buyer sees | What arrives of the pedigree |
| --- | --- | --- |
| **Fresh phone, online, no workspace** | `GETTING STARTED · STEP 1 OF 3` / `Welcome to The Free Pedigree Project` (`Everything stays on this device. Nothing is uploaded, and no account is needed.`). The address becomes `http://127.0.0.1:3013/`. **No mention of the scan or the animal** at 1 s, 2 s, 3.5 s, 5 s or 8 s. | Nothing. The deep-link notice never appears while first-run onboarding holds the screen. |
| **Buyer with their own workspace, online** | Herd screen `/herd/` with the buyer's own 1 rabbit (`Buyers Doe`, `BUY-001`). A green status banner says `Scanned animal profile was not found in local records on this device (it may have been deleted or live on another device).` with `Dismiss`; it auto-clears after 5 s (visible at 0.5–3 s, gone at 6 s). | Nothing. No Deep Root 8G record is added or shown. |
| **Same buyer, offline after the app is cached** | Herd screen still loads from the app cache with `Offline Workspace Mode — all records saved locally on device.` and the same `Scanned animal profile was not found…` banner. | Nothing. Still no animal record. |
| **Fresh phone, no network (dead link)** | Chrome error page: `Try: Checking the network cables, modem, and router` / `Reconnecting to Wi-Fi` / `ERR_INTERNET_DISCONNECTED`, page title `127.0.0.1`. No app UI. | Nothing. The link cannot even load the app on a fresh phone. |
| **Seller's own seeded phone (contrast)** | `/herd/` opens directly to the **Deep Root 8G** animal profile: `D8T-256 · Rabbit · Active`, `Buck · New Zealand Red · DOB May 14, 2016`, `8 lb 8 oz`, `COI 0.00% (Outcross) 14/14 3-gen (100%)`, `ARBA-D8-0256`, `1 Leg`. | The local record already on that device. This proves the URL works only where the same workspace and `animalId` already exist. |

Screenshots:
[fresh phone online](../../agent/state/job-13-qr-handoff-2026-12-16/buyer-fresh-online-390.webp),
[buyer workspace online](../../agent/state/job-13-qr-handoff-2026-12-16/buyer-own-workspace-online-390.webp),
[buyer workspace offline](../../agent/state/job-13-qr-handoff-2026-12-16/buyer-own-workspace-offline-390.webp),
[dead link on a fresh phone](../../agent/state/job-13-qr-handoff-2026-12-16/buyer-dead-link-offline-390.webp),
[seller's own phone](../../agent/state/job-13-qr-handoff-2026-12-16/buyer-seller-device-390.webp).

**Does the URL work with no account and no network?** There is no account in this app; records
stay on the device. A phone that has already loaded the app can open the URL with no network and
is told the animal profile was not found. A fresh phone with no network cannot load the URL at
all (Chrome's offline error page). A phone with network loads the app but still has no seller
record, so the handoff delivers no pedigree in every case. The card `.HTML` file itself works
offline as a file; only the QR inside it needs the app and the missing record.

**One more caveat about this run's URL.** The build was served locally at `127.0.0.1:3013`, and the
card builds its base URL from `window.location.origin + window.location.pathname`; so the decoded
URL is a loopback address that on another phone points at the buyer's own phone, not the seller's
computer. On a published build the same code puts the public site origin in the URL; the page
would then load for a buyer, and the same "not found in local records" behavior would follow.
This run proves the payload and the not-found behavior, not a public-HTTPS-origin load.

### Where the card came from, and who can reach it

The shipped keeper build hides the `pedigree-cards` module: with no override, the Pedigree screen
has no `Share Card` button (`3 Gen` … `8 Gen`, `Export .HTM / Print PDF`, `Blank Template` only),
the print preview has no `Shareable Card (.HTML)` toggle, and the Import / Export Hub lists
`Export Formal Pedigree (.HTM)` but no `Shareable Pedigree Card`. I made the cards on the audit
build (`npm run build:audit`) with the browser-local module override `{"pedigree-cards":"active"}`.
The shareable card builder is still in the keeper bundle through the shared exporter registry, so
the same browser-local override also exposes it on the keeper build; that is an internal switch,
not a keeper-facing door. Screenshots of the default keeper:
[pedigree without Share Card](../../agent/state/job-13-qr-handoff-2026-12-16/keeper-default-pedigree-390.webp),
[hub without Shareable Pedigree Card](../../agent/state/job-13-qr-handoff-2026-12-16/keeper-default-hub-390.webp).

### Open points for Bo or Kim

1. **The QR is a profile-link badge, not a pedigree payload.** The spec and README describe a
   phone-to-phone pedigree QR for a later release; this card's QR carries only the seller's local
   `animalId` and opens nothing on a buyer's phone. Decide whether the share card should print
   the QR at all, or carry a viewable payload, or say on the card that the QR opens the seller's
   own copy.
2. **`PEDIGREE_QR_GENERATIONS = 3` is not enforced on this QR.** The decision says a QR code stops
   at three, yet the QR is identical at 5 and 8 and is printed on the 8-generation card. Decide
   whether to hide the QR past three or retire/change that rule.
3. **The keeper build cannot make this QR without a local override** (`pedigree-cards` is hidden).
   Decide whether a reachable pedigree QR belongs in the keeper build (for example on the formal
   certificate, which stays active) or stays off with `pedigree-cards`.
4. **Buyer wording.** On a fresh phone the scan notice never shows (onboarding holds Home); on a
   phone with a workspace it shows for 5 seconds and says the profile "may have been deleted or
   live on another device." Decide if the copy should say a scanned QR is only a link and carries
   no pedigree data.

**Next job this revealed:** the cage-card and 8-up QR path uses the same
`buildAnimalProfileDeepLink` builder (`thermalCageCard.ts`, `batchPrint.ts`); walk that handoff
the same way when `qr-codes` is turned on.

## PART 2 — FOR AI / DEVELOPERS

**Build and method.**

- Base: fresh `origin/main` at `11d57db238726788d189c5d000b06bce0378dc2c` (`11d57db23`), fetched
  2026-12-16. Remote `origin` = `https://github.com/AskKim/A3-5.git`.
- Builds: `npm run build:audit` (`PEDIGREE_HIDDEN_AUDIT=1 vite build`, exit 0) produced
  `dist/build.json` `entry: assets/index-dZwnn2-c.js`, `builtAt: 2026-12-16T09:24:00.952Z`,
  `commit: 11d57db2`, `dev: false`; `npm run build` (keeper, exit 0) produced
  `assets/index-Dad_vGRN.js`, same commit, `builtAt: 2026-12-16T09:34:03.430Z`.
- Server: `npx vite preview --port 3013 --strictPort --host 127.0.0.1` serving `dist/`.
- Browser: Playwright 1.65.2, headless Chromium 159.0.8154.6 (full Chrome binary used for the
  offline error-page screenshot; headless shell paints Chrome error pages blank), roothless libs
  under `~/.local/pw-libs`, viewports 1280 × 900 for the pedigree walk and 390 × 844
  (`isMobile`, `hasTouch`, Android user agent) for buyer screens.
- Seed: `.scratch/build-seed-qr.ts` imported `docs/agent/memory-map/herd-large-427.csv` and
  `docs/agent/memory-map/herd-deep8-511.csv` through `UniversalPedigreeImporter.parse` (with
  `csvColumnMapping` for `Ear ID / Tattoo / Tag`, `Birth Date (DOB)`, `Cage / Pen Location`) on an
  empty snapshot, set `workspaceName: 'Job 13 QR Herd'`, `workspaceNameOnboarded: true`,
  `defaultSpecies: 'Rabbit'`, filtered species to Rabbit, and wrote `exportWorkspaceBackupJson`
  into `pedigree_local_db → sqlite_files → pedigree_fallback_json` with scripts blocked, as
  `docs/agent/memory-map/seed.mjs` does. Result: 938 animals (556 Active), subject `Deep Root 8G`,
  id `univ-rabbit-ixyniv`, tattoo `D8T-256`.
- Buyer profile: `.scratch/build-buyer-seed.ts` built a 1-animal Rabbit workspace `Buyer Herd`
  (`Buyers Doe`, `BUY-001`, id `univ-rabbit-ve771l`) by the same importer/backup write, no module
  override.
- Module reach: seller profile used `localStorage['pedigree.dev.moduleStatusOverrides.v1'] =
  {"pedigree-cards":"active"}` on the audit build. Default keeper check used a seeded profile with
  no override on the keeper build (`build.json` entry `assets/index-Dad_vGRN.js`): `/pedigree/`
  had no `Share Card` button and `/import-export/` had `Export Formal Pedigree (.HTM)` but no
  `Shareable Pedigree Card`. A second keeper check with the same override showed the Share Card
  and hub card because the exporter registry imports the shareable-card builder inline.
- Driver scripts (`.scratch/`, not committed): `run-qr-walk.mjs` (depths 3/5/8, download cards),
  `extract_qr.mjs` (pull `.qr-wrap`/`.qr-svg`, render 512 px PNG), `decode_qr.py`
  (`zxingcpp.read_barcodes`), `run-buyer-tests.mjs`, `run-rechecks.mjs`,
  `recheck-deadlink.mjs`, `check-keeper.mjs`, `check-keeper-default.mjs`.

**Source anchors.**

- QR payload: `src/domain/shareablePedigreeCard.ts:122-131` calls `buildAnimalProfileDeepLink`
  (`src/domain/qrCode.ts:55-64`) and `renderQrSvg` with 64 px, quiet zone 2, aria-label
  `QR code to open <name> profile`; the wrapper carries `data-qr-url`. The URL is
  `base?route=herd&species=Rabbit&animalId=<id>`.
- Deep link handling: `src/domain/qrCode.ts` `parseAppDeepLinkParams`;
  `src/hooks/workspaceStore/useStartupHydration.ts` `resolveRequestedLanding` finds the animal in
  the local snapshot, else sets `Scanned animal profile was not found in local records on this
  device (it may have been deleted or live on another device).`; `resolveStartupLanding` wraps
  the route with `firstRunLandingRoute` so onboarding holds Home on a fresh install.
- Status banner auto-clear: `src/hooks/workspaceStore/useWorkspaceShellEffects.ts:177-181`
  `setTimeout(() => setStatusMessage(null), 5000)`.
- Depth rules: `src/domain/pedigreeDepthRules.ts:38` `PEDIGREE_QR_GENERATIONS = 3`; referenced
  only by `src/domain/__tests__/pedigreeDepthRules.test.ts` and docs, not by
  `shareablePedigreeCard.ts`. `generateShareablePedigreeCardHtml` calls
  `resolveDocumentPedigreeDepth(generations)` at `src/domain/shareablePedigreeCard.ts:86-87` with
  default ceiling 8, so 3, 5 and 8 all draw.
- Module gates: `src/app/moduleHiderIds.ts` `pedigree-cards: 'hidden'`;
  `src/components/pedigree/PedigreeControlsPanel.tsx` gates `Share Card` with
  `isAppRouteEnabled('pedigree-cards')`; `src/components/print-preview/PedigreeStylePanel.tsx:81`
  gates the format toggle; `src/components/ImportExportHubScreen.tsx:97,575` filters
  `shareable-pedigree-card` through `EXPORTER_MODULE_IDS`.
- `PEDIGREE_QR_GENERATIONS` title/comment says "A drawing carried inside a QR code stops here; the
  full import file follows later." No drawing is carried in this QR.

**Checks on the branch.**

- This is a docs-and-images-only change. No file under `src/`, `scripts/`, `public/`, `package*`,
  `vite.config.ts` or `tsconfig*` changed; no gate, ceiling, count, budget, keep-off list, prompt,
  scorecard, deploy file or AskKim/Pedigree touched.
- `npm run audit:docs -- --check` and `npm run verify:gates` are run on the branch tip; see the
  state page for results.
- Landing: `origin/main` at `11d57db23` had 12/12 GitHub checks `success` (including
  `Test, Typecheck & Build`, run 49762182324 / job 153299567739) when checked on 2026-12-16
  03:37 CST. The walk base moved to `17cf3c13d` when fresh `origin/main` was merged before
  queueing; it was green 12/12 at that fetch too. See the state page for the merge-train record.
