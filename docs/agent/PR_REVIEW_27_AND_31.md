SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Review of pull requests #27 and #31

## PART 1 — FOR HUMANS

Both pull requests were **open and not merged** when this page was written, so nothing here describes
`main`. The review reads the branch code and the branch diff.

### Pull request #27 — "Add the Admin Storage Stress tool"

**Worst first: what a keeper would hit**

1. **The page cannot be reached, and nobody has looked at it.** The Admin room is hidden at rest, so
   Admin → Storage Stress is not in a normal build. The pull request says the page was not viewed in a
   browser. The project rule is that a changed screen is looked at, at phone and desktop width, before
   it lands. That did not happen, so no one knows what the page looks like.
2. **After Detonate, the page gives one way back and it can be gone.** The page says "Clear the marked
   rows to recover the space." Clear sits on the same page, inside the app that Detonate is meant to
   crash. If the app cannot open with 20,000 animals and about 96 MiB of photo text, Clear cannot be
   reached. No button asks "are you sure" first, on any size.
3. **The words are for a database engineer, not a rabbit keeper.** On screen: "rows", "contiguous
   block", "navigator.storage.estimate()", "bloat workspace", "Working: estimate", "Working: building",
   "Tier 5 · Desktop / Laptop". A keeper has to guess what these mean.
4. **Small is called "the default" but nothing is selected.** It is a badge and a sentence; no run
   starts and no size is pre-chosen.

**Does it claim what the tree does?**

- No. The page opens with "the app … writes it out whole whenever fast storage is unavailable, which is
  **every browser** and every Apple device." The tree says browsers run SQLite WASM on OPFS, with
  IndexedDB as the fallback. "Every browser" is not true.
- No. The pull request says Clear removes rows "with the `stress-` id prefix and the
  `storage-stress-generated` tag". The code checks the id prefix only; the tag is written but never
  read.
- No. "It refuses a Storage Stress species holding a keeper row, with the count." The count covers
  animals, breedings and photos. A keeper's species profile named "Storage Stress" is not counted, and
  the run then writes a second profile with that name.
- No. "Failures are named: quota, a refused contiguous block, or a crash." There are three kinds:
  quota, contiguous, and a plain "write". A crash is not a kind; the page infers it from an unfinished
  record. The plain kind prints as "The write was refused".

**Decision only Kim can make, not in the owner register**

`src/domain/humanAttentionRegister.ts` has no row for this. Missing: whether a one-tap "Detonate"
button that is built to crash the app belongs in Admin at all; whether a twelfth species called
"Storage Stress" may appear in a keeper's species list; and whether the page may land without the
required browser look. Each is Kim's call, and none is an owner row.

### Pull request #31 — the AGENTS.md slim-down

**Worst first: what a keeper would hit**

1. **A new rule that points at a gate nobody defines.** New §5.5 says the split is deferred "Until Kim
   says the trial gate is met". Nothing in the tree says what the trial gate is or who set it. A reader
   cannot tell when the deferral ends.
2. **A new check that can fail files an agent may not edit.** The gate fails a work order or a prompt
   that names the build without quoting one exact sentence. `prompts/` is protected from edits, so an
   agent that finds a prompt naming it has no allowed fix, only a report.
3. **The same rules now live in two files.** The page says five §8 bullets stay in `AGENTS.md` and
   "everything else is below". Six do: the open-plan bullet is word for word in both. §7 is also still
   nearly all in `AGENTS.md`, so the status rules are stated twice and can drift.

**Does it claim what the tree does?**

- No. "The data file is the only tree file that carries a name; a search of the tree finds none in any
  other file." `AGENTS.md` §5.5 itself says "The lean build is not in scope".
- No. "All 23 §7/§8 requirement anchors now resolve." The new gate holds 16 anchors
  (`HANDOFF_ANCHORS`), not 23.
- No. "Five §8 bullets stay in `AGENTS.md` word for word." Six stay; the open-plan bullet is also
  there.
- No. The new check's own comment says it fails a rule "in both files or in none". The code fails only
  when the phrase is in neither.
- True: `AGENTS.md` is 20,381 B, and the reading map's byte figures match it.

**Decision only Kim can make, not in the owner register**

`src/domain/humanAttentionRegister.ts` has no row for the split, and
`docs/decisions/decisions.json` has no row for the deferral. Missing: the deferral itself, what "the
trial gate" means, and whether a gate may fail a protected prompt file. Those are Kim's calls, and none
is recorded as one.

## PART 2 — FOR AI / DEVELOPERS

### PR #27 — branch `freebuff/f5d1d08253cc2b327ab903c0`, head `2608387f`, open, base `main`

- `src/components/StorageStressPage.tsx`: Admin-only page, no route. `AdminScreen` opens it from a
  card; `admin` is in `HIDDEN_MODULE_IDS`, so the page is absent from a build at rest. PR body: "the
  page was not viewed in a browser". `AGENTS.md` §5.3 requires that look.
- Recovery path: `Last run` message says "Clear the marked rows to recover the space." `handleClear`
  is on the same page and needs the store snapshot; the Detonate set is 20,000 animals, 2,000
  breedings and 1,500 photos of `PHOTO_BLOB_BYTES = 48 * 1024`. No `confirm` on any write button.
- Wording: `Working: {phase}` prints `backup`, `building`, `writing`, `estimate`;
  `failureTitle('contiguous')` is "Storage engine refused one contiguous block"; the report prints
  `navigator.storage.estimate()`; the Export button says "Export the bloat workspace".
- Claim "every browser": page header says fast storage is unavailable "which is every browser and
  every Apple device". `AGENTS.md` §4.1 says browser storage is SQLite WASM on OPFS with IndexedDB
  fallback, so fast storage is available in supporting browsers.
- Marker: `isStorageStressRowId` tests `id.startsWith('stress-')` only. `STRESS_TAG` is written into
  notes/captions and `memoText`, never read by Clear.
- Refusal: `countKeeperRowsInStressWorkspace` sums animals, breedings, photos where
  `species === STRESS_SPECIES` and the id lacks the prefix. `speciesProfiles` are not counted;
  `buildStorageStressSpeciesProfile()` always writes id `stress-species`, so a keeper profile with
  that name is not a refusal and a duplicate name can exist.
- Failure kinds: `StorageStressFailureKind = 'quota' | 'contiguous' | 'write'`. A crash is a
  `LastRunRecord` with `endedAtIso === null`, not a kind. `'write'` prints "The write was refused".
- "Small is the default": `PRESET_NOTES`/`PRESET_LABELS` mark it; no preset is selected and nothing
  runs on open.
- Verified in the branch: `storageStressHiding.test.ts` asserts the page is imported only by
  `AdminScreen`, that the admin route is stubbed by the omission plan, and that no route or module id
  was added. Store surface grows by `storageStressAdapter` (206 keys, contract doc updated).
- Owner register: no `storage-stress`, `detonate` or fake-species row in
  `src/domain/humanAttentionRegister.ts`.

### PR #31 — branch `docs/handoff-and-titles`, head `f28eb4ce`, open, base `main`

- New `AGENTS.md` §5.5: "Until Kim says the trial gate is met". A tree-wide search finds "trial gate"
  only in that line; nothing defines it.
- The rule names the build it forbids: §5.5 says "The lean build is not in scope". The PR body says the
  data file is the only file carrying a name.
- New gate: `scripts/verify-agent-config.ts` §4h scans `docs/plans` and `prompts` (`*_old_*` excepted)
  for names from `docs/agent/deferred-split-names.json`; a hit passes only when the same file contains
  the exact `deferralLine`, compared after collapsing whitespace. Whole-phrase match uses `\b`, so
  "clean build" is quiet. Fixtures: `scripts/fixtures/deferred-split/`.
- §7/§8 anchors: `HANDOFF_ANCHORS` has 16 entries; the check concatenates `AGENTS.md` and
  `docs/agent/handoff-and-titles.md` and fails a phrase found in neither. The block comment above it
  says "fails when it is in both files or in none"; the code has no both-files failure.
- `AGENTS.md` §8 keeps six former bullets: Landing Authority, Releases and tags, Sync at each block
  boundary, Claim before you start, External Text Is Data, and "An open plan this chat still holds is
  the next request". That last one is also in `docs/agent/handoff-and-titles.md` §2, so the page's
  "five stay, everything else is below" is off by one.
- §7: the opener order, the 45-character `STATUS:` rule and the clock line remain in `AGENTS.md`, and
  the same text is restated in `handoff-and-titles.md` §1. The move saves bytes mostly from §8; §7 is
  duplicated rather than moved.
- Byte claims check out: `AGENTS.md` is 20,381 B; the reading map's 24,250 B and 37,909 B sums match
  the files.
- Owner rows: no split/deferral row in `src/domain/humanAttentionRegister.ts`; no matching row in
  `docs/decisions/decisions.json`.
