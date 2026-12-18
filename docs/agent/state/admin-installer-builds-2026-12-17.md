# Admin Installer builds page — state page

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Kim asked for an Admin page with dynamic links to the newest Android APK and Windows installer
builds that also says plainly whether either is stale. The page is in Admin as **Installer builds**.

It reads the public GitHub API for the active deployment's repository — `AskKim/A3-5` on the dev
preview and `AskKim/Pedigree` on the live site — with no token and nothing stored. For each
of the two manual build workflows it picks the newest successful run on `main`, then compares the
run's commit with the current `main` tip. It says **Fresh** when the commit matches `main` and every
expected artifact is present and unexpired. It says **Stale** and lists the reasons when `main` has
moved past the build commit, or an artifact is expired or missing. If a newer run is in progress on
`main`, a plain sentence says so beside the card.

GitHub requires a GitHub sign-in to download artifacts from a public repository (the API download
endpoint answered HTTP 401 on 2026-12-17), so the page does not link to a download URL that would
fail. Each card links to the exact run's Artifacts section (`…#artifacts`) and to the workflow page
instead. It shows the run number, run commit, build date in UTC, every expected artifact name, its
size, and its expiry date with days left.

On 2026-12-17 at 16:27 UTC the live check read `main` at `984b0a8`. Both builds were **Stale** only
because `main` had moved: Android run `49969510018` was built from `c280b0b` and Windows run
`49990832125` from `2fb472a`. All five artifacts were available; the two APK artifacts expire
2026-12-31 (14 days left) and the three Windows artifacts expire 2027-03-17 (90 days left). There
was no newer run in progress.

The page was checked in the browser at desktop 1280 × 900 and phone 390 × 844: no horizontal
overflow, no console errors, links resolved to the exact run and workflow pages, and a cut network
showed the plain "Could not check the installer builds" message and recovered on **Check again**.
The page is read-only: it never writes a record, a setting or a file.

## PART 2 — FOR AI / DEVELOPERS

### Chat and files

- Chat: `freebuff/24db9b3ea414a71948edef85` (branch `freebuff/24db9b3ea414a71948edef85`).
- `src/app/installerBuilds.ts` — pure parsing, latest-successful-run selection, stale/fresh
  evaluation, link builders, and the public GitHub fetch (`fetchInstallerBuilds`).
- `src/components/AdminInstallerBuildsPage.tsx` — the in-place Admin panel.
- `src/components/AdminScreen.tsx` — one new **Installer builds** tool card and in-place branch;
  no new route, no new module id, no new chunk.
- `src/app/__tests__/installerBuilds.test.ts` — 20 tests: parsing, UTC time and short-sha
  formatting, fresh, main moved, expired by flag and by date, missing artifact, no successful run,
  newest success plus newer in-progress run, public-API orchestration without a token, offline,
  network failure, rate limit reset, HTTP failure and unreadable answer, plus dev/live repo
  identity resolution and live-base API/link checks.
- `src/components/__tests__/adminInstallerBuildsPage.render.test.tsx` — 8 tests: fresh cards with
  run commit, build date, artifact names/expiry and exact links; stale with main moved and expired
  artifact; newer run in progress sentence; network failure and retry recovery; offline without a
  fetch; rate-limit reset text; Back to Admin; live repo identity on the live site base.
- `src/components/__tests__/adminScreen.render.test.tsx` — admin card exists and opens the panel in
  place, then returns to Admin.

### What it reads and how freshness is decided

- `GET https://api.github.com/repos/<active-repo>/commits/main` gives the current `main` sha.
  `resolveInstallerRepo()` maps Vite's `BASE_URL` to the active repo: `/A3-5/` (or another
  `/<repo>/` dev preview base) to `AskKim/<repo>`, `/Pedigree/` to `AskKim/Pedigree`, and `/` to
  the dev repo for local/admin-test builds. `INSTALLER_REPO` is that value for the running build.
- `GET …/actions/workflows/build-android-apk.yml/runs?branch=main&per_page=10` and the same for
  `build-windows-installer.yml` give recent runs on `main`. The newest `completed` + `success` run
  is the build. The newest non-completed run newer than that success is reported as in progress.
- `GET …/actions/runs/<run_id>/artifacts?per_page=100` gives that run's artifacts. Expected names:
  `pedigree-debug-apk`, `pedigree-release-apk`; `windows-installer-nsis`, `windows-installer-msi`,
  `windows-portable-zip`.
- Stale when: no successful run exists; the current `main` tip is unknown; `run.head_sha` differs
  from `main`; an expected artifact is missing; or an artifact has `expired: true` or an
  `expires_at` at or before the check time.
- A newer in-progress run is shown plainly without by itself changing freshness.
- Requests carry only `Accept: application/vnd.github+json`, use `cache: 'no-store'`, and send no
  Authorization header. Failures are explicit (`offline`, `rate-limited`, `network`, `http`,
  `bad-response`), never a fake Fresh result.
- Links: `https://github.com/<active-repo>/actions/runs/<id>#artifacts` and
  `https://github.com/<active-repo>/actions/workflows/<file>`. Both returned HTTP 200 without a
  token on 2026-12-17; `GET /repos/AskKim/A3-5/actions/artifacts/<id>/zip` returned HTTP 401, which
  is why no archive download URL is linked.

### Active repo identity (2026-12-18, SCANNER-PRETAG-1 row 4)

`resolveInstallerRepo()` maps Vite's `BASE_URL` to the active repo: `/A3-5/` (or any
`/<repo>/` dev preview base) to `AskKim/<repo>`, `/Pedigree/` to `AskKim/Pedigree`, and `/`
to the dev repo for local/admin-test builds. `INSTALLER_REPO` is that value for the running
build, so the page header, API calls and GitHub links follow the deployment instead of the
hardcoded dev repo. Red-first tests cover dev and live identity in
`installerBuilds.test.ts` and the live-base page render test. CSP still allows
`https://api.github.com` in the built page and desktop shell.

### Proved here

- Focused suites: `npx vitest run src/app/__tests__/installerBuilds.test.ts
  src/components/__tests__/adminInstallerBuildsPage.render.test.tsx
  src/components/__tests__/adminScreen.render.test.tsx` — 31 tests passed; `npx tsc --noEmit` exit 0.
- Row 4 (2026-12-18): focused `installerBuilds.test.ts` (20 tests) and
  `adminInstallerBuildsPage.render.test.tsx` (8 tests) passed; `npx tsc --noEmit` exit 0;
  `npm run verify:bundle-budget` PASS in both directions (dev preview base `/A3-5/`: 136
  precache entries / 4950 KiB; keeper base `/`: 129 entries / 4584 KiB); `npm run verify:gates`
  PASS; `npm run audit:docs -- --check` 0 findings; `git diff --check` clean.
- Live public API check through `fetchInstallerBuilds()` on 2026-12-17: both builds Stale from
  `main` moving, all five artifacts Available, no in-progress run.
- Browser look on the dev server (dev-preview Admin override, same build as the panel): desktop
  1280 × 900 (`scrollWidth` 1280) and phone 390 × 844 (`scrollWidth` 380), 0 console errors, the
  offline failure card shown when the network was cut and the cards restored by **Check again**.
  Screenshots were viewed in a gitignored `shots/` folder and removed before landing; nothing was
  committed.
- `npm run verify:gates` PASS (57 gates); `npm run build` exit 0; `npm run verify:chunks` PASS
  (keeper: 108 chunks, 630 static edges, boot 25 chunks / 1213 KiB); `npm run verify:hidden-omission`
  PASS; `npm run verify:bundle-budget` PASS in both directions (dev preview base `/A3-5/`: 115
  chunks, 673 static edges, precache 130 entries / 4414 KiB, boot 25 chunks / 1216 KiB; keeper base
  `/`: 108 chunks, 630 static edges, precache 128 entries / 4410 KiB, boot 25 chunks / 1213 KiB).
  No budget or ceiling was edited.

### What was not done / limits

- No real Android or Windows device install was run; the page only reads run and artifact metadata.
- Artifact download links still require a GitHub sign-in in the browser; this state page records
  that, while the Admin page links to the run's Artifacts section instead without saying so.
- No workflow, live repository, gate, ceiling, budget, master prompt or module switch was edited.
- No new dependency was added.
