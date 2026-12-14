SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State: F10-4 Add Rabbit breed default

**Last-Edited:** 2026-12-14

## PART 1 — FOR HUMANS

The Add Rabbit form used to pre-fill `New Zealand`, so a herd that imported `New Zealand Red` got
two spellings of one breed after the first saved rabbit. The Breed box now starts empty. A typed
spelling of a breed already in the herd saves as the herd's spelling. Whether `New Zealand` and
`New Zealand Red` should be treated as the same breed is left as a finding for Kim; it changes how
breeder data is stored and needs a ruling.

## PART 2 — FOR AI / DEVELOPERS

### The chat and the branch

- Chat `6df084e92e3d409671f3f246`, branch `fix/f10-4-breed-default`, off `origin/main` at
  `78501581d241b45408521b3c060da77856f11822`. Dev copy `AskKim/A3-5`; `AskKim/Pedigree` is not
  touched. No plan file owns this job, so no claim is taken.

### What is done

- Measured the defect: hard-coded Rabbit default `New Zealand` in
  `src/components/animalEditor/useAnimalEditorForm.ts:120`; no breed alias table anywhere; every
  grouping uses trimmed lowercase breed keys.
- Wrote the failing checks first:
  `src/domain/__tests__/breedSpelling.test.ts` (same-key spelling folds, different keys do not,
  existing record keeps its spelling, case spellings group into one count) and
  `src/components/__tests__/animalEditorBreedDefault.render.test.tsx` (Add Rabbit starts empty
  and adds no breed chip; hand-typed `new zealand red` saves as `New Zealand Red`).
- Fixed the default: new animals start with `breed: ''` for every species. Added
  `src/domain/breedSpelling.ts` (`resolveHerdBreedSpelling`, same trim+lowercase key rule as the
  herd selectors and backup merge) and used it in `AnimalEditorModal` on save. Updated the old
  form test that pinned `New Zealand`.
- Recorded the judgement call as
  `docs/agent/findings/BREED_SPELLING_F10-4.md`: `New Zealand` and `New Zealand Red` are still
  two breed keys; options A/B/C and the evidence are there.

### What is in flight

- Nothing. Work is committed and pushed on `fix/f10-4-breed-default`; not landed.

### What waits on whom

- Waits on Kim only for the finding in `docs/agent/findings/BREED_SPELLING_F10-4.md` (whether
  merged breed+colour names should alias to one ARBA breed key). Nothing blocks this branch from
  being reviewed or landed as the safe default fix.

### Files touched

- `src/components/animalEditor/useAnimalEditorForm.ts`
- `src/components/AnimalEditorModal.tsx`
- `src/domain/breedSpelling.ts` (new)
- `src/domain/__tests__/breedSpelling.test.ts` (new)
- `src/components/__tests__/animalEditorBreedDefault.render.test.tsx` (new)
- `src/components/__tests__/animalEditorForm.test.tsx`
- `src/domain/README.md`
- `docs/agent/findings/BREED_SPELLING_F10-4.md` (new)
- `docs/agent/state/fix-f10-4-breed-default.md` (this page)
- `docs/README.md`
- `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`, `docs/agent/rules/AGENT_READING_MAP.md` (regenerated renders)

### The next exact step

Push `fix/f10-4-breed-default` and stop (this job does not land or touch `main`). Next chat:
read the finding and decide Option A, B or C.
