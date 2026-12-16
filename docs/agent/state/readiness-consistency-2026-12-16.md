SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — TAG_READINESS consistency check, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** `freebuff/eb1817f7da4c6597e81cca3a`
**Branch:** `check/readiness-consistency-2026-12-16`
**Base:** fresh `origin/main` at `89453d2d8` (`89453d2d82193c98b0aeb8fa0f63b3fe38367bc8`), fetched 2026-12-16; merged fresh `origin/main` `306fea05a` before push, which carries another chat's row 6 and header edits, untouched here.
**Scope:** docs only. Edited `docs/agent/TAG_READINESS_2026-12-14.md` only where allowed: not the
header paragraph, row 6, or the row 2/5/11 proof lines. No verdict changed, no audit history deleted.

## PART 1 — FOR HUMANS

- **Section 2 "What is open": count is right, no edit.** The table has **8 rows** and "What is left,
  plainly" names the same 8: four owner rows (Import show fields, For-sale control, Six generations,
  Offline bar words), three stated limits or proposals (Memory reductions, Durability limit, Store
  limit), and V4 barrel gaps. All 8 still match the repo: the three named register ids remain in
  `src/domain/humanAttentionRegister.ts`, `MEMORY_MAP.md` still holds recommendations, and the
  offline bar strings remain in `src/App.tsx` (`Manual Offline — work saved here` at 1280 and
  `Manual Offline — network held, work saved here.` on the phone bar). The text already says **8
  open rows** and **Eight rows remain open**, so the number was not wrong.
- **Section 3 "What is not proven": three edits, all small and dated.**
  - **Size margin pointer was stale.** The older 1,406 B reading at `b8559e5a2` / `4601742cf` is
    history; row 11 and PART 2 now name `d2f73f963` (`index-BuXpJ-qX.js`, **378,394 B**, **2,534
    bytes left**) and `7ff1c8c49` (`index-D5HdPG7y.js`, **378,366 B**, **2,562 bytes left**). Added a
    second dated pointer; the old sentence is kept as written.
  - **Month-grid sentence said V3_TAG marks Kim's reading unconfirmed.** Fresh `V3_TAG.md` records
    Kim's 2026-12-14 line that the calendar bar is the month grid on the Breeding page and does not
    mark that reading unconfirmed. Corrected the sentence; the "product call, note not a break"
    wording and the verdict stand.
  - **Keep-off count said twelve.** `MODULE_KEEP_OFF.md` has **11** module rows (`evans-importer`
    was removed in `2782073b4`; `V3_TAG.md` was corrected at `b928d77e3`). Changed the body to
    eleven and changed the dated pointer to record that it read twelve when written.
- **Section 4 "What only the owner can decide": all named items still hold, no edit.** The device
  bar matches `V3_TAG.md` and the four unticked Storage Stress boxes in `PHONE_TEST_LIST.md`; money
  is settled by `e72752fe8` (ancestor of fresh main); `decision-import-show-fields`,
  `decision-herd-for-sale-control-owner` and `decision-blank-print-six-generations` are still in
  `humanAttentionRegister.ts`; the memory reductions are still recommendations in `MEMORY_MAP.md`.
- **Other plain counts checked.** Current page has **129** unique backticked commit shas and **40**
  linked `./state/*.md` pages; all 129 are ancestors of fresh main and all 40 links resolve. The
  two-tab folder has **12** screenshots. `scripts/chunk-budget.json` ceilings match the page
  (`largestChunkKiB` 372, dev preview 373; 112 chunks / 641 edges / 132 precache entries / 4,488 KiB
  / 29 boot chunks / 1,213 KiB). One historical count was off: the "What the 2026-12-16 tip refresh
  did" bullet said **114 commit shas**, but the commit that added that section (`1a0feab7f`) names
  **115** unique backticked commit shas, all ancestors of `75aa2570c`; changed 114 to 115. The
  MESSY-5 refresh bullet's **129 / 40** and the earlier **36 linked state pages** are right.
- **Not settled from the repo (still open):** the Galaxy A16 short chain and iPhone 15 checks are
  Kim's/Bea's word with the iPhone detail not in the repo; the phone CSV-only round-trip note; the
  real Chrome-on-Android clear; the owner wording choices (Import show fields, For-sale control,
  Six generations, Offline bar words) and memory reductions; the weight-list / real Everbreed or
  Evans weight-column / tax-wording unknowns. None was proved or closed on fresh main.
- **Files touched:** `docs/agent/TAG_READINESS_2026-12-14.md`, this page, and the two README index
  rows. No `TAG_READINESS` header, row 6, or row 2/5/11 proof line touched; no app code, tests,
  budgets, gates, deploy files or wire entry changed.

## PART 2 — FOR AI / DEVELOPERS

- **Origin tip checked:** `89453d2d82193c98b0aeb8fa0f63b3fe38367bc8` (`89453d2d8`); all 129
  backticked commit shas in `TAG_READINESS` return exit 0 for
  `git merge-base --is-ancestor <sha> origin/main`; all 40 `./state/*.md` links exist on main.
- **Ancestry/history check:** at `1a0feab7f` the page has 115 unique backticked commit shas, all
  ancestors of `75aa2570c`, and 36 linked state pages; at `f160309d6` it has 129 unique backticked
  commit shas, all ancestors of `a89c85ef7`, and 40 linked state pages.
- **Repo checks behind the wording:** `MODULE_KEEP_OFF.md` has 11 module rows; `V3_TAG.md` has no
  `unconfirmed` mark on the month-grid line (only on save-failure wording); `MEMORY_MAP.md` keeps
  recommendations and `needs a decision` items; `useIdleMaintenance.ts:106-118` still schedules the
  30-day monthly OPFS backup; `src/hooks/__tests__/twoTabsPhotos.test.tsx` and
  `twoTabsLeftovers.test.tsx` exist; `PHONE_TEST_LIST.md` still has four empty pass boxes; all three
  owner register ids still exist in `src/domain/humanAttentionRegister.ts`.
- **Edits made (all in allowed parts):** appended a size-margin pointer in section 3; corrected the
  month-grid sentence in section 3; corrected `twelve` to `eleven` in section 3 and updated its
  pointer; corrected `114` to `115` in PART 2 "What the 2026-12-16 tip refresh did".
- **Checks run on this branch:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
  `npm run check:doc-claims`, `npm run verify:gates`, `git diff --check`.
- **No sign-off:** no `TAG_READINESS` verdict changed, no wire signature, no `AskKim/Pedigree` file
  touched.
