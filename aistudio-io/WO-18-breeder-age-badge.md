# WO-18: Nestbox & Weaning "Age-Badge" Quick Glance on Every Card

- **Brainstorm ID:** `#65` (Tier 1 Quick Win — #8 easiest in `brainstorm-challenge.md`)
- **Bucket:** `Now` (visible in keeper build — `herd` & `bench` are `active`)
- **Slices:** 1 small slice

> +`WO-COMMON.md` (read once). Below: WO-specific only.

## Goal
Format animal ages automatically in the exact unit breeders think in — **days** under 4 weeks (`18d`), **weeks** up to 6 months (`11w`), and **years/months** after (`1y 4m`) — on `HerdListCard` and `BenchScreen` so keepers stop doing mental calendar math!

## Read first only
1. `src/components/herd/HerdListCard.tsx` (lines 195–230 — where `rowSubtitle` is built!)
2. `src/components/BenchScreen.tsx` (search `dob` / `birthDate` / `age` — read ±25 lines only)

## Do NOT Touch
- Do NOT break existing sorting/filtering logic or change stored DOB formats!
- Do NOT use `new Date(iso)` UTC parsing (shifts DOB by 1 day in US timezones!).

## Design (copy exactly)

### Pure Formatter (`src/domain/ageBadge.ts` — zero DOM/React imports)
```ts
export interface BreederAgeBadge {
  shortLabel: string;      // e.g. "18d", "11w", "1y 4m"
  spokenLabel: string;     // Screen-reader friendly! e.g. "18 days old", "11 weeks old", "1 year 4 months old"
  stageHint: 'nestbox' | 'junior' | 'adult' | 'senior';
}
export function formatBreederAgeBadge(
  dobIso: string | undefined | null,
  todayIso: string
): BreederAgeBadge | null;
```
Exact rules (using local `Y, M, D` calendar math!):
- Missing, malformed, or future DOB (`dobIso > todayIso`) → return `null` (never show `-3d`!).
- `0–27 days` → `shortLabel: "${days}d"`, `spokenLabel: "${days} day(s) old"`, `stageHint: 'nestbox'`.
- `28–182 days` (4 weeks to ~6 months) → `weeks = Math.floor(days / 7)`, `shortLabel: "${weeks}w"`, `spokenLabel: "${weeks} weeks old"`, `stageHint: 'junior'`.
- `183+ days`:
  - Compute calendar years + remaining months (clamped `>= 0`).
  - If `months === 0`: `"${years}y"` / `"${years} year(s) old"`.
  - Else: `"${years}y ${months}m"` / `"${years} year(s) ${months} month(s) old"`.
  - `stageHint: years >= 3 ? 'senior' : 'adult'`.

### Minimal UI Updates
1. `HerdListCard.tsx`: append compact badge pill (`shortLabel`) inside row metadata when `dobIso` yields a non-null badge (if deceased/archived, omit live aging or keep subtle with existing status text — check existing convention first!).
2. `BenchScreen.tsx`: display the same badge pill beside the active animal's header info.
3. Both render `aria-label={badge.spokenLabel}` and `title={badge.spokenLabel}` so screen readers say `"11 weeks old"` instead of `"11 double-u"`.

## A11y (plus WO-COMMON baseline)
- Every short age pill MUST include `aria-label={badge.spokenLabel}` (never force screen readers to spell `"18d"` or `"1y 4m"`!).
- Minimum font size `text-xs` (`>= 12px`) with `>= 4.5:1` contrast (no `10px` micro-text!).
- Zero horizontal overflow at `360px` width on Herd cards and Bench header.

## Verify
```bash
npm run verify:fast && npm run verify:a11y-targets && npm run verify:reflow && npm run verify:layers && npm run build
```
Visual check: at **360px** and **1280px**, verify a 2-week kit shows `14d`, a 10-week junior shows `10w`, a 16-month adult shows `1y 4m`, and a blank DOB shows nothing cleanly.

Report per WO-COMMON; WO-specific: Reply in 3–5 short lines: files changed, date-edge test result, browser check result, `Verified: PASS/FAIL`, `Need from you:`.

## Addendum (2026-12-25)

- **Changed since creation:** date fixes landed — age math on calendar days (UTC-normalized), impossible DOB returns null; species stage thresholds: nestbox/weaning ages differ per species (rabbit 28/42 etc.) — stageHint must use species parameters if available, else label hint as generic, never rabbit defaults for goats.
- **Edge cases:** DOB today (0d), birthday boundary, leap-day DOB, deceased animal age frozen at death if death date known (else omit badge); estimated DOB flagged as estimate if the record carries that flag.
- **Acceptance:** [ ] timezone/DST tests [ ] future/malformed → null [ ] spoken label always [ ] no layout shift at 360px.
- **Stop if:** species parameters not reachable from card — ship age label without stageHint, report.
