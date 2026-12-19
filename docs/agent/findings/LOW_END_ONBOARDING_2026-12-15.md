SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Low-end devices and first-run onboarding — 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

**Post-release — after the V3 tag.** Nothing on this page is for the V3 tag. This is a finding: it records Kim's direction on low-end devices, in her meaning and in her words, said on 2026-12-15. It is not a plan, not a work order and not a promise. Nothing on this page says that any of it is built.

## PART 1 — FOR HUMANS

### Kim's words, 2026-12-15

> 1. On very low-end devices we must do a much better job of onboarding. Get the keeper to install the app, because an installed app gets more memory than the browser will give it, and get them to agree to the low settings.
> 2. We could force the low settings on them, but then they skip the step of understanding what is happening. The point is that we are giving them as much capability as the device allows instead of locking older phones out. So: explain the device check in plain words, recommend the settings, ask for agreement, and never flip them silently.
> 3. A keeper will fear that data they import could be lost because of the low-memory setting. The words must say plainly what the low settings do and do not do, and which features they keep and which they give up.
> 4. Every mention of cold storage is profoundly techie and needs the same plain-words treatment as the device card.
> 5. The story gets much easier once multi-device sync exists in a future release, with at least one sync method and maybe two: an old phone then makes sense as the barn entry device that still reports back. The purpose is to keep old devices in use and out of landfills, so the page carries the purpose as well as the steps.

### Where this was met

Context only: a borrowed compact Android phone, and a device with the app running in Chrome and not installed as an app. No personal details, contact details or real herd data are recorded here.

### The purpose: keep old phones useful

The aim is to keep old devices in use and out of landfills. A phone that can still record a barn's animals is worth keeping. The app should give a keeper as much capability as the device allows, not lock older phones out.

The first-run steps can ask the keeper to install the app and agree to low settings that suit the phone. They should not hide the check or switch the settings silently.

### Plain words for the first opening

- **Onboarding** is the first opening: the short setup that starts a workspace. Say "first setup" or "when you first open the app".
- **Install the app** means add it to the phone's home screen or app list, so it opens as its own app instead of inside a browser tab. An installed app gets more working memory than the browser gives a tab.
- **Working memory** is the short-term space the phone lends the app while it runs. A small phone has less of it, so the app has to ask for less at one time.
- **The device check** looks at what the browser will say about the phone's memory and features, then makes a best guess at the phone's size class. It cannot know everything: some browsers round the memory figure, and some give no figure at all.
- **Say what the check found.** Explain it in plain words, show what it suggests for this phone, and say what it cannot know.
- **Recommend, then ask.** Recommend the low settings that fit the phone. Ask the keeper to agree before the app changes them. Never turn the settings on silently.

### What the low settings do and do not do

A keeper may fear that imported data could be lost because of the low-memory setting. The words must answer that fear directly.

**What they do.** The low settings change three choices to keep the app light on a small phone:

- **Photos:** new photos are saved at a smaller size (Compact photos, up to 960 px on the long edge, instead of 1280 px or 1600 px).
- **Printed pedigrees:** the printed pedigree starts without the animal's photo. The keeper can turn the photo back on in Settings.
- **Family-tree depth:** the default family tree uses 5 generations instead of the longer 6-generation default. The keeper can change it in Settings.

**What they do not do.**

- They do not delete, shorten or rewrite the records you import or already have.
- They do not drop imported fields or family links. If an import file has fields the app cannot map yet, that is a separate import limit and not caused by the low settings.
- They do not stop you keeping the whole herd, its care logs, breedings, shows, notes, weights or photos.
- They do not take away backup, restore or export. On a very small phone, a huge full-photo ZIP can still be too heavy for the browser; the Timestamped Backup (.JSON) is the lighter backup.
- They do not stop you changing the settings later.

**What they keep:** all the record-keeping features and the whole herd, including every animal and every family link.

**What they give up:** some photo detail in new photos, the photo on printed pedigrees as the starting choice, and the longer family-tree default. That is the trade, not a loss of records.

### Plain words for cold storage

"Cold storage" (also called the cold store in the app) is too techie for keeper copy. It is not a fridge and it is not an animal status.

Say what it is: **the app's storage inside this browser for animals you choose to offload and set aside.** The keeper can call them **Offloaded animals**, which is the name already on screen.

- It is a storage place in this browser, not Archive and not a separate herd.
- An animal set aside keeps its full photos and care logs with it, and its family links stay on file.
- The animal leaves the active herd view, and is still on file. **Restore to Active** brings it back.
- Clearing this browser's site data removes offloaded animals. A backup that includes them is the copy to keep.
- Never call it jargon alone ("cold storage", "OPFS", "cold-store bundle"). Name what happened in plain words: "Flint was set aside in this browser. Restore to Active brings Flint back."

### The future picture: old phones as barn entry devices

Once multi-device sync exists in a future release, an old phone makes more sense as the barn entry device that still reports back. Sync means two or more devices share changes, with at least one sync method and maybe two. That is Kim's picture for later, not a promise for now, and it is not built.

## PART 2 — FOR AI / DEVELOPERS

- **Status:** finding only, post-release, after the V3 tag. This page records the owner's direction given in chat on 2026-12-15. It changes no code, copy, route, test, gate, budget, deploy file or work order, and it promises no delivery date or build.
- **Device check and low settings today:** `src/components/DeviceCapabilityCard.tsx` renders the Device Capability card on first run (`src/components/GettingStartedScreen.tsx`), Home (`src/components/HomeSpeciesScreen.tsx`) and Settings (`src/components/settings-sync/StorageMemorySection.tsx`). The classification and recommendation live in `src/domain/deviceCapability.ts`; `buildLowMemorySettingsPatch` sets `imageOptimizationPreset: 'compact'`, lowers `defaultGenerations` above 5 to 5, and turns `includePhotoOnPedigree` off. The Compact preset's 960 px limit is in `src/domain/imageOptimizationSpec.ts`.
- **Current card words to revisit when this direction is picked up:** button `Apply Recommended Low-Memory Settings`, active badge `Low-memory protection active (Compact photos · 3-Gen default)`, and the install and storage notes in `DeviceCapabilityCard.tsx` (`INSTALL_CARD_COPY`, `DESKTOP_INSTALL_STEP`). The badge says `3-Gen default` while `buildLowMemorySettingsPatch` sets `defaultGenerations` to 5; record that mismatch here rather than changing it in this docs-only job.
- **Cold store naming today:** `src/components/ColdStoreModal.tsx` titles the modal `Offloaded animals`; the storage naming rule is in `AskKim/buffy` `GLOSSARY.md` and enforced by `npm run verify:cold-store`; the owner's meaning is in `docs/agent/HELP_DOC_MEANINGS.md` (cold store is storage, not an animal state). The 2026-12-15 cold-store copy state is `docs/agent/state/backup-destination-and-cold-store-2026-12-15.md`.
- **What this page is for:** the durable record of the owner's direction and the plain-words rules for any later onboarding, low-settings and cold-storage copy work. Existing app wording is unchanged by this page.
