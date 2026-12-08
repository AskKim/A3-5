# `scripts/` — Verification Gates and Tooling

Every script here is a gate or a generator. Gates read the repo and exit non-zero on drift; they never
edit source. Several commands write, each behind an explicit flag; the most used are
`list-modules.ts --write`, `verify-dual-audience.ts --write-allowlist` and
`verify-chunk-graph.ts --write-budget`, and the rest are marked in the table below.

`sites-stage.mjs` is the one non-gate script here: it stages `dist/` for the hosted copy, described in
[`sites/README.md`](../sites/README.md).

Run the whole set with `npm run verify`, which is two steps: `npm run verify:gates` runs the gates
below (about twenty seconds, in parallel) and `npm run verify:coverage` runs the whole suite under the
coverage floors (minutes), so a shell with a five-minute cap can run either half on its own.

`npm run verify:gates` is `run-gates.ts`, which reads the ordered gate list in `gates.json` (one
command per entry, so `audit:docs -- --check` keeps its flag) and runs it in two waves: `lint`,
`verify:engine` and `verify:merge-integrity` first, then everything else through four workers. Adding
a gate is one entry in that file; `pre-merge-check.ts`, `verify-sweep-parity.ts` and `knowledge-base.ts`
expand the same list, so the CI steps, the full-sweep table and the local chain cannot drift apart. Each half
closes by printing the half it did not run — the gates half names the coverage floor, the coverage
half names the gates — so neither green half can be quoted as a full pass; only `npm run verify`, or
the two halves in order, is one. The umbrella
deliberately excludes the three build-dependent gates (`verify:chunks`,
`verify:hidden-omission`, `verify:site-identity`), so a full local pass is:

```bash
npm run verify
npm run build
npm run verify:chunks
npm run build -- --base="/<repo-name>/" && npm run verify:site-identity -- --base="/<repo-name>/"
npm run build          # leave dist/ in root form again
```

## Gates

| Command | File | What it fails on |
| --- | --- | --- |
| `npm test` | `src/**/__tests__` | Any failing Vitest suite, including the layer-architecture and barn-store contract tests. |
| `npm run lint` | `tsconfig.json` | Any TypeScript error in the app (`tsc --noEmit`). |
| `npm run verify:engine` | `tsconfig.engine.json` | Engine/feature/util code that stops compiling in isolation, or grew a domain dependency. |
| `npm run verify:extraction` | `rehearse-engine-extraction.ts` | A real extraction rehearsal: copies the extractable layers into a temp dir without `src/domain`, `src/app`, `src/storage`, `src/hooks` or `src/components` and compiles them. |
| `npm run verify:layers` | `audit-layers.ts` | An import that points the wrong way between layers, a cross-feature sibling import, or a DOM global in pure code. Allowlist: `layer-allowlist.json` (must stay `[]`). |
| `npm run verify:naming` | `verify-naming.ts` | The retired pre-rename brand spelling in tracked source, config or the decision ledger, outside `docs/archive/`, `forbiddenSubstrings` declarations and backticked history citations (Markdown only — never code template strings). |
| `npm run verify:agent-config` | `verify-agent-config.ts` | A platform rule file that stops carrying a non-negotiable from `AGENTS.md` (React lock, boot lock, layer boundaries, no type escapes, verify command, `PLANS:`/`STATUS:` protocol, turn-end line, decision-ledger triage, live-hosting lock, landing authority, gates on the landed tip, canonical pointer), teaches retired wording (including `Prepare the gate row and hand off` and a gate row planned on an unlanded tip) or a second close-out line, lets the master prompt or either backlog prompt close a run without landing it, cites an `npm run <script>` or `scripts/*.ts` path that does not resolve, or leaves `AGENTS.md` over its per-request budget or inside the last 1,000 B of it (the headroom the next rule edit needs), or leaves `FREEBUFF.md` over Freebuff's 32 KiB read cap or inside the last 2,048 B of it (one measured rule edit). |
| `npm run verify:modules` | `list-modules.ts --check` | `MODULES.md` disagreeing with the live `src/` tree, or a content-named module in the framework layer. |
| `npm run verify:readmes` | `verify-readmes.ts` | `src/` itself or a layer directory under it with no README, a folder README that never names one of that folder's modules, or a README naming a `.ts`/`.tsx` file no source folder owns. Numbered elisions (`part-01.ts … part-05.ts`) are expanded; `*.test.ts(x)` citations and `*.ts` globs are ignored. |
| `npm run verify:knowledge-base` | `knowledge-base.ts` | `KNOWLEDGE_BASE.md` disagreeing with the tree (a dependency, route, SQLite table, script, module count, ledger row or chapter changed), a chapter missing either audience half, a dependency/table with no written purpose in the generator, or a count a chapter writes in prose (a `PROSE_COUNTS` row) disagreeing with the live measurement. |
| `npm run verify:dual-audience` | `verify-dual-audience.ts` | A source module in `src/` or `scripts/` whose header lost its `PART 1 — FOR HUMANS` or `PART 2 — FOR AI / DEVELOPERS` block, Part 2 above Part 1, or a converted file still sitting in `dual-audience-allowlist.json` (the list may only shrink). Boot-locked `src/App.tsx` and `src/main.tsx` are exempt. |
| `npm run verify:plans` | `verify-plans.ts` | A `handoff-*.yaml` / `plan-*.yaml` with no `[WIP]`/`[TODO]` step left sitting in `docs/plans/`, which would return as a false `EXISTING INCOMPLETE:` notice. |
| `npm run verify:plan-freshness` | `verify-plan-freshness.ts` | An open (`[TODO]`/`[WIP]`) plan row quoting a chunk count, static-edge count, cycle count, boot chunks/KiB, precache entries/KiB or largest-chunk KiB that `scripts/chunk-budget.json` (and, for cycles, `chunk-cycle-allowlist.json`) no longer measures, or a `[DONE]` row naming a path that is gone and was never in that plan's first commit. Test totals older than the newest the repo records and open rows naming a path they do not say they will create are reported as advice, not failures. |
| `npm run verify:human-ack` | `human-ack.mjs --verify` (`prompts/preflight/uni/scripts/`) | `docs/HUMAN_ACK.md` drifting from the owner-check items declared in the prompt modules or the sign-offs in `docs/human-ack-signoffs.json`; the same script's `--check` is what the release workflow runs before it builds. |
| `npm run verify:human-register` | `verify-human-register.ts` | The Admin owner register (`@domain/humanAttentionRegister`) describing work that has changed: an evidence file or anchor that moved, a tracked plan with no `[TODO]`/`[WIP]` step left, a duplicate or malformed row id, or owner-check ids and wording that disagree with the `HUMAN_ITEMS` blocks. |
| `npm run verify:android` | `verify-android.ts` | Static Android wrapper drift: missing files, version mismatch, unsafe manifest flags, forbidden dependency, and Play listing art outside the sizes the store accepts. A real APK build needs the SDK; this is the stand-in. |
| `npm run verify:facades` | `verify-facades.ts` | A file under `src/components/` (outside `__tests__`) that imports the workspace store directly instead of going through a facade, or a `*StoreProps.ts` builder that stops reading the facades. |
| `npm run verify:versions` | `verify-versions.ts` | Any version-bearing value disagreeing with `package.json`: `public/version.json` `appVersion`/`schemaVersion`/`minDirectUpgradeSchema`, `CURRENT_APP_VERSION`, `CURRENT_BACKUP_SCHEMA_VERSION`, the Gradle `versionName`/`versionCode`, the Fastlane changelog for that code, or `releaseNotes`/`status.json` outside their contracts. |
| `npm run verify:licence` | `verify-licence.ts` | A missing `LICENSE`, `LICENSE-APACHE` or `NOTICE`, either Apache file no longer stating its terms, `NOTICE` no longer naming `AGPL-3.0-or-later` and `Apache-2.0`, or `ci-reusable.yml` no longer passing `dual-licence: true`. The Merge Train lands without a pull request, so this is the local half of `reusable-license-check.yml`. |
| `npm run verify:module-hidability` | `verify-module-hidability.ts` | A registered module with no way out of the build: no route, no `MODULE_BUILD_PAYLOADS` entry, no `MODULE_BUILD_STUBS` row and no `MODULE_SHARED_CODE` reason. It also fails a shared-code reason that is a placeholder, names a file that does not exist, sits on a route id or names an unregistered id, and a stub row whose path resolves to nothing. Static — no `dist/` needed. |
| `npm run verify:decisions` | `verify-decisions.ts` | A row in `docs/decisions/decisions.json` that is malformed, repeats an id, carries a date that is not real, points at a missing `where` or `supersededBy`, names a gate that is not a `package.json` script, or whose active `gated` invariant no longer holds on disk. |
| `npm run verify:contract` | `verify-contract-changelog.ts` | A change to `storeContract.keys.json` without an updated key count, SHA-256 and dated changelog line in `docs/contracts/store-contract.md`. |
| `npm run verify:memory` | `verify-memory-budget.ts` | A tier photo-cache budget that is unbounded or shrinks as the device gets stronger, a rolling mirror that keeps full-resolution photos or rebuilds more often on a weaker tier, a full-resolution payload promoted into the snapshot thumbnail slot, a lightweight SQLite reader that stopped blanking photo columns, or a boot/largest-chunk/precache budget over its memory ceiling. |
| `npm run verify:agent-doc-links` | `verify-agent-doc-links.ts` | A Markdown link in `docs/agent` or in a generated primer whose target does not exist from that file's own folder, in a site-root form GitHub cannot resolve, or that leaves the repository. Fenced blocks and inline code spans are skipped, so a documented `@[label](path)` example is not a link. |
| `npm run verify:silent-catches` | `verify-silent-catches.ts` | A `catch` that swallows the error silently and carries no written reason, or a file whose uncommented silent catches exceed its recorded count in `silent-catch-baseline.json` (ratchet: `--write-baseline` re-records, and a count may only shrink without it). |
| `npm run verify:merge-integrity` | `verify-merge-integrity.ts` | A landing merge that records `origin/main` as a parent but keeps its own tree, dropping paths main had added since the fork, that keeps one parent's whole tree, or that resolves a file back to its merge-base content while the other side had changed it; also a restored path missing from the tree. `scripts/merge-integrity.json` holds the cutoff, the restored paths and the merges whose loss was intended — each `allowedDrops` entry names the exact paths it excuses, so it cannot cover another path in the same merge. The history legs skip with a printed reason in a shallow clone. |
| `npm run verify:changelog-modules` | `changelog-modules.ts` | A changelog line that offers a module this build hides, or a hidden module the changelog never mentions. `--write` moves the line and adds the "not in this build" note. |
| `npm run verify:pages-publication` | `verify-pages-publication.ts` | The live Pages workflow losing Bun, one of its Pages actions, the `release` trigger or a `package.json` script it calls, or gaining an npm/npx/yarn/pnpm toolchain in Bun's place. |
| `npm run verify:coverage` | `vitest.config.ts` | Coverage below the ratcheted floor, or source files excluded from the floor, or a src file with 50+ statements at 0% (`scripts/verify-zero-coverage.ts`, run at the end of this command). |
| `npm run verify:contrast` | `verify-contrast.ts` | A theme token pair under its WCAG floor: text below 4.5:1 (SC 1.4.3) or an interactive boundary below 3:1 (SC 1.4.11), in either theme; a `--workspace-*` token defined in one theme and not the other; or an `--ui-*` alias pointing at a token that does not exist. Static, so a colour edit is caught beside the typecheck instead of in a release-only browser step. |
| `npm run verify:browser-floor` | `verify-browser-floor.ts` | The three browser floors drifting apart: `build.target`/`cssTarget` no longer matching the recorded syntax floor, the in-app `safariMajor`/`chromeMajor`/`firefoxMajor`/`androidMajor`/`iosMajor` comparisons no longer matching the recorded warning floors, a syntax floor above the warning floor, or a warning floor below the recorded CSS baseline (Tailwind CSS 4's `@property`/`color-mix()` floor) with no dated acknowledgement. A closed gap leaves a stale acknowledgement behind and fails too. |
| `npm run verify:inventory` | `verify-inventory.ts` | A count in `EXTRACTION_INVENTORY.md` that disagrees with `moduleCatalog`, or a bullet naming a file that no longer exists. `--write` rewrites the counts, never the bullets. |
| `npm run verify:sweep-hygiene` | `verify-sweep-hygiene.ts` | A fixed `/tmp/<name>` path in `scripts/` (two runs share the file); `.nvmrc` and `engines.node` naming different Node majors; `.nvmrc` that is not a bare major (e.g. `22`, so `setup-node` resolves the newest `22.x` and other `22.x` minors stay compatible); `engines.node` that is not a major-only floor (e.g. `>=22`, never a minor/patch pin that raises `EBADENGINE` elsewhere); or `.npmrc` turning on `engine-strict=true`. `.nvmrc` and `engines.node` must agree on the major, and it warns, without failing, when the Node running the gate is a different major from `.nvmrc`. |
| `npm run verify:chunks` | `verify-chunk-graph.ts` | A new circular import between two build chunks, or a boot chunk appearing. **Run after `npm run build`.** Ratchet: `chunk-cycle-allowlist.json`. A boot chunk that disappears fails while every module is active and warns while `MODULE_STATUS` hides one, because a hidden-module release boots less. Every data chunk is declared in `dataChunks` — `prompts-prose` for the markdown the Prompts Directory screen inlines raw — so none is measured as code, and each ceiling is derived from the source size of what renders into it (`DATA_CHUNK_SOURCE_RATIOS`), so a new prompt file needs no budget edit. A declared chunk with no derived ceiling fails rather than slipping back into the code budgets. |
| `npm run verify:hidden-omission` | `verify-hidden-omission.ts` | A hidden module's screen still in the build: a stale `dist/hidden-omitted.json`, the screen's chunk in `dist/assets`, its entry in the service-worker precache, or a hidden build whose precache grows above the all-active `chunk-budget.json` (the screen's chunk can leave while the stub duplicates shared code into other chunks). It also fails a hidden deep-linkable route that still has a prerendered page, a sitemap entry, or a nav link on an emitted page, and warns when a hidden **content** module has no route — its launchers go but its code stays. **Run after `npm run build`**, beside `verify:chunks`. |
| `npm run verify:hidden-builds` | `verify-hidden-builds.ts` | Three hidden-release builds in a row — the admin cascade, every content module, and `stub-shapes` (the lazy health/calendar modals plus the shared importer panel once its whole family is off) — each checked with `verify:hidden-omission` and `verify:chunks`, then `MODULE_STATUS` is restored and the all-active bundle rebuilt. **Build-only and opt-in:** never in `verify` or CI, because CI builds only the all-active bundle. Run it before a release that hides anything. |
| `npm run verify:site-identity` | `verify-site-identity.ts` | A finished subpath build whose canonical link, `robots.txt`, `sitemap.xml` or `404.html` disagrees with `--base` — checked for every emitted page, not just the landing page. Run it on the subpath build, before rebuilding for root. |
| `npm run verify:indexability` | `verify-indexability.ts` | A crawl surface that moved: a sitemap URL with no emitted page, a canonical that is not self-referential or that names a `?route=` alias, a prerendered page under the no-JS text floor or missing its anchors, JSON-LD that fails to parse or repeats an `@id`, missing landing `WebApplication` / per-page `WebPage` and `BreadcrumbList`, absent soft-404 wiring in `sw.js`, the prompt corpus back in the static root, a reachable non-page artifact above 100 KB, or ownership meta tags and engine files that disagree with the build secrets, or an `index.html` introduction that no longer matches `LANDING_PAGE_COPY` (the build writes that copy over the authored region, so the dev shell and the emitted page would disagree). Its page list is the *visible* deep-linkable set, so a hidden screen is expected to have no page and no sitemap URL. **Run after `npm run build`.** |
| `npm run indexnow` | `indexnow.mjs` | Nothing — it is not a gate. Submits the built sitemap's URLs to IndexNow by hand after publishing, and refuses to run without `INDEXNOW_KEY` and `INDEXNOW_HOST`. It is deliberately absent from `deploy-pages.yml` and `release.yml`. |
| `npm run verify:build` | — | `npm run build && npm run verify:chunks && npm run verify:hidden-omission`, the three checks that need `dist/`. |
| `npm run build:audit` | `vite.config.ts` (`PEDIGREE_HIDDEN_AUDIT=1`) | Not a gate: builds every hidden module on purpose so it stays auditable (`ocr-parser` and its `public/ocr` payload in a release that omits them). The build writes `hidden-omitted.json` with `auditBuild: true`, and `verify:hidden-omission` then asserts nothing was omitted rather than asserting the omission. Never ship this `dist/`. |
| `npm run verify:click-through` | `click-through-browser.ts` | Serves `dist/` to headless Chromium and drives three real journeys on a fresh profile: Getting Started's documented defaults to the Dashboard; `Add Rabbit` → name → `Save Rabbit` surviving a reload; and opening that row → `Edit` → rename → save surviving a reload. Reads the same `browser-harness.ts` setup as `verify:reflow-browser`, one browser per journey. Exit 2 prints `BROWSER: BLOCKED` with the missing library, and the preflight `click-through` step turns that into a HIGH finding instead of a pass. Build-only, because it reads `dist/`. |
| `npm run verify:reflow-browser` | `verify-reflow-browser.ts` | Serves `dist/` to headless Chromium and measures `home` plus every deep-linkable route (`DEEP_LINKABLE_ROUTE_NAMES`) at 320x512 and 640x512 with `devicePixelRatio` 2: a horizontal document scroll, content past the viewport with no horizontally scrollable ancestor, a screen that rendered nothing, or a route that landed on a different screen than its own `ROUTE_TITLES` name. Every failure names the route and viewport — and the missing system library when the browser will not start. Each measurement runs in its own browser with `--no-sandbox --disable-dev-shm-usage --disable-gpu` and one retry, so a page that kills its process costs that route, not the rest of the sweep; a Skia fontconfig abort is reported with the font install that fixes it, and a container without `/etc/fonts/fonts.conf` falls back to the per-user `fonts.conf`. A fresh profile opens Getting Started before any route, so each measurement first finishes setup on the screen's documented defaults — blank name, the species it preselects, "Start with an empty workspace" — and only then reads the route; a step it cannot press is reported by name. Build-only, because it reads `dist/`. |
| `npm run verify:reflow` | `verify-reflow.ts` | A `flex-1` `input`/`select`/`textarea` whose class list states no shrink policy (so its intrinsic width pushes a sibling past the 320px viewport), a link-openable route the sweep has not measured, a `SWEPT_ROUTES` entry no `?route=` link can open (the browser sweep would measure the dashboard instead), or a recorded sweep geometry other than 320x512 and 640x512 at 2x. |
| `npm run verify:a11y-keyboard` | `verify-a11y-keyboard.ts` | A `useVirtualWindow` scroll container with no accessible name, or one the keyboard cannot reach: no `tabIndex` and no composite role that owns focus. Rows outside the virtual window are absent from the DOM, so Tab otherwise stops at the edge of the drawn set. |
| `npm run verify:a11y-targets` | `verify-a11y-targets.ts` | A `button`/`a` with an explicit size below the 24px WCAG 2.5.8 floor, an icon-only control with no accessible name or stated hit area, or `src/index.css` losing the control-border, forced-colors or flex-wrap containment rules. A `className` it cannot read statically is counted unchecked rather than guessed at. |
| `npm run verify:sweep-parity` | `verify-sweep-parity.ts` | A full-sweep document that promises a check the repo no longer runs, never names a gate CI runs, or runs a bare `npm test` beside the aggregate. |

`siteIdentity.ts` is the shared resolver behind both the build and `verify:site-identity`; the public
location is authored once, in `package.json#homepage`, and reaches the build as `%SITE_URL%`,
`%SITE_BASE%` and `%SITE_LASTMOD%` tokens. It also injects the search-engine ownership meta elements
and writes `BingSiteAuth.xml` and the IndexNow key file, from build secrets only.

`prerender.ts` runs as a Vite `writeBundle` hook: it writes `dist/<name>/index.html` for every screen in
`DEEP_LINKABLE_ROUTE_NAMES`, rewriting only the marked intro and JSON-LD regions plus the head tags a
page differs by. It can also run standalone (`tsx scripts/prerender.ts --dist dist --base /`).

## Generators

| Command | File | Writes |
| --- | --- | --- |
| `npm run list:modules` | `list-modules.ts` | Nothing; prints the live split. |
| `npm run audit:docs` | `audit-docs.ts` | Documentation drift: a `src` module no README (own or ancestor) names, a code file without its `PART 1` / `PART 2` header, a `src` README or `docs/**` page missing from `docs/README.md` or a gate missing from this table, a README citing a code file the repo does not own, an internal documentation page without both halves (Part 1 first; generated, portable, archive and plan files excluded), and a `Wiring:` head pointer naming a section `docs/WIRING_GUIDE.md` does not have or a README link to that guide that does not resolve. Boot-locked entries are excluded by name. Runs in `npm run verify` with `--check`, so any finding fails the build. |
| `npx tsx scripts/list-modules.ts --write` | `list-modules.ts` | `MODULES.md`. |
| `npm run regen:agent-config` | `regen-agent-config.ts` | Platform rule primers (`GEMINI.md`, `FREEBUFF.md`, `CLAUDE.md`, Copilot, Cursor, Windsurf, Cline, Roo) from `docs/agent/CORE_DIGEST.md` and `docs/agent/platforms/`, plus the reading map's byte table; `--check` exits 1 naming a drifted file, a digest primer over Windsurf's 6,000 B cap or one inside the last 1,024 B of it (one measured rule edit). |
| `npm run knowledge:write` | `knowledge-base.ts` | `KNOWLEDGE_BASE.md` from `docs/knowledge/*.md` plus live facts (dependencies, routes, tables, scripts, gates, module split, ledger headlines). |
| `npx tsx scripts/verify-inventory.ts --write` | `verify-inventory.ts` | The leading counts in `EXTRACTION_INVENTORY.md` only. |
| `npm run relock:boot` / `-- --write` | `relock-boot.ts` | Nothing by default; with `--write`, the boot-lock SHA-256 for a changed boot file in `BOOT_ENTRY_LOCK_CHECKSUMS` and `EXTRACTION_INVENTORY.md` §0.2. |

## Read-only tools

| Command | File | Prints |
| --- | --- | --- |
| `npm run handoff:list` | `handoff-list.ts` | Each open plan's title, next action, last-touching commit and blocker. `plans:claim list` is the hold and heartbeat view beside it. |
| `npm run pre-merge:check` | `pre-merge-check.ts` | Checks out the fetched `origin/main` in a throwaway worktree and runs the whole `verify:gates` chain there, so a gate another chat landed red is named before the merge instead of looking like the merge broke it. Exit 0 green, 1 `origin/main` already red (the merge carries it in), 2 could not evaluate. A gate that dies on a dependency the fetched commit declares but this clone's `node_modules` lacks is reported `STALE` and closes with exit 2 naming `npm ci` — a stale install, never a red main. An opt-in diagnostic: `handoff:sync --check-main` runs it with `--no-fetch` when a merge is pending, and the Merge Train runs the same gates on every merged tree. |
| `npm run handoff:sync` | `handoff-sync.ts` | Run at handoff start and after each top-level block: fails when `origin/main` has moved past the branch (merge it) and fails on unlanded commits at handoff start and at every block boundary (`--allow-unlanded` is the mid-block exception), and reports plan claims whose `baseSha` main has moved past. With `--check-main` and `origin/main` ahead it also runs `pre-merge:check` on that commit, reusing its own fetch, and reports a red main as a warning and a check it could not evaluate (exit 2) as exit 2 — never as a pass; without the flag the Merge Train's own merged-tree run is what covers that commit. `plans:claim` refuses a claim taken on a stale tree. |

## Remote tooling

| Command | File | Needs |
| --- | --- | --- |
| `node scripts/android-build-remote.mjs --ref <branch>` | `android-build-remote.mjs` | A `GH_TOKEN` with `actions:write`. Dispatches `build-android-apk.yml` and reports the conclusion, because the SDK cannot be installed here. |
| `npm run audit:long-functions` | `count-long-functions.ts` | Nothing. Counts brace-matched function bodies over 250 lines across `src/`. |
| `npm run land` | `land.ts` | A clean tree. Enqueues `queue-<unix_ms>-<shortsha>` for the Merge Train and polls until `origin/main` contains the commit or `failed-<id>` appears, naming the quarantined branch and never touching it; `--dry-run` and `--no-wait` change nothing else. `GH_TOKEN`/`GITHUB_TOKEN` (or `gh auth`) reads the `merge-train` commit status. |
| `python3 scripts/export-repo-to-md.py` | `export-repo-to-md.py` | Nothing by default (reads env vars). Splits tracked source & docs into `<= 100 KB` Markdown parts, converts each to standalone Markdown, and writes two flat ZIPs inside `export/<repo>-<YYYY-MM-DD>/` (called by `export_repo_to_md.yml`). |

## Adding a gate

1. Put the logic in a `scripts/verify-*.ts` with a `@license` header and a one-paragraph comment that
   says what it protects and how it fails. `npm run verify:dual-audience` also requires the
   `PART 1 — FOR HUMANS` / `PART 2 — FOR AI / DEVELOPERS` pair in `scripts/*.ts`.
2. Add the npm script and wire it into `npm run verify` — or into `ci.yml` when it needs a build
   artifact.
3. If the gate is a durable rule rather than a build check, add or update its row in
   `docs/decisions/decisions.json` as a `gated` decision naming this npm script.
