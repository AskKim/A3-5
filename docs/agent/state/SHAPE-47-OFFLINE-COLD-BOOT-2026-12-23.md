SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Offline cold boot walk — Animal, Backup Copy, print (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23

**Job:** look job, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` shape 47: "Offline cold boot: one online load, airplane mode, force-close, reopen. Done when the app opens fully and a keeper can add a record and print." No work order opened; no plan claimed. Docs only: no app code, copy, test, gate, ceiling, prompt, `AGENTS.md` or `AskKim/Pedigree` change.

**Base:** `AskKim/A3-5` `37002ba8f`, keeper build `npm run build` on that tree, base `/`. `dist/build.json`: entry `assets/index-CwuSpRJ_.js`, 378,770 B = 369.89 KiB; `appVersion 0.1.0-alpha.4`, `builtAt 2026-12-23T11:05:55.412Z`, `commit 37002ba8`, `dev false`; PWA precache 126 entries / 4,653.38 KiB.

**Merge timing:** the walk ran before the landing merge. `origin/main` was already an ancestor of `37002ba8f` (`git merge origin/main` answered `Already up to date.`), so the walk ran on the merged tree before this docs page landed.

**Browser and server:** the chat's cloud preview browser (Chromium, Chrome 158 user agent), viewport 1024 × 693, fresh empty workspace `Offline Cold Boot Farm`, Rabbit. `python3 -m http.server 3001 --bind 0.0.0.0 --directory /tmp/serve` served the built `dist/` through the chat preview host. Not a phone, installed PWA, Firefox, Safari or Android WebView.

## PART 1 — FOR HUMANS

**Short answer: the app opened fully offline after a single online load, and a keeper could add an Animal, save a Backup Copy, and open and print the Birth Certificate and the formal pedigree — all while offline. No screen showed an error, a blank page or a spinner that never ended. Defects: none.**

### What was walked

| Step | Exact words seen on screen | Screen | Worked? |
| --- | --- | --- | --- |
| One online load, first run | `Welcome to The Free Pedigree Project` → `Offline Cold Boot Farm` → `Finish setup` | Getting Started | Yes |
| Online load finished | `Offline Cold Boot Farm — All Species`; service worker active (1 worker), precache cache present; entry `assets/index-CwuSpRJ_.js` | All Species Home | Yes |
| Airplane mode off, tab closed, tab reopened (cold boot) | `Offline Cold Boot Farm — All Species`; badge `No Internet`; workspace intact | All Species Home | Yes |
| Screens opened after cold boot | `All Species — The Free Pedigree Project` (`/`), `Species Hub` (`/dashboard/`), `Herd` (`/herd/`), `Breeding Record` (`/breeding/`), `Pedigree` (`/pedigree/`), `Bench Mode` (`/bench/`), `Tasks` (`/tasks/`), `Memo Pad` (`/memo/`), `Import/Export` (`/import-export/`), `Settings` (`/settings/`) — all headings and content present, no error, blank page or endless spinner | each screen | Yes |
| **Animal** (`Add Rabbit` → `Save Rabbit`) | `Offline Doe (OFF-1) saved on this device only. Not sent.`; Herd `Active (1)` and row `Offline Doe` / `OFF-1` / `Doe · New Zealand White · Active` | Herd | Yes |
| **Backup Copy** (`Save a backup` on Herd banner) | `Saved Backup Copy (1 animal, 0 photos · 2.0 KB).`; OPFS `/backups` gained `manual-vault-202612231108185-33e22b.vault.zip` (2,030 B); monthly `monthly-2026-12-202612231108043-81df55.vault.zip` (2,037 B) and `vault-index.json` (1,173 B) present | Herd | Yes |
| Print — **Birth Certificate** | `Pet Birth Certificate — Offline Doe` dialog; preview document `Certificate of Birth`, `This certifies the birth of Offline Doe, a New Zealand White (Doe), born on Unset.`; `Print` called the browser's `window.print()` (`beforeprint` fired once); no error message; `Save PDF` downloaded `birth-certificate-offline-doe.pdf` | Animal record → Birth Certificate | Yes |
| Print — **Print or save PDF** (formal pedigree) | `Formal Pedigree (.HTM / PDF) — Offline Doe` dialog; preview document `Official 5-Generation Rabbit Pedigree Certificate · This document holds 5 generations.`; `Print` called the browser's `window.print()` (`beforeprint` fired once); `Save PDF` downloaded `pedigree-OFF-1.pdf` | Animal record → Print or save PDF | Yes |

**How the cut was made:** the browser's offline switch was set with `context.setOffline(true)` after the one online load. The tab was closed and a new tab opened at the same origin while still offline, so the app reloaded cold from the service worker with no network. The offline switch stayed on for every step above.

### Defects

**None observed.** No screen opened after the offline cold boot showed an error, a blank page or a spinner that never ended. The Animal save, the Backup Copy save and both print paths all completed offline and showed matching success words or produced their files.

For reference, these are the exact words seen, the screen they sit on, and the file and line that produce them:

| Screen | Exact words seen | Produced at |
| --- | --- | --- |
| Header badge while offline | `No Internet` | `src/App.tsx:834` |
| Herd, status toast after `Save Rabbit` | `Offline Doe (OFF-1) saved on this device only. Not sent.` | `src/hooks/workspaceStore/useAnimalsCrud.ts:336-339` and `src/app/localSaveNotice.ts:31-34,39-42` |
| Herd, status toast after `Save a backup` | `Saved Backup Copy (1 animal, 0 photos · 2.0 KB).` | `src/hooks/workspaceStore/useOpfsVaultActions.ts:150` |
| Animal record → Birth Certificate dialog title | `Pet Birth Certificate — Offline Doe` | `src/components/HerdScreen.tsx:1289` |
| Animal record → Print or save PDF dialog title | `Formal Pedigree (.HTM / PDF) — Offline Doe` | `src/components/HerdScreen.tsx:1249` |
| Print preview toolbar | `Save PDF` | `src/components/print-preview/PreviewToolbar.tsx:213` |
| Animal record print buttons | `Birth Certificate`, `Print or save PDF` | `src/components/herd/AnimalProfileView.tsx:742,751` |

### Done-when verdict

**Shape 47: MET.** After one online load, the offline app opened fully on reopen; a keeper could add an **Animal** (`Offline Doe`, `OFF-1`), save a **Backup Copy**, and open and print the **Birth Certificate** and formal pedigree while still offline. No screen showed an error, a blank page or an endless spinner. Defects: none.

### Limits

- One desktop cloud browser (Chromium 158) at 1024 × 693; no phone width, installed PWA, Firefox, Safari or Android WebView.
- The network cut was the browser's offline switch, not a real phone's airplane mode or OS network kill; the force-close was closing the tab and opening a new tab at the same origin, not an OS app kill.
- The system print dialog is not visible in headless Chromium; the walk verified `window.print()` ran and `beforeprint` fired, and that `Save PDF` downloaded both documents offline. A physical printer was not used.
- The Cloudflare analytics beacon request failed offline on some screens; it is injected by the preview tunnel and is not part of the app, per the platform rules.
- `/development/` returned the app's `Page not found` screen because that path is not an app route in the keeper build; it is not an offline failure.
- No screenshots were taken for this walk.

## PART 2 — FOR AI / DEVELOPERS

- **Reset and seed:** fresh cloud preview profile; finished Getting Started with `Offline Cold Boot Farm`, Rabbit, `empty` mode (`Add your first animal`); one online load at `/` with service worker registered and precache cache present; verified the page entry was `assets/index-CwuSpRJ_.js` matching `scripts/check-bundle-hash.mjs` on `/tmp/serve`.
- **Offline cold boot:** `context.setOffline(true)`, closed the page, opened a new page at the same origin; the document loaded from the service worker, the workspace name and empty state persisted, and the header showed `No Internet`. Failed app requests: `/version.json` and `/status.json` only (expected connectivity probes); console showed `net::ERR_INTERNET_DISCONNECTED` for those two.
- **Offline walk:** opened `/`, `/dashboard/`, `/herd/`, `/breeding/`, `/pedigree/`, `/bench/`, `/tasks/`, `/memo/`, `/import-export/`, `/settings/` directly while offline; each gave its page title and app heading with no page error. Then `Register your first animal` → `Add Rabbit`: filled Animal Name `Offline Doe`, Ear Number `OFF-1`, selected Doe, Breed `New Zealand White`, pressed `Save Rabbit`; Herd showed `Active (1)` and the row. Then `Save a backup` on the Herd banner; OPFS `/backups` held `vault-index.json` 1,173 B, `monthly-2026-12-202612231108043-81df55.vault.zip` 2,037 B and `manual-vault-202612231108185-33e22b.vault.zip` 2,030 B.
- **Print checks:** opened the animal row (`button[aria-label="Open Offline Doe"]`), pressed `Birth Certificate`; dialog opened with the `about:srcdoc` preview carrying the certificate text. Pressed `Print`: native `window.print()` ran, a `beforeprint` listener fired once, no blocked-print message appeared, and the dialog stayed open. Pressed `Save PDF`: download `birth-certificate-offline-doe.pdf`. Closed the dialog, pressed `Print or save PDF`: dialog `Formal Pedigree (.HTM / PDF) — Offline Doe` opened with the 5-generation preview; `Print` fired `beforeprint` once; `Save PDF` downloaded `pedigree-OFF-1.pdf`.
- **Source anchors:** offline badge `src/App.tsx:834`; offline save notice transformation `src/app/localSaveNotice.ts:31-34,39-42`, animal save call `src/hooks/workspaceStore/useAnimalsCrud.ts:336-339`; Backup Copy success `src/hooks/workspaceStore/useOpfsVaultActions.ts:150`; certificate and pedigree dialog titles `src/components/HerdScreen.tsx:1289,1249`; print buttons `src/components/herd/AnimalProfileView.tsx:742,751`; `Save PDF` label `src/components/print-preview/PreviewToolbar.tsx:213`; print path `src/components/PrintPreviewModal.tsx:898-930`.
- **Docs only:** this page, its three docs index rows, and the chats wire entry. No `src/` or `scripts/` file changed by this walk.
