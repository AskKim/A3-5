SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 56 — licence travelling on every file (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 56 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The licence travelling: header on every file and the dual-licence text in the copy. Done when a copy is checked file by file." Read-and-write-one-page only: no engine source or header change, no new test or check.

**Base used:** `AskKim/A3-5` `origin/main` **`4969fb35fb930614bb7d5652ce992fe088b3d5e3`** (`4969fb35f`) on branch `shape56-work`.

**Engine walked:** `AskKim/offline-pwa-engine` `main` **`c107a1df68d384735fce0235e4ec257c5d9e2662`** (`c107a1df`, confirmed with `git ls-remote`), fetched as a GitHub codeload tarball and unpacked into `/tmp/shape56` (`219` files, no clone). All `219` files were checked one by one by script for `SPDX-License-Identifier` and for `Apache`/`OR` in the identifier.

## PART 1 — FOR HUMANS

### The licence rules as written

- **`package.json`:** `"license": "AGPL-3.0-or-later"`. The `files` list for the npm package is `src` (minus `__tests__` and `*.test.ts`), `LICENSE`, `LICENSE-APACHE`, `NOTICE`, `CONTRIBUTING.md`, `DCO`, `CHANGELOG.md`. npm also adds `package.json` and `README.md`.
- **`LICENSE`:** the GNU Affero General Public License v3 text (no SPDX line).
- **`LICENSE-APACHE`:** the Apache License 2.0 text (no SPDX line).
- **`NOTICE`:** says the project is AGPL-3.0-or-later, the same code is also made available under Apache-2.0, and contributions come in under the inbound dual-licence terms in `CONTRIBUTING.md`. Its last line is `SPDX-License-Identifier: AGPL-3.0-or-later` (line 12, not a top-of-file header).
- **`CONTRIBUTING.md`:** the inbound contribution grant is dual (AGPL-3.0-or-later and Apache-2.0); the two licence texts and notice are `LICENSE`, `LICENSE-APACHE` and `NOTICE`. It does not state a header rule for files.
- **Existing header check:** `.github/workflows/reusable-license-check.yml` is a reusable workflow with `check-headers: false` by default, `source-dirs: "src"` by default, and header text `SPDX-License-Identifier: AGPL-3.0` by default. It scans only `*.ts`, `*.tsx`, `*.kt` in `source-dirs` (not `*.d.ts`), and its `dual-licence` input only checks `LICENSE-APACHE` and `NOTICE` text. **No workflow calls it, including `ci.yml`.** CI runs typecheck, tests and the four `verify-*` scripts only.

### What "every tracked file" shows

**40 of the 219 files have no `SPDX-License-Identifier` line at all.** If the bottom-only line in `NOTICE` is not counted as a header, **41 of 219** lack a top-of-file header. Every non-test `src/**/*.ts` source file (including `importMetaEnv.d.ts`) has a header; the missing source-adjacent files are tests, test helpers and READMEs.

| Kind | Total | Has SPDX line | No SPDX line | Names only AGPL | Names both licences |
| --- | ---: | ---: | ---: | ---: | ---: |
| `src` source (non-test, includes 4 READMEs) | 104 | 100 | 4 | 100 | 0 |
| `src` tests and test helpers | 76 | 61 | 15 | 61 | 0 |
| `scripts` | 6 | 5 | 1 | 5 | 0 |
| `.github/workflows` | 8 | 6 | 2 | 6 | 0 |
| `examples` | 4 | 4 | 0 | 4 | 0 |
| `skills` | 3 | 0 | 3 | 0 | 0 |
| `public` | 2 | 0 | 2 | 0 | 0 |
| root docs, legal, config and data | 16 | 3 (`NOTICE` at foot; `vitest.config.ts`, `vitest.setup.jsdom.ts` at top) | 13 | 3 | 0 |
| **Total** | **219** | **179** | **40** | **179** | **0** |

- **All 179 files with an SPDX line name only one licence: `AGPL-3.0-or-later`.** Zero files use `OR`, `AND` or `Apache-2.0` in the SPDX identifier.
- Only 6 files carry `SPDX-FileCopyrightText` as well, all workflows: `reusable-dco.yml`, `reusable-license-check.yml`, `reusable-npm-publish.yml`, `reusable-actionlint.yml`, `reusable-community-ops.yml`, `npm-publish.yml`. The other 173 SPDX files have the licence line only.
- Header style varies: 163 files use a `/** ... @license ... */` block, 6 workflows use `#` lines, 8 test files start with `// @vitest-environment ...` before their SPDX block, `vitest.setup.jsdom.ts` puts `// SPDX-License-Identifier...` on line 1 before a `/**` PART 1 comment, and `NOTICE` has the line at the bottom. No header appears after line 12.
- No header contradicts `package.json`: all 179 use `AGPL-3.0-or-later`, which is the `package.json` value. No file names Apache-2.0 as its outbound identifier. The difference is that `package.json` gives one licence value while `NOTICE` states the Apache-2.0 option, and file headers never mention that option or point to `LICENSE-APACHE` or `NOTICE`.

### Files that break the header rule, grouped by kind

| Kind | Count | Files | Why it breaks or why it is unclear |
| --- | ---: | --- | --- |
| `src` tests and helpers | 15 | `src/engine/__tests__/appConfigRoutes.test.ts`, `src/engine/render/__tests__/htmlDocument.test.ts`, `src/engine/storage/__tests__/lanWebRtcTransport.test.ts`, `src/engine/storage/__tests__/portableBundleIntegrity.test.ts`, `src/engine/storage/__tests__/portableBundlePortability.test.ts`, `src/engine/storage/__tests__/snapshotInterchange.test.ts`, `src/features/document-export/__tests__/printPreviewHelpers.test.ts`, `src/utils/__tests__/canvasUtils.test.ts`, `src/utils/__tests__/canvasUtilsBranches.test.ts`, `src/utils/__tests__/comboboxNav.test.ts`, `src/utils/__tests__/controlledImage.ts`, `src/utils/__tests__/jsonResponse.ts`, `src/utils/__tests__/perfTiming.test.ts`, `src/utils/__tests__/useVirtualWindowBranches.test.ts`, `src/utils/__tests__/virtualWindow.test.ts` | Clear break. The existing reusable workflow, if called with `check-headers: true`, would fail these 15 because it scans every `*.ts` under `src` (including `__tests__` and helper files). |
| `src` docs | 4 | `src/engine/README.md`, `src/engine/storage/README.md`, `src/features/README.md`, `src/utils/README.md` | No header; unclear whether Markdown docs need one. These four are inside `src` and **do travel in the npm package**. |
| Workflows | 2 | `.github/workflows/ci.yml`, `.github/workflows/pages.yml` | No header, while the other 6 workflows have one. The header check does not scan `.yml` files at all. |
| Scripts docs | 1 | `scripts/README.md` | No header, while all 5 `scripts/*.ts` have one. The header check scans only `src` by default. |
| Skills | 3 | `skills/add-offline-sqlite-screen/SKILL.md`, `skills/scan-qr-code/SKILL.md`, `skills/wire-android-bridge-action/SKILL.md` | No header. `skills/` is not in the npm `files` list, but these recipes are copied directly by hand. |
| Public files | 2 | `public/index.html`, `public/llms.txt` | No header. Not in the npm `files` list; `index.html` could take an HTML comment and `llms.txt` is a plain agent index. |
| Root docs | 5 | `README.md`, `AGENTS.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `THIRD_PARTY_NOTICES.md` | No SPDX header. `README.md` and `CONTRIBUTING.md` carry the dual-licence prose; `THIRD_PARTY_NOTICES.md` says it is generated from `package-lock.json` and names only AGPL-3.0-or-later. This includes `AGENTS.md` here read-only; no edit is proposed in this job. |
| Root legal texts | 3 | `LICENSE`, `LICENSE-APACHE`, `DCO` | Standard verbatim texts; a header would alter the licence/DCO text. Rule unclear: should these be explicit exceptions? |
| Root config and data | 5 | `.gitignore`, `package.json`, `package-lock.json`, `showcase.json`, `tsconfig.json` | Config/data files that normally carry no header. `package-lock.json` is generated by npm; `package.json` always travels in the package. |
| **Total missing** | **40** | | |

**Examples are not missing a header:** all 4 (`examples/android-bridge.ts`, `examples/ocr-pass.ts`, `examples/offline-sqlite.ts`, `examples/qr-scan.ts`) carry `@license` and `SPDX-License-Identifier: AGPL-3.0-or-later`. They name only one licence, like the source headers. `examples/` is not in the npm `files` list, so these headers travel only with the repository copy.

### Dual-licence text in the copy

- The npm package `files` list includes `LICENSE`, `LICENSE-APACHE`, `NOTICE`, `CONTRIBUTING.md` and `DCO`. npm also always includes `README.md` and `package.json`. So an installed package copy has both licence texts and the `NOTICE` statement of the dual-licence terms at its root.
- A single source file copied out on its own carries only `SPDX-License-Identifier: AGPL-3.0-or-later`, with no Apache-2.0 pointer. The 4 `src` READMEs carry no licence line at all. If "the copy" means a file or a README copied alone, the dual text does not travel.
- `THIRD_PARTY_NOTICES.md` is not in the npm `files` list, says it is generated from `package-lock.json`, and names only AGPL-3.0-or-later (it does not state the Apache-2.0 option). Its text also refers to the Pedigree app repository paths, not the standalone engine package.
- The only files that state both licences in text are `NOTICE`, `CONTRIBUTING.md`, `README.md` and `.github/workflows/reusable-dco.yml` (a comment); `.github/workflows/reusable-license-check.yml` can check both texts, but nothing calls it.

### What to fix first

1. **Add the AGPL SPDX header to the 15 missing `src` test files and helpers.** This is the only clear failure set under the existing header check and the largest single group. Use the same `/** @license` plus `SPDX-License-Identifier: AGPL-3.0-or-later` block as the other tests; no code change.
2. **Add headers to the 2 workflows missing them (`ci.yml`, `pages.yml`) and `scripts/README.md`, then make the header check run in CI for `src`, `scripts`, `examples` and workflows.** Today `reusable-license-check.yml` is never called, defaults to `check-headers: false`, and scans only `src`; wiring it in turns the 15 test files plus these 3 into a gate.
3. **Write down the header rule and its exceptions, then apply it to the remaining unclear files.** Decide whether docs (`README.md`, `AGENTS.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `THIRD_PARTY_NOTICES.md`, 4 `src` READMEs), skills (3), and public files (2) carry a header or are exempt. Record explicit exceptions for verbatim legal texts (`LICENSE`, `LICENSE-APACHE`, `DCO`) and generated/config files (`package-lock.json`, `.gitignore`, `package.json`, `showcase.json`, `tsconfig.json`). Also decide whether file headers should stay AGPL-only or add a pointer to the Apache-2.0 option and `NOTICE`; today all 179 SPDX headers name only AGPL.

## PART 2 — FOR AI / DEVELOPERS

- **Engine SHA:** `c107a1df68d384735fce0235e4ec257c5d9e2662`; codeload tarball; `219` files unpacked into `/tmp/shape56`; no `.git` directory in the tarball, so the tarball file list is the tracked file set.
- **Scan method:** Python walk of all files under `/tmp/shape56` (excluding nothing from the tarball), regex `SPDX-License-Identifier:\s*([^\n\r*]+)` over the whole file; header style from the first 8–12 lines; Apache/dual check over all `SPDX-License-Identifier` values; kind by path prefix. Counts: total 219; any SPDX line 179; no SPDX line 40; `AGPL-3.0-or-later` only 179; `Apache` in SPDX 0; `OR`/`AND` dual expression 0; `SPDX-FileCopyrightText` present 6 (all workflows).
- **Per-kind numbers (total / any SPDX / no SPDX):** `src` source `104/100/4`; `src` tests `76/61/15`; `scripts` `6/5/1`; workflows `8/6/2`; examples `4/4/0`; skills `3/0/3`; public `2/0/2`; root/config `16/3/13`. The 3 root/config with SPDX: `NOTICE` (line 12 of 12), `vitest.config.ts`, `vitest.setup.jsdom.ts`. If `NOTICE` counts as no top-of-file header, top-header present 178 and missing 41.
- **Header formats:** 163 files start with a `/**` block comment (sources, 4 examples, 5 scripts, `vitest.config.ts`, `importMetaEnv.d.ts`); 6 workflows use `# SPDX-FileCopyrightText` + `# SPDX-License-Identifier`; 8 test files put `// @vitest-environment jsdom|node` on line 1 and their SPDX block follows; `vitest.setup.jsdom.ts` line 1 is `// SPDX-License-Identifier: AGPL-3.0-or-later`; `NOTICE` has `SPDX-License-Identifier: AGPL-3.0-or-later` at line 12. Every SPDX line is within the first 12 lines.
- **`reusable-license-check.yml` details:** inputs `license-id` default `AGPL-3.0`, `check-headers` default `false`, `header-substring` default `SPDX-License-Identifier: AGPL-3.0`, `source-dirs` default `"src"`, `dual-licence` default `false`; header loop runs `find "$DIR" -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.kt" \) ! -path "*/node_modules/*" ! -name "*.d.ts" -exec grep -L "$HEADER_STR" {} +`. Callers: none (`grep -n "license-check\|check-headers\|dual-licence\|source-dirs\|header-substring" .github/workflows/*.yml` matches only this file). `ci.yml` runs `npm ci`, `npm run typecheck`, `npm run test:coverage`, then the four `scripts/verify-*.ts` gates.
- **`package.json` `files`:** `src`, `!src/**/__tests__`, `!src/**/*.test.ts`, `!src/**/*.test.tsx`, `LICENSE`, `LICENSE-APACHE`, `NOTICE`, `CONTRIBUTING.md`, `DCO`, `CHANGELOG.md`. `examples/`, `skills/`, `public/`, `showcase.json`, `THIRD_PARTY_NOTICES.md`, `.github/` and scripts are not in that list. `src` includes the 4 READMEs and `src/engine/importMetaEnv.d.ts`.
- **Dual text mentions:** `Apache` appears in `CONTRIBUTING.md`, `LICENSE-APACHE`, `NOTICE`, `README.md`, `THIRD_PARTY_NOTICES.md`, `.github/workflows/reusable-dco.yml`, `.github/workflows/reusable-license-check.yml`, `package-lock.json`. No source `.ts` file mentions Apache-2.0 in its header. `NOTICE` lines 4–12 state AGPL-3.0-or-later plus Apache-2.0 and end with an AGPL-only SPDX line. `verify-readme-claims.ts` only checks that `LICENSE`, `LICENSE-APACHE`, `CONTRIBUTING.md` and `NOTICE` exist and are named in `README.md`.
- **Scratch cleanup:** `/tmp/shape56` removed after landing; no file created in the engine repo. `/tmp/shape56` was outside the A3-5 tree.
- **Running count at landing:** UTC start `2026-12-25T01:15:40Z`; UTC end `2026-12-25T01:20:31Z`; one landing through the Merge Train on a `queue-*` branch.
- **Checks run:** existing docs checks only (`wire:index`, `audit:docs -- --check`, `verify:live-docs`, `verify:agent-doc-links`, `verify:wire`, `verify:wire-index`, `verify:landing-tree`, preflight check, `git diff --check`); no new test or gate added.
