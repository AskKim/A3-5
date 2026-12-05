SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Gemini / AI Studio / Antigravity platform delta

## PART 1 — FOR HUMANS

Gemini-family runners also read `AGENTS.md`. This page holds what only they need: the live-hosting reminder and a pointer to the handoff protocol.

## PART 2 — FOR AI / DEVELOPERS

Read [`docs/agent/HANDOFF_PROTOCOL.md`](./docs/agent/HANDOFF_PROTOCOL.md) before any plan, handoff, resume or clear request, and at every startup (it holds the `PLANS:` line, claim, sync and landing-window rules, the handoff YAML schema, and the Registry milestone).

- **Background-wait yield turns:** When a command moves to the background and the runner harness requires ending the turn to wait for completion, batch any independent work first; when yielding, emit only a single terse wait line (for example, `Waiting on <task>.`) and omit the `ALIGNED` / `NOW` / `PLANS` / `STATUS` / `Need from you` blocks until the final reply.
- **Closing status lines:** Put a blank line before each of `Verified:`, `Landed:`, and `Need from you:` so each renders on its own line instead of wrapping into one paragraph.

## Canonical Repository Home
- `https://github.com/AskKim/Pedigree` is the permanent home of this codebase. A branch of it is the only expected variant; a copy running anywhere else (another repo, a fork, an AI Studio import, an agent sandbox) is a **development copy** — its branch, workflow failures and missing Pages site say nothing about the home repo.
- This weakens only in part once the shared framework (`@engine/*`, `@features/*`) is split into its own repository; this app's home stays `AskKim/Pedigree`.

## Live Hosting: Never Without A Request
- `release` — and any other branch a live Pages site, app-store build or installer actually serves — is live infrastructure in active use, possibly in a different repo or dev copy. Never push to it, rebase it, force-push it, port fixes into it, or delete it.
- The Pages/release deploy workflows (`deploy-pages.yml`, `release.yml`), the Pages source setting, the custom domain and the `404.html` / site-identity wiring are equally live: never delete, disable, rename, retarget or "tidy up" them to make a local check pass. Report a live-side problem instead of repairing it by editing the workflow.
- **Pages publication is production and runs on Bun.** In the home repo this code builds and publishes the live site from the `release` branch. Publishing is **manual only** (`workflow_dispatch`): AI Studio can only code on `main`, so an automatic trigger could publish half-finished work, and `release` is deliberately kept a version and a half behind while testing — never add a push trigger (not `main`, not `release`) without a request that names it. `deploy-pages.yml` is Bun-only on purpose (`oven-sh/setup-bun@v2`, `bun install`, `bun run …`, `bun scripts/verify-site-identity.ts`) because a switch to npm/Node broke Pages builds — never remove, replace, downgrade or "modernise" Bun in that path, and never delete or retarget its Pages actions. A dev copy whose guard skips the deploy is not evidence the workflow is unused.
- **Releases and tags are the owner's, never an agent's.** Do not create a release tag (`git tag`), push one (`git push --tags`), or press **Release PWA & Android Bundle → Run workflow**; the owner tags and releases through personal procedures of their own. An agent lands its commits on `main` first (Landing Authority above); its last step is the gate row on the landed tip, then the handoff line.
- Change any of this only when the current request names it ("update release", "change the Pages source", "edit deploy-pages.yml"). Working in a dev copy is not permission to clean up the live path. Development branches stay unrestricted, and a commit there is not live until the owner republishes the live branch.
