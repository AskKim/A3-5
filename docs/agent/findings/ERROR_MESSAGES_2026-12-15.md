SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Every error message a keeper can reach — walk, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Job 5 of `docs/agent/state/IDLE_WORK.md`: every error message a keeper can reach, named with its
screen and its exact words, and marked for whether it is a plain sentence with a way out.

**Tier A, look-and-record.** No app code, gate, ceiling, budget or count moved. The only files in
this branch are this page, its screenshots and the index/wire rows.

**How I walked.** I built the production app (`npm run build`, keeper build, base `/`) and served
it at `http://127.0.0.1:3417/`. I drove it in headless Chromium (Playwright) at **390 × 844** and
**1280 × 900**, each width in its own fresh profile with a fresh empty Rabbit workspace, seeded
through Getting Started (`Error Walk 390`, `Error Walk 1280`). I caused each failure in the real
screen and read the sentence off the page. Working rows are below, one section per screen group.

**Screenshots.** `docs/agent/state/error-messages-2026-12-15/<width>-NN-<name>.png`, one pair per
reached message.

### Row 1 — Herd and the animal record (390 × 844 and 1280 × 900)

Full table and the rest of the rows follow in PART 2. What the browser showed:

1. **Add Rabbit, Save with a blank name.** Keeper sees, beside the Name field:
   `Enter a name for this animal before saving. An ear tattoo is optional and can be added later.`
   With an ear tattoo filled and the name still blank:
   `Enter a name for this animal before saving.`
   Plain sentence, field named, way out is to type a name. **PASS.**
   Shots: `390-01-editor-empty-name.png`, `1280-01-editor-empty-name.png`,
   `390-02-editor-empty-name-tattoo-filled.png`, `1280-02-editor-empty-name-tattoo-filled.png`.
2. **Add Rabbit, a birth date in the future.** Keeper sees, under Birth Date:
   `Birth date cannot be in the future.` Plain sentence, way out is a real date. **PASS.**
   Shots: `390-03-editor-future-birth-date.png`, `1280-03-editor-future-birth-date.png`.
3. **Add Rabbit, an ear tattoo another rabbit of the same species already uses.** A dialog blocks
   the save: `Ear number already used` / `Ear Tattoo / ID "C-101" in Rabbit` /
   `May repeat when the sex differs; two of one sex may not share it.` / `Clover · Female`, with
   `Edit ear number`, `Add anyway`, `Open Rabbit settings`, `Cancel`. Plain sentence; way out is
   shown. **PASS (a warning with a choice, not a wall).**
   Shots: `390-04-editor-duplicate-tattoo.png`, `1280-04-editor-duplicate-tattoo.png`.
4. **Edit Rabbit, a Grand Champion number with no show recorded.** Keeper sees, under the Grand
   Champion field: `Record a show with a judge before adding a Grand Champion number.` The sentence
   is plain, but in the keeper build the `shows` module is hidden, so there is no screen to record
   a show with a judge. **FAIL — no way out in the keeper build.**
   Shots: `390-05-editor-gc-needs-show.png`, `1280-05-editor-gc-needs-show.png`.
5. **Add Rabbit, a file that is not a readable image picked as a photo.** Keeper sees, beside the
   photo control: `Unsupported or unreadable image format (not-a-photo.png). Try JPG, PNG, or
   WebP.` Plain sentence with a way out. **PASS.**
   Shots: `390-06-editor-photo-decode-failure.png`, `1280-06-editor-photo-decode-failure.png`.
6. **Herd, a search with no match.** Keeper sees: `No rabbit records match this filter.` with the
   button `Clear Search “zzzz”`. Plain sentence with a way out. **PASS.**
   Shots: `390-07-herd-search-no-match.png`, `1280-07-herd-search-no-match.png`.
7. **Animal record, Log Weight / Care with a weight that cannot be read.** Keeper sees under the
   weight box: `Type pounds (0.42) or ounces (7 oz). Nothing saved.` Plain sentence with a way out.
   **PASS.**
   Shots: `390-08-care-weight-invalid.png`, `1280-08-care-weight-invalid.png`.

## PART 2 — FOR AI / DEVELOPERS

Rows are added in order; each commit names its row.
