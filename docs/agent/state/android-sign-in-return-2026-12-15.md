SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Android sign-in return work order

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

The order `docs/plans/workorder-android-sign-in-return.yaml` makes Google sign-in return to the
Android app, so a keeper can connect their own Google account from the APK. The wrapper carries the
redirect only: no Firebase, no new Google Cloud project, no server and no secret. The page holds the
PKCE verifier and finishes the token exchange exactly as the browser build already does.

**What is done (rows 1–6):** the wrapper uses one custom scheme, `org.askkim.wrapper.oauth`, with
redirect URI `org.askkim.wrapper.oauth:/oauth2redirect`. `ExternalNavigationBridge` reads the
redirect, checks the returned `state` against the one remembered when Custom Tabs opened the
authorize URL, and sends one `OAUTH_RESULT` envelope with code, cancel or error over the existing
`window.pedigreeNative` reply channel. `MainActivity` handles the redirect in `onNewIntent` and on a
cold start in `onCreate`, parks a result that arrives before the page is ready, and flushes it when
the page is ready. No token exchange or secret is in Kotlin. The manifest has one `VIEW` + `DEFAULT`
\+ `BROWSABLE` filter for that scheme and path only; `usesCleartextTraffic="false"` is unchanged.

The page side accepts the native result as well as `window.location` in
`src/utils/googleCalendarClient.ts` and `src/storage/cloudAppFolderSync.ts`, keeps PKCE unchanged,
and clears the pending record with a keeper sentence on cancel, state mismatch, expired request,
missing code or unreadable pending data. The wrapper README has the OAuth section only (scheme,
redirect URI, message shape, and the console step); row X3 in the handoff owns the full wrapper
contract page. The desktop loopback redirect added on `main` is kept beside the Android scheme.

**What is not proved here:** this sandbox has no JDK, Gradle or Android SDK, so the Kotlin cannot be
compiled locally; `npm run verify:android` proves 24 static checks only. A remote APK build was
dispatched for the branch (`build-android-apk.yml`, run `49467522649`) and succeeded, including the
Gradle debug and release assembly and apksigner checks on commit `5fb316c5b` (the merge with main
did not touch the Kotlin, manifest or README). No real sign-in has been seen on a phone. Row 7 stays `[TODO]` for Kim's
Galaxy A16 and an installed build: one real sign-in that returns and connects the calendar, one
cancelled sign-in that leaves nothing pending, and one no-network attempt that fails with a keeper
sentence.

**One thing for Kim in the Google Cloud console:** open the existing OAuth 2.0 Client ID the app
already uses and add `org.askkim.wrapper.oauth:/oauth2redirect` as an Authorized redirect URI. Do
not create a new client, backend or secret. Google's documentation says Web-application clients
must use `https` redirect URIs; if the console refuses this custom scheme, stop and tell Kim rather
than creating a new Google Cloud resource.

## PART 2 — FOR AI / DEVELOPERS

**Chat and plan:** chat `c24f845` on branch `freebuff/24f845e9c2bb266b34a7ce70`, plan
`docs/plans/workorder-android-sign-in-return.yaml`, claimed by `c24f845`.

**Done:** rows 1–6 of the plan are `[DONE]`; row 7 is `[TODO]` with the one-line A16 wait.
Commits: `5fb316c5b` (implementation) and `8ff8fd811` (merge of `origin/main` `82538b50c`, keeping
main's desktop loopback redirect alongside the Android custom scheme). Landing commit/merge are
recorded in the wire entry and final report after the Merge Train lands the branch.

**In flight:** the Merge Train landing of the branch. The remote `build-android-apk.yml` run
`49467522649` succeeded on `freebuff/24f845e9c2bb266b34a7ce70` (`5fb316c5b`) — Kotlin compiled and
the debug/release APKs were built and signature-checked there; the sandbox still has no SDK/Gradle.

**Waits on whom:** Kim adds the redirect URI to the existing OAuth 2.0 Client ID in Google Cloud
console, and Kim installs a build on the Galaxy A16 to prove row 7. No other owner action is needed
for rows 1–6.

**Files touched:** `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ExternalNavigationBridge.kt`,
`MainActivity.kt`, `android-wrapper/app/src/main/AndroidManifest.xml`, `android-wrapper/README.md`,
`src/engine/bridge/nativeOAuth.ts`, `src/engine/README.md`, `src/native/pedigreeBridge.ts`,
`src/native/README.md`, `src/app/ports/oauthRedirect.ts`, `src/app/ports/README.md`,
`src/app/ports/__tests__/oauthRedirectPort.test.ts`, `src/app/pedigreeAppWiring.ts`,
`src/utils/googleCalendarClient.ts`, `src/storage/cloudAppFolderSync.ts`, the workspace OAuth hooks
and their tests, the bridge and client test suites, `scripts/verify-android.ts`,
`docs/plans/workorder-android-sign-in-return.yaml`, generated `MODULES.md`,
`EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md`,
`docs/agent/rules/AGENT_READING_MAP.md`, `docs/README.md`, `docs/agent/README.md`, and the bo wire
entry.

**Proof on the merged tree (`8ff8fd811`):** focused 12 files / 294 tests PASS; `npx tsc --noEmit`
PASS; `npm run build` PASS; `npm run verify:chunks` PASS (108 chunks, 618 static edges, largest code
chunk 371 KiB, 0 cycles); `npm run verify:gates` PASS; `npm run verify:android` PASS (24 static
checks, no SDK). No budget, gate, floor or allowlist moved. Remote `build-android-apk.yml` run `49467522649` on
`5fb316c5b` succeeded (wrapper compile, APK assembly, tests and gates).

**Next exact step:** read the remote Android build result, push the merged branch, and land it with
`npm run land -- --timeout 240000`; if the wire files collide, re-merge and rebuild `INDEX.md` and
land again. Then report the landing ids to Kim and wait for the Google console step and the A16 row.
