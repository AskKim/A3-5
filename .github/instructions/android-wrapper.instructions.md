---
applyTo: "android-wrapper/**"
---
**Last-Edited:** 2026-12-02 · **Canonical source:** `AGENTS.md` §2 — when this file and that section disagree, `AGENTS.md` wins.

- `android-wrapper/` is strictly a thin native Kotlin WebView shell serving the compiled React PWA (`dist/` -> `assets/www/`).
- Never recode the React PWA in Kotlin, and never add Google Play Services, Firebase, Capacitor, or analytics SDKs.
- Keep `versionName` in `android-wrapper/app/build.gradle.kts` synced with `package.json` and `public/version.json`.
