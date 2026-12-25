# WO-20: "Search Inside Settings" Box

- **Brainstorm ID:** `#77` (Tier 1 Quick Win — #10 easiest in `brainstorm-challenge.md`)
- **Bucket:** `Now` (visible in keeper build — `settings` shell route is `active`)
- **Slices:** 1 small slice

> +`WO-COMMON.md` (read once). Below: WO-specific only.

## Goal
Add a simple, live **Search Settings** box at the top of `SettingsAndSyncScreen` (e.g., typing `"photo"`, `"ARBA"`, `"backup"`, `"color"`, `"alarm"`, or `"unit"`) that filters and auto-expands matching collapsible sections so keepers stop tapping through all 6 closed panels on a phone screen.

## Read first only
1. `src/components/SettingsAndSyncScreen.tsx` (lines 1–100 + search where the 6 section components render and their open/collapsed state props live)

## Do NOT Touch
- Do NOT rewrite any of the 6 Settings subsection internals (`IdentitySection`, `SpeciesStandardsSection`, `StorageMemorySection`, `AppearanceSection`, `CalendarSection`, `BackupInstallShortcutsSection`)!
- Do NOT break existing **"Open All / Collapse All"** or Jump-to-Section buttons when the search box is blank!

## Design (copy exactly)

### Pure Keyword Index (`src/domain/settingsSearchIndex.ts` — zero DOM/React imports)
```ts
export type SettingsSectionId =
  | 'identity'
  | 'species'
  | 'storage'
  | 'appearance'
  | 'calendar'
  | 'backup';

export interface SettingsSearchEntry {
  sectionId: SettingsSectionId;
  title: string;
  keywords: readonly string[]; // Lowercase everyday words breeders actually type!
}

export function matchSettingsSections(query: string): SettingsSectionId[];
```
Include practical everyday synonyms (novice-friendly!):
- `identity`: farm name, prefix, owner, breeder, logo, contact, email, phone, privacy, showcase, signature
- `species`: species, rabbit, goat, breed, arba, standard, weight, unit, lb, oz, kg, grams, ear, tattoo, gestation, weaning, milestone, nestbox, variety
- `storage`: storage, memory, photo, image, size, compress, opfs, indexeddb, database, clear, reset, sample, cache, quota, diagnostic
- `appearance`: color, colour, theme, dark, light, sunlight, contrast, font, text, size, motion, animation, calm, look, palette, accessibility
- `calendar`: calendar, ics, reminder, alarm, notification, quiet, schedule, due, sync, export, time
- `backup`: backup, restore, vault, export, import, usb, sd, cold store, zip, file, json, csv, shortcut, keyboard, install, pwa, offline

Rule: blank query returns **all 6 section IDs** (leaves existing collapse state unchanged!). Non-blank query matches substring against `title` + `keywords` and **forces matching sections open** while hiding non-matching ones.

### Minimal UI in `SettingsAndSyncScreen.tsx`
- Clean search input right under the title/top nav with explicit `<label>` (`"Search settings"`), placeholder `"Try: backup, color, photo, ARBA, unit"`, and **`Clear`** (`×`) button when non-empty.
- When no section matches: show calm text `"No settings matched '<query>'. Try 'backup', 'theme', or 'unit'."` + **`Clear search`** button.
- Do NOT steal focus from keyboard while typing!

## A11y (plus WO-COMMON baseline)
- Explicit `<label htmlFor>` on the search input (`type="search"`).
- Search input and **Clear** button: `min-h-11` (`>= 44px`).
- **Clear** button has `aria-label="Clear settings search"`.
- Live count announcement: `role="status"` `aria-live="polite"` (e.g., `"Showing 2 matching settings sections"`).
- Pressing `Escape` inside the search box clears the query cleanly.
- Zero horizontal overflow at `360px` width.

## Verify
```bash
npm run verify:fast && npm run verify:a11y-targets && npm run verify:a11y-keyboard && npm run verify:reflow && npm run build
```
Visual check: at **360px** and **1280px**, type `"backup"`, `"photo"`, and `"zzz"` into Search Settings; verify matching sections auto-open, non-matching hide, `"zzz"` shows empty state, and clearing restores normal collapsed/open state.

Report per WO-COMMON; WO-specific: Reply in 3–5 short lines: files changed, keyword test result, browser check result, `Verified: PASS/FAIL`, `Need from you:`.

## Addendum (2026-12-25)

- **Changed since creation:** settings/developer organisation is sensitive (developer page = rescue infrastructure; redesign only in Muse sandbox, not here) — search must index developer/rescue tools too (error log, wipe, diagnostics keywords) and never hide a section so thoroughly a panicked keeper can't find rescue: blank query = everything, exactly as today. WO-01 sunlight/text-size keywords already in index — keep in sync if WO-01 lands first.
- **Edge cases:** query matches section title vs keyword (title wins ordering); diacritics/case; section collapsed state preserved after clear; deep-link/jump buttons still work while filtered.
- **Acceptance:** [ ] blank = current behaviour identical [ ] rescue keywords find developer tools [ ] Escape clears, focus retained [ ] live count announced.
- **Stop if:** section list changed — regenerate index from actual sections; don't leave phantom entries.
