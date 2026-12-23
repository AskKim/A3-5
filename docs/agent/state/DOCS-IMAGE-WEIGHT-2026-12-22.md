# DOCS-IMAGE-WEIGHT-1 — walk screenshots to WebP (2026-12-22)

**State page for:** `DOCS-IMAGE-WEIGHT-1` (`AskKim/staging` `plans/workorder-docs-image-weight.yaml`).
**Kind:** docs image weight. No app code, test, gate, cap, ceiling, chunk budget, boot lock or deploy file changed.
**Scope:** screenshots under `docs/agent/state` and `docs/agent/findings` only. No image outside those two folders and nothing under `docs/screenshots/` was touched.

## PART 1 — FOR HUMANS

### Short answer

The walk screenshots under `docs/agent/state` and `docs/agent/findings` were converted from PNG to WebP at one quality setting, quality 80. The total image bytes in those two folders dropped from 166,660,470 to 68,301,838 bytes, a saving of 98,358,632 bytes or 59.02 percent. Every screenshot link opens and small UI text stays readable.

### Before and after bytes

| Folder | PNG bytes before | Image bytes after | Saved | Saved percent |
| --- | ---: | ---: | ---: | ---: |
| `docs/agent/state` | 84,559,304 | 33,123,236 | 51,436,068 | 60.83% |
| `docs/agent/findings` | 82,101,166 | 35,178,602 | 46,922,564 | 57.15% |
| **Both folders** | **166,660,470** | **68,301,838** | **98,358,632** | **59.02%** |

The measured `docs` working tree was 181,902,044 bytes before this change and 83,544,983 bytes after it.

### Files converted

- 1,503 PNG screenshots became WebP with the same name stem: 836 in `docs/agent/state` and 667 in `docs/agent/findings`.
- One WebP setting was used for all of them: sharp WebP `quality: 80`, `effort: 6`, original dimensions kept, no resize.
- 1,496 old PNG files were deleted after all pages were pointed at the WebP files.
- 74 Markdown pages had screenshot names or links updated from `.png` to `.webp`; no sentence in any page was changed, only file names and link paths.

### Files kept as PNG

4 screenshots are taller than the WebP format limit of 16,383 pixels on one side, so they stay PNG and their pages still point at them:

- `docs/agent/findings/walk-home-hider-2026-12-22/hider-390-reference.png` (380 × 17,709 px)
- `docs/agent/findings/zoom-new-1-2026-12-22/import-export-200.png` (195 × 16,627 px)
- `docs/agent/findings/zoom-new-1-2026-12-22/import-export-400.png` (98 × 41,479 px)
- `docs/agent/findings/zoom-new-1-2026-12-22/import-export-after-400.png` (98 × 41,083 px)

7 old PNG files are named in old, append-only wire entries (`docs/agent/team/wire/chats.md` and `docs/agent/team/wire/bo.md`). They have WebP copies beside them, and the old PNG files were kept so those wire names still open:

- `docs/agent/state/db-tidy-1-1280.png`
- `docs/agent/state/db-tidy-1-390.png`
- `docs/agent/state/ew2-390-08-offload-nothing-selected.png`
- `docs/agent/state/ew2-390-09-restore-verification-failure.png`
- `docs/agent/state/offline-save-not-sent-2026-12-21-banner-390.png`
- `docs/agent/state/offline-save-not-sent-2026-12-21-toast-390.png`
- `docs/agent/state/restore-verification-line-390.png`

### Readability note

I checked the WebP result by eye at the size a page shows it on a 390-wide screenshot: `docs/agent/state/w1-baseline-390.webp` (390 × 844 px) beside the original PNG, and also `docs/agent/state/zoom-reflow-2026-12-20/shows-edit-390-100.webp` (390 × 844 px). Small UI text stayed clear at natural size: `NZR-104`, `Doe · New Zealand — Broken Red · Active`, `COI 0.0% · 14/14`, form labels, field values and the bottom-bar labels. No text was lost or smeared. Quality 80 was chosen over 75 because the smaller text edges stayed sharper.

## PART 2 — FOR AI / DEVELOPERS

- **Conversion:** for each PNG in the two folders, `sharp(src).webp({ quality: 80, effort: 6 })` wrote the same path with `.webp`; the original PNG was removed only when no page or script still named it.
- **Links:** all Markdown references to the converted files were changed from `.png` to `.webp`, including relative image links, full paths and backticked names; the four kept PNG files and the seven wire-named PNG files keep their `.png` references.
- **Link check:** 599 Markdown image links across the docs tree resolve to an existing file after the change.
- **Untouched:** `docs/screenshots/`, `prompts/master_system_prompt.md`, `AGENTS.md`, `AskKim/Pedigree`, app code, tests, gates, caps, ceilings and deploy files.
