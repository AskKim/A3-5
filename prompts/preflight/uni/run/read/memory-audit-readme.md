# Memory Audit

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** Looks for the things that make the app slow or crash on a cheap phone — loading a whole table at once, timers and listeners nobody switches off, photos that are never released — and writes them down. It changes nothing.

- **You need this step when:** every sweep, and after any change to storage, sync, photo handling, the service worker or the Kotlin shell.
- **How often:** every sweep (Phase A, `[REUSABLE]`).
- **Which assistant runs it:** AI Studio or freebuff — it needs no shell, browser, profiler or dev server.
- **How you know it worked:** `OK [memory-audit] crit=<n> warn=<n> info=<n>`, with a report that separates "fix this" from "this is deliberate".
- **What it is not:** it is not a heap measurement. It reads code paths; a device profile is a separate, owner-run check.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/memory-audit.md`
- **Step ID:** `memory-audit` | **Type:** `REUSABLE` | **Phase:** A | **Runners:** `ai-studio`, `freebuff`
- **Writes:** `prompts/preflight/uni/reports/memory-audit.md` (overwrite, ≤ 60 lines) and exactly one line appended to `prompts/preflight/uni/reports/_triage.md`
- **Reads:** `src/`, `public/`, `src/sw.ts`, `vite.config.ts`, `index.html`, `scripts/chunk-budget.json`, `scripts/verify-memory-budget.ts`, `android-wrapper/**/*.kt` — same exclusions as the structural audit
- **Grep set first:** `useEffect`, `indexedDB`, `getAll(`, `openCursor(`, `createObjectURL`, `addEventListener`, `setInterval`, `setTimeout`, `ResizeObserver`, `MutationObserver`, `toDataURL`, `readAsDataURL`, `btoa(`, `.export()`, `persistToDiskLocked`, `stripPhotoDataUrlsFromSnapshot`, `thumbnailDataUrl`, `dehydrateMirrorPhotos`
- **Pair before you read:** `add`/`removeEventListener`, `set*`/`clear*`, `createObjectURL`/`revokeObjectURL`. A mismatch is a lead, not a finding: this repo installs some listeners once per session on purpose
- **Rules:** unbounded loads (full `getAll` into state or a retained array, or a peak that is the full table before trimming), leaked hooks, retained media, and closure/bundle bloat
- **Known-intentional (verify the guard, then skip):** `crashLogger` `handlersInstalled`, `storageProtection` `browserConnectivityHooksAttached`, `breederShowcase` popup template, `pwaUpdateManager` per-install handlers, `capturedIdeasStore` 500-entry cap, tesseract.js dynamic worker, full-snapshot hydration with the 80%-heap photo-cache watchdog, and every Kotlin `postDelayed` paired with `removeCallbacks`
- **Rules 8–10:** every retained collection names its cap; mirrors and backups carry no full-res media and name their rebuild cadence; `npm run verify:memory` is the evidence and this step is its single owner (other steps quote this report's `BUDGET:` line), and a missing or weakened assertion is itself a finding
- **Triage line:** `MEMORY: FLAG (crit=<n> warn=<n>) — <YYYY-MM-DD> -> prompts/preflight/uni/reports/memory-audit.md`, or `MEMORY: PASS — <YYYY-MM-DD> -> prompts/preflight/uni/reports/memory-audit.md`. A `WARN` flags; only an all-INFO report passes
- **Honesty requirement:** the report says no heap was measured, so its claims are code-path arguments, and anything not inspected (Kotlin without a shell, `tier1-only`) is named rather than implied clean
