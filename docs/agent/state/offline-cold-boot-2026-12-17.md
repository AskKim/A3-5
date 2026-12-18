SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — idle work job 47: offline cold boot, 2026-12-17

**Last-Edited Timestamp:** 2026-12-17
**Branch:** `docs/offline-cold-boot-2026-12-17`
**Base:** fresh `origin/main` at `948116b8cc79eeab1d60ab33bb5af949c6fc2bb4`, fetched 2026-12-17
**Findings page:** `OFFLINE_COLD_BOOT_2026-12-17.md` — retired 2026-12-18; see docs/agent/state/offline-cold-boot-2026-12-17.md

## PART 1 — FOR HUMANS

Idle job 47 asked: *Offline cold boot: one online load, airplane mode, force-close, reopen. Done when the app opens fully and a keeper can add an animal and print.* I walked it on the production keeper build of fresh main `948116b8c`, at **390 × 844** (primary), **1280 × 900** (second cold boot) and **1024 × 633** (the preview tool's default while the first save/print sequence ran).

- **Build:** `assets/index-BQ0MpXhC.js`, `builtAt` `2026-12-17T14:13:58.592Z`, `commit` `948116b8`, `dev: false`, base `/`, entry 378,402 B, sha256 `b16a5638444bd3f3eddab032e99c540e57f78215c14f2f6b1250fad66aadfd`, precache 128 entries / 4407.78 KiB.
- **Online load:** Getting Started with the sample Rabbit herd → `My Workspace — All Species`, `Sample data: 327 records across 1 species`, `293 sample animals…`, OPFS DB 520,192 B; service worker `sw.js` activated and controlling, precache 128 entries.
- **Network cut:** `context.setOffline(true)`; cross-origin fetch failed `Failed to fetch`; same-origin `/` came from the service worker `200`, 20,186 B. (`navigator.onLine` stayed `true` in the cloud browser.)
- **Cold boot #1 (390 × 844):** force-closed the tab, reopened in the same context and storage offline; Home `My Workspace — All Species` fully rendered in **757 ms** (DOMContentLoaded 264 ms), script `assets/index-BQ0MpXhC.js`, controller `sw.js`, no error screen; only background `/version.json`, `/status.json`, `/build.json` probes failed in the console.
- **Offline add:** Herd `Active (11)` → `Add Rabbit` → `Keep both` (sample data still there) → `Add Rabbit Record` → `Job47 Cold Boot Rabbit` / `CB-47` / `Doe` / `Save Rabbit` → toast `Job47 Cold Boot Rabbit (CB-47) saved.`, Herd `Active (12)`; repeat at 390 × 844 with `Job47 Phone Width Rabbit` / `CB-47P` → `Active (13)`. No error, no stall.
- **Offline print:** `.HTM / PDF` opened `Formal Pedigree (.HTM / PDF) — Job47 Cold Boot Rabbit` in 1,529 ms with the full 5-generation certificate in its preview; `Save PDF` raised a download `pedigree-CB-47.pdf` (1,364 ms / 1,324 ms); `Birth Cert` opened in 992 ms and `Save PDF` gave `birth-certificate-job47-cold-boot-rabbit.pdf` (1,336 ms). At 390 × 844 the preview opened in 1,022 ms and `pedigree-CB-47P.pdf` in 805 ms. `Print` left the dialogs open with no notice in headless (native dialog not observable, same limit as job 43).
- **Cold boot #2 (1280 × 900):** force-closed and reopened offline; Home fully rendered in **867 ms**; Herd showed `Active (12)`, `Viewing 1–8 of 8`, and `Job47 Cold Boot Rabbit` / `CB-47` persisted.
- **Defects:** none. **Done condition:** MET. No code or copy changed.

### Limits

Cloud browser only (Chrome 158 UA on Windows), not a phone or installed PWA, no real airplane-mode switch, no touch; `preview_playwright` reset its viewport to 1024 × 633 between calls; cloud browser download bytes were not readable (`ENOENT` / 0 B), so PDF size and page count were not checked; the native print dialog could not appear in headless; the tunnel-injected Cloudflare beacon logged one CSP console error, not a build fault; no screenshots committed.

## PART 2 — FOR AI / DEVELOPERS

- **Walk path:** `/` online onboarding (sample mode) → wait for SW `activated` + controller + 128 precache entries → `context.setOffline(true)` → probe → `page.close()` → `context.newPage()` (same context/OPFS/IDB/SW) at 390 × 844 → `/` offline cold boot → nav `Herd` → `Add Rabbit` → `Keep both` → `Add Rabbit Record` save → row `Open Job47 Cold Boot Rabbit` → `.HTM / PDF` preview → `Save PDF` / `Print` → `Close preview` → `Birth Cert` preview → `Save PDF` / `Print` → close; repeat add and pedigree preview at 390 × 844; close and reopen at 1280 × 900 → `/` cold boot → Herd row check.
- **Measured:** cold boot title 757 ms (390) / 867 ms (1280); add close 1,356 ms (first, 1024 × 633) and 907 ms (390); pedigree preview 1,529 ms / 1,022 ms (390); certificate preview 992 ms; Save PDF downloads `pedigree-CB-47.pdf` 1,364 / 1,324 ms, `birth-certificate-job47-cold-boot-rabbit.pdf` 1,336 ms, `pedigree-CB-47P.pdf` 805 ms; Print waits 4,945 ms and 3,500 ms with dialog still open. OPFS DB stayed 520,192 B; IndexedDB names `pedigree_diagnostics_v1`, `pedigree_local_db`, `pedigree_rolling_backups`, `pedigree_sync_v1`.
- **Console:** first offline cold boot 0 page errors, 1 info install-banner note, 3 failed background probe console errors (`version.json`, `status.json`, `build.json`); one 390 repeat navigation logged the tunnel Cloudflare beacon CSP error/request failure. No app error message appeared on screen.
- **Files changed:** `docs/agent/findings/OFFLINE_COLD_BOOT_2026-12-17.md`, this state page, rows in `docs/README.md` and `docs/agent/README.md`, `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`) job 47, one `docs/agent/team/wire/chats.md` entry via `npm run wire:append` and the rebuilt `docs/agent/team/wire/INDEX.md`.
- **Checks:** docs-only change; `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:gates`, `npm run verify:wire-index` run before landing.
- **Next job:** none named; job 48 remains open. This page does not cover a physical phone or installed PWA in real airplane mode, and job 46 covers network cuts during a save.
