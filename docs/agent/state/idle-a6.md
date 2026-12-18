SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — State page: idle job A6 (tab order and focus on the add-animal form)

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

The rule is in [`../STATE_PAGES.md`](../STATE_PAGES.md): no agent takes a job without a page another agent could pick up cold. This is that page for Tier A job 6.

In plain words: one chat measured the Tab order of the add-animal form, found one stop that shows no focus ring and three findings that cost extra presses, and wrote them into one page. It changed no app code. Its branch is pushed and waits for Kim, who holds the merge train; this chat did not land it.

Six things are below, in Part 2, because they carry paths and line numbers: the chat and the job, what is done, what is in flight, what waits on whom, the files touched, and the next exact step.

## PART 2 — FOR AI / DEVELOPERS

### 1. The chat and the job

- Chat: Freebuff chat `802aa3797a2fa136339e78f0`, branch `freebuff/802aa3797a2fa136339e78f0` in `AskKim/A3-5`.
- Job: **Tier A job 6** of `IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`) — "Tab order and focus on the add-animal form. Done when the file names every stop that is out of order or invisible."
- Tier A means: no code, no gate. Look, measure, write one file.

### 2. What is done

- All reading the brief asked for: `AGENTS.md`, `prompts/master_system_prompt.md`, `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, `IDLE_WORK.md`, [`../STATE_PAGES.md`](../STATE_PAGES.md).
- The measurement. Built the app (`npm run build`, base `/`), served `dist/` on `127.0.0.1:3008`, drove headless Chromium 159 with Playwright, opened Getting Started → `Finish setup` → `Add Rabbit` on `/herd/`. Tab-walked the form three times: 390 x 844 closed, 1280 x 800 closed, 390 x 844 with both optional boxes open; plus one Shift+Tab run, four screenshots of the Birth Date field, and one Save-with-empty-name probe.
- The written page: [`audits/TAB_ORDER_ADD_ANIMAL_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/TAB_ORDER_ADD_ANIMAL_2026-12-14.md), both halves, every claim with its number and the command behind it.
- The index rows: [`docs/README.md`](../../README.md) and the state table in [`../README.md`](../README.md).

### 3. What is in flight

- Nothing. The page is written and measured; the branch is committed and pushed, and it is **not** landed by this chat.

### 4. What waits on whom

- **The owner (Kim):** she holds the merge train and sequences the landings. This branch waits for her `npm run land`. This chat did not run it.
- **Nothing else.** The job proposes no code change. The three defects it names — initial focus on Close modal, the fourth Birth Date stop with no ring, two three-press choice groups — are findings; a Tier B job would take any one of them.

### 5. Files touched

| File | What changed |
| --- | --- |
| [`audits/TAB_ORDER_ADD_ANIMAL_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/TAB_ORDER_ADD_ANIMAL_2026-12-14.md) | New. The job's one file: PART 1 for humans, then PART 2 for developers. |
| [`../../README.md`](../../README.md) | One row for that page, beside the other agent pages. |
| [`../README.md`](../README.md) | One row for this state page in the `state/` table. |
| [`./idle-a6.md`](./idle-a6.md) | New. This page. |

No file under `src/`, `scripts/`, `public/`, `package*.json`, `vite.config.ts` or `tsconfig*.json` changed. The scratch probe scripts (`scripts/.tabwalk-tmp.mjs`, `scripts/.tabprobe-tmp.mjs`, `scripts/.countsplit-tmp.mjs`, `scripts/.saveprobe-tmp.mjs`) and the scratch folder `.tmp-shots/` were deleted before the commit; the probe lives inline in Part 2 of the finding page, so the measurement can be re-run from the page alone.

### 6. The next exact step

For the next agent on **this** job: read Part 2 of the finding page, re-run the probe if a number needs re-checking. If the tree has moved, re-measure and write a **new dated page**; a report page is never rewritten.

For the next agent on the **list**: the job this one revealed is the two `tabIndex={-1}` comboboxes, `SearchableParentPicker` (`src/components/SearchableParentPicker.tsx:220`) and `CarrierTraitCombobox` (`src/components/CarrierTraitCombobox.tsx:259`). Measure them keyboard-only and write whether a keeper can reach and change them. That is the shape of Tier A job 20, so take it as job 20, not as a new job.

Environment facts, so nobody re-derives them: `npm ci` is required (a fresh sandbox has no `node_modules`); a browser needs `npx playwright install chromium` plus `sh scripts/setup-browser-libs.sh`, and the launch needs `LD_LIBRARY_PATH=$HOME/.local/pw-libs/usr/lib/x86_64-linux-gnu` and `FONTCONFIG_FILE=$HOME/.config/fontconfig/fonts.conf` exported; `/tmp` was not writable in this sandbox, so scratch files went under `$HOME`; a fresh sandbox needs `npm run rules:load` before `verify:gates` will pass `verify:agent-config`.
