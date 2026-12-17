SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Full sweep runbook fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/rules/FULL_SWEEP_RUNBOOK.md`](../rules/FULL_SWEEP_RUNBOOK.md) on fresh `origin/main`
`d43af35ef` (`d43af35ef1582975f1bbb80279e3e4fec7292d47`). All 139 lines (110 non-blank) were read
word for word. Each path, file name, command, gate, count, state, quoted wording and pointer was
checked against the current tree, `AGENTS.md`, `scripts/gates.json`, the workflows,
`scripts/merge-train.ts`, `vitest.config.ts`, the preflight manifest and its scripts, and the linked
pages. The round's fresh-eyes findings-page shape was used; `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`
was read through GitHub raw (HTTP 200, 11,422 B). The source page was not edited; docs only. No code,
copy, workflow, deploy file or other rules page changed.

**Result: 3 breaks.**

| Lines | What the page says | What the tree shows | Proposed wording |
| --- | --- | --- | --- |
| 52-65 | The Phase 1 table step IDs are duplicated and out of order: line 52 `4e` comes before line 53 `4d`; lines 60 and 62 both use `8c`; lines 61-65 run `8d`, `8c`, `8g`, `8e`, `8f`. | `npm run verify:sweep-parity` passes and checks gate names, not row IDs; the commands in the rows are real, but the labels collide and break the table's numeric order. | "Renumber the rows uniquely and in order: keep `4d` before `4e`; use `8b`-`8h` in table order (`8b` Chunk graph, `8c` Hidden boot, `8d` Reflow, `8e` Hidden modules, `8f` Bundle ceilings, `8g` Crawl surface, `8h` Module hidability)." |
| 69-73 | "`npm run coverage:domain\|components\|storage\|hooks\|engine\|native` each run one area's tests, cover only that area's `*.{ts,tsx}` into `coverage/shards/<area>/`, and enforce no floor ... so `verify:coverage` stays the only coverage gate." | `package.json` has seven shard scripts, including `coverage:scripts` (`COVERAGE_AREA=scripts vitest run src/domain/__tests__ --coverage`). `vitest.config.ts:25-33` lists `domain, components, storage, hooks, engine, native, scripts`; lines 204-219 give the scripts shard `include = ['scripts/**/*.ts']`, a `17/16/18/17` floor and `coverage/shards/scripts`. `docs/agent/rules/RULE_DETAILS.md:27` says the six source shards are reports and `coverage:scripts` runs the script tests under its own `scripts/**` floors. | "`npm run coverage:domain\|components\|storage\|hooks\|engine\|native` each run one area's tests, cover only that area's `*.{ts,tsx}` into `coverage/shards/<area>/`, and enforce no floor — a slice measures less than the whole suite (engine 38.23% st alone vs 76.46% aggregate), so `verify:coverage` stays the gate for the six source shards. `coverage:scripts` is the seventh shard: it runs the script tests with `COVERAGE_AREA=scripts` and covers `scripts/**/*.ts` into `coverage/shards/scripts/` under its own `scripts/**` floors." |
| 134-135 | "the lock itself — live branches, hosting plumbing, Bun/`workflow_dispatch`-only Pages, an explicit request before any change, and owner-only tags — is ..." | Current `LIVE_HOSTING_AND_TOPOLOGY.md` lines 68-73 (after the 2026-12-17 fix) say this tree's copy has no push trigger: it runs on `workflow_dispatch` and `workflow_call`, and the Merge Train dispatches it once per drain. Live `main` is `workflow_dispatch` only; live `release` also runs on a push to `main` and `release` (raw `deploy-pages.yml:4-8`; run `46235322201` was event `push`). | "the lock itself — live branches, hosting plumbing, Bun Pages with no push trigger in this tree (`workflow_dispatch` and `workflow_call`) and `workflow_dispatch` only on live `main`, while live `release` still has the older push path, an explicit request before any change, and owner-only tags — is ..." |

### Fix status (2026-12-17 fix work order)

All 3 breaks were re-checked against fresh `origin/main` `0d2770967` right before the edit. All 3
were still present; none was moot. The source page was fixed in
`949534ba63f0680f69c2f7c720a36c7bbea1da7b` (`949534ba6`, `fix(rules): apply FULL_SWEEP_RUNBOOK
fresh-eyes fixes`): one file changed, 14 insertions and 9 deletions, blob `fc89db407` to `1567b63fe`,
139 to 144 lines (110 to 115 non-blank). No app code, copy, gate or other rules page changed.

**ID citations checked before renumbering.** A search of the tree, rules pages, scripts, workflows
and gates for bare `4d`, `4e` and `8b`-`8h` found no gate, script or page that cites the runbook row
IDs. `scripts/verify-sweep-parity.ts` reads the command cell of each row, not its ID. The only other
matches are synthetic fixture rows in `src/domain/__tests__/sweepParity.test.ts:79-80,262` (`4d`
Site identity, `4e` Reflow browser, `4e` Ghost), unrelated text (`4d 20h`, `4d 4h`, `4d 17h`,
`8h claim window`, `shortCountdownLabel: '4d'`), and the two findings README rows. None needed a
change to stay true. The source page itself refers only to steps 1, 5 and 9 in prose, not to the
renamed IDs.

| Break | Lines | Status | Re-check on fresh `origin/main` `0d2770967` |
| --- | --- | --- | --- |
| 1 | 52-65 | Fixed in `949534ba6` | Rows now run `4c`, `4d` Changelog modules, `4e` Landing tree, `4f`; build rows now run `8b` Chunk graph, `8c` Hidden boot, `8d` Reflow, `8e` Hidden modules, `8f` Bundle ceilings, `8g` Crawl surface, `8h` Module hidability. `npm run -s verify:sweep-parity` PASS — 59 chain gates all run in CI and reachable from the full-sweep table, 67 CI commands accounted for, 20 named in the sweep, 8 build-only. |
| 2 | 69-73 | Fixed in `949534ba6` | Fresh `package.json` still has seven shard scripts including `coverage:scripts`; fresh `vitest.config.ts:25-33` lists `scripts`, and lines 198-210 keep `scripts/**/*.ts`, thresholds 17/16/18/17 and `coverage/shards/scripts`. The paragraph now names the seventh shard and its own `scripts/**` floors. |
| 3 | 134-135 | Fixed in `949534ba6` | Fresh `LIVE_HOSTING_AND_TOPOLOGY.md:68-73` still says this tree's copy has no push trigger (`workflow_dispatch` and `workflow_call`), live `main` is `workflow_dispatch` only, and live `release` still runs on a push to `main` and `release`. The sentence now names this tree, the live `main` copy and the live `release` copy. |

### What matched

- Header and shape: SPDX header, title `Full sweep runbook`, Part 1 and Part 2 headings and the
  contract match; 139 lines, 110 non-blank. `docs/FULL_SWEEP_SKILL.md` exists. The page names no
  old `AskKim/Misc` or new `AskKim/staging` reference, so the bridge repo rename changes nothing here.
- `AGENTS.md` is 22,987 B (under the quoted 24,000 B); `AGENTS.md:187-189` keeps the `full sweep`
  trigger and the pointer to this page. `GEMINI.md` and the binding rules loaded with
  `npm run rules:load`.
- `npm run -s verify:sweep-parity` printed PASS — 59 chain gates all run in CI and reachable from
  the full-sweep table, 67 CI commands accounted for, 20 named in the sweep, 8 build-only.
  `scripts/gates.json` holds 59 entries including `lint`, `lint:code` and `verify:engine`;
  `package.json` `verify` is `npm run verify:gates && npm run verify:coverage && npm run
  verify:test-baseline -- --results coverage/vitest-report.json`.
- CI `.github/workflows/ci.yml` has `verify` and `build-size` jobs with no `needs:` between them;
  the `build-size` job runs `verify:chunks`, `verify:hidden-boot`, `verify:hidden-omission`,
  `verify:audit-budget -- --build` and `verify:bundle-budget`. `scripts/merge-train.ts` runs
  `verify:gates` (line 439) and `verify:bundle-budget` (line 447) before the merge is pushed.
- Phase 1 commands and gates match the current scripts/package: `lint` is `tsc --noEmit`;
  `lint:code` is `oxlint --config .oxlintrc.json src scripts`; `verify:engine` is
  `tsc -p tsconfig.engine.json --noEmit`; 4a-4f exist with the stated behavior; `npm run verify`
  runs one suite through `verify:coverage`; `preflight:lint` and the exact `preflight-run-context`
  flags exist; release versions are `0.1.0-alpha.3` in `package.json`, `public/version.json`,
  `CURRENT_APP_VERSION` and `versionName`; `verify:chunks` uses `scripts/chunk-cycle-allowlist.json`;
  `verify:hidden-boot` reads the keeper `dist/` boot closure; `verify:reflow-browser` finishes
  Getting Started's documented defaults (blank name, preselected species, empty workspace) on each
  fresh profile; `verify:hidden-omission` reads `dist/hidden-omitted.json`; `verify:indexability`
  checks the sitemap, canonicals, no-JS text floor/anchors, JSON-LD, soft-404 and the 100 KB
  non-page artifact rule; `verify:module-hidability` is static; `verify:site-identity` checks
  canonicals, robots sitemap, sitemap `<loc>` and the three 404 redirect shapes, and
  `deploy-pages.yml:213` runs `bun scripts/verify-site-identity.ts --base="$BASE_PATH"`.
  `ci.yml`, `release.yml` and `deploy-pages.yml` grep `dist/manifest.webmanifest` for
  `"start_url":"./"`, `"scope":"./"` and `"id":"./"`.
- `scripts/verify-landing-tree.ts` matches the listed artifact classes and exemptions, and
  `scripts/land.ts:267` runs it before queueing. `scripts/verify-merge-integrity.ts` and
  `scripts/lib/merge-integrity.ts` implement the `allowedDrops` path rule and shallow-clone SKIP
  with the tree leg still running. `scripts/changelog-modules.ts` has `--write`;
  `scripts/verify-field-owners.ts` uses the declared reason/register rule and treats
  `registrationNumber` and `grandChampionNumber` as identity fields; `scripts/verify-silent-catches.ts`
  implements the baseline and `--write-baseline`.
- Preflight: `prompts/preflight/uni/manifest/preflight.manifest.json` lists Phase A runners
  `["ai-studio","freebuff"]` and Phase B runners `["antigravity","freebuff"]`, so `freebuff` is in
  both brackets. `preflight-log.mjs` supports `--plan --platform`, `--step/--status/--platform/
  --severity/--files/--error`, the three statuses, and writes `severity` into new
  `history[]` entries. `preflight-final-report.mjs` supports `--write` and prints `WART REPORT` and
  `WART_TOTAL`. `gen-preflight.mjs` without `--write` validates the manifest and reports drift
  without writing; `--check` is the failing variant. `docs/preflight-state.json` has the schema and
  `history[]` keys the page names.
- Android: `scripts/verify-android.ts` checks wrapper completeness, version alignment, manifest
  flags and dependency policy; `scripts/android-build-remote.mjs` header names `actions:write` (and
  `repo` for private repos), dispatches `.github/workflows/build-android-apk.yml` and prints the
  run conclusion. `docs/FULL_SWEEP_SKILL.md` exists. The Phase 2 and Phase 3 links resolve to
  headings in `SWEEP_RULED_OUT_AND_PHASES.md` (`#### Phase 2 — Repo & Git environment` at line 862,
  `#### Phase 3 — Agent environment` at line 881); the LIVE_HOSTING and AGENTS.md §8 anchors resolve.
- Guardrails: `import/`, `export/`, `upload/` and `old/` exist and each holds `.gitkeep`;
  `prompts/master_system_prompt.md` exists; no `from 'import/` or `from 'old/` appears in `src/` or
  `index.html`; `scripts/layer-allowlist.json` parses as an empty JSON array; `git ls-files` has
  only `.env.example` for `.env*` and no `.jks`, `.keystore`, `.pem` or `.p12` files; the gradle
  files have no forbidden SDK dependency and only a disclaimer comment naming Firebase, Google Play
  Services and Capacitor; all 51 `.github/workflows/*.yml` declare `name`, `on` and `jobs`;
  `.github/workflows/guardrails.yml:63-75` imports PyYAML and calls `yaml.safe_load`.

### Notes and what could not be verified

- PyYAML is unavailable in this shell: `python3 -c 'import yaml'` failed. As the page instructs, strict
  YAML validation could not run; workflow `name`/`on`/`jobs` declarations were checked textually.
- The timing figures (`238s` on 2026-12-01, `138-265s` on 2026-12-02, and the per-shard seconds on
  Node 24.22.1) were not re-measured in this read. The current shell is Node `v24.22.1`; `.nvmrc` is
  `22` and `engines.node` is `>=22`; `scripts/verify-sweep-hygiene.ts` and
  `preflight-run-context.mjs` both warn on a major mismatch. The engine 38.23%/76.46% figures still
  appear in the `vitest.config.ts` coverage comment (lines 18-22).
- Earlier `docs/preflight-state.json` history entries predate the `severity` field; new entries
  written by `preflight-log.mjs` include it when supplied.
- The 24,000 B Antigravity truncation limit is an external platform claim and is not recorded in
  this repository; `AGENTS.md` is 22,987 B, below it.
- Full `npm run verify` and `npm run build` were not run; this was a docs-only read. The standing
  checks were run on this branch before landing; results are in the landing report.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `d43af35ef1582975f1bbb80279e3e4fec7292d47` (`d43af35ef`), fetched at
the start of the read on 2026-12-17. `docs/agent/rules/FULL_SWEEP_RUNBOOK.md` blob
`fc89db40764c0ac256e3b00e9dfb125e172cdc6c`, 139 lines (110 non-blank). It was not edited; only this
findings page and its two README rows were added. No code, copy, gate, workflow or other rule
changed.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git fetch origin +refs/heads/main:refs/remotes/origin/main` and `git log -1 origin/main` | `d43af35ef1582975f1bbb80279e3e4fec7292d47`, 2026-12-17T16:43:22Z |
| `wc -l`, non-blank count, `git rev-parse HEAD:...` | 139 lines, 110 non-blank; blob `fc89db40764c0ac256e3b00e9dfb125e172cdc6c` |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.e3956f0e850f.json` |
| `AskKim/buffy` raw `agent/IDLE_WORK_SHAPES.md` | HTTP 200, 11,422 B |
| `wc -c AGENTS.md`, `rg` trigger/pointer | 22,987 B; `AGENTS.md:187-189` has `full sweep` and this page's pointer |
| `npm run -s verify:sweep-parity` | PASS — 59 chain gates all run in CI and reachable from the full-sweep table, 67 CI commands accounted for, 20 named in the sweep, 8 build-only |
| `package.json`, `scripts/gates.json`, `scripts/run-gates.ts` | `verify` runs `verify:gates && verify:coverage && verify:test-baseline -- --results coverage/vitest-report.json`; gates.json has 59 entries; lint/lint:code/verify:engine match |
| `ci.yml`, `merge-train.ts` probes | `verify` and `build-size` have no `needs:`; build-size runs chunks, hidden-boot, hidden-omission, audit-budget and bundle-budget; Merge Train runs `verify:gates` and `verify:bundle-budget` |
| Script probes (`verify-*`, `changelog-modules`, `android-build-remote`, `preflight-*`, `gen-preflight`) | all commands, flags, paths, outputs and behaviors above match; `preflight-log.mjs` usage lists `ai-studio\|antigravity\|freebuff` and `completed\|failed\|skipped`; manifest has Phase A `[ai-studio,freebuff]` and Phase B `[antigravity,freebuff]` |
| `vitest.config.ts` and `package.json` coverage probes | seven shard scripts; `COVERAGE_AREAS` adds `scripts`; scripts shard uses `scripts/**/*.ts`, thresholds 17/16/18/17 and `coverage/shards/scripts`; break 2 confirmed |
| Version probes | `package.json`, `public/version.json`, `src/domain/upgradeGate.ts` and `android-wrapper/app/build.gradle.kts` all `0.1.0-alpha.3` |
| Manifest/workflow probes | `ci.yml`, `release.yml`, `deploy-pages.yml` assert `"start_url":"./"`, `"scope":"./"`, `"id":"./"`; deploy-pages runs `bun scripts/verify-site-identity.ts --base="$BASE_PATH"` |
| Anchor probes | Phase 2 and Phase 3 headings exist at `SWEEP_RULED_OUT_AND_PHASES.md:862,881`; LIVE hosting heading and AGENTS §8 heading exist |
| Guardrail probes | dirs and `.gitkeep` present; layer allowlist is `[]`; tracked env/key list only `.env.example`; forbidden imports none; gradle only disclaimer comment; 51 workflow files have `name`/`on`/`jobs`; `guardrails.yml:63-75` uses PyYAML |
| `python3 -c 'import yaml'` | failed (PyYAML unavailable); strict YAML parse not run, as the page instructs |
| `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check` | run on this branch before landing; results are in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-13 | SPDX, title, Part 1 intro, trigger, 24,000 B claim, AGENTS pointer | matches; AGENTS 22,987 B and pointer present; external truncation limit noted |
| 15-25 | Part 2 move, `verify:sweep-parity`, trigger, mirror, purpose | matches; mirror exists; parity PASS |
| 27-43 | Phase 1 package-manager paragraph and steps 1-3 | matches `package.json`, `.npmrc`, lockfile and scripts |
| 45-53 | table steps 4, 4a-4c, 4e, 4d, 4f | descriptions match; break 1 at 52-53 (`4e` before `4d`) |
| 54-65 | steps 5, 6, 7, 8, 8b-8f, 9, 9b | commands and gates match; break 1 at 60-65 (two `8c` rows, out-of-order `8d/8c/8g/8e/8f`) |
| 67-77 | coverage paragraph and Node-major warning | break 2 at 69-73; `.nvmrc`/engines/CI Node 22 facts match |
| 79-90 | status protocol, guardrails, `gen-preflight.mjs` | guardrails match textually; PyYAML unavailable locally; gen-preflight default writes nothing |
| 92-118 | Step 6 launcher walk, preview note, APK paragraph | preflight flags/brackets/report and Android static/remote claims match |
| 120-124 | Phase 2 and Phase 3 links | headings exist and anchors resolve |
| 126-131 | Report contract | process wording only; no conflicting tree claim |
| 133-139 | Live hosting lock section, anchor, sweep-specific sentence | break 3 at 134-135; LIVE_HOSTING and AGENTS.md anchors resolve |

**Checks for this findings page.** On this branch before landing: `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check`; exit codes and counts are in the landing
report. No source-page edit, code or copy change.
