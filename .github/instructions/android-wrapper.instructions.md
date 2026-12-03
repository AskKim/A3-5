---
applyTo: "android-wrapper/**"
---
**Last-Edited:** 2026-12-02 · **Canonical source:** `AGENTS.md` §2 — when this file and that section disagree, `AGENTS.md` wins.

- `android-wrapper/` is strictly a thin native Kotlin WebView shell serving the compiled React PWA (`dist/` -> `assets/www/`).
- Never recode the React PWA in Kotlin, and never add Google Play Services, Firebase, Capacitor, or analytics SDKs.
- Keep `versionName` in `android-wrapper/app/build.gradle.kts` synced with `package.json` and `public/version.json`.
- Hard stops for every edit here: no `as any`, `@ts-ignore` or `@ts-expect-error` — resolve the type; the boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html`) stay untouched; the reply opens with the `PLANS:` line, claims before it starts (`npm run plans:claim -- claim --plan handoff-<topic> --mine <label>`), syncs at each block boundary (`npm run handoff:sync`) and closes with `Verified:` and `Need from you:` — `AGENTS.md` §5.3, §7, §8.
