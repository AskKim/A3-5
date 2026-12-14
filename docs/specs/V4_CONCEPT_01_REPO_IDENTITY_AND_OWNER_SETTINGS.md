# V4 Concept 1 — Two Public Repos, One Identity, Owner-Owned Settings

**Status:** a proposal for V4, not a commitment, and concept only. The `[OWNER]` row of
`docs/plans/handoff-v4-post-extraction-launch-readiness.yaml` carries the work. Nothing here creates a
repository, registers a service or publishes a package. The rules this page proposes are listed on
[`V4_CONCEPT_00_PROPOSED_RULES.md`](./V4_CONCEPT_00_PROPOSED_RULES.md).

## PART 1 — FOR HUMANS

The shared code is about to leave this project and live in two public repositories. One holds the
reusable engine — the part that has no rabbits in it. The other holds a starter template a stranger can
copy to begin their own app.

**The names decide who the project is for.** The two names must pair, so a reader sees that they belong
together. Neither name may contain our product name or the word "framework". Reason: someone who builds
their own app must be free to name it whatever they like without inheriting our name. The names are your
choice, not an agent's, and they are written down before the extraction copies anything.

**The shop front matters as much as the name.** Once each repo exists, four settings make it findable
and usable:

1. A one-line description (the About box) on both.
2. Topic words on both — offline-first, a web app that installs, an Android app file, local SQLite,
   an Android web view, older-phone support, starter template.
3. Registration with the documentation service that coding assistants read, so an assistant fetches the
   current instructions instead of guessing.
4. A published website on each repo, served by GitHub Actions.

**Publishing a package to npm waits.** The first way to use the engine is to add it as a Git submodule.
A numbered package release is a later decision, taken after that route settles.

What you must do, and no agent may do for you: choose the two names, create the repositories, press the
pages publish, register the documentation service, and publish any package. If the names are not chosen,
the extraction stops and waits.

## PART 2 — FOR AI / DEVELOPERS

**Owner row.** `docs/plans/handoff-v4-post-extraction-launch-readiness.yaml`, `status[0]`, tagged
`[OWNER-ACTION]`. A blocked item goes there and into `src/domain/humanAttentionRegister.ts`, the single
owner queue. It is never marked `[DONE]` by an agent.

**Why this document exists.** The row is a decision record, not a build step: the repo names gate the
extraction rows `C2`/`C5` of `docs/plans/handoff-v4-boot-lock-shims-and-cutover.yaml`, where the chosen
URLs are recorded.

**Naming rule, exact.** Paired names sharing one prefix, carrying neither `pedigree` nor `framework`.
The plan's own examples: `<name>-engine` + `<name>-starter`, or `<name>-engine` + `<name>-react-starter`.
Every concept document in this set writes those placeholders, never a guessed name.

**Settings, each a GitHub setting and never a file:** About description; Topics `offline-first`, `pwa`,
`android-apk`, `sqlite`, `webview`, `es2018`, `starter-template`; Context7 registration for both public
repos; Pages source = GitHub Actions on each.

**Which check proves this.** None of it is provable by a script in this tree, and a document must not
pretend otherwise. The proof is the settings page of each repository, read by the owner, plus the two
URLs recorded in `docs/plans/handoff-v4-boot-lock-shims-and-cutover.yaml`. The repo-level checks that
come later (`scripts/verify-pages-showcase.ts`, `scripts/verify-readme-claims.ts`) prove content, not
ownership settings.

**Out of scope.** Choosing a name; creating a repository; creating or enabling a Pages site; registering
Context7; `npm publish`; any GitHub Release press. `handoff-v4-engine-extraction` `M1`–`M5` must be
`[DONE]` and `0.1.0-alpha.3` released before any row of this work order starts.

**Deploy facts: not restated here.** This document touches no deploy script and no deploy workflow, so
it writes no deploy rule: the one page that holds them is
[`agent/LIVE_HOSTING_AND_TOPOLOGY.md`](../agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md). The two pages in this set
that do write deploy plumbing (`04`, `08`) restate the rule on their own page, as they must.
