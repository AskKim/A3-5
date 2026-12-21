SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — phone-width Pedigree (PHONE-WIDTH-PEDIGREE-1), 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `PHONE-WIDTH-PEDIGREE-1`, phone-width Pedigree toolbar and subject picker, opened by Bea under the pre-tag waiver.
**Work-order lines that gave the instruction:** `AskKim/staging` `plans/workorder-after-tag-tidy.yaml` line 39 (the `PHONE-WIDTH-PEDIGREE-1` row: 44 px toolbar buttons on the certificate and blank-template preview, and the subject picker clip at 390; leave the fit-on-open preview default for Kim's call) and `AskKim/staging` `plans/pretag-waiver-2026-12-21.md` row 7 (same scope, fit-on-open held).
**Base:** fresh `origin/main` `0929b29caad61e94e9c05f87491f685f1709c82f`.
**Outcome:** both open defects are already fixed on `main` from earlier landings. This landing adds this record and closes the row. The fit-on-open preview default stays held for Kim's call and was not changed.
**Landing:** merge `4b9917d14ae0282d7089fa24057dc188468e924a` on `main` (source commit `68a7e1c28f41c5dd567280fc31165c2b1206d3d2`); the auto-claim commit after it is `d7fe7f346`.

## PART 1 — FOR HUMANS

- **44 px toolbar buttons.** The certificate preview and blank-template print preview toolbar buttons are now at least 44 px tall. This landed in commit `867851c60c5bbeee71e4e0054511b10d064785a0` (`fix(print-preview): raise toolbar controls to 44 px (PHONE-WIDTH-PEDIGREE-1)`), merged on `main` as `0be80263a3a969dc6f979f155dae7369e57d5fbd`. The close and zoom icon buttons stay 38 px wide by 44 px tall; that width is pinned by the earlier task-preview test `NARROW-TASK-PREVIEW-CLOSE-1`.
- **Subject picker clip.** At phone width the native select still cannot show a long label beside its arrow, so the screen now repeats the full selected subject label as a wrapping line under the picker (`sm:hidden`). The label `Cinnamon Hollow Ember (NZR-104) — Doe` is fully readable at 390. This landed in commit `b14087c7f4c63086e5e77be9ed079b1afc069b2f`, merged on `main` as `e2cce7dff8b8bb32a683316a1b9c7f6a42cf0992`; the desktop picker is unchanged.
- **Fit-on-open preview default.** Not changed. It stays held for Kim's call; no entry was added to `docs/decisions/decisions.json`.
- **Already fixed earlier, not redone.** The 390 Pedigree chart is one generation per row (`4329b1817`, `resolveStackedTreeLayout` under 640 px); both preview titles wrap instead of cutting (`5e9be160a`); the preview fits the width on open (`ce3d02697`).

## PART 2 — FOR AI / DEVELOPERS

- **Toolbar:** `src/components/print-preview/PreviewToolbar.tsx:81-299` keeps every toolbar control at `min-h-[44px]` (12 changed from `min-h-[38px]`); the icon-only close and zoom buttons keep `min-w-[38px]`. The shared toolbar serves the certificate and blank-template print previews.
- **Subject picker:** `src/components/pedigree/PedigreeControlsPanel.tsx:143-156` keeps the native `<select id="pedigree-subject-select">` and adds the `sm:hidden` wrapping paragraph showing `subject.name (tattoo) — sex`.
- **No app or gate change in this landing:** no source, test, gate, ceiling, budget, prompt, live deploy or `AskKim/Pedigree` write changed here. The two fixes above are the earlier commits on `main`; this landing is docs only.
- **Checks for this landing:** focused Vitest `printPreviewModes.render`, `pedigreeExplorer.render`, `pedigreeScreenResiduals.render` — 3 files / 93 tests PASS; `npm run verify:gates` PASS; `npm run verify:landing-tree` PASS; `git diff --check` PASS. Not run here: build, bundle-budget and a browser look, because no code changed.
- **Not changed, held:** fit-on-open preview default (held for Kim's call).
