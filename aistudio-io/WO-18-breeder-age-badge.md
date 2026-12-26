# WO-18: Nestbox & Weaning "Age-Badge" Quick Glance on Every Card

- **Bucket:** `Now` (keeper build — `herd` & `bench` are `active`) | **Slices:** 1
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Display breeder-friendly age badges — **days** (`18d`), **weeks** (`11w`), **years/months** (`1y 4m`) — on `HerdListCard` and `BenchScreen` using UTC-normalized calendar math and screen-reader spoken labels.

## Read first
1. `src/components/herd/HerdListCard.tsx` (lines 195–230 — where `rowSubtitle` is built)
2. `src/components/BenchScreen.tsx` (grep `dob` / `birthDate` / `age` — ±25 lines)

## Do NOT
- Do NOT alter sorting/filtering or stored DOB formats.
- Do NOT use `new Date(iso)` timezone-shifting math or hardcode rabbit stage thresholds (`28d`/`42d`) for non-rabbit species.

## Spec
- **Pure formatter `src/domain/ageBadge.ts`** (zero DOM/React imports):
  ```ts
  export type AgeStageHint = 'nestbox' | 'junior' | 'adult' | 'senior';
  export interface BreederAgeBadge {
    shortLabel: string;      // e.g. "18d", "11w", "1y 4m" (prefix "~" if DOB is estimated)
    spokenLabel: string;     // e.g. "18 days old", "about 11 weeks old"
    stageHint?: AgeStageHint; // Only when species parameters are provided; omit otherwise!
  }
  export function formatBreederAgeBadge(
    dobIso: string | undefined | null,
    referenceIso: string,    // todayIso, or deathDateIso for deceased animals
    opts?: { estimated?: boolean; speciesThresholds?: { nestboxMaxDays?: number; juniorMaxDays?: number; seniorMinYears?: number } }
  ): BreederAgeBadge | null;
  ```
  - **UTC-normalized calendar math:** parse `YYYY-MM-DD`, reject impossible/malformed/future dates (`dobIso > referenceIso` → `null`; never `-3d`). Compute exact calendar days via `Date.UTC(y, m - 1, d)` (handles DST & leap-day DOB cleanly; DOB today → `0d`).
  - **Units:** `0–27d` → `"${days}d"` / `"${days} day(s) old"`; `28–182d` → `"${Math.floor(days/7)}w"` / `"${weeks} weeks old"`; `183+d` → calendar years + remaining months (`"${y}y"` or `"${y}y ${m}m"`).
  - **Deceased & estimated:** for deceased animals, freeze age at `deathDateIso` if known (else omit badge). If record carries an estimated-DOB flag, prefix `~` and `"about "` in `spokenLabel`.
  - **Stage hint:** compute `stageHint` ONLY from `opts.speciesThresholds` if reachable; otherwise omit `stageHint` (never apply rabbit defaults to goats).
- **UI:** append compact `text-xs` pill (`>= 4.5:1` contrast) in `HerdListCard.tsx` metadata and `BenchScreen.tsx` animal header, with `aria-label={badge.spokenLabel}` and `title={badge.spokenLabel}`.

## Slices
- **Slice A:** Create `src/domain/ageBadge.ts` + Vitest tests (DST/timezone, leap-day, DOB today, future/impossible → `null`, deceased freeze, estimated flag, species thresholds vs omitted) + render pill in `HerdListCard.tsx` and `BenchScreen.tsx`.

## A11y (delta from WO-COMMON)
- Every badge MUST carry `aria-label={badge.spokenLabel}` (screen readers say `"11 weeks old"`, not `"11 double-u"`). Minimum `text-xs` (`>=12px`).

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:reflow && npm run verify:layers && npm run build`
Browser (`360px` + `1280px`): verify 14-day kit (`14d`), 10-week junior (`10w`), 16-month adult (`1y 4m`), and blank DOB (renders nothing, no layout shift).
- [ ] Timezone/DST/leap tests pass  [ ] Future/malformed → `null`  [ ] Spoken label always  [ ] No layout shift at `360px`.

## Stop if
Species parameters are not reachable from the card — ship age label without `stageHint` and report.
