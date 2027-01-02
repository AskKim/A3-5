# What publishes what

Verified 2026-12-14 by reading every line of all three copies. Part 2 was re-read against this repo's
file at `b3ce3c899` on 2026-12-19; the two live-repo copies were not re-read then.
Wording fixed on 2026-12-21 against `094904cbc0`; the facts were not re-read then.
Live-repo copies aligned on 2027-01-02 with `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md`: both
live copies have no `push` trigger and carry the guard script; the old `release` push path is gone.
Live `release` is at `a06c63c7`, tagged `v0.1.0-alpha.3`; the last live deploy run is **51605526484**
(2026-12-24).

## PART 1 — FOR HUMANS

Three files have the name `deploy-pages.yml`, and each one behaves differently. This page says which
file publishes which site, so a reader does not have to guess from one copy.

For the Merge Train and what a drain is, see [`docs/user-terms/LANDING.md`](./user-terms/LANDING.md).

### The three copies

| Copy | Repo and branch the file lives on | What starts it | What it publishes | The web address | May search engines index it? | Base path |
| --- | --- | --- | --- | --- | --- | --- |
| Public site, `release` copy | `AskKim/Pedigree`, `release` branch | A **Run workflow** press only (no `push` trigger; the guard refuses other events) | The public site | `https://askkim.github.io/Pedigree/` | Yes | `/Pedigree/` |
| Public site, `main` copy | `AskKim/Pedigree`, `main` branch | A **Run workflow** press only (no `push` trigger; the guard refuses other events) | The same public site | `https://askkim.github.io/Pedigree/` | Yes | `/Pedigree/` |
| Preview | This repo (`AskKim/A3-5`), `main` branch | A Merge Train drain that moves `main` here, or a **Run workflow** press | The preview site | `https://askkim.github.io/A3-5/` | No: `noindex, nofollow` and `Disallow: /` | `/A3-5/` |

The base path is not written into the files. Each copy asks GitHub Pages for it
(`actions/configure-pages`), so it is `/Pedigree/` in the live repo and `/A3-5/` here.

### One sentence per copy: what starts it

- **`AskKim/Pedigree`, `release`:** only a **Run workflow** press starts it; this copy has no push
  trigger (the old push path is gone) and its `guard` job runs `assert-dev-pages-repo.ts`, which
  allows only a manual `workflow_dispatch` press in the live repo and fails other events.
- **`AskKim/Pedigree`, `main`:** only a **Run workflow** press starts it; this copy has no push
  trigger and no `workflow_call`, and its `guard` job runs the same script, which allows only a
  manual `workflow_dispatch` press in the live repo and fails other events.
- **This repo:** the Merge Train starts it once per drain that moves `main` (it carries
  `workflow_call` for that), and a **Run workflow** press starts it too. All three copies share the
  CI wait step: the run requires a green CI run on the exact commit and fails closed if CI is red,
  missing or not done within the wait limit.

### The public site and the preview

The public site is `AskKim/Pedigree`, served from its `release` branch at
`https://askkim.github.io/Pedigree/`. The preview is this repo, served under `/A3-5/`, and it sends
`noindex, nofollow` and `Disallow: /` so search engines leave it alone.

The `release` copy and the `main` copy publish that one address: GitHub Pages serves the newest
deployment of the site, so whichever copy ran last is what a visitor sees. They are two ways to
publish one site, not two sites. The live `release` is at `a06c63c7`, tagged `v0.1.0-alpha.3`, and
the last live deploy run is 51605526484 (2026-12-24).

### The rule that matters

Nothing reaches `release`, or `main` in the live repo, without Kim. Reason: both live copies only
run on a manual **Run workflow** press; the guard script fails any other event.

The way through: work lands on `main` in this repo through the Merge Train, then a person copies
`main` onto `release` in `AskKim/Pedigree` and presses **Run workflow** to publish. The steps are in
[`HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`](./HOW_TO_UPDATE_RELEASE_FROM_MAIN.md), and they need no
terminal.

### Why this confused us

Three copies of one file name. A rule read from one copy — "no push trigger", "manual only" — is true
of that copy and false of the others, so pages that quoted one copy contradicted pages that quoted
another. The two live copies now share the manual-only rule and the guard script; this repo's copy
adds `workflow_call` and the Merge Train dispatch. Say which copy a rule is about.

## PART 2 — FOR AI / DEVELOPERS

What each file contains, read on 2026-12-14 and re-read here on 2026-12-19. The two live-repo copies
were aligned with `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md` on 2027-01-02. Recheck this repo's
copy with `git show origin/main:.github/workflows/deploy-pages.yml`; the other two copies sit in the
live repo, which is read-only for us.

- **This repo, `main`:** `on: workflow_dispatch` plus `workflow_call`, never `push`. The `guard` job
  checks out the repo and sets up Bun first, then runs `bun scripts/assert-dev-pages-repo.ts` as its
  third step, which fails the run when
  `github.repository` is `AskKim/Pedigree` or when `vars.DEV_PAGES_REPO` does not name the current
  repo. The build passes `DEV_PAGES_REPO` through, so `scripts/siteIdentity.ts` emits
  `noindex, nofollow` and `Disallow: /`. `scripts/merge-train.ts` dispatches this file once per drain
  on the tip that landed.
- **`AskKim/Pedigree`, `main`:** `on: workflow_dispatch` only — no `push`, no `workflow_call`. Its
  `guard` job checks out the repo and sets up Bun first, then runs `bun scripts/assert-dev-pages-repo.ts`,
  which allows only a manual `workflow_dispatch` press in the live repo (`workflow_call`, `push` and
  other events fail the run). The guard job also asks the Pages API whether the repo can deploy
  through Actions and skips cleanly when it cannot. This repo's copy runs the same Pages availability
  check (`.github/workflows/deploy-pages.yml:97-125`), so that check is not what tells the copies
  apart: the dev-repo refusal rule is. It has no `DEV_PAGES_REPO` build variable, so its build stays
  indexable.
- **`AskKim/Pedigree`, `release`:** `on: workflow_dispatch` only — no `push` trigger; the old push
  path is gone. Its `guard` job runs the same `assert-dev-pages-repo.ts` script, which allows only a
  manual `workflow_dispatch` press in the live repo (`workflow_call`, `push` and other events fail
  the run). It has no `DEV_PAGES_REPO`, so the build is indexable. A manual **Run workflow** press
  publishes the public site.
- **All three copies:** the build job shares the same CI wait step
  ("Require CI to pass for this commit before deploying"): it waits for the CI push run on the exact
  commit and fails closed when that CI run is red, missing or not done within the wait limit.

Rules that follow:

- No agent edits any of the three. The live repo is off limits for writes; the two files here are
  production plumbing: `.github/workflows/deploy-pages.yml` and the publish steps in
  `.github/workflows/release.yml` —
  [`LIVE_HOSTING_AND_TOPOLOGY.md`](./agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md).
- `npm run verify:pages-publication` reads this repo's copy only: it fails on a `push` trigger, a
  second publish path, or a toolchain other than Bun. It cannot see the other two copies, which is
  why this page exists.
- The per-workflow record is `AskKim/buffy` `WORKFLOW_DEPLOYMENT.md`; the promotion
  steps are [`HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`](./HOW_TO_UPDATE_RELEASE_FROM_MAIN.md).
