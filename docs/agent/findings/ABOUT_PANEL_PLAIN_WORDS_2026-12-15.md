SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# About panel in plain words, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Kim opened the About panel on her phone and said it was written for developers, not for a keeper.
This page records the rewrite. The panel keeps its shape: the title and version line, three cards,
one explanation block, the quick links and the footer. Only the words changed.

The code commit is **`1cd90fcc5`**. The screenshots are in
[`docs/agent/state/about-plain-2026-12-15/`](../state/about-plain-2026-12-15/).

### What the panel says now, line by line

| Place | Before | After |
| --- | --- | --- |
| Header subtitle | `The offline-first, multi-species livestock pedigree & farm records engine.` | `A free, open-source app for keeping animal records, family trees and farm notes on your own device.` |
| First card heading | `100% On-Device` | `Your records stay on this device` |
| First card body | `Your animals, genetics, logs, and photos stay entirely on your device in this browser.` | `Your animals, family trees, care notes and photos are saved in this browser on this device. They do not go to a company.` |
| Second card heading | `Zero Telemetry` | `No account or tracking` |
| Second card body | `Zero mandatory cloud accounts, zero tracking pixels, and zero remote database dependencies.` | `There is no sign-in and no account. The app does not track your activity or send usage reports.` |
| Third card heading | `Open & Portable` | `Backups you can keep` |
| Third card body | `Export standard JSON, SQLite binary, or ZIP photo archives anytime with zero lock-in.` | `A backup file is a full copy of your records and photos. Open Import & Export Hub to save one to your phone or computer, then keep it somewhere safe outside this browser.` |
| Explanation heading | `Architecture & Platform Invariants` | `How this app works` |
| Explanation paragraph 1 | `Stack: Unified React + Vite + strict TypeScript PWA transpiled to ES2018 for robust compatibility across iOS, Android, and Desktop environments.` | `The app: The Free Pedigree Project keeps animal records, family trees, care notes and photos in one place. You open it in a web browser on a phone, tablet or computer.` |
| Explanation paragraph 2 | `Storage Subsystem: In-browser SQLite WASM with local snapshot backups, backed by short transactional IndexedDB fallback and memory-safe chunked streaming.` | `Your records and backups: Your records live in this browser on this device and do not go to a company. This browser can clear its storage, so keep a backup file somewhere safe outside it. Open Import & Export Hub and choose Complete Archive (.ZIP) or Timestamped Full Backup (.JSON). The file goes to your browser's Downloads folder; on a phone, open Files → Downloads.` |
| Explanation paragraph 3 | `License: Free and Open Source under the GNU Affero General Public License v3.0 (AGPL-3.0-or-later). You have the right to inspect, modify, run, and host the software independently.` | Unchanged. |
| Quick links heading | `Direct System Pages & Tooling` | `Help, tools and backups` |
| Documentation subtitle | `Husbandry schedules & core features` | `How to use the app and care for your animals` |
| Development subtitle | `Developer console & diagnostics` | `Error logs and repair tools for a helper` |
| Import & Export Hub subtitle | `Backups, restores & CSV mappers` | `Back up, restore and import records` |
| Releases link label | `GitHub Releases & APK Changelogs` | `Project releases and app updates`; the same releases URL and bridge/browser fallback stay. |
| Settings About trigger tooltip | `About The Free Pedigree Project (Version, License & Architecture)` | `About The Free Pedigree Project (version, licence and where your records stay)` |

The version line (`v{CURRENT_APP_VERSION}`), the AGPL licence sentence, the close button, the quick
links and the Done button are unchanged. The panel has the same three-card grid, explanation block,
quick-link grid and footer.

### What was removed, and why

- `PWA`, `WASM`, `ES2018`, `React`, `Vite`, `TypeScript`, `SQLite`, `telemetry` and `lock-in` are
  gone. They name how the app is built, not what a keeper can do.
- `Architecture & Platform Invariants`, `Stack:` and `Storage Subsystem:` are gone. The replacement
  heading is `How this app works`, and the two paragraphs say what the app is and where the records
  and backups live.
- `Zero mandatory cloud accounts`, `tracking pixels` and `remote database dependencies` became
  `no sign-in and no account`, `does not track your activity` and `does not send usage reports`.
- `Export standard JSON, SQLite binary, or ZIP photo archives anytime with zero lock-in` became a
  backup sentence that says what a backup is, where to make it and where the file goes. The panel
  does not claim the app cannot back up; it names the two backup buttons and the Downloads folder.
- `Direct System Pages & Tooling`, `Husbandry schedules & core features`, `Developer console &
  diagnostics`, `Backups, restores & CSV mappers` and `APK Changelogs` became keeper words.
- The releases link itself is kept, including its URL and the bridge/browser fallback.

### Screenshots and what was seen

- [`about-390-top.png`](../state/about-plain-2026-12-15/about-390-top.png) and
  [`about-390-bottom.png`](../state/about-plain-2026-12-15/about-390-bottom.png): the panel at
  390 × 844. The panel is 374 px wide inside the 390 px viewport, so there is no sideways cut-off.
  The panel scrolls inside its own sheet (1183 px of content in a 758 px window); the bottom shot
  shows the end of the explanation, both quick links, the releases link and Done.
- [`about-1280-top.png`](../state/about-plain-2026-12-15/about-1280-top.png) and
  [`about-1280-bottom.png`](../state/about-plain-2026-12-15/about-1280-bottom.png): the whole panel
  fits at 1280 × 900 (748 px of content in a 748 px window), so the top and bottom shots are the
  same full panel.
- The screenshots were viewed after capture. No text is clipped at either width, and the browser
  console reported no app errors.

### Checks

- Red first: `npx vitest run src/components/__tests__/aboutModal.render.test.tsx` — **4 failed,
  7 passed** on the old words.
- Green: the same suite — **11 tests passed**; `coldStoreKeeperWords.test.ts` — **1 test passed**;
  `npx tsc --noEmit` — exit 0.
- `npm run build` — exit 0.
- `npm run verify:bundle-budget` — PASS in both directions after merging `origin/main`
  `c133ae9aa`. Keeper entry `assets/index-DPFHjHyD.js` is **379,233 B** against the unchanged
  **380,928 B** ceiling: **1,695 B room**. No ceiling or budget was raised.
- `npm run verify:gates` — PASS on the tree after this page was added.
- `npm run audit:docs -- --check` — 0 findings.

The Pages deploy is red on unrelated screen tests owned by another chat, so the public preview will
not show this panel until that deploy is green.

## PART 2 — FOR AI / DEVELOPERS

- **Source:** `src/components/AboutModal.tsx` (visible copy), and
  `src/components/settings-sync/SettingsOverviewPanel.tsx` (the About trigger tooltip). The version
  line still reads `v{CURRENT_APP_VERSION}`; the releases URL is still
  `https://github.com/AskKim/Pedigree/releases`; the licence sentence is byte-for-byte unchanged.
- **Tests:** `src/components/__tests__/aboutModal.render.test.tsx` gained two red-first tests:
  `uses keeper words and never names developer tools` (banned words and old headings absent) and
  `explains where records stay and how a backup leaves the browser` (browser/device, no company,
  backup copy, Import & Export Hub, both backup buttons, Downloads folder, free/open-source). The
  existing heading/pillar/licence test was updated in place, and the releases test now finds
  `Project releases and app updates` while still asserting the same URL and bridge fallback.
  `coldStoreKeeperWords.test.ts` already scans `AboutModal.tsx`; it stays green.
- **Screenshot method:** production keeper build (`npm run build`, base `/`) served on a loopback
  port with `scripts/browser-harness.ts`; Playwright Chromium at 390 × 844 (`hasTouch`, `isMobile`,
  Android Cricket Icon 5 UA) and 1280 × 900; fresh empty workspace through
  `finishGettingStarted`, then Settings → About. The dialog's own scroll container was set to top
  and bottom; the measured scroll height, client height, panel width and last-button visibility are
  in the run output.
- **Commit:** code, tests, generated `KNOWLEDGE_BASE.md` and the four screenshots are in
  `1cd90fcc5`. This page is in the docs commit that follows.
- **Not changed:** no deploy file, no wire entry, no ask folder, no ceiling, no budget, no version
  number and no licence text.
