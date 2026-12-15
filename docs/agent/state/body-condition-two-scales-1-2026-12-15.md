SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — BODY-CONDITION-TWO-SCALES-1: one 1–9 body condition scale

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

The body condition control now names one scale in both places a keeper meets it: the Bench
quick-entry card and the animal record's care journal. The scale is the standard **1–9** body
condition score. The app documents no ARBA numeric body condition scale, so the standard scale
is used.

What a keeper reads beside the input: **`1–9 scale: 1 = thin, 5 = ideal, 9 = obese`**.

- **Bench:** the heading stays `Body Condition Score (BCS)`, the meaning line sits in the same
  card, the nine quick buttons are `1` to `9`, and the optional box is `Custom (1–9):`.
- **Animal record:** the field placeholder is `BCS (1–9 scale)` and the same meaning line sits
  under the three score fields.
- **Stored scores stay as they are** and are shown on the 1–9 scale: Bench reads
  `Latest: 3.5/9 (date)` and a journal row reads `BCS 3.5/9`.

The control's size and position did not change. At 390 × 844 the Bench card stays 320 px wide
with the same 9-button grid and 112 × 36 px custom box, and the animal-record input stays
246 × 36 px.

**Stored values today:** the app stores one bare number in `bodyConditionScore` on the care log
(above zero, rounded to one decimal, at most 20) with no scale beside it. Old entries typed on a
1–5 scale will now read as 1–9 — for example an old `3` meant ideal on 1–5 and now reads as thin
on 1–9. Nothing is renumbered here. A later job could add a per-record scale field or an explicit
prompt to relabel old entries.

## PART 2 — FOR AI / DEVELOPERS

Defect id `BODY-CONDITION-TWO-SCALES-1`, row C20 of `FRIEND_READY_FLOOR.md`. It supersedes the
two-scale sentence from `row-fix-b-2026-12-14.md`.

Files changed:

- `src/domain/bench.ts` — `BENCH_BCS_PRESETS` is `[1..9]`; the draft comment names the 1–9 scale.
- `src/components/BenchScreen.tsx` — helper line, presets 1–9, `Custom (1–9):`, Latest and queue
  row `BCS x/9`.
- `src/components/herd/HerdCareJournal.tsx` — placeholder `BCS (1–9 scale)`, helper line tied by
  `aria-describedby`, history row `BCS x/9`.
- `src/components/__tests__/benchScreenFlows.render.test.tsx` and
  `src/components/__tests__/herdRegistry.render.test.tsx` — red-first tests for the single scale
  label, its end meanings and a stored score shown on the scale.

**Red first:** the new Bench test, the updated custom-box test and the new herd test failed on the
old code (3 failed / 62 passed) before the source edits; after them the three touched files pass
71 of 71.

**Browser look:** built app (`dist/`, entry `assets/index-B_58dB30.js`), served on the chat
preview host, at 390 × 844 and 1280 × 900, sample Rabbit herd, on the animal record (Copper Creek
Firestorm) and Bench. Saved BCS 7.5 on the animal record, read `BCS 7.5/9` in the history and
`Latest: 7.5/9 (Dec 15, 2026)` on Bench for that animal. No sideways scroll at 390 (`scrollWidth
380`). The Bench custom box is 112 × 36 px and the animal-record input is 246 × 36 px, unchanged.

**Checks:** `npx tsc --noEmit` exit 0; touched tests 71/71; `npm run build` exit 0; `npm run
verify:gates` PASS; `npm run verify:chunks` PASS (108 chunks, 630 edges, largest code chunk 371 KiB
`index-B_58dB30.js`); `npm run verify:bundle-budget` PASS in both directions. The new copy is only
in the lazy `BenchScreen-x7n7WFFf.js` (45,645 B) and `HerdScreen-B2wPitqE.js` (139,534 B) chunks;
the entry chunk is 379,713 B. `verify:coverage` is CI-owned and was not run here.
