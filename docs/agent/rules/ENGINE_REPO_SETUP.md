SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Create the `engine` repository (owner steps)

## PART 1 — FOR HUMANS

You create one repository and set three switches. Everything else is a push an agent can make, and
one command proves it worked. This unblocks P3 here (`handoff-v4-package-shell-and-gate-split`), C2 →
C4 in `handoff-v4-boot-lock-shims-and-cutover`, and J3 in `workorder-browser-libs-audit-size-and-c4`.

## PART 2 — FOR AI / DEVELOPERS

**One line:** you create one repository and set three switches. Everything else is a push that an agent
can make, and one command proves it worked.

This unblocks three plans at once: P3 here (`handoff-v4-package-shell-and-gate-split`), C2 → C4 in
`handoff-v4-boot-lock-shims-and-cutover`, and J3 in `workorder-browser-libs-audit-size-and-c4`.

---

### 1. Create it — needs your account

GitHub → **+ → New repository**.

| Field | Choose | Why |
| --- | --- | --- |
| Name | `engine` | Short, and it matches what every doc already calls it. `pedigree-engine` is the package name *inside* the repo, not the repo name, so you do not need the prefix twice. |
| Owner | your own account (`AskKim`) | It has to sit beside the app for the submodule path `packages/engine`. An organisation adds a second place to manage access for no gain today. |
| Visibility | **Public** | The app is public under AGPL-3.0. A private submodule breaks cloning for anyone but you, and GitHub Pages on the free plan needs a public repo. |
| Initialise with README | **No** | An empty repo takes a clean first push. A README made by GitHub becomes a conflicting first commit. |
| `.gitignore` / licence template | **No** | We push the real files, including the licence text that must match the app's. |

Do **not** create `starter` yet. That is C5, later, and the same choices apply.

### 2. Settings that matter — needs your account

1. **Settings → General → Default branch:** `main`.
2. **Settings → Branches → Add branch protection** on `main`: require a pull request, one approval
   (yourself is fine), and tick *Do not allow force pushes*. The app repo takes landings from one train;
   this repo has no train yet, so a protected branch is the cheap equivalent.
3. **Settings → Actions → General:** leave *Workflow permissions* on **Read repository contents**. No
   workflow needs write access before the first package is published.
4. **Settings → Pages:** do **not** turn it on yet. The engine gets its own demo only when the starter
   app lands (C5). Turning it on now publishes an empty site and a red deploy.
5. **Settings → Secrets and variables → Actions:** nothing yet.

### 3. First push — needs push rights, an agent does it

The first commit carries, in this order:

- `package.json` — copied from the draft `src/engine/package.framework.json`, with the `src/` prefix
  removed so paths read `./engine/*` and `./features/*`.
- `LICENSE` — the same **AGPL-3.0-or-later** text as this repo, and `THIRD_PARTY_NOTICES.md`.
- `README.md` — what the package is, that React lives only under `./react`, and that the SQLite drivers
  are optional peers.
- `src/engine/`, `src/features/`, and the extractable `src/utils/` files, copied by the C2 row.
- `vitest.engine.config.ts` (P3) and a `ci.yml` that runs `npm ci` and `npx vitest run --config
  vitest.engine.config.ts`.
- `.gitignore`, `.nvmrc`, `tsconfig.json`.

### 4. Point the app at it — needs push rights, an agent does it

C4 is one commit, never two: mount the submodule at `packages/engine`, set the aliases, and land. A
half-done cutover breaks the build for everyone.

### 5. The one command that proves the switch

From this repo, after C4 lands:

```bash
FRAMEWORK_ROOT=packages/engine/ npm run verify:extraction
```

You want the line `[verify:extraction] PASS — isolated … compiled with zero domain/app/storage files`.
It builds the framework with no Pedigree layer present, so a green line means the code really lives in
the new repo and the app no longer needs it in `src/`.

If it fails, the first line of the failure names the file it could not find — usually a path that still
says `src/engine` where it should say `packages/engine/src/engine`.

### What only you can do, and what an agent can do

| Step | Who | Why |
| --- | --- | --- |
| Create the repo, choose name and visibility | **You**, your account | Repositories belong to your account |
| Branch protection, Actions permissions, Pages switch | **You**, your account | Repo settings are owner-only |
| Record the repo URL in the C2 row | You or an agent | It is a one-line edit |
| First push, submodule mount, alias repoint | Agent, with push rights | Normal code work behind the gates |
| Run `verify:extraction` after the cutover | Anyone | Read-only |
