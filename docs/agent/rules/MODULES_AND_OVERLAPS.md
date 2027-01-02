SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — Modules and where they overlap

## PART 1 — FOR HUMANS

The second half of the 2026-12-13 design talk. The first page, Shapes and words, says what things are. This page says which module holds them, which module is allowed to own them, and where two modules meet.

## PART 2 — FOR AI / DEVELOPERS

Kim's words for the general pattern: a module exists because something is not finished, not because the subject is neat. So several of these are parked shells, and that is a decision, not an accident.

## The calendar, and the breeding calendar

Two different things, and the confusion is worth killing for good.

The breeding calendar sits on the breeding page. It is a working list: breed this doe, kindling due then. It shows breeding work and nothing else.

The calendar module is the owner's diary. Its job is to gather anything useful with a date: tasks, shows, show dates, breedings, and later whatever else earns a date. It owns none of that: today it reads the other modules' records through `buildBreedingCalendarMonth`; modules do not yet write entries into it.

That is why both exist, and why the breeding calendar was not thrown into the calendar module when the calendar module was empty. It is a work surface, not a diary.

What the calendar still needs: one contract every module can emit. A date, a title, what it points at, and which module it came from. It also needs items and events as different shapes that the calendar can show together. That contract is not built: today `BreedingCalendarEvent` is one event shape with a `kind` for tasks, shows and breedings, and no module-origin field.

## Modules, one by one

Breeding. Records breedings, litters and their born and alive counts. Owns the breeding event. Emits to the calendar module and to its own working list.

Tasks. Items with a state and a due date. Owns items. Emits to the calendar module. Also the source of the printed barn list.

Pedigree and documents. Reads everything, owns nothing. A document has a date, a version and an issue moment. It never becomes the place where history is stored.

Species and settings. Per-species rules and settings, including the early-breeding reminder. Settings are data keyed by scope, not fields sprinkled across screens.

CRM. Contacts, buyers, sellers, vets, reservations, waitlist, sales, deposits and payments. Kim kept it because that is how a breeder actually sells. It is the first consumer of the party shape and must not own it. Parked and not ready; hidden from the menu. Its source and tests stay, while its screen, panels and payloads leave the keeper build.

Showing. The show is a container event: dates, a place, a judge, exhibitors, and entries inside it. It touches place, party, item and event at once, which is why it looks complicated.

Judging. The judge as a party, and what they judged where. A judge is a person who can attend a show without judging it, so the show module and the judging module must not assume the same thing.

Meat and butchering. The terminal outcome and the meat books: what left, when, where to, alive or not, sold as an animal or as meat. It may only be a framework today. It settles the fuzzy end of the cull vocabulary, so the sales side should not invent its own answer.

Wool. Wool data across breeds. It now has its own hidden module, `wool` (WOOL-HIDE-1, 2026-12-15), so the pending check is done. Small, and belongs beside species data rather than in the CRM.

Wiki and local vet files. References to files the keeper keeps on their own disk. The app helps the keeper find them and never copies them into a backup. The copyright line runs through this module.

## Where the seams are, and who wins

Party. The CRM, showing, judging and sales all want it. One party shape, owned by the engine, consumed by all four.

Place. The show needs it, the animal uses it as a label, the cage may need a history. One place shape, and the cage keeps being a label until it needs a history.

Container event. The show needs it. A season, a project or an order would too. Owned by the engine.

Document. Flyers, task lists, pedigrees, certificates and itineraries all print. They share one print path and one rule: a document never stores what it displays.

Sale. A link between a party and an animal, with a date, a price and a status. A deposit is a payment against that link, not a field on the buyer. The meat sale is a different link to the same animal, and the two must not be confused.

## Rules for the module system

A module that is switched off leaves the menu. Its source and tests stay; its screen, stubbed panels and `public/` payloads leave the keeper build. Nothing is commented out and nothing is deleted.

A switched-off module must still tell a keeper that it is off and how to turn it on, in a place that does not live inside the module itself.

One list in the repo says what is off, what it is waiting for and who decided. Without it the next agent will find something switched off, call it a bug, and switch it back on.

Modules may hold things that do not strictly belong together. Kim accepts that on purpose: the alternative is losing work nobody can find again.

## The two local-network sync lanes that are not built

Checked on `main` `76b6fbb`, 2027-01-01. No page under `docs/` and no keeper copy offers sync over a phone hotspot, through a travel mini-router, or a "drawer phone". Both lanes are plans:

- **Phone hotspot.** One phone shares its connection and the two devices trade records over that local network, with no router and no server between them.
- **Travel mini-router.** A small router joins the devices on one local network away from the house, and they sync the same way.

Both lanes would ride the engine's sync contracts (`@engine/*` sync transports and the delta protocol behind `p2pLanChannel` and `localSyncChannels`), and neither needs a cloud account. Neither is built. `p2p-sync` and `cloud-sync` stay hidden by default, so no keeper reaches a sync screen today and no copy may name either lane as something a keeper can use. Advertising either lane needs two real devices proved on a phone hotspot and on a travel router, then Kim's decision.

The check behind this note: a search of `docs/`, `README.md`, `ARCHITECTURE.md` and `src/` for hotspot, mini-router, travel router, drawer phone, device-to-device and local-network words. The only "hotspot" hits mean a busy part of the code. The `p2p-sync` row in the Admin module reference describes the LAN protocol in the present tense because it is built and tested behind a hidden switch, and the same row says it is not released.

## Cross-check against the Admin charts

Kim pointed at the charts in the Hide Module Helper. They are real, they are three tables in the code, and checking my page against them changed three things. Measured on `73e3177db`.

The three tables:

`MODULE_STATUS` is the one switch, one word per module: `active` or `hidden`.

`ADMIN_MODULE_REFERENCE` is the copy chart: for every module, its title, one sentence on what it is for, the suite that drives it, whether the evidence is tested or not, and whether hiding it removes a screen, removes launchers, removes controls, or does nothing at all.

`MODULE_OWNERS` is the follow chart: which modules leave when another one leaves.

### Correction one: hidden code leaves the release build

I wrote that a hidden module keeps its code in place. That is true of the source, of `npm run dev` and of the audit build, and it is not true of the release build. The build plugin reads the hidden list and stops emitting that screen's chunk and its declared payloads. So the honest sentence is: hiding keeps the source and the tests, and takes the screen out of the keeper's build.

That is better than I described it, and it changes what hiding means for V3: hiding the cull screens also takes them out of the bundle, so nothing half-built ships by accident.

### Correction two: the follow chart exists and it bites

`MODULE_OWNERS` says `growth` follows `breeding`, and `prompts`, `suggestions`, `hider-helper` and `workflows` follow `admin`. Hiding the owner hides the children whatever their own word says. So V3 decisions must be taken against the follow chart, not one module at a time: switching off breeding also takes the growth lab, and switching off admin takes the whole owner toolkit with it.

### Correction three: no meat module; wool is a hidden module

There is no meat module. `wool` is now a hidden module in the registry (WOOL-HIDE-1). Meat and pelt words live in the ledger, reports and labels, not only in the cull flags; the `Cull / Damaged` pelt grade is a separate meaning from a leaving animal.

The cull model that does exist is closer to Kim's words than my page implied. An animal carries `culled` and a `cullKind` of soft or hard. A cull is pending while the animal is still in the working herd, and a cull flag alone never removes an animal: a soft cull is still stock until it is sold, a hard cull is still there until it is finished. That is exactly the standing-in-the-herd behavior she described.

There is also a third meaning of the word already in the app: a pelt grade called "Cull / Damaged". That is a damaged skin, not a leaving animal. It is the kind of collision worth naming before it confuses a screen.

### What the charts say about the trim

Hidden on `73e3177db` (the snapshot on that commit, not today's trim): herdboss, evans-importer, pedigree-cards, cage-cards, binder-export, report-dto, ocr-parser, p2p-sync, cloud-sync, documentation, feed, economics, crm, reports, journal, judge, genetics, shows, e-legs, leg-entry, calendar, healthReference, binder, qr-codes, youth-4h-books, youth-ffa-books. Admin is compiled per build: hidden in the keeper build, active in the owner's preview.

Later rulings also hid `wool` (WOOL-HIDE-1), `growth` (HIDE-GROWTH-1) and `cages` (HIDE-CAGES-1) on 2026-12-15. The old ids `evans-importer`, `binder-export`, `report-dto` and `leg-entry` are no longer in the registry; the Evans module is now `evans`, and the Herd E-Legs button is owned by `e-legs`. Today's hidden list is: herdboss, evans, pedigree-cards, cage-cards, linebreeding-map, descendants, ownership, vet-visit-packet, ocr-parser, p2p-sync, cloud-sync, documentation, read-only-safe-mode, feed, economics, crm, reports, journal, judge, genetics, shows, e-legs, calendar, healthReference, binder, qr-codes, youth-4h-books, youth-ffa-books, growth, wool, cages, storage-forecast, rescue-bundle, withdrawal-poster, scoped-cache-reset.

Active: dashboard, herd, bench, breeding, pedigree, memo, tasks, import and export, pedigree print, backup vault, the CSV paths, the ICS calendar, the development console and `hide-module` (permanent active infrastructure, not hideable). `prompts`, `suggestions`, `hider-helper` and `workflows` have active status words, but `MODULE_OWNERS` ties them to `admin`, so they leave the keeper build with it.

Every module in the chart carries a suite, so "tested" is no evidence of finished: the calendar, the shows and the CRM are tested, and still parked.

## What a backup does not carry: the device-only sidecars

T3-03a, read on `4f615b9`. A backup is a snapshot of the SQLite tables plus the JSON envelope. It carries no `localStorage` key at all, and the cloud app folder sync carries the database file, not these keys. So every sidecar below lives on one device only and is lost when that device is replaced or its browser storage is cleared. The list is every key the app reads or writes today, classified by what a person loses.

**Device state, no loss that matters.** `pedigree.bootLog.v1`, `pedigree_crash_ring_v1`, `pedigree_session_heartbeat_v1`, `pedigree_device_id_v1`, `pedigree_logical_counter_v1`, `pedigree.opfsCanaryLastRunMs.v1`, `pedigree.opfsCanaryLastFailMs.v1`, `pedigree.priorUseSentinel.v1`, `pedigree_manual_offline_v1`, `pedigree.readOnlySafeMode.reason.v1`, `pedigree.storageStress.lastRun.v1`, `pedigree.previewHiddenPanels.v1`, `pedigree.heavyPanels.v1`, `pedigree.moduleBadges.v1`, `pedigree.adminLostAndFound.seen.v1`, `pedigree.installOffer.dismissed.v1`. Each one describes this device or this boot. Nothing here should ever travel in a backup.

**Device taste, kept local on purpose.** `pedigree.displayPrefs.v1`, `pedigree.print.ink.v1`, `pedigree.benchViewMode.v1`, `pedigree.sessionPosition`, `pedigree.benchSession.v1.*`, and the photo focal points under `pedigree-focal:*` (`src/components/animalPhotoGallery/photoDisplayPrefs.ts`). A new device opens on the defaults, and that is the right answer for a person who may be opening it on a different screen. IDEA-217 settled the last two: `photoFocalPoint` and `benchViewMode` stay device-only, because a crop or a table view chosen on a phone should not land on a laptop.

**Chosen by the person, and lost on a new device.** These hold a decision the app cannot rebuild:
- `pedigree.herd.savedViews.v1` — the saved herd views, `src/domain/savedViews.ts`.
- `pedigree.reminders.v1` — the reminder schedule with its dates, `src/storage/reminderScheduler.ts`.
- `pedigree.formDraft.*` — the unfinished form drafts.
- `pedigree.vetDocsMeta.v1`, `pedigree.preferredWikiSources.v1`, `pedigree.restrictedWikiSources.v1`, `pedigree.allowedWikiLanguages.v1` — the vet docs folder metadata and the wiki source choices, `src/storage/vetDocsFolder.ts`.

Reminders and saved views are the two worth a decision, because a person who restores onto a new phone expects their reminders to come with their herd. This page does not decide the vet docs metadata either. Nothing in the code was changed for this page: the classification is the finding, and whether any sidecar joins the backup envelope is Kim's call.

**The diagnostics ledger is not bundled today, and IDEA-228 says it should be.** `improvement-registry-*.js` and `rationales-*.js` are left out of the precache, as `vite.config.ts` decides and `src/sw.ts` documents above the `diagnostics-chunks` route: the first online open stores them, every later open is served from the cache, and a profile that never opened the developer panel cannot open it for the first time offline. On 2026-12-30 the owner settled that both should be bundled offline for everyone (IDEA-228). The code does not do that yet, so the current behavior stands as a known gap rather than a design choice: a device that has never been online with the panel open cannot read the ledger offline. Bundling them means two more precache entries, which takes the precache budget, and that budget is already tight (the dev precache ceiling is 5,026 KiB, raised for T2-10a and T2-06b). So the change is one small edit in `vite.config.ts` plus a measured budget, and it belongs with the next precache trim rather than on its own.
