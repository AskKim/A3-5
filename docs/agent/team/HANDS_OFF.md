# Hands off — the files a chat holds

Read this list before you open a gate (`scripts/gates.json`), the chunk budget
(`scripts/chunk-budget.json`), the merge train (`scripts/merge-train.ts`) or a plan file in
`docs/plans/`.

Add a row when you take one of those, and remove your row when your branch lands or is abandoned.

This list warns. It does not grant permission and it does not block anyone: the repo rule here is that
duplicate work is fine but lost work is not, so two chats may hold the same path and this table is how
each one knows before it starts.

## PART 1 — FOR HUMANS

One row per path, newest claim at the top. A folder claim ends in `/`, so it covers every file under
it. "Until" is a Central time (`2026-12-14 18:00 CST`), a date (`2026-12-14`), or the words
`until the branch lands`.

| Path | Held by | Until | Why |
| --- | --- | --- | --- |
| `docs/plans/` | plan-files chat, 2026-12-13 | until the branch lands | Rewriting the open plan rows; a second editor would drop its steps. |

To add a row, copy the line above, change the four cells, and put it under the header. To remove one,
delete its line. Nobody has to ask: if the row is yours and your branch is done, take it out.

## PART 2 — FOR AI / DEVELOPERS

`npm run verify:hands-off` (`scripts/verify-hands-off.ts`, in `scripts/gates.json` and CI) reads this
table and fails, naming the row and the fault, when:

- a row is not four cells, or has no owner, no until, or no reason;
- an until is not a readable time, a date or `until the branch lands`;
- a row names a path that does not exist, or a folder that does not exist (a folder claim ends in `/`);
- the same path appears in two rows;
- a timed claim ended more than a day ago and the row was never removed, because a stale claim is the
  failure this file exists to prevent.

The gate is advisory in the same way this file is: it reads and reports, and it never writes a row or
removes one. `--file <path>` reads another copy, so a deliberate bad row can be shown failing without
touching this file.
