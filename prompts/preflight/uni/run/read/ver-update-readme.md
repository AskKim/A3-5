# Version Update

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** Bumps the version everywhere it is written down and rolls the changelog, so all five version strings agree — and proves it with `npm run -s verify:versions` instead of by reading five files.

- **You need this step when:** once per release, before any tag exists.
- **How often:** every release.
- **Which assistant runs it:** AI Studio or Freebuff (release step 3 of 5).
- **How you know it worked:** `OK [ver-update] files=<count>` with the five recorded values.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/ver-update.md`
- **Step ID:** ver-update - **Type:** REUSABLE (once per release via the duplicate guard) - **Phase:** A (ai-studio)
- **Run it when:** once per release, before any tag exists.
- **Reads:** `package.json`, `public/version.json`, `public/status.json`, `src/domain/upgradeGate.ts`, `android-wrapper/app/build.gradle.kts`, `android-wrapper/wrapper.properties`, `fastlane/metadata/android/en-US/changelogs/`.
- **Writes:** the five version strings, `CHANGELOG.md`, the Fastlane changelog for the new `versionCode`, the `ROADMAP.md` release section, and `reports/ver-update.md` every run (`## Verdict`, `## Inventory`, `## Unresolved`, `## Files Changed`, `SEVERITY:` line).
- **Pass signal:** `OK [ver-update] files=<count>` with the five recorded values.
- **Fail signal:** `STEP_BLOCKED [ver-update]: ...`.
- **Notes:** `releaseReadiness.test.ts` hardcodes the current version string and the newest `changelogs/<versionCode>.txt` filename, so a bump is a test edit too. `schemaVersion` / `minDirectUpgradeSchema` move only on a real storage-schema change.

## Version Checklist

`npm run -s verify:versions` is the machine form of every line below; run it instead of eyeballing them.

- [ ] `package.json` `version` — the string every other file follows.
- [ ] `public/version.json` `appVersion` = `src/domain/upgradeGate.ts` `CURRENT_APP_VERSION` = `android-wrapper/app/build.gradle.kts` `versionName` = `android-wrapper/wrapper.properties` `pedigree.wrapper.versionName` = that same string.
- [ ] `pedigree.wrapper.versionCode` — same integer in `android-wrapper/wrapper.properties` and the `wrapperProp` fallback in `build.gradle.kts`, strictly larger than the last shipped APK.
- [ ] `fastlane/metadata/android/en-US/changelogs/<versionCode>.txt` — a new file, never overwritten, under 500 characters.
- [ ] `public/version.json` `schemaVersion` = `CURRENT_BACKUP_SCHEMA_VERSION` in `src/domain/models.ts`, and `minDirectUpgradeSchema` is no greater. Move either only when stored data actually changed shape.
- [ ] `public/version.json` `releaseNotes` — 20–280 characters describing this release.
- [ ] `public/status.json` — `allowUpdates: true`, and this version is absent from `revokedVersions`.
- [ ] `src/domain/__tests__/releaseReadiness.test.ts` — pins the new version string and `changelogs/<versionCode>.txt`.
- [ ] `CHANGELOG.md` — new `## v<version> - <date>` section at the top.

## Alpha, Beta, Stable

- **Alpha (`x.y.z-alpha.N`)** — schema, backup format, routes and screens may all still move; an alpha can be replaced without a migration and nothing is promised across alpha builds, so `schemaVersion` bumps freely here.
- **Alpha → Beta** — when the schema is frozen for this release line (one migration path from the last published alpha), no data-loss bug is open, export → import round-trips on a real device, and only polish is left.
- **Beta (`x.y.z-beta.N`)** — schema, backup format and deep links stop changing; a beta must upgrade cleanly from the previous beta and from the last published alpha. Copy, layout, bug fixes and additive (defaulted) fields are still fine, but a `schemaVersion` bump now needs its migration in the same release.
- **Beta → Stable** — a full beta cycle without a schema or data-loss fix, the store listing and screenshots current, and the upgrade path from the last stable tested.
