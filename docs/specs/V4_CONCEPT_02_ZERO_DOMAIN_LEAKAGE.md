# V4 Concept 2 — The Shared Code Carries No Rabbits

**Status:** a proposal for V4, not a commitment, and concept only. Row `X1` of
`docs/plans/handoff-v4-post-extraction-launch-readiness.yaml` implements it. No slice has run. The rules
this page proposes are listed on [`V4_CONCEPT_00_PROPOSED_RULES.md`](./V4_CONCEPT_00_PROPOSED_RULES.md).

## PART 1 — FOR HUMANS

The engine is the part of the app that any breeder, of any animal, could use: saving records, keeping a
copy offline, reading a file someone sent, printing a page. It must not care that this project began
with rabbits.

**Two kinds of leak are worth naming.**

- *Words.* A screen or a helper in the engine that says "litter", "hut", "ear tag" or "sire". A keeper
  of a different animal reads that and knows the engine was not written with them in mind.
- *Names we store.* The app writes names into the phone and the browser: storage keys, cache names,
  folder names, generated file names. If the word "pedigree" is baked into one of them, the second app
  that uses the engine collides with the first one on the same device, and a stale cache can serve the
  wrong app. These names are harder to see than a wrong word in a sentence, which is why this concept
  has its own check.

**The fix is a default, not a deletion.** Our own app keeps using its current names. The engine lets an
app pass in its own names, and ours passes "pedigree". Nothing breaks for us, and a second app gets its
own space.

**What we will not do.** No file that already lives in this repository is moved or rewritten to tidy it.
That rule is already written once ([`AGENTS.md`](../../AGENTS.md) §5.1), so this page only points at it. If
a leftover is found here, it is reported with the row that owns it, and the report says so plainly.

## PART 2 — FOR AI / DEVELOPERS

**Row.** `X1` — zero domain leakage and cache-key audit, a green slice in one run. Files live in the
extracted `engine` and `starter` repos, which do not exist yet.

**Paths the slice creates, per repo:** `scripts/` (neither extracted repo gets one from `M5`),
`scripts/README.md` naming every check, `tsx` in `devDependencies` so `npx tsx` resolves locally, and
the new script kept out of the published typecheck (`tsconfig.json` keeps `types: []`).

**The check.** `scripts/verify-shareable-identifiers.ts` scans non-test sources for livestock terms and
for `pedigree` inside a stored identifier — storage keys, cache names, vault directory names, generated
file names, user-facing strings — and fails on a literal that is not a default behind a namespace or a
config value. Command: `npx tsx scripts/verify-shareable-identifiers.ts && npx vitest run` in each repo,
plus `npx tsc --noEmit` in the engine repo.

**Where the audited files actually are.** `shareTargetInbox.ts` and `src/sw.ts` sit in the starter, and
the `'pedigree-share-inbox'` cache name belongs to `C5`; `X1` audits it and never rewrites it. The same
holds for `sqliteIdbPersistence.ts`, `pwaUpdateManager.ts` and `ocrEngineAssets.ts`: `M6` lists them as
Pedigree leftovers, so they are reported, never edited here.

**Relation to the existing gate.** `P2`'s framework architecture test scans source text for domain
terms. `X1` adds the stored identifiers that test does not read; it is not a second copy of it.

**Out of scope.** No decision record, no ledger regeneration (`M6` owns both), no landing sweep (`C6`),
no re-parameterisation of a literal another row owns. No new dependency. The extracted repos get no
Pedigree `scripts/` copy beyond the four files this row names.
