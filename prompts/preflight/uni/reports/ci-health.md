# CI Health | 2026-12-02T05:15:00Z | Buffy (Codebuff) | antigravity | 0.1.0-alpha.3

SCORE: 90/100 (every local check measured; remote workflow conclusions unread)

This file is the first `reports/ci-health.md`: `ci-guide` used to print its conclusions into the
transcript only, so a green board could never be compared with the next release. The numbers below
were measured in this run; the workflow conclusions were not (no `GH_TOKEN` in this environment).

REMOTE: BLOCKED (no `GH_TOKEN` / private repository) — every workflow's conclusion for this commit
is unread here. `gh run list --commit <sha>` with a token is what unblocks it; a green local run is
never a substitute for it.

DIST: 8.5 MiB in `dist/`, 38 top-level entries, 146 precache entries / 5859.03 KiB (build output;
`verify:chunks` measures 146 entries / 5904 KiB on the same tree). No previous release report
exists to compare against, so there is no delta yet.

CHUNKS: PASS — 115 chunks, 635 static edges, 0 distinct cycles; largest code chunk 586 KiB
(`PromptsDirectoryScreen-CE9A5o-S.js`); boot 30 chunks / 1262 KiB. IMP-427's pinned tokens
(`chunkCount` 115, `staticEdges` 635) match the measured graph: the earlier 118/645 reading was
stale after the concurrent merges removed chunks and edges, and this run re-recorded the same
115/635 with `verify-chunk-graph.ts --write-budget`.

HIDDEN: PASS — no hidden module owns a screen; 146/146 precache entries, 115/115 chunks; 1 hidden
payload left in `dist/` (6800 KiB, `ocr`), which is the tesseract worker asset and is deliberately
precached.

REFLOW-BROWSER: PASS — 24/24 measurements in 21.2 s with 0 retries: 12 link-openable routes at
320x512@2x and 640x512@2x, every one rendered rather than blank, answered to its own
`ROUTE_TITLES` name, kept its content on screen with no horizontal document scroll and nothing
unreachable past the viewport. The 8 routes that need a preselected record stay unmeasured (feed,
crm, judge, development, prompts, suggestions, admin, modules). The earlier 3-of-24 failure was
diagnosed rather than shrugged at: Chromium aborted with `FATAL
third_party/skia/src/ports/SkFontMgr_FontConfigInterface.cpp:163] Not implemented` and SIGTRAP on
`bench`, `breeding`, `reports`, `memo` and `journal` — the container has no `/etc/fonts/fonts.conf`
and no fonts, so any screen asking Skia for a font fallback killed the browser. The gate now
measures each route in its own process with `--no-sandbox --disable-dev-shm-usage --disable-gpu`,
retries once, keeps sweeping past a dead route, names the font failure with its install, and points
`FONTCONFIG_FILE` at a per-user `fonts.conf` when the system one is missing; DejaVu was installed
under `~/.local/share/fonts` for this VM. CI ships the system config and fonts, so the gate stays a
hard failure there.

PERF: baseline recorded — home, median of 3 runs at 1280x800 / devicePixelRatio 1 / 4x CPU
throttle: LCP 160 ms (one run 1,592 ms), TBT 646 ms, CLS 0.041, load 265 ms, 48 requests /
2,479 KiB transferred. No performance budget exists yet, so this is the number the next run
compares against with `PERF: <metric> <before> -> <after>`.

SCOPE: measured dist, chunk graph, precache, the hidden-module gate, the full rendered reflow sweep
and one home-page performance baseline; remote workflow conclusions were not read (no `GH_TOKEN`)
and no contrast or modal measurements were taken.
