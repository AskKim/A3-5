# Hands off — the files a chat holds

Read this list before you open a gate (`scripts/gates.json`), the chunk budget
(`scripts/chunk-budget.json`), the merge train (`scripts/merge-train.ts`) or a plan file in
`AskKim/staging` `plans/`.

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
| `AskKim/staging` `plans/` | plan-files chat, 2026-12-13 | until the branch lands | Rewriting the open plan rows; a second editor would drop its steps. |

To add a row, copy the line above, change the four cells, and put it under the header. To remove one,
delete its line. Nobody has to ask: if the row is yours and your branch is done, take it out.

## PART 2 — FOR AI / DEVELOPERS

This table is kept by hand; there is no automated gate for it now. Keep each row to the four cells,
give it a readable until, name a path that exists, and remove the row when the claim ends. A stale
claim is still the failure this file exists to prevent.
