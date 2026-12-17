SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — stale tag pages, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

**Chat:** Freebuff, chat folder `76ea3e02d5a6ef96ebe83198`.
**Branch:** `docs-stale-tag-pages-2026-12-15`, cut from fresh `origin/main` `3fe0308e3`; merged fresh `origin/main` `95093e723` before landing (README index conflicts resolved, both new state rows kept).
**Job:** `DOCS-STALE-TAG-PAGES-1`.
**Scope:** docs only. No app code, deploy file, workflow, gate script, `prompts/`, ceiling, budget, decision row, findings page or rule wording was touched.

## PART 1 — FOR HUMANS

### What changed

- **`docs/agent/V3_TAG.md`:** the keep-off count changed from `ten` to `eleven` in "The eleven modules on the keep-off list stay hidden and off. Of those eleven, five ...". The sentence does not name modules, so no list was added. **Fresh source page:** `docs/agent/state/MODULE_KEEP_OFF.md` carries **11** module rows on fresh `origin/main` (`3fe0308e3`): `feed`, `crm`, `judge`, `genetics`, `calendar`, `shows`, `e-legs`, `journal`, `wool`, `cages`, `growth`. Five of them (`feed`, `crm`, `judge`, `genetics`, `calendar`) sit under decision `2026-12-14-five-hidden-modules-are-not-a-bundle`. The truth pass counted twelve at its base `b8559e5a2` because `evans-importer` was still a row; commit `2782073b4` (2026-12-16) removed the hidden Evans `.HTM` reader and its row. The fresh page, not the truth pass's older count, is the source used here.
- **`docs/agent/state/import-receipt-wording-2026-12-15.md`:** the header's old `Next step` (rebase, commit, land, confirm ancestry) was replaced with `Landed`: commit `d3edc0d9a` (`fix(import): state the herd CSV receipt in keeper order`) landed on `main` by merge `f0704d8bf` (`Merge remote-tracking branch 'origin/queue-1797370616908-d3edc0d'`; parents `290f23fbb` and `d3edc0d9a`), and `git merge-base --is-ancestor d3edc0d9a origin/main` exits 0. All original proof text below the header is unchanged.
- **`AskKim/buffy` `audits/AUDIT_SWEEP_2026-12-14.md`:** a dated pointer row was added directly under each of the C9, C15 and C21 rows, with the older row's own words left untouched. The pointers say the newer proof lives in `docs/agent/TAG_READINESS_2026-12-14.md`:
  - C9: § C9 plus `docs/agent/state/audit-tail-2026-12-15.md`; `wool` is hidden, the panel inside `ModuleOwned` is not reachable on the keeper build, and active decision `2026-12-12-wool-panel-stays-global-until-its-own-module` has a stale premise.
  - C15: § C15 gives commit `293b5d681` landed in merge `a7a5843b1`; newest proof `docs/agent/state/home-first-screen-2026-12-15.md` (0 dialogs at 390 and 1280).
  - C21: § C21 plus `docs/agent/state/audit-tail-2026-12-15.md`, tightened by `552e2bc1d`; `Growth` is hidden and `Import / Export` keeps its existing Settings and All Species doors.
- **`docs/README.md` and `docs/agent/README.md`:** one index row each for this state page.
- **`docs/agent/state/docs-stale-tag-pages-2026-12-15.md`** (this page).

### Left untouched on purpose

- `docs/decisions/decisions.json` was not edited. Two active decision rows still describe screens that changed and remain outstanding for Bea: `2026-12-12-wool-panel-stays-global-until-its-own-module` and `2026-12-14-herd-chips-are-filters-not-a-breakdown` (both read `"status": "active"` in the file on this tree).
- Nothing under `docs/agent/findings/` was changed, and no rule page's wording was changed.

### Checks

Run on the final tree:

- `npm run audit:docs -- --check` — PASS: 4061 files scanned, 69 README(s), 0 finding(s).
- `npm run verify:agent-doc-links` — PASS: 2004 Markdown links across 359 files and 216 `#fragment`s resolve.
- `npm run verify:gates` — PASS: every gate in this half is green.
- `npm run check:doc-claims` — PASS: 1233 sources read; every claimed path, `npm run` name, `?route=` value and page is backed by the tree.
- `git diff --check` — clean, exit 0.

None of these is a keeper-facing gate, so nothing on screen changes.

### What is not proved

- The stale pages are docs only. No app code, screen, build, entry chunk, ceiling or budget changed; no browser walk applies.
- The stale `V3_TAG.md` count came from a source page that changed after the truth pass; this pass records the fresh page's eleven rows, not the truth pass's twelve.
- No wire entry was written by this seat; the sender signs for this seat as instructed.

## PART 2 — FOR AI / DEVELOPERS

### Files changed and sources

| File | Change | Source proof |
| --- | --- | --- |
| `docs/agent/V3_TAG.md` | `ten` → `eleven` in the keep-off count and the "of those" clause. | `docs/agent/state/MODULE_KEEP_OFF.md` 11-row table at fresh main `3fe0308e3`; `2782073b4` removed the `evans-importer` row after truth-pass base `b8559e5a2`. |
| `docs/agent/state/import-receipt-wording-2026-12-15.md` | `Next step` header → `Landed` with `d3edc0d9a`, merge `f0704d8bf`, parents `290f23fbb`/`d3edc0d9a`; proof text unchanged. | `git show d3edc0d9a`, `git show --no-patch --format='%H %P %s' f0704d8bf`, `git merge-base --is-ancestor d3edc0d9a origin/main` exit 0, `docs/agent/TAG_READINESS_2026-12-14.md` line 433. |
| `AskKim/buffy` `audits/AUDIT_SWEEP_2026-12-14.md` | Dated pointer table rows under C9, C15, C21; old row text unchanged. | `docs/agent/TAG_READINESS_2026-12-14.md` § C9, § C15, § C21; `docs/agent/state/audit-tail-2026-12-15.md`; `docs/agent/state/home-first-screen-2026-12-15.md`. |
| `docs/README.md`, `docs/agent/README.md` | Index rows for this state page. | Existing state-page row shape; `audit:docs` needs the docs/README row. |
| `docs/agent/state/docs-stale-tag-pages-2026-12-15.md` | This page. | The edits above. |

### Commands for the sources

```bash
git show d3edc0d9a --stat
git show --no-patch --format='%H%n%P%n%s' f0704d8bf
git merge-base --is-ancestor d3edc0d9a origin/main
rg '^\| `' docs/agent/state/MODULE_KEEP_OFF.md
```

### Landing

Landed through the merge train; the landing commit is named in the AR reply. The first queue attempt conflicted on the two README index rows with `origin/main` `95093e723`; that main tip was merged in, both new state rows were kept, all five checks were rerun green, and the branch was queued again. If `npm run land` could not push, the same commit was queued through the connected GitHub push and the merge train, and the AR reply says so. No deployment path, workflow, gate script, prompt, code, decision row, findings page or existing rule wording was changed.
