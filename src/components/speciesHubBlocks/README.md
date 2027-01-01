# `src/components/speciesHubBlocks/` — Species Hub Blocks

The species hub block split parts. Callers keep their public props and export names; behaviour, wording, ids and test selectors stay the same.

| File | Owns |
| --- | --- |
| `otherBlocks.tsx` | The species hub breedings, cages, shows and feed blocks, moved out of `SpeciesHubBlocks` unchanged. |
| `shared.ts` | Shared species-hub block code used by more than one block: the screen bindings type, shared classes and the block parameter types. |
| `tasksBlock.tsx` | The species hub tasks block, moved out of `SpeciesHubBlocks` unchanged. |
| `tasksBlockContent.tsx` | The species hub tasks block task rows, checkoff trays and undo helper, split out of `tasksBlock.tsx`. |