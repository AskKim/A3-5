SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Offline deep links fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/OFFLINE_DEEP_LINKS.md`](../rules/OFFLINE_DEEP_LINKS.md)
on fresh `origin/main` `7de6bfb3f`. All 59 lines (45 non-blank) were read word for word and each
path, command, name list and rule was checked against the tree, the app's route table and a real
build. The page was not edited; no code or copy changed.

**Result: 2 breaks in the page.**

**Follow-up (2026-12-17):** both breaks are fixed in `22d7b39c5`; the read above is kept as written.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 13-14 | The two commands are `npm run build` then `npm run check:offline-deep-links`, and the check opens each route "by the path the deploy publishes (`/A3-5/herd/`, `/A3-5/import-export/`, …)". | `vite.config.ts` line 636 hardcodes `basePath = '/'` for a local build; the build's `dist/index.html` carries `src="/assets/…"` and the canonical `https://askkim.github.io/`. `assetBaseFromIndex` returns `''`, so on the shown local build the script opens `/herd/`, `/import-export/`, not `/A3-5/…`. The `/A3-5/…` paths appear when the build is made with `--base=/A3-5/` (the deploy passes the Pages base path) or the check is run with `--base=/A3-5/`. | Say the paths follow the build's base (local build `/herd/`, `/import-export/`; deploy build `/A3-5/herd/`), or show `--base=/A3-5/`. |
| 44 | "the build's canonical link (`resolveBuiltBase`) — The base the deploy uses; `--base=/<repo>/` overrides it." | `scripts/verify-offline-deep-links.ts` reads the base as `baseArgument() ?? assetBaseFromIndex(dist/index.html) ?? resolveBuiltBase(DIST) ?? '/'`. `assetBaseFromIndex` reads the asset `<script src>` first; `resolveBuiltBase` is only the fallback. `scripts/lib/offline-deep-links.ts` says the canonical link names the public site (`https://askkim.github.io/Pedigree/`), not the build base, and that serving at the canonical's path handed every deep link to the 404 page. | Name the asset URLs (`assetBaseFromIndex`) as the source, with `resolveBuiltBase` as the fallback and `--base=` as the override. |

**Fix status (2026-12-17, commit `22d7b39c5`).**

- **Lines 13-14 — fixed in `22d7b39c5`:** the page now says a local `npm run build` uses base `/` (`/herd/`, `/import-export/`, …), the A3-5 Pages deploy build made with `--base=/A3-5/` gives the `/A3-5/herd/`, `/A3-5/import-export/` paths, and the check can be run with `--base=/A3-5/` to open those paths.
- **Line 44 — fixed in `22d7b39c5`:** the table row now names the build's asset URLs (`assetBaseFromIndex`), with `resolveBuiltBase` as the fallback and `--base=/<repo>/` overriding both.

### What matched

- The list of names and pages agrees with the app's route table and build:
  `DEEP_LINKABLE_ROUTE_NAMES` has 15 names (`dashboard`, `herd`, `bench`, `breeding`, `growth`,
  `tasks`, `shows`, `e-legs`, `pedigree`, `economics`, `reports`, `memo`, `journal`, `importExport`,
  `settings`), every one has a title in `ROUTE_TITLES` in
  `src/hooks/workspaceStore/workspaceRoutes.ts`, and `ROUTE_PATH_SLUGS` in
  `src/domain/routePaths.ts` maps only `importExport` to `import-export`. `public/sitemap.xml`
  lists the landing URL plus those 15 routes. `visibleDeepLinkRoutes(HIDDEN_MODULE_IDS)` removes
  hidden modules, and the built `dist/` holds page directories only for the visible routes
  (`bench`, `breeding`, `dashboard`, `herd`, `import-export`, `memo`, `pedigree`, `settings`,
  `tasks`), with the hidden ones listed in `dist/hidden-omitted.json`.
- The heading examples match the screens: `BenchScreen.tsx` renders `Bench · {species}`
  (`Bench · Rabbit`) and `SpeciesMemoScreen.tsx` renders `{species} Memo Pad` (`Rabbit Memo Pad`).
  The check is the heading containing the title's first word, as the page describes.
- The printed columns match `renderOfflineTable` (`route`, `path`, `loaded`, `title`, `result`),
  and the verdict checks match `rowProblems` (rendered heading, heading belongs to the route,
  `document.title` starts with the title, no network hit).
- `check:offline-deep-links` is absent from `scripts/gates.json` and from the workflows, so "It is
  not in the gates" holds. `prompts/preflight/uni/scripts/preflight-lint.mjs` marks
  `/^verify:/` scripts as gate-like and requires them to be reachable or excluded, so the `check:`
  name reason holds too.
- Running `npm run check:offline-deep-links` without Chromium installed exited 1 and printed
  `[check:offline-deep-links] FAIL — Chromium did not start: … Install it with npx playwright
  install chromium, then its OS libraries with npx playwright install --with-deps chromium … docs/agent/rules/BROWSER_EVIDENCE.md has the recipe. A missing browser is a failure, not a skip.`
  It printed no pass and did not skip.
- Every other path exists: `scripts/verify-offline-deep-links.ts`, `scripts/lib/offline-deep-links.ts`,
  `src/app/__tests__/offlineDeepLinks.test.ts`, `src/domain/deepLinkRoutes.ts`,
  `scripts/hidden-omission-plan.ts`, `src/domain/routePaths.ts`,
  `src/hooks/workspaceStore/workspaceRoutes.ts`, `scripts/browser-harness.ts`,
  `scripts/siteIdentity.ts`, `docs/agent/rules/BROWSER_EVIDENCE.md`. `serveDist` and
  `launchBrowser` are exported from `scripts/browser-harness.ts`; `verify:reflow-browser` and
  `verify:click-through` exist in `package.json`.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `7de6bfb3f` (`7de6bfb3fda8ac7dfa373996324457cc35268d33`). The rule
page and the script, library, route table, build config and harness read here were unchanged
through `55d0b5f6e` when this branch was prepared. `docs/agent/rules/OFFLINE_DEEP_LINKS.md` is 59
lines (45 non-blank) and was not edited. Docs only; no rule-page edit, code or copy change.

**Commands run.**

| Command | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt written to `/tmp/pf-rules-receipt.4ccd4d6d4a38.json` |
| `npm run check:offline-deep-links` | exit 1 on this host: Chromium missing; printed the install commands and `BROWSER_EVIDENCE.md` recipe, matching lines 30-31 |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-3 | title and human header | match |
| 5-11 | purpose and the two commands (`npm run build`, `npm run check:offline-deep-links`) | match |
| 13-17 | what the check loads, published paths and the four per-route checks | break at 13-14 (local build base is `/`, so `/A3-5/...` examples do not appear); heading examples and checks match |
| 19-20 | printed columns: route, path, loaded, title, PASS/FAIL with reason | match |
| 22-28 | not a gate, run triggers, `check:` name and preflight lint | match |
| 30-31 | missing Chromium fails with install commands, never a skip | match (run verified) |
| 33-35 | PART 2 header and script path | match |
| 37-44 | table of files read: `dist/`, `deepLinkRoutes.ts`, `visibleDeepLinkRoutes`, `routeSlugFor`, `ROUTE_TITLES`, base source | break at 44 (base comes from `assetBaseFromIndex`, `resolveBuiltBase` is fallback); other rows match |
| 46-50 | harness, install hints, rootless recipe, pure half and test | match |
| 52-56 | what it cannot check, warm install, hidden-module bytes, deeper links/forms, offline writes, phone widths, `verify:reflow-browser` / `verify:click-through` | match |
| 58-59 | failure becomes a plan row; do not widen the command | match |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No rule-page edit, code or copy change.
