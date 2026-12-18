SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Installer builds "Could not reach GitHub" misdiagnosis — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

### The short answer

Kim opened Admin → Installer builds at `/A3-5/settings/` in Chrome on Windows while her internet
worked. The page said: *"Could not check the installer builds. Could not reach GitHub. Check the
internet connection and try again."*

Her internet was fine. **The app's own Content-Security-Policy blocked `https://api.github.com`.**
The built page carries a CSP meta tag, and its `connect-src` listed only Open-Meteo, Google APIs and
Microsoft Graph. Chrome refused the request before it left the browser, `fetch` threw
`TypeError: Failed to fetch`, `navigator.onLine` was true, and `src/app/installerBuilds.ts` guessed
that the connection was down.

### What was ruled out, with evidence

| Check | Result |
| --- | --- |
| Live built page at `https://askkim.github.io/A3-5/` | Its `Content-Security-Policy` meta has `connect-src 'self' https://geocoding-api.open-meteo.com https://api.open-meteo.com https://www.googleapis.com https://oauth2.googleapis.com https://graph.microsoft.com https://login.microsoftonline.com` — **no `https://api.github.com`**. |
| `GET api.github.com/repos/AskKim/A3-5/commits/main` | HTTP 200, `access-control-allow-origin: *`. Not blocked, not CORS. |
| `GET …/actions/workflows/build-android-apk.yml/runs?branch=main&per_page=10` | HTTP 200. |
| `GET https://api.github.com/rate_limit` | HTTP 200, limit 60, remaining 54–55. At the time of the report the unauthenticated limit was **not** used up. |
| `OPTIONS` preflight with `Origin: https://askkim.github.io` and `pragma` / `cache-control` | HTTP 204 with `access-control-allow-origin: *`, so `cache: 'no-store'` is not the cause. |
| A 404 API response | Still carries `access-control-allow-origin: *`. |
| Git history | Commit `a3e84d487` added `src/app/installerBuilds.ts` and the Admin panel, and did not add `api.github.com` to `scripts/vite-plugin-csp.ts` `CONNECT_SRC`. |

A GitHub rate limit cannot produce the message Kim saw anyway: a 403/429 response resolves the
`fetch`, and `failureFromResponse` reports `rate-limited` with the reset time. Only a thrown `fetch`
reaches the "network" branch, and the CSP block is what throws in a browser.

### Defect row

| Defect | Failing check | Root cause | Fix |
| --- | --- | --- | --- |
| `INSTALLER-GITHUB-UNREACHABLE-MSG-1` | New assertions failed before the fix: focused tests 8 failed / 15 passed — online fetch failure still said "Could not reach GitHub. Check the internet connection and try again.", the page had no detail line, the rate-limit card had no `HTTP 403` detail, and `contentSecurityPolicy('')` did not contain `https://api.github.com`. | `scripts/vite-plugin-csp.ts` `CONNECT_SRC` omitted `https://api.github.com`; the desktop shell `tauri.conf.json` CSP did too. `getPublicJson` treated every thrown `fetch` while `navigator.onLine !== false` as "Check the internet connection". | Add `https://api.github.com` to both CSPs. Carry a `detail` on every failure (HTTP status and GitHub message, or the error name and text). Online thrown fetch now says "The build list could not be reached from this browser. Check again in a moment." with the thrown error as detail; offline keeps its own message; rate limit reads `x-ratelimit-reset` or `Retry-After` and the page shows the reset time and the HTTP detail. **Check again** stays. |

### What Kim sees next time

- If the page loads normally, the cards appear as before.
- If the browser is offline (`navigator.onLine === false`), it says: *"Could not check while
  offline. Connect to the internet and check again."*
- If the browser is online but the request cannot be made or reach GitHub (a blocker, a firewall, a
  CSP or a reset connection), it says: *"The build list could not be reached from this browser. Check
  again in a moment."* and shows a `Detail:` line such as `TypeError: Failed to fetch`.
- If GitHub's public rate limit is used up, it says: *"GitHub's public rate limit is used up for
  now."*, shows `Detail: HTTP 403 — API rate limit exceeded…`, and adds *"GitHub's public limit
  resets at YYYY-MM-DD HH:MM UTC."* when the reset time is in the response.

### Limits

- Proven by focused tests, a production build (the emitted `dist/index.html` CSP contains
  `https://api.github.com`), the live API probes above, and a Cloud browser check of the Admin
  Installer builds page on the dev server at 390 × 844 and 1280 × 900: real GitHub data rendered,
  a forced `TypeError: Failed to fetch` showed the new message with `Detail:` and no internet
  blame, **Check again** recovered both cards, and `scrollWidth` matched both widths. The built
  preview was not clicked through because the preview tunnel returned 404 for its hashed JS
  chunks; the built output's CSP was read from `dist/index.html` instead. Kim's own Windows Chrome
  profile was not read; the CSP block is deterministic in any browser on that build, so it
  explains her result without needing her machine.
- The fix ships when this change lands on `main` and the dev Pages preview is rebuilt and deployed.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** fresh `origin/main` `6faf97e41` (carries `5ccbfa0ff`), branch
  `freebuff/aa14facc93f6a6991558a2dd`.
- **Code:**
  - `scripts/vite-plugin-csp.ts`: `CONNECT_SRC` adds `https://api.github.com`; comment names the
    Installer builds read and the failure mode of a missing host.
  - `desktop-wrapper/src-tauri/tauri.conf.json`: `connect-src` adds `https://api.github.com`.
  - `src/app/installerBuilds.ts`: `InstallerBuildsFailure.detail: string | null` added;
    `errorDetail(error)` returns `Name: message`; online thrown `fetch` message becomes "The build
    list could not be reached from this browser. Check again in a moment."; offline message stays;
    `failureFromResponse` uses `x-ratelimit-reset`, falling back to `retry-after` seconds from
    `Date.now()`, and sets detail to `HTTP <status>` plus GitHub's `message` when present; HTTP,
    rate-limited and unreadable-answer failures all carry detail.
  - `src/components/AdminInstallerBuildsPage.tsx`: renders `Detail: {failure.detail}` under the
    failure message when detail is present; reset time line and **Check again** unchanged.
- **Tests:**
  - `src/app/__tests__/installerBuilds.test.ts`: online fetch failure test now asserts
    `could not be reached from this browser`, not `internet connection`, detail contains
    `TypeError` and `Failed to fetch`; offline fetch failure test kept; rate-limit test asserts
    `HTTP 403`; new `Retry-After` reset test; HTTP failure asserts `HTTP 500` detail; new CSP test
    checks both the built-page policy and `tauri.conf.json` contain `https://api.github.com`.
  - `src/components/__tests__/adminInstallerBuildsPage.render.test.tsx`: online failure test asserts
    the new message, no "internet connection", detail line and retry; offline test asserts it does
    not say "from this browser"; rate-limit test asserts reset time, `HTTP 403`, no connection
    blame and the **Check again** button.
- **Red-first:** focused run before the fix: 8 failed / 15 passed (assertions above).
- **Checks after the fix:** focused 4 files / 48 tests passed (installerBuilds, installer page,
  AdminScreen, windowsShellPhase1); `npx tsc --noEmit` exit 0; `npm run build` exit 0 with
  `connect-src … https://api.github.com` in `dist/index.html`; `KNOWLEDGE_BASE.md` regenerated with
  `npm run knowledge:write`; `npm run verify:gates` passed.
- **No change:** gates, ceilings, budget, master prompt, live repo, `AskKim/Pedigree`, workflow
  files, or any other module.
