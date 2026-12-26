# WO-01: Text-Size Scale & High-Contrast "Barn Sunlight" Theme

- **Brainstorm ID:** `#1` (Rank #1 in `brainstorm-biggestwins.md`)
- **Bucket:** `Now` (visible in keeper build)
- **Slices:** 2 small slices (stop after Slice A if context/time is tight)

> +`WO-COMMON.md` (read once). Below: WO-specific only.

## Goal
Let keepers pick a saved text-size scale (`100% / 112% / 125% / 140%`) and a high-contrast **Barn Sunlight** appearance mode so micro-labels (`10px–11px`) and borders stay readable on small Android phones outdoors with weak eyes.

## Read first only
1. `src/domain/themePalette.ts` (top 80 lines — pure color math importing `@engine/primitives/themeColor`)
2. `src/components/settings-sync/AppearanceSection.tsx` (full file)
3. `src/components/settings-sync/settingsSyncTypes.tsx` (search `theme` / `CustomThemeColors`)
4. `src/index.css` (lines 1–120 — CSS variables & font/border tokens)

## Do NOT Touch
- Do NOT rewrite existing light/dark theme math; keep defaults identical when `textScale === '100'` and `sunlight === false`.

## Design (copy exactly)

### Storage Keys & Types (in `src/domain/themePalette.ts` or new `src/domain/displayPrefs.ts`)
```ts
export type TextScalePreset = '100' | '112' | '125' | '140';
export interface DisplayAccessibilityPrefs {
  textScale: TextScalePreset;
  barnSunlight: boolean;
}
export const DISPLAY_PREFS_STORAGE_KEY = 'pedigree.displayPrefs.v1';
export const DEFAULT_DISPLAY_PREFS: DisplayAccessibilityPrefs = {
  textScale: '100',
  barnSunlight: false,
};
```
- Pure helpers (zero DOM imports inside `themePalette.ts`!):
  - `normalizeDisplayPrefs(raw: unknown): DisplayAccessibilityPrefs`
  - `TEXT_SCALE_MULTIPLIERS: Record<TextScalePreset, number>` -> `{ '100': 1, '112': 1.12, '125': 1.25, '140': 1.4 }`
  - `BARN_SUNLIGHT_TOKENS`: high-contrast palette (canvas `#FFFFFF`, surface `#FFFFFF`, ink `#111111`, muted `#2D2D2D`, border `#333333`, primary `#0B4F3A`, accent `#8A3B00`, focus `#003FCC` — every text pair **>= 7:1 WCAG AAA**).
- Apply root attribute/CSS var in the existing theme-apply hook (NOT in `src/main.tsx` or `index.html`!):
  - `document.documentElement.style.setProperty('--app-text-scale', String(mult))` (and set `font-size: calc(100% * var(--app-text-scale, 1))` on `:root` in `src/index.css` so Tailwind `rem` classes scale cleanly!).
  - `document.documentElement.dataset.contrast = barnSunlight ? 'sunlight' : 'default'`.
  - In `src/index.css`, add `:root[data-contrast="sunlight"] { ... }` overriding existing `--workspace-*` variables and strengthening borders to `1.5px`–`2px` solid `#333333` with bold focus rings (`3px solid #003FCC`).
  - Wrap `localStorage.getItem/setItem` in `try/catch` that falls back safely to defaults (never crash in private mode).

## Slices

### Slice A — Tokens, Pure Prefs & CSS Rules
1. Add `TextScalePreset`, `DisplayAccessibilityPrefs`, `normalizeDisplayPrefs`, and `BARN_SUNLIGHT_TOKENS` in a pure helper (`src/domain/displayPrefs.ts` — zero DOM/React imports).
2. Add `--app-text-scale` root scaling and `:root[data-contrast="sunlight"]` rules in `src/index.css`.
3. Add a tiny hook/applier (`applyDisplayPrefsToDocument`) called inside the existing Settings/Theme effect (do NOT touch `src/main.tsx`).
4. Add unit test checking `normalizeDisplayPrefs` rejects garbage input and all `BARN_SUNLIGHT_TOKENS` ink/surface pairs pass contrast `>= 7:1` using existing `computeRelativeLuminance`.

### Slice B — Controls in `AppearanceSection.tsx`
1. Under `AppearanceSection.tsx`, add two compact controls:
   - **Text Size** segmented buttons: `100%`, `112%`, `125%`, `140%` (persist immediately on tap).
   - **Barn Sunlight (High Contrast)** toggle switch with 1-line helper text: *"Bright paper, dark ink, and stronger borders for outdoors."*
   - Note when Barn Sunlight is on: show a quiet text hint that custom theme colors are paused while Sunlight mode is active (do NOT delete user's custom colors).
2. Keep the existing 400ms double-tap guard pattern (`runThemeAction`).
3. Ensure changing Text Size to `140%` does not clip or break `MobileBottomNav`, `PrimaryNav`, or `AppearanceSection` at `360px` width.

## A11y (plus WO-COMMON baseline)
- Every button/toggle: `min-h-11 min-w-11` (`>= 44×44px` tap target).
- Text-size group uses `role="radiogroup"` with `aria-label="Text size"` and `aria-checked` on each button (or `aria-pressed`).
- Sunlight toggle uses `role="switch"` + `aria-checked` + plain-English `<label>`.
- Strong `focus-visible` outline visible in both default and Sunlight modes.
- Live confirmation via `role="status"` / `aria-live="polite"` (e.g., `"Text size set to 125%"`).
- No color-only state (selected button also shows bold border + checkmark/underline).
- Verify no horizontal overflow at `360px` width at `140%` scale.

## Verify
Run in one command:
```bash
npm run verify:fast && npm run verify:a11y-targets && npm run verify:reflow && npm run verify:layers && npm run verify:naming && npm run build
```
Visual check (required before finishing): open Settings → Appearance, `Bench`, and `Herd` at **360px** and **1280px** widths with console open; test `100%`, `140%`, and **Barn Sunlight** ON/OFF. Confirm zero console errors and zero clipped controls.

Report per WO-COMMON; WO-specific: Reply in 3–5 short lines: files changed, what you saw in browser (phone + desktop), `Verified: PASS` or `FAIL — <check>`, and `Need from you:`.

## Addendum (2026-12-25)

- **Changed since creation:** a11y fix batch landed — runtime theme colours are now pinned in the contrast gate; sunlight tokens must be added to that gate, not just unit-tested, or the gate will (correctly) fail. Dark-theme-default and muted-text findings were addressed; do not re-fix.
- **Edge cases:** 140% + sunlight + custom colours together; OS font scaling on top of app scale; print/PDF unaffected by text scale; prefs survive backup restore/erase (erase clears them — verify, don't assume).
- **Acceptance:** [ ] defaults byte-identical at 100%/off [ ] contrast gate passes incl. sunlight pairs [ ] 360px at 140% no clipped nav/controls [ ] prefs persist reload, garbage prefs fall back silently.
- **Stop if:** theme-apply hook moved or contrast gate rejects tokens after one honest adjustment — report, don't weaken the gate.
