# `android-wrapper/…/wrapper/` — Native Bridges

The Kotlin that sits behind `window.pedigreeNative`. Each file is one narrow bridge: it does only the
job the web app cannot do itself (print spooling, file save/share, scheduling, backup mirroring) and
hands everything else back to the React PWA. No domain logic lives in this package — the shell is a
container, never a second implementation.

`MainActivity` hosts the WebView and registers the bridges; `PedigreeAssetPathHandler` serves `assets/www/`.

## Bridges

| File | Owns |
| --- | --- |
| `MainActivity.kt` | The single Android screen: hosts the offline web app and wires every native bridge. |
| `PedigreeAssetPathHandler.kt` | Serves the offline web app's files to the WebView from inside the APK. |
| `BackNavigationBridge.kt` | Lets the phone's back button move the app back instead of closing it. |
| `ExternalNavigationBridge.kt` | Hands an outside link or app to Android instead of loading it inside the shell. |
| `FileAndExportBridge.kt` | Saves and shares exported files through Android's own file picker. |
| `IncomingFileBridge.kt` | Receives a file another app chose to open with Pedigree. |
| `PrintBridge.kt` | Renders a printable page offscreen and sends it to Android's print service. |
| `NativeBackupVault.kt` | Mirrors backup files into the app's own storage so a backup survives browser-data clearing. Snapshots are stored **unencrypted** in the app-private sandbox (`filesDir/pedigree-vault/`); encryption or a clear in-app warning is proposed as follow-up work in `docs/agent/state/SCANNER-POSTTAG-1-2026-12-22.md`. |
| `ReminderScheduleBridge.kt` | Takes the web app's reminder schedule and hands it to Android's scheduler. |
| `ReminderWorker.kt` | Runs a scheduled reminder in the background and notifies when it is due. |
| `ReminderNotifications.kt` | Creates the notification channel and shows reminder notifications. |
| `DiagnosticRingBuffer.kt` | Keeps the last few log lines in memory so a crash report has context. |
| `DeveloperPanelDialog.kt` | The hidden developer panel: diagnostics, storage facts and copyable traces for a bug report. |

## Rules

- **Bridge, not logic.** A bridge validates, delegates to an Android API and replies through
  `JavaScriptReplyProxy`; anything about animals, breeding or records belongs in TypeScript.
- **Never a hard gate.** An unavailable permission or service must fall back to the normal app path
  (see `../README.md`).
- **Additive permissions.** `scripts/verify-android.ts` holds the literal permission allowlist;
  widening it is a deliberate, documented change.
- **Version follows the app.** `versionName` in `app/build.gradle.kts` is checked against
  `package.json` and `public/version.json` by `npm run verify:android`.

## Verification

`npm run verify:android` (static wrapper checks). Compiling Kotlin needs JDK 17 plus the Android SDK;
`node scripts/android-build-remote.mjs --ref <branch>` dispatches the real APK build on GitHub.
