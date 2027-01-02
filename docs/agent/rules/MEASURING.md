SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Measuring — one command per number

**Last-Edited Timestamp:** 2026-12-21

## PART 1 — FOR HUMANS

Two chats quoted "boot" as 1,213 KiB and 1,214 KiB on the same night and both were right. One built the
keeper tree at base `/`; the other built the dev preview at base `/A3-5/`, which also carries the Admin
screens. The number was never wrong. What was missing was the command, the base and the direction
beside it.

This page is the fix. Every number we quote has exactly one command, one base, one direction and one
file it lands in. If a sentence quotes a number without those, the number is not evidence yet.

Run `npm run measure -- --list` to pick a number, or `npm run measure -- boot` to print that number's
command. The same table is on this page, and `npm run measure -- --all` prints it as Markdown, so you
can see when the script and the page have drifted apart.

**The five rules a reader needs:**

1. A number is only evidence with its base and its direction beside it.
2. The keeper build (`npm run build`, base `/`) is what a keeper downloads. The dev preview build
   (base `/<repo>/`) is the other build the Merge Train checks before it pushes. The Merge Train
   checks both ceilings, keeper and dev preview, and either one can stop a landing.
3. The three directions have separate ceilings in `scripts/chunk-budget.json`: top-level keeper
   keys, `devPreview.*` and `auditBuild.*`. Comparing a keeper measurement with a dev-preview
   ceiling is how a "regression" that is not one gets chased.
4. When `npm run verify:bundle-budget` prints its ceiling and measurements, the `dev preview budget —`
   line is the ceiling; the first `budget —` line is the dev-preview build, and the next is the keeper build.
5. Never type a number into a plan or a wire entry. Quote the command and let the reader run it.

**A walk's requests:** count requests the server received, not browser events. Walk through the keeper's own screens at 390 x 844 and 1280 x 900, never by calling a raw link or fetch from outside the app; name any external page the walk opened.

## PART 2 — FOR AI / DEVELOPERS

### The table

The script `scripts/measure.ts` is the source of these rows: `npm run measure -- --all` prints this
table, and a difference between the two means one of them is stale.

| Number | Command | Base | Direction | Lands in | Why the direction changes it |
| --- | --- | --- | --- | --- | --- |
| Keeper entry chunk (largest code chunk) | `npm run build && npm run verify:chunks` | `/` | keeper | `scripts/chunk-budget.json` → `largestChunkKiB` | The dev preview build also carries the Admin cluster, so one of its chunks can be larger than the keeper’s; the two ceilings are recorded separately for that reason. |
| Boot chunks and boot KiB | `npm run build && npm run verify:chunks` | `/` | keeper | `scripts/chunk-budget.json` → `boot.maxChunks`, `boot.maxKiB` | Boot is the set of chunks fetched before first paint, so hiding or adding a module changes it: the dev preview adds the Admin screens’ icons and their lazy route entries. |
| Precache entries and precache KiB | `npm run build && npm run verify:chunks` | `/` | keeper | `scripts/chunk-budget.json` → `precacheEntries`, `precacheKiB` | The dev preview ships the Admin cluster that the keeper build never writes (Admin is hidden there), so the same tree has two different precache sets; since Kim’s 2026-12-17 ruling the six Admin and Developer rescue chunks are precached in the directions that emit them. |
| Static edges (and the chunk count) | `npm run build && npm run verify:chunks` | `/` | keeper | `scripts/chunk-budget.json` → `staticEdges`, `chunkCount` | An edge is an import the browser must start next, so a build with more screens eager has more of them; the dev preview’s Admin routes add theirs. |
| Every keeper number, measured on the dev preview build | `npm run verify:bundle-budget` | `/<repo>/` | dev preview | `scripts/chunk-budget.json` → `devPreview.*` | This is the direction the Merge Train builds before it pushes, so it is the one that can stop a landing; the keeper numbers are what a keeper actually downloads. |
| All-modules total JavaScript | `npm run verify:audit-budget -- --build` | `/` | all modules (audit build) | `scripts/chunk-budget.json` → `auditBuild.totalJsKiB`, `releaseTotalJsKiB`, `chunkCount`, `largestChunkKiB` | The audit build ships every module the keeper build hides, so its total is always the larger number; it is the build the hidden-build scenarios and the audit reflow read. Its total ceiling is derived from the release total plus the stated allowance, so this command builds both. |
| Test count | `npm run verify:coverage` | — | no build | `coverage/vitest-report.json` | A test count does not depend on a build, so the base and direction are not part of it; what changes it is the tree, which is why a plan quoting a count goes stale and a plan quoting this command does not. |

**Which gate owns a hidden module in boot.** `npm run verify:hidden-boot` reads the keeper build at
base `/` and fails when a module whose status is `hidden` puts a chunk into the boot closure. It names
the module, its owner, the chunk and the chunk's size. It runs in CI after `npm run build` on the
keeper build, which hides 40 modules at rest (36 hidden ids in `MODULE_STATUS`, including `admin`, hidden by default in the keeper build, plus the four `admin` children that follow it), and on every flipped hidden build inside
`npm run verify:hidden-builds` (three scenarios). The all-modules build is `npm run build:audit`,
which the audit-budget gate builds; it is not `npm run build`. The rule is re-tested without a production build by
`src/domain/__tests__/verifyHiddenBoot.test.ts` on `scripts/fixtures/hidden-boot-eager/`: an eager
import of a hidden screen must produce the boot-closure line, and the same screen behind a dynamic
`import()` must not.

### Two ways to get one number, and which one is true

The same tree gives two different answers for the same number, and both are true of their own build:

- `npm run build && npm run verify:chunks` — the keeper build, base `/`. This is the number a keeper
  pays. It is the one to quote in a size report, a plan row or a wire entry about what ships.
- `npm run verify:bundle-budget` — builds both directions and checks each against its own block.
  Either the keeper line or the dev-preview line can stop a landing. Quote the line for the build
  the question is about.

When the two disagree, that is expected and not a regression: the dev preview carries the Admin
cluster. What is not allowed is quoting one and comparing it with the other's ceiling. The ceilings
are in `scripts/chunk-budget.json`: top-level keys are the keeper's, `devPreview.*` is the dev
preview's, `auditBuild.*` is the all-modules build's.

**A trap in the output itself.** `npm run verify:bundle-budget` prints a `dev preview budget —`
ceiling line, a `dev preview margin —` line, a `budget —` line for the dev preview, and later a
second `budget —` line for the keeper build. The ceiling and both measurements say "budget"; the
line between them says "margin".

As printed on 2026-12-17 (the numbers and reason text move; the shape does not):

```
[verify:chunks] dev preview budget — 116 chunks, 674 edges, 131 precache entries / 4439 KiB; boot stays 29 chunks and 1213 KiB + 4 KiB allowance: The owner's dev preview build ships the Admin cluster...
[verify:chunks] dev preview margin — This block is at its edge on purpose...
[verify:chunks] budget — 115 chunks, 673 static edges, largest code chunk 371 KiB (index-BRTzHraR.js), precache 130 entries / 4403 KiB, data prompts-prose 308 KiB of 352 KiB derived ceiling / 308 KiB precached, boot 25 chunks / 1217 KiB
[verify:bundle-budget] built the keeper (base /) tree.
[verify:chunks] budget — 108 chunks, 630 static edges, largest code chunk 370 KiB (index-DvU5OjTX.js), precache 128 entries / 4397 KiB, data prompts-prose 0 KiB of 352 KiB derived ceiling / 0 KiB precached, boot 25 chunks / 1212 KiB
```

The `dev preview budget —` line is the **ceiling** block read out of `scripts/chunk-budget.json`,
including its reason after the allowance; the `dev preview margin —` line is the margin note beside
it. The first `budget —` line is the **measurement** of the dev-preview build that just ran; the
second `budget —` line, after the keeper build, is the keeper measurement. A reader who takes a
ceiling for a measurement reports a number that nobody measured.

### When a ceiling is red

A red ceiling means the build in front of you is bigger than the recorded one. Three moves are allowed
and one is not.

**Allowed:**

1. **Cut something that ships to nobody.** A chunk nobody opens, a data block nobody loads, a duplicate
   module in two chunks. This is the only move that makes the app smaller for a keeper, so it is the
   first one to look for.
2. **Re-record the figure, in the commit that justifies the growth.** Growing the app is allowed when
   somebody decided to; the record then has to say what grew and why, and
   `A35_BASELINE_WRITE=1 npm run verify:chunks -- --write-budget` (or
   `A35_BASELINE_WRITE=1 npm run verify:chunks -- --write-dev-preview-budget` on the dev-preview
   build at base `/<repo>/`, or
   `A35_BASELINE_WRITE=1 npm run verify:audit-budget -- --build --write-audit-budget`) writes it.
   Each writing flag requires `A35_BASELINE_WRITE=1` set by hand, so no gate can rewrite its own
   baseline. A re-record with no
   reason in the message is the same defect as a figure with no
   command.
3. **Ask the owner to raise the ceiling.** That is her call, not an agent's, because a raised ceiling is
   a heavier app on a cheap phone. The keeper ceilings and the dev preview's 4 KiB allowance are hers
   by rule; quote her the measured number, the base and the direction when you ask.

**Not allowed:** raising a ceiling to clear a red on a guess, or widening a check so the number stops
being compared. If the honest answer is "the app grew and we accepted it", that is move 2 or 3, written
down, not a quiet edit to `scripts/chunk-budget.json`.

**Where the headroom is read.** There is no headroom command that prints a stored number, because a
stored number goes stale — which is the whole point of this page. `npm run measure -- --headroom` prints
the command and the line to read for each of the three directions:

- keeper — `npm run build && npm run verify:chunks`; the `budget —` line is your build. When a ceiling
  has slack the gate says so ("well under the N budget"); when it is breached the gate says by how much
  before the FAIL line.
- dev preview — `npm run verify:bundle-budget`; the `dev preview budget —` line is the ceiling block,
  the first `budget —` line after it is the dev-preview build, and the next `budget —` line is the
  keeper build.
- all modules — `npm run verify:audit-budget -- --build`; the `PASS` line prints the release total, the allowance and the derived ceiling, so the spare KiB is on the same line as the measurement.

**Who may re-record.** A red ceiling may be re-recorded without Bea's word, in the commit that justifies
the growth, and that commit carries the measured number, the base it was measured on, the direction it
moved and the reason. It is never re-recorded quietly. Raising a ceiling is Kim's decision alone.
Ruling: `AskKim/buffy` `agent/team/RULINGS_2026-12-13.md` § Ceilings.

**Hidden modules and the derived all-modules ceiling.** A hidden-module cut is not a way to buy
audit room: the derived all-modules ceiling (`AUDIT_ALLOWANCE_KIB` over the release total) ends
that line of work, and the 2,007 KiB of dev-only weight measured on 2026-12-13 (711 KiB of prompt
prose, the Admin cluster, the hidden content screens) is not a target until a real size problem names it. A hidden
module is cut when a keeper-facing reason says so, not to make a build number smaller (answer to
Bea's ask: `docs/agent/team/ask/bo.md` 2026-12-14 06:22 CST; question
`docs/agent/team/ask/bea.md` 2026-12-14 04:00 CST).

### Rows that needed a fix before they could run

- Everything else on this page ran on the tree that landed it, on 2026-12-13, and printed a number. What
  each printed is in that day's wire entry, with the base and the direction beside it; the page keeps no
  measured figures on purpose, because a figure on a page goes stale and a command does not.

### Adding a number

Add the row to `MEASURE_ROWS` in `scripts/measure.ts`, then paste the script's `--all` output over the
table above. A row needs all eight things: the name, the title, the command, the base, the direction,
the file the number lands in, one sentence on why the direction changes it, and a note when the
command has a trap.
A number whose command does not exist yet is not a row — it is a plan step.

### Which gates decide from the build, and which read text

Work order C2 (`workorder-agent-struggle-ledger.yaml`): a gate that decides a shipped fact from
config or source text breaks when that file is rewritten into an equivalent form. The gate that
started this was `verify:hidden-omission`, which read `vite.config.ts` as text. This is the
inventory of every entry in `scripts/gates.json` and where each one gets the fact it decides, plus
the two manual doc checks that are not in `verify:gates`.

| Label | Meaning |
| --- | --- |
| `build-derived` | Decides from `dist/`, a real build, or executed code/tests. |
| `config-loaded` | Loads or imports the real module, config or exported value; no text parsing. |
| `text-with-a-reason` | Reads text because the text is the rule or artefact: a naming rule, a lock checksum, a workflow YAML, a shipped source/CSS/JSX boundary rule, a generated ledger, or docs. |
| `not a shipped fact` | Reads docs, process or history only; no shipped-app fact is decided. |

| Gate | Decides from | Label | Reason / risk note |
| --- | --- | --- | --- |
| `lint` | `tsc --noEmit` loads `tsconfig.json` through tsc | config-loaded | Compiler reads its own config, whatever form it takes. |
| `lint:code` | `oxlint --config .oxlintrc.json` loads its JSON config through oxlint | config-loaded | Linter reads its own config. |
| `verify:naming` | `git ls-files` scanned for retired brand tokens (`src/domain/namingPolicy.ts`), plus `verify:cold-store` (glossary rule) and `verify:engine-name` (file names) | text-with-a-reason | A naming rule checks the source words and file names themselves. |
| `verify:modules` | `scripts/list-modules.ts --check` walks `src/` classified by `moduleCatalog`, compared with rendered `MODULES.md` | text-with-a-reason | The generated `MODULES.md` is the artefact; classification uses paths, not file text. |
| `verify:module-hidability` | Imports `MODULE_STATUS`, payload and stub registries; hashes payload files; scans route source markers (`id:`, `lazyNamedRoute(...)`) | config-loaded + text-with-a-reason | The route-marker scan is a source-shape rule; an equivalent route rewrite can break it. |
| `verify:keep-off` | Imports `moduleStatusForBuild(false)`; reads the `MODULE_KEEP_OFF.md` table | config-loaded + text-with-a-reason | The keep-off page is the policy artefact. |
| `verify:fixtures` | Reads the import-samples README table and folder | not a shipped fact | Fixture provenance only. |
| `verify:active-adapter` | Comment-stripped `src/` and `scripts/` source scanned for import specifiers of `src/storage/activeWorkspaceAdapter.ts` | text-with-a-reason | The one-adapter import boundary is a source rule; regex import scans can miss a re-export hop. |
| `verify:docs` | Runs `verify-structure` (reads `.github/structure.txt` and lists `.github/**`), `verify-licence` (reads `LICENSE`, `LICENSE-APACHE`, `NOTICE` and CI YAML), `verify-rule-duplication` (reads `AGENTS.md` and `docs/agent/**` rule text) and `agent-rules --check` (rule receipts) | text-with-a-reason + not a shipped fact | Repository map, licence files and rule text are the artefacts; process files only. |
| `verify:notices` | Reads the production dependency tree in `package-lock.json` and the two `THIRD_PARTY_NOTICES` files | text-with-a-reason | The notices files are the artefact; the lockfile is the expected list. |
| `verify:knowledge-base` | Imports real module and route registries; reads decisions, chapters and route source for the docs page | not a shipped fact | Output is `KNOWLEDGE_BASE.md`. |
| `verify:agent-config` | Reads generated primers, rule files, prompts, `package.json` and `.aider.conf.yml` | not a shipped fact | Instruction and process files. |
| `verify:layers` | Comment-stripped non-test `src/**` scanned for static/dynamic imports, aliases and DOM globals | text-with-a-reason | Layer and DOM boundaries are rules on shipped source; the regex import scan is static, not a build graph. |
| `verify:engine` | `tsc -p tsconfig.engine.json --noEmit` | config-loaded | Compiler reads its own config. |
| `verify:boot-shims` | `JSON.parse` of `tsconfig.json`; boot file import surface and boot-lock SHA-256 | config-loaded + text-with-a-reason | The lock checksum and boot import surface are the rules. |
| `verify:framework-manifest` | `JSON.parse` of `packages/engine/package.json`; scans `src/**` import specifiers for `@engine`/`@features`/`react` | config-loaded + text-with-a-reason | The manifest is the artefact; the source import scan is a regex pass. |
| `verify:extraction` | `JSON.parse` of `tsconfig.engine.json`; scans engine/features/utils imports; then copies the trees to a temp dir and runs `tsc -p tsconfig.engine.json --noEmit` and the framework's Vitest suite | config-loaded + text-with-a-reason + build-derived | The foreign-import list is the rule; regex import scan, and the rehearsal executes the framework's own tests. |
| `verify:android` | Reads Gradle `.kts`, `AndroidManifest.xml`, workflow YAML and scripts for literal needles and hashes | text-with-a-reason | Those files are the wrapper artefacts; literal needles are brittle to an equivalent Gradle rewrite. |
| `verify:windows-installer` | Reads workflow YAML, Tauri JSON and Rust sources for literal needles and regexes | text-with-a-reason | Those files are the installer artefacts; literal needles are brittle to a rewrite. |
| `verify:versions` | `JSON.parse` of version JSON files; reads the `Cargo.toml` version line | config-loaded + text-with-a-reason | JSON loads; TOML is read as text because no TOML parser is in the repo. |
| `verify:static` | Runs `verify:contrast` (reads `:root` and `.dark` token blocks in `src/index.css`) and `verify:facades` (scans `src/components/**` for store/facade imports) | text-with-a-reason | The theme CSS and the component source are the artefacts. |
| `verify:a11y-keyboard` | Small JSX reader over `src/**/*.tsx` for focusable markers | text-with-a-reason | The TSX markup is the artefact being checked. |
| `verify:a11y-targets` | Small JSX reader plus CSS rules in `src/index.css` | text-with-a-reason | The TSX and CSS are the artefacts. |
| `verify:browser-floor` | Imports `BUILD_SYNTAX_TARGETS`/`BUILD_CSS_TARGETS` from `scripts/buildTargets.ts` and `BROWSER_WARNING_FLOORS` from `deviceCapabilityProfile.ts` | config-loaded | **Converted under C2.** It used to regex `vite.config.ts` and the profile's `if` lines; equivalent rewrites now keep the same answer. |
| `verify:syntax-floor` | Runs `es-check` on the eager chunks of `dist/` against `BUILD_SYNTAX_TARGETS` in `scripts/buildTargets.ts` | build-derived | Reads the built eager chunks; prints SKIP when no `dist/` exists. |
| `verify:reflow` | JSX reader over shipped controls; imports `ROUTE_TITLES` and `DEEP_LINKABLE_ROUTE_NAMES` | text-with-a-reason + config-loaded | **Converted under C2** for the route lists; the `flex-1` scan is a JSX rule on source. |
| `verify:human-register` | Imports the real register; reads workflow YAML secret names, evidence anchors and plan files | config-loaded + text-with-a-reason | Register is imported; workflow YAML is the artefact. |
| `verify:silent-catches` | Scans tracked `src/` and `scripts/` `.ts(x)` for silent catches without a written reason, plus a JSON baseline | text-with-a-reason | The catch body and its comment are the rule. |
| `verify:locale-formatter` | Walks non-test `src/**/*.ts(x)`, masks comments and string contents, and scans for direct date/time formatting calls plus an exact-path allowlist JSON | text-with-a-reason | The one-formatter rule is about the source calls themselves; number grouping and a small exact allowlist stay allowed. |
| `verify:landing-merge` | `JSON.parse` of `merge-integrity.json` plus git merge history | not a shipped fact | Process and history. |
| `verify:memory` | Imports policy modules, runs a real vitest adapter suite, `JSON.parse` of the budget; scans `sqliteSnapshotReaders.ts` for SQL markers | config-loaded + build-derived + text-with-a-reason | Step 5 checks the SQL projection text; step 6 proves the same cap by running the adapter. |
| `verify:team-copy-drift` | Compares the copies under `src/app/adminDocs/team/` with raw source from `AskKim/buffy` at the pinned ref | text-with-a-reason | The copied team pages are the artefact; the source is fetched, so the gate needs network. |
| `verify:landing-tree` | `git status` / `git diff` path rules | not a shipped fact | Landing hygiene. |
| `verify:secret-scan` | `git ls-files` tracked text scanned for secret and personal-data patterns, plus `scripts/secret-scan-allowlist.json` | text-with-a-reason | The tracked text is what is scanned; allowlist entries expire when they match nothing. |
| `verify:pages-publication` | Reads deploy workflow YAML, guard script and `scripts/merge-train.ts` source text | text-with-a-reason | The deploy workflow and train script are the publish artefacts; an equivalent train refactor can break its source-text leg. |
| `verify:decisions` | `JSON.parse` of `decisions.json` and `package.json`; active gated rows check `requiredSubstrings`/`forbiddenSubstrings` on the named file | text-with-a-reason | The ledger is the contract; an invariant that points at source or config is a literal text check by design. |
| `verify:gate-map` | Reads `scripts/SCRIPT_GATE_MAP.md`, `scripts/gates.json`, `package.json` and files on disk | not a shipped fact | Repository map. |
| `verify:audit-budget -- --build` | Builds audit and release trees, measures `dist/` sizes, `JSON.parse` of `chunk-budget.json` | build-derived | Decides from built output and a loaded budget. |
| `audit:docs -- --check` | Reads READMEs, docs rows, `package.json` scripts | not a shipped fact | Documentation audit; restored 2026-12-26 as a manual check, not in `verify:gates`. |
| `verify:live-docs` | Reads `LIVE_DOCS.txt` and docs text; restored 2026-12-26 as a manual check, not in `verify:gates` | not a shipped fact | Docs policy. |

No gate in the list now decides a shipped fact from parsed config text without one of these labels.
The two that were converted under C2 keep the proof in the wire entry: an equivalent rewrite of
`vite.config.ts`, `deviceCapabilityProfile.ts`, `workspaceRoutes.ts` and `deepLinkRoutes.ts` turned
`verify:browser-floor` and `verify:reflow` red before the change and green after it.
