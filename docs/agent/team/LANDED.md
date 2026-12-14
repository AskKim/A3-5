# A3-5 — Landed

## PART 1 — FOR HUMANS

Four of the five V3 fixes are in, and the test suite blocks a bad change now instead of letting it through.

Two things got fixed on the way that mattered more than they look: a restore used to bring deleted animals back to life, and nothing used to be able to stop a merge.

## PART 2 — FOR AI / DEVELOPERS

Newest first. A landing is proven by ancestry and by no `failed-*` branch, never by the commit id matching, because the train adds commits.

### 2026-12-14

- **this landing** — docs only, three durable records that were written in the chat box and never reached the tree. (1) `docs/agent/findings/ONE_OWNER_STORE.md` — Kim's hand reading of the store at 20,000 rows on the preview build `0477536f` (base `/A3-5/`, built 23:20, clean profile, desktop browser): Detonate wrote 23,501 rows in 9.0 s at heap 392 MB, the dashboard opened a 26,973-row workspace in 1 second, the species switch took about 1.2 s, and the herd list showed `17 of 20000`; before the rebuild the same payload froze the main thread, with no answer to a script probe at 45 s and none 45 s later. The page names the build, the base and the browser, says plainly it is desktop-only, and states that the `MEASURING.md` row is owed by whoever scripts it. (2) `docs/agent/findings/STALE_RECORD_COUNT_PROMPT.md` — the card that offered "(20000 prior records)" over an empty `sqlite_files` and OPFS, with the four steps to see it, the count's source (`context.sentinel?.animalCount` first, in `src/components/WipedStorageRecoveryModal.tsx:101`), the guard that exists (no marker, no prompt) and the one that does not; the owner row `defect-restore-prompt-stale-count` is still open at tier `soft`, so no gate fails, and the line is unchanged since `1345ef9c2` (2026-11-27). (3) `docs/agent/rules/WHAT_AN_ASSISTANT_CAN_DO.md` — the page that was retired by the docs sort and is restored: read the whole repo, commit files to a branch through the GitHub app, open the preview in a cloud browser and read or click it, and what none of the three buys; `OFF_HOURS.md` keeps the no-chat case and is not replaced. Rows added in `docs/README.md` and `docs/agent/README.md`. No code, gate, prompt, workflow, scorecard or budget changed.

- **`19dc334df`** — docs only: `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` gains one short section, "How we work together", in two plain paragraphs: the coffee-shop picture (teammates on a hard research project, banter and real work mixing, an urgent interruption is not rude) and the senior coding team as a position and not an analogy (say plainly, before you do it, when a request would break the app, the deploy or a keeper's record; bring a number with the command it came from; push back once with evidence, then follow Kim's call; name her mistake in chat before it becomes a commit). Culture, not a gate: no gate was added or moved, and no rules page a gate parses was touched. The wire entry for this landing is `casey`'s first, and `docs/agent/team/wire/INDEX.md` was rebuilt. Checked: `verify:agent-doc-links` PASS, `audit:docs -- --check` 0 findings, `verify:rule-duplication` PASS, `verify:gates` PASS, `verify:wire` and `verify:wire-index` PASS.

- **`aec300141`** — docs only: the new-agent start pages, sharpened by the five things a new teammate got wrong. `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` now carries five rules in short form with a pointer each: a fix is not an owner row (only a decision that is Kim's becomes a `hard` or `soft` row in `src/domain/humanAttentionRegister.ts`, proved by `npm run verify:human-register`); a claim is `claim`, `touch`, `release`, with `release` also when a limit stops the run; a decision row has a `level` and a separate `status`; a floor row closes on `main` plus a gate pass on the landed tip or a screen at a phone and a desktop width; a finding has one write-down home. The detail sits where it belongs — the row field table in `docs/AGENT_RULES_GENERATED_FILES.md`, the three claim commands in `docs/agent/rules/PLAN_LIFECYCLE.md`, how a floor row is proved in `docs/agent/state/FRIEND_READY_FLOOR.md`. Both start pages are kept, each with one job, and each now says in its first lines who it is for and which to read: `START_HERE.md` for a person at a terminal, `START_AS_A_NEW_ASSISTANT.md` for an AI agent. Checked: `verify:agent-doc-links` PASS (718 links, 215 fragments), `audit:docs -- --check` 0 findings over 2,221 files, `verify:rule-duplication` PASS (10 sources, 119 blocks), `verify:gates` PASS, `verify:decisions` PASS (83), `knowledge:write` wrote no change. No code, gate, ceiling or count changed.

- **this landing** — docs only: the hidden-boot allowlist caveat now reads the same in all three pages that name `scripts/hidden-boot-allowlist.json` — `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` (already), `docs/agent/rules/HIDE_MODULE.md` and the `npm run verify:hidden-boot` row of `scripts/README.md`: the file exists only when an exemption is needed, and `verify:hidden-boot` reads an absent file as no exemptions. The whole tree was searched for the path; those three pages are the only ones, and the record pages (`LANDED.md`, `wire/bo.md`) keep their own history line. No code, gate, ceiling or count changed.

- **landing `e5584b4af`** — docs only: `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` is back in line with the tree. Its reading list now names `wire/INDEX.md` with `WIRE_HOWTO.md` (and says `WIRE.md` is a signpost only, kept for the reader who does not know where to write), the ask line (`ASK.md`, `ask/INDEX.md`) and `CHANNEL.md`; it adds the memory-and-restore block — `MEMORY_MAP.md`, `memory-map/README.md`, `RESTORE_RETAINERS.md` and the steps that produce them — with the rule that a figure is quoted with the command and the base that produced it. The quarantine rule now matches `LANDING_WINDOW.md`, the wire and ask one-writer-per-file rule is stated, and `scripts/hidden-boot-allowlist.json` is named as a file that does not exist yet. Its `docs/README.md` row is current. No code, gate, ceiling or count changed.

- **this landing** — docs only: three artifact copies become repo pages, plus a new memory jogger. `docs/agent/team/RECAP_TEMPLATE.md` (the title line `Dev — Recap (YYYY-MM-DD)` and no Queue, the seven sections, and the tests a keeper can ask for), `docs/agent/rules/OFF_HOURS.md` (what still works when the hours are gone, and that the shared chat box is a channel, not a document), `docs/specs/LONG_WAY_OFF.md` (the soft list with its preconditions and the naming rule that "core" is the Mini/Express build) and `docs/agent/MEMORY_JOGGER.md` (ten one-line rules, each naming its long version). Rows added in `docs/README.md`, `docs/agent/README.md` and `docs/agent/team/README.md`. No code, gate, ceiling or count changed.

### 2026-12-13

- **`e69085dae`** — the pedigree draw cap: at most seven generations, with a visible line naming the cut and the ancestor count. 8-Gen with every branch expanded fell from 9,340 DOM nodes / 13.2 MB to 7,791 / 12.2 MB at 390 and 1280; inside the cap the screen is unchanged. `docs/agent/findings/MEMORY_MAP.md` records the numbers and corrects the restore claim (hub state, not a retained payload). Exports and backup content unchanged.

- **`84d2cf219`** — docs only: `docs/agent/findings/MEMORY_MAP.md`, the heap after first paint and after seven more steps on the keeper build (7.3 MB to 13.1 MB at 390), with the three consumers named, six reductions tagged, and the line that the reading is a browser heap and not a device reading. The data set and both scripts sit in `docs/agent/memory-map/`, outside `src/` and `dist/`. No code changed.

- **`ee585ee2b`** — docs only: `docs/agent/team/CROSS_TALK_FINDINGS.md` and `docs/agent/rules/PEDIGREE_EXPRESS_PLAN.md` exist and are listed; `AGENTS.md` §5.5 now names the core copy's five preconditions, the V5–V6 window and the go/no-go, says no measurement is fixed yet, and keeps "lean" (the AI Studio workaround) apart from the product. No gate, ceiling or count changed.

- **`dfd5fb0a2`** — the ARBA identity guard: `registrationNumber` and `grandChampionNumber` are proved to live in the core record (a test fails, naming the module and the field, if either is reached only from a hideable module), to survive the internal vault backup and the keeper's own `.JSON` export and restore, and to stay on the profile while `shows` and `e-legs` are hidden, with the record byte-identical. No ceiling, count or gate changed.

- **this landing** — the three keeper-walk defects: a kit is no longer offered as a breeding parent
  (`isAnimalNonAdult` in the parent candidates, with the test that would have caught it), the
  not-found page fits a phone and follows the base the build is served from, and the first-run device
  card leads with plain words while keeping its measured numbers under `Measured here`. Checked:
  `npx tsc --noEmit` clean; `verify:site-identity` and `verify:indexability` pass for a root build and
  a `/Pedigree/` build; `/tasks/` at 390 measures `innerWidth 390` / `scrollWidth 390`; the pickers
  list adults only; the card reads plainly at 390 and 1280. WIRE entry at `09:51 CST`.

- **`7923f44ff`** — the import summary card says where the records went, and the card's room was measured instead of moved: keeper 132 entries / 4,403 KiB of 4,488, dev preview 133 / 4,407 of 4,439. Seen at 390 and 1280 px with a file of two new animals, two duplicate ids and one unreadable row: no clipping, no sideways scroll, the workspace name reads `Willow Creek Rabbitry`. A `src/sw.ts` precache filter was tried and reverted; the wire entry records why. No ceiling, count or gate changed.

- **`ee8331ab6`** — this docs landing: the team folder catches up to the tip it is written against, and Kim's photo-tier ruling joins the decision ledger. Docs only, so no app change and no test change. Checked: `audit:docs` scanned 1,988 files with 0 findings, `verify:decisions` 80, `verify:knowledge-base` PASS, and the suite 6,970 passed, 3 skipped, 0 failed.

- **`eae902316`** — the dev preview build split: Admin is compiled on for the owner's preview build and off for a keeper build, with its own 4 KiB allowance in `scripts/chunk-budget.json`. Suite 6,973, 0 failed.

- **`c35b7d1c4`** — this landing: the team folder, five pages under `docs/agent/team/` and five rows in `docs/README.md`. Docs only, so no app change and no test change, and the suite count did not move. Checked: `audit:docs` scanned 1,985 files with 0 findings, `verify:gates` green, and the suite 6,959 passed, 3 skipped, 0 failed.

- **`1c6930794`** — `#33`: delete an animal that is in use, the backup reader fix, and the every-field round-trip check. Also a flake: the test released its promise before the reset port was called, so the write never resolved and a 1 s wait timed out under a different test name each run. Fixed in the test file only, proven with 20 runs of that file twice and three full suites. On the landed tip: 6,962 ran, 3 skipped, 0 failed.

- **`7ae47fc7a`** — `#36`: one suite run per pull request, and a red test now blocks a landing. `allow-red-tests` is owner-only and records the tests by name.

### 2026-12-12

- **`4a0e5a34`** — `#35`: the four V3 blockers. Suite 6,936, 0 failed.

- **`2e94a1b7`** — `#38`: six stale tests that had been red on `main` for days. Tip after the registry commit: `f014b9a57`.

### How a landing happens

1. The branch is on top of `main`.

2. `npm run land -- --dry-run`.

3. `npm run land`.

4. The new `main` tip is the proof. A `failed-*` branch is a quarantine: name the gate and stop. Never retry, force, or delete it.
