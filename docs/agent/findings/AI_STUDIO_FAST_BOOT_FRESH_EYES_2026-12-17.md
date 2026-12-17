SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# AI Studio fast-boot fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/AI_STUDIO_FAST_BOOT.md`](../rules/AI_STUDIO_FAST_BOOT.md)
on fresh `origin/main` `4f4330e34` (`4f4330e342d89bffaf2432927c40d23baa7cc84e`), fetched at branch
prep on 2026-12-17 17:28 UTC (11:28 CST). All 29 lines (23 non-blank) were read word for word. Every
path, file name, command, gate, state, quoted word and pointer was checked against the current tree,
package scripts, Vite config, storage layer, protocol pages, git history and live command probes.
The source page was not edited; no code or copy changed.

**Result: 5 breaks.**

**Fix status (2026-12-17, commit `adae53b08`).** All 5 breaks are fixed in
[`AI_STUDIO_FAST_BOOT.md`](../rules/AI_STUDIO_FAST_BOOT.md) in `adae53b08` after re-checking all
five facts on fresh `origin/main` `2a2e7e459`; none was moot, and the source page is the only file
changed by the fix. The read below is kept as written.

- **Lines 10, 14 — fixed in `adae53b08`:** the provenance now says the detailed facts moved out of
  `AGENTS.md` §0, which keeps the short pointer and three-line reply, and that the page was split out
  of §0 rather than moved verbatim.
- **Line 20 — fixed in `adae53b08`:** storage now says client-side SQLite via `sql.js` WASM saved to
  OPFS (`/db/pedigree_master.sqlite`), with an IndexedDB fallback lane.
- **Line 22 — fixed in `adae53b08`:** the skip list keeps the same paths and adds the exception
  `docs/` (except this page and the rule pages it names).
- **Lines 28-29 — fixed in `adae53b08`:** active coding turns now point at
  `prompts/master_system_prompt.md` §0, `AGENTS.md` §7, `GEMINI.md` (blank lines) and
  `docs/agent/rules/WORK_ORDER_PROTOCOL.md`, and include `EXISTING INCOMPLETE:` before `STATUS:`.
- **Line 29 — fixed in `adae53b08`:** the page now gives the command output shape
  `PLANS mine=<topic|none> claimed=<n> [quiet=<n>] open=<n>` (no colon; `quiet` between `claimed` and
  `open`), its `PASS — no open plan files.` empty message, and the `NO PENDING WORK` fallback for
  `docs/plans/` holding no `workorder-*`/`handoff-*`/`plan-*` file.

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 10, 14 | "They moved out of `AGENTS.md` (always loaded) because only an import needs them." and "Moved verbatim from `AGENTS.md` §0." | `AGENTS.md` §0 still carries a compact AI Studio fast-boot block at `AGENTS.md:11-19`: read `prompts/master_system_prompt.md` first, then follow this page, and reply only with the three lines; it also points at the platform rules. The detailed runtime facts moved out, but the page is not a verbatim copy of current or old §0: after `3b91cb937` created it on 2026-12-04, `50fa59a30` changed `watch: null` to enabled with `ws: false`, `2af46bb75` moved the clock line to the close, `fb5d5a8d5` rewrote section pointers as anchor links, and `f1ec44564` renamed `held=` to `claimed=` (plus `56dd1d377`, `39efe0c21`, `ad82a13d3`). Current `AGENTS.md` §0 contains none of the page's Part 2 body. | Say the detailed facts moved from `AGENTS.md` §0 (which still keeps the short pointer and three-line reply), and that this page was split out of §0 rather than moved verbatim. |
| 20 | "Storage is client-side `sql.js`/IndexedDB with no backend database and no required env vars". | `src/storage/README.md:13-22` names SQLite via `sql.js` WASM the primary store; `src/storage/README.md:20` says it picks the lane (`opfs` under `/db`, or `indexeddb` for an older browser); `:23-24` says `opfs` writes `db/pedigree_master.sqlite` and `indexeddb` serves a browser without OPFS; `:25-27` migrates an old IndexedDB copy once; `:118-119` reports `Database lane: OPFS /db` or `IndexedDB (this browser has no usable OPFS)`. IndexedDB is the fallback/legacy copy, not the primary persistence, and the page omits OPFS. | Say storage is client-side SQLite via `sql.js` WASM saved to OPFS (`/db/pedigree_master.sqlite`) with an IndexedDB fallback lane, with no backend database and no required env vars. |
| 22 | "Do **not** read `ARCHITECTURE.md`, `ROADMAP.md`, `EXTRACTION_INVENTORY.md`, `android-wrapper/`, `docs/`, `export/`, or `import/` on initial import." | This page itself lives at `docs/agent/rules/AI_STUDIO_FAST_BOOT.md`, and `AGENTS.md:13` sends an import reader to `docs/agent/rules/AI_STUDIO_FAST_BOOT.md`; `GEMINI.md:7` also sends coding tasks to `docs/agent/rules/WORK_ORDER_PROTOCOL.md`. All named paths exist and are tracked (`ARCHITECTURE.md`, `ROADMAP.md`, `EXTRACTION_INVENTORY.md`, `android-wrapper/`, `docs/`, `export/`, `import/`), but the literal `docs/` skip excludes the directory that holds this page and the rules it names. | Say do not scan `docs/` on initial import beyond this page and the pages it names. |
| 28-29 | "On active coding tasks (non-import turns), follow `GEMINI.md` by emitting its status line right after `ALIGNED`, then the [§7](../../../AGENTS.md#7-chat-title-status-line-required) `STATUS:` line ...". | `GEMINI.md:7` says `docs/agent/rules/WORK_ORDER_PROTOCOL.md` holds the `PLANS:` line and sends coding-task startups there; `GEMINI.md:9` gives only the blank-line spacing around openers (`ALIGNED`, `PLANS:`, `EXISTING INCOMPLETE:`, `STATUS:`), not the status-line order or shape. `prompts/master_system_prompt.md:16` requires `ALIGNED` on line 1 and the compact status line on line 2 (`PLANS: ...` or `NO PENDING WORK`; `EXISTING INCOMPLETE:` only for other unfinished files). `AGENTS.md:144` orders the block under `ALIGNED` as `PLANS:`, then `EXISTING INCOMPLETE: workorder-<topic>, plan-<topic>` only when other unfinished plan files remain, then `STATUS:`; `docs/agent/rules/WORK_ORDER_PROTOCOL.md:14` repeats that §7 opener order. The page omits `EXISTING INCOMPLETE:` and points at `GEMINI.md` instead of the pages that define the line. | Point active coding turns at `prompts/master_system_prompt.md` §0, `AGENTS.md` §7 and `GEMINI.md:9` for blank lines, and include `EXISTING INCOMPLETE:` when other unfinished plan files remain, before `STATUS:`. |
| 29 | "`PLANS: mine=<topic\|none> claimed=<n> open=<n>` from `npm run verify:plans -- --mine <label>` (plus `quiet=<n>` when a claim's heartbeat has gone stale), or `NO PENDING WORK` when `docs/plans/` holds no plan file at all." | `scripts/verify-plans.ts:328-336` prints `[verify:plans] PASS — no open plan files.` when `open.length === 0`, otherwise `[verify:plans] PLANS mine=<topic\|none> claimed=<n>${quietPart} open=<n>` where `quietPart` is ` quiet=<n>` inserted between `claimed=` and `open=` — no colon after `PLANS`. Live probe `npm run verify:plans -- --mine probe-chat` printed `[verify:plans] PLANS mine=none claimed=0 quiet=1 open=17`; the script never prints `NO PENDING WORK` (no match in `scripts/`). `docs/agent/rules/WORK_ORDER_PROTOCOL.md:16-19` says to copy the command output with its prefix stripped, in exact order with no colon, and says to emit `NO PENDING WORK` when `docs/plans/` holds no plan file at all; `AGENTS.md:144` and `prompts/master_system_prompt.md:16` show the reply form with a colon. The page conflates the command output with the reply form and attributes the `NO PENDING WORK` fallback to the command. | Say the command prints `PLANS mine=<topic\|none> claimed=<n> [quiet=<n>] open=<n>` (no colon; `quiet` between `claimed` and `open`) and `PASS — no open plan files.` when empty, while the reply line and `NO PENDING WORK` fallback come from `AGENTS.md` §7 and `WORK_ORDER_PROTOCOL.md`. |

### What matched

- Shape and index: SPDX header on lines 1-2, title on line 4, both PART 1 and PART 2, 29 lines (23
  non-blank). The page is indexed in `docs/README.md` (Read this first) and in `docs/agent/README.md`
  (findings table); those rows repeat the same "moved out of `AGENTS.md` §0" wording covered by break
  1.
- Runtime and stack: `.npmrc` is exactly `legacy-peer-deps=true`, `audit=false`, `fund=false`;
  `.env.example` exists with exactly `# No required environment variables.`; `src/main.tsx` exists;
  `package.json` has `react ^19.3.1`, `vite ^8.4.2`, `typescript ^7.0.2`, `sql.js ^1.17.0`,
  `vite-plugin-pwa ^2.0.0` and `engines.node >=22`; `android-wrapper/README.md` describes a thin
  hybrid AndroidX WebView shell. No backend database or server process was found.
- Vite config: `vite.config.ts:636` sets `basePath = '/'`, `:646` sets `base: basePath`, and the `server` block at `:1155-1176` sets host `0.0.0.0`, port `Number.parseInt(process.env.PORT ?? '',
  10) || 3000`, `hmr: false`, `ws: false` and `watch` with `**/node_modules/**`, `**/.git/**` and
  `**/dist/**` ignored. The comment beside it warns that `watch: null` stops Vite invalidating its
  transform cache.
- Commands and gates: `package.json` defines `dev` = `vite`, `build` = `vite build`, `test` =
  `vitest run`, `lint` = `tsc --noEmit`, `verify:plans` = `tsx scripts/verify-plans.ts`, and
  `verify:decisions` = `tsx scripts/verify-decisions.ts`; `npm run build`, `npm run dev`, `npm test`,
  `npm run lint` and `npm run verify:decisions` are therefore real and match the page's descriptions.
- Three-line boot reply: `ALIGNED`, `Ready: The Free Pedigree Project (port 3000).` and
  `NOW: <YYYY-MM-DD HH:MM CST|CDT>` match `AGENTS.md` §0 lines 11-13 and
  `prompts/master_system_prompt.md:14-16`. The `NOW:` clock semantics match the required Central USA
  date and time.
- Master prompt and §7 link: `prompts/master_system_prompt.md` exists, is marked protected and
  binding; `[§7](../../../AGENTS.md#7-chat-title-status-line-required)` resolves to
  `AGENTS.md:139` (`## 7. Chat Title Status Line (Required)`).
- Skip-list paths: `ARCHITECTURE.md`, `ROADMAP.md`, `EXTRACTION_INVENTORY.md`, `android-wrapper/`
  (41 tracked files), `docs/` (2,593), `export/` (1) and `import/` (2) all exist; no `AskKim/Misc` or
  `AskKim/staging` reference appears in the page (only the SPDX `AskKim`).

### Notes (not counted as breaks)

- Port 3000 is the default, not hard-coded: `vite.config.ts:1159` overrides it when `PORT` is set.
  The page describes the preconfigured default and the `Ready` line names port 3000, so this is not
  counted as a break.
- `src/` does contain Vite built-ins such as `import.meta.env.DEV` and `import.meta.env.BASE_URL`
  (and tests use `process.env`), but no configurable app environment variable is required; the
  page's "do not scan" advice does not contradict "no required env vars".
- `install_applet_dependencies` and `compile_applet` are not package scripts or repository files;
  they are AI Studio external tool names. The page's `npm install` + `npm run build` / `npm run dev`
  alternatives exist, so the external names are not counted as breaks.
- The page does not mention the Node `>=22` floor from `package.json`; not a false claim, only an
  omission.
- `prompts/master_system_prompt.md:16` itself calls the compact status line the `GEMINI.md` status
  line while `GEMINI.md` delegates its details to `WORK_ORDER_PROTOCOL.md`; the page's direct
  attribution to `GEMINI.md` is still stale, which is covered by break 4.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Read on a clean branch from fresh `origin/main` `4f4330e34`
(`4f4330e342d89bffaf2432927c40d23baa7cc84e`) at 2026-12-17 17:28 UTC (11:28 CST). All 29 lines of
`docs/agent/rules/AI_STUDIO_FAST_BOOT.md` were read; the source page was not edited. The tree was
checked directly with file reads, `nl -ba` line maps, `grep`, `git log --follow`, `git diff
--name-only`, `git ls-files`, and `npm run verify:plans -- --mine probe-chat`. Only this findings
page and the two index rows are changed.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; binding rules loaded and receipt refreshed at branch prep |
| `git fetch -q origin +refs/heads/main:refs/remotes/origin/main`, `git merge --ff-only origin/main` | read tip `4f4330e34` (`4f4330e342d89bffaf2432927c40d23baa7cc84e`), fast-forwarded from `e08316a47`; cited rule, script, storage, Vite and package files unchanged between the two tips; `verify:plans` re-run on the new tip |
| `wc -l docs/agent/rules/AI_STUDIO_FAST_BOOT.md`; `grep -c .` | 29 lines, 23 non-blank |
| `nl -ba` on page, `AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md`, `docs/agent/rules/WORK_ORDER_PROTOCOL.md`, `scripts/verify-plans.ts` | page lines 1-29; AGENTS §0 lines 11-19 and §7 lines 139-146; GEMINI lines 7, 9; master prompt line 16; WORK_ORDER_PROTOCOL lines 14-20; script lines 328-336 |
| `npm run verify:plans -- --mine probe-chat` | exit 0; printed `[verify:plans] PLANS mine=none claimed=0 quiet=1 open=17`, then `QUIET android-sign-in-return (c24f845, 61h)` and `WORKED-UNCLAIMED after-tag-tidy ...`; confirms no colon and `quiet` between `claimed` and `open` |
| `scripts/verify-plans.ts:328-336` and grep for `NO PENDING WORK` in `scripts/` | empty branch prints `[verify:plans] PASS — no open plan files.`; output line is `[verify:plans] PLANS mine=... claimed=${claimed.length}${quietPart} open=${open.length}`; no `NO PENDING WORK` in `scripts/` |
| `git log --follow --format='%h %ad %s' --date=format:'%Y-%m-%d %H:%M' -- docs/agent/rules/AI_STUDIO_FAST_BOOT.md` | `ad82a13d3` 2026-12-14 16:24, `f1ec44564` 2026-12-10 03:52, `fb5d5a8d5` 2026-12-08 18:43, `2af46bb75` 2026-12-08 15:48, `50fa59a30` 2026-12-07 05:50, `39efe0c21` 2026-12-05 02:50, `56dd1d377` 2026-12-04 21:39, `3b91cb937` 2026-12-04 17:28 |
| `vite.config.ts`, `package.json`, `.npmrc`, `.env.example`, `src/main.tsx`, `android-wrapper/README.md` reads | base, host, port, HMR, WS, watch, dependencies, scripts, engines, env example and thin Android shell match the page; storage wording does not (break 2) |
| `src/storage/README.md:13-22`, `src/storage/databaseStore.ts:23-27,118-119` | SQLite via `sql.js` WASM is primary; `opfs` `/db/pedigree_master.sqlite` is the OPFS lane; `indexeddb` is the fallback lane for browsers without OPFS; old IndexedDB copy migrated once |
| `git ls-files` and existence loop on skip-list paths | `ARCHITECTURE.md` 1, `ROADMAP.md` 1, `EXTRACTION_INVENTORY.md` 1, `android-wrapper/` 41, `docs/` 2,593, `export/` 1, `import/` 2 tracked files; all exist |
| Grep page for `AskKim`, `AskKim/Misc`, `AskKim/staging`, `bridge` | only SPDX `AskKim`; no bridge repo name in the page |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-2 | SPDX copyright and license header | match |
| 4 | Page title | match |
| 6 | PART 1 heading | match |
| 8-10 | Import reaches a running app on port 3000 with a three-line reply; detailed facts moved out of `AGENTS.md` (always loaded) | break 1 at line 10: `AGENTS.md` §0 still keeps the short fast-boot block and three-line reply; the move is not a full removal |
| 12 | PART 2 heading | match |
| 14 | "Moved verbatim from `AGENTS.md` §0"; applies to boot-to-ready with no feature edits | break 1 at line 14: current page diverged from old §0 and current §0 is a short pointer |
| 16 | Scope: initializing or importing into AI Studio, boot-to-ready with no requested feature edits | match `AGENTS.md` §0 scope |
| 17 | Master prompt mandatory, read `prompts/master_system_prompt.md` first | match; file exists, protected and binding |
| 18-19 | Runtime/stack: Node.js + npm via `.npmrc`, React + Vite + TypeScript PWA (`src/main.tsx`), `android-wrapper/` thin WebView shell | match; Node `>=22` floor not stated (note) |
| 20 | Vite server config `0.0.0.0:3000`, `base: '/'`, `hmr: false`, `ws: false`, watch enabled with ignored folders, never `watch: null`; storage is `sql.js`/IndexedDB; no backend or required env vars; do not scan env | server, watch, env and no-backend claims match; break 2 at storage wording; `PORT` override and built-in `import.meta.env` uses are notes |
| 21-22 | Fast-boot skip list: do not read `ARCHITECTURE.md`, `ROADMAP.md`, `EXTRACTION_INVENTORY.md`, `android-wrapper/`, `docs/`, `export/`, `import/` | paths exist and are tracked; break 3 at `docs/` because this page lives there and `AGENTS.md` §0 points to it |
| 23 | Run only install and boot/compile (`install_applet_dependencies` + `compile_applet`, or `npm install` + `npm run build` / `npm run dev`); do not run tests, lint, verify:decisions on import-only boot unless compile/dev fails | match package scripts; external applet tool names are not in the tree (note) |
| 24-28 | Minimal initial output: only `ALIGNED`, `Ready: The Free Pedigree Project (port 3000).` and `NOW: <YYYY-MM-DD HH:MM CST\|CDT>` | match `AGENTS.md` §0 and `prompts/master_system_prompt.md` §0; exact strings match |
| 29 | Active coding status block cites `GEMINI.md`, then §7 `STATUS:`, `PLANS:` line from `npm run verify:plans`, `quiet=<n>`, `NO PENDING WORK` fallback, clock line | breaks 4 and 5: wrong source/omitted `EXISTING INCOMPLETE:` and wrong command output shape/fallback; §7 anchor itself resolves |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No source-page edit, code or copy change was made in this read.
