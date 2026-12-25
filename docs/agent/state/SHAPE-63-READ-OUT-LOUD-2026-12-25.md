SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 63 — read the engine out loud (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 63 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Read the engine out loud. Done when every sentence that needs a programmer to understand it is listed with a plain replacement." Read-and-write-one-page only: no engine source change, no app change, no new test or check.

**Base used:** `AskKim/A3-5` `origin/main` **`14ba5b97b323d45e60d9330f1628c10e7637d367`** (`14ba5b97b`) on branch `shape63-work`.

**Engine copies read:**
- **Shape 52 baseline:** `AskKim/offline-pwa-engine` **`b0d65fc8cdcb10beeda46da257a0f30b87661b22`** (`b0d65fc8`), the copy shape 52 counted: 539 sentences, 493 text units, 28 files.
- **Current engine `main`:** **`c169fd134e9545969fc58eef957d659212bfaf93`** (`c169fd13`), unpacked with a GitHub codeload tarball into `/tmp/shape63` (225 files, no clone).

## PART 1 — FOR HUMANS

### Short answer

**372 of the 539 keeper-facing sentences need plain words (68.9%).** The other **167** already say what happened and what to do in words a keeper knows.

The full list of 372 is below, sorted by where the keeper meets it: **first run, save, backup, restore, sync**. Each row gives the engine sentence and a plain replacement in project English: what happened, then what to do, in two short sentences or fewer.

`…` in a sentence marks a value the engine fills in at run time (a file name, count, size, version or status). Where the same wording appears in two files, both source occurrences are kept because shape 52 counted both. Repeated wording inside one file is listed once, as shape 52 counted it.

### Verdict: do the worst ones sit on a path a keeper is likely to hit?

**Yes, on first run and on save/sync; the longest code-word errors mostly sit on paths the keeper never sees.**

- **First run is the worst reachable path: 171 of the 372 flagged sentences.** Browser guidance (`browserRuntimeSurfaces.ts`, 101 flagged) and device guidance (`deviceCapabilityTiers.ts`, 30 flagged; `deviceCapabilityProfile.ts`, 40 flagged) feed the Device Capability card on Home and Settings. Shape 52 marks 176 of 219 browser-guidance sentences, 43 of 49 tier sentences and 42 of 45 profile sentences reachable. A keeper opening the app sees lines about WebAssembly, OPFS, WebAPK, Web Share, browser storage, file pickers and `.ZIP`/`.JSON` files.
- **Save has reachable storage warnings.** `storageWatch.ts` (9 flagged) and `crossTabSync.ts` (2) feed `StorageWarningBanner`; `storageWatch` has 6 of 9 sentences reachable. The warning tells a keeper to export a backup but talks about storage, a database and a database driver.
- **Sync is reachable in full on the LAN path.** All 15 `lanWebRtcTransport.ts` sentences are reachable through the Scheduler P2P drawer, and all 15 use WebRTC, DataChannel, SDP, Offer/Answer and LAN words.
- **Restore is partly reachable.** File-size refusals, 4 archive/CSV row refusals, 7 PDF scanner sentences and 2 canvas errors reach keeper screens; 16 of the sanitization rows are flagged, 15 of them never shown.
- **Many harsh errors are never shown.** **256** of the 372 flagged sentences are in files shape 52 marks reachable (some rows in those mixed files are never-shown overrides); **116** are in files shape 52 marks never shown. Those 116 include the deepest jargon in the storage adapters, native/desktop bridges, crypto, portable vault and CSV importer. A keeper does not meet them today, but they ship in the engine and shape 52 counted them as keeper-facing, so they are listed here.

### How each sentence was judged

- **Universe:** the 539 sentences shape 52 counted in 28 files at engine `b0d65fc8`. Sentence split follows shape 52: `.`, `!` or `?` followed by whitespace or end; labels and fragments count as one. Duplicate wording inside one file counts once. Comments/doc blocks, logs/diagnostics, metadata, generated file formats, tests and developer assertions stay out.
- **Flagged:** a keeper would not understand it. It uses programmer jargon, a code word, an error class/name, a file format, or a storage word; or it says something failed or is blocked without a next step. Examples: OPFS, IndexedDB, WebAssembly, SQLite, WebAPK, WebKit, WebRTC, SDP, DataChannel, RGBA, SHA-256, checksum, epoch, VFS, SQLite header, ZIP central directory, CSV payload, JSON mode, WAL/PRAGMA, `init failed`.
- **Not flagged:** plain product names (Chrome, Safari, Firefox, Android, iPhone), ordinary words (tab, browser, Home Screen, backup file), and sentences that already say what happened and what to do without jargon.
- **Plain replacement rule:** what happened, then what to do, in two short sentences or fewer, active voice. No implementation words, no error codes, no file-format names, no storage words, no class names or bridge words.

### Source drift since shape 52

Shape 52 counted engine `b0d65fc8`; current engine `main` is `c169fd13`. The current copy adds new error copy in `crypto.ts`, `portableVault.ts`, `sanitization.ts` and `opfsStream.ts` (vault seal `checksumVersion: 2`, authenticated labels, legacy-vault confirmation, ZIP central-directory errors, OPFS abort errors). Those additions are outside shape 52's 539 and outside the count above. They use the same technical style and would need the same plain treatment if this list is refreshed. Examples from current `main`: `Invalid portable vault envelope: checksum is missing or malformed`; `ZIP archive has no usable central directory.`; `OPFS write was aborted before it could commit; the previous file was kept.`

### Count by keeper path

| Keeper path | Need plain words | Where they sit |
| --- | ---: | --- |
| **First run** | **171** | `primitives/browserRuntimeSurfaces.ts` 101, `primitives/deviceCapabilityProfile.ts` 40, `primitives/deviceCapabilityTiers.ts` 30 |
| **Save** | **68** | `storage/opfsStream.ts` 13, `storage/browserStorageAdapters.ts` 12, `bridge/platformBridge.ts` 11, `storage/resilientStorageAdapter.ts` 10, `storage/storageWatch.ts` 9, `storage/sqliteOpfsVfsAdapter.ts` 5, `storage/nativeBridgeStorageAdapter.ts` 4, `storage/crossTabSync.ts` 2, `storage/sqliteWasmStorageAdapter.ts` 2 |
| **Backup** | **14** | `bridge/platformBridge.ts` 9, `primitives/crypto.ts` 2, `bridge/desktopBridgeAdapter.ts` 2, `primitives/qrCodec.ts` 1 |
| **Restore** | **78** | `primitives/sanitization.ts` 16, `features/qr-scanner/qrScannerBrowser.ts` 9, `features/qr-scanner/qrScanner.ts` 8, `primitives/pdfDocumentExtractor.ts` 8, `storage/resilientStorageAdapter.ts` 8, `codecs/archiveAndCsvUtils.ts` 7, `features/csv-importer/csvImporter.ts` 6, `primitives/crypto.ts` 5, `features/backup-vault/portableVault.ts` 5, `features/csv-importer/csvParser.ts` 4, `utils/canvasUtils.ts` 2 |
| **Sync** | **41** | `features/google-calendar/googleCalendarTransport.ts` 21, `storage/lanWebRtcTransport.ts` 15, `primitives/genericSync.ts` 5 |
| **Total** | **372 of 539** | 28 files; 27 hold at least one flagged sentence |

### The list — sorted by where the keeper meets it

#### First run (171 of 372)

| Engine file | Original sentence | Plain replacement |
| --- | --- | --- |
| `primitives/browserRuntimeSurfaces.ts` | Launch it from the taskbar, Dock or applications list; it opens in a standalone app frame. | Launch it from the taskbar, Dock or app list. It opens in its own window. |
| `primitives/browserRuntimeSurfaces.ts` | Installed Chromium apps get durable origin storage and can hold persistent storage. | Installed apps can keep their saved records on this device. Allow the browser to keep site data when it asks. |
| `primitives/browserRuntimeSurfaces.ts` | Install prompt and a standalone app frame | An Install button that opens the app in its own window. Use it to install the app. |
| `primitives/browserRuntimeSurfaces.ts` | Direct folder access for backup sync | A folder you choose for automatic backup copies. Choose a folder to keep backups up to date. |
| `primitives/browserRuntimeSurfaces.ts` | Full speed: WebAssembly SQLite, OPFS vault, folder backups, share and download exports. | Full speed with fast local saving, a backup folder, sharing and backup files. Use Chrome or Edge for this setup. |
| `primitives/browserRuntimeSurfaces.ts` | Launch it from the Dock; it keeps its own frame and storage. | Launch it from the Dock. It opens in its own window and keeps its own saved data. |
| `primitives/browserRuntimeSurfaces.ts` | Safari has no direct folder picker, so backups download or save through the system dialog. | Safari cannot choose a backup folder. Save backup files through the download dialog instead. |
| `primitives/browserRuntimeSurfaces.ts` | Safari can evict site data under disk pressure; a Dock install plus a recent export is the safety net. | Safari can clear site data when disk space is low. Add the app to the Dock and keep a recent backup file. |
| `primitives/browserRuntimeSurfaces.ts` | OPFS vault and WebAssembly SQLite (Safari 16.4+) | Fast local saving and backup copies in Safari 16.4 or later. Use Safari 16.4 or later for this setup. |
| `primitives/browserRuntimeSurfaces.ts` | Add to Dock gives a standalone frame | Adding it to the Dock opens the app in its own window. Use Add to Dock for a separate window. |
| `primitives/browserRuntimeSurfaces.ts` | No direct folder picker, so no live Backup Sync Folder | Safari cannot choose a backup folder, so automatic folder backups are not available. Save backup files instead. |
| `primitives/browserRuntimeSurfaces.ts` | Eviction risk without a Dock install | Safari may clear saved data if you do not add the app to the Dock. Add it to the Dock before you rely on it. |
| `primitives/browserRuntimeSurfaces.ts` | Full SQLite and vault support; backups move through files rather than a synced folder. | Fast local saving and backup copies work in Safari. Save backup files instead of using a synced folder. |
| `primitives/browserRuntimeSurfaces.ts` | No in-page install on Firefox | Firefox cannot install this app from the page. Use it in a tab or open it in Chrome, Edge or Safari on a Mac. |
| `primitives/browserRuntimeSurfaces.ts` | Firefox does not fire an install prompt and has no manifest install on macOS or Linux. | Firefox does not offer an Install button on macOS or Linux. Open the app in Chrome, Edge or Safari on a Mac to install it. |
| `primitives/browserRuntimeSurfaces.ts` | Use Timestamped Backup (.JSON) or a .ZIP export; Firefox has no folder picker for a sync folder. | Save a backup file in Firefox; it cannot choose a backup folder. Keep that file off this device. |
| `primitives/browserRuntimeSurfaces.ts` | Firefox storage is durable but is cleared with site data, and there is no installed copy to keep it separate. | Firefox keeps data until you clear its site data, and it has no installed copy to protect it. Keep a backup file off this device. |
| `primitives/browserRuntimeSurfaces.ts` | Full WebAssembly SQLite and OPFS support | Full fast local saving and file saving support. Use Firefox for this setup. |
| `primitives/browserRuntimeSurfaces.ts` | No install prompt and no standalone frame (except Windows taskbar pinning) | Firefox does not install the app in its own window, except when you pin it on Windows. Pin it on Windows or use another browser to install. |
| `primitives/browserRuntimeSurfaces.ts` | No File System Access folder picker | Firefox cannot choose a backup folder. Save backup files instead. |
| `primitives/browserRuntimeSurfaces.ts` | No Web Share on desktop | Desktop Firefox cannot share files directly. Download or save the file and share it yourself. |
| `primitives/browserRuntimeSurfaces.ts` | Works fully in a tab; no installed app and no live backup folder. | This runs in a tab, with no install and no automatic backup folder. Save backup files instead. |
| `primitives/browserRuntimeSurfaces.ts` | Tap the install prompt, or menu → Add to Home screen → Install. | Tap Install, or open the menu and choose Add to Home screen → Install. |
| `primitives/browserRuntimeSurfaces.ts` | Launch it from the Home Screen or app drawer; Chrome installs a real Web App (WebAPK), not a bookmark. | Launch it from the Home Screen or app list. Chrome installs an app, not a bookmark. |
| `primitives/browserRuntimeSurfaces.ts` | Android clears site data under storage pressure; an installed Web App is far less likely to lose it. | Android can clear saved data when space is low. Install the app to make data loss less likely. |
| `primitives/browserRuntimeSurfaces.ts` | Keep a .ZIP or .JSON backup | Keep a backup file off this device. Save a copy you can restore later. |
| `primitives/browserRuntimeSurfaces.ts` | An export is the only copy that survives an uninstall or a cleared browser. | A backup file is the only copy that survives an uninstall or cleared browser. Save one regularly. |
| `primitives/browserRuntimeSurfaces.ts` | A WebAPK install plus a persistent-storage grant makes eviction unlikely, though not impossible. | Installing the app and allowing the browser to keep site data makes data loss unlikely, but not impossible. Keep a backup file too. |
| `primitives/browserRuntimeSurfaces.ts` | Real installable Web App with its own icon | An installed app with its own icon. Install it before you rely on it. |
| `primitives/browserRuntimeSurfaces.ts` | Full WebAssembly SQLite and OPFS vault | Full fast local saving and backup copies. Use Chrome for this setup. |
| `primitives/browserRuntimeSurfaces.ts` | No direct folder picker on Android | Chrome on Android cannot choose a backup folder. Save backup files instead. |
| `primitives/browserRuntimeSurfaces.ts` | Storage is lost if the installed app is removed or Chrome data is wiped | Removing the app or clearing Chrome data deletes your records. Keep a backup file off this device. |
| `primitives/browserRuntimeSurfaces.ts` | The best browser path on Android: installable, offline, full database. | Chrome is the best browser on Android. Install the app and use it offline. |
| `primitives/browserRuntimeSurfaces.ts` | Launch it from the Home Screen; Samsung Internet creates a Web App, not a bookmark. | Launch it from the Home Screen. Samsung Internet installs an app, not a bookmark. |
| `primitives/browserRuntimeSurfaces.ts` | Samsung Internet storage is cleared together with the browser’s site data. | Clearing Samsung Internet site data also deletes your records. Keep a backup file off this device. |
| `primitives/browserRuntimeSurfaces.ts` | Installed Samsung Internet apps share the browser’s storage lifecycle. | The installed app's data is tied to Samsung Internet's data. Clearing browser data deletes both; keep a backup file. |
| `primitives/browserRuntimeSurfaces.ts` | Real installable Web App | An installable app. Install it before you rely on it. |
| `primitives/browserRuntimeSurfaces.ts` | Chromium engine with OPFS and WebAssembly | Chrome or Edge with fast local saving and file saving. Use one of them for the full feature set. |
| `primitives/browserRuntimeSurfaces.ts` | Clearing browser data removes the app’s storage | Clearing browser data deletes your saved records. Keep a backup file off this device. |
| `primitives/browserRuntimeSurfaces.ts` | Chrome-equivalent capability with Samsung’s own install flow. | It works like Chrome and uses Samsung Internet's install steps. Install it from Samsung Internet. |
| `primitives/browserRuntimeSurfaces.ts` | Expect a browser-badged shortcut that opens in that browser, not a standalone Web App. | You get a shortcut marked with the browser's icon, not an installed app. Open the app in Chrome to install it properly. |
| `primitives/browserRuntimeSurfaces.ts` | Chrome installs a WebAPK on Android; the other Chromium browsers only add a shortcut. | Chrome installs an app on Android; Edge, Opera and Brave only add a shortcut. Use Chrome to install the app. |
| `primitives/browserRuntimeSurfaces.ts` | Storage lives with that browser’s site data and is cleared with it. | Your records are kept with that browser's site data and deleted with it. Keep a backup file off this device. |
| `primitives/browserRuntimeSurfaces.ts` | Chromium engine: OPFS, WebAssembly SQLite, Web Share | Chrome or Edge with fast local saving, file saving and file sharing. Use Chrome for the full feature set. |
| `primitives/browserRuntimeSurfaces.ts` | Shortcut, not an installable Web App | A shortcut, not an installed app. Open the app in Chrome to install it. |
| `primitives/browserRuntimeSurfaces.ts` | No in-page install prompt | This browser has no Install button. Open the app in Chrome to install it. |
| `primitives/browserRuntimeSurfaces.ts` | Full engine capability, weaker install path than Chrome or Samsung Internet. | The app runs fully, but installing it is less reliable than in Chrome or Samsung Internet. Use Chrome to install it. |
| `primitives/browserRuntimeSurfaces.ts` | The icon opens the site in Firefox; the app’s own Install button cannot appear because Firefox never fires an install prompt. | The icon opens the site in Firefox, so the app cannot show its own Install button. Open the app in Chrome to install it. |
| `primitives/browserRuntimeSurfaces.ts` | Chrome on Android installs a WebAPK with its own launcher entry and settings row. | Chrome installs an app with its own icon and settings entry. Use Chrome to install it. |
| `primitives/browserRuntimeSurfaces.ts` | OPFS and WebAssembly SQLite run in Gecko | Fast local saving and file saving work in Firefox. Use Firefox for this setup. |
| `primitives/browserRuntimeSurfaces.ts` | Firefox may clear site storage under pressure | Firefox may clear saved data when space is low. Keep a backup file off this device. |
| `primitives/browserRuntimeSurfaces.ts` | Works in a tab and installs a Firefox-bound shortcut; the least durable Android path. | This runs in a tab with a Firefox shortcut and is the least reliable Android option. Use Chrome on Android instead. |
| `primitives/browserRuntimeSurfaces.ts` | Safari clears site data for sites it has not seen for about seven days; the installed copy is exempt. | Safari clears data for sites not opened for about seven days; the Home Screen app is exempt. Add it to the Home Screen before you rely on it. |
| `primitives/browserRuntimeSurfaces.ts` | iOS storage is lost if the Home Screen app is deleted or the device is reset. | Deleting the Home Screen app or resetting the device deletes your records. Keep a backup file off this device. |
| `primitives/browserRuntimeSurfaces.ts` | The installed web app has its own storage; a Safari tab does not, and is subject to the seven-day rule. | The Home Screen app keeps its own saved data; a Safari tab does not and can be cleared after seven days. Use the Home Screen app for records. |
| `primitives/browserRuntimeSurfaces.ts` | Installed storage survives the seven-day rule | Installed app data is not cleared after seven days. Add the app to the Home Screen to keep it. |
| `primitives/browserRuntimeSurfaces.ts` | OPFS needs iOS 16.4 or later | On-device file saving needs iOS 16.4 or later. Update iOS or use a newer device. |
| `primitives/browserRuntimeSurfaces.ts` | The best iPhone and iPad path: installed, offline, full SQLite. | The Home Screen app is the best choice on iPhone and iPad. Install it for offline use. |
| `primitives/browserRuntimeSurfaces.ts` | Every iOS browser uses Apple’s WebKit, so switching costs no engine support and gains installability. | All iPhone browsers use Apple's engine. Switch to Safari to install the app. |
| `primitives/browserRuntimeSurfaces.ts` | Storage belongs to that browser’s site data and is subject to the seven-day rule. | Your records belong to that browser's site data and can be cleared after seven days. Use Safari and add the app to the Home Screen. |
| `primitives/browserRuntimeSurfaces.ts` | Same WebKit engine and database support as Safari | It uses the same browser engine as Safari. Use Safari to install the app. |
| `primitives/browserRuntimeSurfaces.ts` | Storage is cleared with that browser’s data and the seven-day rule applies | Clearing that browser's data deletes your records, and data is cleared after seven days. Use Safari to install the app. |
| `primitives/browserRuntimeSurfaces.ts` | A WebView has no install and its storage belongs to the host app. | This embedded view cannot install the app, and its saved data belongs to the other app. Open the app in Chrome instead. |
| `primitives/browserRuntimeSurfaces.ts` | The host app can clear this storage at any time. | The other app can clear your saved data at any time. Open the app in Chrome before you add records. |
| `primitives/browserRuntimeSurfaces.ts` | Runs the app while the host app keeps the page open | Runs only while the other app keeps the page open. Open the app in Chrome for regular use. |
| `primitives/browserRuntimeSurfaces.ts` | The embedding app can clear this storage at any time | The app that opened this view can clear your data at any time. Open the app in Chrome instead. |
| `primitives/browserRuntimeSurfaces.ts` | File pickers and OPFS may be disabled by the host app | The other app may block file selection and file saving. Open the app in Chrome instead. |
| `primitives/browserRuntimeSurfaces.ts` | A preview at best; not a place for records you need to keep. | Use this only to look around. Open the app in Chrome before you add records. |
| `primitives/browserRuntimeSurfaces.ts` | The host app can wipe its browser data, taking the stored records with it. | The other app can clear its browser data and delete your records. Open the app in Chrome instead. |
| `primitives/browserRuntimeSurfaces.ts` | Storage is wiped when the host app clears its cache | Your records are deleted when the other app clears its temporary files. Open the app in Chrome instead. |
| `primitives/browserRuntimeSurfaces.ts` | File downloads and share sheets are often blocked | File downloads and sharing are often blocked here. Open the app in Chrome to save backups. |
| `primitives/browserRuntimeSurfaces.ts` | A preview at best: no install, and the host app can erase the data. | Use this only to look around; you cannot install here and the other app can erase your data. Open the app in Chrome instead. |
| `primitives/browserRuntimeSurfaces.ts` | The native Android app (APK) | The Android app you install from a file. Install it from the release page. |
| `primitives/browserRuntimeSurfaces.ts` | Download the APK from the release page. | Download the Android app file from the release page. Install it when the download finishes. |
| `primitives/browserRuntimeSurfaces.ts` | Allow installing from this source when Android asks. | Allow this app to install when Android asks. Then open the installed app. |
| `primitives/browserRuntimeSurfaces.ts` | Open the app; it uses native storage and printing, with no browser storage limits. | Open the app; it keeps records on the device and prints, without browser limits. Use this app for regular work. |
| `primitives/browserRuntimeSurfaces.ts` | The app mirrors encrypted backups to its own storage, outside any browser. | The app keeps locked backup copies in its its own space, outside the browser. Use it to keep copies safe from browser clearing. |
| `primitives/browserRuntimeSurfaces.ts` | Native app storage is not subject to browser eviction or seven-day rules. | The installed Android app is not affected by browser clearing or seven-day limits. Use the installed app for records. |
| `primitives/browserRuntimeSurfaces.ts` | Native app storage instead of browser storage | The app keeps records itself instead of using the browser. Use the installed Android app. |
| `primitives/browserRuntimeSurfaces.ts` | Native printing and backup vault | Printing and a built-in backup folder inside the app. Use the installed app for both. |
| `primitives/browserRuntimeSurfaces.ts` | Installing from outside the store requires allowing unknown sources | Android must allow installs from outside the store. Allow this source when Android asks. |
| `primitives/browserRuntimeSurfaces.ts` | The most durable Android option: the same React app inside a thin native shell. | The most reliable Android option: the same app inside a small Android wrapper. Install the Android app. |
| `primitives/browserRuntimeSurfaces.ts` | Use the native backup vault | Use the app's built-in backup copies. Save a backup file there regularly. |
| `primitives/browserRuntimeSurfaces.ts` | Native backups are stored outside browser storage and survive a browser data wipe. | Backups made in the Android app stay outside the browser and survive browser clearing. Use the Android app for backups. |
| `primitives/browserRuntimeSurfaces.ts` | Persistence is routed through the native shell, not web storage. | The Android app saves records itself instead of using the browser. Use the installed app. |
| `primitives/browserRuntimeSurfaces.ts` | Native storage, printing and hardware back button | The app saves records, prints and supports the phone's Back button. Use the installed Android app. |
| `primitives/browserRuntimeSurfaces.ts` | The packaged app; no browser storage rules apply. | The installed Android app does not follow browser limits. Use it for regular work. |
| `primitives/browserRuntimeSurfaces.ts` | Keep a Timestamped Backup (.JSON) | Keep a dated backup file off this device. Save a new backup after important changes. |
| `primitives/browserRuntimeSurfaces.ts` | If a feature misbehaves, the JSON backup restores the whole dataset. | If something goes wrong, a full backup file restores all your records. Save one regularly. |
| `primitives/browserRuntimeSurfaces.ts` | Storage behaviour could not be confirmed for this browser. | The app could not check how this browser keeps data. Open the app in Chrome, Edge, Safari or Firefox. |
| `primitives/browserRuntimeSurfaces.ts` | The browser and platform could not be read from its user agent | The app could not tell which browser or device this is. Open the app in a mainstream browser and check again. |
| `primitives/browserRuntimeSurfaces.ts` | Some features may be unavailable without warning | Some features may not work. Open the app in a mainstream browser. |
| `primitives/browserRuntimeSurfaces.ts` | Every browser on iPhone runs Apple’s WebKit engine, so the engine and its storage rules are the same everywhere; only Safari can add the app to the Home Screen. | Every browser on iPhone uses Apple's engine, so data rules are the same everywhere. Only Safari can add the app to the Home Screen. |
| `primitives/browserRuntimeSurfaces.ts` | Every browser on iPad runs Apple’s WebKit engine, so the engine and its storage rules are the same everywhere; only Safari can add the app to the Home Screen. | Every browser on iPad uses Apple's engine, so data rules are the same everywhere. Only Safari can add the app to the Home Screen. |
| `primitives/browserRuntimeSurfaces.ts` | On a Mac, Chrome and Edge install an app, and Safari 17 or later adds it to the Dock; only the Chromium browsers offer a direct folder picker. | On a Mac, Chrome and Edge install an app, and Safari 17 or later adds it to the Dock. Only Chrome and Edge can choose a backup folder. |
| `primitives/browserRuntimeSurfaces.ts` | On Linux, the Chromium browsers install a standalone app; Firefox runs it in a tab with no install flow. | On Linux, Chrome and Edge install an app; Firefox runs it in a tab with no install option. Use Chrome or Edge to install it. |
| `primitives/browserRuntimeSurfaces.ts` | On ChromeOS, the installed Chrome app is the strongest path and gets a standalone frame. | On ChromeOS, the installed Chrome app is the best choice and opens in its own window. Install it from Chrome. |
| `primitives/browserRuntimeSurfaces.ts` | IndexedDB JSON storage (WebAssembly SQLite unavailable) | Saved records stay in the browser, and the faster mode is unavailable. Use Chrome or Edge for full speed. |
| `primitives/browserRuntimeSurfaces.ts` | SQLite database in WebAssembly | Fast local saving. Keep the app installed and allow the browser to keep site data. |
| `primitives/browserRuntimeSurfaces.ts` | Rolling Backup Copies inside IndexedDB | Automatic backup copies stay in the browser. Save backup files off this device too. |
| `primitives/browserRuntimeSurfaces.ts` | OPFS on-device Backup Copies | Automatic backup copies in file saving on this device. Save backup files off this device too. |
| `primitives/deviceCapabilityTiers.ts` | 1 GB of memory (RAM) or less · older or very small phones and tablets (for example, Fire 7, or an older Android or iPad with 1 GB). | This covers devices with 1 GB of memory or less, such as Fire 7 or an older Android or iPad. Keep records under about 1,000 and save backup files often. |
| `primitives/deviceCapabilityTiers.ts` | The browser gives the app about 50–100 MB of working memory. | The browser has about 50–100 MB of memory for the app. Keep records under about 1,000. |
| `primitives/deviceCapabilityTiers.ts` | This device is below the minimum memory the app expects. | This device has less memory than the app needs. Keep records under about 1,000. |
| `primitives/deviceCapabilityTiers.ts` | Connect a Backup Sync Folder or export a backup file before large imports. | Connect a backup folder or save a backup file before you import a lot of records. |
| `primitives/deviceCapabilityTiers.ts` | 2–3 GB of memory (RAM) · lower-cost or older phones and tablets (for example, Galaxy S7/J-series, iPhone 6, Fire HD 8/10, Galaxy Tab A7 Lite, iPad 6th Gen). | This covers devices with 2–3 GB of memory, such as Galaxy S7, iPhone 6 or iPad 6th Gen. Keep records under about 3,000. |
| `primitives/deviceCapabilityTiers.ts` | The browser gives the app about 150–250 MB of working memory. | The browser has about 150–250 MB of memory for the app. Keep records under about 3,000. |
| `primitives/deviceCapabilityTiers.ts` | This phone has less working memory. | This phone has less memory for the app. Keep records under about 3,000 and choose Compact photos. |
| `primitives/deviceCapabilityTiers.ts` | Keep local records under about 3,000, choose Compact photos, and keep a Backup Sync Folder or a backup file saved away from this phone up to date. | Keep records under about 3,000, choose Compact photos, and keep a backup file off this phone. |
| `primitives/deviceCapabilityTiers.ts` | 4 GB of memory (RAM) · everyday phones and mid-range tablets (for example, Galaxy A10–A20, iPhone 7/8/SE 2, Galaxy Tab A8/A9, iPad 9th Gen). | This covers devices with 4 GB of memory, such as Galaxy A10–A20 or iPhone 7/8/SE 2. Keep records under about 10,000. |
| `primitives/deviceCapabilityTiers.ts` | Tier 4 · Newer phone or tablet | Newer phone or tablet. Keep records under about 25,000. |
| `primitives/deviceCapabilityTiers.ts` | 6–8 GB or more memory (RAM) · newer phones and high-end tablets (for example, Galaxy S20+/A15+, iPhone 11+, Galaxy Tab S8/S9, iPad Air/Pro M-series). | This covers newer phones and high-end tablets with 6–8 GB or more memory, such as iPhone 11+ or Galaxy Tab S8. Keep records under about 25,000. |
| `primitives/deviceCapabilityTiers.ts` | The browser gives the app plenty of working memory and can resize photos quickly. | The browser has plenty of memory for the app and resizes photos quickly. You can keep larger sets of records and photos. |
| `primitives/deviceCapabilityTiers.ts` | 8–16 GB or more memory (RAM) · Windows, Mac, Linux and Chromebook computers with desktop-class processors. | This covers Windows, Mac, Linux and Chromebook computers with 8–16 GB or more memory. Keep large record sets and full photo backups here. |
| `primitives/deviceCapabilityTiers.ts` | Tier 1 · Very small phone | Very small phone. Keep records under about 1,000 and save backup files often. |
| `primitives/deviceCapabilityTiers.ts` | Large .ZIP imports, restoring a whole database, or high-resolution photos can freeze or close the tab. | Large backup imports, a full restore or high-resolution photos can freeze or close the tab. Keep imports small and save backups first. |
| `primitives/deviceCapabilityTiers.ts` | Tier 2 · Everyday phone | Everyday phone. Keep records under about 3,000 and save backup files regularly. |
| `primitives/deviceCapabilityTiers.ts` | Tier 3 · Main phone or tablet | Main phone or tablet. Keep records under about 10,000 and save backup files regularly. |
| `primitives/deviceCapabilityTiers.ts` | The browser gives the app about 500 MB of working memory; steady performance for daily offline records and linked data. | The browser has about 500 MB of memory for the app. Keep records under about 10,000 for steady daily use. |
| `primitives/deviceCapabilityTiers.ts` | Multi-level linked records and compressed photos run reliably; large .ZIP imports may pause briefly. | Multi-level linked records and smaller photos run well; large backup imports may pause briefly. Import in smaller groups. |
| `primitives/deviceCapabilityTiers.ts` | Large offline databases, linked records and compressed photo galleries run smoothly. | Large record sets, linked records and smaller photos run smoothly. Keep your records in this app. |
| `primitives/deviceCapabilityTiers.ts` | Tier 5 · Desktop or laptop | Desktop or laptop. Keep full photo backups and large record sets here. |
| `primitives/deviceCapabilityTiers.ts` | Large record collections, full photo backups, and bulk .ZIP imports. | Large record collections, full photo backups and bulk backup imports. Use this computer for big backups. |
| `primitives/deviceCapabilityTiers.ts` | This computer has plenty of room for large imports, full photo backups and deep linked records. | This computer can handle large imports, full photo backups and many linked records. Use it for bulk work. |
| `primitives/deviceCapabilityTiers.ts` | ~… GB browser RAM | Browser memory: about … GB. Use this number to check your device memory. |
| `primitives/deviceCapabilityTiers.ts` | … CPU threads | Processor threads: …. More threads help the app run faster. |
| `primitives/deviceCapabilityTiers.ts` | … MB JS heap limit | App memory limit: … MB. Keep records and photos under the device limit. |
| `primitives/deviceCapabilityTiers.ts` | Local database size (… records) exceeds this … device's ~…-record comfort limit. | This device is holding more records than it handles well. Remove records or keep fewer photos. |
| `primitives/deviceCapabilityTiers.ts` | Enable Compact media, minimize embedded attachment images, and keep recent backups exported. | Turn on Compact photos and reduce attachment images. Keep a recent backup file. |
| `primitives/deviceCapabilityTiers.ts` | Local database (… / ~… recommended records) is approaching this device's memory ceiling (…%). | You are close to the number of records this device handles well. Remove records or turn on Compact photos. |
| `primitives/deviceCapabilityTiers.ts` | Compact photo optimization is recommended. | Turn on Compact photos. Save a backup file before you add more records. |
| `primitives/deviceCapabilityProfile.ts` | WebAssembly SQLite Engine | Fast local saving. Keep the app installed and allow the browser to keep site data. |
| `primitives/deviceCapabilityProfile.ts` | WebAssembly is disabled or unsupported in this browser environment. | This browser cannot use the fast local saving mode. Use a newer browser or keep the app installed. |
| `primitives/deviceCapabilityProfile.ts` | Running safely in IndexedDB JSON mode; use Timestamped Backup (.JSON). | The app is using the slower browser mode. Save a dated backup file regularly. |
| `primitives/deviceCapabilityProfile.ts` | WebAssembly is blocked, so the database runs in the slower IndexedDB JSON mode. | This browser blocks fast local saving, so the app uses the slower browser mode. Save backup files regularly. |
| `primitives/deviceCapabilityProfile.ts` | Background Archive Worker | Background file processing. Keep the app in the foreground while it works. |
| `primitives/deviceCapabilityProfile.ts` | Background module Web Workers are unavailable or blocked here. | This browser cannot process files in the background. Keep this tab open while files are prepared. |
| `primitives/deviceCapabilityProfile.ts` | Processing archives asynchronously on the main browser tab thread. | Files are processed in this tab in the background. Keep this tab open until the work finishes. |
| `primitives/deviceCapabilityProfile.ts` | Background archive workers are disabled, so .ZIP exports run in the page tab. | Background file processing is off, so backup files are built in this tab. Keep this tab open until the backup finishes. |
| `primitives/deviceCapabilityProfile.ts` | OPFS On-Device Vault | Saving files on this device. Keep the app installed and allow the browser to keep site data. |
| `primitives/deviceCapabilityProfile.ts` | Origin Private File System storage is unsupported in this browser version. | This browser cannot save files on this device. Use a newer browser or save backup files. |
| `primitives/deviceCapabilityProfile.ts` | Keeping rolling fallback Backup Copies in IndexedDB instead. | Automatic backup copies stay in the browser instead. Save backup files off this device too. |
| `primitives/deviceCapabilityProfile.ts` | OPFS unavailable, so rolling Backup Copies stay in IndexedDB. | Saving files on this device is unavailable, so automatic backup copies stay in the browser. Save backup files off this device too. |
| `primitives/deviceCapabilityProfile.ts` | Direct Local Folder Picker | Backup folder choice. Choose a folder for automatic backups. |
| `primitives/deviceCapabilityProfile.ts` | Direct folder access (showDirectoryPicker) is unsupported in this browser. | This browser cannot choose a backup folder. Save backup files instead. |
| `primitives/deviceCapabilityProfile.ts` | Use Share / Export Worker Delta and Timestamped Backup (.JSON) files instead. | Use a shared folder or save a dated backup file instead. Keep the file off this device. |
| `primitives/deviceCapabilityProfile.ts` | No direct folder picker, so a Backup Sync Folder cannot be connected here. | This browser cannot choose a backup folder, so automatic folder backups cannot be used here. Save backup files instead. |
| `primitives/deviceCapabilityProfile.ts` | Persistent Storage Lock | Protection from browser data clearing. Allow the browser to keep site data when asked. |
| `primitives/deviceCapabilityProfile.ts` | Manual persistent storage locking is not exposed by this browser. | This browser decides when to clear saved data. Keep backup files off this device. |
| `primitives/deviceCapabilityProfile.ts` | Storage eviction protection is managed automatically by your browser/OS. | The browser clears saved data on its own when space is low. Keep backup files off this device. |
| `primitives/deviceCapabilityProfile.ts` | Persistent-storage locking is not offered, so the browser may clear data under pressure. | This browser may clear saved data when space is low. Keep backup files off this device. |
| `primitives/deviceCapabilityProfile.ts` | Programmatic clipboard access is blocked or unsupported in this context. | The app cannot copy text for you here. Select the text and copy it yourself. |
| `primitives/deviceCapabilityProfile.ts` | Download the text/Markdown report file or copy from the inline text box. | Download the report file or copy the text from the box. Either copy works for your records. |
| `primitives/deviceCapabilityProfile.ts` | Native Share Sheet (Files) | File sharing from the device. Use the Share button to send backup files. |
| `primitives/deviceCapabilityProfile.ts` | Native file sharing is unavailable on this browser. | This browser cannot share files directly. Download the file and share it yourself. |
| `primitives/deviceCapabilityProfile.ts` | No native file share sheet; exports download as files instead. | This browser has no Share button for files; backup files download instead. Find the file in your Downloads folder. |
| `primitives/deviceCapabilityProfile.ts` | WebP Photo Compression | Making photos smaller. The app reduces photo size to save space. |
| `primitives/deviceCapabilityProfile.ts` | Canvas WebP encoding is unavailable on this browser version. | This browser cannot make smaller pictures. Photos are saved as standard pictures instead. |
| `primitives/deviceCapabilityProfile.ts` | Automatically compressing photos to compatible JPEG format. | Photos are saved as standard pictures to save space. Keep photos small with Compact photos. |
| `primitives/deviceCapabilityProfile.ts` | Older iOS version (iOS …) with tighter WebKit limits | This iOS version is older and has tighter browser limits. Update iOS if you can, and keep backup files. |
| `primitives/deviceCapabilityProfile.ts` | Older Safari engine (Safari …) | This Safari version is older. Update Safari if you can, and keep backup files. |
| `primitives/deviceCapabilityProfile.ts` | Older Chromium-based browser (v…) | This browser version is older. Update your browser if you can, and keep backup files. |
| `primitives/deviceCapabilityProfile.ts` | Older Firefox version (v…) | This Firefox version is older. Update Firefox if you can, and keep backup files. |
| `primitives/deviceCapabilityProfile.ts` | Older Android WebView/OS (Android …) | This Android version is older. Update Android if you can, and keep backup files. |
| `primitives/deviceCapabilityProfile.ts` | You appear to be on a lower-memory (Tier 1) device with an older browser version, so building a compressed .ZIP photo archive may run out of memory and close the tab. | This is a low-memory device with an older browser, so making a photo backup may run out of memory and close the tab. Save a smaller backup file instead. |
| `primitives/deviceCapabilityProfile.ts` | This Tier 1 device has very limited memory (≤1 GB RAM), so building a compressed .ZIP archive with photos may exhaust tab memory. | This device has very little memory, so making a photo backup may run out of memory. Save a smaller backup file instead. |
| `primitives/deviceCapabilityProfile.ts` | You appear to be using an older browser version, where building large compressed .ZIP photo archives is more likely to run out of memory. | This browser is older, so making a large photo backup is more likely to run out of memory. Save a smaller backup file instead. |
| `primitives/deviceCapabilityProfile.ts` | Background archive Workers are unavailable in this browser, so .ZIP compression runs inside the main page tab and may struggle on large photo sets. | Background file processing is unavailable, so backup files are built in this tab and may struggle with many photos. Save backups in smaller groups. |
| `primitives/deviceCapabilityProfile.ts` | Timestamped Backup (.JSON) | Dated backup file. Save one regularly. |
| `primitives/deviceCapabilityProfile.ts` | Your device or browser may have limited memory for building large compressed .ZIP files. | This device may not have enough memory to make a large backup file. Save a smaller backup file instead. |
| `primitives/deviceCapabilityProfile.ts` | You can still try creating the .ZIP archive below. | You can still try making the backup file below. If it fails or reloads the page, use the smaller backup option. |

#### First run — all 372 plain rewrites (2026-12-25)

All 171 rows of the First run list, all 68 rows of the Save list, all 14 rows of the Backup list, all 78 rows of the Restore list and all 41 rows of the Sync list above, in table order. The old lines stay unchanged above. Each rewrite uses common words, active voice and one action per sentence, and keeps the same meaning as the old line.

| Engine file | Original sentence | Plain rewrite (2026-12-25) |
| --- | --- | --- |
| `primitives/browserRuntimeSurfaces.ts` | Launch it from the taskbar, Dock or applications list; it opens in a standalone app frame. | Open the app from the taskbar, Dock or app list. It opens in its own window. |
| `primitives/browserRuntimeSurfaces.ts` | Installed Chromium apps get durable origin storage and can hold persistent storage. | An installed app keeps its saved records on this device. Allow the browser to keep site data when it asks. |
| `primitives/browserRuntimeSurfaces.ts` | Install prompt and a standalone app frame | An Install button and its own app window. Tap Install to open the app in its own window. |
| `primitives/browserRuntimeSurfaces.ts` | Direct folder access for backup sync | A folder you pick for automatic backup copies. Pick a folder to keep backup copies up to date. |
| `primitives/browserRuntimeSurfaces.ts` | Full speed: WebAssembly SQLite, OPFS vault, folder backups, share and download exports. | Full speed with fast local saving, backup copies in a folder, sharing and backup files. Use Chrome or Edge for this setup. |
| `primitives/browserRuntimeSurfaces.ts` | Launch it from the Dock; it keeps its own frame and storage. | Open it from the Dock. It keeps its own window and its own saved data. |
| `primitives/browserRuntimeSurfaces.ts` | Safari has no direct folder picker, so backups download or save through the system dialog. | Safari cannot pick a backup folder. Backups download or save through the system dialog. |
| `primitives/browserRuntimeSurfaces.ts` | Safari can evict site data under disk pressure; a Dock install plus a recent export is the safety net. | Safari can clear site data when disk space is low. Install the app to the Dock and keep a recent backup copy. |
| `primitives/browserRuntimeSurfaces.ts` | OPFS vault and WebAssembly SQLite (Safari 16.4+) | Fast local saving and backup copies in Safari 16.4 or later. Use Safari 16.4 or later for this setup. |
| `primitives/browserRuntimeSurfaces.ts` | Add to Dock gives a standalone frame | Add to Dock opens the app in its own window. Use Add to Dock to get a separate window. |
| `primitives/browserRuntimeSurfaces.ts` | No direct folder picker, so no live Backup Sync Folder | Safari cannot pick a backup folder, so a live Backup Sync Folder is not available. Save backup files instead. |
| `primitives/browserRuntimeSurfaces.ts` | Eviction risk without a Dock install | Safari may clear saved data if you do not add the app to the Dock. Add it to the Dock before you rely on it. |
| `primitives/browserRuntimeSurfaces.ts` | Full SQLite and vault support; backups move through files rather than a synced folder. | Fast local saving and backup copies work in Safari. Move backups through files instead of a synced folder. |
| `primitives/browserRuntimeSurfaces.ts` | No in-page install on Firefox | Firefox cannot install the app from the page. Use it in a tab, or open it in Chrome, Edge or Safari on a Mac. |
| `primitives/browserRuntimeSurfaces.ts` | Firefox does not fire an install prompt and has no manifest install on macOS or Linux. | Firefox does not show an Install button on macOS or Linux. Open the app in Chrome, Edge or Safari on a Mac to install it. |
| `primitives/browserRuntimeSurfaces.ts` | Use Timestamped Backup (.JSON) or a .ZIP export; Firefox has no folder picker for a sync folder. | Save a dated backup file or a .ZIP export in Firefox; it cannot pick a sync folder. Keep that file off this device. |
| `primitives/browserRuntimeSurfaces.ts` | Firefox storage is durable but is cleared with site data, and there is no installed copy to keep it separate. | Firefox keeps data until you clear its site data, and it has no installed app to keep data separate. Keep a backup file off this device. |
| `primitives/browserRuntimeSurfaces.ts` | Full WebAssembly SQLite and OPFS support | Fast local saving and file saving work fully. Use Firefox for this setup. |
| `primitives/browserRuntimeSurfaces.ts` | No install prompt and no standalone frame (except Windows taskbar pinning) | Firefox does not show an Install button or open in its own window, except when you pin it on Windows. Pin it on Windows, or use another browser to install. |
| `primitives/browserRuntimeSurfaces.ts` | No File System Access folder picker | Firefox cannot pick a backup folder. Save backup files instead. |
| `primitives/browserRuntimeSurfaces.ts` | No Web Share on desktop | Desktop Firefox cannot share files directly. Download the file and share it yourself. |
| `primitives/browserRuntimeSurfaces.ts` | Works fully in a tab; no installed app and no live backup folder. | Firefox runs the app fully in a tab, with no installed app and no live backup folder. Save backup files instead. |
| `primitives/browserRuntimeSurfaces.ts` | Tap the install prompt, or menu → Add to Home screen → Install. | Tap Install. Or open the menu, choose Add to Home screen, then choose Install. |
| `primitives/browserRuntimeSurfaces.ts` | Launch it from the Home Screen or app drawer; Chrome installs a real Web App (WebAPK), not a bookmark. | Open the app from the Home Screen or app list. Chrome installs an app, not just a bookmark. |
| `primitives/browserRuntimeSurfaces.ts` | Android clears site data under storage pressure; an installed Web App is far less likely to lose it. | Android can clear saved data when space is low. Install the app to make data loss less likely. |
| `primitives/browserRuntimeSurfaces.ts` | Keep a .ZIP or .JSON backup | Keep a backup file off this device. Save a copy you can restore later. |
| `primitives/browserRuntimeSurfaces.ts` | An export is the only copy that survives an uninstall or a cleared browser. | A backup file is the only copy that survives an uninstall or a cleared browser. Save a new backup file often. |
| `primitives/browserRuntimeSurfaces.ts` | A WebAPK install plus a persistent-storage grant makes eviction unlikely, though not impossible. | An installed app with site data kept by the browser makes data loss unlikely, but not impossible. Keep a backup file too. |
| `primitives/browserRuntimeSurfaces.ts` | Real installable Web App with its own icon | An installed app with its own icon. Install it before you depend on it. |
| `primitives/browserRuntimeSurfaces.ts` | Full WebAssembly SQLite and OPFS vault | Fast local saving and backup copies work fully. Use Chrome for this setup. |
| `primitives/browserRuntimeSurfaces.ts` | No direct folder picker on Android | Chrome on Android cannot pick a backup folder. Save backup files instead. |
| `primitives/browserRuntimeSurfaces.ts` | Storage is lost if the installed app is removed or Chrome data is wiped | Removing the app or clearing Chrome data deletes your records. Keep a backup file off this device. |
| `primitives/browserRuntimeSurfaces.ts` | The best browser path on Android: installable, offline, full database. | Chrome is the best browser on Android. Install the app and use it offline. |
| `primitives/browserRuntimeSurfaces.ts` | Launch it from the Home Screen; Samsung Internet creates a Web App, not a bookmark. | Open the app from the Home Screen. Samsung Internet installs an app, not just a bookmark. |
| `primitives/browserRuntimeSurfaces.ts` | Samsung Internet storage is cleared together with the browser’s site data. | Clearing Samsung Internet site data also deletes your records. Keep a backup file off this device. |
| `primitives/browserRuntimeSurfaces.ts` | Installed Samsung Internet apps share the browser’s storage lifecycle. | The installed app keeps its data with Samsung Internet data. Clearing browser data deletes both, so keep a backup file. |
| `primitives/browserRuntimeSurfaces.ts` | Real installable Web App | An app you can install. Install it before you depend on it. |
| `primitives/browserRuntimeSurfaces.ts` | Chromium engine with OPFS and WebAssembly | Chrome or Edge with fast local saving and file saving. Use one of them for all features. |
| `primitives/browserRuntimeSurfaces.ts` | Clearing browser data removes the app’s storage | Clearing browser data deletes the app's saved records. Keep a backup file off this device. |
| `primitives/browserRuntimeSurfaces.ts` | Chrome-equivalent capability with Samsung’s own install flow. | It works like Chrome and uses Samsung Internet's install steps. Install it from Samsung Internet. |
| `primitives/browserRuntimeSurfaces.ts` | Expect a browser-badged shortcut that opens in that browser, not a standalone Web App. | You get a shortcut with the browser's icon, not an installed app. Open the app in Chrome to install it properly. |
| `primitives/browserRuntimeSurfaces.ts` | Chrome installs a WebAPK on Android; the other Chromium browsers only add a shortcut. | Chrome installs an app on Android. Edge, Opera and Brave only add a shortcut. Use Chrome to install the app. |
| `primitives/browserRuntimeSurfaces.ts` | Storage lives with that browser’s site data and is cleared with it. | Your records are kept with that browser's site data and deleted with it. Keep a backup file off this device. |
| `primitives/browserRuntimeSurfaces.ts` | Chromium engine: OPFS, WebAssembly SQLite, Web Share | Chrome or Edge with fast local saving, file saving and file sharing. Use Chrome for all features. |
| `primitives/browserRuntimeSurfaces.ts` | Shortcut, not an installable Web App | A shortcut, not an app you can install. Open the app in Chrome to install it. |
| `primitives/browserRuntimeSurfaces.ts` | No in-page install prompt | This browser has no Install button. Open the app in Chrome to install it. |
| `primitives/browserRuntimeSurfaces.ts` | Full engine capability, weaker install path than Chrome or Samsung Internet. | The app runs fully, but installing it is less reliable than in Chrome or Samsung Internet. Use Chrome to install it. |
| `primitives/browserRuntimeSurfaces.ts` | The icon opens the site in Firefox; the app’s own Install button cannot appear because Firefox never fires an install prompt. | The icon opens the site in Firefox, so the app cannot show its own Install button. Open the app in Chrome to install it. |
| `primitives/browserRuntimeSurfaces.ts` | Chrome on Android installs a WebAPK with its own launcher entry and settings row. | Chrome installs an app with its own icon and settings entry. Use Chrome to install it. |
| `primitives/browserRuntimeSurfaces.ts` | OPFS and WebAssembly SQLite run in Gecko | Fast local saving and file saving work in Firefox. Use Firefox for this setup. |
| `primitives/browserRuntimeSurfaces.ts` | Firefox may clear site storage under pressure | Firefox may clear saved data when space runs low. Keep a backup file on another device. |
| `primitives/browserRuntimeSurfaces.ts` | Works in a tab and installs a Firefox-bound shortcut; the least durable Android path. | The app runs in a browser tab and adds a Firefox shortcut. This is the least reliable way to use the app on Android. Use Chrome on Android instead. |
| `primitives/browserRuntimeSurfaces.ts` | Safari clears site data for sites it has not seen for about seven days; the installed copy is exempt. | Safari clears data for sites you have not opened for about seven days. The Home Screen app is exempt, so add it to the Home Screen. |
| `primitives/browserRuntimeSurfaces.ts` | iOS storage is lost if the Home Screen app is deleted or the device is reset. | Deleting the Home Screen app or resetting the device deletes your records. Keep a backup file off this device. |
| `primitives/browserRuntimeSurfaces.ts` | The installed web app has its own storage; a Safari tab does not, and is subject to the seven-day rule. | The Home Screen app keeps its own saved data. A Safari tab does not, and Safari can clear a tab after seven days. Use the Home Screen app for records. |
| `primitives/browserRuntimeSurfaces.ts` | Installed storage survives the seven-day rule | Installed app data stays after seven days. Add the app to the Home Screen to keep it. |
| `primitives/browserRuntimeSurfaces.ts` | OPFS needs iOS 16.4 or later | Saving files on this device needs iOS 16.4 or later. Update iOS or use a newer device. |
| `primitives/browserRuntimeSurfaces.ts` | The best iPhone and iPad path: installed, offline, full SQLite. | The Home Screen app is the best choice on iPhone and iPad. Install it to use the app offline. |
| `primitives/browserRuntimeSurfaces.ts` | Every iOS browser uses Apple’s WebKit, so switching costs no engine support and gains installability. | You can switch browsers without losing support, and you can install the app. Switch to Safari to install it. |
| `primitives/browserRuntimeSurfaces.ts` | Storage belongs to that browser’s site data and is subject to the seven-day rule. | Your records belong to that browser's site data and can be cleared after seven days. Use Safari and add the app to the Home Screen. |
| `primitives/browserRuntimeSurfaces.ts` | Same WebKit engine and database support as Safari | It uses the same browser engine and record keeping as Safari. Use Safari to install the app. |
| `primitives/browserRuntimeSurfaces.ts` | Storage is cleared with that browser’s data and the seven-day rule applies | Clearing that browser's data deletes your records, and the browser clears old data after seven days. Use Safari to install the app. |
| `primitives/browserRuntimeSurfaces.ts` | A WebView has no install and its storage belongs to the host app. | This built-in view cannot install the app, and its saved data belongs to the other app. Open the app in Chrome instead. |
| `primitives/browserRuntimeSurfaces.ts` | The host app can clear this storage at any time. | The other app can clear your saved data at any time. Open the app in Chrome before you add records. |
| `primitives/browserRuntimeSurfaces.ts` | Runs the app while the host app keeps the page open | The app runs only while the other app keeps this page open. Open the app in Chrome for daily use. |
| `primitives/browserRuntimeSurfaces.ts` | The embedding app can clear this storage at any time | The app that opened this view can clear your saved data at any time. Open the app in Chrome instead. |
| `primitives/browserRuntimeSurfaces.ts` | File pickers and OPFS may be disabled by the host app | The other app may block file selection and file saving. Open the app in Chrome instead. |
| `primitives/browserRuntimeSurfaces.ts` | A preview at best; not a place for records you need to keep. | Use this only to look around. Open the app in Chrome before you add records you need to keep. |
| `primitives/browserRuntimeSurfaces.ts` | The host app can wipe its browser data, taking the stored records with it. | The other app can clear its browser data and delete your saved records. Open the app in Chrome instead. |
| `primitives/browserRuntimeSurfaces.ts` | Storage is wiped when the host app clears its cache | Your records are deleted when the other app clears its temporary files. Open the app in Chrome instead. |
| `primitives/browserRuntimeSurfaces.ts` | File downloads and share sheets are often blocked | File downloads and sharing often fail here. Open the app in Chrome to save backup files. |
| `primitives/browserRuntimeSurfaces.ts` | A preview at best: no install, and the host app can erase the data. | Use this only to look around. You cannot install here, and the other app can erase your data. Open the app in Chrome instead. |
| `primitives/browserRuntimeSurfaces.ts` | The native Android app (APK) | The Android app you install from a file. Install it from the release page. |
| `primitives/browserRuntimeSurfaces.ts` | Download the APK from the release page. | Download the Android app file from the release page. Open it when the download finishes. |
| `primitives/browserRuntimeSurfaces.ts` | Allow installing from this source when Android asks. | Allow this source when Android asks. Then open the installed app. |
| `primitives/browserRuntimeSurfaces.ts` | Open the app; it uses native storage and printing, with no browser storage limits. | Open the app. It keeps records on the device and prints, with no browser storage limits. Use it for regular work. |
| `primitives/browserRuntimeSurfaces.ts` | The app mirrors encrypted backups to its own storage, outside any browser. | The app keeps locked backup copies in its own space, outside the browser. Use it to keep copies safe from browser clearing. |
| `primitives/browserRuntimeSurfaces.ts` | Native app storage is not subject to browser eviction or seven-day rules. | The installed Android app is not affected by browser clearing or seven-day limits. Use the installed app for records. |
| `primitives/browserRuntimeSurfaces.ts` | Native app storage instead of browser storage | The app keeps records itself instead of using browser storage. Use the installed Android app. |
| `primitives/browserRuntimeSurfaces.ts` | Native printing and backup vault | Printing and a built-in backup folder inside the app. Use the installed app for both. |
| `primitives/browserRuntimeSurfaces.ts` | Installing from outside the store requires allowing unknown sources | Android must allow installs from outside the store. Allow this source when Android asks. |
| `primitives/browserRuntimeSurfaces.ts` | The most durable Android option: the same React app inside a thin native shell. | The most reliable Android option: the same app inside a small Android wrapper. Install the Android app. |
| `primitives/browserRuntimeSurfaces.ts` | Use the native backup vault | Use the app's built-in backup copies. Save a backup file there regularly. |
| `primitives/browserRuntimeSurfaces.ts` | Native backups are stored outside browser storage and survive a browser data wipe. | Backups made in the Android app stay outside the browser and survive browser data clearing. Use the Android app for backups. |
| `primitives/browserRuntimeSurfaces.ts` | Persistence is routed through the native shell, not web storage. | The Android app saves records itself instead of using browser storage. Use the installed app. |
| `primitives/browserRuntimeSurfaces.ts` | Native storage, printing and hardware back button | The app saves records, prints and supports the phone's Back button. Use the installed Android app. |
| `primitives/browserRuntimeSurfaces.ts` | The packaged app; no browser storage rules apply. | The installed Android app does not follow browser storage rules. Use it for regular work. |
| `primitives/browserRuntimeSurfaces.ts` | Keep a Timestamped Backup (.JSON) | Keep a dated backup file off this device. Save a new backup file after important changes. |
| `primitives/browserRuntimeSurfaces.ts` | If a feature misbehaves, the JSON backup restores the whole dataset. | If something goes wrong, a full backup file restores all your records. Save one regularly. |
| `primitives/browserRuntimeSurfaces.ts` | Storage behaviour could not be confirmed for this browser. | The app could not check how this browser keeps data. Open the app in Chrome, Edge, Safari or Firefox. |
| `primitives/browserRuntimeSurfaces.ts` | The browser and platform could not be read from its user agent | The app could not tell which browser or device this is. Open the app in a mainstream browser and check again. |
| `primitives/browserRuntimeSurfaces.ts` | Some features may be unavailable without warning | Some features may not work and may give no warning. Open the app in a mainstream browser. |
| `primitives/browserRuntimeSurfaces.ts` | Every browser on iPhone runs Apple’s WebKit engine, so the engine and its storage rules are the same everywhere; only Safari can add the app to the Home Screen. | Every browser on iPhone uses Apple's engine, so the same data rules apply everywhere. Only Safari can add the app to the Home Screen. |
| `primitives/browserRuntimeSurfaces.ts` | Every browser on iPad runs Apple’s WebKit engine, so the engine and its storage rules are the same everywhere; only Safari can add the app to the Home Screen. | Every browser on iPad uses Apple's engine, so the same data rules apply everywhere. Only Safari can add the app to the Home Screen. |
| `primitives/browserRuntimeSurfaces.ts` | On a Mac, Chrome and Edge install an app, and Safari 17 or later adds it to the Dock; only the Chromium browsers offer a direct folder picker. | On a Mac, Chrome and Edge install an app, and Safari 17 or later adds it to the Dock. Only Chrome and Edge can pick a backup folder. |
| `primitives/browserRuntimeSurfaces.ts` | On Linux, the Chromium browsers install a standalone app; Firefox runs it in a tab with no install flow. | On Linux, Chrome and Edge install an app in its own window. Firefox runs it in a tab with no install option. Use Chrome or Edge to install it. |
| `primitives/browserRuntimeSurfaces.ts` | On ChromeOS, the installed Chrome app is the strongest path and gets a standalone frame. | On ChromeOS, the installed Chrome app is the best choice and opens in its own window. Install it from Chrome. |
| `primitives/browserRuntimeSurfaces.ts` | IndexedDB JSON storage (WebAssembly SQLite unavailable) | Saved records stay in the browser, and the faster saving mode is unavailable. Use Chrome or Edge for full speed. |
| `primitives/browserRuntimeSurfaces.ts` | SQLite database in WebAssembly | Fast local saving is on. Keep the app installed and allow the browser to keep site data. |
| `primitives/browserRuntimeSurfaces.ts` | Rolling Backup Copies inside IndexedDB | Automatic backup copies stay in the browser. Save backup files off this device too. |
| `primitives/browserRuntimeSurfaces.ts` | OPFS on-device Backup Copies | Automatic backup copies stay in the app's file saving on this device. Save backup files off this device too. |
| `primitives/deviceCapabilityTiers.ts` | 1 GB of memory (RAM) or less · older or very small phones and tablets (for example, Fire 7, or an older Android or iPad with 1 GB). | This covers devices with 1 GB of memory or less, such as Fire 7 or an older Android or iPad. Keep under about 1,000 records and save backup files often. |
| `primitives/deviceCapabilityTiers.ts` | The browser gives the app about 50–100 MB of working memory. | The browser has about 50–100 MB of memory for the app. Keep records under about 1,000. |
| `primitives/deviceCapabilityTiers.ts` | This device is below the minimum memory the app expects. | This device has less memory than the app needs. Keep records under about 1,000 and save backup files often. |
| `primitives/deviceCapabilityTiers.ts` | Connect a Backup Sync Folder or export a backup file before large imports. | Connect a Backup Sync Folder or save a backup file before you import many records. |
| `primitives/deviceCapabilityTiers.ts` | 2–3 GB of memory (RAM) · lower-cost or older phones and tablets (for example, Galaxy S7/J-series, iPhone 6, Fire HD 8/10, Galaxy Tab A7 Lite, iPad 6th Gen). | This covers devices with 2–3 GB of memory, such as Galaxy S7, iPhone 6 or iPad 6th Gen. Keep records under about 3,000. |
| `primitives/deviceCapabilityTiers.ts` | The browser gives the app about 150–250 MB of working memory. | The browser has about 150–250 MB of memory for the app. Keep records under about 3,000. |
| `primitives/deviceCapabilityTiers.ts` | This phone has less working memory. | This phone has less memory for the app. Keep records under about 3,000 and choose Compact photos. |
| `primitives/deviceCapabilityTiers.ts` | Keep local records under about 3,000, choose Compact photos, and keep a Backup Sync Folder or a backup file saved away from this phone up to date. | Keep records on this phone under about 3,000 and choose Compact photos. Keep a Backup Sync Folder or a backup file off this phone up to date. |
| `primitives/deviceCapabilityTiers.ts` | 4 GB of memory (RAM) · everyday phones and mid-range tablets (for example, Galaxy A10–A20, iPhone 7/8/SE 2, Galaxy Tab A8/A9, iPad 9th Gen). | This covers devices with 4 GB of memory, such as Galaxy A10–A20 or iPhone 7/8/SE 2. Keep records under about 10,000. |
| `primitives/deviceCapabilityTiers.ts` | Tier 4 · Newer phone or tablet | Newer phone or tablet. Keep records under about 25,000. |
| `primitives/deviceCapabilityTiers.ts` | 6–8 GB or more memory (RAM) · newer phones and high-end tablets (for example, Galaxy S20+/A15+, iPhone 11+, Galaxy Tab S8/S9, iPad Air/Pro M-series). | This covers newer phones and high-end tablets with 6–8 GB or more memory, such as iPhone 11+ or Galaxy Tab S8. Keep records under about 25,000. |
| `primitives/deviceCapabilityTiers.ts` | The browser gives the app plenty of working memory and can resize photos quickly. | The browser gives the app plenty of memory and resizes photos quickly. You can keep larger sets of records and photos. |
| `primitives/deviceCapabilityTiers.ts` | 8–16 GB or more memory (RAM) · Windows, Mac, Linux and Chromebook computers with desktop-class processors. | This covers Windows, Mac, Linux and Chromebook computers with 8–16 GB or more memory. Keep large record sets and full photo backups here. |
| `primitives/deviceCapabilityTiers.ts` | Tier 1 · Very small phone | Very small phone. Keep records under about 1,000 and save backup files often. |
| `primitives/deviceCapabilityTiers.ts` | Large .ZIP imports, restoring a whole database, or high-resolution photos can freeze or close the tab. | Large backup imports, a full restore or high-resolution photos can freeze or close the tab. Keep imports small and save a backup file first. |
| `primitives/deviceCapabilityTiers.ts` | Tier 2 · Everyday phone | Everyday phone. Keep records under about 3,000 and save backup files regularly. |
| `primitives/deviceCapabilityTiers.ts` | Tier 3 · Main phone or tablet | Main phone or tablet. Keep records under about 10,000 and save backup files regularly. |
| `primitives/deviceCapabilityTiers.ts` | The browser gives the app about 500 MB of working memory; steady performance for daily offline records and linked data. | The browser gives the app about 500 MB of memory. This is enough for records under about 10,000 and steady daily offline use. |
| `primitives/deviceCapabilityTiers.ts` | Multi-level linked records and compressed photos run reliably; large .ZIP imports may pause briefly. | Multi-level linked records and compact photos run reliably. Large backup imports may pause briefly. Import in smaller groups. |
| `primitives/deviceCapabilityTiers.ts` | Large offline databases, linked records and compressed photo galleries run smoothly. | Large offline record sets, linked records and compact photo galleries run smoothly. Keep your records in this app. |
| `primitives/deviceCapabilityTiers.ts` | Tier 5 · Desktop or laptop | Desktop or laptop. Keep full photo backups and large record sets here. |
| `primitives/deviceCapabilityTiers.ts` | Large record collections, full photo backups, and bulk .ZIP imports. | Large record collections, full photo backups and bulk backup imports. Use this computer for big backups. |
| `primitives/deviceCapabilityTiers.ts` | This computer has plenty of room for large imports, full photo backups and deep linked records. | This computer has plenty of room for large imports, full photo backups and many linked records. Use it for bulk work. |
| `primitives/deviceCapabilityTiers.ts` | ~… GB browser RAM | Browser memory: about … GB. Use this number to check your device memory. |
| `primitives/deviceCapabilityTiers.ts` | … CPU threads | Processor threads: …. More threads help the app run faster. |
| `primitives/deviceCapabilityTiers.ts` | … MB JS heap limit | App memory limit: … MB. Keep records and photos under the device limit. |
| `primitives/deviceCapabilityTiers.ts` | Local database size (… records) exceeds this … device's ~…-record comfort limit. | This device holds more records than it handles well. Remove some records or keep fewer photos. |
| `primitives/deviceCapabilityTiers.ts` | Enable Compact media, minimize embedded attachment images, and keep recent backups exported. | Turn on Compact photos and reduce attachment images. Keep a recent backup file. |
| `primitives/deviceCapabilityTiers.ts` | Local database (… / ~… recommended records) is approaching this device's memory ceiling (…%). | The records on this device are close to the number it handles well. Remove records or turn on Compact photos. |
| `primitives/deviceCapabilityTiers.ts` | Compact photo optimization is recommended. | Turn on Compact photos. Save a backup file before you add more records. |
| `primitives/deviceCapabilityProfile.ts` | WebAssembly SQLite Engine | Fast local saving. Keep the app installed and allow the browser to keep site data. |
| `primitives/deviceCapabilityProfile.ts` | WebAssembly is disabled or unsupported in this browser environment. | This browser cannot use fast local saving. Use a newer browser or keep the app installed. |
| `primitives/deviceCapabilityProfile.ts` | Running safely in IndexedDB JSON mode; use Timestamped Backup (.JSON). | The app is running in the slower browser mode. Save a dated backup file regularly. |
| `primitives/deviceCapabilityProfile.ts` | WebAssembly is blocked, so the database runs in the slower IndexedDB JSON mode. | This browser blocks fast local saving, so the app uses the slower browser mode. Save a dated backup file regularly. |
| `primitives/deviceCapabilityProfile.ts` | Background Archive Worker | Background file processing. Keep the app in the foreground while it works. |
| `primitives/deviceCapabilityProfile.ts` | Background module Web Workers are unavailable or blocked here. | This browser cannot process files in the background. Keep this tab open while files are prepared. |
| `primitives/deviceCapabilityProfile.ts` | Processing archives asynchronously on the main browser tab thread. | The app processes files in this tab in the background. Keep this tab open until the work finishes. |
| `primitives/deviceCapabilityProfile.ts` | Background archive workers are disabled, so .ZIP exports run in the page tab. | Background file processing is off, so the app builds backup files in this tab. Keep this tab open until the backup finishes. |
| `primitives/deviceCapabilityProfile.ts` | OPFS On-Device Vault | Saving files on this device. Keep the app installed and allow the browser to keep site data. |
| `primitives/deviceCapabilityProfile.ts` | Origin Private File System storage is unsupported in this browser version. | This browser cannot save files on this device. Use a newer browser or save backup files. |
| `primitives/deviceCapabilityProfile.ts` | Keeping rolling fallback Backup Copies in IndexedDB instead. | Automatic backup copies stay in the browser instead. Save backup files off this device too. |
| `primitives/deviceCapabilityProfile.ts` | OPFS unavailable, so rolling Backup Copies stay in IndexedDB. | This browser cannot save files on this device, so automatic backup copies stay in the browser. Save backup files off this device too. |
| `primitives/deviceCapabilityProfile.ts` | Direct Local Folder Picker | Backup folder choice. Choose a folder for automatic backups. |
| `primitives/deviceCapabilityProfile.ts` | Direct folder access (showDirectoryPicker) is unsupported in this browser. | This browser cannot choose a backup folder. Save backup files instead. |
| `primitives/deviceCapabilityProfile.ts` | Use Share / Export Worker Delta and Timestamped Backup (.JSON) files instead. | Use a shared folder or save a dated backup file instead. Keep the file off this device. |
| `primitives/deviceCapabilityProfile.ts` | No direct folder picker, so a Backup Sync Folder cannot be connected here. | This browser cannot choose a backup folder, so you cannot connect a Backup Sync Folder here. Save backup files instead. |
| `primitives/deviceCapabilityProfile.ts` | Persistent Storage Lock | Protection from browser data clearing. Allow the browser to keep site data when it asks. |
| `primitives/deviceCapabilityProfile.ts` | Manual persistent storage locking is not exposed by this browser. | This browser decides when to clear saved data. Keep backup files off this device. |
| `primitives/deviceCapabilityProfile.ts` | Storage eviction protection is managed automatically by your browser/OS. | The browser clears saved data on its own when space is low. Keep backup files off this device. |
| `primitives/deviceCapabilityProfile.ts` | Persistent-storage locking is not offered, so the browser may clear data under pressure. | This browser may clear saved data when space is low. Keep backup files off this device. |
| `primitives/deviceCapabilityProfile.ts` | Programmatic clipboard access is blocked or unsupported in this context. | The app cannot copy text for you here. Select the text and copy it yourself. |
| `primitives/deviceCapabilityProfile.ts` | Download the text/Markdown report file or copy from the inline text box. | Download the report file or copy the text from the box. Either copy works for your records. |
| `primitives/deviceCapabilityProfile.ts` | Native Share Sheet (Files) | File sharing from the device. Use the Share button to send backup files. |
| `primitives/deviceCapabilityProfile.ts` | Native file sharing is unavailable on this browser. | This browser cannot share files directly. Download the file and share it yourself. |
| `primitives/deviceCapabilityProfile.ts` | No native file share sheet; exports download as files instead. | This browser has no Share button for files. Exported files download instead; find them in your Downloads folder. |
| `primitives/deviceCapabilityProfile.ts` | WebP Photo Compression | Making photos smaller. The app reduces photo size to save space. |
| `primitives/deviceCapabilityProfile.ts` | Canvas WebP encoding is unavailable on this browser version. | This browser cannot make smaller pictures. Photos are saved as standard pictures instead. |
| `primitives/deviceCapabilityProfile.ts` | Automatically compressing photos to compatible JPEG format. | The app saves photos as standard pictures to save space. Keep photos small with Compact photos. |
| `primitives/deviceCapabilityProfile.ts` | Older iOS version (iOS …) with tighter WebKit limits | This iOS version is older and has tighter browser limits. Update iOS if you can, and keep backup files. |
| `primitives/deviceCapabilityProfile.ts` | Older Safari engine (Safari …) | This Safari version is older. Update Safari if you can, and keep backup files. |
| `primitives/deviceCapabilityProfile.ts` | Older Chromium-based browser (v…) | This browser version is older. Update your browser if you can, and keep backup files. |
| `primitives/deviceCapabilityProfile.ts` | Older Firefox version (v…) | This Firefox version is older. Update Firefox if you can, and keep backup files. |
| `primitives/deviceCapabilityProfile.ts` | Older Android WebView/OS (Android …) | This Android version is older. Update Android if you can, and keep backup files. |
| `primitives/deviceCapabilityProfile.ts` | You appear to be on a lower-memory (Tier 1) device with an older browser version, so building a compressed .ZIP photo archive may run out of memory and close the tab. | This device has low memory and an older browser. Making a photo backup may run out of memory and close the tab. Save a smaller backup file instead. |
| `primitives/deviceCapabilityProfile.ts` | This Tier 1 device has very limited memory (≤1 GB RAM), so building a compressed .ZIP archive with photos may exhaust tab memory. | This device has very little memory. Making a photo backup may use up all the tab memory. Save a smaller backup file instead. |
| `primitives/deviceCapabilityProfile.ts` | You appear to be using an older browser version, where building large compressed .ZIP photo archives is more likely to run out of memory. | This browser is older. Making a large photo backup is more likely to run out of memory. Save a smaller backup file instead. |
| `primitives/deviceCapabilityProfile.ts` | Background archive Workers are unavailable in this browser, so .ZIP compression runs inside the main page tab and may struggle on large photo sets. | This browser cannot process files in the background. The app builds backup files in this tab and may not finish large photo sets. Save backups in smaller groups. |
| `primitives/deviceCapabilityProfile.ts` | Timestamped Backup (.JSON) | Dated backup file. Save one regularly. |
| `primitives/deviceCapabilityProfile.ts` | Your device or browser may have limited memory for building large compressed .ZIP files. | This device or browser may not have enough memory to make a large backup file. Save a smaller backup file instead. |
| `primitives/deviceCapabilityProfile.ts` | You can still try creating the .ZIP archive below. | You can still try making the backup file below. If it fails or reloads the page, use the smaller backup option. |
| `storage/storageWatch.ts` | The device is full, so the last save did not reach storage. | The device is full, so the app could not save your last change. Save a backup file now. |
| `storage/storageWatch.ts` | Export a backup now. | Save a backup file now. Choose a folder or drive with free space. |
| `storage/storageWatch.ts` | The saved database could not be read. | The app could not read your saved records. Save a backup file now. |
| `storage/storageWatch.ts` | A copy is kept here. | The app kept a copy of the unreadable records in this browser. Save a backup file now. |
| `storage/storageWatch.ts` | Export a backup now. | Save a backup file now. Keep it somewhere safe. |
| `storage/storageWatch.ts` | The database driver did not load, so this store holds none of your records. | The app's saving did not start, so this store holds no records. Save or restore a backup file now. |
| `storage/storageWatch.ts` | Export a backup now. | Save a backup file now. Restore it after you reload the app. |
| `storage/storageWatch.ts` | Another tab is saving. | Another browser tab is saving right now. Wait for it to finish, then try again. |
| `storage/storageWatch.ts` | This tab is read-only. | This tab cannot save until the other tab finishes. Wait a moment and try again. |
| `storage/crossTabSync.ts` | Another tab is saving. | Another browser tab is saving right now. Wait for it to finish, then try again. |
| `storage/crossTabSync.ts` | This tab is read-only for now. | This tab cannot save for now. Wait for the other tab to finish and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB is unavailable in this environment | This browser cannot keep app records for you. Use a browser that allows saved site data, or open the installed app. |
| `storage/browserStorageAdapters.ts` | Failed to open IndexedDB database | The app could not open its saved records. Close other tabs and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB failed to initialize | The app could not start saving records. Reload the page and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB read failed | The app could not read your saved data. Reload the page and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB clear failed | The app could not clear saved data. Reload the page and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB clear transaction failed | The app could not finish clearing saved data. Reload the page and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB keys query failed | The app could not list saved records. Reload the page and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB count failed | The app could not count saved records. Reload the page and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB batch transaction aborted | The app stopped a group of saves before they finished. Check free space and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB batch transaction failed | The app could not finish saving a group of changes. Try again. |
| `storage/browserStorageAdapters.ts` | OPFS is not supported in this runtime | This browser cannot open file saving for app data. Use a supported browser or the installed app. |
| `storage/browserStorageAdapters.ts` | OPFS root directory unavailable | The app could not open its file saving folder. Reload the page and try again. |
| `storage/resilientStorageAdapter.ts` | Failed to initialize iOS native storage bridge | The installed app could not start saving records. Reload the app and try again. |
| `storage/resilientStorageAdapter.ts` | iOS WKWebView requires native SQLite storage bridge to avoid 7-day WebKit eviction | The in-app browser cannot keep data safely for seven days without the app's built-in saving. Open the installed app instead. |
| `storage/resilientStorageAdapter.ts` | iOS WKWebView requires a working native SQLite storage bridge; refusing evictable browser storage fallback | The app needs its built-in saving feature to keep records safe, and that feature did not start. Open the installed app and reload it. |
| `storage/resilientStorageAdapter.ts` | Pre-pool snapshot verification failed | The app could not check its first backup copy before starting. Reload the app and try again. |
| `storage/resilientStorageAdapter.ts` | OPFS SAH-pool init timed out after …ms | The app's file saving took too long to start. Reload the app and try again. |
| `storage/resilientStorageAdapter.ts` | init failed | The app's saving setup failed. Reload the app and try again. |
| `storage/resilientStorageAdapter.ts` | Falling back from the OPFS SAH-pool VFS: … | The app could not start its fast file saving, so it is using a slower option. Check free space and reload the app. |
| `storage/resilientStorageAdapter.ts` | The saved database could not be read; a copy is kept at … | The app could not read the saved records, so it kept a copy for safety. Save or restore a backup file now. |
| `storage/resilientStorageAdapter.ts` | Falling back from …: … | The app could not use one saving option, so it is using another. Reload the app if saving fails. |
| `storage/resilientStorageAdapter.ts` | No persistent storage adapter is available in the current environment | The app found no place to keep records on this device. Free some space and reload the app. |
| `storage/sqliteWasmStorageAdapter.ts` | SQLite WASM database failed to initialize | The app's fast local saving did not start. Reload the app and try again. |
| `storage/sqliteWasmStorageAdapter.ts` | Invalid SQLite 3 binary file header | The saved records file is damaged or is not an app file. Restore a backup file instead. |
| `storage/sqliteOpfsVfsAdapter.ts` | OPFS SAH-pool VFS is not supported in this runtime | This browser cannot save files on this device. Use a supported browser or the installed app. |
| `storage/sqliteOpfsVfsAdapter.ts` | OPFS SAH-pool database failed PRAGMA integrity_check | The fast local saving failed its health check. Restore a backup file before you add records. |
| `storage/sqliteOpfsVfsAdapter.ts` | Refusing to open pool with newer format version … (supported …) | This data was saved by a newer app version this app cannot open. Update the app or use a backup file. |
| `storage/sqliteOpfsVfsAdapter.ts` | Refusing to import snapshot with newer format version … | This backup file was made by a newer app version this app cannot read. Update the app before you restore it. |
| `storage/sqliteOpfsVfsAdapter.ts` | OPFS SAH-pool VFS adapter is not initialized | The app's file saving is not ready. Reload the app and try again. |
| `storage/opfsStream.ts` | FileReader did not return an ArrayBuffer. | The browser could not read the file. Reload the page and try again. |
| `storage/opfsStream.ts` | Failed to read binary blob. | The app could not read the saved file. Reload the page and try again. |
| `storage/opfsStream.ts` | Binary blob read aborted. | The app stopped reading the saved file. Try the action again. |
| `storage/opfsStream.ts` | Blob binary reader is unavailable in this browser. | This browser cannot read saved files for the app. Use a supported browser or the installed app. |
| `storage/opfsStream.ts` | Failed to read text blob. | The app could not read the saved text. Reload the page and try again. |
| `storage/opfsStream.ts` | Text blob read aborted. | The app stopped reading the saved text. Try the action again. |
| `storage/opfsStream.ts` | navigator.storage.getDirectory is unavailable | This browser cannot open its file saving folder. Use a supported browser or the installed app. |
| `storage/opfsStream.ts` | OPFS root directory returned null | The browser did not return a file saving folder. Reload the page and try again. |
| `storage/opfsStream.ts` | OPFS root resolver rejected — using fallback storage | The app could not open its saved-file folder and is using a backup method. Reload the page, then save a backup file. |
| `storage/opfsStream.ts` | Could not open Origin Private File System root directory — using fallback storage | The app could not open its saved-file folder and is using a backup method. Reload the page, then save a backup file. |
| `storage/opfsStream.ts` | Failed to create OPFS writable stream — falling back to sync handle | The app could not start a file write and is using another method. Reload the page if saving fails. |
| `storage/opfsStream.ts` | OPFS file handle supports neither createWritable nor createSyncAccessHandle. | This browser cannot write the file the way the app needs. Use a supported browser or the installed app. |
| `storage/opfsStream.ts` | OPFS chunk writer is already closed. | The app tried to write to a file that was already closed. Reload the page and try again. |
| `storage/nativeBridgeStorageAdapter.ts` | Native storage bridge is unavailable | The installed app's saving is not available. Reload the app and try again. |
| `storage/nativeBridgeStorageAdapter.ts` | Native storage bridge is not configured in this environment | The installed app's saving is not set up in this browser. Open the installed app instead. |
| `storage/nativeBridgeStorageAdapter.ts` | Native storage bridge write failed | The app could not save your change in its storage. Free some space and try again. |
| `storage/nativeBridgeStorageAdapter.ts` | Native storage bridge delete failed | The app could not delete the saved item. Reload the app and try again. |
| `bridge/platformBridge.ts` | Rejected malformed external URL | The app blocked a bad web address. Check the link and try again. |
| `bridge/platformBridge.ts` | Blocked external URL with disallowed protocol: … | The app blocked a link with an unsafe address type. Check the link and try again. |
| `bridge/platformBridge.ts` | Desktop host threw while opening an external URL | The desktop app could not open the link. Copy the link and open it in your browser. |
| `bridge/platformBridge.ts` | Android host threw while posting an external-URL envelope | The Android app could not open the link. Copy the link and open it in your browser. |
| `bridge/platformBridge.ts` | Back handler threw an error | The app could not handle the Back button. Close this screen and try again. |
| `bridge/platformBridge.ts` | Storage bridge handler failed | The app could not reach its saved data. Reload the app and try again. |
| `bridge/platformBridge.ts` | Desktop storage bridge failed | The desktop app could not reach its saved data. Reload the app and try again. |
| `bridge/platformBridge.ts` | iOS native storage operation "…" timed out after …ms | The app took too long to reach its saved data. Reload the app and try again. |
| `bridge/platformBridge.ts` | iOS native storage bridge timed out after …ms | The app took too long to reach its saved data. Reload the app and try again. |
| `bridge/platformBridge.ts` | iOS storage bridge postMessage failed | The app could not send your data to be saved. Reload the app and try again. |
| `bridge/platformBridge.ts` | Native storage bridge is not configured in this environment | The installed app's saving is not set up in this browser. Open the installed app instead. |
| `primitives/crypto.ts` | SHA-256 stream already finalized | The app could not finish the backup file. Try making the backup again. |
| `primitives/crypto.ts` | Passphrase encryption (Web Crypto AES-GCM) is unavailable in this browser context. | This browser cannot make a password-protected backup. Use another browser or save an unprotected backup file. |
| `bridge/platformBridge.ts` | Native binary export failed | The installed app could not save the file. Check free space and try again. |
| `bridge/platformBridge.ts` | Desktop binary export failed | The desktop app could not save the file. Check the save location and try again. |
| `bridge/platformBridge.ts` | Android binary export failed | The Android app could not save the file. Check free space and try again. |
| `bridge/platformBridge.ts` | Share canceled by user | You canceled sharing. Try again when you are ready. |
| `bridge/platformBridge.ts` | Blob download failed | The browser could not download the file. Check your connection and try again. |
| `bridge/platformBridge.ts` | Export APIs unavailable in current runtime | This browser cannot save or share files here. Use a supported browser or the installed app. |
| `bridge/platformBridge.ts` | Native print handler failed | The installed app could not print. Check the printer and try again. |
| `bridge/platformBridge.ts` | Desktop print handler failed | The desktop app could not print. Check the printer and try again. |
| `bridge/platformBridge.ts` | Android print postMessage failed | The Android app could not send the print request. Try printing again. |
| `bridge/desktopBridgeAdapter.ts` | Electron export returned false | The desktop app did not save the file. Check the save location and try again. |
| `bridge/desktopBridgeAdapter.ts` | Tauri export returned false | The desktop app did not save the file. Check the save location and try again. |
| `primitives/qrCodec.ts` | QR payload of … bytes exceeds maximum supported Version 14 capacity. | This code has too much data to fit. Use a shorter code or split the data. |
| `primitives/crypto.ts` | Encrypted payload header is damaged or incomplete. | This backup file is damaged and cannot be opened. Make a new backup file. |
| `primitives/crypto.ts` | Encrypted file asks for only … key-derivation rounds, below the … minimum this app accepts — the header is damaged or the file was not written by this app. | This backup file has damaged security settings. Make a new backup file and do not trust this one. |
| `primitives/crypto.ts` | Encrypted file asks for … key-derivation rounds; this app refuses anything above …. | This backup file uses security settings this app cannot read. Update the app or make a new backup file. |
| `primitives/crypto.ts` | Passphrase required to unlock encrypted file. | This backup file needs a password. Enter the password to open it. |
| `primitives/crypto.ts` | Incorrect passphrase or corrupted encrypted archive. Verify the passphrase and try again. | The password is wrong or the file is damaged. Check the password and try again. |
| `codecs/archiveAndCsvUtils.ts` | Import archives contain more than … files and were rejected to protect memory. | This folder or archive has too many files to import. Unpack it and import fewer files at a time. |
| `codecs/archiveAndCsvUtils.ts` | Total extracted import data exceeded the rational … MB limit. | The files unpack to more than … MB. Import fewer files at a time. |
| `codecs/archiveAndCsvUtils.ts` | CSV payload exceeds maximum byte limit (…) | This spreadsheet file is larger than … bytes. Split it into smaller files and try again. |
| `codecs/archiveAndCsvUtils.ts` | Text table is over the … MB limit and cannot be imported. | This spreadsheet file is over … MB. Save a smaller file and import it. |
| `codecs/archiveAndCsvUtils.ts` | Spreadsheet table exceeds the …-row safety limit. | This file has more than … rows. Split it into smaller files and import them one at a time. |
| `codecs/archiveAndCsvUtils.ts` | Spreadsheet table ends inside a quoted field opened on row …: add the closing quote or remove it. | A quoted value starting on row … is not closed. Add the missing quote in the file and try again. |
| `codecs/archiveAndCsvUtils.ts` | row … has … cells but the header has …, so the row was not imported — check for a comma that is not inside quotes | Row … has a different number of columns than the first row. Check that row for extra or missing commas and try again. |
| `features/csv-importer/csvImporter.ts` | Field "…" expects a valid number | The value in column … is not a number. Fix that column and try importing again. |
| `features/csv-importer/csvImporter.ts` | Field "…" expects an integer | Column … needs a whole number. Fix that column and try again. |
| `features/csv-importer/csvImporter.ts` | Field "…" expects a boolean value | Column … needs a yes or no value. Fix that column and try again. |
| `features/csv-importer/csvImporter.ts` | Field "…" has an unrecognized date format | Column … has a date the app cannot read. Use a date like YYYY-MM-DD and try again. |
| `features/csv-importer/csvImporter.ts` | Field "…" must be one of: … | Column … has a value the app does not allow. Use one of the listed values and try again. |
| `features/csv-importer/csvImporter.ts` | Required field "…" is missing | Column … is required but empty. Fill in that column and try again. |
| `features/csv-importer/csvParser.ts` | CSV payload exceeds maximum byte limit (…) | This spreadsheet file is larger than … bytes. Split it into smaller files and try again. |
| `features/csv-importer/csvParser.ts` | CSV text exceeds maximum byte limit (…) | This spreadsheet file is larger than … bytes. Split it into smaller files and try again. |
| `features/csv-importer/csvParser.ts` | CSV table exceeds maximum row limit (…) | This spreadsheet file has more than … rows. Split it into smaller files and try again. |
| `features/csv-importer/csvParser.ts` | CSV ends inside a quoted field opened on row …: add the closing quote or remove it. | A quoted value starting on row … is not closed. Add the missing quote in the file and try again. |
| `features/backup-vault/portableVault.ts` | Missing vault-backup.json inside compressed vault archive | This backup file is not a complete app backup. Make a new backup file and try again. |
| `features/backup-vault/portableVault.ts` | Invalid portable vault envelope | This backup file is not valid. Check that you chose the right file and try again. |
| `features/backup-vault/portableVault.ts` | Unsupported portable vault format | This backup file was made by a version this app cannot read. Update the app or make a new backup. |
| `features/backup-vault/portableVault.ts` | Vault app format mismatch (expected …) | This backup file belongs to a different app. Open it in the app that made it. |
| `features/backup-vault/portableVault.ts` | Portable vault SHA-256 verification failed | This backup file is damaged or was changed after it was made. Make a new backup file and do not use this one. |
| `features/qr-scanner/qrScanner.ts` | Camera permission was denied. | The app cannot use the camera because permission was denied. Allow camera access in the browser and try again. |
| `features/qr-scanner/qrScanner.ts` | Camera is not available. | The app could not find a camera. Check that a camera is connected and not in use, then try again. |
| `features/qr-scanner/qrScanner.ts` | No QR code was found. | The app could not find the code. Hold the code steady in view and try again. |
| `features/qr-scanner/qrScanner.ts` | Frame data is not a valid RGBA image. | The camera image could not be read. Try again or choose a different code. |
| `features/qr-scanner/qrScanner.ts` | QR decoding failed. | The app could not read the code. Wipe the lens and try again. |
| `features/qr-scanner/qrScanner.ts` | The scan session is not active. | The scan has stopped. Start the scan again. |
| `features/qr-scanner/qrScanner.ts` | The frame source failed. | The camera stopped sending images. Close the scanner and open it again. |
| `features/qr-scanner/qrScanner.ts` | No QR code was found in … consecutive frames. | The app could not find the code. Hold it still and try again. |
| `features/qr-scanner/qrScannerBrowser.ts` | Camera permission was denied. | The app cannot use the camera because permission was denied. Allow camera access in the browser and try again. |
| `features/qr-scanner/qrScannerBrowser.ts` | Camera is not available. | The app could not find a camera. Check that a camera is connected and not in use, then try again. |

| `features/qr-scanner/qrScannerBrowser.ts` | No QR code was found. | The app could not find the code. Hold the code steady in view and try again. |
| `features/qr-scanner/qrScannerBrowser.ts` | Image pixels are not a valid RGBA frame. | The image could not be read as a camera picture. Choose a different image. |
| `features/qr-scanner/qrScannerBrowser.ts` | QR decoding failed. | The app could not read the code. Wipe the lens and try again. |
| `features/qr-scanner/qrScannerBrowser.ts` | The scan session is not active. | The scan has stopped. Start the scan again. |
| `features/qr-scanner/qrScannerBrowser.ts` | The browser QR adapter failed. | The browser could not scan the code. Try another browser or enter the code by hand. |
| `features/qr-scanner/qrScannerBrowser.ts` | This browser does not support the requested QR scanner feature. | This browser cannot scan codes with the camera. Enter the code by hand or try another browser. |
| `features/qr-scanner/qrScannerBrowser.ts` | The image could not be decoded. | The app could not open this image. Choose a different image. |
| `primitives/sanitization.ts` | Could not read "…": file size is not valid. | The app could not read file …. Check the file and choose it again. |
| `primitives/sanitization.ts` | File "…" is empty (0 bytes). | File … is empty. Choose a file that contains data. |
| `primitives/sanitization.ts` | File "…" is …, which is over the … limit for …. | File … is larger than the … limit for …. Choose a smaller file. |
| `primitives/sanitization.ts` | File "…" is too small (… bytes) for a SQLite backup. | File … is too small to be an app backup. Choose a full backup file. |
| `primitives/sanitization.ts` | Pick a full .SQLITE backup. | Choose a full backup file made by this app. |
| `primitives/sanitization.ts` | File "…" does not have a valid SQLite 3 database header. | File … is not an app backup. Choose a backup file made by this app. |
| `primitives/sanitization.ts` | Select a .sqlite or .db file exported by this app. | Choose a backup file saved by this app. |
| `primitives/sanitization.ts` | File "…" is cut short: its header names … bytes and the file holds …. | File … is incomplete. Choose the complete backup file. |
| `primitives/sanitization.ts` | Entry "…" inside "…" is damaged: its size does not match its header. | A file inside backup … is damaged. Choose another backup file. |
| `primitives/sanitization.ts` | ZIP archive "…" contains more than … entries and was rejected to prevent resource exhaustion. | Backup … contains too many files to open safely. Choose a smaller backup file. |
| `primitives/sanitization.ts` | Entry "…" inside "…" expands to …, exceeding the … per-file limit. | A file inside backup … is too large. Choose another backup file. |
| `primitives/sanitization.ts` | ZIP archive "…" expands beyond the … safety limit. | Backup … is too large to open safely. Choose another backup file. |
| `primitives/sanitization.ts` | Entry "…" inside "…" exceeds the … decompressed file limit. | A file inside backup … is too large after unpacking. Choose another backup file. |
| `primitives/sanitization.ts` | ZIP archive "…" decompressed to more than … and was rejected. | Backup … unpacked to more data than the app allows. Choose another backup file. |
| `primitives/sanitization.ts` | Could not open ZIP archive "…". | The app could not open backup …. Make sure it is a complete backup file and try again. |
| `primitives/sanitization.ts` | Ensure the file is a valid, uncorrupted .zip archive. | Make sure you chose a complete backup file made by this app. |
| `primitives/pdfDocumentExtractor.ts` | Selected PDF file is empty (0 bytes). | This document is empty. Choose another file. |
| `primitives/pdfDocumentExtractor.ts` | PDF exceeds the … MB mobile scan limit. | This document is larger than … MB, the scan limit. Choose a smaller file. |
| `primitives/pdfDocumentExtractor.ts` | Scan or export individual pages as JPG/PNG images instead. | Save the pages as pictures and scan them instead. |
| `primitives/pdfDocumentExtractor.ts` | File does not start with a valid %PDF header. | This is not a document file the app can read. Choose another document. |
| `primitives/pdfDocumentExtractor.ts` | Export or screenshot the page as a JPG/PNG image and scan it here. | Take a screenshot of the page, save it as a picture, and scan that picture here. |
| `primitives/pdfDocumentExtractor.ts` | PDF has … pages; scanned the first … pages to protect mobile memory. | This document has … pages, so the app scanned only the first …. Scan the remaining pages in smaller files. |
| `primitives/pdfDocumentExtractor.ts` | No searchable text or embedded JPEG page scans were found in this PDF (it may use CCITT/JBIG2 fax compression or vector outlines). | The app found no text or page images it can read in this document. It may use a layout the scanner does not support. |
| `primitives/pdfDocumentExtractor.ts` | Take a screenshot or export the page as JPG/PNG and scan it here. | Take a screenshot of the page, save it as a picture, and scan that picture here. |
| `storage/resilientStorageAdapter.ts` | Invalid portable storage bundle format | This backup file is not valid. Check that you chose the right file and try again. |
| `storage/resilientStorageAdapter.ts` | Portable storage bundle holds an unreadable entry | Part of this backup file cannot be read. Make a new backup file and try again. |
| `storage/resilientStorageAdapter.ts` | Portable storage bundle entry count does not match its entries | This backup file is incomplete or damaged. Make a new backup file and try again. |
| `storage/resilientStorageAdapter.ts` | Portable storage bundle epoch is older than the current pool; refusing downgrade | This backup file is older than the records on this device. Restore a newer backup or confirm that you want the older one. |
| `storage/resilientStorageAdapter.ts` | Refusing to migrate a newer pool downward | This backup file was made by a newer app version. Update the app before you restore it. |
| `storage/resilientStorageAdapter.ts` | Portable storage bundle checksum verification failed | This backup file is damaged or was changed after it was made. Make a new backup file. |
| `storage/resilientStorageAdapter.ts` | Portable storage bundle SHA-256 verification failed | This backup file is damaged or was changed after it was made. Make a new backup file. |
| `storage/resilientStorageAdapter.ts` | Portable storage bundle restore failed (…) and the previous entries could not be restored (…) | The restore failed and the app could not put your previous records back. Do not add records; restore a backup file now. |
| `utils/canvasUtils.ts` | Could not decode image in this browser. | The app could not open this image in this browser. Try another browser or a different image. |
| `utils/canvasUtils.ts` | 2D Canvas context is unavailable. | This browser cannot prepare the image for scanning. Try another browser or a different image. |
| `primitives/genericSync.ts` | Payload is not a valid P2P or delta outbox message. | The sync message could not be read. Send it again from the other device. |
| `primitives/genericSync.ts` | Peer payload contains … operations, exceeding the … safety limit. | The other device sent too many changes to sync. Sync a smaller set of changes. |
| `primitives/genericSync.ts` | Paste a peer connection code first. | Paste the connection code from the other device first. Then try again. |
| `primitives/genericSync.ts` | Invalid LAN P2P pairing code. | The pairing code is not valid. Check the code and try again. |
| `primitives/genericSync.ts` | Copy the full … token from your peer device. | Copy the whole connection code from the other device and paste it here. |
| `storage/lanWebRtcTransport.ts` | Peer link open (…) | The link to the other device is open. You can send changes now. |
| `storage/lanWebRtcTransport.ts` | Peer disconnected | The other device disconnected. Reconnect the devices and try again. |
| `storage/lanWebRtcTransport.ts` | WebRTC DataChannel transport error. | The direct connection to the other device failed. Reconnect and try again. |
| `storage/lanWebRtcTransport.ts` | WebRTC DataChannel is not supported in this browser. | This browser cannot make a direct device connection. Use a shared folder or a sync file instead. |
| `storage/lanWebRtcTransport.ts` | Use LAN Folder Sync or Delta JSON instead. | Use a shared folder or a sync file instead. |
| `storage/lanWebRtcTransport.ts` | LAN peer connection failed. | The app could not connect to the other device. Check that both devices use the same Wi-Fi network. |
| `storage/lanWebRtcTransport.ts` | Verify both devices are on the same Wi-Fi/LAN. | Check that both devices use the same Wi-Fi network. |
| `storage/lanWebRtcTransport.ts` | Failed to generate local WebRTC offer SDP. | The app could not make the connection offer. Check the connection and try again. |
| `storage/lanWebRtcTransport.ts` | Expected a peer Offer code (`…`) from the initiating device. | The other device needs to send an Offer code before you paste one here. Create the Offer code on the other device and copy it. |
| `storage/lanWebRtcTransport.ts` | Failed to generate local WebRTC answer SDP. | The app could not make the connection reply. Check the connection and try again. |
| `storage/lanWebRtcTransport.ts` | Create a LAN Offer code first before applying a peer Answer code. | Create an Offer code on this device first. Then paste the other device's Answer code. |
| `storage/lanWebRtcTransport.ts` | Expected a peer Answer code (`…`) from the joining device. | This is not an Answer code from the other device. Paste the Answer code shown on the other device. |
| `storage/lanWebRtcTransport.ts` | Connecting to …... | The app is connecting to the other device. Keep both devices open until the link is ready. |
| `storage/lanWebRtcTransport.ts` | LAN DataChannel is not open yet. | The connection to the other device is not ready. Finish connecting the devices first. |
| `storage/lanWebRtcTransport.ts` | Complete pairing first. | Connect the two devices first. |
| `features/google-calendar/googleCalendarTransport.ts` | This build has no Google OAuth Client ID. | Google sign-in is not set up in this app. Open Settings to add the Google sign-in details, or ask your helper to do it. |
| `features/google-calendar/googleCalendarTransport.ts` | Set one in Settings (self-hosted builds) or paste an access token. | Open Settings and enter the Google sign-in details, or paste the sign-in key. Then connect Google Calendar again. |
| `features/google-calendar/googleCalendarTransport.ts` | WebCrypto PKCE is unavailable here; paste an access token instead. | This browser cannot complete Google sign-in safely. Paste the Google sign-in key instead. |
| `features/google-calendar/googleCalendarTransport.ts` | Session storage is blocked here, so the redirect cannot be verified; paste an access token instead. | This browser blocks the data Google sign-in needs. Paste the Google sign-in key instead. |
| `features/google-calendar/googleCalendarTransport.ts` | The saved Google sign-in request could not be read. | The app could not read the saved Google sign-in step. Press Connect to try again. |
| `features/google-calendar/googleCalendarTransport.ts` | The Google sign-in response did not match this request. | Google sent a sign-in reply for a different request. Press Connect to try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google sign-in did not return a code. | Google did not send the sign-in result the app needs. Press Connect to try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google sign-in was refused (…). | Google refused the sign-in. Check your Google account and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | The Google sign-in response did not match this device. | Google sent a sign-in reply for a different device. Press Connect to try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google refused the token exchange (…). | Google refused the sign-in. Check your Google account and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google returned no access token. | Google did not complete sign-in. Press Connect and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Could not load Google calendars (…). | The app could not load your Google calendars. Press Connect and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google Calendar session expired. | Your Google Calendar connection expired. Sign in again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google Calendar returned status …. | Google Calendar did not answer correctly. Wait a moment and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Network connection failed. | The app could not reach the internet. Check your connection and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Could not read Google Calendar events (…). | The app could not read your Google Calendar events. Press Connect and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google Calendar API is not enabled for this project. | Google Calendar access is not turned on for this app. Turn it on in your Google Cloud settings. |
| `features/google-calendar/googleCalendarTransport.ts` | Enable the Google Calendar API in Google Cloud console, then sign in again. | Turn on Google Calendar access in your Google Cloud settings. Then press Connect and sign in again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google Calendar did not grant permission for this read. | Google Calendar did not allow the app to read events. Sign out and connect again. |
| `features/google-calendar/googleCalendarTransport.ts` | Could not load Google calendars | The app could not load your Google calendars. Press Connect and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Could not read events from … | The app could not read events from this calendar. Press Connect and try again. |

Count: 372 of 372 entries on this page are rewritten. 0 still need plain words.

Read-out-loud pass complete for `docs/agent/state/SHAPE-63-READ-OUT-LOUD-2026-12-25.md`: all 372 entries have plain rewrites dated 2026-12-25.

#### Save (68 of 372)

| Engine file | Original sentence | Plain replacement |
| --- | --- | --- |
| `storage/storageWatch.ts` | The device is full, so the last save did not reach storage. | The device is full, so the app could not save your last change. Save a backup file now. |
| `storage/storageWatch.ts` | Export a backup now. | Save a backup file now. Choose a folder or drive with free space. |
| `storage/storageWatch.ts` | The saved database could not be read. | The app could not read your saved records. Save a backup file now. |
| `storage/storageWatch.ts` | A copy is kept here. | A copy of the unreadable records is kept in this browser. Save a backup file now. |
| `storage/storageWatch.ts` | Export a backup now. | Save a backup file now. Keep it somewhere safe. |
| `storage/storageWatch.ts` | The database driver did not load, so this store holds none of your records. | The app's saving did not start, so no records are saved here. Save or restore a backup file now. |
| `storage/storageWatch.ts` | Export a backup now. | Save a backup file now. Restore it after you reload the app. |
| `storage/storageWatch.ts` | Another tab is saving. | Another browser tab is saving right now. Wait for it to finish, then try again. |
| `storage/storageWatch.ts` | This tab is read-only. | This tab cannot save until the other tab finishes. Wait a moment and try again. |
| `storage/crossTabSync.ts` | Another tab is saving. | Another browser tab is saving right now. Wait for it to finish, then try again. |
| `storage/crossTabSync.ts` | This tab is read-only for now. | This tab cannot save for now. Wait for the other tab to finish and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB is unavailable in this environment | This browser cannot keep app records for you. Use a browser that allows saved site data or open the installed app. |
| `storage/browserStorageAdapters.ts` | Failed to open IndexedDB database | The app could not open its saved records. Close other tabs and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB failed to initialize | The app could not start saving records. Reload the page and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB read failed | The app could not read your saved data. Reload the page and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB clear failed | The app could not clear saved data. Reload the page and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB clear transaction failed | The app could not finish clearing saved data. Reload the page and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB keys query failed | The app could not list saved records. Reload the page and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB count failed | The app could not count saved records. Reload the page and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB batch transaction aborted | The app stopped a group of saves before they finished. Check free space and try again. |
| `storage/browserStorageAdapters.ts` | IndexedDB batch transaction failed | The app could not finish saving a group of changes. Try again. |
| `storage/browserStorageAdapters.ts` | OPFS is not supported in this runtime | This browser cannot open file saving for app data. Use a supported browser or the installed app. |
| `storage/browserStorageAdapters.ts` | OPFS root directory unavailable | The app could not open its file saving folder. Reload the page and try again. |
| `storage/resilientStorageAdapter.ts` | Failed to initialize iOS native storage bridge | The installed app could not start saving records. Reload the app and try again. |
| `storage/resilientStorageAdapter.ts` | iOS WKWebView requires native SQLite storage bridge to avoid 7-day WebKit eviction | The in-app browser cannot keep data safely for seven days without the app's built-in saving. Open the app in the installed shell. |
| `storage/resilientStorageAdapter.ts` | iOS WKWebView requires a working native SQLite storage bridge; refusing evictable browser storage fallback | The app needs its built-in saving feature to keep records safe, but it did not start. Open the installed app and reload it. |
| `storage/resilientStorageAdapter.ts` | Pre-pool snapshot verification failed | The app could not check its first backup copy before starting. Reload the app and try again. |
| `storage/resilientStorageAdapter.ts` | OPFS SAH-pool init timed out after …ms | The app's file saving took too long to start. Reload the app and try again. |
| `storage/resilientStorageAdapter.ts` | init failed | The app's saving setup failed. Reload the app and try again. |
| `storage/resilientStorageAdapter.ts` | Falling back from the OPFS SAH-pool VFS: … | The app could not start its fast file saving, so it is using a slower option. Check free space and reload the app. |
| `storage/resilientStorageAdapter.ts` | The saved database could not be read; a copy is kept at … | The app could not read the saved records, so it kept a copy for safety. Save or restore a backup file now. |
| `storage/resilientStorageAdapter.ts` | Falling back from …: … | The app could not use one saving option, so it is using another. Reload the app if saving fails. |
| `storage/resilientStorageAdapter.ts` | No persistent storage adapter is available in the current environment | The app found no a place to keep records on this device. Free some space and reload the app. |
| `storage/sqliteWasmStorageAdapter.ts` | SQLite WASM database failed to initialize | The app's fast local saving did not start. Reload the app and try again. |
| `storage/sqliteWasmStorageAdapter.ts` | Invalid SQLite 3 binary file header | The saved records file is damaged or not an app file. Restore a backup file instead. |
| `storage/sqliteOpfsVfsAdapter.ts` | OPFS SAH-pool VFS is not supported in this runtime | This browser cannot save files on this device. Use a supported browser or the installed app. |
| `storage/sqliteOpfsVfsAdapter.ts` | OPFS SAH-pool database failed PRAGMA integrity_check | The fast local saving failed its health check. Restore a backup file before you add records. |
| `storage/sqliteOpfsVfsAdapter.ts` | Refusing to open pool with newer format version … (supported …) | This data was saved by a newer app version this app cannot open. Update the app or use a backup file. |
| `storage/sqliteOpfsVfsAdapter.ts` | Refusing to import snapshot with newer format version … | This backup was made by a newer app version this app cannot read. Update the app before you restore it. |
| `storage/sqliteOpfsVfsAdapter.ts` | OPFS SAH-pool VFS adapter is not initialized | The app's file saving is not ready. Reload the app and try again. |
| `storage/opfsStream.ts` | FileReader did not return an ArrayBuffer. | The browser could not read the file. Reload the page and try again. |
| `storage/opfsStream.ts` | Failed to read binary blob. | The app could not read the saved file. Reload the page and try again. |
| `storage/opfsStream.ts` | Binary blob read aborted. | The app stopped reading the saved file. Try the action again. |
| `storage/opfsStream.ts` | Blob binary reader is unavailable in this browser. | This browser cannot read saved files for the app. Use a supported browser or the installed app. |
| `storage/opfsStream.ts` | Failed to read text blob. | The app could not read the saved text. Reload the page and try again. |
| `storage/opfsStream.ts` | Text blob read aborted. | The app stopped reading the saved text. Try the action again. |
| `storage/opfsStream.ts` | navigator.storage.getDirectory is unavailable | This browser cannot open its file saving folder. Use a supported browser or the installed app. |
| `storage/opfsStream.ts` | OPFS root directory returned null | The browser did not return a file saving folder. Reload the page and try again. |
| `storage/opfsStream.ts` | OPFS root resolver rejected — using fallback storage | The app could not open its saved-file folder and is using a backup method. Reload the page, then save a backup file. |
| `storage/opfsStream.ts` | Could not open Origin Private File System root directory — using fallback storage | The app could not open its saved-file folder and is using a backup method. Reload the page, then save a backup file. |
| `storage/opfsStream.ts` | Failed to create OPFS writable stream — falling back to sync handle | The app could not start a file write and is using another method. Reload the page if saving fails. |
| `storage/opfsStream.ts` | OPFS file handle supports neither createWritable nor createSyncAccessHandle. | This browser cannot write the file the way the app needs. Use a supported browser or the installed app. |
| `storage/opfsStream.ts` | OPFS chunk writer is already closed. | The app tried to write to a file that was already closed. Reload the page and try again. |
| `storage/nativeBridgeStorageAdapter.ts` | Native storage bridge is unavailable | The installed app's saving is not available. Reload the app and try again. |
| `storage/nativeBridgeStorageAdapter.ts` | Native storage bridge is not configured in this environment | The installed app's saving is not set up in this browser. Open the installed app instead. |
| `storage/nativeBridgeStorageAdapter.ts` | Native storage bridge write failed | The app could not save your change in its space. Free some space and try again. |
| `storage/nativeBridgeStorageAdapter.ts` | Native storage bridge delete failed | The app could not delete the saved item. Reload the app and try again. |
| `bridge/platformBridge.ts` | Rejected malformed external URL | The app blocked a bad web address. Check the link and try again. |
| `bridge/platformBridge.ts` | Blocked external URL with disallowed protocol: … | The app blocked a link with an unsafe address type. Check the link and try again. |
| `bridge/platformBridge.ts` | Desktop host threw while opening an external URL | The desktop app could not open the link. Copy the link and open it in your browser. |
| `bridge/platformBridge.ts` | Android host threw while posting an external-URL envelope | The Android app could not open the link. Copy the link and open it in your browser. |
| `bridge/platformBridge.ts` | Back handler threw an error | The app could not handle the Back button. Close this screen and try again. |
| `bridge/platformBridge.ts` | Storage bridge handler failed | The app could not reach its saved data. Reload the app and try again. |
| `bridge/platformBridge.ts` | Desktop storage bridge failed | The desktop app could not reach its saved data. Reload the app and try again. |
| `bridge/platformBridge.ts` | iOS native storage operation "…" timed out after …ms | The app took too long to reach its saved data. Reload the app and try again. |
| `bridge/platformBridge.ts` | iOS native storage bridge timed out after …ms | The app took too long to reach its saved data. Reload the app and try again. |
| `bridge/platformBridge.ts` | iOS storage bridge postMessage failed | The app could not send your data to be saved. Reload the app and try again. |
| `bridge/platformBridge.ts` | Native storage bridge is not configured in this environment | The installed app's saving is not set up in this browser. Open the installed app instead. |

#### Backup (14 of 372)

| Engine file | Original sentence | Plain replacement |
| --- | --- | --- |
| `primitives/crypto.ts` | SHA-256 stream already finalized | The app could not finish the backup file. Try making the backup again. |
| `primitives/crypto.ts` | Passphrase encryption (Web Crypto AES-GCM) is unavailable in this browser context. | This browser cannot make a password-protected backup. Use another browser or save an unprotected backup file. |
| `bridge/platformBridge.ts` | Native binary export failed | The installed app could not save the file. Check free space and try again. |
| `bridge/platformBridge.ts` | Desktop binary export failed | The desktop app could not save the file. Check the save location and try again. |
| `bridge/platformBridge.ts` | Android binary export failed | The Android app could not save the file. Check free space and try again. |
| `bridge/platformBridge.ts` | Share canceled by user | You canceled sharing. Try again when you are ready. |
| `bridge/platformBridge.ts` | Blob download failed | The browser could not download the file. Check your connection and try again. |
| `bridge/platformBridge.ts` | Export APIs unavailable in current runtime | This browser cannot save or share files here. Use a supported browser or the installed app. |
| `bridge/platformBridge.ts` | Native print handler failed | The installed app could not print. Check the printer and try again. |
| `bridge/platformBridge.ts` | Desktop print handler failed | The desktop app could not print. Check the printer and try again. |
| `bridge/platformBridge.ts` | Android print postMessage failed | The Android app could not send the print request. Try printing again. |
| `bridge/desktopBridgeAdapter.ts` | Electron export returned false | The desktop app did not save the file. Check the save location and try again. |
| `bridge/desktopBridgeAdapter.ts` | Tauri export returned false | The desktop app did not save the file. Check the save location and try again. |
| `primitives/qrCodec.ts` | QR payload of … bytes exceeds maximum supported Version 14 capacity. | This code has too much data to fit. Use a shorter code or split the data. |

#### Restore (78 of 372)

| Engine file | Original sentence | Plain replacement |
| --- | --- | --- |
| `primitives/crypto.ts` | Encrypted payload header is damaged or incomplete. | This backup file is damaged and cannot be opened. Make a new backup file. |
| `primitives/crypto.ts` | Encrypted file asks for only … key-derivation rounds, below the … minimum this app accepts — the header is damaged or the file was not written by this app. | This backup file has damaged security settings. Make a new backup file and do not trust this one. |
| `primitives/crypto.ts` | Encrypted file asks for … key-derivation rounds; this app refuses anything above …. | This backup file uses security settings this app cannot read. Update the app or make a new backup file. |
| `primitives/crypto.ts` | Passphrase required to unlock encrypted file. | This backup file needs a password. Enter the password to open it. |
| `primitives/crypto.ts` | Incorrect passphrase or corrupted encrypted archive. Verify the passphrase and try again. | The password is wrong or the file is damaged. Check the password and try again. |
| `codecs/archiveAndCsvUtils.ts` | Import archives contain more than … files and were rejected to protect memory. | This folder or archive has too many files to import. Unpack it and import fewer files at a time. |
| `codecs/archiveAndCsvUtils.ts` | Total extracted import data exceeded the rational … MB limit. | The files unpack to more than … MB. Import fewer files at a time. |
| `codecs/archiveAndCsvUtils.ts` | CSV payload exceeds maximum byte limit (…) | This spreadsheet file is larger than … bytes. Split it into smaller files and try again. |
| `codecs/archiveAndCsvUtils.ts` | Text table is over the … MB limit and cannot be imported. | This spreadsheet file is over … MB. Save a smaller file and import it. |
| `codecs/archiveAndCsvUtils.ts` | Spreadsheet table exceeds the …-row safety limit. | This file has more than … rows. Split it into smaller files and import them one at a time. |
| `codecs/archiveAndCsvUtils.ts` | Spreadsheet table ends inside a quoted field opened on row …: add the closing quote or remove it. | A quoted value starting on row … is not closed. Add the missing quote in the file and try again. |
| `codecs/archiveAndCsvUtils.ts` | row … has … cells but the header has …, so the row was not imported — check for a comma that is not inside quotes | Row … has a different number of columns than the first row. Check that row for extra or missing commas and try again. |
| `features/csv-importer/csvImporter.ts` | Field "…" expects a valid number | The value in column … is not a number. Fix that column and try importing again. |
| `features/csv-importer/csvImporter.ts` | Field "…" expects an integer | Column … needs a whole number. Fix that column and try again. |
| `features/csv-importer/csvImporter.ts` | Field "…" expects a boolean value | Column … needs a yes or no value. Fix that column and try again. |
| `features/csv-importer/csvImporter.ts` | Field "…" has an unrecognized date format | Column … has a date the app cannot read. Use a date like YYYY-MM-DD and try again. |
| `features/csv-importer/csvImporter.ts` | Field "…" must be one of: … | Column … has a value the app does not allow. Use one of the listed values and try again. |
| `features/csv-importer/csvImporter.ts` | Required field "…" is missing | Column … is required but empty. Fill in that column and try again. |
| `features/csv-importer/csvParser.ts` | CSV payload exceeds maximum byte limit (…) | This spreadsheet file is larger than … bytes. Split it into smaller files and try again. |
| `features/csv-importer/csvParser.ts` | CSV text exceeds maximum byte limit (…) | This spreadsheet file is larger than … bytes. Split it into smaller files and try again. |
| `features/csv-importer/csvParser.ts` | CSV table exceeds maximum row limit (…) | This spreadsheet file has more than … rows. Split it into smaller files and try again. |
| `features/csv-importer/csvParser.ts` | CSV ends inside a quoted field opened on row …: add the closing quote or remove it. | A quoted value starting on row … is not closed. Add the missing quote in the file and try again. |
| `features/backup-vault/portableVault.ts` | Missing vault-backup.json inside compressed vault archive | This backup file is not a complete app backup. Make a new backup file and try again. |
| `features/backup-vault/portableVault.ts` | Invalid portable vault envelope | This backup file is not valid. Check that you chose the right file and try again. |
| `features/backup-vault/portableVault.ts` | Unsupported portable vault format | This backup file was made by a version this app cannot read. Update the app or make a new backup. |
| `features/backup-vault/portableVault.ts` | Vault app format mismatch (expected …) | This backup file belongs to a different app. Open it in the app that made it. |
| `features/backup-vault/portableVault.ts` | Portable vault SHA-256 verification failed | This backup file is damaged or was changed after it was made. Make a new backup file and do not use this one. |
| `features/qr-scanner/qrScanner.ts` | Camera permission was denied. | The app cannot use the camera because permission was denied. Allow camera access in the browser and try again. |
| `features/qr-scanner/qrScanner.ts` | Camera is not available. | The app could not find a camera. Check that a camera is connected and not in use, then try again. |
| `features/qr-scanner/qrScanner.ts` | No QR code was found. | The app could not find the code. Hold the code steady in view and try again. |
| `features/qr-scanner/qrScanner.ts` | Frame data is not a valid RGBA image. | The camera image could not be read. Try again or choose a different code. |
| `features/qr-scanner/qrScanner.ts` | QR decoding failed. | The app could not read the code. Wipe the lens and try again. |
| `features/qr-scanner/qrScanner.ts` | The scan session is not active. | The scan has stopped. Start the scan again. |
| `features/qr-scanner/qrScanner.ts` | The frame source failed. | The camera stopped sending images. Close the scanner and open it again. |
| `features/qr-scanner/qrScanner.ts` | No QR code was found in … consecutive frames. | The app could not find the code. Hold it still and try again. |
| `features/qr-scanner/qrScannerBrowser.ts` | Camera permission was denied. | The app cannot use the camera because permission was denied. Allow camera access in the browser and try again. |
| `features/qr-scanner/qrScannerBrowser.ts` | Camera is not available. | The app could not find a camera. Check that a camera is connected and not in use, then try again. |
| `features/qr-scanner/qrScannerBrowser.ts` | No QR code was found. | The app could not find the code. Hold the code steady in view and try again. |
| `features/qr-scanner/qrScannerBrowser.ts` | Image pixels are not a valid RGBA frame. | The image could not be read as a camera picture. Choose a different image. |
| `features/qr-scanner/qrScannerBrowser.ts` | QR decoding failed. | The app could not read the code. Wipe the lens and try again. |
| `features/qr-scanner/qrScannerBrowser.ts` | The scan session is not active. | The scan has stopped. Start the scan again. |
| `features/qr-scanner/qrScannerBrowser.ts` | The browser QR adapter failed. | The browser could not scan the code. Try another browser or enter the code by hand. |
| `features/qr-scanner/qrScannerBrowser.ts` | This browser does not support the requested QR scanner feature. | This browser cannot scan codes with the camera. Enter the code by hand or try another browser. |
| `features/qr-scanner/qrScannerBrowser.ts` | The image could not be decoded. | The app could not open this image. Choose a different image. |
| `primitives/sanitization.ts` | Could not read "…": file size is not valid. | The app could not read file …. Check the file and choose it again. |
| `primitives/sanitization.ts` | File "…" is empty (0 bytes). | File … is empty. Choose a file that contains data. |
| `primitives/sanitization.ts` | File "…" is …, which is over the … limit for …. | File … is larger than the … limit for …. Choose a smaller file. |
| `primitives/sanitization.ts` | File "…" is too small (… bytes) for a SQLite backup. | File … is too small to be an app backup. Choose a full backup file. |
| `primitives/sanitization.ts` | Pick a full .SQLITE backup. | Choose a full backup file made by this app. |
| `primitives/sanitization.ts` | File "…" does not have a valid SQLite 3 database header. | File … is not an app backup. Choose a backup file made by this app. |
| `primitives/sanitization.ts` | Select a .sqlite or .db file exported by this app. | Choose a backup file saved by this app. |
| `primitives/sanitization.ts` | File "…" is cut short: its header names … bytes and the file holds …. | File … is incomplete. Choose the complete backup file. |
| `primitives/sanitization.ts` | Entry "…" inside "…" is damaged: its size does not match its header. | A file inside backup … is damaged. Choose another backup file. |
| `primitives/sanitization.ts` | ZIP archive "…" contains more than … entries and was rejected to prevent resource exhaustion. | Backup … contains too many files to open safely. Choose a smaller backup file. |
| `primitives/sanitization.ts` | Entry "…" inside "…" expands to …, exceeding the … per-file limit. | A file inside backup … is too large. Choose another backup file. |
| `primitives/sanitization.ts` | ZIP archive "…" expands beyond the … safety limit. | Backup … is too large to open safely. Choose another backup file. |
| `primitives/sanitization.ts` | Entry "…" inside "…" exceeds the … decompressed file limit. | A file inside backup … is too large after unpacking. Choose another backup file. |
| `primitives/sanitization.ts` | ZIP archive "…" decompressed to more than … and was rejected. | Backup … unpacked to more data than the app allows. Choose another backup file. |
| `primitives/sanitization.ts` | Could not open ZIP archive "…". | The app could not open backup …. Make sure it is a complete backup file and try again. |
| `primitives/sanitization.ts` | Ensure the file is a valid, uncorrupted .zip archive. | Make sure you chose a complete backup file made by this app. |
| `primitives/pdfDocumentExtractor.ts` | Selected PDF file is empty (0 bytes). | This document is empty. Choose another file. |
| `primitives/pdfDocumentExtractor.ts` | PDF exceeds the … MB mobile scan limit. | This document is larger than … MB, the scan limit. Choose a smaller file. |
| `primitives/pdfDocumentExtractor.ts` | Scan or export individual pages as JPG/PNG images instead. | Save the pages as pictures and scan them instead. |
| `primitives/pdfDocumentExtractor.ts` | File does not start with a valid %PDF header. | This is not a document file the app can read. Choose another document. |
| `primitives/pdfDocumentExtractor.ts` | Export or screenshot the page as a JPG/PNG image and scan it here. | Take a screenshot of the page, save it as a picture, and scan that picture here. |
| `primitives/pdfDocumentExtractor.ts` | PDF has … pages; scanned the first … pages to protect mobile memory. | This document has … pages, so the app scanned only the first …. Scan the remaining pages in smaller files. |
| `primitives/pdfDocumentExtractor.ts` | No searchable text or embedded JPEG page scans were found in this PDF (it may use CCITT/JBIG2 fax compression or vector outlines). | The app found no text or page images it can read in this document. It may use a layout the scanner does not support. |
| `primitives/pdfDocumentExtractor.ts` | Take a screenshot or export the page as JPG/PNG and scan it here. | Take a screenshot of the page, save it as a picture, and scan that picture here. |
| `storage/resilientStorageAdapter.ts` | Invalid portable storage bundle format | This backup file is not valid. Check that you chose the right file and try again. |
| `storage/resilientStorageAdapter.ts` | Portable storage bundle holds an unreadable entry | Part of this backup file cannot be read. Make a new backup file and try again. |
| `storage/resilientStorageAdapter.ts` | Portable storage bundle entry count does not match its entries | This backup file is incomplete or damaged. Make a new backup file and try again. |
| `storage/resilientStorageAdapter.ts` | Portable storage bundle epoch is older than the current pool; refusing downgrade | This backup file is older than the records on this device. Restore a newer backup or confirm that you want the older one. |
| `storage/resilientStorageAdapter.ts` | Refusing to migrate a newer pool downward | This backup file was made by a newer app version. Update the app before you restore it. |
| `storage/resilientStorageAdapter.ts` | Portable storage bundle checksum verification failed | This backup file is damaged or was changed after it was made. Make a new backup file. |
| `storage/resilientStorageAdapter.ts` | Portable storage bundle SHA-256 verification failed | This backup file is damaged or was changed after it was made. Make a new backup file. |
| `storage/resilientStorageAdapter.ts` | Portable storage bundle restore failed (…) and the previous entries could not be restored (…) | The restore failed and the app could not put your previous records back. Do not add records; restore a backup file now. |
| `utils/canvasUtils.ts` | Could not decode image in this browser. | The app could not open this image in this browser. Try another browser or a different image. |
| `utils/canvasUtils.ts` | 2D Canvas context is unavailable. | This browser cannot prepare the image for scanning. Try another browser or a different image. |

#### Sync (41 of 372)

| Engine file | Original sentence | Plain replacement |
| --- | --- | --- |
| `primitives/genericSync.ts` | Payload is not a valid P2P or delta outbox message. | The sync message could not be read. Send it again from the other device. |
| `primitives/genericSync.ts` | Peer payload contains … operations, exceeding the … safety limit. | The other device sent too many changes to sync. Sync a smaller set of changes. |
| `primitives/genericSync.ts` | Paste a peer connection code first. | Paste the connection code from the other device first. Then try again. |
| `primitives/genericSync.ts` | Invalid LAN P2P pairing code. | The pairing code is not valid. Check the code and try again. |
| `primitives/genericSync.ts` | Copy the full … token from your peer device. | Copy the whole connection code from the other device and paste it here. |
| `storage/lanWebRtcTransport.ts` | Peer link open (…) | The link to the other device is open. You can send changes now. |
| `storage/lanWebRtcTransport.ts` | Peer disconnected | The other device disconnected. Reconnect the devices and try again. |
| `storage/lanWebRtcTransport.ts` | WebRTC DataChannel transport error. | The direct connection to the other device failed. Reconnect and try again. |
| `storage/lanWebRtcTransport.ts` | WebRTC DataChannel is not supported in this browser. | This browser cannot make a direct device connection. Use a shared folder or a sync file instead. |
| `storage/lanWebRtcTransport.ts` | Use LAN Folder Sync or Delta JSON instead. | Use a shared folder or a sync file instead. |
| `storage/lanWebRtcTransport.ts` | LAN peer connection failed. | The app could not connect to the other device. Check that both devices use the same Wi-Fi network. |
| `storage/lanWebRtcTransport.ts` | Verify both devices are on the same Wi-Fi/LAN. | Check that both devices use the same Wi-Fi network. |
| `storage/lanWebRtcTransport.ts` | Failed to generate local WebRTC offer SDP. | The app could not make the connection offer. Check the connection and try again. |
| `storage/lanWebRtcTransport.ts` | Expected a peer Offer code (`…`) from the initiating device. | The other device needs to send an Offer code before you paste one here. Create the Offer code on the other device and copy it. |
| `storage/lanWebRtcTransport.ts` | Failed to generate local WebRTC answer SDP. | The app could not make the connection reply. Check the connection and try again. |
| `storage/lanWebRtcTransport.ts` | Create a LAN Offer code first before applying a peer Answer code. | Create an Offer code on this device first. Then paste the other device's Answer code. |
| `storage/lanWebRtcTransport.ts` | Expected a peer Answer code (`…`) from the joining device. | This is not an Answer code from the other device. Paste the Answer code shown on the other device. |
| `storage/lanWebRtcTransport.ts` | Connecting to …... | The app is connecting to the other device. Keep both devices open until the link is ready. |
| `storage/lanWebRtcTransport.ts` | LAN DataChannel is not open yet. | The connection to the other device is not ready. Finish connecting the devices first. |
| `storage/lanWebRtcTransport.ts` | Complete pairing first. | Connect the two devices first. |
| `features/google-calendar/googleCalendarTransport.ts` | This build has no Google OAuth Client ID. | Google sign-in is not set up in this app. Open Settings to add the Google sign-in details, or ask your helper to do it. |
| `features/google-calendar/googleCalendarTransport.ts` | Set one in Settings (self-hosted builds) or paste an access token. | Open Settings and enter the Google sign-in details, or paste the sign-in key. Then connect Google Calendar again. |
| `features/google-calendar/googleCalendarTransport.ts` | WebCrypto PKCE is unavailable here; paste an access token instead. | This browser cannot complete Google sign-in safely. Paste the Google sign-in key instead. |
| `features/google-calendar/googleCalendarTransport.ts` | Session storage is blocked here, so the redirect cannot be verified; paste an access token instead. | This browser blocks the data Google sign-in needs. Paste the Google sign-in key instead. |
| `features/google-calendar/googleCalendarTransport.ts` | The saved Google sign-in request could not be read. | The app could not read the saved Google sign-in step. Press Connect to try again. |
| `features/google-calendar/googleCalendarTransport.ts` | The Google sign-in response did not match this request. | Google sent a sign-in reply for a different request. Press Connect to try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google sign-in did not return a code. | Google did not send the sign-in result the app needs. Press Connect to try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google sign-in was refused (…). | Google refused the sign-in. Check your Google account and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | The Google sign-in response did not match this device. | Google sent a sign-in reply for a different device. Press Connect to try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google refused the token exchange (…). | Google refused the sign-in. Check your Google account and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google returned no access token. | Google did not complete sign-in. Press Connect and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Could not load Google calendars (…). | The app could not load your Google calendars. Press Connect and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google Calendar session expired. | Your Google Calendar connection expired. Sign in again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google Calendar returned status …. | Google Calendar did not answer correctly. Wait a moment and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Network connection failed. | The app could not reach the internet. Check your connection and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Could not read Google Calendar events (…). | The app could not read your Google Calendar events. Press Connect and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google Calendar API is not enabled for this project. | Google Calendar access is not turned on for this app. Turn it on in your Google Cloud settings. |
| `features/google-calendar/googleCalendarTransport.ts` | Enable the Google Calendar API in Google Cloud console, then sign in again. | Turn on Google Calendar access in your Google Cloud settings. Then press Connect and sign in again. |
| `features/google-calendar/googleCalendarTransport.ts` | Google Calendar did not grant permission for this read. | Google Calendar did not allow the app to read events. Sign out and connect again. |
| `features/google-calendar/googleCalendarTransport.ts` | Could not load Google calendars | The app could not load your Google calendars. Press Connect and try again. |
| `features/google-calendar/googleCalendarTransport.ts` | Could not read events from … | The app could not read events from this calendar. Press Connect and try again. |

## PART 2 — FOR AI / DEVELOPERS

- **Tip:** `14ba5b97b323d45e60d9330f1628c10e7637d367` (`14ba5b97b`). Branch `shape63-work`.
- **Engine baseline:** `b0d65fc8cdcb10beeda46da257a0f30b87661b22` (`v0.1.0-alpha.4`), same copy shape 52 counted. **Current `main`:** `c169fd134e9545969fc58eef957d659212bfaf93`; codeload tar unpacked into `/tmp/shape63` (225 files, no clone), read only.
- **Totals:** 539 sentences / 493 text units / 28 files; **372 flagged** (68.9%) and 167 not flagged. Path buckets: first run 171, save 68, backup 14, restore 78, sync 41. Flagged file count 27 of 28; `features/document-export/htmlPrintPackage.ts` has 0 flagged (`Printable Document` is plain).
- **Reachability split:** 256 flagged sentences in files shape 52 marks reachable (mixed files still contain never-shown overrides); 116 flagged in files shape 52 marks never shown. Shape 52 reachable totals cited: browser 176/219, tiers 43/49, profile 42/45, storageWatch 6/9, crossTab 2/2, LAN 15/15.
- **Per-file check against shape 52 counts:**
| Engine file | Shape 52 sentences | Need plain words | Already plain | Path split |
| --- | ---: | ---: | ---: | --- |
| `primitives/browserRuntimeSurfaces.ts` | 219 | 101 | 118 | First run 101 |
| `primitives/deviceCapabilityTiers.ts` | 49 | 30 | 19 | First run 30 |
| `primitives/deviceCapabilityProfile.ts` | 45 | 40 | 5 | First run 40 |
| `primitives/crypto.ts` | 8 | 7 | 1 | Backup 2, Restore 5 |
| `codecs/archiveAndCsvUtils.ts` | 7 | 7 | 0 | Restore 7 |
| `features/csv-importer/csvImporter.ts` | 6 | 6 | 0 | Restore 6 |
| `features/csv-importer/csvParser.ts` | 4 | 4 | 0 | Restore 4 |
| `features/backup-vault/portableVault.ts` | 5 | 5 | 0 | Restore 5 |
| `features/document-export/htmlPrintPackage.ts` | 1 | 0 | 1 | — |
| `features/qr-scanner/qrScanner.ts` | 8 | 8 | 0 | Restore 8 |
| `features/qr-scanner/qrScannerBrowser.ts` | 9 | 9 | 0 | Restore 9 |
| `primitives/sanitization.ts` | 21 | 16 | 5 | Restore 16 |
| `primitives/pdfDocumentExtractor.ts` | 9 | 8 | 1 | Restore 8 |
| `primitives/genericSync.ts` | 5 | 5 | 0 | Sync 5 |
| `storage/lanWebRtcTransport.ts` | 15 | 15 | 0 | Sync 15 |
| `storage/storageWatch.ts` | 9 | 9 | 0 | Save 9 |
| `storage/crossTabSync.ts` | 2 | 2 | 0 | Save 2 |
| `storage/browserStorageAdapters.ts` | 12 | 12 | 0 | Save 12 |
| `storage/resilientStorageAdapter.ts` | 18 | 18 | 0 | Save 10, Restore 8 |
| `storage/sqliteWasmStorageAdapter.ts` | 2 | 2 | 0 | Save 2 |
| `storage/sqliteOpfsVfsAdapter.ts` | 5 | 5 | 0 | Save 5 |
| `storage/opfsStream.ts` | 13 | 13 | 0 | Save 13 |
| `storage/nativeBridgeStorageAdapter.ts` | 4 | 4 | 0 | Save 4 |
| `bridge/platformBridge.ts` | 20 | 20 | 0 | Save 11, Backup 9 |
| `bridge/desktopBridgeAdapter.ts` | 2 | 2 | 0 | Backup 2 |
| `features/google-calendar/googleCalendarTransport.ts` | 37 | 21 | 16 | Sync 21 |
| `primitives/qrCodec.ts` | 2 | 1 | 1 | Backup 1 |
| `utils/canvasUtils.ts` | 2 | 2 | 0 | Restore 2 |
| **Totals (28 files)** | **539** | **372** | **167** | **first run 171, save 68, backup 14, restore 78, sync 41** |
- **How the list was built:** scratch string-literal extraction across the 28 baseline files at `b0d65fc8` plus manual reading against shape 52's per-file counts and reachability map. Sentences split at `.`, `!`, `?` followed by whitespace/end; labels/fragments one sentence; duplicate wording inside one file listed once. `…` marks a template value; source template literals are shown with their runtime value elided. Plain replacement capped at two short sentences, active voice, no implementation nouns.
- **Flagged rule anchors:** programmer/storage/format words, error names/codes, or failed/blocked action with no next step. Plain names and ordinary action sentences stay unflagged. All 372 originals and replacements are in the five tables above.
- **Source drift:** current engine `main` `c169fd13` has added vault-seal, crypto-envelope, ZIP central-directory and OPFS abort error copy since `b0d65fc8`; it is not part of the requested 539 count and not included in the 372. The four current files with added copy are `primitives/crypto.ts`, `features/backup-vault/portableVault.ts`, `primitives/sanitization.ts` and `storage/opfsStream.ts`.
- **Checks run:** existing docs checks only after writing (`wire:index`, `audit:docs -- --check`, `verify:live-docs`, `verify:agent-doc-links`, `verify:wire`, `verify:wire-index`, `verify:landing-tree`, preflight check, `git diff --check`); no new test or check added.
- **Wire:** UTC start `2026-12-25T02:54:13Z`; UTC end `2026-12-25T03:10:57Z`, both recorded in the wire entry. Scratch extraction scripts/TSVs and engine tarballs removed before landing.

### Change boundary

No engine source, engine repo or file copy, app code, `AGENTS.md`, master prompt, deploy file, live repo, A3-6 or AI Studio file changed. No test or gate added. Only this state page, its two docs index rows, the live-doc line and the wire entry changed. Scratch files in `/tmp/shape63`, `/tmp/shape63-old` and the temporary TSVs/build script are removed before landing.
