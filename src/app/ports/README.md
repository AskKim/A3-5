# `src/app/ports/` — Capability Ports

The boundary a screen may use for store, storage and platform work. Each module is a thin contract: it
declares what a screen may call and re-exports nothing from `src/storage`, so a component never imports
a storage singleton directly. The browser (or native) implementation stays in `src/storage` or
`src/hooks/workspaceStore`; a host shell replaces it without touching a screen.

Adding a port here is what keeps `scripts/ui-storage-coupling-budget.json` empty: `verify:layers`
fails when UI code reaches past a port into storage.

## Ports

| File | Owns |
| --- | --- |
| `backgroundFreezeCoordinator.ts` | Lets the app pause background work when a phone puts it aside, without every screen knowing how. |
| `cloudAppFolderSync.ts` | Hands the app the Google Drive / OneDrive folder-sync capability — keep or mirror its workspace in a folder the owner picks — without the screens importing the storage module that implements it. |
| `databaseLane.ts` | Tells the device card which storage lane the database is on, without the card reaching into the database store. |
| `deviceCapabilityDetector.ts` | Lets a screen ask what this device can handle, without reaching into the phone-specific code itself. |
| `diagnostics.ts` | Collects crashes and error messages in one place that both the screens and the crash screen can reach. |
| `rescueBundle.ts` | Read-only assembly of a Rescue Bundle: gathers the database image, a JSON mirror, rolling safety copies, diagnostics and the storage summary without changing anything in storage. |
| `feedTagOcr.ts` | Lets the app read a feed tag number from a photo, without the screens owning the camera work. |
| `ideasBacklog.tsx` | Lets the ideas screen keep notes on the device, with the saving handled outside the screen. |
| `imageOptimizer.ts` | Lets any photo screen shrink an image before saving, without loading the whole image pipeline itself, and gives photo surfaces the Tier 1 photo-off sentence and current-device tier. |
| `incomingFile.tsx` | The single place the UI listens for files another app handed to Pedigree. |
| `localSyncChannels.ts` | The connection the app uses to tell other open tabs that something has changed. |
| `offThreadWorkerClient.ts` | Lets the app hand heavy work to a background worker, so the screen does not freeze. |
| `oauthRedirect.ts` | The single place the app listens for the sign-in answer the Android wrapper sends back from Chrome Custom Tabs. |
| `opfsStorage.ts` | Lets the app keep archives and backups in the browser file system, where the browser allows it. |
| `p2pLanChannel.ts` | Lets two devices on the same network trade records directly, with no server in between. |
| `passphraseCrypto.ts` | Encrypts and decrypts backups with a passphrase you choose. |
| `pedigreeOcrScanner.ts` | Lets the app read a scanned paper pedigree into records, with the reading kept out of the screens. |
| `photoHydration.ts` | Loads a photo at full size only when it is opened, instead of holding them all in memory. |
| `pwaUpdateManager.ts` | Decides when a new version of the app is applied, and checks for one in the background. |
| `readAloud.ts` | Lets a screen read its visible text aloud with the device's own speech engine, so the browser speech code stays in `src/storage/readAloud.ts` and a component never imports it. |
| `reminders.tsx` | The single place the UI asks for reminders, and the only place the schedule and its delivery meet. |
| `storageProbes.ts` | Checks how much space the browser really allows before the app relies on it. |
| `factoryWipe.ts` | Gives the Settings page and the Storage Stress page the one factory wipe (`@storage/factoryWipe`) and the reload to the landing path, so a component never imports the storage layer and a later placement reuses the same action. |
| `storageStress.ts` | Gives the Admin Storage Stress page its local backup, bytes on disk and device line, and gives Admin Quick Add the open adapter getter, without the pages importing storage code. |
| `adminQuickAddRun.ts` | The Admin Quick Add write path: saves generated `qadd-` animals before their photos and clears only the supplied `qadd-` photo and animal ids, through the Storage Stress adapter shape. |
| `storageProtection.ts` | Asks the browser to keep the app data, notices when you go offline, and tracks whether the app is installed. |
| `vetDocsFolder.ts` | Points the app at your folder of vet documents, and remembers those files are not in the backup. |
| `voiceInput.tsx` | The optional Dictate button for the Memo Pad: uses the browser's own speech recognition, hides itself when the host has none, and carries the Feed Run List sheet so both share one existing lazy chunk. |
| `weatherForecast.ts` | Fetches a short weather forecast only when you let it, and stays quiet while you are offline. |
| `welcomeBackBackups.ts` | Names the backups this browser still holds for the welcome-back door, without importing the storage singleton or inventing a list. |
| `webSqliteMaintenance.ts` | Runs upkeep on the local database, such as compacting it, from outside the screens. |

## Rules

- **Contracts only.** A port declares types and functions; implementations live in `src/storage` or
  `src/hooks/workspaceStore` and are injected through `PlatformBridgeContext`.
- **No storage imports in UI.** `src/components` imports a port, never `src/storage`; the burn-down
  budget (`scripts/ui-storage-coupling-budget.json`) must stay empty.
- **Host-agnostic.** Every port must have a browser implementation and a soft no-op or native path, so
  the same screen runs in the PWA, the Android shell and the tests.

## Verification

`npm run verify:layers` (import direction and the coupling budget), `npm run verify:readmes` (this
README names every port), and `npm test -- src/app` (the port contract tests).
