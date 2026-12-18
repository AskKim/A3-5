SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — OFFLINE-NET-4 About releases link is not a fault (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Job 45's network walk recorded `OFFLINE-NET-4`: with Manual App Offline Mode on, clicking Settings → About → `Project releases and app updates` opened `https://github.com/AskKim/Pedigree/releases` in a new tab. The walk also shows the About dialog made 0 requests when it opened (step 7).

I checked the code. The About dialog does not fetch the releases page or the GitHub API. The URL exists only as the constant `RELEASES_URL` (`src/components/AboutModal.tsx` line 33), and `handleOpenReleases` (lines 56-60) runs only on a click of the button at line 242. It calls `platformBridge.openExternalUrl?.(RELEASES_URL)`, or `window.open(RELEASES_URL, '_blank', 'noopener,noreferrer')` when the bridge declines. No other file in `src/` fetches a GitHub releases URL or the GitHub API.

The request is a user-initiated outside link that the keeper asks for by clicking the button. It is not an app update check, so it is not a request the app should hold while the switch is on. The switch notice already names it: *"Outside links, sign-in pages, and shares sent to the app."* (`src/components/development/RuntimeSyncWorkspace.tsx` line 188).

**Outcome: not a fault. No behaviour change and no code change.** The defect rows are updated in `OFFLINE_SWITCH_NETWORK_LOG_2026-12-17.md` — retired 2026-12-18; fixed in `e062ac391` and `db9aaacf7`; see docs/agent/state/offline-switch-network-log-2026-12-17.md. `OFFLINE-NET-1` (`GET /settings/`) and `OFFLINE-NET-3` (`GET /sw.js`) stay recorded as before; `OFFLINE-NET-2` stays fixed in `db9aaacf7`.

### Proof

- Code: `src/components/AboutModal.tsx` `RELEASES_URL` (line 33), `handleOpenReleases` (lines 56-60), footer button `onClick={handleOpenReleases}` (line 242). The file has no `fetch`, and no source file fetches a GitHub releases URL or the GitHub API.
- Switch notice: `src/components/development/RuntimeSyncWorkspace.tsx` line 188 lists outside links.
- Existing behaviour test: `src/components/__tests__/aboutModal.render.test.tsx` passed (11 tests); it checks the bridge path and the `window.open` fallback to the same releases URL in a new tab.
- No new test: the request happens only on a real click, so it is not a fault to gate.
- Boot budget: no source changed, so the keeper boot closure stays at 1213 KiB (ceiling).

### Checks run

- `npx vitest run src/components/__tests__/aboutModal.render.test.tsx` — PASS.
- `npx tsc --noEmit` — exit 0.
- `npm run verify:gates`, `npm run verify:bundle-budget`, `npm run verify:landing-tree`, `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:wire-index` — PASS.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `OFFLINE-NET-4`, recorded in `OFFLINE_SWITCH_NETWORK_LOG_2026-12-17.md` — retired 2026-12-18; fixed in `e062ac391` and `db9aaacf7`; see docs/agent/state/offline-switch-network-log-2026-12-17.md.
- **Decision:** not a fault. `GET https://github.com/AskKim/Pedigree/releases` is opened only by a deliberate click on the About footer button (`src/components/AboutModal.tsx` line 242 -> `handleOpenReleases` lines 56-60 -> bridge `openExternalUrl` or `window.open(..., '_blank', 'noopener,noreferrer')`). `RELEASES_URL` at line 33 is the only releases URL in the code, no `fetch` targets it, and the About dialog made 0 requests on open in walk step 7. The five-path notice names outside links at `src/components/development/RuntimeSyncWorkspace.tsx` line 188.
- **Code changed:** none. Not a fix, so no red-first test and no source, test, budget, ceiling, gate or notice change.
- **Files edited:** `docs/agent/findings/OFFLINE_SWITCH_NETWORK_LOG_2026-12-17.md` (defect rows and outcome), `docs/agent/state/offline-switch-network-log-2026-12-17.md` (outcome pointer), this page, `docs/agent/README.md` and `docs/README.md` (state page row), `docs/agent/team/wire/chats.md` (wire entry via the helper), `docs/agent/team/wire/INDEX.md` (rebuilt by the helper).
