SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Google OAuth redirect setup — 2026-12-19 09:01 CST look job

**Last-Edited Timestamp:** 2026-12-20
**Job:** look/fix job for the owner, started 2026-12-19 09:01 CST; finished on fresh `origin/main` 2026-12-20.
**Chat / branch:** Freebuff chat, branch `freebuff/10d6434243caae03996dc973-oauth`.
**Base:** fresh `origin/main` `64518157d` on 2026-12-20. The original 2026-12-19 read was on
`f8ad84cae`; the code fix was ported to `main` as `75e8141e9` after the first queue branches were
quarantined. This page records the full reading and the final state.
**Scope:** prove the real Google OAuth redirect setup for the dev Pages path `/A3-5/` and the live
Pages path `/Pedigree/`, the build-time client ID, hardcoded risks and the Android APK return; fix
a real code defect if one was proven; change no gates, ceilings, budget, `release.yml`, live deploy
or master prompt.

## PART 1 — FOR HUMANS

**Verdict:** one real code defect was proven and fixed — **`OAUTH-REDIRECT-BASE-1`**. Both browser
OAuth builders used `window.location.pathname`, so starting sign-in from Settings
(`/A3-5/settings/` or `/Pedigree/settings/`) or Import/Export (`/A3-5/import-export/` or
`/Pedigree/import-export/`) sent a nested URI that is not registered and cannot be registered as a
fixed redirect. Both now use the build's `import.meta.env.BASE_URL` with a leading and trailing
slash. The fix and its tests are on `main` in commit `75e8141e9`; this finish adds this state page,
its README rows and a wire entry on fresh `origin/main` `64518157d`. All other reading below is
right as written.

## Copy-ready Google Cloud console values

OAuth 2.0 Client ID of type **Web application** (authorization code + PKCE; no client secret, no
Google Identity Services script or popup).

**Authorized JavaScript origins** — console does not accept a path here; one origin covers both
`https://askkim.github.io/A3-5/` and `https://askkim.github.io/Pedigree/`:

```text
https://askkim.github.io
```

**Authorized redirect URIs** — the first two are the browser dev and live paths. The last two are
the existing desktop and Android returns; add them if those builds are still used:

```text
https://askkim.github.io/A3-5/
https://askkim.github.io/Pedigree/
org.askkim.wrapper.oauth:/oauth2redirect
http://127.0.0.1:45871/oauth/callback
```

If the console refuses `org.askkim.wrapper.oauth:/oauth2redirect`, stop and tell Kim; do not create
a second Google Cloud client. Existing Android notes record the same caution in
`android-wrapper/README.md` and `AskKim/buffy` `agent/archive/state/android-sign-in-return-2026-12-15.md` (moved out of A3-5 in `e8d682415`).

## PART 2 — FOR AI / DEVELOPERS

## 1. Where the app builds the redirect address

No Google Identity Services code is used. The browser flow opens `accounts.google.com/o/oauth2/v2/auth`
with `response_type=code` and PKCE, then exchanges at `oauth2.googleapis.com/token` with the same
pending `redirect_uri`.

| Flow | Starting point | Redirect computed | Result at dev (`/A3-5/`) | Result at live (`/Pedigree/`) |
| --- | --- | --- | --- | --- |
| Google Calendar + Tasks | `src/utils/googleCalendarClient.ts:393` `resolveGoogleCalendarRedirectUri` | `${window.location.origin}${webOAuthRedirectPath()}` at `:411`; helper at `:380` reads `import.meta.env.BASE_URL` | `https://askkim.github.io/A3-5/` | `https://askkim.github.io/Pedigree/` |
| Cloud app-folder sync (Google Drive) | `src/storage/cloudAppFolderSync.ts:665` `resolveCloudOAuthRedirectUri` | `${window.location.origin}${webOAuthRedirectPath()}` at `:682`; helper at `:650` reads `import.meta.env.BASE_URL` | `https://askkim.github.io/A3-5/` | `https://askkim.github.io/Pedigree/` |
| Start calls | `src/utils/googleCalendarClient.ts:442` `startGoogleCalendarOAuthRedirect`; `src/storage/cloudAppFolderSync.ts:689` `startCloudOAuthPkceRedirect` | Sends the resolved URI in the authorize URL and stores it in the pending PKCE record | same | same |
| Callback/token exchange | `src/utils/googleCalendarClient.ts:644`; `src/storage/cloudAppFolderSync.ts:878` | Reuses `pending.redirectUri` (falls back to the same resolver) | same | same |
| Desktop Tauri | Both resolvers check the injected `__PEDIGREE_DESKTOP_CONFIG__.oauthLoopbackRedirectUri` when valid loopback | `desktop-wrapper/src-tauri/src/lib.rs:1070` injects `OAUTH_LOOPBACK_REDIRECT_URI`; defined at `desktop-wrapper/src-tauri/src/oauth_loopback.rs:9` | `http://127.0.0.1:45871/oauth/callback` | same |
| Android wrapper | `src/app/pedigreeAppWiring.ts:181-182` passes `android-webview` to `resolveOAuthRedirectUri`; cloud builder detects `window.pedigreeNative` first | `src/engine/bridge/nativeOAuth.ts:14-16,32-33`; cloud constant at `src/storage/cloudAppFolderSync.ts:47` | `org.askkim.wrapper.oauth:/oauth2redirect` | same |

Why the old value broke: Settings and Import/Export are deep-linkable routes
(`src/domain/deepLinkRoutes.ts:30-31`, with `settings` at line 31), and the address bar uses `routeHrefFor(route, BASE_URL)`
(`src/hooks/useWorkspaceStore.ts:499-501`, `src/domain/routePaths.ts:69`). Sign-in can start from
Settings, and cloud sync can start from Import/Export (`src/components/routes/importExport.tsx:67`).
The old calendar builder stripped `index.html` but kept `/settings/`; the old cloud builder kept any
nested pathname. Thus Google received `https://askkim.github.io/Pedigree/settings/` or
`.../Pedigree/import-export/` instead of the registered `/Pedigree/` directory URI.

Where the dev/live base comes from: `.github/workflows/deploy-pages.yml:232-240` normalizes GitHub
Pages `base_path` and runs `bun run build --base="$BASE_PATH"`; `docs/DEPLOY_WHAT_PUBLISHES_WHAT.md`
records `/A3-5/` for dev and `/Pedigree/` for live. Vite inlines `BASE_URL` at build time, so one
bundle uses the path it is built for.

## 2. Environment variable and live value

- **Name:** `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID`.
- **Read in app:** `getShippedGoogleCalendarClientId()` at
  `src/utils/googleCalendarClient.ts:322-325` reads
  `import.meta.env?.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` and trims it;
  `resolveGoogleCalendarClientId()` at `src/utils/googleCalendarClient.ts:332-335` prefers a Client ID typed in Settings, otherwise
  the shipped value. The value is public by design (it travels in every consent URL); no secret is
  involved.
- **Baked at build:** Vite replaces `import.meta.env.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` during
  `build`. Local proof on commit `fecb0f3e3`: `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID=oauth-proof.apps.googleusercontent.com
  npm run build -- --base=/Pedigree/` exited 0; `dist/index.html` referenced
  `/Pedigree/assets/index-hp4XeMOV.js` and `/Pedigree/manifest.webmanifest`; the dummy value was
  present 2 times in `dist/assets` (no server or real ID used).
- **Workflows that pass the variable:** `.github/workflows/deploy-pages.yml:223-224` from
  `${{ vars.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID }}` for Pages; `.github/workflows/release.yml:138,204`;
  `.github/workflows/reusable-release.yml:85,126`; `.github/workflows/build-android-apk.yml:41` → `.github/workflows/reusable-platform-setup.yml:99`;
  `.github/workflows/reusable-android-apk.yml:87`.
- **Windows gap (existing, not changed):** `.github/workflows/reusable-windows-installer.yml:51-59` calls
  `reusable-platform-setup.yml` without `oauth-client-id`, so the Windows installer ships an empty
  value and expects the Settings field or a pasted token. Do not treat that as a live-Pages failure.
- **Does live get the right value?** The live workflow paths are ready to bake it when the
  `AskKim/Pedigree` repository has Actions variable `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` set to
  that client ID and is built through its Pages/release workflow. This sandbox cannot read GitHub
  repository variables or the off-limits `AskKim/Pedigree` repository, so whether the variable is
  actually set there and what value it holds was not checked. No production Client ID is hardcoded
  in this repo; when the variable is empty the build ships no ID and Settings asks for one manually.
  The currently published live site is a separate branch/deploy (see
  `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md`); it still needs a fresh publish to carry this fix.

## 3. Hardcoded origin, path or client ID check

Searched code and workflows for Google origins, `askkim.github.io`, `/A3-5/`, `/Pedigree/` and
client-ID-shaped strings. **No hardcoded production origin, redirect path or client ID was found
that would break under `/Pedigree/`.**

- Redirect origins come from `window.location.origin`; paths come from build `BASE_URL`.
- `vite.config.ts` uses a root default base; build commands override it with `--base=/A3-5/`,
  `--base=/Pedigree/` or `--base=/` for the native wrappers.
- Test fixtures and the Settings placeholder (`src/components/settings-sync/CalendarSection.tsx:406`)
  are placeholders, not shipped credentials.
- `android-wrapper/gradle.properties:11-12` has debug host `askkim.github.io` and debug path prefix
  `/Pedigree`; it matches live and is for debug page loading, not the OAuth return.
- The one real `/Pedigree/`-affecting bug was fixed: `OAUTH-REDIRECT-BASE-1`, described above.

## 4. Android APK sign-in return

The Android wrapper returns to the custom scheme, not to a web path:

```text
org.askkim.wrapper.oauth:/oauth2redirect
```

Proof: `android-wrapper/app/src/main/AndroidManifest.xml:52-60` registers that scheme and
`/oauth2redirect`; `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ExternalNavigationBridge.kt:312-314` declares the same constants and
`android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ExternalNavigationBridge.kt:211-217` accepts only that scheme, empty host and path; `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt:161-170` handles cold
launch and new intents. `src/engine/bridge/nativeOAuth.ts:14-16` and `src/app/pedigreeAppWiring.ts:181-182` supply it for
Google Calendar when the shell is `android-webview`; `src/storage/cloudAppFolderSync.ts:47,665-682` supplies the
same constant for cloud sync before any web-path branch. Android builds the web assets at base `/`
(`.github/workflows/reusable-platform-setup.yml:96-100`), served inside the wrapper from
`appassets.androidplatform.net`, so the Android flow never asks Google for `/A3-5/` or `/Pedigree/`.
The Android manifest needs no new entry; only the Google console redirect URI above is required,
plus the same `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` build variable as other builds.

## 5. Defect evidence, fix and checks

**Defect id:** `OAUTH-REDIRECT-BASE-1` (Medium) — browser OAuth redirect must use the deployment
base, not the current screen pathname.

**Fix on main:** commit `75e8141e9` (ported from the quarantined `failed-1797693811712-81450dd08`
and `failed-1797695133961-0c60ee9f9` branches by chat `branch-triage-2026-12-19`) carries both
source changes, the tests and one wire entry. This finish adds this page, its README rows and its own
wire entry on top of fresh `main` `64518157d`.

- **Red-first:** added assertions for nested `/settings/` start paths to
  `src/utils/__tests__/googleCalendarOAuth.test.ts`,
  `src/storage/__tests__/cloudAppFolderSync.test.ts` and
  `src/storage/__tests__/cloudAppFolderSyncRefusals.test.ts`; updated existing flow tests to stub
  `BASE_URL` and clean up with `vi.unstubAllEnvs()`. Red run on `f8ad84cae` gave `3 failed | 91
  skipped` — calendar and cloud received `https://askkim.github.io/Pedigree/settings/`; refusal
  test received `https://example.test/app/settings/`; expected the directory URI.
- **Fix:** `webOAuthRedirectPath()` in both files normalizes `import.meta.env?.BASE_URL` to one
  leading and trailing slash (`/`, `/Pedigree/`, `/A3-5/`); both browser builders use it. Android
  and desktop branches are unchanged.
- **Green:** focused six files (calendar OAuth/fetch-all, residual hooks, cloud sync/refusals,
  Windows sign-in loopback) passed **227 tests**; `npx tsc --noEmit` passed. Re-run on fresh `main`
  `64518157d`: the same 6 files / 227 tests and `npx tsc --noEmit` passed.
- **Build proof:** `/Pedigree/` build exited 0 and inlined the test client ID as above; re-run on
  fresh `main` `64518157d` confirmed the same base path and inlined value.
- **Gates:** `npm run verify:gates` did not complete locally — it timed out at 295 s with only the
  command banner logged (`exit 124`, same local timeout seen in the prior look job). This is reported
  as not completed locally; the Merge Train runs the required gates for the code change. Docs checks
  for this page and the wire entry are run before landing.

## Owner step (short and exact)

1. In Google Cloud Console → APIs & Services → Credentials, open the existing OAuth 2.0 Client ID
   (Web application) and set the Authorized JavaScript origins and Authorized redirect URIs to the
   copy-ready strings above. Save. Add the desktop/Android lines only if you use those builds; if the
   console rejects the Android custom scheme, stop and tell me rather than making a new client.
2. In both `AskKim/A3-5` and `AskKim/Pedigree` → Settings → Secrets and variables → Actions →
   Variables, set `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` to that client ID.
3. Publish the fixed build to live. Old live builds still send `/Pedigree/settings/` or
   `/Pedigree/import-export/`; do not test Google sign-in on old live unless you add those two
   temporary redirect URIs.

## Limits and related pages

- The real repository variable value and the private live repository/branch could not be read from
  this workspace; the live site was not deployed or changed by this job.
- Existing context: `android-wrapper/README.md` (Android return),
  `desktop-wrapper/README.md` (desktop loopback), `docs/knowledge/05-engine-features-app.md`
  (build-time client ID), `docs/DEPLOY_WHAT_PUBLISHES_WHAT.md` and
  `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md` (dev/live Pages bases).
- Wire entries for this job are in `docs/agent/team/wire/chats.md`: the code fix was recorded in
  `75e8141e9`, and this finish adds the page, README rows and final state entry.
