SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `INSTALLER-GITHUB-UNREACHABLE-MSG-1` fixed (2026-12-18)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Findings page:
`INSTALLER_GITHUB_UNREACHABLE_MSG_1_2026-12-18.md` — retired 2026-12-18; see docs/agent/state/installer-github-unreachable-msg-1-2026-12-18.md.

Kim's internet worked, but Admin → Installer builds said "Could not reach GitHub. Check the internet
connection and try again." The real cause was the app's own Content-Security-Policy: the built page's
`connect-src` did not include `https://api.github.com`, so Chrome blocked the request and `fetch`
threw `TypeError: Failed to fetch` while `navigator.onLine` was true. The GitHub API itself answered
HTTP 200 with CORS `*` and the unauthenticated rate limit was not used up.

The fix adds `https://api.github.com` to the built page CSP and the desktop shell CSP. The page now
tells the truth: offline keeps its own message; an online browser that cannot reach the build list
says so plainly, with the real error as a `Detail:` line; a rate limit shows `HTTP 403` (or 429)
detail and the reset time picked from `x-ratelimit-reset` or `Retry-After`. **Check again** stays.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `INSTALLER-GITHUB-UNREACHABLE-MSG-1` (row and failing checks in the findings page).
- **Code:** `scripts/vite-plugin-csp.ts` `CONNECT_SRC`; `desktop-wrapper/src-tauri/tauri.conf.json`
  CSP; `src/app/installerBuilds.ts` failure `detail` and online/offline/rate-limit wording and reset
  parsing; `src/components/AdminInstallerBuildsPage.tsx` detail line.
- **Tests:** `src/app/__tests__/installerBuilds.test.ts` (16 tests, red-first failures before the
  fix), `src/components/__tests__/adminInstallerBuildsPage.render.test.tsx` (7 tests).
- **Checks:** focused 4 files / 48 tests passed; `npx tsc --noEmit` exit 0; `npm run build` exit 0
  with `https://api.github.com` in `dist/index.html` CSP; `npm run verify:gates` passed; wire entry
  in `docs/agent/team/wire/chats.md`.
- **Browser look:** Admin → Installer builds on the dev server at 390 × 844 and 1280 × 900 loaded
  real GitHub data, then with `fetch` forced to throw showed "The build list could not be reached
  from this browser. Check again in a moment." with `Detail: TypeError: Failed to fetch`, no
  internet blame, no horizontal overflow (`scrollWidth` 390 and 1280), and **Check again**
  recovered both cards. Screenshots were in a temporary `shots/` folder and removed before
  landing.
- **No change:** gates, ceilings, budget, master prompt, live repo, `AskKim/Pedigree` or workflows.

## Housekeeping

- Kept: the chat branch `freebuff/aa14facc93f6a6991558a2dd` and its single landing commit.
- Kept: `docs/agent/findings/INSTALLER_GITHUB_UNREACHABLE_MSG_1_2026-12-18.md` and
  `docs/agent/state/installer-github-unreachable-msg-1-2026-12-18.md` with their README rows and the
  wire entry, because they are the findings/state record for this defect.
- Removed: the `queue-*` landing branch after its commit is on `origin/main`; `/tmp` probe files,
  logs and build output used for the investigation.
- No claim file was created: this defect has no plan file in `docs/plans/`. No other chat's branch,
  claim or scratch file was touched.
