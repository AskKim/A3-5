# Environment Baseline | 2026-12-02T17:12:00Z | freebuff | 0.1.0-alpha.3

## Verdict

FLAG (flagged=1 unresolved=1)

No listed baseline check failed: install, typecheck, preflight lint, the env-var contract and the
protected-path probes all pass. The one open row is the runtime major this runner is on, which this
environment cannot change and CI does not share.

## Inventory

- Runner identity: `freebuff` (declared), shell present — `git 2.43.0`, `node v24.22.1`, `npm 11.19.1`.
- `node_modules/` present after `npm ci`: exit 0; two install scripts not run (`esbuild@0.28.2` postinstall, `tesseract.js@7.0.0` postinstall), and the build/typecheck below prove the tree is usable without them.
- `npm run -s preflight:lint` → `PREFLIGHT_LINT_OK` (exit 0).
- `npm run -s lint` (`tsc --noEmit`) → exit 0 on this tree.
- `.env.example` exists and still reads `# No required environment variables.` — no backend, no required secret.
- `/import/` and `/old/`: `npm run dev` answers **403** for `/import/`, `/old/` and `/import/x.ts` with `Forbidden: /import/ is read-only…`; `dist/` contains neither directory; no `src/` file imports either (the Vite plugin blocks both at transform time).
- Runtime major: `.nvmrc` `26`, `engines.node` `>=26`, runner `v24.22.1` — recorded below, not silently accepted. `verify:sweep-hygiene` checks that `.nvmrc` and `engines` agree (they do); it does not police the runner's major.

## Unresolved

- [LOW] This runner is Node 24.22.1 while `.nvmrc`/`engines.node` require 26; the gates and build pass here, but CI installs 26 and that is the runtime that ships → owner action: run the suite on Node 26 where it matters (CI already does); treat any local pass on 24 as indicative, not authoritative.

## Files Changed

`prompts/preflight/uni/reports/ai-baseline.md` (this report). `docs/handoff-state.json` is written by the sweep driver, not by this step's worker.

SEVERITY: crit=0 high=0 med=0 low=1 info=0
