<!--
SPDX-License-Identifier: AGPL-3.0-or-later
-->

# ENGINE-STRANGER-ROUTE-1 — engine route and fresh-checkout result (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `ENGINE-STRANGER-ROUTE-1` on `AskKim/A3-5`, read at `main` `c08cae1eafadcd277538fdfccdff2b54ad7b7e2d` (submodule `packages/engine` at `d2117287456cad7a8ace2ee4f03f9729ed36d325`, tag `v0.1.0-alpha.3`). Look only: no app code, engine code, test, gate, cap, ceiling or deploy file changed.
**Engine repo read:** fresh clone of `AskKim/offline-pwa-engine` `main` at `b08a7133aa0cc4ea88bfc8781d208961716e196b` (2026-12-22T18:29:02+00:00), package version `0.1.0-alpha.3`.

## PART 1 — FOR HUMANS

### The route in three lines

1. The engine package is `@askkim/offline-pwa-engine`; A3-5 pins it exactly to `0.1.0-alpha.3` in `package.json:137`, and the lock installs the npm tarball `offline-pwa-engine-0.1.0-alpha.3.tgz` (`package-lock.json:12,66-70`).
2. The engine source lives in `AskKim/offline-pwa-engine` (`src/engine/`, `src/features/`, `src/utils/`), mounted in A3-5 as the git submodule `packages/engine` at `d211728` (tag `v0.1.0-alpha.3`); the app build reads the npm copy in `node_modules`, not the submodule.
3. A fresh checkout runs `git submodule update --init packages/engine` and `npm ci`; `verify:framework-manifest` checks the installed npm package name and that its version equals `packages/engine/package.json`; a pinned app keeps `0.1.0-alpha.3` until someone publishes a new engine version and bumps the pin and submodule together.

### Fresh checkout result

In a fresh clone of `AskKim/offline-pwa-engine` (the other repository, outside A3-5), the README's Quick Verification line (`README.md:39`: `npm ci && npm run typecheck && npm run test`) passes:

- In that other repository, `npm ci` exit 0 (109 packages).
- `npm run typecheck` exit 0 (no errors).
- `npm run test` exit 0, with its own `vitest.config.ts`: 74 test files, 855 tests passed.
- Also passed: `npm run test:coverage` (exit 0), `npm run verify:gates` (exit 0, all four scripts), `npm run verify` (exit 0).

A stranger who follows the setup section of `CONTRIBUTING.md` instead stops at its second command. `CONTRIBUTING.md:31-36` (Local Setup) runs `npm run prepare` then `npm run dev`; both fail with `Missing script`. `CONTRIBUTING.md:40-45` (Required Pre-PR Checks) runs `npm run build` and `npm run verify:chunks`; both fail with `Missing script`. `CONTRIBUTING.md:54-55,63` name files, a script and a release state that do not exist or no longer match the repository.

## PART 2 — FOR AI / DEVELOPERS

### 1. Route facts, each checked against both repos

| Fact | Answer | Evidence |
| --- | --- | --- |
| Package name | `@askkim/offline-pwa-engine` | Engine `package.json:2`; A3-5 `package.json:137`; installed `node_modules/@askkim/offline-pwa-engine/package.json` reports the same name. `scripts/verify-framework-manifest.ts:253-257` fails on any other installed name. |
| Pin A3-5 carries | exact `0.1.0-alpha.3` (no caret or tilde) | `package.json:137`; `package-lock.json:12`; `package-lock.json:66-70` locks `version` `0.1.0-alpha.3` resolved to `https://registry.npmjs.org/@askkim/offline-pwa-engine/-/offline-pwa-engine-0.1.0-alpha.3.tgz`. |
| Where the engine source lives | `AskKim/offline-pwa-engine` (`src/engine/`, `src/features/`, `src/utils/`), mounted as submodule `packages/engine` | `.gitmodules:1-3` URL `https://github.com/AskKim/offline-pwa-engine.git`; `git ls-tree HEAD packages/engine` gives gitlink `d2117287456cad7a8ace2ee4f03f9729ed36d325`; `git -C packages/engine describe --tags --always` gives `v0.1.0-alpha.3`; engine `package.json:2-3` name and version `0.1.0-alpha.3`. The fresh engine clone `main` is 2 commits ahead of that tag (`b08a713`, `0f14030`) and still says version `0.1.0-alpha.3`. |
| How a fresh checkout installs it | `git submodule update --init packages/engine` then `npm ci` | CI checks out with `submodules: recursive` then `npm ci` (`.github/workflows/ci.yml:53,152,369,380`; `.github/workflows/land-queue.yml:103,125`). `npm ci` installs the registry tarball into `node_modules/@askkim/offline-pwa-engine`; the submodule is separate. App build aliases point at `node_modules/@askkim/offline-pwa-engine/src/...` (`vite.config.ts:954-959`; `tsconfig.json:21-35`; `vitest.config.ts:142-148`). `tsconfig.json:69` excludes `packages/engine`; `tsconfig.engine.json:8-22` and `vitest.engine.config.ts:23` read the submodule. |
| What the version-sync check tests | `verify:framework-manifest` step 5: root `package.json` declares the engine dependency; installed package name is `@askkim/offline-pwa-engine`; installed npm package version equals `packages/engine/package.json` version | `scripts/verify-framework-manifest.ts:230-265` (declared dependency at `235-239`, name at `253-257`, version equality at `258-263`). It does not read the submodule commit, the tag, or the exact string in `package.json`/`package-lock.json`. Run on this tree: `[verify:framework-manifest] PASS` (55 specifiers, 55 files mapped, 5 React entries, 1 runtime dependency). |
| What happens to a pinned app when the engine changes | The app keeps `0.1.0-alpha.3` until the engine publishes a new version and A3-5 bumps the pin and submodule together | Engine main is already 2 commits past tag `v0.1.0-alpha.3` with the same version string; A3-5 still installs the locked `0.1.0-alpha.3` tarball, so the build does not change. Dependabot ignores this dependency (`.github/dependabot.yml:14-23`), so no automated bump opens. Moving the submodule pointer alone would make `verify:engine` / `verify:extraction` read newer code while the app build reads the npm copy, and the version check stays green while both `package.json` versions equal `0.1.0-alpha.3`. |

### 2. Fresh checkout commands, run word for word from the engine repo docs

Clone: `git clone --depth 1 https://github.com/AskKim/offline-pwa-engine` into `/tmp/engine-fresh` on 2026-12-22. No repo was changed.

| Doc and line | Command | Result |
| --- | --- | --- |
| `README.md:39` | `npm ci && npm run typecheck && npm run test` | PASS: npm ci exit 0; typecheck exit 0; 74 files / 855 tests passed. |
| `AGENTS.md:9-12` | `npm ci`, `npm run typecheck`, `npm run test`, `npm run test:coverage` | PASS, including coverage exit 0 (statements 82.47%, branches 73.98%, functions 84%, lines 83.99%). |
| `AGENTS.md:16-19` | four `npx tsx scripts/verify-*.ts` gates | PASS; `npm run verify:gates` exit 0. |
| `CONTRIBUTING.md:33` | `npm ci` | PASS. |
| `CONTRIBUTING.md:34` | `npm run prepare` | FAIL: `npm error Missing script: "prepare"`. |
| `CONTRIBUTING.md:35` | `npm run dev` | FAIL: `npm error Missing script: "dev"`. |
| `CONTRIBUTING.md:41` | `npm run verify` | Exit 0, but it runs only `typecheck && test && verify:gates`; the comment on lines 41-42 claims a coverage floor and registry/prompt/module/layer/engine/extraction/Android/contract invariants that are not in this repo's script. |
| `CONTRIBUTING.md:43` | `npm run build` | FAIL: `npm error Missing script: "build"`. |
| `CONTRIBUTING.md:44` | `npm run verify:chunks` | FAIL: `npm error Missing script: "verify:chunks"`. |

### 3. Doc breaks with file and line

| # | File and line | Break | What a stranger hits |
| --- | --- | --- | --- |
| 1 | `CONTRIBUTING.md:34` | `npm run prepare` named in Local Setup | Command fails, `Missing script: "prepare"`; engine `package.json` scripts are `typecheck`, `test`, `test:coverage`, `verify:gates`, `verify`, `verify:coverage` only. |
| 2 | `CONTRIBUTING.md:35` | `npm run dev` named in Local Setup | Command fails, `Missing script: "dev"`; there is no dev server script in the engine package. |
| 3 | `CONTRIBUTING.md:43` | `npm run build` named in Required Pre-PR Checks | Command fails, `Missing script: "build"`; there is no Vite app build in the engine repo. |
| 4 | `CONTRIBUTING.md:44` | `npm run verify:chunks` named in Required Pre-PR Checks | Command fails, `Missing script: "verify:chunks"` (npm suggests `verify:gates`). |
| 5 | `CONTRIBUTING.md:54` | Names `src/domain/improvements/registry-part-*.ts`, `docs/decisions/decisions.json` and `npm run verify:decisions` | None exists in the engine repo, and the script is missing; the sentence itself says both ledgers are retired. |
| 6 | `CONTRIBUTING.md:55` | Links `.github/pull_request_template.md` | File is missing; `.github/` holds only `workflows/`. |
| 7 | `CONTRIBUTING.md:48` + `scripts/README.md:5-8` | Text says the four gates are documented in `scripts/README.md`; the table lists only `verify-shareable-identifiers.ts` and `verify-opt-in-exports.ts` | A stranger misses `verify-readme-claims.ts` and `verify-agent-entry.ts`, both of which `verify:gates` runs (`package.json` `verify:gates`). The link itself resolves. |
| 8 | `CONTRIBUTING.md:63` | Says "Publishing to npm is out of scope for the current extraction order; the owner runs releases and tags" | Contradicts the live package: `@askkim/offline-pwa-engine@0.1.0-alpha.3` is published on npm (A3-5 `package-lock.json:68`) and the repo carries a Publish npm workflow. |
| 9 | `CONTRIBUTING.md:1-3` | Title and greeting say "The Free Pedigree Project" (copied from the app repo) | A stranger opening the engine repo is told they are contributing to the Pedigree app, not the standalone engine. |

Checked and clean in the fresh checkout: README `LICENSE`, `LICENSE-APACHE`, `CONTRIBUTING.md`, `NOTICE` links all resolve; `scripts/README.md` link resolves; `skills/` and `examples/` paths checked by `verify-agent-entry.ts` pass; `DCO` and `CHANGELOG.md` links resolve; `android-wrapper/BRIDGE_CONTRACT.md` is named as living in `AskKim/Pedigree` (`packages/engine/skills/wire-android-bridge-action/SKILL.md:10`), so its absence here is not a break.

### 4. Scope and open items

Changed in this chat: this state page, its rows in `docs/agent/state/INDEX-2026-12-22.md`, `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`, and one `chats` wire entry. Not changed: app code, engine code, engine repo, tests, gates, caps, ceilings, deploy files, `prompts/master_system_prompt.md`, `AGENTS.md` or `AskKim/Pedigree`.

Owner decisions left open:
- Whether the engine's `CONTRIBUTING.md` should be rewritten to the engine's own scripts (breaks 1-9 above) or deleted; this look job does not edit the engine repo.
- Whether engine main commits after tag `v0.1.0-alpha.3` (2 so far, same version string) should be tagged/bumped before A3-5 moves the submodule, and whether the version check should also compare the submodule commit or pin string.
