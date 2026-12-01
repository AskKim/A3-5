# `src/domain/improvements/claims/` — Claimed Improvement Ids

One JSON file per claimed id, named `IMP-NNN.json`. A claim is how a chat reserves the next free
number **before** it writes the entry, so a merge that lands first can never force a renumber. Each
claim carries a random `token`; the entry quotes it as `claimToken`, and `npm run verify:entries`
refuses an entry whose token is missing or does not match the claim — from id 322 on, a reservation
cannot be ignored by writing the file anyway.

- Claim with `npm run improvements:id -- claim` (it prints the id and the file it wrote).
- Push that claim file to `main` before writing the entry; if the push is rejected, fetch and rerun
  the claim — the rejection means someone else's claim or entry landed first.
- `npm run improvements:id -- next` prints the next free id without writing anything, reading the
  local registry, `origin/main` (or the last fetch) and the claims on both.
- `npm run improvements:id -- list` shows outstanding claims with their date and branch.
- `npm run improvements:id -- prune` (also run by `claim`) deletes only abandoned claims: no entry,
  and claimed more than a day ago. A claim whose entry landed is kept because the token check needs
  it, and a fresh reservation is kept even when another chat has landed an entry above it.

Claims are data, not registry entries: they are never rendered into `IMPROVEMENTS.md`, and deleting
one after its entry lands changes nothing about the entry.
