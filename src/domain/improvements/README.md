# `src/domain/improvements/` — Improvement Registry

`IMPROVEMENTS.md` is generated. Its entire content is a render of the entries in this folder, so
logging work means adding an entry here and regenerating — never editing the ledger.

## Files

| File | Holds |
| --- | --- |
| `entries/index.ts` | **Generated** by `npm run regen:entries` from the modules beside it, which are one entry per file; two chats adding entries touch disjoint files and never this list. |
| `entries/imp-<NNN>.ts` | One entry per file, exporting `IMP_<NNN>`. A new fix is a new module here, never an append to a legacy part. |
| `registry-part-01.ts` … `registry-part-05.ts` | Frozen legacy history (IMP-001 … IMP-299), in id order. Never append here. |
| `types.ts` | `ImprovementEntry`, `ImprovementInvariant`, `ImprovementCategory`, ledger-field types. Shared so part modules do not import the assembling registry (a type-only cycle is still a cycle to the analyser). |
| `rationales.ts` | Prose for each invariant, keyed `${entryId}#${filePath}#${ordinalForThatFile}`. Loaded only when explanations are displayed, so the registry chunk stays lean. |

`src/domain/improvementRegistry.ts` is still the public surface: it assembles the parts, evaluates
invariants, exports markdown/JSON, and owns `BOOT_ENTRY_LOCK_CHECKSUMS`.

## Logging a change

1. Reserve the id first: `npm run improvements:id -- claim` reads the local registry, `origin/main` (or the last fetch) and the existing claims, then writes `claims/IMP-NNN.json`. Push that claim file to `main` before writing the entry — a claim that lands first cannot be renumbered by the merge that follows, and `--fix-ids` will never hand its number to another module. If the claim push is rejected, fetch and rerun it. Then add `entries/imp-<NNN>.ts` exporting `IMP_<NNN>` with that claim's `claimToken` and run `npm run regen:entries` (part of `regen:ledgers`). Never edit `entries/index.ts` and never append to a legacy part. `npm run verify:entries` fails on a duplicate or out-of-order id; `npx tsx scripts/registry-entries.ts --fix-ids` renumbers and renames a colliding module.
2. Required fields: `id`, `title`, `category`, `source`, `summary`, `userIntent`, `files`,
   `invariants`, `restorePlaybook`.
3. Ledger fields (what makes a new entry render in the documented shape):
   `decidedOn: 'YYYY-MM-DD'` always; `status` only when not `active`; `supersededBy` when
   `superseded`; `rejected` when an alternative lost; `commitSha` when the files already landed.
4. Each invariant names a `filePath` plus `requiredSubstrings` (and optional `forbiddenSubstrings`).
   Append new invariants at the **end** of an entry's list — a mid-list insert shifts rationale
   ordinals and fails `verify:improvements`.
5. Run `npm run regen:ledgers` (rewrites `IMPROVEMENTS.md` and `PROMPT_CHANGES.md`), then
   `npm run verify:improvements`.

## Rules

- **Append, never renumber.** Ids and ledger headings are anchors; `docs/handoff-state.json` records
  the newest `CHANGELOG.md` heading, and existing entries are never rewritten. Ids need not be dense:
  when a merge already claimed the next number, take the one after it. `verify:improvements` fails on
  a reused id, a malformed one, or a run of more than ten unused numbers (`IMPROVEMENT_ID_MAX_SKIP`).
- **Every invariant is executable.** If `verify:improvements` cannot check it from disk, it is not an
  invariant — keep it in `summary` prose instead.
- **Guard the guard.** When you add a gate, register an invariant that requires the gate's command in
  `package.json` and its file in `scripts/`, so it cannot be quietly deleted later.
- **Rendered files merge by regeneration.** `IMPROVEMENTS.md`, `PROMPT_CHANGES.md` and `MODULES.md` are marked `merge=ours` in `.gitattributes`: a merge keeps the local render and `.githooks/post-merge` rebuilds it from the merged registry and sources, so a ledger is never hand-resolved. `npm run verify` still fails if that regeneration never ran.
- **Boot lock stays read-only.** `src/main.tsx`, `src/App.tsx` and `index.html` checksums live in
  `improvementRegistry.ts`; changing one needs explicit approval and a checksum update in the same
  change.
