# `src/domain/improvements/` — Improvement Registry

`IMPROVEMENTS.md` is generated. Its entire content is a render of the entries in this folder, so
logging work means adding an entry here and regenerating — never editing the ledger.

## Files

| File | Holds |
| --- | --- |
| `entries/index.ts` | **Generated** by `npm run regen:entries` from the modules beside it, which are one entry per file; two chats adding entries touch disjoint files and never this list. |
| `entries/imp-<NNN>.ts` | One entry per file, exporting `IMP_<NNN>`. A new fix is a new module here, never an append to a legacy part. |
| `registry-part-01.ts` … `registry-part-04.ts` | Frozen legacy history (IMP-001 … IMP-068), in id order. Never append here. |
| `granularity.ts` | Advisory fold-in detection for the current ledger day: same-category working-file overlap, entries per day, and a shared working file with the same-topic entry of another category. Registry parts, ledgers and renders are not counted as shared work. `verify:improvements` prints it; it never fails a gate. |
| `topics.ts` | The ten threads the log is read by (`gate-chain`, `ledger-registry`, `plan-protocol`, …), each with its scope, plus the category fallback and the ledger's topic index. `resolveImprovementTopic` lives in `granularity.ts` and classifies an entry by its `topic`, then its working files, then its category. |
| `types.ts` | `ImprovementEntry`, `ImprovementInvariant`, `ImprovementCategory`, ledger-field types. Shared so part modules do not import the assembling registry (a type-only cycle is still a cycle to the analyser). |
| `rationales.ts` | Every invariant's explanation, keyed `${entryId}#${filePath}#${ordinalForThatFile}`. An invariant **must not carry `rationale` inline** (the budget caps inline rationale bytes at 0), and a key that resolves no invariant is a stale explanation the budget counts (`findDeadRationaleKeys`). Loaded only when explanations are displayed, so the registry chunk stays lean. |
| `registryBudget.ts` | The lid on the registry's own growth: `REGISTRY_FIELD_POLICY` classifies every `ImprovementEntry` field as eager/lazy/operational at compile time, and `evaluateRegistryBudget` compares the measured tree with the caps in `budget.json` (eager bytes, largest entry, ledger bytes, inline rationale, dead rationale keys). Growth is allowed per entry, never in bulk. `verify:improvements` enforces it; `--write-budget` is the only way a cap moves. |

`src/domain/improvementRegistry.ts` is still the public surface: it assembles the parts, evaluates
invariants, exports markdown/JSON, and owns `BOOT_ENTRY_LOCK_CHECKSUMS`.

## When a change deserves an entry

An entry exists so a reader can find out **why** something is the way it is. That is one entry per
outcome, not one per step:

- **A slice of a refactor is not an outcome.** Plan a multi-slice series as a single entry written
  when the series lands, with the slices named in `summary` and every file they touched in `files`.
- **Recorded budgets are a hard ceiling, never auto-raised.** `budget.json` records what the tree
  measured in the commit that changed it; no script in the generator or the `verify:*` pipeline writes
  it. When an artifact grows, shrink the artifact (prose belongs in `prose/`, rationales in
  `rationales.ts`) or make the change a deliberate, hand-edited ceiling move in its own commit.
- **Fold in, don't add an id.** If mid-series you find the series already logged, extend that entry's
  `files` and `invariants` and note the extension in its `summary` — it is `active` and unreleased, and
  a second id for the same files is what the advisory line below flags. Every entry also belongs to a
  topic (`topics.ts`); the newest active entry of that topic is the fold-in target even when the
  earlier work sits in another category, so a thread stays one entry instead of one id per slice.
  This paragraph is the canonical statement of the fold-in rule; `prompts/master_system_prompt.md` and
  `docs/AGENT_RULES_GENERATED_FILES.md` summarise it rather than defining it again.
- **A day of small fixes is one session entry.** `restorePlaybook` may be empty when nothing needs
  restoring; an invariant is only required where a check can actually be run from disk.
- **Advice, not a gate.** `verify:improvements` prints how many entries are dated today and names any
  that overlap an earlier entry of the same category. It never fails on them, and nothing here
  rewrites an existing entry: the ledger is append-only, so the control point is the entry about to
  be written.

## Logging a change

1. Reserve the id first: `npm run improvements:id -- claim` reads the local registry, `origin/main` (or the last fetch) and the existing claims, then writes `claims/IMP-NNN.json`. Push that claim file to `main` before writing the entry — a claim that lands first cannot be renumbered by the merge that follows, and `--fix-ids` will never hand its number to another module. If the claim push is rejected, fetch and rerun it. Then add `entries/imp-<NNN>.ts` exporting `IMP_<NNN>` with that claim's `claimToken` and run `npm run regen:entries` (part of `regen:ledgers`). Never edit `entries/index.ts` and never append to a legacy part. `npm run verify:entries` fails on a duplicate or out-of-order id; `npx tsx scripts/registry-entries.ts --fix-ids` renumbers and renames a colliding module.
2. Required fields: `id`, `title`, `category`, `source`, `summary`, `userIntent`, `files`,
   `invariants`, `restorePlaybook`.
3. Ledger fields (what makes a new entry render in the documented shape):
   `decidedOn: 'YYYY-MM-DD'` always; `status` only when not `active`; `supersededBy` when
   `superseded`; `rejected` when an alternative lost. The contract render writes the entry's
   `Id:` line so `IMP-NNN` stays grep-able even though the heading is the decision date.
   Set `topic` only when the default for the category would hide where the work belongs — the
   threads are listed in `topics.ts` and in the ledger's own `## Topics` section.
4. Each invariant names a `filePath` plus `requiredSubstrings` (and optional `forbiddenSubstrings`).
   Append new invariants at the **end** of an entry's list — a mid-list insert shifts rationale
   ordinals and fails `verify:improvements`.
5. Run `npm run regen:ledgers` (rewrites `IMPROVEMENTS.md` and `PROMPT_CHANGES.md`), then
   `npm run verify:improvements`.

## Rules

- **A new field is classified before it is written.** Adding a field to `ImprovementEntry` fails
  `tsc --noEmit` until it appears in `REGISTRY_FIELD_POLICY` (`registryBudget.ts`), and prose-scale
  fields must be `lazy` — `improvements/prose/`, `improvements/rationales.ts` — because a field that
  rides in every entry multiplies across 438 entries at once. The budget in `budget.json` lets one more
  entry through (3,200 B eager, 1,200 B ledger) and stops a field on all of them; move a cap only with
  `npm run verify:improvements -- --write-budget` in the commit that causes it.
- **Append, never renumber.** Ids and ledger headings are anchors; `docs/handoff-state.json` records
  the newest `CHANGELOG.md` heading, and existing entries are never rewritten. Ids need not be dense:
  when a merge already claimed the next number, take the one after it. `verify:improvements` fails on
  a reused id, a malformed one, or a run of more than ten unused numbers (`IMPROVEMENT_ID_MAX_SKIP`).
- **The ledger shows decisions.** A contract-shaped entry renders as its heading plus
  Why/Changed/Status, so the log stays readable as entries accumulate. Its invariants and restoration
  playbook stay in the registry and in the recovery bundle, and `verify:improvements` prints them for
  the entry a check fails on. Legacy entries keep their full block; they are never rewritten.
- **Every invariant is executable.** If `verify:improvements` cannot check it from disk, it is not an
  invariant — keep it in `summary` prose instead.
- **Guard the guard.** When you add a gate, register an invariant that requires the gate's command in
  `package.json` and its file in `scripts/`, so it cannot be quietly deleted later.
- **Rendered files merge by regeneration.** `IMPROVEMENTS.md`, `PROMPT_CHANGES.md` and `MODULES.md` are marked `merge=ours` in `.gitattributes`: a merge keeps the local render and `.githooks/post-merge` rebuilds it from the merged registry and sources, so a ledger is never hand-resolved. `npm run verify` still fails if that regeneration never ran.
- **Boot lock stays read-only.** `src/main.tsx`, `src/App.tsx` and `index.html` checksums live in
  `improvementRegistry.ts`; changing one needs explicit approval and a checksum update in the same
  change.
