SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Freebuff platform delta

## PART 1 — FOR HUMANS

Freebuff (Codebuff) runs each chat in a cloud sandbox with a five-minute shell and one browser. These are the rules that exist only because of that runner; everything shared lives in `AGENTS.md`.

## PART 2 — FOR AI / DEVELOPERS

## 1. Verification is one verdict line, never a gate list

The report is `Verified: PASS` or `Verified: FAIL — <the one check that failed>`, never a gate list. `npm run verify` is two commands here, so each half names the half it did not run, and a green `verify:gates` is reported as exactly that half. The full rule is `prompts/master_system_prompt.md` §1 and [`AGENTS.md` §5.3](../../../AGENTS.md#53-strict-typescript-verification-and-drift-invariants).

## 2. The shell is one five-minute command, with no background mode

- A SYNC command is capped at five minutes, and a background process type is unavailable in the cloud runner: start a long-lived process from the shell itself — stdin detached, stdout and stderr redirected to a log under `/tmp`, its PID recorded — then poll it. The cap is also why `npm run verify` is run as its two halves, `verify:gates` then `verify:coverage`, instead of one command.
- Measure before sharding. `npm run verify:coverage` took 138-265 s wall on this runner on 2026-12-02, inside the cap, so "the suite is too slow" is a guess until a run is seen at or near it. When coverage is skipped it is reported as not run: a timeout is not a pass.
- Stop a server by its recorded PID or its children, never by a name pattern — the agent's own command line can contain the same words.

## 3. The worktree is a sandbox that drops what can be rebuilt

- Work only inside this chat's worktree. Dependencies are not installed on restore, and a checkpoint drops `node_modules/`, `dist/` and build caches, so reinstall from the lockfile with `npm ci` (`.npmrc` sets `legacy-peer-deps=true`) and never upgrade a dependency to make the tree build.
- Scratch files, logs and throwaway scripts live in `/tmp`, never in the repo.
- A restored tree needs `npm run rules:load` again, because the rules receipt sits outside the tree.
- The base image ships Node 24 while `.nvmrc` names `22`; for CI-major parity, install Node `22.x` under `$HOME/.local` and prepend `$HOME/.local/bin` to `PATH` (never modify `/usr/local/bin`, which is shared across chats, and remove symlinks before writing wrapper scripts so you never overwrite a target binary).

## 4. There is no local computer, and one Cloud browser

- Every tool runs inside the sandbox: never read the owner's machine, and never drive their browser. The Cloud browser panel is the only browser; a page is shown to the owner by starting a server bound to `0.0.0.0` and opening it through the chat's preview hostname.
- A dev-server preview is not a deployment and does not prove Workers compatibility; publishing is a separate step that happens only when requested.
- An interactive login that needs a browser cannot finish here. Never start one — report the blocker in the `Need from you:` line instead.

### 4.1 Browser-testing the built `dist/` preview

The Cloud browser reaches one origin: the chat's own preview host — the `*.freebuff.site` name the
Browser panel opens with its ticket, on the port the sandbox reports (read the port from the sandbox
info; 3004 on 2026-12-12, 3002 on older chats). It cannot open the built-preview port, so serve
`dist/` on that host for the length of the test.

- The browser refuses `http://localhost:<port>` ("This page is blocked") and
  `https://<sandbox>-<port>.agent37.app` answers "Sign-in required — this page requires an authorized
  link": only the panel host is authorized.
- So serve the build on the chat's port: stop whatever holds it, start
  `PREVIEW_PORT=<port> npx vite preview --bypass-lock` detached with its log under `/tmp`, open the
  panel hostname, and restore the dev server with `PORT=<port> npm run preview:restart` afterwards.
  `--bypass-lock` is required because Vite refuses a second preview process for the project:
  `Found another Vite preview process for this project at http://localhost:4173/ (PID …)`.
- The preview server admits only named hosts (`previewAllowedHosts()`): `PREVIEW_ALLOWED_HOSTS`
  wins, then the gitignored `.preview-hosts`; the dev server takes
  `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS`. Add the panel hostname *before* the server starts; one
  minted later answers 403 until it is added and the server restarted.
- The swap leaves a short window with nothing on that port. A built page still controlled by its service
  worker logs one `502` there while it tries to update itself (`A bad HTTP response code (502) was
  received when fetching the script.`); it clears on the reload after the dev server is back.
- The build registers a service worker on that origin, and it can serve the built page from cache
  after dev is restored. The dev server answers `/sw.js` with a self-destructing worker, so the next
  dev load unregisters it — check `navigator.serviceWorker.getRegistrations()` before believing a
  page came from the dev server.
- Two console errors belong to the preview tunnel, not the build. Neither is a fault to fix:
  - `manifest.webmanifest → 403` on the first cold load after the served build changes. The same URL
    is 200 from the origin (`curl -H 'Host: …'`), 200 from the page's own `fetch`, and 200 on reload;
    only that first request is refused.
  - `static.cloudflareinsights.com/beacon.min.js` blocked by CSP. The tunnel injects Cloudflare
    analytics into the HTML; production HTML carries the app's own CSP meta and refuses it, while
    dev carries no CSP meta. Weakening the CSP to silence it is never the fix.

## 5. Hosting, credentials and git

- **One repo to push, public repos to read.** A work chat is connected to one repository, `AskKim/A3-5`, and `cloud_git` fetches and pushes that repository only. `AskKim/staging` and `AskKim/buffy` are public, so you read them with a plain https fetch and no token: `GIT_TERMINAL_PROMPT=0 git ls-remote https://github.com/AskKim/staging` returns the head with no credentials, and `https://raw.githubusercontent.com/AskKim/staging/main/<path>` answers 200. You cannot push to either repo: there is no token in the environment and no project secret that opens them, so do not hunt for one. A claim file or a plan edit goes on the wire, and an assistant writes it; your brief quotes the row you need, so you never have to guess one.
- `npm run sites:stage` only stages the built `dist/` for a Freebuff Sites upload: one optional publish path, never the shipping route, and a deploy happens only when the current request asks for one ([live hosting](../../../AGENTS.md#8-turn-end-handoff-line-required)).
- Secrets arrive from Settings → Project settings → Secrets and are read from the environment. Never write a key, token or password into a file, a command or a reply, and never echo one back.
- Git runs through `cloud_git` for fetch, pull and push; a bare `git push` from the shell has no credentials. Landing is `npm run land`, which enqueues `queue-<ts>-<sha>` for the Merge Train and reports where it landed — a direct push to `main` is refused, so `cloud_git` carries the fetch/pull/push in a sandbox without shell git credentials and nothing is ever forced. A rejection means another chat landed first: merge `origin/main` in, re-run the gates and land again.
- A refused push can leave `MERGE_HEAD` behind. `git commit --no-edit` concludes that merge — do not force, rebase or reset it away, and do not delete plan files under `AskKim/staging` `plans/` that the hook touched: they belong to another chat.
- `npm run verify:build` adds `verify:chunks`, `verify:hidden-omission` and `verify:reflow-browser`; the last needs Chromium, which this rootless host does not have by default — install it first with `npx playwright install chromium`, then run the library recipe in [`docs/agent/rules/BROWSER_EVIDENCE.md`](../rules/BROWSER_EVIDENCE.md). A `BLOCKED` line is not a pass.
- A screen check drives the chat's own browser tab, which is the one context that keeps the seeded herd: reload it, do not replace it. The working recipe — seed once, serve a fresh copy of `dist/`, prove the server answers 200, unregister the worker and clear only its caches, compare the page's entry script with `node scripts/check-bundle-hash.mjs`, click rows and dialog fields by role — is [`docs/agent/rules/BROWSER_EVIDENCE.md`](../rules/BROWSER_EVIDENCE.md). A blank page is not an empty screen, and a passing unit test is not a screen check.
