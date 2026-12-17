SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — backup banner direction, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

**Chat:** Freebuff, chat folder `76ea3e02d5a6ef96ebe83198`.
**Branch:** `fix/backup-banner-direction-2026-12-15`, cut from fresh `origin/main` `981c54ea1` (2026-12-15).
**Code commit:** `c64429509` (`fix(backup): stop sending the hub to the hub for the .ZIP button`).
**Fresh main merged:** `19fa886ad` at merge `9116a7ce5`, then `15ddf3ece` at merge `e1c85de5f`; follow-up fixture commit `a9ab1db8c`; KB rebuild `0e94b33e4`.
**Audit row:** C13 in `AskKim/buffy` `audits/AUDIT_SWEEP_2026-12-14.md`.

## PART 1 — FOR HUMANS

### What the walk found on fresh `origin/main` `981c54ea1`

The audit row was stale on one half of C13: the sentence no longer named `Settings`. Commit
`25880e461` (already on `981c54ea1`) had changed the one sentence in
`src/domain/backupStatus.ts` to:

> Download a complete .ZIP backup (Import / Export Hub → Complete Archive (.ZIP)) to safeguard your records, database, and images.

That sentence is true on every screen **other than the hub**: it names the screen heading
`Import / Export Hub` and the button `Complete Archive (.ZIP)` a keeper sees after arriving. The
hub half was still live: `HubBackupPanel` drew that same sentence right above the button it names,
on the screen it names.

A keeper who had never saved a backup was made in the fresh dev build with `Willow Warrening`,
Rabbit, and one animal of their own (`Flint`, `NZR-501`), then walked at 390 × 844 and
1280 × 900 before any edit.

| Screen in the walk | What the banner said | Where a press goes |
| --- | --- | --- |
| Global reminder banner: every enabled non-hub screen — All Species (`/`), Dashboard, Herd, Bench, Breeding, Tasks, Pedigree, Reports, Memo, Settings; hidden-route fallbacks land on Home and show it too | Heading `No external backup exported yet`; sentence `Download a complete .ZIP backup (Import / Export Hub → Complete Archive (.ZIP)) to safeguard your records, database, and images.`; buttons `Save to Vault`, `Open Backups`, `Snooze 24h` | `Open Backups` → `/import-export/`, selected tab `01 · System Backup`, `<h1>` `Import / Export Hub` |
| Settings (`/settings/`) — also its own `External Backup Status Alert` card below the global banner | Same heading and same sentence in both places; Settings card adds `Last backup: Never exported · Latest change: …` and button `Open Backup Hub` | `Open Backups` and `Open Backup Hub` both → `/import-export/`, selected tab `01 · System Backup`, `<h1>` `Import / Export Hub` |
| Import / Export Hub (`/import-export/`) — `System Backup` card, no global banner because the hub is excluded from it | Heading `No external backup exported yet`; **same sentence**: `Download a complete .ZIP backup (Import / Export Hub → Complete Archive (.ZIP)) to safeguard your records, database, and images.` | No direction needed — the `Complete Archive (.ZIP)` button is already below it (measured at 390 × 844: sentence y 382–426, button y 701–745; at 1280 × 900: sentence y 262–277, button y 455–499) |

The hub defect in one line: on `/import-export/`, under the heading `Import / Export Hub`, beside
`Complete Archive (.ZIP)`, the sentence tells the keeper to go to `Import / Export Hub → Complete
Archive (.ZIP)`.

### What changed

One sentence per screen, generated from the one source in `src/domain/backupStatus.ts`:

- **Other screens (banner and Settings card): unchanged on fresh main:**
  `Download a complete .ZIP backup (Import / Export Hub → Complete Archive (.ZIP)) to safeguard your records, database, and images.`
  It names the screen heading and the button words a keeper actually sees on arrival.
- **On the hub:**
  `Press Complete Archive (.ZIP) below to download a complete .ZIP backup and safeguard your records, database, and images.`
  When the workspace was restored from a local snapshot, the same prefix as elsewhere stays:
  `No external backup has been exported yet. Press Complete Archive (.ZIP) below to download a complete .ZIP backup and safeguard your records, database, and images.`
  It names the real button below, does not contain `Import / Export Hub`, `Settings` or `→`, and
  sends the keeper nowhere because they are already there.

**Why:** one short sentence per screen — elsewhere name the hub and the button on arrival; on the
hub name only the button already below, from one shared builder in `backupStatus.ts`.

No backup behaviour, no button, and no button placement changed. `src/App.tsx` and
`SettingsOverviewPanel.tsx` still render `backupStatus.detail`; only `HubBackupPanel.tsx:205` renders
`backupStatus.detailOnHub`.

### Browser proof

Screenshots under `docs/agent/state/backup-banner-direction-2026-12-15/` (390 × 844 and 1280 × 900;
`before-*` on fresh `981c54ea1`, `after-*` on `c64429509`):

- Before: [`before-390-herd-banner.png`](./backup-banner-direction-2026-12-15/before-390-herd-banner.png),
  [`before-390-settings-banner.png`](./backup-banner-direction-2026-12-15/before-390-settings-banner.png),
  [`before-390-settings-alert.png`](./backup-banner-direction-2026-12-15/before-390-settings-alert.png),
  [`before-390-hub.png`](./backup-banner-direction-2026-12-15/before-390-hub.png),
  [`before-1280-herd-banner.png`](./backup-banner-direction-2026-12-15/before-1280-herd-banner.png),
  [`before-1280-settings-banner.png`](./backup-banner-direction-2026-12-15/before-1280-settings-banner.png),
  [`before-1280-settings-alert.png`](./backup-banner-direction-2026-12-15/before-1280-settings-alert.png),
  [`before-1280-hub.png`](./backup-banner-direction-2026-12-15/before-1280-hub.png).
- After: [`after-390-herd-banner.png`](./backup-banner-direction-2026-12-15/after-390-herd-banner.png),
  [`after-390-settings-banner.png`](./backup-banner-direction-2026-12-15/after-390-settings-banner.png),
  [`after-390-settings-alert.png`](./backup-banner-direction-2026-12-15/after-390-settings-alert.png),
  [`after-390-hub.png`](./backup-banner-direction-2026-12-15/after-390-hub.png),
  [`after-1280-herd-banner.png`](./backup-banner-direction-2026-12-15/after-1280-herd-banner.png),
  [`after-1280-settings-banner.png`](./backup-banner-direction-2026-12-15/after-1280-settings-banner.png),
  [`after-1280-settings-alert.png`](./backup-banner-direction-2026-12-15/after-1280-settings-alert.png),
  [`after-1280-hub.png`](./backup-banner-direction-2026-12-15/after-1280-hub.png).

After the edit, pressing `Open Backups` on Herd and `Open Backup Hub` on Settings both still land at
`/import-export/` with the selected tab `01 · System Backup` and `<h1>` `Import / Export Hub`. The
hub card now reads `Press Complete Archive (.ZIP) below…` above the same `Complete Archive (.ZIP)`
button; at 390 the sentence and button remain in one viewport (sentence y 382–426, button y 701–745
on the 844 px viewport) and at 1280 (sentence y 262–277, button y 455–499 on the 900 px viewport).
The other screens still read the unchanged non-hub sentence. Nothing wraps outside its card.

### Tests

Red-first tests were written and run before the code change:

- `src/domain/__tests__/backupStatus.test.ts`:
  - `sends a keeper to the Import / Export Hub for the .ZIP button, not to Settings` now pins the
    exact keeper route `Import / Export Hub → Complete Archive (.ZIP)` in `detail` and no
    `Settings`.
  - New: `on the hub itself, does not send a keeper to the hub already on screen` — `detailOnHub`
    names `Complete Archive (.ZIP)`, and does not contain `Import / Export Hub`, `Settings` or `→`.
  - New: `on the hub itself, also stays put after a local-snapshot restore` — the restored-from-local
    branch keeps `No external backup has been exported yet.` and applies the same hub rule, while
    `detail` still names the hub and button.
  - Red run before the change: **2 failed, 15 skipped** (both hub tests failed because
    `detailOnHub` was `undefined`).
- `src/components/__tests__/backupExportSurfaces.render.test.tsx`:
  - New: `prints on the hub a sentence that does not send a keeper to the hub` — renders the real
    `ImportExportHubScreen` on `initialSection: 'backup'` with a real `evaluateBackupStatus` result
    and expects `Press Complete Archive (.ZIP) below…`, no `Import / Export Hub → Complete Archive`,
    and the `Complete Archive` button.
  - Red run before the change: **1 failed** (old hub sentence was still printed).
- Green run after `c64429509`: the two changed files have **17/17 + 19/19 = 36 passed**; the five
  touched/related files (`backupStatus`, `backupExportSurfaces`, `healthAndSettingsPanels`,
  `moduleGating`, `settingsAndSyncScreenFlows`) have **131 passed**, 0 failed.
- `npx tsc --noEmit` exit 0 on the branch and on the merged tree (after `a9ab1db8c` adds
  `detailOnHub` to fresh main's new `privacyLinks.render.test.tsx` fixture); 131 tests pass on the
  merged tree too.

### Room

Ceiling unchanged: keeper entry **372 KiB = 380,928 B**; no ceiling, budget, gate or deploy file was
touched. The sentence lives in the existing `src/domain/backupStatus.ts` module in the entry chunk
(as on main); this change adds no new chunk, no precache entry and **0 B** to the keeper entry.

| Build | Keeper entry | Bytes | Room under 380,928 B | Delta |
| --- | --- | --- | --- | --- |
| Fresh `origin/main` `981c54ea1` (before) | `index-Cpl12n15.js` | 379,337 B | 1,591 B | — |
| Branch `c64429509` (after fix) | `index-aNaSq_kE.js` | 379,337 B | **1,591 B** | **0 B** |
| Merged tree after fresh `origin/main` `15ddf3ece` (at `e1c85de5f` + KB `0e94b33e4`) | `index-BVmR79xp.js` | 379,477 B | **1,451 B** | −140 B vs job baseline; other chats' landed commits account for the change, this branch's own delta is 0 B |

`npm run build` exit 0 on branch and merged tree; `npm run verify:chunks` PASS (branch: 107 chunks,
626 static edges, 0 cycles, largest code chunk 371 KiB, precache 127 entries / 4378 KiB, boot 25
chunks / 1211 KiB; merged: 107 chunks, 626 edges, 0 cycles, largest 371 KiB, precache 128 entries /
4387 KiB, boot 25 / 1212 KiB); `npm run verify:bundle-budget` PASS both directions on branch and
merged tree (branch dev preview 114 chunks / 669 edges / 372 KiB entry / boot 25 / 1217 KiB; keeper
107 chunks / 626 edges / 371 KiB entry / boot 25 / 1211 KiB).

## PART 2 — FOR AI / DEVELOPERS

**Wording source (one place).** `src/domain/backupStatus.ts:399-406` defines
`backupReminderDownloadDetail(surface: 'elsewhere' | 'hub')`; `evaluateBackupStatus` returns both
`detail` (elsewhere; `hub` not used there) and `detailOnHub` (lines 479, 485-486, 509-510, 541).
`BackupStatusEvaluation` gains `detailOnHub` at line 102. Only `HubBackupPanel.tsx:205` consumes
`detailOnHub`; `App.tsx:1203` and `SettingsOverviewPanel.tsx:380` keep `detail`. Other result
fields (`headline`, `lastExportLabel`, etc.) are unchanged; only the two `never_backed_up` branches
that carry the download sentence vary by surface. No screen copies the wording or a direction
string.

**Why no behavior change.** `evaluateBackupStatus`'s conditions, `showDismissibleBanner`, snooze,
`handleDownloadCompleteZip`, the `Complete Archive (.ZIP)` button and its position in
`HubBackupPanel` are untouched; the diff only adds the wording builder, the two `detailOnHub`
assignments and the `detailOnHub` read in the card.

**Line references (after `c64429509`).**

| Claim | Where |
| --- | --- |
| Shared wording builder (both variants) | `src/domain/backupStatus.ts:399-406` |
| Elsewhere sentence in `detail` | `src/domain/backupStatus.ts:485`, `:509` |
| Hub sentence in `detailOnHub` | `src/domain/backupStatus.ts:486`, `:510` |
| Returned field | `src/domain/backupStatus.ts:102`, `:541` |
| Hub card renders `detailOnHub` | `src/components/hub/HubBackupPanel.tsx:205` |
| Global banner / Settings alert still render `detail` | `src/App.tsx:1203`, `src/components/settings-sync/SettingsOverviewPanel.tsx:380` |
| Tests | `src/domain/__tests__/backupStatus.test.ts:248-295`; `src/components/__tests__/backupExportSurfaces.render.test.tsx:183-195` |

**Observed-only facts at fresh `origin/main`.** The audit row's old `Settings` sentence came from
before `25880e461`; the fresh tip already carried the hub words in `detail`. The hub card in
`HubBackupPanel.tsx:205` was still using `detail`. The `C13` row in
`AskKim/buffy` `audits/AUDIT_SWEEP_2026-12-14.md` is updated with these measurements.

**Screenshots.** Full before/after image set is in
`docs/agent/state/backup-banner-direction-2026-12-15/` and named on this page. The dev preview top
strip says `dev build` / `uncommitted changes`; it is Vite's dev-only strip and not part of the
keeper build.

**Not touched.** `scripts/chunk-budget.json`, `scripts/verify-chunk-graph.ts`, gates, deploy
files, backup/export handlers, button labels and positions, button placement, any decision row.
