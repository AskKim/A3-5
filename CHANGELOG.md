# Changelog

User-visible changes to The Free Pedigree Project, newest first. Versions follow
[Semantic Versioning](https://semver.org/); while the project is pre-1.0, anything may change between
alpha releases. The `v<version>` heading of the newest section is the anchor a preflight run records
in `docs/preflight-state.json`, so keep its wording stable for the whole run.

Earlier alpha releases predate this file; `IMPROVEMENTS.md` carries the full engineering history.

## v0.1.0-alpha.4 - 2026-12-21

### Improved

- Offline handling is tighter: with Manual Offline Mode on, app update checks, outside links, sign-in token exchange and Google read calls stay off the network. One browser-owned service-worker refresh still cannot be canceled by the app.
- Two tabs editing the same animal no longer keep the later save in silence: the second save stops on a field typed in both, and Reload This Animal brings in the newer record with the typed entries still on screen.
- Full-storage recovery is easier: the animal editor's save warning has Open Recovery & Backups and scrolls into view, the backup error alert does the same, the ZIP fallback names Timestamped Full Backup (.JSON), and the crash log names an entry lost when the browser store is full.
- Back Up Now on the Admin rescue screen writes a full local backup with no network and is reachable offline from Herd and Settings.
- Admin and Developer stay reachable offline and after an update.

### Added

- The starter CSV download sits beside Import Herd in 2A.

### Not in this release

- HerdBoss import and transfer bundle is not in this build (`herdboss` is switched off for now).
- Shareable pedigree card & breeder showcase is not in this build (`pedigree-cards` is switched off for now).
- Cage, hutch & pen cards is not in this build (`cage-cards` is switched off for now).
- Printable binder export is not in this build (`binder-export` is switched off for now).
- Normalized report DTO export is not in this build (`report-dto` is switched off for now).
- OCR document scanning is not in this build (`ocr-parser` is switched off for now).
- Local network (P2P) sync is not in this build (`p2p-sync` is switched off for now).
- Cloud folder sync is not in this build (`cloud-sync` is switched off for now).
- Admin tools is not in this build (`admin` is switched off for now).
- Prompts Directory is not in this build (`prompts` is switched off for now).
- Suggestion Backlog is not in this build (`suggestions` is switched off for now).
- Hide Module Helper is not in this build (`hider-helper` is switched off for now).
- Admin workflows is not in this build (`workflows` is switched off for now).
- Documentation & species guides is not in this build (`documentation` is switched off for now).
- Growth & Survival Lab is not in this build (`growth` is switched off for now).
- Feed tracking is not in this build (`feed` is switched off for now).
- Economics ledger is not in this build (`economics` is switched off for now).
- Client CRM & waitlist is not in this build (`crm` is switched off for now).
- Reports is not in this build (`reports` is switched off for now).
- Journal is not in this build (`journal` is switched off for now).
- Show judging & the judge notebook is not in this build (`judge` is switched off for now).
- Genetics panel is not in this build (`genetics` is switched off for now).
- Shows, legs & exhibitor entries is not in this build (`shows` is switched off for now).
- E-Legs & the leg ledger is not in this build (`e-legs` is switched off for now).
- The calendar is not in this build (`calendar` is switched off for now).
- Local wiki & vet PDF library is not in this build (`healthReference` is switched off for now).
- Binder is not in this build (`binder` is switched off for now).
- QR codes & scannable cards is not in this build (`qr-codes` is switched off for now).
- 4-H project books is not in this build (`youth-4h-books` is switched off for now).
- FFA project books is not in this build (`youth-ffa-books` is switched off for now).
- Wool & fiber harvests and IAGARB scoring is not in this build (`wool` is switched off for now).
- Cages, pens & the facility board is not in this build (`cages` is switched off for now).
- Evans XML import and export is not in this build (`evans` is switched off for now).
- Storage Forecast is not in this build (`storage-forecast` is switched off for now).
- Read-Only Safe Mode is not in this build (`read-only-safe-mode` is switched off for now).
- Withdrawal Hold Poster is not in this build (`withdrawal-poster` is switched off for now).
- Scoped Cache Reset is not in this build (`scoped-cache-reset` is switched off for now).
- Rescue Bundle is not in this build (`rescue-bundle` is switched off for now).
- Veterinary Visit Packet is not in this build (`vet-visit-packet` is switched off for now).
- Linebreeding Map is not in this build (`linebreeding-map` is switched off for now).
- Co-Ownership / Lease Attribution is not in this build (`ownership-attribution` is switched off for now).
- Ownership is not in this build (`ownership` is switched off for now).
- Descendant Poster is not in this build (`descendant-poster` is switched off for now).
- Descendants is not in this build (`descendants` is switched off for now).
- For Sale booth and sale sheets is not in this build (`for-sale` is switched off for now).

## v0.1.0-alpha.3 - 2026-11-28

### Added

- Per-species printable exports: pedigree certificates and herd sheets render with each species' own

### Changed

- Fresh start: the stored data names and file tags no longer carry the project's old name. Nothing
  has shipped yet, so there is no migration to run — update and carry on.

### Improved

- Settings and the Import/Export Hub got a polish pass, with clearer warnings before destructive
  actions and a single place to find backup, restore and export.
- Alpha 3 modularity pass: the content-agnostic engine and the reusable feature modules are now
  cleanly separated from the pedigree domain, and layer, cycle, extraction and Android gates fail the
  build if that boundary drifts.
- Phone polish: tapping a field no longer zooms the page, the header and bottom bar stay clear of the
  notch and home indicator in both orientations, a focused field keeps above the on-screen keyboard,
  and the installed app opens on its dark plate instead of a white flash.

### Not in this release

- Device-to-device QR exchange is not shipped. Alpha 3 prints QR codes on certificates and cage cards
  (they open an animal's record in the app), but nothing scans one or receives a herd; the feature is
  planned for `v0.1.0-alpha.4` (see `ROADMAP.md`).
- OCR document scanning is not in this build (`ocr-parser` is switched off for now).
- Reports is not in this build (`reports` is switched off for now).
- Binder is not in this build (`binder` is switched off for now).
- Feed tracking is not in this build (`feed` is switched off for now).
- Local wiki & vet PDF library is not in this build (`healthReference` is switched off for now).
- Economics ledger is not in this build (`economics` is switched off for now).
- Client CRM & waitlist is not in this build (`crm` is switched off for now).
- Journal is not in this build (`journal` is switched off for now).
- Show judging & the judge notebook is not in this build (`judge` is switched off for now).
- Genetics panel is not in this build (`genetics` is switched off for now).
- 4-H project books is not in this build (`youth-4h-books` is switched off for now).
- FFA project books is not in this build (`youth-ffa-books` is switched off for now).
- HerdBoss import and transfer bundle is not in this build (`herdboss` is switched off for now).
- Normalized report DTO export is not in this build (`report-dto` is switched off for now).
- Local network (P2P) sync is not in this build (`p2p-sync` is switched off for now).
- Cloud folder sync is not in this build (`cloud-sync` is switched off for now).
- Printable binder export is not in this build (`binder-export` is switched off for now).
- Shareable pedigree card & breeder showcase is not in this build (`pedigree-cards` is switched off for now).
- Cage, hutch & pen cards is not in this build (`cage-cards` is switched off for now).
- QR codes & scannable cards is not in this build (`qr-codes` is switched off for now).
- The calendar is not in this build (`calendar` is switched off for now).
- Documentation & species guides is not in this build (`documentation` is switched off for now).
- Admin tools is not in this build (`admin` is switched off for now).
- Prompts Directory is not in this build (`prompts` is switched off for now).
- Suggestion Backlog is not in this build (`suggestions` is switched off for now).
- Hide Module Helper is not in this build (`hider-helper` is switched off for now).
- Admin workflows is not in this build (`workflows` is switched off for now).
- Storage Stress tool is not in this build (`storage-stress` is switched off for now).
- Shows, legs & exhibitor entries is not in this build (`shows` is switched off for now).
- The leg entry button is not in this build (`leg-entry` is switched off for now).
- E-Legs & the leg ledger is not in this build (`e-legs` is switched off for now).
- Wool & fiber harvests and IAGARB scoring is not in this build (`wool` is switched off for now).
- Growth & Survival Lab is not in this build (`growth` is switched off for now).
- Cages, pens & the facility board is not in this build (`cages` is switched off for now).
