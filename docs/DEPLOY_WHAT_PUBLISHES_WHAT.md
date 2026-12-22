# What publishes what

Verified 2026-12-14 by reading every line of all three copies. Part 2 was re-read against this repo's
file at `b3ce3c899` on 2026-12-19; the two live-repo copies were not re-read.
Wording fixed on 2026-12-21 against `094904cbc0`; the facts were not re-read.

## PART 1 — FOR HUMANS

Three files have the name `deploy-pages.yml`, and each one behaves differently. This page says which
file publishes which site, so a reader does not have to guess from one copy.

**Two words first.** The Merge Train is the service that lands a finished branch on `main` in this
repo. A drain is one run of it that moves `main`, and that run is what starts the preview deploy.

### The three copies

| Copy | Repo and branch the file lives on | What starts it | What it publishes | The web address | May search engines index it? | Base path |
| --- | --- | --- | --- | --- | --- | --- |
| Public site, push copy | `AskKim/Pedigree`, `release` branch | A push to `main` or `release`, or a **Run workflow** press | The public site | `https://askkim.github.io/Pedigree/` | Yes | `/Pedigree/` |
| Public site, press copy | `AskKim/Pedigree`, `main` branch | A **Run workflow** press only | The same public site | `https://askkim.github.io/Pedigree/` | Yes | `/Pedigree/` |
| Preview | This repo (`AskKim/A3-5`), `main` branch | A Merge Train drain that moves `main` here, or a **Run workflow** press | The preview site | `https://askkim.github.io/A3-5/` | No: `noindex, nofollow` and `Disallow: /` | `/A3-5/` |

The base path is not written into the files. Each copy asks GitHub Pages for it
(`actions/configure-pages`), so it is `/Pedigree/` in the live repo and `/A3-5/` here.

### One sentence per copy: what starts it

- **`AskKim/Pedigree`, `release`:** a push to `main` or `release` in the live repo starts it, with no
  press.
- **`AskKim/Pedigree`, `main`:** only a **Run workflow** press starts it; this copy has no push
  trigger and no `workflow_call`.
- **This repo:** the Merge Train starts it once per drain that moves `main` (it carries
  `workflow_call` for that), and a **Run workflow** press starts it too.

### The public site and the preview

The public site is `AskKim/Pedigree`, served from its `release` branch at
`https://askkim.github.io/Pedigree/`. The preview is this repo, served under `/A3-5/`, and it sends
`noindex, nofollow` and `Disallow: /` so search engines leave it alone.

The push copy and the press copy publish that one address: GitHub Pages serves the newest deployment
of the site, so whichever copy ran last is what a visitor sees. They are two ways to publish one
site, not two sites.

### The rule that matters

Nothing reaches `release`, or `main` in the live repo, without Kim. Reason: in `AskKim/Pedigree` a
push starts the Pages workflow, so a push to either branch can publish the public site with no press
and no review.

The way through: work lands on `main` in this repo through the Merge Train, then a person copies
`main` onto `release` in `AskKim/Pedigree` and the push publishes. The steps are in
[`HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`](./HOW_TO_UPDATE_RELEASE_FROM_MAIN.md), and they need no
terminal.

### Why this confused us

Three copies of one file name. A rule read from one copy — "no push trigger", "manual only" — is true
of that copy and false of the others, so pages that quoted one copy contradicted pages that quoted
another. Say which copy a rule is about.

## PART 2 — FOR AI / DEVELOPERS

What each file contains, read on 2026-12-14 and re-read here on 2026-12-19. Recheck this repo's copy
with `git show origin/main:.github/workflows/deploy-pages.yml`; the other two copies sit in the live
repo, which is read-only for us.

- **This repo, `main`:** `on: workflow_dispatch` plus `workflow_call`, never `push`. The `guard` job
  checks out the repo and sets up Bun first, then runs `bun scripts/assert-dev-pages-repo.ts` as its
  third step, which fails the run when
  `github.repository` is `AskKim/Pedigree` or when `vars.DEV_PAGES_REPO` does not name the current
  repo. The build passes `DEV_PAGES_REPO` through, so `scripts/siteIdentity.ts` emits
  `noindex, nofollow` and `Disallow: /`. `scripts/merge-train.ts` dispatches this file once per drain
  on the tip that landed.
- **`AskKim/Pedigree`, `main`:** `on: workflow_dispatch` only — no `push`, no `workflow_call`. Its
  `guard` job asks the Pages API whether the repo can deploy through Actions and skips cleanly when it
  cannot. This repo's copy runs the same Pages availability check
  (`.github/workflows/deploy-pages.yml:97-125`), so that check is not what tells the copies apart:
  the dev-repo refusal step is. It has no dev-repo refusal step and no `DEV_PAGES_REPO` build
  variable, so its build stays indexable.
- **`AskKim/Pedigree`, `release`:** `on: push` for branches `main` and `release`, plus
  `workflow_dispatch`. There is no `guard` job and no `assert-dev-pages-repo.ts` step, so nothing
  refuses it, and no `DEV_PAGES_REPO`, so the build is indexable. A push there publishes the public
  site with no press.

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
