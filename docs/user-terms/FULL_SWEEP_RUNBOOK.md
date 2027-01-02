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
sweep's output, not a source edit: `docs/preflight-state.json`, the step reports under
`prompts/preflight/uni/reports/`, are written by the run and never by hand, while nothing under
`src/` is touched. The launcher never rewrites itself: every step line stays armed. A full rearm
(`preflight-reset.mjs --full`) clears both the ledger and the reports, so a freshly rearmed tree
has never been run. Run every step even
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
| 4a | Agent doc links | `npm run verify:agent-doc-links` — resolves every Markdown link in `docs/agent`, `docs/knowledge`, `docs/decisions`, the top-level `docs/*.md` pages and each generated primer against the folder that file is read from, and every `#fragment` against the headings of its target, so a page linked correctly at its own depth cannot 404 in the primer that repeats the sentence and a renamed section cannot leave its links landing nowhere |
| 4b | Silent catches | `npm run verify:silent-catches` — fails a silent catch that neither reports nor carries a one-line reason comment; ratcheted by `scripts/silent-catch-baseline.json`, which may shrink but not grow without `--write-baseline` in the same diff |
| 4c | Merge integrity | `npm run verify:landing-merge` — fails the landing merge itself when it deletes a file a parent still had or restores an older copy over a newer one; it reads only the merge commit and its two parents. Each `allowedDrops` entry excuses only the paths it names. The deep audit stays available as the package script `verify:merge-integrity` over every merge since `cutoff` |
| 4d | Changelog modules | `npx tsx scripts/changelog-modules.ts` (run without `--write`; there is no `verify:changelog-modules` npm script) — fails a release note that offers a module this build hides, or a hidden module the note never mentions; `A35_BASELINE_WRITE=1 npm run changelog:modules` reconciles the note |
| 4e | Landing tree | `npm run verify:landing-tree` — fails a stray download, a demo archive, a screenshot a harness wrote, a browser recording or an exported backup that sits in the tree or was added by this branch, and names the path. A folder a workflow legitimately fills needs an exemption with a reason inside the script, the way `public/assets/aistudio/` has one. the landing script runs the same check before it queues |
| 4f | Field owners | `npm run verify:field-owners` — reads the fields the animal editor saves, and fails a field that no reachable screen reads unless it is declared with a reason in the script (and, where the owner must act, a `humanAttentionRegister` row id). Identity fields (`registrationNumber`, `grandChampionNumber`) fail outright when only a hidden module shows them: they are identity, never a hideable display |
| 5 | Aggregate shortcut | `npm run verify` — equals steps 2–4, then one suite run (`verify:coverage`) whose JSON report the known-red baseline (`verify:test-baseline --results`) compares; use it **instead of** them, never in addition, and never run a bare `npm test` beside it |
| 6 | Preflight | `npm run preflight:lint`; `node prompts/preflight/uni/scripts/preflight-run-context.mjs --branch "$(git rev-parse --abbrev-ref HEAD)" --version "$(node -p "require('./package.json').version")" --dry-run` |
| 7 | Release metadata | `package.json` version = `public/version.json` `appVersion` = `CURRENT_APP_VERSION` in `src/domain/upgradeGate.ts` = `versionName` in `android-wrapper/app/build.gradle.kts` |
| 8 | Build (root) | `npm run build` |
| 8b | Chunk graph | `npm run verify:chunks` — must run after `npm run build`; fails on any new circular chunk import (ratchet in `scripts/chunk-cycle-allowlist.json`) |
| 8c | Hidden boot | `npm run verify:hidden-boot` — must run after `npm run build`; fails when a module whose status is hidden puts a chunk into the boot closure, named with its owner and size |
| 8d | Reflow | `npm run verify:reflow-browser` (build-only; needs Chromium; finishes Getting Started's documented defaults — blank name, preselected species, empty workspace — on each measurement's fresh profile before reading the route) |
| 8e | Hidden modules | `npm run verify:hidden-omission` — must run after `npm run build`; fails when `dist/hidden-omitted.json` disagrees with `MODULE_STATUS`, an omitted screen's module name survives in an emitted asset, or the service worker still precaches it |
| 8f | Bundle ceilings, both directions | `npm run verify:bundle-budget` — build-only; it builds the dev preview (`--base /<repo>/` with the preview identity) and the keeper tree (`--base /`, no `DEV_PAGES_REPO`) and checks each against its own numbers in `scripts/chunk-budget.json`. CI runs it in the `build-size` job, beside the gates rather than behind them, so a red gate cannot skip it; the Merge Train runs it before the merge is pushed |
| 8g | Crawl surface | `npm run verify:indexability` — must run after `npm run build`; fails when a sitemap URL has no emitted page, a canonical is not self-referential, a page's no-JS text falls under the floor or loses its anchors, JSON-LD fails to parse or repeats an `@id`, the soft-404 wiring is missing, or a large non-page artifact is reachable |
| 8h | Module hidability | `npm run verify:module-hidability` — static, before the build; fails a registered module with no route, payload, stub or `MODULE_SHARED_CODE` reason, so a new module cannot be added unhidable |
| 8i | Syntax floor | `npm run verify:syntax-floor` — must run after `npm run build`; runs `es-check es2018` over the eager chunks (the entry chunk's static-import closure) and excludes only the accepted lazy OPFS SAH-pool driver chunk recorded in `scripts/verify-browser-floor.ts`; without `dist/assets` it prints SKIP so the fast gate half stays usable before a build |
| 9 | Pages subpath build | `npm run build -- --base="/<repo-name>/"` then assert `dist/robots.txt`, `dist/sitemap.xml`, manifest `start_url`/`scope`/`id` of `./`, subpath asset + manifest references in `index.html`; re-run the root build afterwards to leave `dist/` in root form |
| 9b | Site identity | `npm run verify:site-identity -- --base="/<repo-name>/"` — run on step 9's subpath build, before the root rebuild; fails when the canonical link, the `robots.txt` sitemap URL, the `sitemap.xml` `<loc>` or the `404.html` redirect (meta refresh, script redirect or fallback link) disagrees with `--base`. `deploy-pages.yml` runs the same gate under Bun: `bun scripts/verify-site-identity.ts --base="…"` |

Per-area coverage shards, for a runner that cannot finish the aggregate inside one shell:
`npm run coverage:domain|components|storage|hooks|engine|native` each run one area's tests, cover only that
area's `*.{ts,tsx}` into `coverage/shards/<area>/`, and enforce no floor — a slice measures less than
the whole suite (engine 38.23% st alone vs 76.46% aggregate), so `verify:coverage` stays the gate for
the six source shards. `coverage:scripts` is the seventh shard: it runs the script tests with
`COVERAGE_AREA=scripts` and covers `scripts/**/*.ts` into `coverage/shards/scripts/` under its own
`scripts/**` floors. Measured on Node 24.22.1: domain 31s, components 118s, hooks 39s, storage 54s,
engine 3s;
whole suite 238s on 2026-12-01 and 138-265s across six runs on 2026-12-02. **A runner on a different
Node major than `.nvmrc` is unsupported, not merely different** (`.nvmrc` 22, `engines.node` `>=22`): CI
installs 22.x, so a green run on another major is not the runtime that ships — `verify:sweep-hygiene` warns and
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

The launcher is part of the sweep, not a probe beside it. `docs/preflight-state.json` is the
run's ledger: one `history[]` entry per step naming the runner, branch, version, HEAD, the
files it touched and the severity it left unresolved, and `preflight:report` turns those
severities into the wart table. So after the lint and the manifest validation, a sweep
walks the launcher's steps for its own runner and logs each one:

1. `node prompts/preflight/uni/scripts/preflight-log.mjs --plan --platform <runner>` (read-only) prints the remaining sweep-track steps in phase order, with the prompt file and report each one owns.
2. For each step: open its `file`, do the work it describes, write its `report`, then record it with `--step <id> --status completed --platform <runner> --severity crit=<n>,high=<n>,med=<n>,low=<n>,info=<n> --files <csv>`. A step that cannot run is recorded `skipped` or `failed` with `--error`, never dropped.
3. `freebuff` is named in both brackets, so it runs Phase A and then Phase B in the same sitting; `ai-studio` stops before Phase B and `antigravity` skips Phase A, which is what the brackets are for.
4. When the last Phase B step is recorded, run `npm run -s preflight:report -- --write` and print its `WART REPORT` and `WART_TOTAL` lines verbatim. Never summarize a nonzero count away, and never report a step as clean without its severity line.

The preview (`preflight-run-context.mjs --dry-run`) stays as the pre-check that names the environment, branch and version before step 1; it is not a substitute for the run.

The APK itself cannot be compiled without JDK 17 plus the Android SDK (~3–4 GB). `verify:android`
is the static stand-in (wrapper completeness, version alignment, manifest flags, dependency policy);
when a `GH_TOKEN` with `actions:write` is present, `node scripts/android-build-remote.mjs --ref <branch>`
dispatches the real `.github/workflows/build-android-apk.yml` build and reports its conclusion.

### Phase 2 — Repo & Git environment

Inventory, CI parity, dependencies, code size, hygiene markers and build output — the row-by-row table lives in [`SWEEP_RULED_OUT_AND_PHASES.md` § Phase 2](../agent/rules/SWEEP_RULED_OUT_AND_PHASES.md#phase-2--repo--git-environment).

### Phase 3 — Agent environment

Serve the app, inspect the real render (not a screenshot), take the accessibility baseline from the live DOM, measure runtime depth, and publish the report artifact — numbered steps in [`SWEEP_RULED_OUT_AND_PHASES.md` § Phase 3](../agent/rules/SWEEP_RULED_OUT_AND_PHASES.md#phase-3--agent-environment).

### Report contract

One entry per finding: what prompted it (which check), what that check actually does,
the wart concretely, and one plain sentence prefixed "Explain it like I'm 5:".
Then state plainly what could not run and why, and the environment state left behind
(servers, untracked files, `dist/`).

### Live hosting is off-limits unless the request says otherwise (owner decision)

**Hard stop, always in force.** A branch that serves real people is shared production in any repo,
branch or dev copy; the lock itself — live branches, hosting plumbing, Bun Pages with no push trigger
in this tree (`workflow_dispatch` and `workflow_call`), `workflow_dispatch` only on the live `main`
copy, and the older push path still on the live `release` copy, an explicit request before any change,
and owner-only tags — is
[`LIVE_HOSTING_AND_TOPOLOGY.md` § *Live hosting is
off-limits*](../agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md#live-hosting-is-off-limits-unless-the-request-says-otherwise-owner-decision) plus [`AGENTS.md` §8](../../AGENTS.md#8-turn-end-handoff-line-required). Sweep-specific: nothing there is live until the owner republishes
the live branch, so a sweep reports it **intentionally behind**, never as drift to repair — its
topology table, sweep consequences and blocked-check remedy format included.
