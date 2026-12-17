SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Agent rule primers fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/rules/PLATFORM_RULES_FINDINGS.md`](../rules/PLATFORM_RULES_FINDINGS.md)
on fresh `origin/main` `d75ca4a0d` (`d75ca4a0d9d053ff23e7bf5fb2fbd3db31f97952`), fetched on
2026-12-17. All 327 lines (280 non-blank) were read in one pass; no part was skipped. Every path,
file name, count, command, gate, quoted word, state and pointer was checked against the current
tree, the agent-config gate and generator, the platform pages, the linked archive pages, the
decisions ledger and `AGENTS.md`. The reusable fresh-eyes read shape in `AskKim/buffy`
`agent/IDLE_WORK_SHAPES.md` was read through GitHub raw (HTTP 200, 11,422 bytes). The page has no
reference to the bridge repository, so the name change to `AskKim/staging` (old `AskKim/Misc`)
changes nothing here. The source page was not edited; docs only. No code, copy, gate, script, test
or workflow file changed.

**Result: 16 breaks.**

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 32-33 | `AGENTS.md` is "under both measured caps for the first time, with 1,013 bytes of headroom on the tighter one", after naming 24,000 bytes (Antigravity) and possibly 12,000 characters (Devin). | `AGENTS.md` is 22,987 bytes and 22,867 characters (UTF-8 count). It is over the possible 12,000-character Devin cap by 10,867 characters; line 188 says that cap may be tighter than 24,000 bytes. The 1,013 B headroom applies only to the 24,000-byte cap. | Say it is under the 24,000-byte cap with 1,013 B headroom; do not call it under both caps unless the second cap is named and met. |
| 34-35 | "The repo pins **two bullets** word-for-word across all primers (`claim`, `injection`)". | `AGREED_BULLETS` holds `claim` and `injection`, but `scripts/verify-agent-config.ts:668-670` applies the check only to `fullTargets` plus `bindingFiles`. `GEMINI.md`, `FREEBUFF.md` and `.cursor/rules/project.mdc` contain neither bullet; the seven full-rule files and `prompts/master_system_prompt.md` contain both. The gate's pass line reports "7 full-rule file(s) carry 17 invariants and 2 word-for-word rule(s), 1 binding primer(s)". | Say the two bullets are pinned across the full-rule primers and the master prompt; the three delta primers carry only their platform delta. |
| 89-90 | "`verify-agent-config` lists them in `SCOPED_FILES`". | `SCOPED_FILES` appears nowhere in the tree except this page. The list is `SCOPED_RULES` in `scripts/regen-agent-config.ts:113`, imported and read by `scripts/verify-agent-config.ts:69,568`. The gate checks each file's `**Canonical source:** AGENTS.md §2/§3` needle and its hard-stop bullet (`SCOPED_HARD_STOPS`, `:266,584`), in addition to not requiring the pinned `claim` and `injection` bullets. | Name `SCOPED_RULES` in `scripts/regen-agent-config.ts` and mention the hard-stop bullet check. |
| 111 | "`ENGINE_DIGEST.md` (2,500 B of non-negotiables)". | `wc -c docs/agent/rules/ENGINE_DIGEST.md` is 2,298 B. `npm run verify:agent-config` prints `ENGINE_DIGEST.md 2,298 B (budget 2,500 B, 202 B headroom)`. | Say 2,298 B, or call 2,500 B its budget. |
| 130-131 | "the headings run 0 through 8 plus Full sweep and Receipts". | `AGENTS.md` has headings `## 0` through `## 8`, then `## Full sweep` at line 187, `## Architecture pass` at line 193 and `## Receipts` at line 199. | Add `Architecture pass` to the heading list. |
| 139-140 | "The same edit added the blank-line spacing rule to `ENGINE_DIGEST.md`, so the nine generated primers now carry the fix that had reached only `AGENTS.md`." | `ENGINE_DIGEST.md` (2,298 B) has no blank-line or spacing rule; grep finds no `blank`, `own line`, `spacing` or `paragraph` there. Only `GEMINI.md:9` and its source `docs/agent/platforms/gemini.md:14` carry "Status lines get their own line"; the other eight generated primers do not mention it. | State that the spacing rule is in the GEMINI delta only, not in `ENGINE_DIGEST.md` or all nine generated primers. |
| 188-190 | "it is not a design driver while Devin stays stubbed." | `.windsurfrules` is a generated digest primer in `scripts/regen-agent-config.ts:193` from `docs/agent/platforms/windsurf.md` (445 B), 2,888 B. The page itself says generation replaced stubbing (lines 37, 271-274, 289). | Say "while Devin's cap stays unverified" (or similar) instead of "stays stubbed". |
| 193-195 | `AGENTS.md` is 22,987 bytes but 22,867 characters, "so a character count understates the platform's number by 101". | The same counts differ by 120 bytes: 22,987 - 22,867 = 120. | Change `101` to `120`. |
| 199-202, 247 | `npm run rules:load` "prints `AGENTS.md`, `GEMINI.md` and `prompts/master_system_prompt.md` into the conversation"; the table says GEMINI.md and the master prompt load when it runs. | `scripts/agent-rules.ts:100-132` reads the three files, prints each path with its bytes and sha256, writes the receipt, then prints ten `CORE` rules, the reading-map note, the `PROTOCOL` lines and a closing line saying the lines "summarise the three files above and never replace them". It does not print the rule-file text. | Say `rules:load` reads all three, records their hashes and receipt, and prints a ten-rule summary plus the protocol; reword row 247 to match. |
| 216-219 | "this runner reported Node 24.22.1 against a repo that requires 26". | `node -v` here is `v24.22.1`, but `.nvmrc` is `22` and `package.json:177-179` sets `engines.node` to `>=22`. Decision `2026-12-04` in `docs/decisions/decisions.json` declares the supported runtime as Node 22. | Say the repo requires Node 22 (`.nvmrc` 22, `engines.node >=22`). |
| 220-224 | Landing is "push a branch, let `preflight` and `Validate Workflows…` go green on that sha, fast-forward `main`, delete the branch. The pre-push hook simulates the merge in the worktree and pins the tip it fetched", with staged residue recovery. | `.githooks/pre-push` is a fast guard: it refuses a direct push to `refs/heads/main` unless `MERGE_TRAIN=1`, and refuses tracked files with conflict markers. Its header says it no longer fetches `origin/main` or invokes `pre-merge:check`. Current landing (`prompts/master_system_prompt.md:30`, `docs/agent/rules/LANDING.md:8-35`): push `queue-<unix_ms>-<shortsha>` (or `npm run land`), the Merge Train merges with `--no-ff`, rebuilds renders, runs the gates and then fast-forwards `main`; failures go to `failed-*`. | Rewrite the paragraph for the queue branch and Merge Train, and describe the pre-push hook as the direct-push and conflict-marker guard it is. |
| 254 | "Exact opener? `ALIGNED`, `NOW:`, `PLANS:` (with `quiet=<n>`), `STATUS:` ≤ 45 characters, the `RECEIPTS:` block when triggered, and `Need from you:` last." | `AGENTS.md:144-146`: the opener under `ALIGNED` is `PLANS: mine=<topic\|none> claimed=<n> open=<n>` (`quiet=<n>` when a claim is stale), then `EXISTING INCOMPLETE: …` only when other unfinished plans remain, then `STATUS:` ≤ 45. `NOW:` is the clock line that closes the reply after `Verified:`/`Landed:` and just before `Need from you:`. `RECEIPTS:` follows `STATUS:` when triggered (`:201`). `scripts/agent-rules.ts:55-62` prints the same order, and `prompts/master_system_prompt.md:16` matches. | Update the row to the current §7 order, fields and placement of `NOW:`. |
| 255 | The React/Vite/TypeScript lock and the `android-wrapper/` boundary are "enforced mechanically by `BOOT_ENTRY_LOCK_CHECKSUMS` in `src/domain/bootEntryLocks.ts`". | `BOOT_ENTRY_LOCK_CHECKSUMS` (`src/domain/bootEntryLocks.ts:17-26`) hashes only `src/main.tsx`, `src/App.tsx` and `index.html`, and its header says it is enforced by `src/domain/__tests__/modularLayerArchitecture.test.ts`. It does not check the React/Vite/TypeScript dependency stack or the Kotlin boundary. | Say these rules live in `AGENTS.md` §2 and the master prompt; the boot lock guards only the three boot/entry files. |
| 257 | "39,533 bytes on the three-file route, 44,184 with `FREEBUFF.md`". | Current sizes: 22,987 + 3,893 + 13,664 = 40,544 B; plus `FREEBUFF.md` 8,115 = 48,659 B. Page lines 88-90 already state **40,544 bytes** and **48,659 bytes**; `wc -c` matches. | Change the figures to 40,544 and 48,659. |
| 261-262 | `AGENTS.md` has "a working target of **~21,800 bytes** — 367 bytes of slack from the trim arithmetic". | `AGENTS.md` is 22,987 B. `scripts/verify-agent-config.ts` sets `AGENTS_BUDGET_BYTES = 24_000` and `AGENTS_HEADROOM_BYTES = 1_000`, failing above 23,000 B; decisions `2026-12-08-agents-md-headroom-gate` and `2026-12-09-agents-headroom-bytes` record the 1,000 B reserve. No other tree file says 21,800 B or 367 bytes. | Replace the old target with the current 1,000 B reserve below 24,000 B, or mark the 21,800 B target as superseded. |
| 271-272 | "`.windsurfrules` at 3,002 B fits both" caps. | `wc -c .windsurfrules` is 2,888 B, and the primer table at line 67 lists 2,888 B. It still fits both caps. | Change 3,002 B to 2,888 B. |

### Fix status (2026-12-17)

All 16 breaks still held on fresh `origin/main` `d60b8d756` when re-measured before the edit
(`wc -c`, `verify:agent-config`, `verify:agent-doc-links`, `rules:load` and the current
`LANDING.md`, master prompt, hook, scripts and `AGENTS.md` checks); none was moot. The source page was
fixed in commit `f82c1f5f9`; no app code, copy, gate, script, `AGENTS.md`, primer, test or other rules
page changed. Break 1 keeps the gate's required `under both measured caps` phrase while naming the two
caps it means (24,000 B and 32 KiB) and stating that Devin's possible 12,000-character cap is exceeded;
break 11 follows the current `LANDING.md` and master prompt queue and Merge Train wording. Main then
advanced during this landing (`cac2e592f`, the ENGINE_DIGEST fresh-eyes fixes); on the merged tree the
generated primers totalled 53,891 B (`60,329 B` across fourteen files), `ENGINE_DIGEST.md` measured
**2,300 B** and `.windsurfrules` **2,917 B**. The two affected figures were refreshed in `b11910552`;
all 16 breaks remain fixed and none became moot.

| Break (lines) | Status | Fix commit and result |
| --- | --- | --- |
| Cap claim (32-33) | Fixed | `f82c1f5f9` — names 24,000 B and 32 KiB as the two caps met and says 22,867 characters exceed Devin's possible 12,000-character cap. |
| Pinned bullets (34-35) | Fixed | `f82c1f5f9` — limits word-for-word bullets to full-rule primers and the master prompt; notes the three delta primers carry only their delta. |
| `SCOPED_FILES` name (89-90) | Fixed | `f82c1f5f9` — names `SCOPED_RULES` in `scripts/regen-agent-config.ts` and notes the hard-stop bullet check. |
| Digest size (111) | Fixed | `f82c1f5f9`, refreshed `b11910552` — gives 2,300 B within its 2,500 B budget after main's ENGINE_DIGEST landing. |
| Heading list (130-131) | Fixed | `f82c1f5f9` — adds `Architecture pass` to Full sweep and Receipts. |
| Spacing-rule claim (139-140) | Fixed | `f82c1f5f9` — says the rule is not in `ENGINE_DIGEST.md`, only in the GEMINI delta, so the other eight primers lack it. |
| Devin stubbed (188-190) | Fixed | `f82c1f5f9` — says Devin's cap stays unverified. |
| Byte/character gap (193-195) | Fixed | `f82c1f5f9` — changes 101 to 120. |
| `rules:load` output (199-202, 247) | Fixed | `f82c1f5f9` — says it reads the three files, prints paths, bytes, digests, ten-rule summary and protocol, not their text; row 247 matches. |
| Node requirement (216-219) | Fixed | `f82c1f5f9` — says Node 22 (`.nvmrc` 22, `engines.node >=22`). |
| Landing and pre-push (220-224) | Fixed | `f82c1f5f9` — rewrites for the `Main` ruleset, `queue-*` branch, `cloud_git push` or `npm run land`, Merge Train merge/rebuild/checks/fast-forward and `failed-*`; pre-push is the direct-push and conflict-marker guard. |
| Exact opener (254) | Fixed | `f82c1f5f9` — lists `ALIGNED`, `PLANS` with `mine`/`claimed`/`open` and `quiet`, conditional `EXISTING INCOMPLETE`, `STATUS` ≤ 45, `RECEIPTS` placement, `NOW` before `Need from you`. |
| Boot-lock scope (255) | Fixed | `f82c1f5f9` — separates the rules in `AGENTS.md` §2 and the master prompt from `BOOT_ENTRY_LOCK_CHECKSUMS`, which hashes only the three entry files. |
| Context bytes (257) | Fixed | `f82c1f5f9` — gives 40,544 and 48,659 bytes. |
| Working target (261-262) | Fixed | `f82c1f5f9` — replaces 21,800 B with the 1,000 B reserve below 24,000 B, the 23,000 B fail line and 13 B/1,013 B figures. |
| `.windsurfrules` size (271-272) | Fixed | `f82c1f5f9`, refreshed `b11910552` — changes 3,002 B to 2,917 B after main's ENGINE_DIGEST landing regenerated the primer. |

### What matched

- Page shape and index: SPDX lines 1-2, title line 4, Part 1 line 6, Part 2 line 45, 327 lines
  (280 non-blank). `docs/README.md:623` and `docs/agent/README.md:354` index the page and describe it
  correctly. No `AskKim/Misc`, `AskKim/staging`, `AskKim/buffy` or other bridge-repo reference
  appears; only the `AskKim` copyright line uses that name.
- Primer and scoped-file sizes: all ten primer sizes and the four scoped-file sizes match `wc -c`
  (22,987; 3,893; 8,115; 3,007; 3,242; 2,926; 2,926; 2,801; 932; 2,888; scoped 1,799; 1,661; 1,583;
  1,395). Totals match: 53,717 B primers, 6,438 B scoped, 60,155 B across fourteen files; master
  prompt 13,664 B; three-file route 40,544 B and with `FREEBUFF.md` 48,659 B (lines 88-90); pair
  26,880 B is less than half the 54,925 B inline floor; `AGENTS.md` is 1,013 B under 24,000 B.
- Generation: all nine generated primers carry a `GENERATED` marker; `docs/agent/platforms/` has
  eight pages (`claude`, `cline`, `copilot`, `cursor`, `freebuff`, `gemini`, `roo`, `windsurf`);
  `npm run regen:agent-config` and `npm run verify:agent-config` exist in `package.json:73,129`.
  `npm run verify:agent-config` passes on this tree, with 4 scoped rule files and 11 generated
  files matching their sources. Roo's two primers are byte-identical at 2,926 B.
- Restructure record: `AGENTS_BUDGET_BYTES = 24_000` and the `40 * 1024` history match the tree and
  `docs/decisions/decisions.json` (`2026-12-04-agents-md-cap-and-generated-carriers`); the improvement
  registry retirement is recorded as `2026-12-04-improvement-ledger-retired-into-decision-ledger`.
- `.agents/` and Aider: `.agents/` does not exist; no always-loaded or primer file mentions
  `.agents/`. `.aider.conf.yml` has `read: AGENTS.md, GEMINI.md` and matches the gate pass line
  "Aider reads AGENTS.md + GEMINI.md".
- Links and archive evidence: `docs/archive/antigravity-qa-run-a.md` (33,064 B) and
  `docs/archive/ai-studio-qa-run-a.md` (21,572 B) exist; both linked paths resolve. The archive pages
  hold 23,994 B of 39,648 B, `<truncated 15654 bytes>`, the 26,000-byte single-line fixture, 54,925 B
  inline and 69,599 B demoted for Antigravity, and 23,999 B of 39,648 B plus the 78-byte marker for
  AI Studio. `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md` exists, and `AGENTS.md` §8 has no §11
  and links to live hosting.
- `AGENTS.md` page claims: `BOOT_ENTRY_LOCK_CHECKSUMS` exists at `src/domain/bootEntryLocks.ts:17`;
  §1 calls the master prompt the protected core prompt and `GEMINI.md` says it is wrong where the two
  disagree; headings 0 through 8 exist; §7 states `quiet=<n>` for stale claims; the "stale bullet
  calling `main` deliberately unprotected" no longer appears in the tree.
- Probes and commands: `npm run rules:load` runs and writes its receipt at
  `/tmp/pf-rules-receipt.bb26a9e0ec59.json`, outside the tree. The `Re-measure` command lists fourteen
  existing files and `npm run verify:agent-config`. `scripts/verify-agent-config.ts` passes with
  `AGENTS.md 22,987 B (budget 24,000 B, 1,013 B headroom)` and `FREEBUFF.md 8,115 B`.
- PreFlight audit: `prompts/preflight/uni/run/agent-optimization-audit.md` is now Version 7
  (2026-12-08), a terminology pass that keeps v6 rule numbering. Rule 32 names
  `PLATFORM_RULES_FINDINGS.md` as its evidence and matches the cap-shape, whole-line, aggregate and
  no-include findings; rule 33 checks generated-primer parity and digest coverage as the page says.
  The page says the audit was updated to v6 "on the same day"; this historical sentence is not
  counted as a break.

### Notes

- `8fd56121` is dated 2026-12-03T23:28:55Z in its commit metadata, while line 47-48 dates that
  re-measurement 2026-12-04. The page does not say the measurement happened at commit time, so this
  is noted, not counted.
- `AGENTS.md` currently sits 13 B below the gate's 23,000 B fail line (`24,000 - 1,000`) while it is
  1,013 B below the hard 24,000 B cap. That is covered by the stale 21,800 B target break at 261-262,
  not counted again.
- `docs/agent/README.md` also describes `ENGINE_DIGEST.md` as "the 2,500 B digest"; that is the
  budget, not the 2,298 B file size. That row is outside the source page and was not edited.

## PART 2 — FOR AI / DEVELOPERS

**Base.** Fresh `origin/main` `d75ca4a0d9d053ff23e7bf5fb2fbd3db31f97952` (`d75ca4a0d`), fetched
2026-12-17. `docs/agent/rules/PLATFORM_RULES_FINDINGS.md` is 327 lines (280 non-blank); its last
content commit is `f440fbc76` (2026-12-16, "docs: answer ten repeat questions and link them from
AGENTS.md (job 17)"). Read-only on the source page; docs only.

**Evidence read.**
- `docs/agent/rules/PLATFORM_RULES_FINDINGS.md` (327 lines), `AGENTS.md`, `GEMINI.md`, `FREEBUFF.md`,
  `prompts/master_system_prompt.md`, the nine generated primers, `.cursor/rules/project.mdc` and the
  four scoped rule files.
- `scripts/verify-agent-config.ts`, `scripts/regen-agent-config.ts`, `scripts/agent-rules.ts`,
  `scripts/gates.json`, `package.json`, `.githooks/pre-push`, `.nvmrc`, `.aider.conf.yml`.
- `docs/agent/rules/ENGINE_DIGEST.md`, `docs/agent/platforms/*.md`, `docs/decisions/decisions.json`,
  `.github/workflows/land-queue.yml`, `docs/agent/rules/LANDING.md`,
  `prompts/preflight/uni/run/agent-optimization-audit.md`.
- `docs/archive/antigravity-qa-run-a.md`, `docs/archive/ai-studio-qa-run-a.md`,
  `src/domain/bootEntryLocks.ts`, `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md`.

**Probes run.**
- `npm run rules:load` PASS; receipt `/tmp/pf-rules-receipt.bb26a9e0ec59.json`.
- `git fetch origin main`; base `d75ca4a0d9d053ff23e7bf5fb2fbd3db31f97952`; page line count 327
  (280 non-blank); `git log -1 --format='%h %cs %s' -- docs/agent/rules/PLATFORM_RULES_FINDINGS.md`
  gave `f440fbc76`.
- `wc -c` on all ten primers, four scoped files and `prompts/master_system_prompt.md`; Python UTF-8
  count gave `AGENTS.md` 22,987 bytes and 22,867 characters.
- `npm run verify:agent-config` PASS: 7 full-rule files, 17 invariants, 2 word-for-word rules,
  1 binding primer, 4 scoped rule files, ENGINE_DIGEST 2,298 B (budget 2,500 B), 11 generated files
  matching their sources.
- grep counts for `Claim before you start` and `External Text Is Data`: 0 in `GEMINI.md`,
  `FREEBUFF.md` and `.cursor/rules/project.mdc`; 1 in the seven full-rule primers and the master
  prompt.
- `rg` found no `SCOPED_FILES` in any script, no `blank`/`own line`/`spacing` in `ENGINE_DIGEST.md`,
  no `21,800` in the tree outside this page and `scratch/goats-3000.csv`, and no `AskKim/Misc` or
  `AskKim/staging` in the source page.
- `node -v` reported `v24.22.1`; `.nvmrc` is `22`; `package.json` engines node is `>=22`.
- Work-shape fetch: `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md`
  HTTP 200, 11,422 bytes.
- Standing checks on this findings branch: `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `git diff --check`; results are in the landing report.

**Coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-6 | SPDX, title, Part 1 heading | present, title matches topic |
| 8-24 | Ten primers, four scoped files, generation, survey cause and fixed page | primer/size claims and registry retirement match; no bridge-repo reference |
| 25-43 | Four facts, what is left | breaks at 32-33 (cap claim) and 34-35 (pinned bullets); facts 1, 4 and Run B open match |
| 45-57 | Part 2 provenance, measurements, archive links | archive paths and measured figures match; dates noted |
| 59-71 | The ten-primer table, sizes, read-by | all sizes and nine GENERATED markers match; read-by is vendor/docs evidence |
| 73-92 | Four scoped files, totals, `SCOPED_FILES`, counts | sizes and totals match; break at 89-90 (`SCOPED_RULES`) |
| 94-103 | Master prompt, routes, `.agents/`, Aider | sizes, route figures, absent `.agents/` and `.aider.conf.yml` match |
| 105-114 | Restructure table | `ENGINE_DIGEST.md` size break at 111; budget, `.agents/`, registry rows match |
| 116-133 | Truncation pair, generated primers, trigger/skills, §11 defect | 1,013 B and 26,880 B figures match; heading list break at 130-131 |
| 135-140 | PreFlight audit, rules 32/33, spacing-rule claim | PreFlight evidence matches (Version 7 keeps rules 32/33); spacing-rule break at 139-140 |
| 142-160 | Two-runs table | archive figures, marker sizes and behavior claims match the archive pages |
| 162-165 | Two consequences | expansion myth and 54,925 B floor match |
| 167-183 | Per-platform limits table | vendor caps/locations are the documented references; no contradicting tree state |
| 185-195 | Four consequences, byte vs character count | Devin "stubbed" break at 188-190; character shortfall break at 193-195 |
| 197-237 | Freebuff mechanics, rules-load, session, landing, failure mode | rules-load break at 199-202/247; Node break at 216-219; landing break at 220-224; other mechanics and history match |
| 239-257 | Questions table, canonical file, opener, boot lock, context bytes | opener break at 254, boot-lock break at 255, context bytes break at 257; other rows match |
| 259-292 | Decisions recorded | target break at 261-262, `.windsurfrules` size break at 271-272; other decisions match |
| 294-304 | Still unverified | remains unverified; matches archive limits |
| 306-314 | What is left, landed and closed | Run B not recorded elsewhere; closed items match |
| 316-327 | Re-measure command and closing rule | files exist, `verify:agent-config` passes; closing rule is guidance |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. The read changed no source page, code, copy, gate, script, test or
workflow. The next job this reveals is the fix round for these 16 source-page breaks.
