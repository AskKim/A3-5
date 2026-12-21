SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — plain Herd banner words (HERD-BANNER-WORDS-1), 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `HERD-BANNER-WORDS-1`, plain labels for the two hard words left on the Herd backup banner in boot-locked `src/App.tsx`.
**Base:** fresh `origin/main` `ad7e40a1f`.
**Chat / branch:** Freebuff chat `freebuff/e94068b7902311c0b27aa7cc`.

## PART 1 — FOR HUMANS

The Herd backup banner had two hard labels in `src/App.tsx`: `Save to Vault` and `Snooze 24h`. They are now:

- `Save to Vault` → `Save a backup`
- `Snooze 24h` → `Remind me in 24 hours`

These match the plain labels already used on the Home banner. The buttons keep the same click handlers, the same `Saving...` state, the same 24-hour snooze value, and the same banner conditions. No vault or snooze logic changed. No route, data, gate, ceiling, bundle budget, prompt or live deploy changed.

The edit was explicitly requested and allowed by the boot-entry rules, so the same boot lock stays in place for the same three files. `npm run relock:boot -- --write` re-pinned only the `src/App.tsx` SHA-256 in `src/domain/bootEntryLocks.ts` and `EXTRACTION_INVENTORY.md` §0.2.

### Checks

- `npm run relock:boot -- --write`: PASS; pinned `src/App.tsx` at `bdf06e5582dfe1ebd647538e9ae2600ad911953dbd5565e529c2fdc427445fe2`; `src/main.tsx` and `index.html` unchanged.
- `npm run verify:gates`: PASS.
- `npm run lint`: PASS.

### Skipped

- `npm run verify:android` was skipped because this change touches no version, manifest flag, bridge name, `gradle.properties` or `src/native/pedigreeBridge.ts`. That gate would read `package.json`, `public/version.json`, `android-wrapper/gradle.properties`, `android-wrapper/app/build.gradle.kts`, `android-wrapper/app/src/main/AndroidManifest.xml`, the Gradle wrapper files, `src/native/pedigreeBridge.ts` and `src/native/pedigreeBridge.test.ts`.

### Not run

- No coverage run.
- No browser walk.
- No separate bundle-budget command; no ceiling or budget was changed.
- No live deploy.

## PART 2 — FOR AI / DEVELOPERS

- Changed two visible string literals in `src/App.tsx` only; no logic lines changed.
- Re-pinned `src/App.tsx` only in `src/domain/bootEntryLocks.ts` and `EXTRACTION_INVENTORY.md` §0.2 via `npm run relock:boot -- --write`.
- `src/domain/humanAttentionRegister.ts` still quotes the old labels in a historical finding note; it was left alone.
