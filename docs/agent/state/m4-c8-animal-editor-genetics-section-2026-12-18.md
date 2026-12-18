SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — M4 C8 (`AnimalEditorGeneticsSection.tsx` render suite)

## PART 1 — FOR HUMANS

Row M4 C8 of `workorder-coverage-repo-sweep-3` is done with no source change. A new render suite
drives the real genetics block: a species spec with no loci, a male cat whose X-linked locus shows
`Y` instead of allele 2 while every allele stays unknown, a genotype the parser rejects, a goat's
codominant locus, and every control the old suite never touched. The file moved from
73.46/87.09/73.52/73.91 to 100.00/100.00/100.00/100.00, and no statement or branch arm stays dark.

## PART 2 — FOR AI / DEVELOPERS

- **Chat and plan:** chat `561090f7605ec7df6371bc37` (`freebuff/561090f7605ec7df6371bc37`), plan
  `workorder-coverage-repo-sweep-3` in `AskKim/A3-5`.
- **What is done:** new `src/components/__tests__/animalEditorGeneticsSection.states.render.test.tsx`
  (9 tests) renders `AnimalEditorGeneticsSection` directly with real props and the real
  `CarrierTraitCombobox` child; nothing in the module is mocked. It covers: a Guinea Pig spec with
  `loci: []` (empty `()` label, `e.g. ` placeholder, empty locus grid, typing in the genotype field,
  the Locus Builder toggle both ways); a male cat with the X-linked O locus and `genotypeRaw: '__'`
  (every allele `_ (Unverified)`, `X-linked` note, `Y` instead of allele 2, and writing allele 2 to a
  non-X-linked locus); a goat's codominant A locus; two rejected tokens `Xx Yy`; the variety preset
  select change and a staged preset with no optional confirmations; Clear all loci; the rufus select;
  suspected and confirmed carrier combobox changes; and a test-bred clearance with no stored count
  (defaults to 2, blank edit clamps to 1).
- **Measured pair:** `npx vitest run src/components/__tests__ --coverage --coverage.include=src/components/animalEditor/AnimalEditorGeneticsSection.tsx`
  (before with `--coverage.reportOnFailure=true`; two unrelated files failed in that run). Before
  (233 files, 2,697 tests): statements 73.46 (36/49), branches 87.09 (54/62), functions 73.52
  (25/34), lines 73.91 (34/46). After (234 files, 2,706 tests): statements 100.00 (49/49), branches
  100.00 (62/62), functions 100.00 (34/34), lines 100.00 (46/46).
- **Stays dark:** nothing. No statement or branch arm remains dark, recorded in
  `docs/agent/rules/COVERAGE.md`.
- **Checks:** focused suites PASS (15 tests across the two files); `npx tsc --noEmit` exits 0;
  docs gates PASS.
- **Landed:** merged fresh `origin/main` and queued the branch through the Merge Train.
- **Files touched:** `src/components/__tests__/animalEditorGeneticsSection.states.render.test.tsx`,
  `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`,
  `docs/README.md`, `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/INDEX.md`, this state
  page, plus generated `KNOWLEDGE_BASE.md`, `src/app/adminPlanRunSummary.ts`,
  `docs/agent/state/REMAINING_WORK.md`.
- **Next exact step:** wait for the Merge Train to land the queued commit; no source change to
  re-verify.
- **Housekeeping:** no claim was held, dev server not started, no `/tmp` worktree created.

## Judgement calls

- No built-in species has an empty `loci` list, so the no-loci fixture is a real `SpeciesGeneticsSpec`
  built from the Rabbit spec with `loci: []`, which is what the component prop accepts.
- The row's three shapes were already partly reached by the existing suite (the rejected-token test);
  the remaining dark arms were the untouched controls, and all are now covered through real events.
