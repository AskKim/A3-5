# Node 22 Migration Set — Part 1 of 2: Runtime Config, `@types/node`, & Hygiene Guardrails

- **Set:** `node-22-migration` (Part 1 of 2)
- **Order:** Run **first** (before Part 2). Wait until this lands on `main` (and verify post-merge CI passes on Node 22.x) before starting Part 2.
- **Next in set:** `docs/plans/node-22-migration-set-2-of-2-docs-and-decisions.md`

---

## Prompt (copy/paste)

```text
TASK: Move the repository's declared Node runtime from Node 24 to Node 22 (major-only so platforms running slightly different 22.x minor versions stay compatible), align `@types/node` to `^22`, and add guardrails in `scripts/verify-sweep-hygiene.ts` + unit tests so `.nvmrc` and `engines.node` stay major-only and `.npmrc` never enables `engine-strict=true`.

STARTUP & GUARDRAILS (mandatory before any edit):
1. Ensure dependencies exist: `[ -d node_modules ] || npm ci`.
2. Load project rules: `npm run rules:load`.
3. Sync to latest main: `git fetch origin main && git status --short`. If behind `origin/main`, merge `origin/main` first; if working tree is dirty, stop and report.
4. NEVER use `as any`, `@ts-ignore`, or `@ts-expect-error`, and keep `npm run lint:code` (`oxlint`) clean.
5. NEVER edit `prompts/master_system_prompt.md`, `src/main.tsx`, `src/App.tsx`, `index.html`, `.github/workflows/deploy-pages.yml`, `.github/workflows/release.yml`, or the `release` branch.
6. NEVER add `engine-strict=true` to `.npmrc` and NEVER pin a minor or patch version in `.nvmrc` or `package.json#engines.node`. Context: dependencies such as `jsdom@31` (`^22.22.2`), `undici@8` (`>=22.19.0`), and Vite 8 / Vitest 5 (`>=22.12.0`) target Node 22; CI's `actions/setup-node` resolves bare `22` in `.nvmrc` to the newest `22.x` LTS, while `engines.node: ">=22"` without `engine-strict` keeps sandboxes and developer machines on varied `22.x` (or `24.x`) minors working smoothly.
7. Preserve `PART 1 — FOR HUMANS` / `PART 2 — FOR AI / DEVELOPERS` headers, zero fixed `/tmp/...` paths in `scripts/`, and an explanatory comment inside every `catch` block that does not rethrow.

EXACT CHANGES:

1. Edit `.nvmrc`:
   - Replace `24` with `22` (single bare major integer with trailing newline, no `v`, no `.x`, no minor/patch).

2. Edit `package.json`:
   - Change `"engines": { "node": ">=24" }` to `"engines": { "node": ">=22" }`.

3. Downgrade `@types/node` and refresh `package-lock.json` AFTER step 2 (so `package-lock.json`'s root package entry also updates from `>=24` to `>=22`):
   - Run: `npm install --save-dev @types/node@^22 --no-audit --no-fund`
   - Confirm `package.json` declares `"@types/node": "^22..."`, `package-lock.json` reflects `@types/node` 22.x and root `"engines": { "node": ">=22" }`, and `.npmrc` still contains no `engine-strict`.

4. Audit `.github/workflows/*.yml`:
   - Check every workflow file for `node-version:` vs `node-version-file:` (e.g. `rg -n "node-version" .github/workflows/`).
   - Confirm every `actions/setup-node` step uses `node-version-file: .nvmrc` (or an input defaulting to `.nvmrc`). If any workflow hardcodes a `node-version:` literal, replace it with `node-version-file: .nvmrc`.

5. Strengthen `scripts/verify-sweep-hygiene.ts`:
   - Import `fileURLToPath` from `'node:url'`.
   - Export a pure helper:
     `export function checkNodeRuntimeParity(root: string, runningNode = process.versions.node): { problems: string[]; warnings: string[]; nvmrc: string | null }`
     so unit tests can drive it against temporary directories without touching the real repo.
   - Inside `checkNodeRuntimeParity`:
     - Keep the check that `.nvmrc` exists and `package.json#engines.node` exists.
     - Normalize `const rawNvmrc = fs.readFileSync(nvmrcPath, 'utf8').trim().replace(/^v/, '');`.
     - NEW guardrail 1 (bare major in `.nvmrc`): fail if `!/^\d+$/.test(rawNvmrc)` — explain that `.nvmrc` must stay a bare major integer (e.g. `22`) so CI resolves the latest `22.x` and platforms running slightly different minor versions stay compatible.
     - NEW guardrail 2 (major-only `engines.node` and parity): fail if `!/^>=\s*\d+$/.test(range.trim())` — explain that `package.json#engines.node` must be a major-only floor (e.g. `>=22`), never a minor/patch pin that causes `EBADENGINE` drift across platforms; also keep failing if `rangeMajor !== nvmrcMajor`.
     - NEW guardrail 3 (`.npmrc` `engine-strict`): if `path.join(root, '.npmrc')` exists and contains an uncommented `/^\s*engine-strict\s*=\s*true\b/im` line, fail explaining that `engine-strict=true` breaks installs on platforms running slightly different Node 22 minors.
     - Keep the non-blocking warning when `runningNode.split('.')[0] !== nvmrcMajor` (compare major only, never minor or patch!).
   - Keep the existing fixed-`/tmp` scan in `scripts/` intact and wrap top-level CLI execution inside:
     `if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { ... }`
     (using `process.exitCode = 1` or `process.exit(1)` cleanly when `problems.length > 0`).

6. Add unit tests in `src/domain/__tests__/sweepHygiene.test.ts`:
   - Include `@license` / `SPDX-License-Identifier: AGPL-3.0-or-later` and `PART 1 — FOR HUMANS` / `PART 2 — FOR AI / DEVELOPERS` header comments.
   - Create isolated temp directories with `fs.mkdtempSync` and clean them up in `afterEach`.
   - Test that `checkNodeRuntimeParity` returns zero problems and zero warnings for `.nvmrc` = `"22\n"`, `engines.node` = `">=22"`, `.npmrc` without `engine-strict=true`, across varied `22.x` minors (`"22.12.0"`, `"22.19.0"`, `"22.23.5"`).
   - Test that a different running major (`"24.22.1"` vs `.nvmrc` `"22"`) produces a warning with zero problems.
   - Test that `.nvmrc` pinning a minor/patch (`"22.23.5"`) fails in `problems`.
   - Test that `engines.node` pinning a minor/patch (`">=22.22.2"`) or mismatched major (`">=24"`) fails in `problems`.
   - Test that `.npmrc` containing `engine-strict=true` fails in `problems` (while `# engine-strict=true` comment does not).

7. Update `scripts/README.md`:
   - Update the `npm run verify:sweep-hygiene` row to document the new bare-major `.nvmrc` / `engines.node` and `.npmrc` `engine-strict` guardrails.

8. Regenerate `KNOWLEDGE_BASE.md`:
   - Run `npm run knowledge:write` so the live dependency table reflects `@types/node` `^22`.

VERIFICATION, LANDING & CLEANUP:
1. Run `npm run verify:gates` (must exit 0).
2. Run `node prompts/preflight/uni/scripts/preflight-run-context.mjs --dry-run` and confirm output prints `"required_major": "22"`.
3. Run `npx vitest run src/domain/__tests__/sweepHygiene.test.ts`.
4. Run `npm run verify:coverage` (full suite + coverage floors, since `package.json`, `scripts/`, and tests changed). Fix any failure until green.
5. Run `npm run build && npm run verify:chunks && npm run verify:hidden-omission`.
6. Check `git status --short` — ensure zero stray/untracked files exist; delete any `/tmp` scratch you created.
7. Commit (e.g. `chore(runtime): move declared Node major from 24 to 22 with minor-tolerant guardrails`) and land via `npm run land`.
8. Confirm landing: `git fetch origin main && git merge-base --is-ancestor HEAD origin/main && git rev-parse --short origin/main`.
9. Report concisely with `Verified: PASS`, `Landed: <sha> on main`, and `Need from you:`.
```
