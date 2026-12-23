# MANUAL-OFFLINE-PROOF-1 — the way out of Manual Offline Mode, and the docs that stay true (2026-12-23)

**State page for:** `MANUAL-OFFLINE-PROOF-1` (work order `AskKim/staging` `plans/workorder-manual-offline-proof.yaml`).
**Kind:** exit walk plus docs only. No app file changed: no switch, keeper sentence, note in `src/components/development/RuntimeSyncWorkspace.tsx`, gate, cap, ceiling, boot lock, deploy file, prompt or `AGENTS.md`. The scratch marker build B changed only `Settings (second build)` in `src/hooks/workspaceStore/workspaceRoutes.ts` and was restored with `git checkout --` before any commit.
**Base:** fresh `origin/main` `c20e4ec4f` (branch `freebuff/manual-offline-proof-1`).
**Keeper build A:** base `/`, entry `assets/index-CKTN2yqA.js`, precache 125 entries (4650.09 KiB).
**Marker build B:** entry `assets/index-CzwdFe0j.js`, precache 125 entries (4650.11 KiB); 81 precached files differ between A and B.
**Browser:** headless Chromium (Playwright build 1255), fresh persistent profile per width. Local static server on `127.0.0.1:3014` with an active-build switch and a JSON request log.
**Screenshots:** `docs/agent/state/manual-offline-proof-2026-12-23/` (4 files, 2 per width).

## PART 1 — FOR HUMANS

### Exit walk (same at 390 × 844 and 1280 × 900)

Counts are requests the server received. The switch was turned off through the app's own screen: Settings → Developer → `Open All Sections` → Connectivity Governor → `Disable Manual Offline Mode`.

| Step | Worker state (active, waiting, installing) | Precache entries | `A new version is ready` or `Update ready` | Entry file | Server request log |
| --- | --- | --- | --- | --- | --- |
| Install A; finish Getting Started; open Developer | active `sw.js` (activated); waiting none; installing none | 125 | No | `assets/index-CKTN2yqA.js` | 0 after the page settled |
| Press `Enable Manual Offline Mode` | active `sw.js`; waiting none; installing none | 125 | No | `assets/index-CKTN2yqA.js` | 0 requests after the press |
| Publish B; one reload with the switch on | active `sw.js`; waiting none; installing none | 125 | No; `A newer offline helper was downloaded.` shows | `assets/index-CKTN2yqA.js` | 1 `GET /sw.js`; 0 new-build files; 0 documents |
| Press `Disable Manual Offline Mode`; watch 30 s without reload (31.6 s at 390, 31.8 s at 1280) | active `sw.js`; waiting none; installing none for all 30 samples | 125 | No; `A newer offline helper was downloaded.` stays; no Apply button | `assets/index-CKTN2yqA.js` (screen stays on Developer) | 0 requests; 0 page loads; flag `pedigree_manual_offline_v1` is `"false"` from 1 s |
| One reload after the switch off | active old `sw.js` activated; installing new `sw.js` during install; waiting `installed` briefly; then active new worker; 2 page loads | 125 → 207 during install → 125 after activate | No `A new version is ready` or `Update ready`; `App Update Ready` shows briefly while waiting and the app auto-applies | `assets/index-CzwdFe0j.js`; title `Settings (second build) — The Free Pedigree Project` | 95 requests: 3 `GET /sw.js`; 2 `GET /settings/`; 1 `GET /index.html`; 81 new-build `/assets/*.js`; 2 `GET /build.json`; 3 `GET /version.json`; 3 `GET /status.json` |

The 207 precache count was sampled during install at 390; at 1280 the samples reached 201 before the cache returned to 125 after activate.

**The way out:** turning the switch off alone makes no request and starts no update check within 30 s. One reload is the plain step that brings build B: it loads B's entry from the origin, the new worker installs, and the app auto-applies and reloads onto build B. There is no stuck state. A second named door on the same screen is `Check Release Manifest Now`; it was not pressed in this walk.

### Screenshots

![390 × 844: Manual Offline Mode off, Developer screen on build A after the 30 s watch](./manual-offline-proof-2026-12-23/offwatch-390.png)

![390 × 844: Settings on build B after one reload](./manual-offline-proof-2026-12-23/afterreload-390.png)

![1280 × 900: Manual Offline Mode off, Developer screen on build A after the 30 s watch](./manual-offline-proof-2026-12-23/offwatch-1280.png)

![1280 × 900: Settings on build B after one reload](./manual-offline-proof-2026-12-23/afterreload-1280.png)

### Doc sweep — old words and the old file-count claim

| Hit | Kind | Action |
| --- | --- | --- |
| `docs/agent/state/SITE_FIELD_GUIDE.md` line 35 (Offline row, old five-bullet note list) | Current guide | Fixed: the old five-item list is replaced with today's behaviour (newer helper download and its notice, keeper clicks still use the network, airplane-mode line). |
| `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt` (index rows for `OFFLINE-SW-PRECACHE-2026-12-22.md` and `OFFLINE-NOTE-STALE-2026-12-23.md`, old newer-build file-count figures) | Current index rows | Fixed: the old file-count figures and wording are removed; the rows still describe the dated pages without the claim. |
| `docs/agent/state/OFFLINE-NOTE-STALE-2026-12-23.md`, `docs/agent/state/OFFLINE-SW-PRECACHE-2026-12-22.md`, `docs/agent/state/SHAPE-45-OFFLINE-SILENCE-2026-12-22.md` | Dated history pages | Left. |
| `docs/agent/V3_TAG.md` | Leave file named by the order | Left. |
| `docs/agent/team/wire/chats.md`, `docs/agent/team/wire/bo.md` | Dated wire entries | Left as history. |
| `docs/agent/rules/RULE_DETAILS.md`, `docs/agent/state/spaghetti-w2-unused-exports-2026-12-20.md` | False matches on other numbers (`1,782 files`, `80 files`) | Left. |

No test pinned the old note bullets or the old file-count claim, so no test changed.

### Walk rule added

The bold paragraph at the end of PART 1 of `docs/agent/rules/MEASURING.md`, just before `## PART 2`:

> **A walk's requests:** count requests the server received, not browser events. Walk through the keeper's own screens at 390 x 844 and 1280 x 900, never by calling a raw link or fetch from outside the app; name any external page the walk opened.

## PART 2 — FOR AI / DEVELOPERS

### Method

1. Fresh `npm run build` on `c20e4ec4f`; copied `dist/` to `/tmp/mop-a`.
2. Marker build B: set `settings: 'Settings (second build)'` in `src/hooks/workspaceStore/workspaceRoutes.ts`, ran `npm run build`, copied `dist/` to `/tmp/mop-b`, restored the file with `git checkout --`.
3. Server `/tmp/mop-server.mjs` on `127.0.0.1:3014` reads `/tmp/mop-active.txt` (`a` or `b`) per request and logs `{t, m, p, q, active}` as JSON lines; a file missing from the active build falls back to the other build.
4. Fresh persistent profile per width (390 × 844, 1280 × 900). Finished Getting Started with the empty workspace (`Keep ...`, `Keep ...`, `Add your first animal`, `Finish setup`), opened Settings → Developer → `Open All Sections`, pressed `Enable Manual Offline Mode`, waited for an activated worker with 125 precache entries.
5. Published B by writing `b` to `/tmp/mop-active.txt`, reloaded, waited 6 s, recorded state and log.
6. Reopened Developer, pressed `Disable Manual Offline Mode`, watched 31.6–31.8 s (30 one-second samples, kept at every signature change), then did one `page.reload()` and sampled state every 150 ms for 9.2–10.4 s until two loads had settled.
7. Walk script `/tmp/mop-walk2.cjs`; results `/tmp/mop-walk-{390,1280}.json`; console errors 0 and page errors 0 at both widths.

### Exact states (both widths unless noted)

- Before publish: active `sw.js` activated, waiting null, installing null, controller `sw.js`, precache 125, entry `assets/index-CKTN2yqA.js`, `pedigree_manual_offline_v1 = "true"`.
- Publish reload log: `{"GET:/sw.js":1}` only; page title stayed `Settings — ...`, entry stayed A, `A newer offline helper was downloaded.` true, no `A new version is ready` / `Update ready` / `App Update Ready`, no Apply button.
- 30 s watch after switch off: samples at 1, 2, 5, 10, 15, 20, 25 and 30 s; every sample active `sw.js` activated, waiting null, installing null, precache 125, `pedigree_manual_offline_v1 = "false"`, body shows `Enable Manual Offline Mode`, helper sentence true, no new-version text, no Apply button; 0 server log lines, 0 page loads.
- Reload timeline at 390: at +435 ms the page title is `Settings — ...` and `index-CzwdFe0j.js` is in the performance resources; installing new `sw.js` at +1008 ms while the old active worker stays activated; precache entries grew 127, 128, 139, 149, 161, 173, 184, 191, 197, to 207 at +2917 ms with waiting worker state `installed` and the `App Update Ready` banner showing; at +4320 ms loads=4, title passed through `Settings —` and at +4959 ms read `Settings (second build) — ...`, active `sw.js` activated, waiting null, installing null, precache 125. Total 95 requests. At 1280 the same shape: installing at +1678 ms, precache sampled up to 201, waiting and auto-apply between samples, loads=4 by +6180 ms, final title second build, precache 125, 95 requests.
- Final: entry `assets/index-CzwdFe0j.js`, title `Settings (second build) — The Free Pedigree Project`, `pedigree_manual_offline_v1 = "false"`, active `sw.js` activated, waiting null, installing null, caches `pedigree-manual-offline: 1` and `workbox-precache-v2-http://127.0.0.1:3014/: 125`, no notice, 0 console errors.

### Request log lines after the one reload (both widths, 95 lines)

`GET /sw.js` ×3; `GET /settings/` ×2; `GET /index.html` ×1; 81 × `GET /assets/<new-build>.js` (includes `GET /assets/index-CzwdFe0j.js` ×1); `GET /build.json` ×2; `GET /version.json` ×3; `GET /status.json` ×3. The 81 `/assets/*.js` are exactly the 81 URLs in B's precache manifest that are absent from A's.

### Limits

- One browser engine (headless Chromium, Playwright build 1255), fresh profile per width; no real phone, Firefox or Safari.
- Keeper build base `/` only; no subpath deployment. Marker build B changes only the Settings title; it is not a real release.
- The `Check Release Manifest Now` button in the Developer screen was not pressed; the named step proven here is one reload. `Apply Update & Reload` and `Apply Available Update` never showed because the default update policy is `auto`.
- Two page loads in the reload step: the one reload plus the app's own controllerchange reload onto the new worker.

### Checks

All run on the final tree:

- `npm run verify:gates` — PASS.
- `npm run build` — PASS (keeper build above).
- `npm run verify:landing-tree` — PASS.
- `git diff --check` — PASS.
