SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Full sweep runbook

## PART 1 — FOR HUMANS

When the owner types **full sweep**, the assistant runs every gate, inspects the repo and the live
render, and writes one report — without changing source, committing or pushing. This page is the
whole routine. It moved out of `AGENTS.md` so that file stays under the 24,000 B an Antigravity
session reads before it truncates; the trigger phrase and a pointer stay there.

## PART 2 — FOR AI / DEVELOPERS

Canonical home of the full-sweep procedure (moved verbatim from `AGENTS.md` § *Full sweep*).
`verify:sweep-parity` reads the Phase 1 table below, so a gate added to CI must be added here.

Trigger: full sweep

The portable, project-agnostic copy of this routine is mirrored in
`docs/FULL_SWEEP_SKILL.md`. Repo-specific refinements belong here; changes that apply to

every project belong in the mirror, and only reach the account-level skill when the owner
explicitly asks for it to be published.

Purpose: one request produces the most comprehensive report this environment can
generate about the repo, using three independent evidence sources — the repo's own
gates, the Git/repo environment, and the agent environment (browser, static analysis,
report artifact). Report only: never change source, auto-fix, commit, push, upgrade
dependencies, or weaken a gate to make it pass. The launcher's own run record is the
sweep's output, not a source edit: `docs/handoff-state.json`, the step reports under
`prompts/preflight/uni/reports/`, and the launcher's single-use line rewrites are written
by the run and never by hand, while nothing under `src/` is touched. Run every step even
when an earlier one fails, so one run reports the whole picture.

### Phase 1 — The repo's own gates

Package manager: **npm** (`.npmrc` + `package.json`). `package-lock.json` is committed:
prefer `npm ci` for a deterministic tree, and fall back to `npm install` only when the
lockfile is stale or a dependency change is intentional.

| # | Step | Command |
| --- | --- | --- |
| 1 | Install | `npm ci` (falls back to `npm install` if the lock is stale); note blocked install scripts |
| 2 | Typecheck (app) | `npm run lint` (`tsc --noEmit`) |
| 2b | Code lint (JS/TS/React) | `npm run lint:code` (`oxlint --config .oxlintrc.json src scripts`) |
| 3 | Typecheck (engine/features/utils) | `npm run verify:engine` |
| 4 | Invariant gates | every `verify:*` step in the `npm run verify` chain — `verify:sweep-parity` holds CI and this table to the same list, so run step 5 rather than a hand-picked subset |
| 4b | Silent catches | `npm run verify:silent-catches` — fails a silent catch that neither reports nor carries a one-line reason comment; ratcheted by `scripts/silent-catch-baseline.json`, which may shrink but not grow without `--write-baseline` in the same diff |
| 4c | Merge integrity | `npm run verify:merge-integrity` — fails a landing merge that dropped a path its other side still had, or a restored path missing from the tree; each `allowedDrops` entry excuses only the paths it names. The history leg skips (and says so) in a shallow clone, where the tree leg still runs |
| 4d | Changelog modules | `npm run verify:changelog-modules` — fails a release note that offers a module this build hides, or a hidden module the note never mentions; `--write` reconciles the note |
| 5 | Aggregate shortcut | `npm run verify` — equals steps 2–4, with the full suite running once inside `verify:coverage`; use it **instead of** them, never in addition, and never run a bare `npm test` beside it |
| 6 | Preflight | `npm run preflight:lint`; `node prompts/preflight/uni/scripts/preflight-run-context.mjs --branch "$(git rev-parse --abbrev-ref HEAD)" --version "$(node -p "require('./package.json').version")" --dry-run` |
| 7 | Release metadata | `package.json` version = `public/version.json` `appVersion` = `CURRENT_APP_VERSION` in `src/domain/upgradeGate.ts` = `versionName` in `android-wrapper/app/build.gradle.kts` |
| 8 | Build (root) | `npm run build` |
| 8b | Chunk graph | `npm run verify:chunks` — must run after `npm run build`; fails on any new circular chunk import (ratchet in `scripts/chunk-cycle-allowlist.json`) |
| 8d | Reflow | `npm run verify:reflow-browser` (build-only; needs Chromium; finishes Getting Started's documented defaults — blank name, preselected species, empty workspace — on each measurement's fresh profile before reading the route) |
| 8c | Hidden modules | `npm run verify:hidden-omission` — must run after `npm run build`; fails when `dist/hidden-omitted.json` disagrees with `MODULE_STATUS`, an omitted screen's module name survives in an emitted asset, or the service worker still precaches it |
| 8e | Crawl surface | `npm run verify:indexability` — must run after `npm run build`; fails when a sitemap URL has no emitted page, a canonical is not self-referential, a page's no-JS text falls under the floor or loses its anchors, JSON-LD fails to parse or repeats an `@id`, the soft-404 wiring is missing, or a large non-page artifact is reachable |
| 8f | Module hidability | `npm run verify:module-hidability` — static, before the build; fails a registered module with no route, payload, stub or `MODULE_SHARED_CODE` reason, so a new module cannot be added unhidable |
| 9 | Pages subpath build | `npm run build -- --base="/<repo-name>/"` then assert `dist/robots.txt`, `dist/sitemap.xml`, manifest `start_url`/`scope`/`id` of `./`, subpath asset + manifest references in `index.html`; re-run the root build afterwards to leave `dist/` in root form |
| 9b | Site identity | `npm run verify:site-identity -- --base="/<repo-name>/"` — run on step 9's subpath build, before the root rebuild; fails when the canonical link, the `robots.txt` sitemap URL, the `sitemap.xml` `<loc>` or the `404.html` redirect (meta refresh, script redirect or fallback link) disagrees with `--base`. `deploy-pages.yml` runs the same gate under Bun: `bun scripts/verify-site-identity.ts --base="…"` |

Per-area coverage shards, for a runner that cannot finish the aggregate inside one shell:
`npm run coverage:domain|components|storage|hooks|engine` each run one area's tests, cover only that
area's `*.{ts,tsx}` into `coverage/shards/<area>/`, and enforce no floor — a slice measures less than
the whole suite (engine 38.23% st alone vs 76.46% aggregate), so `verify:coverage` stays the only
coverage gate. Measured on Node 24.22.1: domain 31s, components 118s, hooks 39s, storage 54s, engine 3s;
whole suite 238s on 2026-12-01 and 138-265s across six runs on 2026-12-02. **A runner on a different
Node major than `.nvmrc` is unsupported, not merely different** (`.nvmrc` 24, `engines.node` `>=24`): CI
installs 24.x, so a green run on another major is not the runtime that ships — `verify:sweep-hygiene` warns and
`preflight-run-context` reports it before a long suite.

Every Phase 1 row reports one status even when its tool is absent: `RAN <exit code>`,
`FAILED <first failing line>`, or `BLOCKED <missing tool, permission or SDK> → <what unblocks it>`.
Never omit a row for a missing tool, never report `RAN` unrun, never report `BLOCKED` for an installed
one — check the toolchain first, then report every status together.

Guardrails to assert: `import/`, `export/`, `upload/`, `old/` exist with `.gitkeep`;
`prompts/master_system_prompt.md` exists; no `from 'import/` or `from 'old/` in `src/`
or `index.html`; `scripts/layer-allowlist.json` parses as a JSON array; no tracked
`.env*` (except `.env.example`), `.jks`, `.keystore`, `.pem`, `.p12`; `android-wrapper`
gradle files free of Firebase, Google Play Services, Capacitor, Crashlytics, Amplitude,
Mixpanel; every `.github/workflows/*.yml` declares `name`, `on`, `jobs` (CI uses PyYAML —
if `python3 -c 'import yaml'` is unavailable, say strict YAML validation could not run).

Run `gen-preflight.mjs` **without `--write`** in a sweep: it validates the manifest and the
generated step lists and mutates nothing. `--write` is what rewrites tracked docs, and a
sweep never passes it.

### Step 6 drives the launcher — it does not preview it

The launcher is part of the sweep, not a probe beside it. `docs/handoff-state.json` is the
run's ledger: one `history[]` entry per step naming the runner, branch, version, HEAD, the
files it touched and the severity it left unresolved, and `preflight:report` turns those
severities into the wart table. So after the lint and the manifest validation, a sweep
walks the launcher's steps for its own runner and logs each one:

1. `node prompts/preflight/uni/scripts/preflight-log.mjs --plan --platform <runner>` (read-only) prints the remaining sweep-track steps in phase order, with the prompt file and report each one owns.
2. For each step: open its `file`, do the work it describes, write its `report`, then record it with `--step <id> --status completed --platform <runner> --severity crit=<n>,high=<n>,med=<n>,low=<n>,info=<n> --files <csv>`. A step that cannot run is recorded `skipped` or `failed` with `--error`, never dropped.
3. `freebuff` is named in both brackets, so it runs Phase A and then Phase B in the same sitting; `ai-studio` stops before Phase B and `antigravity` skips Phase A, which is what the brackets are for.
4. When the last Phase B step is recorded, run `npm run -s preflight:report -- --write` and print its `WART REPORT` and `WART_TOTAL` lines verbatim. Never summarise a nonzero count away, and never report a step as clean without its severity line.

The preview (`preflight-run-context.mjs --dry-run`) stays as the pre-check that names the environment, branch and version before step 1; it is not a substitute for the run.

The APK itself cannot be compiled without JDK 17 plus the Android SDK (~3–4 GB). `verify:android`
is the static stand-in (wrapper completeness, version alignment, manifest flags, dependency policy);
when a `GH_TOKEN` with `actions:write` is present, `node scripts/android-build-remote.mjs --ref <branch>`
dispatches the real `.github/workflows/build-android-apk.yml` build and reports its conclusion.

### Phase 2 — Repo & Git environment

Inventory, CI parity, dependencies, code size, hygiene markers and build output — the row-by-row table lives in [`docs/agent/FULL_SWEEP_PHASES.md`](./FULL_SWEEP_PHASES.md) § Phase 2.

### Phase 3 — Agent environment

Serve the app, inspect the real render (not a screenshot), take the accessibility baseline from the live DOM, measure runtime depth, and publish the report artifact — numbered steps in [`docs/agent/FULL_SWEEP_PHASES.md`](./FULL_SWEEP_PHASES.md) § Phase 3.

### Report contract

One entry per finding: what prompted it (which check), what that check actually does,
the wart concretely, and one plain sentence prefixed "Explain it like I'm 5:".
Then state plainly what could not run and why, and the environment state left behind
(servers, untracked files, `dist/`).

### Live hosting is off-limits unless the request says otherwise (owner decision)

**Hard stop, always in force.** Some branches serve **real people right now**, and the live copy may
not be the one you are in — in any repo, branch or dev copy:

- **Live branches stay as they are.** `release` — and any other branch a Pages site, app-store build
  or installer actually serves — keeps serving what it serves today: never push to it, rebase it,
  force-push it, port fixes into it or delete it.
- **Hosting plumbing is live infrastructure.** `.github/workflows/deploy-pages.yml`, the deploy steps
  in `release.yml`, the Pages source setting, the custom domain and the `404.html` / site-identity
  wiring are not dev scaffolding: never delete, disable, rename, retarget, "tidy up" or edit them to
  make a local gate pass. `deploy-pages.yml` is deliberately Bun-only and `workflow_dispatch`-only —
  change neither.
- **An explicit request is required.** Change any of the above only when the current request names it
  ("update release", "change the Pages source", "edit deploy-pages.yml"). Working in a dev copy is
  never permission to clean up the live path, and a failing live-side check is reported, not fixed.
- **Releases and tags are the owner's own procedures.** Never create or push a tag (`git tag`,
  `git push --tags`) or press **Release PWA & Android Bundle → Run workflow**; an agent's last step
  is the gate row on the landed tip plus the `Need from you:` line. Development branches stay
  unrestricted, and nothing here is live until the owner republishes the live branch — a sweep
  reports it **intentionally behind**, never as drift to repair.

Topology table, sweep consequences and the blocked-check remedy format:
[`docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md`](./LIVE_HOSTING_AND_TOPOLOGY.md).
