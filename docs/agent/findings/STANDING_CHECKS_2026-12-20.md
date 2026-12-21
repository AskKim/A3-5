SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Standing checks audit — 2026-12-20

**Last-Edited Timestamp:** 2026-12-21
**Base:** fresh `origin/main` from `AskKim/A3-5`, `0887baa05`, fetched 2026-12-20 03:27 UTC. Gate timings below were measured locally on `6e79169c5`; no check script or `package.json` changed between those tips.
**Shape:** 15 of `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: the most expensive standing checks, what each protects, and which proves only that a path or name exists.

**State today (2026-12-21):** The `check:doc-claims` red claim is fixed by `fe6cba2bc` ("clear the 18 stale doc claims on main", on `main`); the check now passes on this tip with 0 stale claims. The check itself pins the fix; no test file was added.

## PART 1 — FOR HUMANS

**Update — landing-merge check.** After this audit, `verify:merge-integrity` left the per-landing gate path and `verify:landing-merge` now runs on every landing instead. It compares only the landing merge commit with its two parents, not full history. It measured **3.8s** locally beside the old **179.2s**. It proves the same fact on each landing: the landing merge did not delete a file a parent still had and did not restore an older copy over a newer one. The full-history check stays available for a deep audit as `npm run verify:merge-integrity`.

**108 standing checks are sorted:** 56 entries in `scripts/gates.json`, 25 other `verify:*` or `check:*` entries in `package.json`, and 27 checks that run only in `.github/workflows/`. The three sources share many checks; each check appears once in the tables below.

Each row is marked one of three ways:

- **proves a fact** — it tests behaviour, a computed value, a structural rule or agreement between two things.
- **proves a path or name exists only** — it passes when a file, link, label, export, row or listed name is present; it does not test the words around it or whether the thing works.
- **proves neither** — it is a runner, a report-only digest or an advisory job that cannot fail a landing.

**Most expensive standing checks (measured locally where possible; CI figures are rough):**

| Check | Cost | Class | What it protects |
| --- | ---: | --- | --- |
| `verify:landing-merge` | 3.8s | proves a fact | The landing merge kept every file and newer copy its parents had. |
| `verify:merge-integrity` (deep audit, not per landing) | 179s | proves a fact | Every merge since `cutoff` kept files `main` already had. |
| `verify:test-baseline` | over 116s locally without `--results`; seconds in CI with `--results` | proves a fact | Whole unit suite against the known-red list. |
| `verify:coverage` | roughly 2 minutes or more | proves a fact | Whole unit suite plus changed-file coverage floor. |
| `verify:hidden-builds` | roughly 3 to 5 minutes, manual | proves a fact | Four hidden-module production builds. |
| `verify:extraction` | 10s | proves a fact | Engine and features compile and pass tests with the app removed. |
| CI `reusable-android-apk.yml` | roughly 3 to 5 minutes | proves a fact | Android APK still assembles. |
| CI `reusable-repo-health.yml` (weekly) | roughly 1 to 2 minutes plus `npm ci` | proves neither | Weekly digest only. |
| CI `reusable-build-hygiene.yml` (weekly) | roughly 1 to 2 minutes plus `npm ci` | proves neither | Build warm-up and artifact prune; size diff is off. |
| `nightly-upkeep.yml` (daily) | roughly 1 to 3 minutes | proves neither | Knowledge refresh PR, rotating doc slice, image cleanup PR, issue. |
| `verify:bundle-budget` | 6s warm | proves a fact | Dev and keeper bundle ceilings. |
| `lint` | 5.3s | proves a fact | TypeScript typecheck. |
| `verify:audit-budget -- --build` | 4.9s warm | proves a fact | All-modules bundle weight ceiling. |

**Three that prove least for their cost:**

1. **`verify:merge-integrity` — replaced on the landing path by `verify:landing-merge`.** It cost 179s, the largest single gate, and proves only one process fact: no landing merge deleted a file `main` already had or restored an older copy. The per-landing check now compares the landing merge itself with both parents and fails on a deleted file or older copy. The fact stays on every landing; the scan cost is gone from the gate path.
2. **`reusable-build-hygiene.yml` in `repo-ops.yml` — remove.** It runs weekly, builds the app and most of its assertions are off: `baseline-kb` is 0, so the size diff is disabled, and `size-diff-advisory` is true. It only warms a cache, prints measurements and prunes expired artifacts. That is maintenance, not a standing check.
3. **`reusable-repo-health.yml` in `repo-ops.yml` — keep and say why.** It is a report-only weekly digest, but it covers external facts no local gate can prove: live site probes, external doc links, the Pages source branch and outdated packages. Turning network probes into blocking gates would make landings flaky; keep it as a weekly issue and keep it out of merge gating.

The weekly repo-health digest stays in `repo-ops.yml`. It covers live site probes, external doc links, the Pages source branch and outdated packages, which no local gate can prove. Turning network probes into blocking gates would make landings flaky, so it stays a report-only digest and out of merge gating.

**Other findings from the pass:**

- `check:doc-claims` was red at this read with 18 stale claims, including removed plans commands and moved paths. Commit `fe6cba2bc` cleared them (`check:doc-claims` passes on this tip). It is path/name-only, costs 3.4s, and runs only in the nightly slice and weekly report; it cannot block a landing.
- `check:doc-index` prints clean on the tree but exits 1 when `REPO` and `GITHUB_REPOSITORY` are missing because it tries to publish a rolling issue. The merge gate uses `verify:agent-index` instead.
- Several cheap checks prove paths or names only, but cost under 2s each (`verify:agent-doc-links`, `verify:agent-index`, `verify:live-docs`, `verify:readmes`, `verify:structure`, `verify:boot-shims`, `verify:framework-manifest`, `verify:fixtures`). They are not cost problems; they simply must not be read as proof that the linked page or named item is true.
- The original audit changed no check. The follow-up change above replaced the per-landing history scan with the cheap landing-merge check while keeping the deep audit available.

## PART 2 — FOR AI / DEVELOPERS

### Counts and method

- `scripts/gates.json`: 56 entries; each gate also exists as a `package.json` script.
- `package.json`: 78 `verify:*` and `check:*` entries; 53 are in the gates list, 25 are package-only (including the deep `verify:merge-integrity`).
- `.github/workflows/`: 53 YAML files. Active standing check jobs not already listed in the two tables above add 27 checks. Release, deploy, manual build/export/unzip/promote, branch-cleanup actions and unwired reusable templates are not checks and are listed under "Workflow map" below.
- Costs were measured on this checkout with warm `node_modules` using `npm run --silent` sequentially, rounded to 0.1s. Browser, build and CI workflow costs are estimates because they need Chromium, multiple Vite builds or GitHub runners. The gate run took 118.3s serially without `verify:merge-integrity`, which alone took 179.2s.

### A. Gates in `scripts/gates.json` (56)

| Check | What it actually asserts | Break it would catch | Cost | Class |
| --- | --- | --- | ---: | --- |
| `lint` | `tsc --noEmit` passes over the app. | Type errors or broken imports. | 5.3s | proves a fact |
| `lint:code` | `oxlint` passes over `src` and `scripts`. | Lint defects and suspicious patterns. | 1.5s | proves a fact |
| `verify:naming` | Retired brand spelling, cold-store wording and `core` file names do not return. | Old database/tag names or old storage words return. | 2.2s | proves a fact |
| `verify:modules` | `MODULES.md` matches the live module catalog and tree. | Generated module map goes stale after a move or classification change. | 0.4s | proves a fact |
| `verify:module-hidability` | Every module has a screen, payload, stub or named sharing reason when hidden. | A module cannot actually leave the build. | 0.4s | proves a fact |
| `verify:keep-off` | Modules on the keep-off list stay off in the keeper switch. | A deliberately disabled module turns back on. | 0.3s | proves a fact |
| `verify:fixtures` | Every import sample has a README row, rows resolve, and the disclaimer sentence is present. | An unlabeled sample is read as a real export. | 0.3s | proves a path or name exists only |
| `verify:active-adapter` | Only the store hook and storage stress port import the active adapter registry. | A second store handle creeps in. | 0.4s | proves a fact |
| `audit:docs -- --check` | Docs pages carry both halves and Wiring Guide references resolve. | Docs structure or Wiring Guide references drift. | 0.5s | proves a fact |
| `verify:inventory` | `EXTRACTION_INVENTORY.md` counts and file lists match the live catalog. | Inventory counts go stale or list a deleted file. | 0.3s | proves a fact |
| `verify:readmes` | Every layer README names its modules and names no missing file. | README and source names drift apart. | 0.3s | proves a path or name exists only |
| `verify:structure` | `.github/structure.txt` agrees with the real `.github/` tree. | A workflow is hidden from the map or the map names a deleted path. | 0.4s | proves a path or name exists only |
| `verify:layers` | Imports follow layer direction; engine and features use no DOM globals; allowlist shrinks. | Layer boundaries entangle. | 0.5s | proves a fact |
| `verify:engine` | `tsc -p tsconfig.engine.json --noEmit` passes. | The engine breaks in isolation. | 0.5s | proves a fact |
| `verify:boot-shims` | Five boot shim files exist and export every name the boot files import. | Boot imports stop resolving before a build runs. | 0.3s | proves a path or name exists only |
| `verify:framework-manifest` | Every engine/features import has a package export and plain package code does not pull React. | Package export or React-boundary drift. | 0.3s | proves a path or name exists only |
| `verify:extraction` | Copies engine, features and utils into a temp tree, compiles and runs their tests alone. | An engine test or import secretly needs the app. | 10.0s | proves a fact |
| `verify:android` | Static Android wrapper checks: Gradle wrapper, version alignment, assets and policy. | Broken wrapper, drifting version or unstageable assets. | 0.3s | proves a fact |
| `verify:windows-installer` | Windows callers share one workflow, use pinned WebView2, verify hash before extract, check runtime and signature, use shared setup. | Unsafe or drifting Windows installers. | 0.3s | proves a fact |
| `verify:versions` | Version strings agree everywhere and are valid SemVer with allowed prerelease tags. | A release ships five different versions. | 0.3s | proves a fact |
| `verify:licence` | The AGPL licence, Apache licence and NOTICE still carry their terms. | A licence file is deleted or softened. | 0.3s | proves a fact |
| `verify:changelog-modules` | Changelog matches hidden modules; no hidden feature is offered and no hidden module is unnamed. | Release notes contradict the build. | 0.3s | proves a fact |
| `verify:dual-audience` | Every source module and gate header has a plain-English half and a technical half. | The two-part header rule decays. | 0.3s | proves a fact |
| `verify:knowledge-base` | `KNOWLEDGE_BASE.md` matches generated facts from code and tree. | The project map goes stale. | 1.4s | proves a fact |
| `verify:facades` | Screens talk to the workspace only through typed facades. | A component bypasses the facade door. | 0.3s | proves a fact |
| `verify:contract` | Store contract key count and hash match, and a changelog reason exists. | A silent public key snapshot change. | 0.3s | proves a fact |
| `verify:a11y-keyboard` | Virtualized lists keep scroll boxes keyboard reachable and named. | A keyboard trap in a virtual list. | 0.3s | proves a fact |
| `verify:a11y-targets` | Controls meet the 24x24 px class minimum in source. | An undersized tap target returns. | 0.4s | proves a fact |
| `verify:contrast` | WCAG contrast ratios computed from theme tokens meet thresholds. | An unreadable colour token. | 0.4s | proves a fact |
| `verify:browser-floor` | Build target, warning and styling browser floors agree. | Browser-floor claims drift apart. | 0.3s | proves a fact |
| `verify:reflow` | Form controls keep the reflow guard classes at 400% zoom. | A control pushes a neighbour off screen. | 0.3s | proves a fact |
| `verify:human-register` | Owner register claims about plans, workflow secrets and evidence paths match the tree. | The owner to-do register goes stale. | 0.3s | proves a fact |
| `verify:agent-config` | Rule files carry required clauses, refuse retired wording and resolve cited commands and paths. | Assistant rules drift or cite dead commands. | 0.4s | proves a fact |
| `verify:rule-duplication` | No paragraph appears verbatim in two rule sources. | Two rule copies drift apart. | 0.3s | proves a fact |
| `verify:agent-doc-links` | Relative Markdown links and fragments resolve in agent docs, primers, knowledge and decisions. | A dead doc link or missing heading. | 0.4s | proves a path or name exists only |
| `verify:live-docs` | Every docs page is named on the live list or has a live reader. | An unlisted docs page ships. | 1.2s | proves a path or name exists only |
| `verify:silent-catches` | Every catch has a comment naming its reason class. | An error is swallowed with no written reason. | 0.8s | proves a fact |
| `verify:landing-merge` | The landing merge kept every file and newer copy its two parents had, deleting no file a parent had and restoring no older copy over a newer one. | A landing merge silently deletes files `main` gained or keeps an old copy of a changed file. | 3.8s | proves a fact |
| `verify:memory` | Source follows the memory budget for photos, database copies and re-reads. | A full photo or second database copy stays in memory. | 2.0s | proves a fact |
| `verify:wire` | Wire entries have time, author, gist, claim and wait fields; author files are plain text; freshness, chat labels and size base/direction hold. | A malformed, misattributed or stale wire entry. | 0.3s | proves a fact |
| `verify:wire-index` | Wire `INDEX.md` matches the author files. | The wire index is stale or hand-edited. | 0.3s | proves a fact |
| `verify:ask` | Ask entries have Central time, author, question, dated answer and plain text. | A malformed ask entry or undated answer. | 0.3s | proves a fact |
| `verify:ask-index` | Ask `INDEX.md` matches the author files. | The ask index is stale or hand-edited. | 0.3s | proves a fact |
| `verify:agent-index` | Every state and findings page has rows in both READMEs, no row is stale, every rule-named page exists. | A missing index row or dead rule page. | 0.8s | proves a path or name exists only |
| `verify:workflows-catalog` | Admin workflows page matches the real workflow files. | Admin describes a renamed or deleted workflow. | 0.5s | proves a fact |
| `verify:wake-cards` | Wake cards hold only three single-line fields with a matching chat label; the memory jogger keeps its pointer line. | Extra state or malformed wake cards. | 0.3s | proves a fact |
| `verify:field-owners` | Every field the animal editor saves is shown by a screen or declared with a reason and register row. | A write-only field hole. | 0.5s | proves a fact |
| `verify:landing-tree` | The tree and branch commits carry no test-made files. | A stray download, screenshot, recording or backup lands. | 0.6s | proves a fact |
| `verify:sweep-parity` | Local verify chain and CI gate lists match. | A gate runs locally but not in CI, or the reverse. | 0.3s | proves a fact |
| `verify:sweep-hygiene` | No script writes a fixed `/tmp` path; Node version files agree and keep a bare major. | Sweep log contamination or Node version drift. | 0.3s | proves a fact |
| `verify:pages-publication` | Pages publish path stays one dispatch after landing, with no push trigger or second job; dev guard holds. | Broken or duplicated live publication. | 0.3s | proves a fact |
| `verify:decisions` | Decision ledger schema, dates, pointers, gates and gated on-disk invariants hold. | A bad ledger entry or false gated decision. | 0.3s | proves a fact |
| `verify:import-field-label` | Unit test: a field heading never becomes an animal name. | Import mislabels a field as an animal name. | 0.9s | proves a fact |
| `verify:import-plain-sentences` | Unit test: import and restore refusals use the app sentence, not parser text. | A raw parser error reaches the keeper. | 1.8s | proves a fact |
| `verify:import-empty-review` | Unit test: an empty review list gets the sentence that fits it. | Wrong empty review wording. | 0.8s | proves a fact |
| `verify:audit-budget -- --build` | Builds the release and all-modules bundles and bounds total JavaScript and dev-only weight. | Bundle weight creeps past its ceiling. | 4.9s warm | proves a fact |

### B. Package-only `verify:*` and `check:*` entries (25)

| Check | What it actually asserts | Break it would catch | Cost | Class |
| --- | --- | --- | ---: | --- |
| `verify:cold-store` | Part of `verify:naming`: old storage wording is not used for the cold store. | The glossary regression returns. | 1.2s | proves a fact |
| `verify:engine-name` | Part of `verify:naming`: no file name uses `core`. | The retired `core` file name returns. | 0.4s | proves a fact |
| `verify:merge-integrity` | Deep audit over every merge since `cutoff`: landing merges kept every file and newer copy `main` had, `mustExist` paths exist, `allowedDrops` are live, and renders keep merge drivers. | A merge silently deletes files `main` gained or reverts a one-side change. | 179.2s | proves a fact |
| `verify:gates` | Runs the 56 gates in four parallel workers and fails if any gate is red; coverage is not included. | Nothing itself; it orchestrates the gate rows above. | about 90s parallel | proves neither |
| `verify:test-baseline` | Whole unit suite passes against `known-red-tests.json`; new red rows are refused; CI reads `--results`. | A new failing test is hidden or a known-red row is abused. | over 116s locally; seconds in CI | proves a fact |
| `verify:fast` | Composite: `tsc --noEmit`, changed Vitest files and `verify:gates`. | Local quick regression. | roughly 1 to 2 minutes | proves a fact |
| `verify:chunks` | Built chunk graph has no new import cycles and meets chunk budgets. | A production-only chunk cycle. | 0.5s | proves a fact |
| `verify:bundle-budget` | Builds dev-preview and keeper bundles and checks both size ceilings. | A landing pushes `main` over a bundle ceiling. | 6.0s warm | proves a fact |
| `verify:hidden-omission` | `dist/hidden-omitted.json` matches hidden ids; assets and service worker omit hidden screens. | A hidden screen still ships. | 0.4s | proves a fact |
| `verify:build` | Composite: build, chunks, hidden omission and browser reflow. | Build-output or browser layout regression. | roughly 1 to 2 minutes | proves a fact |
| `verify:hidden-builds` | Builds four hidden-module variants, checks omission and chunk graph, then restores the all-active build. | A hidden mode breaks the build, graph or omission. | roughly 3 to 5 minutes | proves a fact |
| `verify:reflow-browser` | Headless Chromium at 200% and 400% zoom finds no route overflow. | Real layout overflow at zoom. | roughly 1 minute | proves a fact |
| `verify:blank-print-pages` | Headless print of blank pedigree at 3 to 6 generations in both orientations is one page. | Blank template paginates wrong or repeats blocks. | roughly 20 to 40s | proves a fact |
| `verify:task-list-print-pages` | Headless print of short and long task lists: one page or clean break, no clipped chore. | Task list print pagination breaks. | roughly 20 to 40s | proves a fact |
| `verify:click-through` | Headless first-run setup, add rabbit, reload, edit and reload preserve data. | A keeper persistence journey breaks. | roughly 1 minute | proves a fact |
| `check:offline-deep-links` | Built app installs the service worker, cuts network, opens every deep route and checks title, heading and no network. | An offline deep link fails. | roughly 1 minute | proves a fact |
| `check:doc-claims` | Docs and check pass lines promise only paths, commands, link addresses and screens the tree has. | A stale path, command or route claim; currently 18 stale claims on this base. | 3.4s | proves a path or name exists only |
| `check:doc-index` | State and findings rows exist in both READMEs, stale rows and rule-named pages are checked, and a rolling issue is updated. | A missing or stale index row. | 0.9s | proves a path or name exists only |
| `check:generated-files` | Runs eight generated-file checks and reports a rolling issue; exits 0 by design. | A generated file or catalog goes stale. | 4.7s | proves a fact |
| `check:worker-update` | Builds two versions, serves them and tests reload update, cache, offline deep links and first visit. | A service worker update failure. | roughly 1 to 2 minutes | proves a fact |
| `verify:dev-preview-admin` | Dev build keeps Admin on and keeper build hides it, reading the real switch and deploy step. | Admin disappears in dev or leaks into keeper. | 0.4s | proves a fact |
| `verify:coverage` | Whole unit suite plus changed-file coverage floor, with whole-repo fallback. | Regressions or a coverage drop. | roughly 2 minutes or more | proves a fact |
| `verify:site-identity` | Built canonical links, sitemap and 404 redirect agree on the site base. | Wrong canonical, sitemap or 404 URL. | 0.4s with `dist/` | proves a fact |
| `verify:indexability` | Sitemap URLs are real pages, each page names itself, copy is readable, structured data is valid and no dev residue remains. | An unindexable built site. | 0.4s with `dist/` | proves a fact |
| `verify:hidden-boot` | Hidden module code is outside the boot closure before first paint. | Hidden code ships at boot. | 0.4s with `dist/` | proves a fact |

### C. Workflow-only standing checks (27)

These checks run in `.github/workflows/` and are not entries in the two lists above.

| Check | What it actually asserts | Break it would catch | Cost | Class |
| --- | --- | --- | ---: | --- |
| `reusable-schema-guard.yml` (CI) | A change to schema or storage files requires a schema version bump. | A forgotten migration version bump. | seconds | proves a fact |
| `reusable-actionlint.yml` (guardrails and PR CI) | `actionlint` accepts the workflow files. | Invalid workflow syntax or expression. | seconds | proves a fact |
| `guardrails.yml` `validate-guardrails` | Workflow YAML parses with name, `on` and jobs; protected folders and master prompt exist; import and old isolation; React entrypoint and dependency; engine tsconfig; layer allowlist parses. | Structural or boundary break in guarded paths. | seconds | proves a fact |
| `reusable-repo-guard.yml` | PR guard rejects protected-path edits without the owner label, banned files, owner-only labels and wrapper escape. | Protected folder, banned file or label bypass. | seconds | proves a fact |
| `security-audit.yml` secret scan | No tracked `.env`, keystore or similar secret file except the allowed example. | A secret or keystore is committed. | seconds | proves a fact |
| `security-audit.yml` Android policy | Android Gradle files contain no banned Google, Firebase, Capacitor or analytics SDK. | Wrapper dependency policy breach. | seconds | proves a fact |
| `security-audit.yml` npm audit | `npm audit` fails on high or critical advisories. | A vulnerable dependency lands. | roughly 10 to 30s | proves a fact |
| `codeql.yml` JS/TS | CodeQL static security analysis over JavaScript and TypeScript. | A security vulnerability pattern in JS/TS. | minutes, weekly | proves a fact |
| `codeql.yml` Java/Kotlin | CodeQL static security analysis over the Android wrapper. | A Java or Kotlin vulnerability pattern. | minutes, weekly | proves a fact |
| `preflight.yml` preflight lint | Preflight JSON, links, anchors, naming and constraints are valid. | Broken preflight checklist, link or naming drift. | seconds | proves a path or name exists only |
| `preflight.yml` preflight manifest | Preflight manifest matches the generated output. | Preflight manifest drift. | seconds | proves a fact |
| `preflight.yml` run-context dry-run | Prints which preflight phases are ready, open or blocked for branch and version. | Nothing by itself; it is a readiness report. | seconds | proves neither |
| `reusable-repo-health.yml` (weekly repo-ops) | Probes live site URLs, external doc links, Pages source branch and outdated packages, then updates one digest issue. | Dead live link, wrong Pages branch or outdated dependency, as a report only. | roughly 1 to 2 minutes plus install | proves neither |
| `reusable-build-hygiene.yml` (weekly repo-ops) | Builds and measures with baseline 0 (size diff off), reports advisory data and prunes expired artifacts. | Artifact buildup only; no code or docs gate. | roughly 1 to 2 minutes plus install | proves neither |
| `reusable-web-extras.yml` (weekly repo-ops) | Checks media asset sizes, build determinism across two builds and optional Lighthouse or sitemap checks. | Oversized media or a nondeterministic build. | roughly 2 to 3 minutes | proves a fact |
| `reusable-security-data.yml` (weekly repo-ops) | Scans tracked secrets, runs advisory audit and licence checks, and validates JSON data files. | A tracked secret or invalid JSON; audit and licence are advisory here. | roughly 1 minute | proves a fact |
| `orphan-docs-retired-cards.yml` | Lists tracked docs pages with no inbound link or index mention and wake cards with retired chat labels; updates one rolling issue and exits 0. | Orphan docs or retired cards, as a report only. | seconds | proves neither |
| `owner-register-digest.yml` | Runs `verify:human-register` and `owner:queue`, lists open rows and flags moved evidence or closed plans; updates one issue and exits 0. | A stale owner row, as a report only. | seconds | proves neither |
| `report-failed-branches.yml` | Rechecks unmerged `failed-*` branches and refreshes their age and failed gate on the cleanup issue. | A forgotten quarantine branch, as a report only. | seconds | proves neither |
| `nightly-upkeep.yml` | Opens or updates a knowledge refresh PR, checks one rotating doc slice, removes unreferenced images after a grace period and files one issue. | Stale knowledge or unused images, through non-blocking PRs and reports. | roughly 1 to 3 minutes | proves neither |
| `reusable-build.yml` (PR CI) | Installs dependencies, typechecks and builds the production bundle. | Install, typecheck or production build failure. | roughly 1 to 2 minutes | proves a fact |
| `reusable-smoke-test.yml` (PR CI) | Headless Chromium smoke check of the target site, online and offline. | Deployed site fails to load or fails offline. | roughly 1 to 2 minutes | proves a fact |
| `reusable-pwa-audit.yml` (PR CI) | Checks manifest, icons, service worker, external URLs, CSP and gzip budget on `dist/`. | PWA, offline, CSP or gzip budget break. | roughly 1 minute | proves a fact |
| `reusable-roundtrip-test.yml` (PR CI) | Runs the round-trip serialization and migration tests. | Export, import or migration regression. | roughly 1 to 2 minutes | proves a fact |
| `reusable-license-check.yml` (PR CI) | LICENSE terms and optional source headers match the expected licence. | Licence file or header is missing or softened. | seconds | proves a fact |
| `reusable-dco.yml` (PR CI) | Every non-merge commit carries `Signed-off-by`. | Missing DCO signoff. | seconds | proves a fact |
| `reusable-android-apk.yml` (PR CI) | Installs dependencies, stages assets and assembles the Android APK. | Android APK build break. | roughly 3 to 5 minutes | proves a fact |

### D. Workflow map and what is excluded

- Required CI: `.github/workflows/ci.yml` runs the gates, coverage and baseline in the `verify` job, and chunks, hidden-boot, hidden-omission, audit-budget and bundle-budget in the `build-size` job. Its `changes` job routes docs-only diffs. Its checks are rows in sections A and B, plus `reusable-schema-guard.yml` in section C.
- PR CI trial: `.github/workflows/ci-reusable.yml` runs `reusable-actionlint.yml`, `reusable-repo-guard.yml`, `reusable-build.yml`, `reusable-smoke-test.yml`, `reusable-pwa-audit.yml`, `reusable-android-apk.yml`, `reusable-roundtrip-test.yml`, `reusable-license-check.yml` and `reusable-dco.yml`; `reusable-paths-filter.yml` routes paths and is not a check.
- Push and PR validation: `.github/workflows/guardrails.yml` runs `reusable-actionlint.yml` and `validate-guardrails`; `.github/workflows/preflight.yml` runs the three preflight steps; `.github/workflows/security-audit.yml` runs on weekly schedule and dependency-file pushes; `.github/workflows/codeql.yml` runs on pushes, PRs and weekly schedule.
- Scheduled checks: `.github/workflows/doc-index-check.yml` runs `check:doc-index` daily; `.github/workflows/generated-files-check.yml` runs `check:generated-files` daily; `.github/workflows/owner-register-digest.yml` and `.github/workflows/weekly-doc-sweep.yml` aggregate existing rows; `.github/workflows/orphan-docs-retired-cards.yml`, `.github/workflows/nightly-upkeep.yml` and `.github/workflows/report-failed-branches.yml` are report or maintenance workflows; `.github/workflows/repo-ops.yml` runs three reusable jobs (repo-health, web-extras and security-data) every Sunday.
- Not counted as standing checks: `deploy-pages.yml`, `release.yml` and `build-*` manual builds; `cleanup-failed-branches.yml` deletes already-merged quarantine branches; `export_repo_to_md.yml`, `unzip.yml`, `push-to-dev-repo.yml`, `promote-to-pedigree.yml`, `ai-studio-*` workflows are manual copy or export tools; `land-queue.yml` is the Merge Train runner that executes the gates before fast-forwarding `main`; `reusable-docs-sync.yml`, `reusable-doc-generators.yml`, `reusable-triage-engine.yml`, `reusable-community-ops.yml`, `reusable-repo-transfer.yml`, `reusable-archive-snapshot.yml`, `reusable-branch-promote.yml` and `reusable-pii-scrub.yml` are unused or commented templates in this repo.

### E. Why "fact" and "path or name exists only" are kept apart

The distinction is the point of this look. A check that resolves a link, finds an index row, sees a named export or confirms a file exists can pass while the page or name says something stale. Examples in this tree:

- `verify:agent-doc-links` proves a link target and heading exist; it cannot prove the sentence around the link is true.
- `verify:agent-index` proves rows exist in both READMEs; it cannot prove the row description matches the page.
- `check:doc-claims` proves a cited path, script, route or screen exists; it cannot prove the claim made with it is accurate, and it currently reports 18 path and script claims that no longer exist.
- `verify:fixtures` proves a sample has a row and disclaimer; it cannot prove the sample is fake or correctly labelled in content.

The checks marked **proves a fact** do more: they compile, test, compute, compare two sources, enforce a structural rule or exercise a build or browser. The checks marked **proves neither** are runners, report-only digests and advisory maintenance jobs that cannot fail a landing.

## Checks for this page

- `npm run verify:agent-index`
- `npm run verify:agent-doc-links`
- `npm run audit:docs -- --check`
- `npm run verify:wire`
- `npm run verify:wire-index`
- `npm run verify:decisions`
- `npm run verify:gates`
- `git diff --check`
