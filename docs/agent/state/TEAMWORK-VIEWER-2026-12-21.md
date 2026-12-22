# Teamwork viewer — UNREACHABLE-SCREENS row V1

## PART 1 — FOR HUMANS

The Admin room now has a Teamwork viewer. It lists five team files and shows each one as a formatted page, read from the copies that live in this repo.

The five files are:

- Team README: `docs/agent/team/README.md`
- State of play: `AskKim/buffy` `agent/team/STATE_OF_PLAY.md`
- Ownership: `AskKim/buffy` `agent/team/OWNERSHIP.md`
- Decisions: `docs/agent/team/DECISIONS.md` (removed from A3-5 on 2026-12-22)
- Landed: `AskKim/buffy` `agent/team/LANDED.md`

The first two A3-5 files are read straight from `docs/agent/team/`. The three `AskKim/buffy` pages are copied into `src/app/adminDocs/team/` at `AskKim/buffy` `main` `d40b392` so the build can serve them; the state page names where the copies came from.
The source ref for the three copies is `AskKim/buffy` `main` `d40b392`; `npm run verify:team-copy-drift` fails when they drift.

The viewer stays in the Admin room and has no route of its own. Admin is hidden in a keeper build, so no keeper route names the viewer. The team files are written to the build as plain Markdown under `assets/teamwork/` only when Admin is in the build (dev preview and audit build); a keeper build writes none of them. The files are not JavaScript and are not precached, so no bundle or precache ceiling moved.

The viewer was looked at in the audit build with `pedigree.dev.moduleStatusOverrides.v1` set to `{"admin":"active"}` at 390×844 and 1280×900. At both widths all five files opened and showed their text, the page did not scroll sideways (`scrollWidth` equal to `clientWidth`: 390 = 390 and 1280 = 1280), and there were no page errors or console errors.

## PART 2 — FOR AI / DEVELOPERS

- Row: `AskKim/staging` `plans/workorder-unreachable-screens.yaml` row V1, done on fresh `origin/main` `5061ce57c`; base for the branch is `5061ce57c`.
- UI: `src/components/TeamworkViewerPage.tsx` opens in place from `AdminScreen` (`Teamwork viewer` card), like `RunPage`, with `Back to Admin`; the card and in-place page live in the admin module's chunk and add no route, module id, or `MODULE_STATUS` change.
- Build serving: `scripts/vite-plugin-teamwork-docs.ts` reads the five files at build time and emits `assets/teamwork/<ID>.md` only when `admin` is visible for the build (`hiddenModuleIdsForBuild` + `isRouteVisibleWithHidden`), so the keeper build omits them with the hidden Admin module; the dev server serves the same paths from the live copies. Plain `.md` files are outside the service worker precache glob (`**/*.{js,css,html,ico,png,svg,wasm,woff,woff2}`), so no precache or chunk count changed.
- Copies: `src/app/adminDocs/team/STATE_OF_PLAY.md`, `OWNERSHIP.md` and `LANDED.md` copied verbatim from `AskKim/buffy` `agent/team/` at `main` `d40b392`; `docs/agent/team/README.md` and `docs/agent/team/DECISIONS.md` are read in place.
- Viewer UI: `MarkdownLite` renders each file inside a `min-w-0 overflow-hidden break-words` card; file list buttons show each source path and `aria-pressed` state; fetch failures show an alert, loading shows a status line.
- Tests: no new test file; `src/components/__tests__/adminScreen.render.test.tsx` updated for the new Admin room card and extended with the viewer open/list/load/back path. Focused file passed 12/12.
- Checks: `npm run lint` (`tsc --noEmit`) pass; `npm run build` pass; `npm run verify:chunks` pass (keeper 107 chunks, 627 static edges, largest 368 KiB, 127 precache entries / 4639 KiB, boot 23 chunks / 1213 KiB); `npm run verify:hidden-omission` pass; `npm run verify:bundle-budget` pass with no ceiling raised (dev preview base `/A3-5/`: 115 chunks, 673 static edges, largest 370 KiB, 134 precache entries / 4954 KiB of 4961 KiB, boot 23 chunks / 1216 KiB; keeper base `/`: 107 chunks, 627 static edges, largest 368 KiB, 127 precache entries / 4639 KiB, boot 23 chunks / 1213 KiB); `npm run build:audit` pass (`hidden-omitted.json` `auditBuild: true`, `omitted []`, `assets/teamwork/` has README.md, STATE_OF_PLAY.md, OWNERSHIP.md, DECISIONS.md, LANDED.md).
- Audit look: Chromium on the audit build served from `dist/` after `npm run build:audit`, override key `pedigree.dev.moduleStatusOverrides.v1` = `{"admin":"active"}`, onboarding finished with the sample herd, Settings → Admin → Teamwork viewer: at 390×844 and 1280×900 all five files were clicked and each showed its own text (loaded lengths 7943, 8534, 2227, 20838, 194486 characters); no sideways scroll (390 = 390, 1280 = 1280); no page errors and no console errors; Back to Admin returned to the Admin heading.
- Not proved: the viewer has no offline copy of the team Markdown files because they are deliberately outside the precache; if opened offline after Admin loads, the fetch fails and the viewer shows its alert. The keeper build was not walked because Admin is hidden there by design.
