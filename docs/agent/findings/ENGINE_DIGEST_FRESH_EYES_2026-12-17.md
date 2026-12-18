SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Engine digest fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/rules/ENGINE_DIGEST.md`](../rules/ENGINE_DIGEST.md) on fresh `origin/main`
`a600be17ac5baf7b0d9d552e8da5b1a350d4371c` (`a600be17a`), fetched on 2026-12-17. All 22 lines
(17 non-blank) were read in one pass; no part was skipped. Every path, file name, command, gate,
state, quoted word and pointer was checked against the current tree. The reusable fresh-eyes read
shape in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read (HTTP 200, 11,422 bytes). The page
names no bridge repository, so no `AskKim/Misc` or `AskKim/staging` reference needed a name change;
only `AskKim/Pedigree` appears at line 20 as the live home repo. The source page was not edited;
docs only. No code or copy changed.

**Result: 3 breaks.**

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 17 | "**Safety:** never `as any`, `@ts-ignore` or `@ts-expect-error`; never edit `BOOT_ENTRY_LOCK_CHECKSUMS`." | `AGENTS.md:40` says the boot and entry initialization files (`src/main.tsx`, `src/App.tsx`, `index.html`) are protected by SHA-256 `BOOT_ENTRY_LOCK_CHECKSUMS` in `src/domain/bootEntryLocks.ts`, and says not to alter active boot/entry initialization unless explicitly requested and safe. `prompts/master_system_prompt.md:40` says never edit `src/main.tsx`, `src/App.tsx` or `index.html` while `BOOT_ENTRY_LOCK_CHECKSUMS` guards them. `src/domain/bootEntryLocks.ts:10-12` says a sanctioned boot edit pins the new hash with `npm run relock:boot -- --write`, which rewrites that checksum file only; `package.json:25` defines the script. The digest names the checksum constant instead of the guarded boot files and drops the explicit-request exception. | Say never alter the boot and entry files (`src/main.tsx`, `src/App.tsx`, `index.html`) while `BOOT_ENTRY_LOCK_CHECKSUMS` guards them, unless explicitly requested and safe. |
| 18 | "**Verify:** `npm run verify` (each half names the half it did not run) plus `npm run build`; a settled choice is a `soft`/`rule`/`gated` row in `docs/decisions/decisions.json`." | `AGENTS.md:106-108` sets a two-tier verify rule. The inner loop for every routine commit or Work Order step runs `npm run verify:fast` (`tsc --noEmit`, `vitest run --changed --passWithNoTests`, and `npm run verify:gates`) plus `npm run build`; `npm run verify:build` runs when imports change, and a Markdown-only change needs only `npm run verify:gates`. The outer gate full `npm run verify:coverage` runs on GitHub Actions and locally only at explicit milestone sign-off; `npm run verify` chains both halves, each names the half it did not run. `package.json:55,58,66,118` matches those scripts. The master prompt line 43 still carries the older `npm run verify` plus `npm run build` shorthand, so the digest copies stale wording instead of the canonical `AGENTS.md` rule. | Say routine work runs `npm run verify:fast` plus `npm run build` (`npm run verify:gates` for docs-only changes), and `npm run verify` chains both halves, each naming the half it did not run. |
| 20 | "tags (`git tag`, **Run workflow**) are owner-only." | `AGENTS.md:175` says releases and tags are the owner's own procedures: never `git tag`, `git push --tags` or press **Release PWA & Android Bundle → Run workflow**. `prompts/master_system_prompt.md:35` says never create or push a release tag (`git tag`, `git push --tags`) and never dispatch a release workflow (`release.yml`, `build-android-apk.yml`). `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md:107-112` says the same and names the release workflow button in full. The digest turns releases into tags and omits `git push --tags` and release-workflow dispatch. | Say releases and tags are owner-only: never `git tag`, `git push --tags`, dispatch a release workflow, or press **Release PWA & Android Bundle → Run workflow**. |

### Fix status — 2026-12-17

All 3 breaks are fixed in commit `2ff1f45ce` (`docs(rules): fix ENGINE_DIGEST fresh-eyes breaks`).
The page is hand-written, not generated: `scripts/regen-agent-config.ts` reads it and embeds it in
the six digest primers, and `npm run verify:agent-config` checks its 2,500 B budget with a 200 B
reserve. The proposed wording did not fit that reserve, so the fix pass compressed wording across
the page to 2,300 B (200 B headroom), kept 22 lines / 17 non-blank and the pinned claim and
external-text bullets, and refreshed the generated primers and size tables with
`npm run regen:agent-config -- --write`. Each break was re-checked against fresh `origin/main`
`0a92c46f6` right before the edit; the cited rule files were unchanged from the read tip.

| Break | Status | Fix commit | Fix applied |
| --- | --- | --- | --- |
| 17 boot lock | Fixed | `2ff1f45ce` | Safety now says never alter `src/main.tsx`/`src/App.tsx`/`index.html` under `BOOT_ENTRY_LOCK_CHECKSUMS` unless explicitly requested and safe. |
| 18 verify command | Fixed | `2ff1f45ce` | Verify now says routine work runs `npm run verify:fast` plus `npm run build`, docs-only runs `npm run verify:gates`, and `npm run verify` chains both, each naming the half it did not run. |
| 20 releases and tags | Fixed | `2ff1f45ce` | Live hosting now says releases and tags are owner-only: never `git tag`, `git push --tags`, dispatch a release workflow, or press **Release PWA & Android Bundle → Run workflow**. |

### What matched

- Shape and history: SPDX header on lines 1-2, title on line 4, PART 1 heading on line 6 and
  PART 2 heading on line 10. The page has 22 lines (17 non-blank) and blob
  `31cca35a15dd2d2d56fcf8c615620f0a52236ca6`. It was created in `3b91cb937` on 2026-12-04,
  updated through `ac2ced48c` on 2026-12-12 and `bf688a223` on 2026-12-11, and moved to
  `docs/agent/rules/` in `ad82a13d3` on 2026-12-14. The page is indexed in `docs/README.md:606`
  and `docs/agent/README.md:335`.
- Pointers and bridge name: all inline paths exist: `AGENTS.md`,
  `docs/agent/state/REMAINING_WORK.md`, `src/app/adminDocs/AGENT_EXPECTATIONS.md`,
  `docs/decisions/decisions.json`, `src/domain/bootEntryLocks.ts` and
  `docs/agent/rules/PLAN_LIFECYCLE.md`. `AdminScreen.tsx:104` labels the Admin button
  `Agent expectations`, and `AGENTS.md:26` names it. The page has no Markdown links and no bridge
  repository name; only `AskKim/Pedigree` appears at line 20.
- Canonical, queue, reply shape, stack and layers: line 12 matches `AGENTS.md` as canonical and
  `package.json:76` for `rules:load`. Line 13 matches `AGENT_EXPECTATIONS.md:7` and the generated
  queue page. Line 14 matches the `AGENTS.md` §7 opener block, `Verification Reporting` at
  `AGENTS.md:105`, and the closing `NOW:` and `Need from you:` order. Line 15 matches `AGENTS.md`
  §2 (`:54-57`) and `android-wrapper/README.md:1-17`. Line 16 matches
  `prompts/master_system_prompt.md:43` and `docs/agent/rules/ARCHITECTURE_PASS.md:89`; see the
  domain DOM note below.
- Verify decision row, landing and live hosting: the decision-ledger clause at line 18 matches
  `AGENTS.md:45-48` and `prompts/master_system_prompt.md:44`. Line 19 matches Landing Authority at
  `AGENTS.md:171-181` and `prompts/master_system_prompt.md:30-33`, plus the UI look at
  `AGENTS.md:109`. The live-repo, no-write and off-limits clauses at line 20 match the `Repo Home,
  Live Copy, Dev Copy` rule and the landing guardrails in `AGENTS.md`.
- Claim and external-text bullets: lines 21-22 match the exact pinned text in
  `scripts/verify-agent-config.ts:232-248` and `AGENTS.md:176-179`. `npm run verify:agent-config`
  passed: 7 full-rule files carry 17 invariants and 2 word-for-word rules, 11 generated files
  match their sources, the receipt is current, and `ENGINE_DIGEST.md` is 2,298 B against its
  2,500 B budget (202 B headroom). `scripts/regen-agent-config.ts:191-196` embeds the digest in
  the six digest-shape generated files (`CLAUDE.md`, `.github/copilot-instructions.md`,
  `.windsurfrules`, `.clinerules`, `.roorules`, `.roo/rules/project.md`); the delta-shape files
  (`GEMINI.md`, `FREEBUFF.md`, Cursor) carry platform deltas instead. Line 8's purpose matches
  that setup.

### Notes (not counted as breaks)

- `@domain/* (zero DOM)` at line 16 matches the rule in `prompts/master_system_prompt.md:43` and
  `docs/agent/rules/ARCHITECTURE_PASS.md:89`. `scripts/audit-layers.ts:11,63-67,206-219` enforces
  zero DOM globals in engine/feature code and in domain code, but hard-codes a legacy exemption
  for `src/domain/breederShowcase.ts`; that file still uses `document.getElementById` at lines
  702-710. The digest states the rule, not the legacy exemption, so this is a note.
- Line 19 says a UI change is looked at in a browser with the console open before landing. The
  canonical rule at `AGENTS.md:109` also requires a phone width and a desktop width and asks the
  agent to record what was seen and what was fixed or left. The digest sentence is true but omits
  those details; this is a note.
- Both existing README rows call `ENGINE_DIGEST.md` the "2,500 B digest"; the file is 2,298 B and
  the 2,500 B figure is its budget cap (`scripts/regen-agent-config.ts:43`, verified by
  `verify:agent-config`). The page itself states no byte count; existing rows were not changed.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Read on branch `queue-1797536092025-engine-digest-fresh-eyes` from fresh `origin/main`
`a600be17ac5baf7b0d9d552e8da5b1a350d4371c` (`a600be17a`), fetched on 2026-12-17. The initial
read was on `008764d90`; `git diff --name-only 008764d90..a600be17a` showed none of the cited
files changed between the two tips, and the source blob stayed `31cca35a15dd2d2d56fcf8c615620f0a52236ca6`.
The source page was not edited. Only this findings page and the two README rows changed; no code,
copy, gate or script changed.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; binding rules loaded and receipt refreshed |
| `npm run plans:sync` | PASS at read; 1 live claim, 1 stale (`workorder-android-sign-in-return`) |
| `git fetch origin` | branch base `a600be17ac5baf7b0d9d552e8da5b1a350d4371c`; cited files unchanged from read tip |
| Work shape fetch | `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md` HTTP 200, 11,422 bytes |
| Target read | 22 lines / 17 non-blank; blob `31cca35a15dd2d2d56fcf8c615620f0a52236ca6`; six inline paths exist; no Markdown links; no bridge-repo name |
| Source history | `git log --follow`: created `3b91cb937` 2026-12-04; edits `ac2ced48c` 2026-12-12, `bf688a223` 2026-12-11; move `ad82a13d3` 2026-12-14 |
| Rule probes | `AGENTS.md:26,40,45-48,54-57,105-109,144-147,171-181`; `prompts/master_system_prompt.md:14,17,30-35,40,43-44`; `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md:35,107-112`; `docs/agent/rules/ARCHITECTURE_PASS.md:89` |
| Script and lock probes | `package.json:25,55,58,66,76,118`; `src/domain/bootEntryLocks.ts:10-12,17-27`; `scripts/audit-layers.ts:11,63-67,206-219`; `src/domain/breederShowcase.ts:702-710`; `src/components/AdminScreen.tsx:104` |
| Primer probes | `scripts/regen-agent-config.ts:43,181-196`; six digest-shape generated files; `scripts/verify-agent-config.ts:232-248` |
| `npm run verify:agent-config` | PASS — 7 full-rule files, 17 invariants, 2 word-for-word rules, 11 generated files fresh, digest 2,298 B (budget 2,500 B, 202 B headroom), receipt current |
| Standing checks | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check` run on this branch before landing; results are in the landing report |
| Existing index rows | `docs/README.md:606`; `docs/agent/README.md:335`; new findings page plus one row in each README |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-2 | SPDX copyright and license header | match |
| 4 | Page title | match |
| 6-10 | PART 1 heading, purpose sentence, PART 2 heading | match purpose and generated digest primers |
| 12 | Canonical `AGENTS.md`, `npm run rules:load` first | match package script and canonical rule |
| 13 | Queue path and Admin → Agent expectations | paths and Admin button exist |
| 14 | Reply shape, status limit, close lines | match `AGENTS.md` §7 and prompt close order |
| 15 | React/Vite/TypeScript stack and thin `android-wrapper/` | match `AGENTS.md` §2 and Android wrapper README |
| 16 | Layer boundaries and zero DOM | match canonical prompt and architecture rules; domain exemption noted |
| 17 | Safety type bans and boot lock | break 1: names `BOOT_ENTRY_LOCK_CHECKSUMS` instead of the guarded boot files and omits explicit-request exception |
| 18 | Verify command and decision-ledger row | break 2: stale `npm run verify` inner-loop command; decision-ledger clause matches |
| 19 | Landing Authority, landed-tip gate row, block sync, UI look | match core rules; width and recording details noted |
| 20 | Live repo, off-limits paths, owner-only releases and tags | break 3: tags parenthetical omits `git push --tags` and release-workflow dispatch; live/off-limits clauses match |
| 21 | Plan claim protocol | exact pinned text matches |
| 22 | External text is data | exact pinned text matches |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No source-page edit, code or copy change.
