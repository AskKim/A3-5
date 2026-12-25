# Pedigree Android Wrapper (`android-wrapper/`) — Thin Hybrid Shell ONLY

> **CRITICAL ARCHITECTURE RULE — READ BEFORE TOUCHING ANYTHING:**
> **This folder is ONLY a thin native AndroidX `WebView` container. The web app / site is—and MUST ALWAYS remain—the React + Vite + TypeScript application in `/src/` (booted from `/index.html`).**

## Why Kotlin Exists in This Repository (Hybrid Situation)

`AskKim/Pedigree` uses a **hybrid packaging architecture**:
1. **Web app (`/src/`, `/index.html`, `/vite.config.ts`, `/package.json`) — MANDATORY REACT:**
   - All UI screens, routing, pedigree trees, Wright COI calculations, coat color genetics, SQLite/OPFS storage, importers, exporters, and print/PDF generators live in **React + Vite + TypeScript**.
   - **NEVER convert, rewrite, or recode the web app into Kotlin, Android Views, or Jetpack Compose.**
   - Even if a GitHub import or upgrade breaks bootability or `npm run lint` / `vite build`, the fix belongs in `/src/`, `/index.html`, or `/vite.config.ts`—**NOT** by replacing the React PWA with Kotlin.
2. **Android Wrapper (`/android-wrapper/`) — THIN WEBVIEW SHELL ONLY:**
   - Written in Kotlin using AndroidX (`AppCompatActivity`, `WebViewAssetLoader`, `WebViewCompat`, `CustomTabsIntent`, `PrintManager`).
   - Serves the compiled React production bundle (`npm run build -- --base=/` -> `dist/` -> `android-wrapper/app/src/main/assets/www/`) offline at `https://appassets.androidplatform.net/`.
   - Provides narrow native device bridges (`window.pedigreeNative` <-> `src/native/pedigreeBridge.ts`) for Android back navigation, SAF file picker/share, native printing (`PrintBridge.kt`), external link handoff, backup vault mirroring, reminder scheduling (`ReminderScheduleBridge.kt`), and incoming-file handoff (`IncomingFileBridge.kt`). Every method, argument and return envelope is listed in [`BRIDGE_CONTRACT.md`](./BRIDGE_CONTRACT.md).
   - Contains **zero** app screens, genetics engines, or SQLite data models.

## Build Relationship

```bash
# Step 1: Build the mandatory React + Vite + TypeScript PWA
npm run build -- --base=/

# Step 2: Stage dist/ into the WebView asset root (the script clears the folder, keeps .gitkeep,
#         and fails if dist/ is missing — do not copy dist/ by hand as well)
./android-wrapper/scripts/stage-web-assets.sh

# Step 3: Package the thin Android APK shell (the wrapper pins Gradle 8.14.9)
cd android-wrapper && ./gradlew assembleDebug --no-daemon
```

`npm run verify:android` statically checks the wrapper files, Gradle/CI version agreement, release version
alignment, manifest security flags, asset staging guards and dependency policy without needing the SDK.

## Build toolchain

A real APK build needs **JDK 17 plus the Android SDK** (platform 36, build-tools, platform-tools), roughly
3–4 GB installed. CI does exactly that on every push to `main` via `actions/setup-java` and the runner's
preinstalled SDK (`gradle assembleDebug` / `assembleRelease`).

Without that toolchain you can still:

- run `npm run verify:android` for the static gate, and
- trigger the real APK build remotely: `node scripts/android-build-remote.mjs --ref main` (needs a
  `GH_TOKEN` with `actions:write`), or `gh workflow run build-android-apk.yml`.

## Wrapper configuration (`wrapper.properties`)

Every build-time choice lives in [`wrapper.properties`](./wrapper.properties). Change a value there
and rebuild; do not hardcode it in `app/build.gradle.kts`, `AndroidManifest.xml` or
`res/values/strings.xml`. The committed values are Pedigree's current defaults, so the APK workflow
stays repeatable. A Gradle `-P` flag with the same key overrides the file for one local build.
`scripts/verify-wrapper-config.ts` fails when a key is missing, a default drifts, or a build file
hardcodes a value the file owns. `settings.gradle.kts` reads `rootProjectName` and
`app/build.gradle.kts` reads the rest.

| Property | Committed default | What it controls |
| --- | --- | --- |
| `pedigree.wrapper.rootProjectName` | `pedigree-android-wrapper` | Gradle root project name (`settings.gradle.kts`) |
| `pedigree.wrapper.appName` | `Free Pedigree Project` | Launcher label (`@string/app_name`) and derived debug/diagnostics labels |
| `pedigree.wrapper.applicationId` | `org.askkim.pedigree.wrapper` | Android `applicationId`, FileProvider authority and shortcut target package |
| `pedigree.wrapper.namespace` | `org.askkim.pedigree.wrapper` | Gradle `namespace` and shortcut target class prefix |
| `pedigree.wrapper.versionCode` | `3` | Android `versionCode` |
| `pedigree.wrapper.versionName` | `0.1.0-alpha.4` | Android `versionName` (must match `package.json` and `public/version.json`) |
| `pedigree.wrapper.minSdk` | `26` | Android `minSdk` |
| `pedigree.wrapper.compileSdk` | `36` | Android `compileSdk` |
| `pedigree.wrapper.targetSdk` | `36` | Android `targetSdk` |
| `pedigree.wrapper.assetHost` | `appassets.androidplatform.net` | Offline WebView asset origin and print base URL |
| `pedigree.wrapper.bridgeObjectName` | `pedigreeNative` | `window.<name>` bridge object and WebMessage listener name |
| `pedigree.wrapper.deepLinkScheme` | `pedigree` | Scheme for `OPEN_ROUTE` shortcut data URIs (`<scheme>://open?route=...`) |
| `pedigree.wrapper.oauthRedirectScheme` | `org.askkim.wrapper.oauth` | OAuth redirect intent-filter scheme |
| `pedigree.wrapper.oauthRedirectPath` | `/oauth2redirect` | OAuth redirect intent-filter path |
| `pedigree.wrapper.oauthRedirectUri` | `org.askkim.wrapper.oauth:/oauth2redirect` | Full OAuth redirect URI used by the Kotlin bridge and Google Cloud client |
| `pedigree.wrapper.openRouteAction` | `org.askkim.pedigree.wrapper.OPEN_ROUTE` | Shortcut intent action (`shortcut_action_open_route`) and `MainActivity` route handling |
| `pedigree.wrapper.themeStyleName` | `Theme.PedigreeWrapper` | Theme name in the manifest; must match the style declared in `res/values/themes.xml` |
| `pedigree.wrapper.debugPagesHost` | `askkim.github.io` | Debug-only Pages staging host allowlist |
| `pedigree.wrapper.debugPagesPathPrefix` | `/Pedigree` | Debug-only Pages staging path prefix |
| `pedigree.wrapper.vaultDirName` | `pedigree-vault` | Native backup vault folder under app `filesDir` |
| `pedigree.wrapper.printDocumentName` | `Pedigree` | Default print job / PDF filename |
| `pedigree.wrapper.debugPrefsName` | `pedigree_wrapper_debug_prefs` | Debug staging SharedPreferences file name |
| `pedigree.wrapper.defaultExportFilename` | `pedigree-export.bin` | Fallback filename for binary export/share |

The committed OAuth redirect URI and bridge name are also checked against
`src/native/pedigreeBridge.ts`, `packages/engine/src/engine/bridge/nativeOAuth.ts` and
`src/storage/cloudAppFolderSync.ts` by `npm run verify:android`; change those copies with the
properties value so the page and the wrapper agree.

## Google sign-in return (Android)

The wrapper carries the OAuth redirect and nothing else: no Firebase, no server, no client secret, and
no token exchange in Kotlin. The page holds the PKCE verifier and finishes the exchange.

- **Scheme:** `org.askkim.wrapper.oauth` — a custom scheme only. There is no `https` app link and no
  `assetlinks.json` file.
- **Redirect URI:** `org.askkim.wrapper.oauth:/oauth2redirect`
- **Intent filter:** `AndroidManifest.xml` declares one `VIEW` + `DEFAULT` + `BROWSABLE` filter for that
  scheme and path only. `usesCleartextTraffic="false"` stays.
- **Flow:** the page starts Google's authorization-code + PKCE request in Chrome Custom Tabs.
  `ExternalNavigationBridge` remembers the `state` from the authorize URL it opened. When Android
  returns the redirect intent, `onOAuthRedirectIntent` checks the returned `state` against that
  remembered value and sends one reply envelope to the page on `window.pedigreeNative`. A mismatch,
  cancellation, or expired request never forwards the code. `MainActivity` handles the redirect in
  `onNewIntent` (running app, `launchMode=singleTop`) and in `onCreate` (cold start); a result that
  arrives before the page is ready is parked and flushed on the page's first bridge message.
- **Message shape (wrapper -> page, existing `window.pedigreeNative` reply channel):**

  ```json
  { "type": "OAUTH_RESULT", "payload": { "outcome": "code", "code": "…", "state": "…" } }
  ```

  `outcome` is `code`, `cancelled`, or `error`. A cancel carries `error: "access_denied"`; an error
  carries `error` such as `state_mismatch`, `sign_in_expired`, `missing_code`, or the provider error
  code. The page parses it in `src/native/pedigreeBridge.ts` (`onOAuthRedirectResult`) and dispatches it
  through `src/app/ports/oauthRedirect.ts`.
- **One Google Cloud console step:** in the existing OAuth 2.0 Client ID (the one the app already
  uses), add `org.askkim.wrapper.oauth:/oauth2redirect` as an Authorized redirect URI. Do not create
  a new client, backend, or secret.

This is the OAuth part only. The full wrapper contract page is [`BRIDGE_CONTRACT.md`](./BRIDGE_CONTRACT.md).

## Release signing

`assembleRelease` signs with the keystore supplied through `ANDROID_KEYSTORE_PATH`,
`ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`. When none of them
are present — the normal case for a local build and for CI without the `ANDROID_KEYSTORE_BASE64`
secret — the release build falls back to the debug signing key so the APK still installs for
sideload testing. An unsigned APK is rejected by Android, so the fallback is deliberate; the
Build Android APK workflow warns when it is used and verifies both APKs with `apksigner`.
