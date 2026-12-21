SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Create your paired repositories (owner steps)

## PART 1 — FOR HUMANS

You create two repositories and set three switches. Everything else is a push an agent can make, and
one command proves it worked. This unblocks C2 → C4 in
`AskKim/staging/plans/handoff-v4-boot-lock-shims-and-cutover.yaml` and, once P3 lands here
(`AskKim/staging/plans/handoff-v4-package-shell-and-gate-split.yaml`), J3 in
`AskKim/staging/plans/workorder-browser-libs-audit-size-and-c4.yaml`. P3 supplies the standalone config needed by the first push.

## PART 2 — FOR AI / DEVELOPERS

**One line:** you create two repositories and set three switches. Everything else is a push that an agent
can make, and one command proves it worked.

This unblocks C2 → C4 in
`AskKim/staging/plans/handoff-v4-boot-lock-shims-and-cutover.yaml` and, once P3 lands here
(`AskKim/staging/plans/handoff-v4-package-shell-and-gate-split.yaml`), J3 in
`AskKim/staging/plans/workorder-browser-libs-audit-size-and-c4.yaml`. P3 supplies the standalone
config needed by the first push.

---

### 1. Create them — needs your account

GitHub → **+ → New repository** for each repo.

| Field | Choose | Why |
| --- | --- | --- |
| Name | your chosen paired names `<name>-engine` + `<name>-starter` (shared prefix, neither `pedigree` nor `framework`) | The names are the owner's choice, not an agent's; every doc uses placeholders, and the chosen names are recorded in the cutover plan before C2/C5. |
| Owner | your own account (`AskKim`) | They have to sit beside the app for the submodule path `packages/engine`. An organisation adds a second place to manage access for no gain today. |
| Visibility | **Public** | The app is public under AGPL-3.0. A private submodule breaks cloning for anyone but you, and GitHub Pages on the free plan needs a public repo. |
| Initialise with README | **No** | An empty repo takes a clean first push. A README made by GitHub becomes a conflicting first commit. |
| `.gitignore` / licence template | **No** | We push the real files, including the licence text that must match the app's. |

The package name inside the repo is separate from the repo names: the draft
`src/engine/package.framework.json` carries `@askkim/pedigree-engine`, and
`scripts/verify-framework-manifest.ts` fails on any other name. Do not choose a new package name here;
an npm `@askkim/...` release stays deferred and is the owner's choice.

Create both empty repositories now with the chosen paired names and record both URLs in the cutover
plan. C2 and C5 populate them later; the visibility and template choices are the same.

### 2. Settings that matter — needs your account

1. **Settings → General → Default branch:** `main`.
2. **Settings → Branches → Add branch protection** on `main`: require a pull request and zero required
   approvals (GitHub does not let authors approve their own pull requests), and tick *Do not allow
   force pushes*. The app repo takes landings from one train; this repo has no train yet, so a protected
   branch is the cheap equivalent.
3. **Settings → Actions → General:** leave *Workflow permissions* on **Read repository contents**. No
   workflow needs write access before the first package is published.
4. **Settings → Pages:** leave it off for now. C5 scaffolds the starter; X7 adds a Pages workflow and
   ships the Pages site in each repo after M5, and you enable Pages with source GitHub Actions on both.
5. **Settings → Secrets and variables → Actions:** nothing yet.

### 3. First push — needs push rights, an agent does it

The engine repository's first commit carries, in this order:

- `package.json` — copied from the draft `src/engine/package.framework.json`, keeping its
  `./src/engine/*`, `./src/features/*` and `./src/utils/*` targets because the copied trees keep their
  `src/` layout.
- `package-lock.json` — generated after adding the pinned `typescript` and `vitest` devDependencies to
  the engine manifest, so `npm ci`, `npx tsc --noEmit` and `npx vitest run` resolve.
- `LICENSE` — the same **AGPL-3.0-or-later** text as this repo, plus `LICENSE-APACHE`, `NOTICE`,
  `CONTRIBUTING.md`, `DCO` and `THIRD_PARTY_NOTICES.md` — copied from this repo by C2.
- `README.md` — what the package is, that React lives only under `./react`, and that the SQLite drivers
  are optional peers.
- `src/engine/`, `src/features/`, and the extractable `src/utils/` files, copied by the C2 row.
- `vitest.config.ts` (copied from P3's `vitest.engine.config.ts`) and a `ci.yml` that runs `npm ci` and
  `npx vitest run --config vitest.config.ts`.
- `.gitignore`, `.nvmrc`, `tsconfig.json`.

### 4. Point the app at it — needs push rights, an agent does it

C4 is one commit, never two: mount the submodule at `packages/engine`, set the aliases, and land. A
half-done cutover breaks the build for everyone.

### 5. The one command that proves the switch

From this repo, after C4 lands:

```bash
FRAMEWORK_ROOT=packages/engine/ npm run verify:extraction
```

C4 must make `tsconfig.engine.json` include the moved `packages/engine/src/engine`,
`packages/engine/src/features` and `packages/engine/src/utils` trees (or teach the rehearsal to map the
moved includes) before this command can pass.

You want the line `[verify:extraction] PASS — isolated … compiled with zero domain/app/storage files, and its N test file(s) / M test(s) passed with no Pedigree layer present.` It compiles and tests the framework with no Pedigree layer present, so a green line means the code really lives in the new repo and the app no longer needs it in `src/`.

If it fails, the first line can be an include error, not a missing file, such as:
`[verify:extraction] FAIL — tsconfig.engine.json does not include packages/engine/src/engine…`. A
missing-file path usually still says `src/engine` where it should say `packages/engine/src/engine`.

### What only you can do, and what an agent can do

| Step | Who | Why |
| --- | --- | --- |
| Create both repos, choose their names and visibility | **You**, your account | Repositories belong to your account |
| Branch protection, Actions permissions, Pages setting | **You**, your account | Repo settings are owner-only |
| Record both repo URLs in the cutover plan | You or an agent | It is a short edit |
| First push, submodule mount, alias repoint | Agent, with push rights | Normal code work behind the gates |
| Run `verify:extraction` after the cutover | Anyone | Read-only |
