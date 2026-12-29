SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Offline save and cold reload asked the network for two lazy files

## PART 1 — FOR HUMANS

An offline keeper could not save a breeding. The save awaited a lazy hashed script that was not in
the offline precache, so `Log Rabbit Breeding` asked the network every time the breeding screen was
fresh. A cold reload also asked the network for another lazy hashed app file, `cloudAppFolderSync`.

Both files now sit in the Workbox precache after the first online load, using the same hashed-asset
mechanism as the other lazy screens. They stay lazy-loaded at runtime. The precache grew from 100
to 102 entries and from 4,706,795 B to 4,729,118 B, which is 72,418 B under the 4,801,536 B
ceiling. The ceiling was not changed.

At both 1280×800 and 390×844, a fresh online load followed by Manual Offline Mode saved a breeding
with no requests for either target file and with the message
`Saved Copper Creek Crimson Clover × Copper Creek Firestorm and scheduled 6 tasks on this device only. Not sent.`
The cold reload still made one browser service-worker update request for `/sw.js` (the known
defect 45-3, outside this fix); neither target asset was requested.

## PART 2 — FOR AI / DEVELOPERS

### Cause

The two lazy chunks were excluded from Workbox precaching:

- `src/hooks/workspaceStore/useBreeding.ts:161` awaits `import('./logBreedingActionLazy')` when a
  breeding is saved. The chunk was `assets/logBreedingActionLazy-MFcwNTNj.js`.
- `cloudAppFolderSync` is lazy-loaded app code. The chunk was
  `assets/cloudAppFolderSync-BEChYtdg.js`.

`vite.config.ts` lists hashed assets to exclude from the Workbox `injectManifest` precache in
`globIgnores`. Both lazy asset patterns were in that list:
`'assets/cloudAppFolderSync-*.js'` and `'assets/logBreedingActionLazy-*.js'`. They were therefore
absent from the service-worker precache after the first load. On a fresh screen the dynamic import
had to fetch the script from the network, and the awaited breeding save failed while offline.
The cold reload fetched `cloudAppFolderSync` from the network for the same reason.

### Files

| File | Bytes before | Bytes after | Why |
| --- | ---: | ---: | --- |
| `assets/logBreedingActionLazy-MFcwNTNj.js` | not precached | 6,092 | awaited by the breeding save |
| `assets/cloudAppFolderSync-BEChYtdg.js` | not precached | 16,231 | lazy-loaded app code fetched on boot |

### Fix

In `vite.config.ts`, removed `'assets/cloudAppFolderSync-*.js'` and
`'assets/logBreedingActionLazy-*.js'` from the `globIgnores` list in the Workbox
`injectManifest` precache configuration. The nearby comment now records that both stay in the
precache and remain lazy-loaded. No import, route, test, budget, ceiling, workflow, deploy or
protected path changed. Other lazy screens use the same Workbox hashed-asset precache mechanism.

### Measured precache numbers

Measured from the built `dist/sw.js` after `npm run build`:

| Measure | Before | After | Change |
| --- | ---: | ---: | ---: |
| Precache entries | 100 | 102 | +2 |
| Resolved precache bytes | 4,706,795 B | 4,729,118 B | +22,323 B |
| Resolved KiB | 4,597.0 KiB | 4,618.28 KiB | +21.80 KiB |
| `npm run verify:chunks` precache line | 100 entries / 4,597 KiB | 102 entries / 4,619 KiB | +2 entries / +22 KiB |

The byte ceiling is 4,801,536 B (4,689 KiB). After the change the precache is **72,418 B under**
the ceiling. The entry cap is 133; the precache has 31 entries of headroom. The build still has
103 chunks and 576 static edges. No ceilings or budget file changed.

### Browser proof

Built `dist/` after the edit and served it from a local Node static server on
`http://127.0.0.1:3009`, logging every actual HTTP request. Each viewport used a fresh Chromium
context (Chrome for Testing 161.0.8219.4, headless Playwright): fresh online load, sample herd
setup, wait for the service worker to be ready and controlling, then Manual Offline Mode on via
Development → Runtime & Sync → Connectivity Governor & Clock Causality. The server log was cleared
before each measured step and read after the step.

After the first online load, both contexts had `workbox-precache-v2-http://127.0.0.1:3009/` with
both target files in it (`logBreedingActionLazy-MFcwNTNj.js` and
`cloudAppFolderSync-BEChYtdg.js`), and `navigator.serviceWorker.controller` was true.

| Step (actual server requests) | 1280×800 desktop | 390×844 phone |
| --- | ---: | ---: |
| First online load + sample herd setup | 156 | 156 |
| Turn Manual Offline Mode on | 0 | 0 |
| Cold reload: all requests | 1 — `GET /sw.js` 200 | 1 — `GET /sw.js` 200 |
| Cold reload: target asset requests | 0 | 0 |
| Open Breeding Record, fill parents, click `Log Rabbit Breeding` | 0 | 0 |

The single cold-reload request in each context was `GET /sw.js` (`dest: serviceworker`,
`service-worker: script`), the browser's own service-worker update check (defect 45-3, out of scope
for this fix). There were no requests for either target asset after the first load.

Both widths showed the offline indicator (`Manual Offline — work saved here` on desktop;
`Manual Offline — network held, work saved here.` on phone), enabled the `Log Rabbit Breeding`
button, saved the pairing, and showed the exact message:

> Saved Copper Creek Crimson Clover × Copper Creek Firestorm and scheduled 6 tasks on this device only. Not sent.

The new ledger row was present and there were 0 console errors at both widths.
