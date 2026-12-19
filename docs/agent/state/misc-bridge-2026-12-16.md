SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State: AskKim/staging bridge page, 2026-12-16

**Last-Edited Timestamp:** 2026-12-19
**Job:** MISC-BRIDGE-PAGE-2026-12-16
**Branch:** `docs/misc-bridge-2026-12-16`
**Base:** `origin/main` at `10664298f`
**Page:** `AskKim/buffy` `agent/team/MISC_BRIDGE.md`

## PART 1 — FOR HUMANS

### What this page covers

The page at `AskKim/buffy` `agent/team/MISC_BRIDGE.md` now documents the bridge repo
`AskKim/staging` for any assistant who arrives later. It states what the bridge is: a second public
repo that hands finished files to Kim and stages work for a chat to land in `AskKim/A3-5`, with
`staging/<job>/` for one job's files plus its `MANIFEST.md`; the old `kim/` folder has since been
deleted.

The page gives the `MANIFEST.md` shape: one row per file with the exact bridge source path, the exact
`AskKim/A3-5` destination path, and any small edits the landing chat must make, written out so the
chat copies text and does not improvise. It also states the three-class rule: use the bridge for
finished, untested files (docs, findings, wording sheets, images, a manifest, a decision record, a
full work order); it is neutral when the chat must read the repo anyway; never use it for code,
tests, layout, gates, locks, `App.tsx`, merge-train runs, deploy files, ceilings, or anything private
or coming from a keeper.

### What was linked

- One sentence and a link added to `AskKim/buffy` `agent/team/CHANNEL.md` PART 2.
- One sentence and a link added to
  `AskKim/buffy` `agent/START_AS_A_NEW_ASSISTANT.md` PART 1.
- Neither page was rewritten.

### No code changed

No app code, test, layout, gate, lock, `App.tsx`, build, `prompts/master_system_prompt.md`,
scorecard, budget, keep-off list, ceiling or deploy file changed. No file in `AskKim/Pedigree` or its
release branch was touched, and the live deploy was not touched. The wire entry was appended with
`npm run wire:append` and `docs/agent/team/wire/INDEX.md` was rebuilt with `npm run wire:index`; no
index file was hand-edited.

### Main status

At the time, `origin/main` at `10664298f` was red: the CI workflow failed on that commit while
Preflight CI, Repo Guardrails, CodeQL and Deploy to GitHub Pages passed. The branch was pushed and
later landed through queue `queue-1797407316659-e87880b` in merge `27e64038b` (2026-12-16 07:49:07
UTC); `d3b243d3b` is an ancestor of `origin/main`.

## PART 2 — FOR AI / DEVELOPERS

### Files touched

- Edited (now at `AskKim/buffy` `agent/team/MISC_BRIDGE.md` after Batch 4 `a1dc8c987`, buffy commit
  `4aa2e49`): bridge definition, manifest row shape, three-class rule
- Edited (now at `AskKim/buffy` `agent/team/CHANNEL.md` after Batch 4 `a1dc8c987`): one-sentence
  pointer with link
- Edited (now at `AskKim/buffy` `agent/START_AS_A_NEW_ASSISTANT.md` after Batch 4 `a1dc8c987`):
  one-sentence pointer with link
- New: `docs/agent/state/misc-bridge-2026-12-16.md` (this page)
- Edited: `docs/README.md` (state page row)
- Edited: `docs/agent/team/wire/bo.md` and `docs/agent/team/wire/INDEX.md` (helper append and index rebuild)

### Proof

- `npm run verify:agent-doc-links`
- `npx audit:docs -- --check`
- `npm run verify:wire`
- `npm run verify:wire-index`
- `npm run verify:gates`
