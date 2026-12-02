# `useWorkspaceStore` Public Contract

Every screen reaches the store through one context value, so a dropped or renamed key is a silent
runtime break. `src/hooks/__tests__/storeContract.test.ts` freezes the key set;
`src/hooks/__tests__/storeContract.keys.json` is the snapshot it compares against.

## Rules

- Adding a key is allowed. Removing or renaming one is a breaking change for consumers.
- **Any change to the snapshot needs a changelog line below, plus an updated key count and hash.**
  `npm run verify:contract` fails when the snapshot and this file disagree, so a key change cannot
  land without a recorded reason.
- The hash is SHA-256 of the snapshot file's exact bytes, computed in the repo root with
  `node -e "const fs=require('fs'),c=require('crypto');console.log(c.createHash('sha256').update(fs.readFileSync('src/hooks/__tests__/storeContract.keys.json')).digest('hex'))"`.

## Current

- Keys: 201
- SHA-256: b5bf28f64dbc43a74e7f2d54659e993a3174c37b5c62ada392d3916e31ca3e57

## Changelog

- 2026-11-27 · 200 keys · Initial freeze of the return surface before the facade refactor (IMP-101).
- 2026-11-28 · 200 keys · Key set unchanged. `resolveSyncConflict` now also accepts a list of ids so the Field Collision Review Log can clear a whole queue in one merge (IMP-111, IMP-113); recorded because the consumer-facing signature widened.
- 2026-11-28 · 200 keys · `commitBarnBenchEntry` is renamed `commitBenchEntry` as the bench engine and screen drop the barn prefix; the key count is unchanged and every consumer moves in the same change (IMP-221).
- 2026-12-02 · 201 keys · `goBack` joins the surface: the shell's Settings Back returns where the keeper came from (650ebd36) added the key but not this snapshot, which left `storeContract.test.ts` red on main until the error-logging handoff's first row repaired it. One key added, none removed or renamed.
