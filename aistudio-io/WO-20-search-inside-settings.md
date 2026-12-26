# WO-20: "Search Inside Settings" Box

- **Bucket:** `Now` (keeper build — `settings` route is `active`) | **Slices:** 1
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Add a live **Search settings** box at the top of `SettingsAndSyncScreen` that filters and auto-expands matching collapsible sections (including developer/rescue tools) while leaving blank-query behavior 100% identical to today.

## Read first
1. `src/components/SettingsAndSyncScreen.tsx` (lines 1–100 + grep `IdentitySection` / `openSectionCount` / `jumpToSection`)

## Do NOT
- Do NOT rewrite any Settings subsection internals (`IdentitySection`, `SpeciesStandardsSection`, `StorageMemorySection`, `AppearanceSection`, `CalendarSection`, `BackupInstallShortcutsSection`) or redesign the developer/rescue layout.
- Do NOT break **Open All / Collapse All**, Jump-to-Section buttons, or hide rescue tools when query is blank.
- Do NOT steal focus from the search input while typing.

## Spec
- **Pure index `src/domain/settingsSearchIndex.ts`** (zero DOM/React imports):
  ```ts
  export type SettingsSectionId = 'identity' | 'species' | 'storage' | 'appearance' | 'calendar' | 'backup';
  export interface SettingsSearchEntry { sectionId: SettingsSectionId; title: string; keywords: readonly string[]; }
  export function matchSettingsSections(query: string): SettingsSectionId[];
  ```
  - **Everyday + rescue keywords** (case/diacritic-insensitive substring match; **title matches rank before keyword matches**):
    - `identity`: farm name, prefix, owner, breeder, logo, contact, email, phone, privacy, showcase, signature
    - `species`: species, rabbit, goat, breed, arba, standard, weight, unit, lb, oz, kg, grams, ear, tattoo, gestation, weaning, milestone, nestbox, variety
    - `storage`: storage, memory, photo, image, size, compress, opfs, indexeddb, database, clear, reset, wipe, sample, cache, quota, diagnostic, error log, rescue, developer
    - `appearance`: color, colour, theme, dark, light, sunlight, barn sunlight, contrast, font, text, text size, scale, motion, animation, calm, look, palette, accessibility
    - `calendar`: calendar, ics, reminder, alarm, notification, quiet, schedule, due, sync, export, time
    - `backup`: backup, restore, vault, export, import, usb, sd, cold store, zip, file, json, csv, shortcut, keyboard, install, pwa, offline, rescue
  - **Rules:** blank query returns all 6 IDs in default order and preserves existing collapse state. Non-blank query hides non-matching sections and forces matching ones open; clearing restores prior collapse state. Deep-link/jump buttons still work while filtered.
- **UI (`SettingsAndSyncScreen.tsx`):**
  - Search input (`type="search"`, `<label htmlFor>` `"Search settings"`, placeholder `"Try: backup, color, photo, ARBA, unit"`) + **`Clear`** (`×`) button when non-empty.
  - Empty state: `"No settings matched '<query>'. Try 'backup', 'theme', or 'unit'."` + **`Clear search`** button.

## Slices
- **Slice A:** Create `src/domain/settingsSearchIndex.ts` + Vitest tests (blank → all 6, title wins over keyword, diacritics/case, rescue keywords find developer tools) + wire box in `SettingsAndSyncScreen.tsx`.

## A11y (delta from WO-COMMON)
- **Clear** button: `aria-label="Clear settings search"`. `Escape` inside search box clears query and retains focus.
- Live count: `role="status"` `aria-live="polite"` (`"Showing 2 matching settings sections"`).

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:a11y-keyboard && npm run verify:reflow && npm run build`
Browser (`360px` + `1280px`): search `"backup"`, `"error log"`, `"photo"`, and `"zzz"`; verify auto-open, rescue match, empty state, and Escape clear restoring collapse state.
- [ ] Blank = identical to today  [ ] Rescue keywords find developer tools  [ ] Escape clears, focus kept  [ ] Live count announced.

## Stop if
Actual section list in `SettingsAndSyncScreen.tsx` changed — regenerate index from real sections; no phantom entries.
