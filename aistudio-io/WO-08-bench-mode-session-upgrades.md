# WO-08: Bench Mode Session Upgrades

- **Brainstorm ID:** `#6` (Rank #8 in `brainstorm-biggestwins.md`)
- **Bucket:** `Now` (visible in keeper build — `bench` is `active`)
- **Slices:** 2 small slices

> +`WO-COMMON.md` (read once). Below: WO-specific only.

## Goal
Make `BenchScreen` survive Android phone tab reloads without losing green session checkmarks, show a live **weight delta badge** next to `Current:` (e.g., `+4 oz since 12/01`), and add a 1-tap **"Repeat Last Entry"** shortcut for routine rows (nail trims, identical notes, or quick checks).

## Read first only
1. `src/components/BenchScreen.tsx` (lines 120–210, 300–400, and search `Current:` / `notesInput` — do NOT read all 1477 lines at once!)
2. `src/components/bench/` (list directory first if needed; only read a file if directly touched)

## Do NOT Touch
- Do NOT rewrite `BenchScreen` queue/navigation/saving logic — keep all 3 additions strictly additive!
- Do NOT share session checkmarks across species (strict species isolation!).

## Design (copy exactly)

### 1. Reusable Session Persistence Helper (`src/domain/benchSession.ts`)
Pure logic + tiny storage wrapper so any future sequential barn-walk screen can reuse it!
```ts
export interface BenchLastEntryTemplate {
  notes?: string;
  weightValue?: string;
  weightUnit?: string;
  actionTag?: string;       // Optional trim/care action label
  savedAt: string;          // ISO timestamp
}
export interface BenchSessionSnapshot {
  version: 1;
  species: string;
  dateKey: string;          // YYYY-MM-DD local date (auto-reset prompt if from earlier day!)
  loggedMap: Record<string, string[]>;
  lastEntry?: BenchLastEntryTemplate;
}
export const BENCH_SESSION_KEY_PREFIX = 'pedigree.benchSession.v1.';
```
- Pure functions:
  - `loadBenchSession(species: string, todayKey: string): BenchSessionSnapshot` (returns clean empty snapshot if JSON corrupt or storage blocked)
  - `saveBenchSession(snapshot: BenchSessionSnapshot): void` (safe `try/catch`)
  - `clearBenchSession(species: string): void`
  - `computeWeightDeltaSummary(currentWeight, previousWeight, previousDate): { text: string; isDrop: boolean } | null`
    - Example output: `"+4.0 oz since 12/01"` (`isDrop: false`) or `"-3.5 oz since 12/01"` (`isDrop: true`).
    - Return `null` when fewer than 2 weights exist or units cannot safely match.
- **Day rollover rule:** If stored `dateKey !== todayKey`, show a calm inline strip *"Resume yesterday's checks or Start fresh?"* — never silently wipe the keeper's progress AND never silently mix yesterday's checkmarks into today!

### 2. Three Minimal Additions in `BenchScreen.tsx`
1. **Persistent `loggedSessionMap`**: initialize from `loadBenchSession(activeSpecies, todayKey)` and persist on update (plus a subtle **"Clear Session"** button when `>0` items are checked, using inline confirm — no `window.confirm`!).
2. **Weight Delta Badge**: right next to `Current:`, render `delta.text`. If `delta.isDrop`, pair amber/warning style with **text/icon** (`↓` drop warning — never color alone!).
3. **Repeat Last Entry button**: when `lastEntry` exists and current animal inputs are blank, show a 1-tap **`Repeat last`** button that fills the note/weight/action fields for preview (user still taps **Save** — never auto-saves blindly!).

## Slices

### Slice A — Pure `benchSession.ts` + Unit Tests
1. Create `src/domain/benchSession.ts` + Vitest tests (species isolation, corrupt JSON recovery, positive/negative/zero weight delta, unit mismatch returns `null`, same-day vs prior-day detection).

### Slice B — Wire Into `BenchScreen.tsx`
1. Connect `loadBenchSession` / `saveBenchSession` / `clearBenchSession` in `BenchScreen.tsx`.
2. Render weight delta badge next to `Current:`.
3. Add **`Repeat last`** button (prefill only, never auto-commit) + prior-day Resume/Start-fresh strip.

## A11y (plus WO-COMMON baseline)
- **Repeat last**, **Start fresh**, **Resume**, and **Clear Session** buttons: `min-h-11` (`>= 44px`).
- Weight delta badge uses explicit `↑` / `↓` / `→` text + readable contrast (`>= 4.5:1`), never color alone.
- Minimum text size stays readable (avoid adding new `10px` micro-labels — use `text-xs` / `text-sm`!).
- Announce *"Filled from last entry — tap Save to record."* via `role="status"` `aria-live="polite"`.
- Zero horizontal overflow at `360px` width.

## Verify
```bash
npm run verify:fast && npm run verify:a11y-targets && npm run verify:reflow && npm run verify:layers && npm run build
```
Visual check: at **360px** and **1280px**, log a Bench entry for 1 animal, reload the browser tab, confirm green checkmark + `Repeat last` survive, switch species to confirm zero bleed-over, and verify a weight drop shows the `↓` alert text clearly.

Report per WO-COMMON; WO-specific: Reply in 3–5 short lines: files changed, reload & species-isolation test result, browser check result, `Verified: PASS/FAIL`, `Need from you:`.

## Addendum (2026-12-25)

- **Changed since creation:** weight ruling landed — delta badge uses stored grams, display follows keeper unit; `9.5` is decimal, `9#5` is lb/oz in any repeat-entry weight field. Draft-recovery work landed — session persistence must not fight draft restore (draft wins for in-progress animal).
- **Edge cases:** previous weight same day (delta vs last prior entry, labelled); weight edited/deleted after session check (checkmark stays, delta recomputes); animal archived mid-session; dateKey timezone travel (local date, resume prompt covers it).
- **Acceptance:** [ ] reload preserves checks [ ] species isolation [ ] prior-day prompt, never silent mix/wipe [ ] repeat-last prefills only.
- **Stop if:** BenchScreen was split into bench/ components — wire into the owning component, don't duplicate state.
