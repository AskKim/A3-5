# Human Queue

<!-- human-queue:reviewed-on 2026-12-23 -->

The one file for everything that waits on a person: release checks, owner decisions, accounts and secrets, repository settings, and real-device proofs. Each row says whether it is **hard** (work stops or something breaks without it) or **soft** (a decision or proof that does not break the build). The queue is open-only: a finished row is deleted in the run that finishes it.

> **Kim's rule — read this before you touch this file.**
>
> "The next agent or teammate who messes with how this file operates, or routes the things that belong in here anywhere else, we'll find their digital fingers unwired."
>
> Everything that needs human attention goes in this one file and nowhere else. Only Kim may change how this file works or where its items are routed. Do not split it, rename it, move it, or copy rows into another list.

This file is the source of truth for the queue. `src/domain/humanAttentionRegister.ts` mirrors these rows for the Admin page, `npm run owner:queue` and the daily digest; `npm run verify:human-register` fails when this file and the code list disagree.

## Before the release

<!-- human-queue-section: release -->

The one row here that only you can do is the press itself. The rest are proofs and decisions: they never stop a build, and the release workflow prints every open row and continues.

### Exercise the 47 module surfaces yourself

- **id:** `release-human-testing`
- **tier:** `soft`
- **summary:** The chart marks 47 modules as automated-tested, and not one has been through human testing yet — the suites are the only evidence so far.
- **action:** Use each surface on real data far enough to import, export, save and print where that is its job. The list is in the Admin module chart, split 22 framework and 25 content.
- **done when:** You are willing to say each surface behaved correctly, with the date recorded.
- **evidence:**
  - `src/domain/milestones.ts` :: automated-tested-modules

### Smoke the live site in a fresh window

- **id:** `release-post-merge-smoke`
- **tier:** `soft`
- **summary:** A fresh incognito load of the live URL is the only proof that the deployed build starts cleanly with the version string and no console errors.
- **action:** Open the live URL in a fresh incognito window and confirm the version string and zero console errors. Absorbs HUM-1.
- **done when:** The page loads clean in a fresh window on the version you meant to ship.
- **evidence:**
  - `prompts/preflight/uni/run/release-check-p2.md` :: Post-merge smoke (human-assisted)

### Reload the deployed app in airplane mode

- **id:** `release-offline-reload`
- **tier:** `soft`
- **summary:** Offline reload is the promise the PWA makes; it needs one online load and then one reload with the network off. Absorbs HUM-2.
- **action:** Load the deployed app once online, switch the device to airplane mode, and reload.
- **done when:** The app opens from the cache with the network off.
- **evidence:**
  - `prompts/preflight/uni/run/release-check-p2.md` :: offline reload after airplane mode

### Accept the recovery route

- **id:** `release-recovery-accepted`
- **tier:** `soft`
- **summary:** Cutting a release with no way back is a decision, not a default. Read the unpublish and revert path before you press. Absorbs HUM-13.
- **action:** Read the unpublish/revert path, the next patch number and the signing-certificate check, then accept it or record why no way back is needed.
- **done when:** The acceptance, or the reason it does not apply, is written down.
- **evidence:**
  - `prompts/preflight/uni/run/release-recovery.md` :: ROLLBACK-READY

### Give the final go/no-go

- **id:** `release-final-go-no-go`
- **tier:** `soft`
- **summary:** Publishing the GitHub Release and moving the live site is a person’s decision at the end of the run. Absorbs HUM-6.
- **action:** Say go or no-go on publishing the GitHub Release and updating the live site.
- **done when:** The decision is recorded before the dispatch.
- **evidence:**
  - `prompts/preflight/uni/run/release-plan.md` :: Final go/no-go

### Press the release workflow

- **id:** `release-dispatch`
- **tier:** `hard`
- **summary:** Publishing is the owner’s own dispatch: no agent tags or releases. The run creates the tag, so a tag pushed by hand would start the same release without your press.
- **action:** Actions → Release PWA & Android Bundle → Run workflow with the exact `release_version`, `publish_github_release` true and `mark_prerelease` true. The run prints the open owner rows and continues.
- **done when:** The run finishes and the GitHub Release and tag exist on the commit you meant to ship.
- **evidence:**
  - `.github/workflows/release.yml` :: allow_unacked

### Decide whether the live site moves

- **id:** `release-branch`
- **tier:** `hard`
- **summary:** The live PWA is the GitHub Pages build of the `release` branch in `AskKim/Pedigree`, and that branch is deliberately kept behind. Nothing you land on the development branch is live until you promote it there and publish.
- **action:** When you want the site to serve this version, follow the promote-the-release-branch procedure. Never port individual fixes into the live branch.
- **done when:** The live URL serves the version you meant, or you have decided it should not yet.
- **evidence:**
  - `docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md` :: release

### Run the release-time checks before a release

- **id:** `hold-release-time-checks`
- **tier:** `hard`
- **summary:** Release-time checks need the release run: the `ver-update` and `release-recovery` reports, Android `versionCode`, and the live smoke test.
- **action:** At release, check both reports, the version strings, schema pair, `versionCode` and `ROLLBACK-READY` routes, then smoke-test the live site.
- **done when:** Both reports PASS, `versionCode` is above the last shipped APK, and the live smoke test passes.
- **evidence:**
  - `prompts/preflight/uni/run/release-check-p2.md` :: versionCode
  - `prompts/preflight/uni/run/release-recovery.md` :: ROLLBACK-READY
## Version, V4 and modules

<!-- human-queue-section: version-v4 -->

Choices about what version comes next, what V4 and V5 include, and which modules stay in view.

### Say whether V4 work starts

- **id:** `decision-v4-start`
- **tier:** `soft`
- **summary:** Every V4 plan is written as post-`0.1.0-alpha.3` work. Starting it is a release and licence call, not a scheduling detail an agent can pick.
- **action:** Say when V4 starts, or leave the plans parked until you do.
- **done when:** The V4 plans say whether they are active, or the answer is recorded.
- **evidence:**
  - `docs/app/admin/V4_ENGINE_SHAPE_SURVEY.md` :: tag still gates any extraction work

### Say whether you want the V5 extras

- **id:** `decision-v5-extras`
- **tier:** `soft`
- **summary:** The Android splash theme and the optional biometric app lock were shelved for V5 because this audience is privacy-sensitive and may reject a biometric prompt.
- **action:** Say yes to reopen them for V5, or leave them shelved.
- **done when:** The deferral note says which way you decided.
- **evidence:**
  - `ROADMAP.md` :: biometric

### Settle three QR module scope questions when the QR module is next worked on

- **id:** `decision-qr-module-scope`
- **tier:** `soft`
- **summary:** The share card prints a QR that decodes to a local address and carries no pedigree data, so it opens nothing on a buyer’s phone: onboarding, a five-second not-found banner, or a browser error. The card words now say this honestly (landed 7c470ae21). The QR module is not in the V3 tag, so nothing here blocks the tag or needs a decision today.
- **action:** Answer three questions when the QR module is next worked on: (a) should the share card print a QR at all; (b) should PEDIGREE_QR_GENERATIONS = 3 apply to the share card or be retired; (c) should the pedigree QR be reachable in the keeper build.
- **done when:** The three scope questions have recorded answers and the share card and keeper reach follow them.
- **note:** OPEN — no decision needed today; waits on Kim, not urgent.
- **evidence:**
  - `docs/app/admin/QR_HANDOFF_2026-12-16.md` :: OPEN — no decision needed today
  - `src/domain/shareablePedigreeCard.ts` :: The QR code is a link into the app on the device that made this card.

### Decide whether to build a storage quarantine store

- **id:** `decision-quarantine-store-missing`
- **tier:** `soft`
- **summary:** WO-59 asked for a quarantine viewer for corrupt or set-aside database and image copies. No storage quarantine store exists in the app or in the engine, so nothing sets copies aside and the viewer can only say the list is unavailable.
- **action:** Say whether to build a storage quarantine store first, or close WO-59.
- **done when:** A storage quarantine store lists set-aside copies and the viewer shows them, or WO-59 is closed as not needed.
- **evidence:**
  - `src/domain/quarantineSummary.ts` :: no storage quarantine store exists in the app or the engine yet

## Build, budget and browsers

<!-- human-queue-section: build-budget-browsers -->

Choices about build behavior, the space a new feature may take, and which browsers stay supported.

### Choose the Android back-button behavior

- **id:** `decision-back-button`
- **tier:** `soft`
- **summary:** Android 13+ changed how the back gesture is delivered, and the current target SDK defaults the new flag on — which silently turns today’s back handling into a registered-handler-only path on newer phones.
- **action:** Set `enableOnBackInvokedCallback` explicitly and test back navigation on a real device, or migrate the WebView host to the registered-handler model.
- **done when:** The manifest states a deliberate value and a device test confirms back behaves as intended.
- **evidence:**
  - `android-wrapper/app/src/main/AndroidManifest.xml` :: android:exported

### Run one real old-browser session per release

- **id:** `decision-legacy-browser-session`
- **tier:** `soft`
- **summary:** The build targets engines as old as Safari 12 and Chrome 68, and no desktop preview here runs one. The free open-source services are already listed in the pre-release page, so this costs time rather than money.
- **action:** Before each release, open the dev preview in one real old browser: Browserling for a quick desktop engine, or the BrowserStack or TestingBot open-source programmes for an old phone. Confirm the app mounts with no white screen and that modals fall back to `vh` where `dvh` is missing.
- **done when:** One old-browser session is recorded against the release, with what it showed.
- **evidence:**
  - `src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md` :: BrowserStack Open Source Program

### Say what room a new feature gets in the install budget

- **id:** `decision-install-budget-room`
- **tier:** `hard`
- **summary:** Kim ruled on 2026-12-17 that Admin and Developer must stay reachable offline and after an update, so their six rescue chunks are now precached under measured raised ceilings (keeper 4,639 KiB / 133 entries, dev preview 4,935 KiB / 137 entries; the keeper precache ceiling was later raised to 4,643 KiB on 2026-12-22 for V4 B6, and to 4,655 KiB on 2026-12-22, then 4,661 KiB on 2026-12-25 for the engine 0.1.0-alpha.5 pin, then 4,664 KiB for batch 1). The wider question stays: the install budget had no slack and the import summary queued as W3 needs 2,947 B for its own chunk, so say what room a new feature gets.
- **action:** Say what the rule should be: a cut somewhere else before a feature lands, a lower ceiling that every feature must fit inside, or a stated size of room a feature may take. No agent can pick this, because each answer changes what the app promises offline.
- **done when:** The rule is written down beside the budget note, and the next feature is measured against it instead of against a ceiling that is already full.
- **evidence:**
  - `scripts/chunk-budget.json` :: "precacheKiB": 4726
  - `docs/app/admin/IPHONE_UPDATE_PAGE_NOT_FOUND_2026-12-17.md` :: Kim ruled on 2026-12-17

### Approve the cloud sync precache trade for the T2-05/06/10 landing

- **id:** `decision-cloud-sync-precache-budget`
- **tier:** `hard`
- **summary:** The T2-05/06/10 patch landed on 2027-01-01 with an edit outside the patch: `vite.config.ts` now excludes `assets/cloudAppFolderSync-*.js` from the Workbox precache. That fits the dev preview budget (5022 KiB against the 5022 KiB ceiling) but reverses Kim's 2026-12-29 fix (`2c99d35c6`) that kept the chunk precached: `src/hooks/workspaceStore/useCloudOAuthCallbackEffect.ts` still imports the chunk on every mount, so a cold reload asks the network for it again. Measured on `origin/main` `76b6fbb7f`: dev preview is 5022 KiB with the exclusion and 5039 KiB with the chunk restored (17 KiB over the 5022 KiB ceiling); the chunk is 17,454 B; keeper with the chunk restored is 4722 KiB (under its 4726 KiB ceiling). The landing also updated 5 existing test assertion files to the patch's new words and count, and added 2 extraction-inventory rows for the new modules; no gate or assertion was weakened.
- **action:** Answer with one word: `Raise` restores `cloudAppFolderSync` to the precache and raises the dev preview precache ceiling from 5022 to 5039 KiB (+17 KiB). `Gate` keeps the exclusion and gates the boot OAuth callback import so the cloud chunk loads only when a sign-in callback is present, so a cold reload stops fetching it without a ceiling change. Both accept the test and inventory edits.
- **done when:** You have answered `Raise` or `Gate`, and the matching code and budget change is landed.
- **evidence:**
  - `vite.config.ts` :: 'assets/cloudAppFolderSync-*.js'
  - `scripts/chunk-budget.json` :: "precacheKiB": 5022
  - `src/hooks/workspaceStore/useCloudOAuthCallbackEffect.ts` :: import('../../storage/cloudAppFolderSync')

## First-run and phone wording

<!-- human-queue-section: first-run-phone -->

What a new keeper sees first, and what a phone or tablet keeper is told.

### Decide what an iPhone or iPad keeper is told

- **id:** `decision-ios-home`
- **tier:** `soft`
- **summary:** On Apple devices every browser runs Safari’s engine, so changing browser does not help: the only defences against the seven-day purge are Add to Home Screen and an export. The app has to say so, in words you choose.
- **action:** Decide the wording and the moment: the app steers an iPhone or iPad keeper to Add to Home Screen before they type real records, and asks them to push an export. Then say whether that reminder shows once or each time they open it in a browser tab.
- **done when:** The iOS prompt names Add to Home Screen and asks for an export, and the wording is the one you chose.
- **evidence:**
  - `docs/agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md` :: Decide what the app says on an iPhone or iPad
  - `src/components/PwaInstallBanner.tsx` :: Add to Home Screen

### Say what a brand-new keeper reads first

- **id:** `decision-first-run-device-card`
- **tier:** `soft`
- **summary:** On a desktop the first setup step expands a device card under the form: the tier, browser memory, CPU threads, a heap limit, vault caps and a browser line. On a phone the same card is one collapsed line. The facts are true and useful to us; as the first thing a keeper reads they are hardware words.
- **action:** Decide whether the card stays expanded on a desktop, starts collapsed at every width, or becomes one plain sentence plus a Details button.
- **done when:** The first screen a new keeper sees says the same thing at both widths in the words they use.
- **note:** Raised by the 2026-12-13 keeper walk, row 21.
- **evidence:**
  - `packages/engine/src/engine/primitives/deviceCapabilityTiers.ts` :: JS heap limit

## Herd and Shows screens

<!-- human-queue-section: herd-shows -->

Wording and field choices on the Herd screen and the Shows and E-Legs screens.

### Settle the Herd search hint, field list and no-match sentence

- **id:** `decision-herd-search-copy`
- **tier:** `soft`
- **summary:** The search box shows “Name, ID, breed…”, its accessible name is “Search Rabbit by name, Ear Tattoo, breed, variety, or cage”, and it also matches registration number, Grand Champion number and the internal record id. A search with no match says “No rabbit animals match this filter.”, and Clear Search clears the text only, so a pressed chip can keep the list empty after it.
- **action:** Decide the visible and accessible wording for the search, whether the extra matched fields are named, and whether the no-match sentence and clear control cover chips too.
- **done when:** The hint, the accessible name and the matched fields agree, and the no-match state offers a clear path for every active filter.
- **note:** Raised by the 2026-12-15 Herd screen keeper walk; the missing visible label is already in the 2026-12-15 keyboard pass finding.
- **evidence:**
  - `src/components/herd/herdScreenView/HerdFilterBar.tsx` :: Search ${speciesProfile.name} by name
  - `docs/app/admin/KEEPER_WALK_HERD_2026-12-15.md` :: decision-herd-search-copy

### Settle what earns Grand Champion status and what the award words mean

- **id:** `decision-shows-gc-eligibility-and-copy`
- **tier:** `soft`
- **summary:** Typing 3 in Show Legs Won with Shows: 0 and no judge gave “GC Eligible (3/3)” and “100% toward 3-leg GC”; the code checks effectiveLegs >= 3 and collects distinct judges without requiring them. Setting Grand Champion # to GC-20418 with 0 shows and 1 leg gave “Grand Champion #GC-20418 (1 leg)” while E-Legs counted 0 at 3 legs or more, and the GCH award toggle alone is treated as Grand Champion. The seven award codes (BOB, BOS, BIS, GCH, BOV, BOSV, RIS) are never expanded and the intro names only four.
- **action:** State the real GC rule (legs, distinct judges, ARBA GC number), whether Show Legs Won or Grand Champion # may create champion status without a show, and the award/certificate wording; then change the rule and copy together.
- **done when:** The rule is written down, the screens agree on who is GC Eligible, and every award code is named where a keeper reads it.
- **note:** Raised by the 2026-12-15 Shows, awards and legs keeper walk.
- **evidence:**
  - `src/components/eLegs/eLegsRows.ts` :: computeAnimalShowSummary(animal, shows, careLogs)
  - `docs/app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md` :: decision-shows-gc-eligibility-and-copy

### Decide where the ARBA registration and Grand Champion numbers belong in the animal editor

- **id:** `decision-shows-identity-field-placement`
- **tier:** `soft`
- **summary:** The ARBA registration number is identity and survives hidden modules on the profile and in exports, but in the editor it sits inside a collapsed “More details (optional) — genetics, registry numbers and notes” section under the generic label “Registration #”, beside Grand Champion #.
- **action:** Say whether registration and Grand Champion numbers belong at the top of the animal editor as identity fields (with ARBA wording) or stay in the optional details section, and confirm the labels.
- **done when:** The editor placement and labels are agreed and the findings page records the choice.
- **note:** Raised by the 2026-12-15 Shows, awards and legs keeper walk.
- **evidence:**
  - `src/components/herd/AnimalProfileView.tsx` :: Registration / GC
  - `docs/app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md` :: decision-shows-identity-field-placement

### Choose the wording for an empty parent line

- **id:** `decision-animal-empty-parent-wording`
- **tier:** `soft`
- **summary:** The empty parent line says use Edit Details or Pedigree, but the record’s own edit button reads Edit.
- **action:** Choose the words the empty parent line uses so it names the button the keeper can press.
- **done when:** The empty parent line and the record button use wording you chose.
- **note:** Raised by the 2026-12-22 animal page keeper walk (WALK-ANIMAL-1).
- **evidence:**
  - `src/components/herd/AnimalProfileView.tsx` :: One parent is missing — use Edit Details or Pedigree to add or link one.

### Choose where the no-backup banner sits on an animal page

- **id:** `decision-animal-no-copy-banner`
- **tier:** `soft`
- **summary:** The No copy saved off this device yet banner above an animal record pushes the animal name down to y 424 at 390 wide when no backup copy is saved.
- **action:** Choose where the banner sits or how much room it takes so the animal name stays in the first screen.
- **done when:** The animal page places the banner as you chose at 390 wide, or the findings page records that it stays.
- **note:** Raised by the 2026-12-22 animal page keeper walk (WALK-ANIMAL-1).
- **evidence:**
  - `src/App.tsx` :: {store.backupStatus.headline}
  - `src/domain/backupStatus.ts` :: No copy saved off this device yet

### Choose the heading shape on an animal page

- **id:** `decision-animal-h1-heading`
- **tier:** `soft`
- **summary:** The page’s only h1 is the screen-reader-only route title Herd, while the animal’s name is an h2.
- **action:** Choose whether the animal name becomes the page h1 with Herd as a section heading, or the heading order stays as it is.
- **done when:** The animal page heading order matches the shape you chose, and the findings page records it.
- **note:** Raised by the 2026-12-22 animal page keeper walk (WALK-ANIMAL-1).
- **evidence:**
  - `src/components/RouteHeading.tsx` :: className="sr-only"
  - `src/components/herd/AnimalProfileView.tsx` :: detailHeadingRef

### Decide what Born and live count mean on a litter

- **id:** `decision-breeding-litter-live-count`
- **tier:** `soft`
- **summary:** The litter outcome dialog treats Born as total born before stillbirths: Born 5, Stillborn 2 creates 3 kit records. The Breeding ledger and calendar then show 5 live / 2 stillborn while the same record holds 3 kits, and growth analytics reads liveCount as already live-born.
- **action:** Choose which number is live-born in a saved litter and which is total born, then align the dialog label, ledger, calendar, certificate and analytics to it.
- **done when:** One litter with stillborn kits shows the same live count in the outcome dialog, ledger, calendar and analytics, and the findings page records it.
- **note:** Raised by the 2026-12-22 Breeding screen keeper walk (WALK-BREEDING-1).
- **evidence:**
  - `src/domain/litterKitCount.ts` :: countValue(bornCount) - countValue(stillbornCount)
  - `src/components/breeding/BreedingLedgerSection.tsx` :: ${b.liveCount} live / ${b.stillbornCount} stillborn

### Decide whether a doe already in an open pairing gets a warning

- **id:** `decision-breeding-second-open-pairing`
- **tier:** `soft`
- **summary:** A second pairing for a doe that already has an open Bred pairing saves with no warning. Ivy × Firestorm (bred Dec 2, 2026) and Ivy × Regent (bred Dec 22, 2026) both saved as open Bred pairings with no warning.
- **action:** Choose whether a second open pairing for the same doe warns, blocks, or stays allowed as a back-to-back breeding.
- **done when:** A second open pairing for the same doe behaves the way you chose, and the findings page records it.
- **note:** Raised by the 2026-12-22 breeding and litter read-back walk (LITTER-1).
- **evidence:**
  - `src/hooks/workspaceStore/logBreedingActionLazy.ts` :: saveBreedingWithTasks

### Decide what happens to kit animal records when a litter is deleted

- **id:** `decision-breeding-delete-litter-kits`
- **tier:** `soft`
- **summary:** Deleting a pairing with a recorded litter removes the breeding record and its linked tasks, while the 3 kit animal records stay in the herd. The delete prompt says Its linked post-birth tasks are removed too and does not mention the 3 kit animal records, which stay in the herd.
- **action:** Choose whether deleting a litter keeps the kit animal records, removes them, or says in the prompt that they stay.
- **done when:** Deleting a litter with kit records does what you chose and the prompt says it, or the findings page records that the prompt stays as it is.
- **note:** Raised by the 2026-12-22 breeding and litter read-back walk (LITTER-1).
- **evidence:**
  - `src/components/breeding/BreedingLedgerSection.tsx` :: Its linked post-birth tasks are removed too.
  - `src/hooks/workspaceStore/useBreeding.ts` :: await deps.adapter.deleteBreeding(id);

### Decide the photo viewer header at phone width

- **id:** `decision-photo-viewer-caption-header`
- **tier:** `soft`
- **summary:** At 390 the photo viewer header clips a long caption with `truncate` and hides the whole `(2/2 · 1280×900 · 43.7 KB)` position and size run (measured 655 px in a 318 px box). At 1280 the full line fits.
- **action:** Choose the phone header layout: wrap the caption, or move the photo position and size to their own line.
- **done when:** The viewer header shows the full caption and the position and size at 390, and the findings page records it.
- **note:** Raised by the 2026-12-26 photo viewer keeper walk, row 4.
- **evidence:**
  - `src/components/animalPhotoGallery/AnimalPhotoLightbox.tsx` :: className="truncate"

### Choose one keeper word for Cover and Primary

- **id:** `decision-photo-cover-or-primary-word`
- **tier:** `soft`
- **summary:** One photo flag has two names on one card: the active photo badge and button say `Cover Photo` / `Set as Cover`, while the prompt, thumbnail label and checkbox say `Primary Photo`, `Primary ★`, `Set Primary` and `Primary`. Both words show together at 390 and 1280.
- **action:** Choose the one keeper word for this setting across the gallery and the printed-pedigree checkbox.
- **done when:** The gallery badge, button, prompt, thumbnail label and checkbox use the word you chose, and the findings page records it.
- **note:** Raised by the 2026-12-26 photo viewer keeper walk, row 5.
- **evidence:**
  - `src/components/animalPhotoGallery/AnimalPhotoShowcase.tsx` :: Set as Cover

### Decide whether a linked foster pair needs its own record field

- **id:** `decision-breeding-foster-dam-field`
- **tier:** `soft`
- **summary:** WO-80 keeps a litter's linked foster nurse dam in a structured `Foster pair:` line inside the breeding record's notes. A real `fosterDamId` field on `BreedingRecord` would need a new SQLite column and a schema version bump, so the note line carries the link today.
- **action:** Say whether to add a `fosterDamId` column to the `breedings` table with a schema version bump, or keep the structured note line.
- **done when:** Either a schema bump adds the column and moves the note line into it, or you accept the note line as the stored form.
- **note:** Raised by WO-80 (foster-kit tracking between simultaneous litters), 2026-12-29.
- **evidence:**
  - `src/domain/fosterPairing.ts` :: FOSTER_PAIR_NOTE_PREFIX
  - `src/components/breeding/litterOutcome/FosterPairSection.tsx` :: fosterPairNoteLine

## Tasks screen

<!-- human-queue-section: tasks-screen -->

Choices about which tasks show and how a task row behaves.

### Decide what Tasks shows when the breeding module is hidden

- **id:** `decision-tasks-breeding-hidden`
- **tier:** `soft`
- **summary:** With the breeding module hidden, Home → Week Ahead hides tasks linked to a breeding, but the Tasks screen still lists them. The row stays usable, so the two screens disagree about the same task.
- **action:** Choose whether Tasks keeps breeding-linked tasks, hides them as Week Ahead does, or marks each row Breeding is hidden.
- **done when:** Tasks and Home agree on whether a breeding-linked task shows while breeding is hidden, in the way you chose.
- **note:** Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).
- **evidence:**
  - `src/components/home/HomeWeekAheadAgenda.tsx` :: !task.linkedBreedingId
  - `src/components/tasksScreen/taskFormActions.ts` :: linkedBreedingId: editingTask.linkedBreedingId

### Decide the control size on the Tasks screen with a mouse

- **id:** `decision-tasks-desktop-control-size`
- **tier:** `soft`
- **summary:** The 44 px touch floor comes from the hover-none rule in src/index.css. With a mouse at 1280, the row tick, Edit and Delete controls are 32 × 32 px and the toolbar controls are 36 px high.
- **action:** Choose whether the desktop mouse size stays as is or rises to 44 px for touch laptops.
- **done when:** The Tasks screen meets the control size you chose with a mouse, and the findings page records it.
- **note:** Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).
- **evidence:**
  - `src/index.css` :: @media (hover: none)
  - `src/components/tasksScreen/TaskListPanel.tsx` :: min-h-11 min-w-11

### Decide the empty sentence when every task is done

- **id:** `decision-tasks-open-filter-empty-copy`
- **tier:** `soft`
- **summary:** The Open filter shows No tasks yet — press Add Task above to add one. even when tasks exist and are all ticked off under Done.
- **action:** Choose whether that sentence changes when the list is empty only because every task is done.
- **done when:** The Open filter says why it is empty in wording you chose, or the findings page records that the sentence is accepted.
- **note:** Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).
- **evidence:**
  - `src/components/tasksScreen/TaskListPanel.tsx` :: 'No tasks yet — press Add Task above to add one.'

### Decide whether deleting a task shows a notice

- **id:** `decision-tasks-delete-notice`
- **tier:** `soft`
- **summary:** After Yes, delete the row disappears and the header count drops, but there is no Deleted … notice. The row and count change is the only result.
- **action:** Choose whether to add a Deleted … notice after Yes, delete or leave the result as it is.
- **done when:** The delete result shows the notice you chose, or the findings page records that no notice is wanted.
- **note:** Raised by the 2026-12-22 Tasks screen keeper walk (WALK-TASKS-1).
- **evidence:**
  - `src/components/tasksScreen/useOverdueTaskActions.ts` :: onDeleteTask(task.id);

## Dashboard hub

<!-- human-queue-section: dashboard-hub -->

Choices about the counts, controls and doors on the Dashboard hub.

### Decide what the Kindlings active count means

- **id:** `decision-dashboard-kindlings-active-count`
- **tier:** `soft`
- **summary:** The Dashboard reads `Kindlings 2 active` while the Breeding ledger shows 3 records. The strip counts the Bred pairing and the already-kindled litter, and the ledger opens on All Statuses.
- **action:** Choose whether a kindled litter still counts as active, whether the label says how many are still due, or whether the Breeding screen opens filtered to active pairings.
- **done when:** The Dashboard Kindlings count and the Breeding ledger agree in the way you chose.
- **note:** Raised by the 2026-12-22 Dashboard hub keeper walk (WALK-DASHBOARD-1).
- **evidence:**
  - `src/components/speciesDashboard/SpeciesPulseStrip.tsx` :: {activeGestations.length} active

### Decide whether the Dashboard remembers the Tasks Open / Done choice

- **id:** `decision-dashboard-task-filter-remember`
- **tier:** `soft`
- **summary:** The Dashboard Tasks card resets to Open (5) and scrolls back to the top after a door is opened and the keeper comes back. No record is lost.
- **action:** Choose whether the Dashboard remembers the Tasks Open / Done choice on return.
- **done when:** The Dashboard keeps the Tasks choice on return, or the findings page records that it should reset.
- **note:** Raised by the 2026-12-22 Dashboard hub keeper walk (WALK-DASHBOARD-1).
- **evidence:**
  - `src/components/speciesDashboard/useSpeciesDashboardFormState.ts` :: useState<'open' | 'completed'>('open')

### Decide whether the Dashboard carries Pedigree or Calendar doors

- **id:** `decision-dashboard-pedigree-calendar-doors`
- **tier:** `soft`
- **summary:** The Dashboard has no Pedigree or Calendar card. Pedigree opens from the shared nav, and the Calendar module is hidden in the keeper build with no door.
- **action:** Choose whether the Dashboard hub adds a Pedigree door, a Calendar door when that module is on, or neither.
- **done when:** The Dashboard doors match your choice, and the findings page records it.
- **note:** Raised by the 2026-12-22 Dashboard hub keeper walk (WALK-DASHBOARD-1).
- **evidence:**
  - `docs/agent/state/MODULE_KEEP_OFF.md` :: It also has no door in the app

## Reports and Economics

<!-- human-queue-section: reports-economics -->

Choices about which reports show, what they say, and how Economics and youth-project screens read.

### Decide whether Reports filters the catalogue by hidden modules

- **id:** `decision-reports-catalogue-hidden-modules`
- **tier:** `soft`
- **summary:** On the Reports catalogue at 390 and 1280, with `economics`, `crm`, `youth-4h-books`, `youth-ffa-books` and `calendar` hidden, the catalogue still counts and lists Economics & P&L, Meat & Pelt Yield, 4-H / FFA Youth Project Books, Buyer Waitlist, Reservations and the Calendar entries. The hidden youth report opens and says only “No rabbit records matched this report.”, and the Male Report card still says it includes show summaries while show columns are hidden.
- **action:** Decide whether Reports filters the 28-report catalogue by module switches or keeps it whole, and reword report descriptions that name hidden data such as the Male Report show summaries.
- **done when:** The Reports catalogue and its descriptions agree with the module switches, and the findings page records the policy.
- **note:** Raised by the 2026-12-15 Reports and Economics keeper walk.
- **evidence:**
  - `src/components/reportsScreen/useReportsScreen.ts` :: buildReportCatalogForSpecies
  - `docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md` :: Reports catalogue hidden-module policy

### Decide how a failed Mileage tax export tells the keeper

- **id:** `decision-reports-mileage-export-error-presentation`
- **tier:** `soft`
- **summary:** On Economics → Mileage & Tax Log at 390, a failed Export Tax CSV raises the global “Background Task Did Not Finish / Error: … — Open Diagnostics” alert instead of an inline action notice like the ledger and processing exports. `MileageTaxPanel.tsx` does not wrap `downloadMileageTaxCsv` in a local error handler.
- **action:** Decide whether the failed export uses the screen’s inline action notice or the diagnostics alert is the documented behavior, and choose the failure copy.
- **done when:** A failed Mileage CSV export either shows an inline action notice in wording you chose or the findings page records that the diagnostics alert is accepted.
- **note:** Raised by the 2026-12-15 Reports and Economics keeper walk.
- **evidence:**
  - `src/components/mileageTax/useMileageTaxPanelActions.ts` :: downloadMileageTaxCsv = useCallback(async
  - `docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md` :: Mileage export error presentation

### Decide how a processed harvest shows its Scheduled date

- **id:** `decision-reports-processed-harvest-scheduled-date`
- **tier:** `soft`
- **summary:** On Economics → Meat & Pelt Yields at 390 and 1280, the Holiday fryer batch saved as Processed with Harvested Dec 12, 2026 also shows Scheduled: Dec 15, 2026 because the scheduled date defaults to today. The harvest data is stored, but the extra line reads like a future appointment.
- **action:** Decide whether a processed harvest hides the Scheduled line or the scheduled date default is required or blanked.
- **done when:** A processed harvest row no longer shows a later Scheduled date, or the findings page records the chosen data rule.
- **note:** Raised by the 2026-12-15 Reports and Economics keeper walk.
- **evidence:**
  - `src/components/EconomicsLedgerScreen.tsx` :: @askkim/pedigree-economics/EconomicsLedgerScreen
  - `docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md` :: Processed-harvest scheduled date

### Decide the empty sentence Reports shows for each report

- **id:** `decision-reports-empty-copy`
- **tier:** `soft`
- **summary:** On Reports → Roster with no animals at 390 and 1280, and on a hidden-module Youth report, the screen says “No rabbit records matched this report.” even when the empty cause is no animals, no data of that report type, or a module that is not enabled.
- **action:** Decide whether each report gets its own empty copy or module-aware empty copy instead of the generic sentence.
- **done when:** Empty Reports say why they are empty in wording you chose, or the findings page records that the generic sentence is accepted.
- **note:** Raised by the 2026-12-15 Reports and Economics keeper walk.
- **evidence:**
  - `src/domain/reportGenerators.ts` :: built.emptyMessage ||
  - `docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md` :: Empty Reports wording

### Decide the ProjectsTab words when only one youth organization is on

- **id:** `decision-reports-projects-tab-youth-wording`
- **tier:** `soft`
- **summary:** On Economics → Projects, with only one youth organization on, ProjectsTab names both organizations in its empty heading (“No 4-H or FFA Project Record Books Yet”) and its button (“New 4-H / FFA Book”).
- **action:** Decide whether the empty heading and the button name only the active youth organization.
- **done when:** The ProjectsTab heading and button name only the youth organization whose switch is on.
- **note:** Raised by the 2026-12-15 Reports and Economics keeper walk.
- **evidence:**
  - `src/components/EconomicsLedgerScreen.tsx` :: @askkim/pedigree-economics/EconomicsLedgerScreen
  - `docs/app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md` :: ProjectsTab one-organisation wording

## Imports and offline

<!-- human-queue-section: imports-offline -->

Calls about imported data, repeated imports, sweep campaigns and how offline mode behaves.

### Settle the four sweep campaign calls

- **id:** `decision-sweep-campaign-calls`
- **tier:** `soft`
- **summary:** Conflict-supersede wording, the CSV locale for a lone dot triplet, weight round-trip exactness, and what a permission-less write 403 means each change visible behavior for real records.
- **action:** Read the measured evidence and both directions in `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` and pick a side for each.
- **done when:** Each of the four calls is recorded in place of its open question.
- **evidence:**
  - `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` :: Still open

### Say whether two importer-only show fields can be removed

- **id:** `decision-import-show-fields`
- **tier:** `soft`
- **summary:** The animal schema, importer merge and backup restore carry `importShowName` and `importShowAward`: two pieces of chart text written before the importer made a ShowEvent. No screen shows them and no CSV, PDF or certificate export writes them. A restored backup keeps both values invisible to the keeper.
- **action:** Choose whether to remove both fields from the animal schema, importer merge and backup reader, or to show them on a keeper screen. If you choose removal, say whether restoring an old backup may drop the stored values silently.
- **done when:** The schema, importer, backup reader and finding page agree on one answer for both fields.
- **note:** Found by the 2026-12-15 animal-field audit; no stored data was deleted.
- **evidence:**
  - `src/domain/models/herdRecords.ts` :: importShowName
  - `src/domain/workspaceBackupParsing/animals.ts` :: importShowName

### Decide what the keeper build does with the offline outbox

- **id:** `decision-offline-outbox-drain-or-stop`
- **tier:** `hard`
- **summary:** In the keeper build the outbox is a local change log, not an automatic send queue: p2p-sync and cloud-sync are hidden and the Sync panel is stubbed out, so no drain transport is reachable and Cloud App-Folder Sync stays disabled by default. Queued offline operations stay in IndexedDB pedigree_sync_v1.sync_outbox after the network returns and the switch is turned off.
- **action:** Kim’s leaning: the keeper should get settings rather than a hard stop, possibly more than one: one to turn the outbox on or off, and one to see and clear it, each with good description text in keeper words. Default to pruning entries after 30 days, which the keeper can change, because of memory, with a line that older devices have less room. Give two gentle timed notices when offline a long while, and a third by situation if storage pressure or failed saves appear; all are easy to dismiss and never block, and the third offers fixes and encourages a real backup. The warning must say it is not data loss yet. A purge keeps the phone’s data, but the keeper needs a fresh cloud backup next time. The phone must track how likely stale data is to overwrite current data. This area needs aggressive testing from many angles. The defects QUEUE-STALE-1, QUEUE-STALE-2 and QUEUE-UI-3 are recorded and no code changed.
- **done when:** The leaning is recorded and built: the keeper has outbox settings, the gentle notices, the honest warnings and fresh-backup reminder, stale-data overwrite tracking, and aggressive testing, or the answer says otherwise.
- **note:** Kim’s leaning is on the ideas page ideas/keeper-outbox-design-2026-12-17.md in the AskKim/buffy repo (commit b93e9f718).
- **evidence:**
  - `docs/app/admin/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md` :: all 16 outbox operations queued by 8 offline items stayed in IndexedDB
  - `docs/app/admin/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md` :: QUEUE-UI-3

### Decide whether Manual App Offline Mode stops app updates or amends its promise

- **id:** `decision-offline-switch-stops-updates`
- **tier:** `hard`
- **summary:** With the switch on and build B deployed, a reload at `/settings/` updated the app from build A to build B and auto-reloaded it, and a stale-shell 404 on Developer forced a `?fresh=` reload from build B to build C, with the switch still on. With the switch off the app updated exactly once. The switch still holds the focus check and the manual update button.
- **action:** Say whether the switch should stop the app updating and reloading on a new build (gate the service worker and reload paths), or whether its on-screen promise should say that an update can still arrive. The two defect ids OFFLINE-BUILD-UPDATE-ON-1 and OFFLINE-STALE-FRESH-RELOAD-ON-1 are recorded and no code changed.
- **done when:** The answer is recorded, and either the switch gates updates and reloads or the on-screen promise says that an update can still arrive.
- **evidence:**
  - `docs/app/admin/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md` :: the done condition is NOT met on the reload path
  - `docs/app/admin/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md` :: OFFLINE-STALE-FRESH-RELOAD-ON-1

## Performance on a big herd

<!-- human-queue-section: performance-big-herd -->

Speed choices where the faster path trades against durability or what the keeper sees.

### Coalescing queued saves and the fallback mirror

- **id:** `decision-save-coalescing-durability`
- **tier:** `soft`
- **summary:** Batch 11 cut per-save work, but each save still persists and mirrors before reporting; coalescing would widen the tab-kill loss window.
- **action:** Choose: keep save-before-report durability, or coalesce with a stated loss window.
- **done when:** Keeper confirms the durability/speed trade for rapid saves.
- **evidence:**
  - `src/storage/webSqliteAdapter.ts` :: mirrorSnapshotCache

### Thumbnail budget by visible window vs primary-and-recent

- **id:** `decision-thumbnail-visibility-budget`
- **tier:** `soft`
- **summary:** Batch 11 keeps primary then most-recent previews; true visibility ordering needs the herd screen to report on-screen rows.
- **action:** Choose: keep primary-and-recent, or fund visible-window thumbnail priority.
- **done when:** Keeper confirms how previews are rationed on a big herd.
- **evidence:**
  - `src/storage/photoHydration.ts` :: trimThumbnailsToBudget

## Pedigree and printing

<!-- human-queue-section: pedigree-printing -->

Layout and depth choices for pedigree cards and blank print sheets.

### Say whether a blank write-in sheet keeps six generations

- **id:** `decision-blank-print-six-generations`
- **tier:** `soft`
- **summary:** A blank write-in pedigree prints on one page at 3, 4, 5 and 6 generations now. At six it prints at 49% portrait and 37% landscape, so the hand-written lines are very small. The modal names the depth and warns, but nothing stops a keeper choosing it.
- **action:** Look at a six-generation blank sheet on paper and say whether 6G stays a choice, becomes a choice behind the existing warning, or is dropped.
- **done when:** The depths the blank modal offers match your answer, and the reason under the picker says the same thing.
- **note:** Raised by the 2026-12-13 blank-print proof; bea’s wire entry of 21:47 that day says the same.
- **evidence:**
  - `src/domain/pedigreeDepthRules.ts` :: PEDIGREE_BLANK_WRITE_IN_GENERATIONS
  - `src/components/pedigree/BlankTemplatePrintPreview.tsx` :: generations

## Repo, gates and housekeeping

<!-- human-queue-section: repo-gates-housekeeping -->

Choices about repo gates, branches, prompts and old folders and branches that wait for your call.

### Decide whether the soft-404 gate change stands

- **id:** `decision-soft-404-gate-direction`
- **tier:** `soft`
- **summary:** The indexability check for the not-found page used to demand a client-side redirect to the app. It now forbids a redirect and demands the page say the address and the switched-off screen in words. The redirect was the defect — it sent a wrong address to the hub with no explanation — but a gate changed direction without your sign-off.
- **action:** Read `scripts/verify-indexability.ts`, then keep the new rule or ask for the old one back.
- **done when:** You have accepted the new rule, or the page redirects again and the check demands that.
- **note:** The plan row that recorded the change was deleted with its plan when all four rows landed; the check and git history are the record.
- **evidence:**
  - `scripts/verify-indexability.ts` :: redirects automatically instead of explaining the address

### Decide whether to cut a personal test branch

- **id:** `decision-personal-branch`
- **tier:** `soft`
- **summary:** A private copy for your own hands-on setup is planned but not created. It would inherit the workflows of the branch it is cut from.
- **action:** If you want it, cut it and exclude the publishing and Android-build workflows so a test copy cannot release anything.
- **done when:** The branch exists with the publishing workflows excluded, or you have decided against it.
- **evidence:**
  - `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md` :: Personal/test branch

### Clean up old branches and staging folders

- **id:** `decision-backup-branches-and-screenshot-rule`
- **tier:** `soft`
- **summary:** Three cleanup calls wait on you: two A3-5 backup branches (`backup/nightly-upkeep-state` and `backup/screenshots-before-cleanup-2026-12-16`), the old Dependabot branch `dependabot/npm_and_yarn/dev-dependencies-9c83fea29e`, and five stale folders on the public `AskKim/staging` shelf (`staging/after-tag-tidy-2026-12-15`, `cold-start-page-2026-12-15`, `jogger-lines-2026-12-15`, `windows-workorder-rebuild-2026-12-15` and `resume-briefs-2026-12-16`). Your 2026-12-16 screenshot cleanup rule: keep only images a current page or the app uses; findings do not count; unused images go after about 24 hours; `export/`, `import/`, `upload/` and `old/` stay untouched.
- **action:** Say keep or delete for the two backup branches and the Dependabot branch, and say whether to delete the five old staging folders from `AskKim/staging` or archive them in `AskKim/buffy`. No agent deletes or moves any of them until you choose.
- **done when:** Each branch and staging folder is kept, deleted or moved as you chose.
- **note:** Absorbs `decision-misc-staging-folders` and `decision-dependabot-dev-dependencies-branch` (2026-12-21 H2 merge); raised by the 2026-12-17 register reconciliation, docs-move inventory and 2026-12-19 branch triage.
- **evidence:**
  - `docs/agent/rules/NIGHTLY_UPKEEP.md` :: `backup/nightly-upkeep-state`
  - `docs/app/admin/screenshot-cleanup-2026-12-16.md` :: `backup/screenshots-before-cleanup-2026-12-16`
  - `scripts/nightly-upkeep.ts` :: Protected paths are never touched: `export/`, `import/`, `upload/`, `old/`
  - `docs/app/admin/DOCS_MOVE_INVENTORY_2026-12-17.md` :: all UNCLEAR: staging shelf rule does not cover it
  - `docs/agent/team/wire/chats.md` :: Owner decides the old Dependabot dev-dependencies branch

### Say yes or no to a read-only Pedigree branch listing workflow

- **id:** `decision-pedigree-branch-listing-workflow`
- **tier:** `soft`
- **summary:** Of the workflow offload candidates of 2026-12-17, seven report-only jobs landed. Candidate 8, a branch listing for AskKim/Pedigree, was left for you because the home repo is live and any deletion there is your call. A listing would be read-only and would delete nothing.
- **action:** Say yes to a report-only workflow that only lists AskKim/Pedigree branches, or no to keep every workflow off the home repo.
- **done when:** You said yes or no, and if yes the listing workflow is on main.
- **note:** Moved from Bo's task list 2026-12-21; candidate 8 of the 2026-12-17 workflow offload.
- **evidence:**
  - `docs/agent/team/wire/bo.md` :: Moved two owner calls from Bo's task list into the human queue

### Decide the release workflow npm fallback

- **id:** `hold-release-yml-npm-ci-fallback`
- **tier:** `soft`
- **summary:** `release.yml` falls back to `npm install --legacy-peer-deps` when `npm ci` fails; preflight flags it medium. Dropping the fallback changes a workflow.
- **action:** Say yes to drop the fallback so a failed `npm ci` fails the release, or keep it.
- **done when:** `release.yml` uses `npm ci` alone, or you accept the fallback.
- **evidence:**
  - `.github/workflows/release.yml` :: npm install --legacy-peer-deps

### Growth target weight panel waits for the module to be enabled

- **id:** `growth-target-panel-waits-for-module`
- **tier:** `soft`
- **summary:** The target weight check panel (WO-103) is written in GrowthAndSurvivalLab.tsx, but the growth content module is hidden in this build, so the panel cannot ship until the module is enabled.
- **action:** Enable the growth content module in contentPluginManifest.ts when ready, then re-add the target weight check panel.
- **done when:** The growth module is active and the target weight check panel renders.
- **evidence:**
  - `src/app/contentPluginManifest.ts` :: 'growth', 'route', 'hidden'

## Accounts and secrets

<!-- human-queue-section: accounts -->

One-time setup that no agent can complete: it needs your accounts, and the values must be stored as secrets rather than committed.

### Add the four Android signing secrets

- **id:** `account-android-signing`
- **tier:** `hard`
- **summary:** Without them the release build signs with the debug key: fine to install, not something a store would accept.
- **action:** In AskKim/Pedigree, open Settings → Secrets and variables → Actions and add four repository secrets: `ANDROID_KEYSTORE_BASE64` (the whole keystore file, base64-encoded), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`. `ANDROID_KEYSTORE_PATH` is not a secret: the workflow decodes the file and sets that itself.
- **done when:** The Android job’s warning about the debug-key fallback disappears.
- **evidence:**
  - `.github/workflows/build-android-apk.yml` :: ANDROID_KEYSTORE_BASE64

### Verify the site in Google Search Console and Bing Webmaster Tools

- **id:** `account-verification-strings`
- **tier:** `hard`
- **summary:** The crawl audit scores verification and monitoring at 2 out of 10 for both search engines. The indexability gate injects the Google and Bing verification tags, writes the Bing auth file and the IndexNow key file, all from repository secrets at build time, so no value ever lives in the tree. Absorbs HUM-11.
- **action:** Add `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` and `INDEXNOW_KEY` under repository Settings → Secrets and variables → Actions. Then verify the live property in Google Search Console and Bing Webmaster Tools with DNS or the build-emitted meta tags, submit the 12-URL sitemap, and read both back as verified. Run the Release workflow or Deploy to GitHub Pages so the build receives the secrets. Never commit the values or paste them into a chat.
- **done when:** A build with the secrets present carries both meta tags and the Bing auth file, both search tools show the property verified and the sitemap accepted, and `npm run verify:indexability` stays green.
- **note:** Absorbs `account-search-console` and `account-bing` (2026-12-21 H2 merge); `account-search-console` absorbed HUM-11.
- **evidence:**
  - `scripts/verify-indexability.ts` :: GOOGLE_SITE_VERIFICATION

### Prove the two cloud folder-sync transports

- **id:** `account-oauth-two-device-proofs`
- **tier:** `hard`
- **summary:** Google Drive AppFolder and OneDrive AppRoot are built and unit-tested, but no real account has pushed a delta from one device and read it back on another. The old `handoff-oauth` plan held these two rows and is retired into this one.
- **action:** Connect a Google account on two devices, push a delta on device A, read and restore it on device B, then repeat for OneDrive, including an offline or quota failure that must leave local records intact.
- **done when:** Each transport syncs end to end on two real devices, and a failed cloud write leaves local records untouched.
- **note:** Absorbs both `handoff-oauth` rows; the plan file is deleted because it held owner-only work.
- **evidence:**
  - `src/storage/cloudAppFolderSync.ts` :: AppFolder

### Register every sign-in redirect URI in the Google OAuth client, in one sitting

- **id:** `account-sign-in-redirect-uris`
- **tier:** `hard`
- **summary:** Google only accepts a redirect URI that is registered on the client. Two exact URIs are needed and neither is registered yet: `http://127.0.0.1:45871/oauth/callback` for the Windows shell and `org.askkim.wrapper.oauth:/oauth2redirect` for the Android wrapper. Both app-side handlers have landed.
- **action:** In the Google Cloud console, open the OAuth client the app already uses. Add both exact redirect URIs: `http://127.0.0.1:45871/oauth/callback` and `org.askkim.wrapper.oauth:/oauth2redirect`. Do not create a second client and do not paste a client secret anywhere.
- **done when:** A sign-in started from the Windows shell and a sign-in started from the Android app both return to the app, and the calendar or cloud folder connects on each.
- **note:** Both app-side handlers have landed: `desktop-wrapper/src-tauri/src/oauth_loopback.rs` and `ExternalNavigationBridge.onOAuthRedirectIntent` in `android-wrapper/`, with keeper sentences and tests. Only the Google console registration and the two-device proof remain.
- **evidence:**
  - `desktop-wrapper/README.md` :: http://127.0.0.1:45871/oauth/callback
  - `android-wrapper/README.md` :: org.askkim.wrapper.oauth:/oauth2redirect
  - `packages/engine/src/features/google-calendar/googleCalendarTransport.ts` :: redirect_uri
  - `src/domain/__tests__/windowsShellSignInLoopback.test.ts` :: http://127.0.0.1:45871/oauth/callback
  - `src/storage/__tests__/cloudAppFolderSync.test.ts` :: org.askkim.wrapper.oauth:/oauth2redirect

### Set the calendar OAuth client ID variable

- **id:** `account-calendar-oauth-client-id`
- **tier:** `soft`
- **summary:** Google Calendar sign-in reads the client ID from the build variable; an empty value leaves the manual field.
- **action:** In AskKim/A3-5 and AskKim/Pedigree, add the Actions repository variable `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` with the web OAuth client ID from the Google Cloud console.
- **done when:** Both Pages builds carry the client ID, and Settings → Calendar Integration & Task Alarms connects without typing it.
- **evidence:**
  - `.github/workflows/deploy-pages.yml` :: vars.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID

## Repository and policy settings

<!-- human-queue-section: settings -->

Small reads and clicks in GitHub and the repo — each one is a sentence in the owner guide. The security settings are hard: losing them can move or delete a branch or a tag.

### Tidy the home repository’s public face

- **id:** `settings-about-and-branches`
- **tier:** `soft`
- **summary:** The About box and stale staging branches of the permanent home repo, AskKim/Pedigree, are visible to anyone who finds the project and live in no commit. Branch protection is settled policy and is not part of this row. Absorbs HUM-4.
- **action:** On AskKim/Pedigree, set the description, website and topic tags, and delete stale `staging/*` or `experiment/*` branches. Do not harden a rotating dev repo; the decision ledger holds that rule.
- **done when:** The About box of the home repo points at the live site and no stale staging branch remains there.
- **note:** Narrowed to AskKim/Pedigree by 2026-12-09-rotating-dev-repos-no-hardened-protections.
- **evidence:**
  - `prompts/preflight/uni/human-review-needed.md` :: Branch Protections

### Sign off the licence and third-party notices

- **id:** `settings-licence-notices`
- **tier:** `soft`
- **summary:** The licence is a legal statement, and AGPL also promises network users the source. A person has to confirm both, not a script. Absorbs HUM-5.
- **action:** Confirm AGPL-3.0 in the licence file, check every notice entry is compatible and attributed, and confirm the app links to the public source. Submit the sitemap when it changed.
- **done when:** You are willing to stand behind the licence and the notices as published.
- **evidence:**
  - `prompts/preflight/uni/human-review-needed.md` :: THIRD_PARTY_NOTICES

### Run the privacy sweep

- **id:** `settings-privacy-sweep`
- **tier:** `soft`
- **summary:** Tracked files can leak real names, addresses, private emails or machine names without any test noticing.
- **action:** Read the listed tracked files against the hygiene rules and correct anything personal.
- **done when:** No personal or private machine detail appears in tracked files.
- **evidence:**
  - `prompts/preflight/uni/run/engine-hygiene.md` :: Track B

### Rotate the leaked Google API key in the home repository

- **id:** `settings-rotate-leaked-key`
- **tier:** `hard`
- **summary:** Secret scanning has an open alert in AskKim/Pedigree for a Google API key committed in `firebase-applet-config.json` and copied into an export bundle. It is marked publicly leaked, and GitHub cannot tell whether the key was ever revoked. On 2026-12-10 the owner marked the Google Cloud project for deletion, so the credentials page is no longer reachable; the row now waits on that deletion and a 30-day recheck on 2027-01-09.
- **action:** On 2027-01-09, call the old key against Firebase Auth and Gemini. If both answer `400 API_KEY_INVALID`, open Security → Secret scanning → the alert and resolve it as revoked, naming the date. If either still answers, delete the key in Google Cloud first.
- **done when:** Both endpoints refuse the old key and the alert reads resolved, with the resolution comment naming the date.
- **note:** Deferred on 2026-12-10: the Google Cloud project is marked for deletion and the owner cannot open its credentials page. Recheck 2027-01-09; the alert stays open until then.
- **evidence:**
  - `docs/THREAT_MODEL.md` :: deferred to a 30-day recheck

### Refresh the home repository’s three open dependency advisories

- **id:** `settings-pedigree-advisories`
- **tier:** `soft`
- **summary:** AskKim/Pedigree carries one CRITICAL and two MEDIUM Dependabot alerts: `cross-spawn` command injection on Windows and two `minimatch` advisories. The development copy is clean because its lockfile resolved past them, but the repository that ships next is not.
- **action:** In AskKim/Pedigree, update `cross-spawn` to 7.1.0 or later and `minimatch` to 11.0.8 or later, re-run `npm audit --audit-level=high`, and confirm the three Dependabot alerts read fixed.
- **done when:** All three alerts read fixed in AskKim/Pedigree and its `npm audit --audit-level=high` is clean.
- **evidence:**
  - `docs/THREAT_MODEL.md` :: Pedigree **3 open**

## Proofs that need a device

<!-- human-queue-section: devices -->

These cannot be proven in a preview: they need an installed build, a real phone, or paper. Open-with `.json`, `.sqlite` and `.zip` were proven on hardware on 2026-11-29.

### Real-device smoke, offline reload and print

- **id:** `device-real-device-smoke`
- **tier:** `soft`
- **summary:** Touch sizing, airplane-mode reload and PDF pagination are exactly the things a desktop preview cannot catch. Absorbs HUM-3 and the PREFLIGHT-WARTS-2026-12-25 R9 device checks; only a real phone can answer them.
- **action:** Install on a phone, use the main screens in airplane mode after one online load, export and re-import a backup, then print a pedigree to PDF. Record each R9 device check result in the human queue row.
- **done when:** Offline load works, the backup round-trips cleanly, the PDF is readable with nothing cut off, the buttons are comfortable, and every R9 device check is recorded.
- **note:** Absorbs HUM-3 and PREFLIGHT-WARTS-2026-12-25 R9; owner row per Bo’s 2026-12-25 decisions.
- **evidence:**
  - `prompts/preflight/uni/human-review-needed.md` :: Airplane Mode

### Install the newest APK on the Galaxy A16 over the previous version

- **id:** `device-apk-upgrade`
- **tier:** `soft`
- **summary:** An upgrade that conflicts or wipes local data is worse than a missing feature, and only an installed build can show it. Admin → Installer builds shows the newest successful Android APK on `main` and says plainly whether it is fresh or stale.
- **action:** On the Galaxy A16, open Admin → Installer builds, download the newest APK whose row says Fresh, install it over the old one, force-close it, reopen it, and check that local data persists and that external and mail links leave the app cleanly.
- **done when:** The install succeeds over the old version and every record is still there.
- **evidence:**
  - `prompts/preflight/uni/human-review-needed.md` :: Install And Smoke-Test
  - `src/components/AdminInstallerBuildsPage.tsx` :: The newest successful Android APK and Windows installer builds on
  - `src/components/__tests__/adminInstallerBuildsPage.render.test.tsx` :: shows both fresh builds with run commit, build date, artifacts, expiry and live links

### Clear site data on the Galaxy A16 and check what survives

- **id:** `device-galaxy-site-data-clear`
- **tier:** `soft`
- **summary:** A real Chrome-on-Android site-data clear has not been reproduced on the Galaxy A16. The release walk did not prove it, and the app promises recovery after the browser clears its storage: the prior-use marker outlives cleared site data and an exported backup should restore the herd.
- **action:** On the Galaxy A16 in Chrome, make a small test workspace and export a backup. In Chrome settings, clear site data for the app, reopen it, and record what the app shows. Check whether it names the cleared storage, whether any records or the marker remain, and whether importing the exported ZIP or JSON restores the records.
- **done when:** The Galaxy A16 result is recorded: what the cleared app showed, what survived, and whether the exported backup restored the workspace.
- **note:** Raised by Casey’s task list in `AskKim/buffy` `agent/per-assistant/casey/tasks.md` via Kim. The 2026-12-15 and 2026-12-16 release walks say a real Chrome-on-Android Clear site data was not proved. Not in the files: no Galaxy A16 site-data result page is in this tree.
- **evidence:**
  - `src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md` :: Samsung Galaxy A16 with Chrome and Firefox for Android
  - `src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md` :: wipe site storage, reload offline and re-import the backup
  - `src/components/wipedStorageRecovery/useWipedStorageRecovery.ts` :: The prior-use marker outlives cleared site data

### Finish the real Windows checks on the Windows shell

- **id:** `device-windows-exe-run`
- **tier:** `soft`
- **summary:** Kim reported the real Windows 11 Phase 1 shell testing is done. The Phase 2 extras (start minimized, Jump List, `.json` file associations, drag-and-drop import, local backups, Open Backups/Logs Folder) are built on Linux and have only static and pure-std Rust checks; they still need one real Windows run.
- **action:** On Windows 11, install the NSIS `.exe` or open the portable zip built from current main. Check start minimized, both Jump List tasks, opening a `.json` file, drag-and-drop import, a scheduled and an on-exit backup, Open Backups/Logs Folder, and one A4 print preview. Then work through the real-Windows updater checklist in `desktop-wrapper/UPDATER_RELEASE.md` and record each result.
- **done when:** Kim reports the Phase 2 Windows checks and the updater checklist passed, and the results are recorded in the state page.
- **note:** The Phase 2 state page is `docs/agent/state/windows-shell-phase2-2026-12-21.md`; the open checklists stay in `desktop-wrapper/README.md` and `desktop-wrapper/UPDATER_RELEASE.md`.
- **evidence:**
  - `docs/agent/state/windows-shell-phase2-2026-12-21.md` :: The owner reported the real Windows 11 Phase 1 testing is done
  - `docs/agent/state/windows-shell-phase2-2026-12-21.md` :: The real Windows checks for these extras still need a
  - `desktop-wrapper/README.md` :: still open and must be recorded on a real Windows machine
  - `desktop-wrapper/UPDATER_RELEASE.md` :: Kim has done real Windows runs of the shell, and more are coming

### Check the No breed filter on your phone

- **id:** `device-breed-filter-phone-check`
- **tier:** `soft`
- **summary:** HERD-NOBREED-FILTER-1 added a `No breed (N)` option with its Active count to the Herd breed filter, and the automated test passes. The phone test list lives outside this repo, so the real-device check still waits on Kim.
- **action:** On the phone, open the Herd screen, open the breed filter and confirm that `No breed (N)` shows the right count, picks only the animals with no breed, and closes cleanly.
- **done when:** Kim says the No breed option shows the right count and lists only the no-breed animals on her phone.
- **note:** HERD-NOBREED-FILTER-1 landed on 2026-12-18; the phone test list is in `AskKim/buffy` `agent/PHONE_TEST_LIST.md` and is not in this repo.
- **evidence:**
  - `src/components/herd/useHerdViewData.ts` :: No breed (${noBreedCount})
  - `src/components/__tests__/herdRegistry.render.test.tsx` :: HERD-NOBREED-FILTER-1: adds a No breed option

### Run the iPhone 15 checks on the dev site

- **id:** `proof-ios-iphone-15`
- **tier:** `soft`
- **summary:** Apple treats a website in a browser tab differently from a site on the Home Screen, and only a real iPhone shows which tier the memory guess lands on and whether records survive the week. No agent has an Apple device in hand.
- **action:** On the iPhone 15, in this order: (1) open `https://askkim.github.io/A3-5/` in Safari, read the device line on the capability card and report it — the memory part should be empty, because Apple does not report it; (2) add the site to the Home Screen, use it, leave it a week and then check the records are still there, which is the only honest test of Apple’s seven-day rule; (3) import the friend’s Herd Boss goat bundle and report what the import says it read, linked, parked and could not read.
- **done when:** All three are reported: the device line, the records still present after a week on the Home Screen, and the import’s read, linked, parked and unreadable counts.
- **note:** Asked for on 2026-12-12 20:38, in your words: "add it to my tasks, I'm not with it in hand tonight".
- **evidence:**
  - `docs/agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md` :: added to the Home Screen is exempt
  - `docs/agent/rules/IOS_STORAGE_ROUTING.md` :: added to the Home Screen is exempt from the seven-day rule

### Recheck WebKit selects and the on-screen keyboard on real devices

- **id:** `device-webkit-select-keyboard-recheck`
- **tier:** `soft`
- **summary:** A desktop WebKit walk showed pale native selects with faint text, and `interactive-widget=resizes-content` gave a console warning and is ignored by Safari. The 2026-12-16 ruling left a real-device recheck for both, and Playwright WebKit is not a real Safari or iPhone result.
- **action:** On real Safari on macOS or the iPhone 15, check whether the native selects and their values in dark mode are readable. On the iPhone 15 and on Android Chrome, focus a field near the bottom of a long form and check that it stays visible when the on-screen keyboard opens. Record what you see; if something is wrong, bring the wording or fix to Bea.
- **done when:** Both checks are recorded on real Safari or the iPhone 15 and on Android Chrome and iPhone Safari, with any new wording or fix handed to Bea.
- **note:** Raised by Casey’s task list in `AskKim/buffy` `agent/per-assistant/casey/tasks.md` via Kim. The 2026-12-16 finding is archived in `AskKim/buffy` `agent/archive/findings/WEBKIT_SELECT_AND_VIEWPORT_2026-12-16.md`; a 2026-12-18 state page placed it in a plan row. Not in the files: the finding page itself is outside this repo.
- **evidence:**
  - `src/App.tsx` :: Safari ignores `interactive-widget=resizes-content`
  - `packages/engine/src/utils/useKeyboardInset.ts` :: Safari ignores that meta: the layout viewport keeps its full height

### Prove the share-sheet hand-off

- **id:** `device-share-sheet`
- **tier:** `soft`
- **summary:** When another app sends a file to Pedigree, the installed app must catch it once, import it once, and not import it again after a reload.
- **action:** On a deployed build, send a file from another app, confirm it lands in the inbox and imports once, then reload and confirm it does not re-import.
- **done when:** One send produces exactly one import, and the service-worker update needs no second reload.
- **evidence:**
  - `src/sw.ts` :: shareTargetInbox

### Import your full 469-event calendar on your own device

- **id:** `device-calendar-final-check`
- **tier:** `soft`
- **summary:** The calendar-import work landed as CAL-BRED-DUE-1 at merge `7e4106c74`, but the full 469-event bunnies calendar was only checked on a 24-event excerpt. You still need to turn on “My calendar titles have no species code” in Settings and pick a fallback species (Rabbit was used), pick animals from your herd for rows with a `?` parent, and import the full calendar with a wider date window.
- **action:** Turn on “My calendar titles have no species code” in Settings and pick the fallback species. In the calendar import, pick herd animals for any row with a `?` parent, widen the date window, and import the full 469-event bunnies calendar.
- **done when:** You say the full calendar imported as expected, or report what went wrong.
- **note:** CAL-BRED-DUE-1 landed at merge `7e4106c74`; the state page and findings page dated 2026-12-17 hold the proof and what waits.
- **evidence:**
  - `docs/app/admin/calendar-import-bred-due-2026-12-17.md` :: My calendar titles have no species code
  - `docs/app/admin/CALENDAR_BRED_DUE_2026-12-17.md` :: a Kim-side import of the full `.ics` is the final check

### Decide the Android backup vault plaintext risk

- **id:** `hold-native-backup-vault-plaintext`
- **tier:** `soft`
- **summary:** `NativeBackupVault.kt` copies backups into the app sandbox as plaintext, readable on a rooted device.
- **action:** Choose encryption at rest, or record the accepted risk and warning in `docs/THREAT_MODEL.md` §10.
- **done when:** The vault encrypts at rest, or the risk is recorded and warned.
- **evidence:**
  - `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/NativeBackupVault.kt` :: SECURITY NOTE: snapshots are stored as plaintext files
### Decide whether to build the iOS host wrapper code

- **id:** `hold-ios-host-wrapper-code`
- **tier:** `soft`
- **summary:** The Apple wrapper is a blueprint only; no Swift host code exists yet, so iOS host findings wait on the wrapper.
- **action:** Say yes to build the Swift/WKWebView host, or park the wrapper as a blueprint.
- **done when:** The iOS host wrapper exists and meets the Apple contracts, or stays parked.
- **evidence:**
  - `apple-wrapper/README.md` :: No Swift host implementation exists in this repo yet
## Navigation, home and Settings doors

<!-- human-queue-section: calls-nav -->

Wording choices for the menu, shortcuts, home and Settings doors.

### Choose one name for All Species in the menu and shortcut list

- **id:** `call-n1-all-species`
- **tier:** `soft`
- **summary:** `All Species` in the menu or `All Species Home` in the shortcut list — which word should both use?
- **action:** Reply with one word: `Menu` or `Shortcut` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered N1 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row N1; raised at one-thing-two-names-2026-12-23.md:32; touches src/components/PrimaryNav.tsx:18; src/components/settings-sync/BackupInstallShortcutsSection.tsx:55
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | N1 |
  - `src/components/PrimaryNav.tsx` :: All Species

### Choose one name for Herd in the menu and shortcut list

- **id:** `call-n2-herd`
- **tier:** `soft`
- **summary:** `Herd` in the menu or `Herd Registry` in the shortcut list — which word?
- **action:** Reply with one word: `Menu` or `Shortcut` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered N2 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row N2; raised at one-thing-two-names-2026-12-23.md:30; touches src/components/PrimaryNav.tsx:20; src/components/settings-sync/BackupInstallShortcutsSection.tsx:57
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | N2 |
  - `src/components/PrimaryNav.tsx` :: Herd

### Choose one name for Pedigree in the menu and shortcut list

- **id:** `call-n3-pedigree`
- **tier:** `soft`
- **summary:** `Pedigree` in the menu or `Pedigree Explorer` in the shortcut list — which word?
- **action:** Reply with one word: `Menu` or `Shortcut` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered N3 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row N3; raised at one-thing-two-names-2026-12-23.md:31; touches src/components/PrimaryNav.tsx:24; src/components/settings-sync/BackupInstallShortcutsSection.tsx:59
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | N3 |
  - `src/components/PrimaryNav.tsx` :: Pedigree

### Choose one name for Dashboard in the menu and shortcut list

- **id:** `call-n4-dashboard`
- **tier:** `soft`
- **summary:** `Dashboard` in the menu or `Species Dashboard` in the shortcut list — which word?
- **action:** Reply with one word: `Menu` or `Shortcut` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered N4 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row N4; raised at one-thing-two-names-2026-12-23.md:29; touches src/components/PrimaryNav.tsx:19; src/components/settings-sync/BackupInstallShortcutsSection.tsx:56
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | N4 |
  - `src/components/PrimaryNav.tsx` :: Dashboard

### Choose one name for Bench in the menu and Dashboard card

- **id:** `call-n5-bench`
- **tier:** `soft`
- **summary:** `Bench` in the menu or `Bench Mode` on the Dashboard card — which word?
- **action:** Reply with one word: `Menu` or `Card` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered N5 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row N5; raised at one-thing-two-names-2026-12-23.md:36; touches src/components/PrimaryNav.tsx:21; src/components/speciesDashboard/SpeciesPulseStrip.tsx:175
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | N5 |
  - `src/components/PrimaryNav.tsx` :: Bench

### Choose one word for the Settings button and page title

- **id:** `call-n6-settings-button`
- **tier:** `soft`
- **summary:** `Settings` on the button or `Settings & Preferences` on the page title — which word?
- **action:** Reply with one word: `Button` or `Title` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered N6 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row N6; raised at one-thing-two-names-2026-12-23.md:37; touches src/App.tsx:879; src/components/settings-sync/SettingsOverviewPanel.tsx:96
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | N6 |
  - `src/App.tsx` :: Settings

### Choose whether the Settings page keeps its eyebrow line

- **id:** `call-n7-settings-eyebrow`
- **tier:** `soft`
- **summary:** `Settings & Preferences` as the page title or `App Configuration & Master Preferences` as the eyebrow — which should stay?
- **action:** Reply with one word: `Title` or `Eyebrow` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered N7 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row N7; raised at one-thing-two-names-2026-12-23.md:38; touches src/components/settings-sync/SettingsOverviewPanel.tsx:83, :96
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | N7 |

### Choose the Import/Export spelling

- **id:** `call-n8-import-export`
- **tier:** `soft`
- **summary:** `Import/Export` with no spaces or `Open Import / Export` with spaces — which spelling?
- **action:** Reply with one word: `Tight` or `Spaced`. Then the affected screens follow your answer.
- **done when:** You have answered N8 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row N8; raised at one-thing-two-names-2026-12-23.md:39; touches src/components/hub/HubHeader.tsx:129; src/components/HomeSpeciesScreen.tsx:1026; src/components/settings-sync/SettingsOverviewPanel.tsx:415
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | N8 |
  - `src/components/hub/HubHeader.tsx` :: Import/Export

### Choose one name for the Dashboard tab title

- **id:** `call-n9-species-hub`
- **tier:** `soft`
- **summary:** The Dashboard screen is `Dashboard` in the menu and `Species Hub` in the tab title and screen-reader h1 — which word?
- **action:** Reply with one word: `Dashboard` or `Species Hub` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered N9 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row N9; raised at one-thing-two-names-2026-12-23.md:28; touches src/components/PrimaryNav.tsx:19; src/hooks/workspaceStore/workspaceRoutes.ts:64
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | N9 |
  - `src/components/PrimaryNav.tsx` :: Dashboard

### Choose one name for the memo feature

- **id:** `call-n10-memo`
- **tier:** `soft`
- **summary:** The memo feature is `Memo` in the menu and `Rabbit Memo Pad` on the page — which word?
- **action:** Reply with one word: `Memo` or `Memo Pad` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered N10 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row N10; raised at one-thing-two-names-2026-12-23.md:33; touches src/components/PrimaryNav.tsx:25; src/components/SpeciesMemoScreen.tsx:284
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | N10 |
  - `src/components/PrimaryNav.tsx` :: Memo

### Choose one word for the System Backup section and buttons

- **id:** `call-n11-backup-section`
- **tier:** `soft`
- **summary:** The destination is the `System Backup` section, and the buttons say `Open Backups` — which word?
- **action:** Reply with one word: `Section` or `Button` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered N11 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row N11; raised at one-thing-two-names-2026-12-23.md:50; touches src/components/hub/HubBackupPanel.tsx:197; src/App.tsx:1297; src/components/HomeSpeciesScreen.tsx:459
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | N11 |
  - `src/components/hub/HubBackupPanel.tsx` :: System Backup

### Choose one verb for the Breeding Record door

- **id:** `call-n12-breeding-record`
- **tier:** `soft`
- **summary:** The same door says `View Breeding Record` on Home and `Open Breeding Record` on Dashboard — which verb?
- **action:** Reply with one word: `View` or `Open`. Then the affected screens follow your answer.
- **done when:** You have answered N12 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row N12; raised at one-thing-two-names-2026-12-23.md:89; touches src/components/HomeSpeciesScreen.tsx:809; src/components/speciesDashboard/SpeciesBreedingsBlock.tsx:92
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | N12 |
  - `src/components/home/HomeSpeciesCardAlerts.tsx` :: View Breeding

### Choose one verb for the Tasks door

- **id:** `call-n13-tasks`
- **tier:** `soft`
- **summary:** The same door says `Do Tasks` on Home and `Open Tasks` on Dashboard — which verb?
- **action:** Reply with one word: `Do` or `Open`. Then the affected screens follow your answer.
- **done when:** You have answered N13 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row N13; raised at one-thing-two-names-2026-12-23.md:90; touches src/components/HomeSpeciesScreen.tsx:941, :1267; src/components/speciesDashboard/SpeciesPulseStrip.tsx:128
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | N13 |
  - `src/components/home/HomeSpeciesCardAlerts.tsx` :: Tasks

### Decide where the phone door to the shortcuts dialog belongs

- **id:** `decision-shortcuts-phone-door`
- **tier:** `soft`
- **summary:** At 390 there is no visible control that opens the keyboard shortcuts dialog: the header `Keyboard shortcuts help` button is `hidden sm:inline-flex`, the footer `Shortcuts (?)` button sits in the `hidden md:flex` footer, and Settings lists the shortcuts without a door. Only the `?` key opens it, which a touch-only phone cannot press.
- **action:** Choose where a phone-width door belongs, or say that the `?` key alone stays.
- **done when:** A phone keeper can reach the shortcuts dialog at 390 in the way you chose, or the findings page records that the door stays hidden.
- **note:** Raised by the 2026-12-26 small-dialogs keeper walk, row 3.
- **evidence:**
  - `src/App.tsx` :: hidden sm:inline-flex header-icon-button

## Import/Export hub wording and backup actions

<!-- human-queue-section: calls-import-export -->

Wording and behavior choices for the Import/Export hub and backups.

### Choose the calendar review door wording

- **id:** `call-b1-calendar-review`
- **tier:** `soft`
- **summary:** The calendar review door is `Review a Calendar (.ICS) File` in the hub and `Review a calendar file (.ics)…` in Settings — which spelling and punctuation?
- **action:** Reply with one word: `Hub` or `Settings`. Then the affected screens follow your answer.
- **done when:** You have answered B1 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row B1; raised at one-thing-two-names-2026-12-23.md:56; touches src/components/hub/HubImportsPanel.tsx:923; src/components/settings-sync/CalendarSection.tsx:565
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | B1 |
  - `src/components/hub/HubCalendarImportSection.tsx` :: Review a Calendar (.ICS) File

### Choose whether the Exporters sentence says System Backup

- **id:** `call-b2-exporters-backup`
- **tier:** `soft`
- **summary:** The Exporters sentence says `in Backup` but the heading is `System Backup` — change the sentence to `System Backup` or keep `Backup`?
- **action:** Reply with one word: `Change` or `Keep`. Then the affected screens follow your answer.
- **done when:** You have answered B2 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row B2; raised at one-thing-two-names-2026-12-23.md:49; touches src/components/hub/HubBackupPanel.tsx:197; src/components/importExport/ExportersSection.tsx:123
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | B2 |
  - `src/components/hub/HubBackupPanel.tsx` :: System Backup

### Choose whether the saved backup meta line changes

- **id:** `call-b3-backup-meta`
- **tier:** `soft`
- **summary:** A saved row is titled `Monthly Backup Copy` and its meta line says `Local backup` — change the meta line or keep both?
- **action:** Reply with one word: `Change` or `Keep`. Then the affected screens follow your answer.
- **done when:** You have answered B3 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row B3; raised at one-thing-two-names-2026-12-23.md:52; touches src/domain/backupVault.ts:77; src/components/UnifiedBackupVaultPanel.tsx:402
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | B3 |
  - `src/domain/vaultKindLabels.ts` :: Monthly Backup Copy

### Choose one name for the Litter Records CSV

- **id:** `call-b4-litter-csv`
- **tier:** `soft`
- **summary:** The same CSV is `Litter Records Spreadsheet` as a card and `kindling spreadsheet` in the Handover Pack description — which word?
- **action:** Reply with one word: `Litter` or `Kindling` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered B4 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row B4; raised at one-thing-two-names-2026-12-23.md:55; touches src/domain/exporters/registry.ts:146, :235
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | B4 |
  - `src/domain/exporters/registry/builtinExporterBodies.ts` :: Litter Records Spreadsheet

### Choose one label for the task list print button

- **id:** `call-b5-print-list`
- **tier:** `soft`
- **summary:** The print button is `Print list` on Dashboard and `Print task list` on Tasks — which label?
- **action:** Reply with one word: `Print list` or `Print task list` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered B5 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row B5; raised at one-thing-two-names-2026-12-23.md:58; touches src/components/speciesDashboard/SpeciesTaskListPrintButton.tsx:57; src/components/tasks/TasksPrintButton.tsx:66
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | B5 |
  - `src/components/speciesDashboard/SpeciesTaskListPrintButton.tsx` :: Print list

### Choose one label for the manual backup button

- **id:** `call-b6-manual-backup`
- **tier:** `soft`
- **summary:** The manual backup button is `Save a backup` on the banner and `Save Local Backup Now` in the hub — which label?
- **action:** Reply with one word: `Banner` or `Hub` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered B6 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row B6; raised at one-thing-two-names-2026-12-23.md:57; touches src/App.tsx:1285; src/components/HomeSpeciesScreen.tsx:450; src/components/UnifiedBackupVaultPanel.tsx:362
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | B6 |
  - `src/App.tsx` :: Save a backup

### Choose one name for the stored backup copies

- **id:** `call-b7-stored-copies`
- **tier:** `soft`
- **summary:** The stored copies are called `Local Backups`, `Backup Copies` and `Local Backup Copies` in three places — which name should all use?
- **action:** Reply with one word: `Local Backups`, `Backup Copies`, or `Keep`. Then the affected screens follow your answer.
- **done when:** You have answered B7 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row B7; raised at one-thing-two-names-2026-12-23.md:51; touches src/components/UnifiedBackupVaultPanel.tsx:152, :156-158; src/components/hub/HubHeader.tsx:178-180; src/domain/backupStatus.ts:389
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | B7 |
  - `src/components/UnifiedBackupVaultPanel.tsx` :: Local Backups

### Choose whether the passphrase checkbox is renamed

- **id:** `call-b8-passphrase-checkbox`
- **tier:** `soft`
- **summary:** The checkbox says `Protect exported backups with a passphrase`, but it protects only `.ZIP` and `.JSON` backups — rename it to `Protect .ZIP and .JSON backups with a passphrase` or keep it?
- **action:** Reply with one word: `Rename` or `Keep`. Then the affected screens follow your answer.
- **done when:** You have answered B8 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row B8; raised at IMPORT-HUB-COPY-2026-12-23.md:70; touches src/components/hub/HubBackupPanel.tsx:282, :324-329
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | B8 |
  - `src/components/hub/HubBackupPanel.tsx` :: Protect exported backups with a passphrase

### Choose whether the raw .SQLITE button is renamed

- **id:** `call-b9-raw-sqlite-button`
- **tier:** `soft`
- **summary:** Rename the raw `.SQLITE` button `Download Database` to `Download Raw Database (.SQLITE)` so it matches `raw .SQLITE backup` and `Replace Workspace (.SQLITE)`, or keep it?
- **action:** Reply with one word: `Rename` or `Keep`. Then the affected screens follow your answer.
- **done when:** You have answered B9 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row B9; raised at IMPORT-HUB-LOOK-2026-12-23.md:29; IMPORT-HUB-COPY-2026-12-23.md:69; one-thing-two-names-2026-12-23.md:53-54; touches src/components/hub/HubBackupPanel.tsx:480, :465-478; src/components/importExport/ExportersSection.tsx:122; src/components/hub/HubImportsPanel.tsx:443
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | B9 |
  - `src/components/hub/HubBackupPanel.tsx` :: .SQLITE

### Decide whether the raw .SQLITE download uses a typed passphrase

- **id:** `call-b10-raw-sqlite-passphrase`
- **tier:** `soft`
- **summary:** Should the raw `.SQLITE` download honour a typed passphrase?
- **action:** Reply with one word: `Yes` (encrypt it), `Block` (disable the button while a passphrase is typed), or `No` (keep it unencrypted). Then the affected screens follow your answer.
- **done when:** You have answered B10 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row B10; raised at IMPORT-HUB-LOOK-2026-12-23.md:30; touches src/components/hub/useHubBackupActions.ts:509-529; src/components/hub/HubBackupPanel.tsx:465-480, :324-329
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | B10 |

### Decide whether opening the hub auto-adds the Tidy app data task

- **id:** `call-b11-tidy-auto-add`
- **tier:** `soft`
- **summary:** Should opening the hub auto-add the `Tidy app data` task, or add it only when the keeper presses a button?
- **action:** Reply with one word: `Keep` or `Press`. Then the affected screens follow your answer.
- **done when:** You have answered B11 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row B11; raised at IMPORT-HUB-LOOK-2026-12-23.md:31; touches src/components/hub/TidyPanel.tsx:70-78
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | B11 |
  - `src/components/hub/TidyPanel.tsx` :: Tidy app data

## Settings sections and weight units

<!-- human-queue-section: calls-settings -->

Heading and weight-unit wording choices.

### Choose one heading for Species & Units

- **id:** `call-s1-species-units`
- **tier:** `soft`
- **summary:** Jump link says `Species & Units`, heading says `Species & Pedigree Standards` — which word?
- **action:** Reply with one word: `Link` or `Heading` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered S1 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row S1; raised at one-thing-two-names-2026-12-23.md:39; touches src/components/settings-sync/useSettingsViewDerived.tsx:841; src/components/settings-sync/SpeciesStandardsSection.tsx:75
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | S1 |
  - `src/components/settings-sync/useSettingsViewDerived.tsx` :: Species & Pedigree Standards

### Choose one heading for Appearance

- **id:** `call-s2-appearance`
- **tier:** `soft`
- **summary:** Jump link says `Appearance`, heading says `Appearance & Custom Color Studio` — which word?
- **action:** Reply with one word: `Link` or `Heading` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered S2 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row S2; raised at one-thing-two-names-2026-12-23.md:40; touches src/components/settings-sync/useSettingsViewDerived.tsx:846; src/components/settings-sync/AppearanceSection.tsx:64
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | S2 |
  - `src/components/settings-sync/useSettingsViewDerived.tsx` :: Appearance

### Choose one heading for Calendar & Alarms

- **id:** `call-s3-calendar`
- **tier:** `soft`
- **summary:** Jump link says `Calendar & Alarms`, heading says `Calendar Integration & Task Alarms` — which word?
- **action:** Reply with one word: `Link` or `Heading` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered S3 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row S3; raised at one-thing-two-names-2026-12-23.md:41; touches src/components/settings-sync/useSettingsViewDerived.tsx:851; src/components/settings-sync/CalendarSection.tsx:123
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | S3 |
  - `src/components/settings-sync/useSettingsViewDerived.tsx` :: Calendar Integration & Task Alarms

### Choose one heading for Storage & Photos

- **id:** `call-s4-storage`
- **tier:** `soft`
- **summary:** Jump link says `Storage & Photos`, heading says `Device Storage, Photos & Memory` — which word?
- **action:** Reply with one word: `Link` or `Heading` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered S4 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row S4; raised at one-thing-two-names-2026-12-23.md:42; touches src/components/settings-sync/useSettingsViewDerived.tsx:856; src/components/settings-sync/StorageMemorySection.tsx:72
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | S4 |
  - `src/components/settings-sync/useSettingsViewDerived.tsx` :: Device Storage, Photos & Memory

### Choose one heading for Backup & Shortcuts

- **id:** `call-s5-backup`
- **tier:** `soft`
- **summary:** Jump link says `Backup & Shortcuts`, heading says `Backup, Install & Shortcuts` — which word?
- **action:** Reply with one word: `Link` or `Heading` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered S5 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row S5; raised at one-thing-two-names-2026-12-23.md:43; touches src/components/settings-sync/useSettingsViewDerived.tsx:861; src/components/settings-sync/BackupInstallShortcutsSection.tsx:103; src/components/settings-sync/settingsSyncTypes.tsx:96-117
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | S5 |
  - `src/components/settings-sync/useSettingsViewDerived.tsx` :: backupSectionHeading

### Choose one name for the Pounds & Oz weight unit

- **id:** `call-s6-pounds-oz`
- **tier:** `soft`
- **summary:** `Pounds & Oz` vs `lb + oz` — which word?
- **action:** Reply with one word: `Settings` or `Form` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered S6 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row S6; raised at one-thing-two-names-2026-12-23.md:79; touches src/domain/models/primitives.ts:141; src/components/WeightUnitSelect.tsx:27
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | S6 |
  - `src/domain/models/primitives.ts` :: Pounds & Oz

### Choose one name for the Pounds # Oz weight unit

- **id:** `call-s7-pounds-hash-oz`
- **tier:** `soft`
- **summary:** The weight unit is `Pounds # Oz (7#6)` in Settings and `lb + oz (7#6)` in the form — which word?
- **action:** Reply with one word: `Settings` or `Form` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered S7 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row S7; raised at one-thing-two-names-2026-12-23.md:80; touches src/domain/models/primitives.ts:142; src/components/WeightUnitSelect.tsx:28
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | S7 |
  - `src/domain/models/primitives.ts` :: Pounds # Oz (7#6)

### Choose one name for the Decimal Pounds weight unit

- **id:** `call-s8-decimal-pounds`
- **tier:** `soft`
- **summary:** The weight unit is `Decimal Pounds` in Settings and `lb` in the form — which word?
- **action:** Reply with one word: `Settings` or `Form` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered S8 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row S8; raised at one-thing-two-names-2026-12-23.md:81; touches src/domain/models/primitives.ts:143; src/components/WeightUnitSelect.tsx:29
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | S8 |
  - `src/domain/models/primitives.ts` :: Decimal Pounds

### Choose one name for the Kilograms weight unit

- **id:** `call-s9-kilograms`
- **tier:** `soft`
- **summary:** The weight unit is `Kilograms (Metric)` in Settings and `kg` in the form — which word?
- **action:** Reply with one word: `Settings` or `Form` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered S9 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row S9; raised at one-thing-two-names-2026-12-23.md:82; touches src/domain/models/primitives.ts:144; src/components/WeightUnitSelect.tsx:30
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | S9 |
  - `src/domain/models/primitives.ts` :: Kilograms (Metric)

### Choose one name for the Grams weight unit

- **id:** `call-s10-grams`
- **tier:** `soft`
- **summary:** The weight unit is `Grams (Metric)` in Settings and `g` in the form — which word?
- **action:** Reply with one word: `Settings` or `Form` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered S10 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row S10; raised at one-thing-two-names-2026-12-23.md:83; touches src/domain/models/primitives.ts:145; src/components/WeightUnitSelect.tsx:31
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | S10 |
  - `src/domain/models/primitives.ts` :: Grams (Metric)

## Animal form and animal record wording

<!-- human-queue-section: calls-animal-form -->

Label, word and keyboard choices on the animal form and record.

### Choose one word for the Save and Delete animal buttons

- **id:** `call-a1-save-delete`
- **tier:** `soft`
- **summary:** The form footer says `Save Rabbit` and `Delete Animal` — which word should both use?
- **action:** Reply with one word: `Rabbit` or `Animal` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered A1 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row A1; raised at one-thing-two-names-2026-12-23.md:70; touches src/components/AnimalEditorModal.tsx:2091, :2030
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | A1 |
  - `src/components/animalEditor/useAnimalEditorModalState.ts` :: Save Rabbit

### Choose one label for Registration / GC in the editor

- **id:** `call-a2-registration-editor`
- **tier:** `soft`
- **summary:** The field is `Registration / GC` on the record and `Registration #` in the editor — which word?
- **action:** Reply with one word: `Record` or `Editor` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered A2 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row A2; raised at one-thing-two-names-2026-12-23.md:64; touches src/components/herd/AnimalProfileView.tsx:846; src/components/AnimalEditorModal.tsx:1693
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | A2 |
  - `src/components/herd/AnimalProfileView.tsx` :: Registration / GC

### Choose one label for Registration / GC in Pedigree

- **id:** `call-a3-registration-pedigree`
- **tier:** `soft`
- **summary:** The field is `Registration / GC` on the record and `ARBA Reg` in Pedigree — which word?
- **action:** Reply with one word: `Record` or `Pedigree` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered A3 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row A3; raised at one-thing-two-names-2026-12-23.md:65; touches src/components/herd/AnimalProfileView.tsx:846; src/components/pedigree/PedigreeCanvas.tsx:564
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | A3 |
  - `src/components/herd/AnimalProfileView.tsx` :: Registration / GC

### Choose one phrase for the ARBA number in exporter text

- **id:** `call-a4-registration-exporter`
- **tier:** `soft`
- **summary:** The field is `Registration / GC` on the record and `ARBA number` in the exporter text — which word?
- **action:** Reply with one word: `Record` or `Exporter` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered A4 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row A4; raised at one-thing-two-names-2026-12-23.md:66; touches src/components/herd/AnimalProfileView.tsx:846; src/domain/exporters/registry.ts:815
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | A4 |
  - `src/components/herd/AnimalProfileView.tsx` :: Registration / GC

### Choose one label for Registration / GC on the registry worksheet

- **id:** `call-a5-registration-worksheet`
- **tier:** `soft`
- **summary:** The field is `Registration / GC` on the record and `Reg #` on the registry worksheet — which word?
- **action:** Reply with one word: `Record` or `Worksheet` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered A5 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row A5; raised at one-thing-two-names-2026-12-23.md:67; touches src/components/herd/AnimalProfileView.tsx:846; src/domain/exporters/registry.ts:843-844
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | A5 |
  - `src/components/herd/AnimalProfileView.tsx` :: Registration / GC

### Choose one name for the inbreeding coefficient

- **id:** `call-a6-coi`
- **tier:** `soft`
- **summary:** The coefficient is `Wright COI` on the record and `Inbreeding (COI)` in Pedigree and Breeding Record — which word?
- **action:** Reply with one word: `Wright` or `Inbreeding` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered A6 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row A6; raised at one-thing-two-names-2026-12-23.md:68; touches src/components/herd/AnimalProfileView.tsx:828; src/components/pedigree/PedigreeControlsPanel.tsx:161; src/components/breeding/BreedingLedgerSection.tsx:196
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | A6 |
  - `src/components/herd/AnimalProfileView.tsx` :: Wright COI

### Choose one name for the Weights & Care Journal

- **id:** `call-a7-care-journal`
- **tier:** `soft`
- **summary:** The journal is `Weights & Care Journal` on the record and `Care Log` in the Bench quick-note label — which word?
- **action:** Reply with one word: `Journal` or `Log` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered A7 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row A7; raised at one-thing-two-names-2026-12-23.md:69; touches src/components/herd/HerdCareJournalContent.tsx:241; src/components/BenchScreen.tsx:1251
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | A7 |
  - `src/components/herd/HerdCareJournalContent.tsx` :: Weights & Care Journal

### Decide whether Herd Status and age filter names match

- **id:** `call-a8-herd-status-filter`
- **tier:** `soft`
- **summary:** Herd Status values are `Kit` / `Junior` and age filters are `Kits` / `Juniors` — keep both, or rename one list?
- **action:** Reply with one word: `Status` or `Filter` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered A8 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row A8; raised at one-thing-two-names-2026-12-23.md:74; touches src/components/herd/animalEditorSections/classification.tsx; src/domain/models/helpers.ts:36-44; src/components/HerdScreen.tsx:1501; src/components/herd/herdSelectors.ts:100-104
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | A8 |
  - `src/components/herd/animalEditorSections/classification.tsx` :: Kit

### Choose one name for the formal pedigree print

- **id:** `call-a9-formal-pedigree`
- **tier:** `soft`
- **summary:** The formal pedigree print is `Print or save PDF`, `Export .HTM / Print PDF` and `Formal Pedigree` — which name should all use?
- **action:** Reply with one word: `PDF`, `HTM`, or `Formal` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered A9 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row A9; raised at one-thing-two-names-2026-12-23.md:71; touches src/components/herd/AnimalProfileView.tsx:742; src/components/pedigree/PedigreeControlsPanel.tsx:265; src/domain/exporters/registry.ts:261
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | A9 |
  - `src/components/herd/AnimalProfileView.tsx` :: Print or save PDF

### Choose one name for the Memo Pad note and CSV column

- **id:** `call-a10-memo-notes`
- **tier:** `soft`
- **summary:** `Memo Pad` names the animal note, the Rabbit memo page and the all-species memo; the CSV calls the animal one `Notes` — which word should each use?
- **action:** Reply with one word: `Notes` (rename the animal note to match the CSV), `Memo` (rename the CSV column), or `Keep`. Then the affected screens follow your answer.
- **done when:** You have answered A10 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row A10; raised at DATA-DICTIONARY-2026-12-23.md:253; one-thing-two-names-2026-12-23.md:73; touches src/components/AnimalEditorModal.tsx:1771; src/components/herd/AnimalProfileView.tsx:1451; src/domain/csvExport.ts:145; src/components/SpeciesMemoScreen.tsx:284; src/components/SpeciesEditorModal.tsx:401-402; src/storage/sqliteSchema.ts:36-37
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | A10 |
  - `src/components/AnimalEditorModal.tsx` :: Rabbit Note

### Decide whether the owner/cost/sale block stays first in Tab order

- **id:** `call-a11-owner-block-tab-order`
- **tier:** `soft`
- **summary:** Should the optional owner/cost/sale block stay before the basic fields in Tab order, or move after Breed, Variety, Birth Date and Weight?
- **action:** Reply with one word: `Stay` or `Move`. Then the affected screens follow your answer.
- **done when:** You have answered A11 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row A11; raised at TAB-ORDER-ANIMAL-FORM-2026-12-23.md:106, :81; touches src/components/AnimalEditorModal.tsx:1367-1450
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | A11 |

### Decide whether Enter saves the animal or moves the field

- **id:** `call-a12-enter-key`
- **tier:** `soft`
- **summary:** Should Enter in a single-line field save the animal, or move/dismiss the field?
- **action:** Reply with one word: `Save` or `Move`. Then the affected screens follow your answer.
- **done when:** You have answered A12 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row A12; raised at TAB-ORDER-ANIMAL-FORM-2026-12-23.md:106, :82; touches src/components/AnimalEditorModal.tsx:1203-1207, :1279-1281, :1487-1524; src/components/BreedPicker.tsx:355, :386-397
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | A12 |

### Decide what Escape does on the delete-animal confirm

- **id:** `decision-delete-animal-escape-step`
- **tier:** `soft`
- **summary:** Escape on the Delete Animal confirm step closes the whole editor, not back to the usage list, and Cancel also closes the editor; both return focus to `Edit`. `Keep it` is the only way back to the animal, and it closes the ask.
- **action:** Choose whether Escape on the confirm step goes back to the first delete screen, closes the ask in place, or keeps closing the editor.
- **done when:** Escape on the delete confirm behaves the way you chose, and the findings page records it.
- **note:** Raised by the 2026-12-26 small-dialogs keeper walk, row 5.
- **evidence:**
  - `src/components/animalEditor/useAnimalEditorModalUnits.ts` :: const requestClose = () => {

## Breeding Record and task verbs

<!-- human-queue-section: calls-breeding -->

Wording choices for breeding statuses, task verbs and Breeding Record.

### Choose one name for the confirmed pregnancy status

- **id:** `call-r1-pregnancy-status`
- **tier:** `soft`
- **summary:** The same breeding status is `Pregnancy check / confirmed pregnant` in the form and `Pregnancy check confirmed` in the ledger — which word?
- **action:** Reply with one word: `Form` or `Ledger` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered R1 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row R1; raised at one-thing-two-names-2026-12-23.md:76; touches src/components/breeding/PairingLoggerSection.tsx:418; src/components/breeding/BreedingLedgerSection.tsx:33, :120-123
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | R1 |
  - `src/components/breeding/PairingLoggerSection.tsx` :: Pregnancy check confirmed

### Choose one name for the Missed breeding outcome

- **id:** `call-r2-missed-outcome`
- **tier:** `soft`
- **summary:** The same outcome is `Missed / False` in the task tray and `Missed or slipped` in the ledger — which word?
- **action:** Reply with one word: `Tray` or `Ledger` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered R2 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row R2; raised at one-thing-two-names-2026-12-23.md:77; touches src/components/speciesDashboard/TaskCheckoffTray.tsx:167; src/components/breeding/BreedingLedgerSection.tsx:34, :120-123
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | R2 |
  - `src/components/speciesDashboard/TaskCheckoffTray.tsx` :: Missed or slipped

### Choose one name for the Planned pairing status

- **id:** `call-r3-planned-status`
- **tier:** `soft`
- **summary:** The same status is `Planned pairing` in the form and `Planned` in the filter — which word?
- **action:** Reply with one word: `Form` or `Filter` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered R3 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row R3; raised at one-thing-two-names-2026-12-23.md:75; touches src/components/breeding/PairingLoggerSection.tsx:416; src/components/breeding/BreedingLedgerSection.tsx:120-123; src/domain/models/helpers.ts:614
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | R3 |
  - `src/components/breeding/PairingLoggerSection.tsx` :: Planned pairing

### Choose one phrase for recording a kindling

- **id:** `call-r4-kindling-action`
- **tier:** `soft`
- **summary:** The same action is `Record Kindling` on the task tray and `Record births / counts` in the ledger — which word?
- **action:** Reply with one word: `Tray` or `Ledger` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered R4 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row R4; raised at one-thing-two-names-2026-12-23.md:78; touches src/components/speciesDashboard/TaskCheckoffTray.tsx:157; src/domain/models/speciesPresets.ts:33; src/components/breeding/BreedingLedgerSection.tsx:338
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | R4 |

### Choose one label for starting a breeding

- **id:** `call-r5-start-action`
- **tier:** `soft`
- **summary:** The same action is `Start a breeding` on the record and `Log Rabbit Breeding` in Breeding Record — which word?
- **action:** Reply with one word: `Record` or `Breeding` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered R5 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row R5; raised at one-thing-two-names-2026-12-23.md:72; touches src/components/herd/AnimalProfileView.tsx:998; src/components/breeding/PairingLoggerSection.tsx:553
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | R5 |
  - `src/components/herd/AnimalProfileView.tsx` :: Start a breeding

### Choose one name for the Breeding Record page heading

- **id:** `call-r6-breeding-heading`
- **tier:** `soft`
- **summary:** The same page is `Breeding Record` in the menu and `Rabbit Breeding & Kindling Ledger` in the history heading — which word?
- **action:** Reply with one word: `Record` or `Ledger` (or `Keep`). Then the affected screens follow your answer.
- **done when:** You have answered R6 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row R6; raised at one-thing-two-names-2026-12-23.md:34; touches src/components/PrimaryNav.tsx:22; src/components/breeding/PairingLoggerSection.tsx:210; src/components/breeding/BreedingLedgerSection.tsx:83
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | R6 |
  - `src/components/PrimaryNav.tsx` :: Breeding Record

## E-Legs screen

<!-- human-queue-section: calls-elegs -->

Layout and wording choices on the E-Legs screen.

### Decide whether archived animals get an Archived label in E-Legs

- **id:** `call-l1-archived-label`
- **tier:** `soft`
- **summary:** The E-Legs ledger lists the 282 archived animals with no `Archived` label — add the label, or leave the rows as they are?
- **action:** Reply with one word: `Add` or `Leave`. Then the affected screens follow your answer.
- **done when:** You have answered L1 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row L1; raised at LEGS-WALK-2026-12-23.md:107; touches src/components/ELegsScreen.tsx:420-482 (rows; feed from rows.length at :395)
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | L1 |

### Decide whether the two E-Legs certificate counts match

- **id:** `call-l2-certificate-count`
- **tier:** `soft`
- **summary:** The header counts `1 certificate in the vault` (photos) while the row says `Certificates: none yet` (certificate numbers) — make both count the same thing, or name the two counts differently?
- **action:** Reply with one word: `Same` or `Rename`. Then the affected screens follow your answer.
- **done when:** You have answered L2 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row L2; raised at LEGS-WALK-2026-12-23.md:38; touches src/components/ELegsScreen.tsx:223, :396-397, :479-482
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | L2 |

### Decide whether Back to Home is relabelled or rerouted

- **id:** `call-l3-back-to-home`
- **tier:** `soft`
- **summary:** `Back to Home` lands on Species Hub (`/dashboard/`), not All Species Home (`/`) — relabel it `Back to Hub`, or send it to Home?
- **action:** Reply with one word: `Label` or `Route`. Then the affected screens follow your answer.
- **done when:** You have answered L3 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row L3; raised at LEGS-WALK-2026-12-23.md:37; touches src/components/ELegsScreen.tsx:407; src/components/routes/e-legs.tsx:41
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | L3 |
  - `src/components/ELegsScreen.tsx` :: Back to Home

### Decide what the blank E-Legs certificate state offers next

- **id:** `call-l4-blank-certificate`
- **tier:** `soft`
- **summary:** The blank certificate state gives no next step (Shows is hidden) — give only better words, or add a door to Shows or the Herd record?
- **action:** Reply with one word: `Words` or `Door`. Then the affected screens follow your answer.
- **done when:** You have answered L4 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row L4; raised at LEGS-WALK-2026-12-23.md:39; touches src/components/ELegsScreen.tsx:489-498; src/app/contentPluginManifest.ts (shows, e-legs hidden)
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | L4 |

## Data exports with no screen

<!-- human-queue-section: calls-exports -->

Decisions about data with no screen or CSV column.

### Decide whether the herd CSV gets a Cull_Kind column

- **id:** `call-d1-cull-kind-column`
- **tier:** `soft`
- **summary:** `cullKind` (soft or hard cull) is stored and shown, but the herd CSV has no column for it — add a `Cull_Kind` CSV column, or keep it out of the CSV?
- **action:** Reply with one word: `Add` or `Keep`. Then the affected screens follow your answer.
- **done when:** You have answered D1 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row D1; raised at DATA-DICTIONARY-2026-12-23.md:254; touches src/domain/models/herdRecords.ts:71; src/components/herd/AnimalEditorSections.tsx:808-809; src/components/herd/AnimalProfileView.tsx:609; src/domain/csvExport.ts:137-139, :264-266
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | D1 |
  - `src/domain/models/herdRecords.ts` :: cullKind

### Engine CSV export local-day date slug (closed)

- **id:** `decision-engine-csv-local-day-slug`
- **tier:** `soft`
- **summary:** Closed: the engine CSV exporter now uses the skew-adjusted local calendar day for its default date slug through the clock-skew helpers in `AskKim/offline-pwa-engine` commit `b56b7ce` on `main`. The app still uses the raw local day until alpha.6 is pinned and the app feeds its skew into `setCoreClockSkewMs`.
- **action:** No action needed — closed by `AskKim/offline-pwa-engine` commit `b56b7ce` on `main`.
- **done when:** Met: the engine default `dateSlug` uses the skew-adjusted local day through `nowEpochMs` and `setCoreClockSkewMs`, and a caller-supplied `dateSlug` keeps the `YYYY-MM-DD` filename shape.
- **note:** Closed by `AskKim/offline-pwa-engine` commit `b56b7ce` on `main`. The app still uses the raw local day until alpha.6 is pinned and the app feeds its skew into `setCoreClockSkewMs`. Open gap for Kim from the 2026-12-26 shape 62 locale sweep.
- **evidence:**
  - `packages/engine/src/features/csv-exporter/csvExporter.ts` :: localDateIsoFromDate(new Date())

## Desktop look across the app

<!-- human-queue-section: calls-desktop-look -->

Contrast and control-size choices for desktop widths.

### Decide whether the soft card and chip borders are raised

- **id:** `call-k1-soft-border-contrast`
- **tier:** `soft`
- **summary:** Soft card and chip borders stay under 3:1 (card 1.58, chip 1.28) while interactive controls pass — keep the soft borders or raise the card/chip token?
- **action:** Reply with one word: `Keep` or `Raise`. Then the affected screens follow your answer.
- **done when:** You have answered K1 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row K1; raised at TASKS-WALK-1-2026-12-23.md:223; touches src/index.css:108-116 (--workspace-border token), :281-310 (control-border override comment/rule)
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | K1 |

### Decide whether desktop controls rise to 44 px

- **id:** `call-k2-desktop-control-size`
- **tier:** `soft`
- **summary:** Desktop (pointer-fine, 1280) controls are mostly under 44 px; the 44 px floor is touch-only today — keep the touch-only floor or raise desktop controls to 44 px?
- **action:** Reply with one word: `Keep` or `Raise`. Then the affected screens follow your answer.
- **done when:** You have answered K2 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row K2; raised at TASKS-WALK-1-2026-12-23.md:222; IMPORT-HUB-LOOK-2026-12-23.md:32; LEGS-WALK-2026-12-23.md:103; touches src/index.css:323-352 (@media (hover: none) 44 px floor); top nav, Settings, Dismiss, row Complete/Edit/Delete, hub local-backup buttons, E-Legs Back to Home / Log a leg / Add certificate
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | K2 |

## Prompt, engine and standing checks

<!-- human-queue-section: calls-prompts-engines -->

Choices about prompt claims, standing checks and the engine repo.

### Decide whether the old prompt purge claim or the write path changes

- **id:** `call-e1-prompt-purge-claim`
- **tier:** `soft`
- **summary:** The prompt rule that said to purge `/tmp` and non-essential caches is now the OPFS invariant in GUARDRAILS, while the write path purges `/tmp` only — approve closing the call (Correction), or add a cache purge to the write path (Purge)?
- **action:** Reply with one word: `Correction` or `Purge`. Then the affected screens follow your answer.
- **done when:** You have answered E1 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row E1; raised at PROMPT_CLAIMS_CHECK_2026-12-22.md:15-20; touches docs/agent/rules/GUARDRAILS.md; src/storage/sqliteIdbPersistence.ts:149-177, :210-246; src/storage/webSqliteAdapter.ts:174-176; packages/engine/src/engine/storage/opfsStream.ts:651-668, :708
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | E1 |
  - `docs/agent/rules/GUARDRAILS.md` :: Keep the IndexedDB, OPFS and memory invariants.

### Decide whether verify:audit-budget --build leaves the standing run

- **id:** `call-e2-remove-audit-budget`
- **tier:** `soft`
- **summary:** Accept the proposal to remove `verify:audit-budget -- --build` from the standing run and Merge Train?
- **action:** Reply with one word: `Accept` or `Decline`. Then the affected screens follow your answer.
- **done when:** You have answered E2 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row E2; raised at MOST-EXPENSIVE-STANDING-CHECKS-2026-12-23.md:124-132; touches scripts/gates.json:54; scripts/merge-train.ts:614-615; .github/workflows/ci.yml:406; scripts/verify-sweep-parity.ts
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | E2 |
  - `scripts/gates.json` :: verify:audit-budget -- --build

### Decide whether the engine CONTRIBUTING.md is rewritten or deleted

- **id:** `call-e3-engine-contributing`
- **tier:** `soft`
- **summary:** The engine `CONTRIBUTING.md` points at commands that break in the engine repo — rewrite it to the engine's own scripts, or delete it?
- **action:** Reply with one word: `Rewrite` or `Delete`. Then the affected screens follow your answer.
- **done when:** You have answered E3 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row E3; raised at ENGINE-STRANGER-ROUTE-1-2026-12-22.md:80; touches packages/engine/CONTRIBUTING.md:34, :35, :43, :44, :54, :55, :63
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | E3 |

### Decide whether verify:framework-manifest compares the engine pin

- **id:** `call-e4-engine-pin-check`
- **tier:** `soft`
- **summary:** Should `verify:framework-manifest` also compare the engine submodule commit or pin, or leave the version check as it is?
- **action:** Reply with one word: `Compare` or `Leave`. Then the affected screens follow your answer.
- **done when:** You have answered E4 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row E4; raised at ENGINE-STRANGER-ROUTE-1-2026-12-22.md:81; touches scripts/verify-framework-manifest.ts:230-265; package.json:22; .gitmodules:1-3
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | E4 |
  - `scripts/verify-framework-manifest.ts` :: verify:framework-manifest

### Decide whether two engine commits are tagged or left

- **id:** `call-e5-engine-version-bump`
- **tier:** `soft`
- **summary:** Two engine main commits after tag `v0.1.0-alpha.3` keep the same version string — tag/bump them before A3-5 moves the submodule, or leave them?
- **action:** Reply with one word: `Tag` or `Leave`. Then the affected screens follow your answer.
- **done when:** You have answered E5 with one word, and the affected screens match your answer.
- **note:** OWNER-CALLS-2026-12-23 row E5; raised at ENGINE-STRANGER-ROUTE-1-2026-12-22.md:81; touches packages/engine pin in .gitmodules:1-3; engine main after v0.1.0-alpha.3 (2 commits)
- **evidence:**
  - `docs/agent/state/OWNER-CALLS-2026-12-23.md` :: | E5 |
