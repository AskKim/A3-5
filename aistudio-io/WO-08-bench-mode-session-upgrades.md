# WO-08: Bench Mode Session Upgrades

- **Bucket:** `Now` (keeper build — `bench` is `active`) | **Slices:** 2
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Persist `BenchScreen` session checkmarks across phone reloads (per species), show a live **weight delta badge** beside `Current:` (e.g. `+4.0 oz since 12/01`), and add a 1-tap **Repeat last** prefill shortcut for routine rows.

## Read first
1. `src/components/BenchScreen.tsx` (lines 120–210, 300–400 + grep `Current:` / `notesInput` — do NOT read full file)
2. `src/components/bench/` (list directory; read only files directly touched)

## Do NOT
- Do NOT rewrite `BenchScreen` queue/navigation/saving logic (strictly additive).
- Do NOT share session checkmarks across species, or auto-save when tapping **Repeat last**.
- Do NOT fight draft recovery (draft restore wins for an in-progress animal).

## Spec
- **Pure helper `src/domain/benchSession.ts`** (zero React/DOM imports except storage wrapper):
  ```ts
  export interface BenchLastEntryTemplate {
    notes?: string; weightValue?: string; weightUnit?: string; actionTag?: string; savedAt: string;
  }
  export interface BenchSessionSnapshot {
    version: 1; species: string; dateKey: string; // Local YYYY-MM-DD
    loggedMap: Record<string, string[]>; lastEntry?: BenchLastEntryTemplate;
  }
  export const BENCH_SESSION_KEY_PREFIX = 'pedigree.benchSession.v1.';
  ```
  - `loadBenchSession(species, todayKey)` (corrupt JSON → clean empty snapshot), `saveBenchSession(snapshot)`, `clearBenchSession(species)`.
  - `computeWeightDeltaSummary(currentGrams, previousGrams, previousDate, displayUnit): { text: string; isDrop: boolean } | null`
    - Compute from stored grams; format in keeper's display unit (e.g. `"+4.0 oz since 12/01"`, `"-3.5 oz since 12/01"`). Return `null` if `< 2` weights or invalid.
    - Weight input in repeat-entry obeys `9.5` = decimal, `9#5` = lb/oz.
  - **Day rollover:** if stored `dateKey !== todayKey`, show calm inline strip *"Resume yesterday's checks or Start fresh?"* — never silently wipe or mix days (also covers timezone travel).
- **Three additive UI updates in `BenchScreen.tsx`** (or owning `bench/` component):
  1. Persist `loggedSessionMap` per `activeSpecies` + **"Clear Session"** button when `> 0` checked (inline confirm).
  2. Weight delta badge beside `Current:`: pair `↑`/`↓`/`→` text with contrast (`>= 4.5:1`, `text-xs`/`text-sm`, no `10px` text).
  3. **`Repeat last`** button when `lastEntry` exists and current inputs are blank (prefill only; keeper taps **Save**).
- **Edge cases:** same-day previous weight (delta vs last prior entry, labeled); weight edited/deleted mid-session (checkmark stays, delta recomputes); animal archived mid-session.

## Slices
- **Slice A:** Create `src/domain/benchSession.ts` + Vitest tests (species isolation, corrupt JSON, gram-based +/-/0 delta, same-day vs prior-day rollover).
- **Slice B:** Wire persistence, weight delta badge, **Repeat last**, and prior-day prompt into `BenchScreen.tsx` (preserving draft-recovery precedence).

## A11y (delta from WO-COMMON)
- Weight delta uses `↑`/`↓`/`→` text, never color alone; minimum `text-xs`/`text-sm`.
- Live announcement on prefill: `"Filled from last entry — tap Save to record."`

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:reflow && npm run verify:layers && npm run build`
Browser (`360px` + `1280px`): log 1 Bench entry, reload tab (checkmark + `Repeat last` survive), switch species (zero bleed), verify weight drop shows `↓`.
- [ ] Reload preserves checks  [ ] Species isolation  [ ] Prior-day prompt (no silent mix/wipe)  [ ] Repeat-last prefills only.

## Stop if
`BenchScreen` state moved into `bench/` child components — wire into the owning component; do not duplicate state.
