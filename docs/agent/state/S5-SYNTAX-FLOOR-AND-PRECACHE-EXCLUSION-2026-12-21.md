SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — S5 syntax gate and precache exclusion, 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `S5`, row in `AskKim/staging` `plans/handoff-opfs-sahpool-hardening.yaml` (`scripts/audit-layers.ts + scripts/verify-browser-floor.ts + scripts/verify-syntax-floor.ts + package.json`).

## PART 1 — FOR HUMANS

### What changed

The storage driver can no longer slip into the startup code. `npm run verify:layers` now fails when
any file in `src/` imports `sqliteOpfsVfsAdapter` or `@sqlite.org/sqlite-wasm` with a static import;
the lazy `await import()` form is still allowed. `vite.config.ts` gives the driver and its
sqlite-wasm payload a named chunk and keeps that chunk out of the service-worker precache.

A new gate, `npm run verify:syntax-floor`, runs `es-check es2018` over every chunk the first screen
fetches (the entry chunk and its static-import closure). It leaves out only the one lazy driver
chunk by name. That one accepted allowance is written down, with its date and reason, in
`scripts/verify-browser-floor.ts` (`SYNTAX_FLOOR_ALLOWANCE`). The build target stays ES2018.

### Proof

- Red-first: in a temp copy, a static import of `@sqlite.org/sqlite-wasm` and a static import of
  `./sqliteOpfsVfsAdapter` each made `verify:layers` fail (exit 1) and name the file; the dynamic
  `await import()` form passed (exit 0).
- Red-first: appending `globalThis?.probe` to an eager chunk made `verify:syntax-floor` fail (exit 1,
  `OptionalChaining` above ES8); after restoring the chunk it passed on 23 eager chunks.
- `npx tsc --noEmit` pass; focused tests `runGatesSpawn.test.ts` and `sweepParity.test.ts` 18/18
  pass; `npm run verify:gates` pass; `npm run build` pass; `npm run verify:syntax-floor` pass;
  `npm run verify:chunks` pass (107 chunks, 627 static edges, budgets held); `git diff --check`
  clean.

### Note

`src/engine/storage/sqliteOpfsVfsAdapter.ts` and the `probeOpfsSahPoolVfs()` probe (the S1
deliverables) are still absent from A3-5, so there is no driver call site to move into a probe
branch here. The gate rule, named chunk, precache exclusion and syntax gate are in place for the
commit that lands the driver.

## PART 2 — FOR AI / DEVELOPERS

- **Changed:** `scripts/audit-layers.ts` (static-import ban), `scripts/verify-browser-floor.ts`
  (`SYNTAX_FLOOR_ALLOWANCE`, CLI guarded so it can be imported), `scripts/verify-syntax-floor.ts`
  (new), `scripts/gates.json` (`verify:syntax-floor`), `scripts/run-gates.ts` (`BUILD_GATES` entry),
  `scripts/knowledge-base.ts` (`DEPENDENCY_PURPOSE` for `es-check`), `package.json` /
  `package-lock.json` (`es-check` devDependency plus the script), `vite.config.ts` (driver chunk
  group and precache ignore), `.github/workflows/ci.yml` (syntax-floor step in `build-size`),
  `scripts/README.md`, `docs/agent/rules/FULL_SWEEP_RUNBOOK.md`, `AGENT_READING_MAP.md`,
  `KNOWLEDGE_BASE.md`.
- **Not touched:** `build.target`/`build.cssTarget`, browser floors, bundle budgets, boot ceilings,
  `release`, `deploy-pages.yml`.
- **Staging / wire:** S5 row marked `[DONE]`; chat wire line appended.
