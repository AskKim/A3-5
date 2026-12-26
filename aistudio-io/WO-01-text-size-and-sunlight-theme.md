# WO-01: Text-Size Scale & High-Contrast "Barn Sunlight" Theme

- **Bucket:** `Now` (keeper build) | **Slices:** 2 (stop after Slice A if tight)
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Add saved text-size presets (`100% / 112% / 125% / 140%`) and a high-contrast **Barn Sunlight** mode so small labels and borders stay readable outdoors on small Android phones.

## Read first
1. `src/domain/themePalette.ts` (lines 1–80 — `@engine/primitives/themeColor` math)
2. `src/components/settings-sync/AppearanceSection.tsx` (full file)
3. `src/components/settings-sync/settingsSyncTypes.tsx` (grep `theme` / `CustomThemeColors`)
4. `src/index.css` (lines 1–120 — CSS variables)
5. `src/domain/__tests__/themeContrastPins.test.ts` (top 60 lines — contrast gate pin list)

## Do NOT
- Do NOT rewrite light/dark theme math; `textScale === '100'` + `barnSunlight === false` must be byte-identical to current defaults.
- Do NOT re-fix dark-theme-default or muted-text contrast (already landed).
- Do NOT apply prefs in `src/main.tsx` or `index.html`; apply inside the existing theme-apply hook.

## Spec
- **Pure module `src/domain/displayPrefs.ts`** (zero DOM/React imports):
  ```ts
  export type TextScalePreset = '100' | '112' | '125' | '140';
  export interface DisplayAccessibilityPrefs { textScale: TextScalePreset; barnSunlight: boolean; }
  export const DISPLAY_PREFS_STORAGE_KEY = 'pedigree.displayPrefs.v1';
  export const DEFAULT_DISPLAY_PREFS: DisplayAccessibilityPrefs = { textScale: '100', barnSunlight: false };
  export const TEXT_SCALE_MULTIPLIERS: Record<TextScalePreset, number> = { '100': 1, '112': 1.12, '125': 1.25, '140': 1.4 };
  ```
  - `normalizeDisplayPrefs(raw: unknown): DisplayAccessibilityPrefs` (garbage → defaults silently).
  - `BARN_SUNLIGHT_TOKENS`: canvas `#FFFFFF`, surface `#FFFFFF`, ink `#111111`, muted `#2D2D2D`, border `#333333`, primary `#0B4F3A`, accent `#8A3B00`, focus `#003FCC` (every text pair **>= 7:1 WCAG AAA**).
- **CSS (`src/index.css`) & applier:**
  - Set `--app-text-scale` on `document.documentElement` and `font-size: calc(100% * var(--app-text-scale, 1))` on `:root` (keep `@media print` at `100%` so print/PDF is unaffected).
  - Set `document.documentElement.dataset.contrast = barnSunlight ? 'sunlight' : 'default'`.
  - Add `:root[data-contrast="sunlight"]` overriding `--workspace-*`, borders `1.5px–2px solid #333333`, focus `3px solid #003FCC`.
- **Contrast gate:** Pin `BARN_SUNLIGHT_TOKENS` pairs in `src/domain/__tests__/themeContrastPins.test.ts` (and `scripts/verify-contrast.ts` if it enumerates themes), not only a standalone unit test.
- **UI (`AppearanceSection.tsx`):**
  - **Text Size** segmented buttons (`100%`, `112%`, `125%`, `140%`, immediate save, reuse `runThemeAction` 400ms double-tap guard).
  - **Barn Sunlight (High Contrast)** toggle + helper: *"Bright paper, dark ink, and stronger borders for outdoors."* When ON, show quiet note that custom theme colors are paused (do NOT delete saved custom colors).
- **Edge cases:** 140% + Sunlight + custom colors together; OS font scaling on top; verify whether workspace erase clears `DISPLAY_PREFS_STORAGE_KEY` (do not assume).

## Slices
- **Slice A:** Create `src/domain/displayPrefs.ts` + CSS rules + `applyDisplayPrefsToDocument` in existing theme hook + pin sunlight pairs in `themeContrastPins.test.ts` & unit tests.
- **Slice B:** Add Text Size + Barn Sunlight controls in `AppearanceSection.tsx`; confirm `MobileBottomNav`, `PrimaryNav`, and `AppearanceSection` have zero clipping at `360px` + `140%`.

## A11y (delta from WO-COMMON)
- Text-size group: `role="radiogroup"` `aria-label="Text size"`, `aria-checked`, bold border + checkmark/underline on active.
- Sunlight toggle: `role="switch"` + `aria-checked`. Live announcement: `"Text size set to 125%"`.

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:reflow && npm run verify:layers && npm run verify:naming && npm run build`
Browser (`360px` + `1280px`): Settings → Appearance, `Bench`, `Herd` at `100%`/`140%` and Sunlight ON/OFF.
- [ ] Defaults byte-identical at `100%`/OFF  [ ] Contrast gate passes incl. sunlight  [ ] `360px` at `140%` unclipped  [ ] Persists reload; garbage falls back silently.

## Stop if
Theme-apply hook moved or contrast gate rejects tokens after one honest adjustment — report, never weaken the gate.
