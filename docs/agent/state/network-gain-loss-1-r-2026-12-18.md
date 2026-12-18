SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `NETWORK-GAIN-LOSS-1-R` deep-path connectivity probe

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The connectivity probe in Settings → Developer → Runtime & Sync now asks the app's own base address
for `version.json` instead of asking beside the current page. Before this fix, pressing **Test Live
Reachability & Time** from `/herd/` asked for `/herd/version.json`, got a 404 or HTML, and reported
the connection as unreachable / captive even on working Wi-Fi. From any deep route it now reaches
`/A3-5/version.json` (or `/version.json` on the root build) and reports Reachable / online.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `NETWORK-GAIN-LOSS-1-R`, row in `docs/plans/workorder-network-gain-loss-1.yaml`,
  recorded from `docs/agent/findings/NETWORK_FRESH_EYES_2026-12-18.md`.
- **Fix commit:** `cd08b83a5` — `src/storage/storageProtection.ts` (`probeNetworkConnectivity`) now
  builds the default probe URL from `import.meta.env.BASE_URL` with a trailing slash, so a deep
  route never changes where the manifest is read; a supplied `probeUrl` still wins. The Developer
  Runtime & Sync wording in `src/components/development/RuntimeSyncWorkspace.tsx` now names
  `version.json` and `status.json` without the old `./` prefix.
- **Red-first failing check:** `src/storage/__tests__/storageProtection.test.ts` →
  `probeNetworkConnectivity > asks the app base for version.json from a deep route (NETWORK-GAIN-LOSS-1-R)`.
  On `05f329df7` with `BASE_URL=/A3-5/` and page `/A3-5/herd/`, the probe requested
  `./version.json?...`; the fetch stub answered 404 for anything other than `/A3-5/version.json`,
  so the test failed on `url.startsWith('/A3-5/version.json?')` and the snapshot would be
  `captive_or_unreachable` instead of `reachable` / `online`. After the fix it passes.
- **Checks:** focused suites `storageProtection.test.ts`, `es2018AndPwaUpdate.test.ts` and
  `pwaUpdateManager.test.ts` — 3 files / 78 tests pass; `npx tsc --noEmit` passes. Gates and landing
  checks are recorded in the final landing report.
- **Scope:** no other defect row, master prompt, gate, ceiling or boot-locked file was changed.
- **Limits:** the deep-route proof is a jsdom storage test with a stubbed `fetch`; no live browser
  walk at 390 x 844 was run for this row.
