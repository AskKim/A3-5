SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — the wire append helper cut a long Ref line

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Chat:** Freebuff. **Branch:** `fix/wire-append-ref`, cut from `main` `f6138b269`.
**Not landed:** the owner sequences the landing.

### What went wrong

`npm run wire:append` wrote every entry through `oneLine`, whose job is to fit one line into a
Markdown table cell for `docs/agent/team/wire/INDEX.md`. It cut the `Ref:` field at 500 characters
and put `…` in the file. A real entry carried a 649-character Ref, so the helper dropped its last
149 characters and a person had to restore the line by hand.

### What the caps were for

The file and its tests state one purpose: the 160-character cap on the index gist keeps the
generated table row short. Nothing in the helper or its tests explains the 500-character Ref cap
(or the 2000-character Did and 1000-character Do not repeat caps); they were silent size guards
on a record.

### What the helper does now

`Ref:`, `Did:` and `Do not repeat:` are written whole. Newlines still flatten to one line, and the
old text cleanup is unchanged, but there is no length cap and no ellipsis. The index gist keeps its
160-character cap because it is a table cell, not the record. Every other behaviour is unchanged:
the flags, the roster and author checks, the `--chat` rules, the plain-text entry shape, the
America/Chicago stamp and the index rebuild.

Nothing was written to `docs/agent/team/wire/` or `docs/agent/team/ask/`, and no wire entry, index,
person's file, gate, budget, ceiling or deploy file was touched.

## PART 2 — FOR AI / DEVELOPERS

### The failing tests, written first

Both tests were run against the old code in `src/domain/__tests__/teamWirePerAuthor.test.ts` and
failed before the fix:

- `keeps a 649-character Ref line whole, past the old 500-character cut, with no ellipsis` — red on
  the old code because the written `Ref:` line was 499 characters plus `…`, not the 649-character
  input.
- `keeps long gist and waits lines whole past their old cuts, with no ellipsis` — red on the old
  code because the `Did:` and `Do not repeat:` lines were cut with `…`.

No cap remains, so the conditional test for a capped entry exiting non-zero and writing nothing is
not added.

### The fix

- `scripts/lib/teamWire.ts` — `flattenLine` holds the one-line cleanup; `oneLine` keeps its cap for
  the generated index gist; new `entryLine` flattens without shortening. `appendWireEntry` uses
  `entryLine` for `Did:`, `Ref:` and `Do not repeat:`.
- `scripts/wire-append.ts` — header notes that each entry field is written whole and never
  shortened.
- `src/domain/__tests__/teamWirePerAuthor.test.ts` — the two tests above.
- `docs/README.md` — row for this page.

### Checks, on this branch

- `npx vitest run src/domain/__tests__/teamWirePerAuthor.test.ts` PASS.
- `npm run verify:gates` PASS.
- `npm run audit:docs -- --check` PASS.

### What waits on the owner

- **The landing.** The branch is pushed and not landed.
