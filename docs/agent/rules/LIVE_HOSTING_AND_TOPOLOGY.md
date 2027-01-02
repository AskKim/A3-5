SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Live hosting, branch topology and blocked checks

## PART 1 — FOR HUMANS

Some branches of the live repository (`AskKim/Pedigree`) serve real people right now. This page
explains which branch is live, which deployment files must never be edited without a request that
names them, and how to report a check that could not run instead of quietly skipping it.

## PART 2 — FOR AI / DEVELOPERS

Moved out of `AGENTS.md` on 2026-12-02 to keep that file inside its per-request budget;
the rules are unchanged. `AGENTS.md` still carries the hard stop that bites within a few tool calls
(never touch a live branch, the Pages plumbing or the release path without a request that names it).
This page holds the topology table, the sweep consequences and the remedy format for a blocked check.

**Binding:** everything below is a rule, not background. `GEMINI.md` § *Live Hosting* points Gemini /
AI Studio here and to `AGENTS.md` §8, adding only the AI Studio single-branch fact.

## Branch topology and hosting (read before touching deploy workflows)

The live product and the working copy are **not the same repository**, and the default
branch is **not** the deploy path:

| Location | Role |
| --- | --- |
| `AskKim/Pedigree` → `release` | **Live presentation**: `https://askkim.github.io/Pedigree/`. Pages source is **GitHub Actions** (`build_type: workflow`), and the publish run is made from this branch; the latest live deploy is run **51605526484** on **`a06c63c7`** (2026-12-24). |
| `AskKim/Pedigree` → `main` | Original development trunk; AI Studio can only write here. |
| Temporary working copy → any branch | Staging area for overhaul work that is merged into `AskKim/Pedigree` before a release. A working copy may have no Pages site configured, or a branch Pages source; the workflow's `guard` job sets `deploy=false`, warns and skips the build and deploy cleanly: that is a hosting setting, not a code defect. |
| Personal/test branch (planned) | A second branch holding a copy for the owner's own setup and hands-on testing. |

Consequences for a sweep:

- Never infer deployment health from the branch you happen to be on. Resolve the live URL
  (`package.json` `homepage`, repo `homepage`, or the site probe) and check which
  repository **and branch** actually serve it.
- A repository with no Pages site, or one whose Pages source is a branch, cannot be deployed by
  `actions/configure-pages` + `deploy-pages`. That is a configuration mismatch, not a code
  bug: report which hosting source is in use and what would change it. The home repo is not that
  case: its Pages source is GitHub Actions; its live `release` and `main` copies both have no
  `push` trigger and run on a manual `Run workflow` press (checked 2027-01-02), while this tree's
  copy publishes itself through the Merge Train dispatch (a press also works). The press steps are
  in [`HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`](../../HOW_TO_UPDATE_RELEASE_FROM_MAIN.md).
- Compare the live branch with the working branch before claiming a fix is live: `release`
  in `AskKim/Pedigree` is at `a06c63c7`, tagged `v0.1.0-alpha.3` and published on 2026-12-24, so
  commits on this tree's `main` — at `0.1.0-alpha.4` — are **not** published until the release
  branch is promoted and Deploy Pages is pressed.
- A planned personal/test branch inherits the workflow triggers of the branch it is cut
  from; say which workflows it will actually run, and that `deploy-pages.yml` and
  `build-android-apk.yml` are the ones worth excluding for a personal copy.

## Live hosting is off-limits unless the request says otherwise (owner decision)

Some branches serve **real people right now**, and the live copy may not be the one you are in.
Treat every live surface as shared production, in any repo, branch or dev copy:

- **Live branches stay as they are.** `release` — and any other branch that a Pages site, app-store
  build or installer actually serves — keeps serving exactly what it serves today. Do not push to
  it, rebase it, force-push it, port fixes into it, or delete it. Fixes made on a development branch
  are not to be transplanted there.
- **Hosting plumbing is live infrastructure.** `.github/workflows/deploy-pages.yml`, the
  release-publish steps in `release.yml`, the Pages source setting, the custom domain, and the
  site-identity / `404.html`
  wiring are not dev scaffolding. Never delete, disable, rename, retarget, "tidy up" or edit them to
  make a local gate pass. A repo with no Pages site, or whose Pages source is a branch, simply cannot
  be deployed by `actions/configure-pages` + `deploy-pages`: report that setting instead of changing
  the workflow.
- **Pages publication runs on Bun and cannot be removed or damaged.** In the home repo this code is
  what serves the live site: the `deploy-pages.yml` workflow builds and publishes GitHub Pages from
  the `release` branch. This tree's copy has no push trigger: it runs on `workflow_dispatch` and
  `workflow_call`, and the Merge Train dispatches it once per drain so the dev preview publishes
  itself. The live repo's `main` and `release` copies both run on `workflow_dispatch` and
  `workflow_call` with no `push` trigger (checked 2027-01-02). The three copies side by side are
  [what publishes what](../../DEPLOY_WHAT_PUBLISHES_WHAT.md). Do not add an automatic push
  trigger (never `main`, not `release` either) without a request that says so. `deploy-pages.yml` is
  deliberately **Bun-only** — `oven-sh/setup-bun@v2`, `bun install`, `bun run build`,
  `bun run verify:chunks`, `bun scripts/verify-site-identity.ts` — because switching that path to
  npm/Node broke Pages builds before. The dev copy and the live copies reuse CI's exact-commit
  result for the tests, gate scripts, lint and typecheck, and fail closed when that CI run is not
  green (checked 2027-01-02). Never remove, replace, downgrade or "modernise" Bun there, and never
  delete or retarget `configure-pages`, `upload-pages-artifact` or `deploy-pages`, even in a dev copy
  where the workflow's guard skips cleanly.
- **The dev repo publishes itself; the live repo's `main` copy does not (owner decision,
  2026-12-11).** A drain that moves `main` publishes the dev site through exactly one path:
  `scripts/merge-train.ts` sends
  one "run workflow" request (a dispatch) for `deploy-pages.yml` on the tip the drain ended at, from
  a `finally` so a failed branch cannot skip it, retried three times. A refusal is annotated with
  `::error::` on the run and marked as a `merge-train-pages` error status on the landing commit — until
  2026-12-11 it was only a warning, so 31 landings published nothing on green runs. `land-queue.yml`
  has no publish job of its own, and `reusable-pages-deploy.yml` (a called copy of the deploy steps)
  was removed on 2026-12-11 because it published the site a second time per landing. The live
  repo's copies now have no `push` trigger either (checked 2027-01-02). `verify:pages-publication`
  fails on a second publish path, on a missing dispatch, and on a `push` trigger.
- **The dev workflow refuses automatic runs in the live repo (2026-12-11, updated 2027-01-02).**
  This tree's workflow `guard` job checks out the repo and sets up Bun, then runs
  `bun scripts/assert-dev-pages-repo.ts` before any build: in `AskKim/Pedigree` only a manual
  `workflow_dispatch` press is allowed (`workflow_call`, `push` and other events fail the run), and
  any other repo must be named by `DEV_PAGES_REPO` or it fails too (an unproven repo fails, never
  skips). The live repo's `main` and `release` copies carry the same guard script now (checked
  2027-01-02). The older `release` push path recorded here on 2026-12-11 is gone there. That repo is
  outside this tree, and no agent may touch it — reading it is the only allowed action. Set
  `DEV_PAGES_REPO` to `owner/repo` in the dev repo's Settings → Secrets and variables → Actions →
  Variables, and only there.
- **An explicit request is required.** Change any of the above only when the current request names it
  ("update release", "change the Pages source", "edit deploy-pages.yml"). Working in a dev copy is
  never permission to clean up the live path, and a failing live-side check is reported, not fixed
  by weakening or removing it.
- **Releases and tags are the owner's own procedures.** Never create a release tag (`git tag`), push
  one (`git push --tags`), or press **Release PWA & Android Bundle → Run workflow** yourself — not
  even when a plan row or handoff describes the tag as the next step. An agent's last step is the
  gate row on the landed tip plus the `Need from you:` line — its commits reach `main` under
  [`AGENTS.md` §8](../../../AGENTS.md#8-turn-end-handoff-line-required) Landing Authority before that row runs. The tag and the release workflow are the
  owner's, run personally through procedures of their own.
- **Development branches are unrestricted.** Normal development continues here, the improvement
  registry included — no feature or refactor is off limits merely because a live copy predates it.
- **Nothing here is live.** A commit on this branch reaches users only when the owner republishes the
  live branch, so sweeps report it as **intentionally behind**, not as drift to repair, and no finding
  should propose syncing it.

When the owner says "update release", the usual route is `docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`:
promote the development branch to `release`, then press **Run workflow** on the live `release` copy
— it has no `push` trigger (checked 2027-01-02).

## Blocked checks: name the change, not "unavailable"

When a check is blocked by something changeable, name the change instead of stopping at
"unavailable":

- **Private repository** — unauthenticated CI reads (run conclusions, check runs, hosting
  settings) return 404, so remote CI cannot be confirmed even though local gates ran. To
  complete those checks the repo must be made **public**, or a `GH_TOKEN` / `GITHUB_TOKEN` with
  `actions:read` (plus `repo` scope for a private repo) must be supplied to read CI, or `actions:write`
  for the Android build dispatch example `GH_TOKEN=… node scripts/android-build-remote.mjs --ref main`.
- **Job logs** — `/actions/runs/{id}/logs` returns 403 even for public repos; logs always
  need a token, while job names, steps and conclusions do not.
- **Repository settings** — e.g. no Pages site (404) or a disabled workflow: no commit can
  fix it; name the setting and where to change it.
- **Missing SDK/toolchain or local dependency** — name it, its approximate size, and which
  CI job covers that check instead.

Format each as: check — blocker — exact change needed — what it unblocks.

Known blocked check: the Android APK build (needs Gradle + Android SDK; `verify:android` is
its static stand-in). Keep this list short and current — a check whose tool is installed here
is never blocked: coverage, for example, ships `@vitest/coverage-v8` and `verify:coverage`
inside `npm run verify`, so it reports a real exit code instead of a block.
