# CI Health | 2026-12-02T04:42:00Z | Buffy (Codebuff) | antigravity | 0.1.0-alpha.3

This file is the first `reports/ci-health.md`: `ci-guide` used to print its conclusions into the
transcript only, so a green board could never be compared with the next release. The numbers below
were measured in this run; the workflow conclusions were not (no `GH_TOKEN` in this environment).

REMOTE: BLOCKED (no `GH_TOKEN` / private repository) — every workflow's conclusion for this commit
is unread here. `gh run list --commit <sha>` with a token is what unblocks it; a green local run is
never a substitute for it.

DIST: 8.5 MiB in `dist/`, 38 top-level entries, 146 precache entries / 5858.01 KiB (build output;
`verify:chunks` measures 146 entries / 5904 KiB on the same tree). No previous release report
exists to compare against, so there is no delta yet.

CHUNKS: PASS — 115 chunks, 635 static edges, 0 distinct cycles; largest code chunk 586 KiB
(`PromptsDirectoryScreen-DeQIW89c.js`); boot 30 chunks / 1262 KiB. IMP-427's pinned tokens
(`chunkCount` 115, `staticEdges` 635) match the measured graph: the earlier 118/645 reading was
stale after the concurrent merges removed chunks and edges, and this run re-recorded the same
115/635 with `verify-chunk-graph.ts --write-budget`.

HIDDEN: PASS — no hidden module owns a screen; 148/148 precache entries; 1 hidden payload left in
`dist/` (6800 KiB, `ocr`), which is the tesseract worker asset and is deliberately precached.

REFLOW-BROWSER: FAIL (environment) — headless Chromium starts (a navigation smoke test renders
`<h1>ok</h1>`), but the measurement process exits after 3-4 of the 24 route/viewport measurements,
on a different route each attempt (`bench`, then `breeding` at 320x512@2x): `Target page, context or
browser has been closed`. The missing OS libraries were supplied locally (glib, nss, X11, gbm,
xkbcommon, asound, atspi), so this is not the launch failure the gate names; it is the browser
exiting mid-sweep on this VM. CI installs the browser and enforces this gate, which is where it
should be decided. Not reported as a pass.

PERF: UNVERIFIED (no stable browser sweep) — LCP/TBT/CLS have no median here; one cold navigation
is not a budget, and there is no performance budget in the repository yet. The first stable run
records the baseline, and later runs print `PERF: <metric> <before> -> <after>`.

SCOPE: measured dist, chunk graph, precache and the hidden-module gate; browser reflow attempted
twice and failed the same way; remote workflow conclusions and runtime performance not measured.
