SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Engine and starter repositories (owner reference)

## PART 1 — FOR HUMANS

Both paired repositories exist now. Nothing on this page asks you to create them.

| Repository | URL | What it holds |
| --- | --- | --- |
| Engine | <https://github.com/AskKim/offline-pwa-engine> | The standalone framework: `packages/engine/src/engine/`, `packages/engine/src/features/`, the extractable `src/utils/` files and the `./react` hooks exported from them. This app mounts it as the submodule `packages/engine` at `5e0758a`, and also consumes the npm package `@askkim/offline-pwa-engine@0.1.0-alpha.5`. |
| Starter | <https://github.com/AskKim/offline-pwa-starter> | The starter template built on the engine: `index.html`, `public/`, the share-inbox path, the storage ladder, `DialogShell`, `AsyncErrorToastHost` and the parameterised Vite plugins. Main is at `686d99b`. |

The cutover plan `AskKim/staging/plans/handoff-v4-boot-lock-shims-and-cutover.yaml` (V4 M5) is finished and deleted from staging. Its close record, `AskKim/staging/plans/V4-M5-M6-CLOSED-2026-12-22.md`, holds both URLs and states that all six rows, C1 to C6, are DONE; it names the engine cutover `84b4146` (C2) and the starter scaffold `5d569e1` (C5).

### How to change them — owner steps

1. **Rename or transfer.** In the repository on GitHub: **Settings → General → Repository name**, or **Settings → Danger Zone → Transfer**. After a rename or transfer, update the URL in this app's `.gitmodules`, `.git/config` and any plan or README that names it. Ask an agent to make and land those edits.
2. **Visibility.** In the repository: **Settings → General → Change visibility**. Both repositories are public. A private `packages/engine` submodule breaks cloning for anyone but you, and GitHub Pages on the free plan needs a public repository for the starter. Change visibility only with that cost in mind.
3. **Settings that matter.** These live in each repository's **Settings** and need your account: default branch `main`; a branch protection rule on `main` that requires a pull request with zero required approvals and does not allow force pushes; **Actions → General → Workflow permissions** on **Read repository contents**; **Pages** off until X7 adds the Pages workflow and you enable source GitHub Actions on both. No repository secrets are needed yet.
4. **Package name stays separate.** The repository names are part of creating the engine and starter repositories; the package name inside the engine repository is separate. The published package is `@askkim/offline-pwa-engine` (version `0.1.0-alpha.5`), matching `packages/engine/package.json`; this app declares it in `package.json` dependencies, and `scripts/verify-framework-manifest.ts` fails on another name or on a version mismatch between the installed package and the submodule. Changing that name is a separate owner decision, not a repository rename.

The first push to the engine (C2), the submodule cutover (C4) and the starter scaffold (C5) are done. To prove the extracted engine still stands without this app, run:

```bash
FRAMEWORK_ROOT=packages/engine/ npm run verify:extraction
```

You want the line `[verify:extraction] PASS — isolated … compiled with zero domain/app/storage files, and its N test file(s) / M test(s) passed with no Pedigree layer present.`

## PART 2 — FOR AI / DEVELOPERS

**One line:** both repositories exist and the cutover plan is closed; this page is the owner's reference for changing them, not a creation guide.

The engine repository is `https://github.com/AskKim/offline-pwa-engine` (submodule `packages/engine`, `.gitmodules` URL `https://github.com/AskKim/offline-pwa-engine.git`, pointer `5e0758a27fc38d2a75136370de479af44cd84169`). The starter repository is `https://github.com/AskKim/offline-pwa-starter` (main at `686d99b`). The finished M5 cutover plan is deleted from staging; `AskKim/staging/plans/V4-M5-M6-CLOSED-2026-12-22.md` records both URLs and all six rows DONE.

### Changing the repositories

- **Rename or transfer:** the owner does it in GitHub **Settings → General**; an agent then updates `.gitmodules`, `.git/config`, plan references and docs in one landing. Do not rewrite history to change a repository name.
- **Visibility:** public stays the default. A private engine makes the submodule unreadable for other clones; a private starter blocks free-plan Pages later.
- **Repo settings:** default branch `main`; branch protection on `main` with a required pull request, zero required approvals and no force pushes; Actions workflow permissions read-only; Pages off until X7 adds its workflow and the owner enables GitHub Actions as the source. No secrets are needed yet.
- **Package name:** repository names are part of creating the engine and starter repositories; the package name inside the engine repository is separate. `packages/engine/package.json` carries `@askkim/offline-pwa-engine` at `0.1.0-alpha.5`, matching the published npm package that root `package.json` depends on. `scripts/verify-framework-manifest.ts` fails on any other name or a version mismatch between the installed package and the submodule.

### The command that proves the switch

From this repo, after C4:

```bash
FRAMEWORK_ROOT=packages/engine/ npm run verify:extraction
```

C4 must keep `tsconfig.engine.json` including the `packages/engine/src/engine`, `packages/engine/src/features` and `packages/engine/src/utils` trees (or teach the rehearsal to map the moved includes). You want `[verify:extraction] PASS — isolated … compiled with zero domain/app/storage files, and its N test file(s) / M test(s) passed with no Pedigree layer present.`

If it fails, the first line can be an include error, not a missing file, such as:
`[verify:extraction] FAIL — tsconfig.engine.json does not include packages/engine/src/engine…`. A
missing-file path usually still says `src/engine` where it should say `packages/engine/src/engine`.

### What only you can do, and what an agent can do

| Step | Who | Why |
| --- | --- | --- |
| Rename or transfer either repository, change visibility | **You**, your account | Repositories belong to your account |
| Branch protection, Actions permissions, Pages setting | **You**, your account | Repo settings are owner-only |
| Update `.gitmodules` and references after a rename | Agent, with push rights | Normal code work behind the gates |
| First push, submodule mount, alias repoint | Agent, with push rights | Already done in C2, C4 and C5 |
| Run `verify:extraction` after the cutover | Anyone | Read-only |
