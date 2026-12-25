# Engine Hygiene & PII Check | 2026-12-25T07:30:00Z | freebuff | scorecard-job4-sweep-2026-12-25 @ 8565af041

## Verdict

PASS (flagged=0 unresolved=0) — report-only run over committed content on `AskKim/A3-5` `main` `8565af041` (2026-12-25; `@askkim/offline-pwa-engine` `0.1.0-alpha.5`, submodule `c169fd1`). No source, test, gate, ceiling, manifest, prompt rule, deploy or runtime-user-data change.

## Inventory

**Base / tree:** branch `scorecard-job4-sweep-2026-12-25`; HEAD `8565af041`; app version `0.1.0-alpha.4`; 5,813 tracked files (`git ls-files`); 186 files under `packages/engine/src`; 46 Phase-A scope files changed since `10e732051`; committed content only; runtime user data untouched.

**Checks run (exit statuses):**

| Command | Exit | Result |
| --- | --- | --- |
| `npm run -s verify:naming` | 0 | PASS — no retired pre-rename brand spelling (2,705 tracked files); cold-store-glossary PASS (2,355 tracked files); verify:engine-name PASS (5,813 tracked files, no path with "core") |
| `npm run -s verify:inventory` | 0 | PASS — 406 listed files match the catalog (61 engine, 188 domain, 30 features, 61 app, 48 storage, 18 utils); Status sentence matches (109 framework, 721 content, 830 total, engine pin c169fd1) |
| `npm run -s verify:modules` | 0 | PASS — 109 framework/non-content + 721 content-specific modules verified and synced (830 total) |
| `npm run -s verify:engine` | 0 | PASS — `tsc -p tsconfig.engine.json --noEmit` |
| `npm run -s verify:layers` | 0 | PASS — 0 allowlisted legacy violations, 0 new; 831 non-test files across 2 source roots (src:731, packages/engine/src:100); component→storage 0/0; 0 circular module imports |
| PII / naming greps (email, city-state, local-path, owner-name scan on `src`, `public`, `scripts`, `docs`) | 0 | only synthetic placeholders found; no non-synthetic mailbox or local path in scanned app content |

**Not run in this pass:** full `npm run verify` / `verify:coverage` / `verify:test-baseline` (CI/Merge-Train owned; not run in this sweep turn); `verify:extraction` and `npm run build` (not run in this report-only step); deep `verify:merge-integrity` history scan (per-landing checks own it); `exiftool` (absent here). No pass is claimed for these.

**Track A — layer classification, engine pin, renames:**

- **Engine package state.** `packages/engine` is the submodule `AskKim/offline-pwa-engine` pinned at `c169fd13` (`v0.1.0-alpha.5`); `package.json` depends on `@askkim/offline-pwa-engine` `0.1.0-alpha.5` and the checked-out submodule is the same version. 186 files are in the checked-out `packages/engine/src`. Track A naming purity for the engine is owned by `AskKim/offline-pwa-engine`; this run audited the pinned checkout read-only and found 0 content-specific file/folder names and 0 domain-term exported symbols. Only README prose and two parameterized comments mention domain words; tests use generic fixture labels. No rename is needed or permitted here.
- **Main-repo shared layer:** `src/utils/` has no content-specific file/folder names or domain terms in non-test source; tests carry fixture strings only.
- **Content-specific layers verified and left untouched (exemption applies):** `src/domain/`, `src/app/`, `src/storage/`, `src/components/`, `src/hooks/`, `src/native/`, wrappers and fixtures. No file was renamed.

**Track B — PII audit (committed content only):**

- **Declared maintainer identity (exempt, untouched):** `package.json` `author` = `AskKim <AskKim@users.noreply.github.com>` (GitHub privacy relay); `homepage` = `https://askkim.github.io/Pedigree/`. Owner references in docs/tests as `AskKim`/`Kim` are the declared identity; `kim@example.com`, `owner@example.com` and `help@example.org` are RFC 2606 synthetic.
- **Emails:** no non-synthetic mailbox in scanned app content; fixtures use RFC 2606 `.example`/`.example.com|org|invalid`/`.test`/`.local` or the declared noreply. The earlier `secretary@club.org`, `help@workspaceproject.org` and support-mailbox rows remain closed.
- **Phones:** synthetic `555-01xx`/`555` placeholders only; published manufacturer/ARBA hotlines in `src/domain/feedManufacturerDirectory.ts` are reference directory data, not personal numbers.
- **Addresses / city-state / ZIP:** fixtures read `Sample City, ST` / `Sample Owner` / `Sample State` / `00000`; earlier owner-like fixture rows remain closed (`src/app/adminDocs/team/STATE_OF_PLAY.md` is 14 lines with no address; `desktop-wrapper/src-tauri/src/shell_naming.rs:118` uses `C:\Users\tester\exports\pedigree.htm`).
- **Names / secrets / image metadata / local paths:** no confirmed personal name, social handle, secret, home path or machine name in scanned app content; committed image header scan carried from 2026-12-24 found only synthetic placeholder images; the one `docs/agent/team/wire/dana.md` mention of `C:\Users\tester\...` is the documented synthetic test placeholder.

## Unresolved

None. No source, test, gate, ceiling, manifest, prompt-rule, deploy or runtime-user-data change.

## Files Changed

`prompts/preflight/uni/reports/engine-hygiene.md` — report only; `_triage.md` line added by the sweep.

SEVERITY: crit=0 high=0 med=0 low=0 info=0
