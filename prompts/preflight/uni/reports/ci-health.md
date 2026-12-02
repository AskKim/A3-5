# CI Health | 2026-12-02T04:42:00Z | Buffy (Codebuff) | antigravity | 0.1.0-alpha.3

This file is the first `reports/ci-health.md`: `ci-guide` used to print its conclusions into the
transcript only, so a green board could never be compared with the next release. The numbers below
were measured in this run; the workflow conclusions were not (no `GH_TOKEN` in this environment).

REMOTE: BLOCKED (no `GH_TOKEN` / private repository) — every workflow's conclusion for this commit
is unread here. `gh run list --commit <sha>` with a token is what unblocks it; a green local run is
never a substitute for it.

DIST: 8.4 MiB in `dist/`, 38 top-level entries, 148 precache entries / 5840.72 KiB (build output;
`verify:chunks` measures 148 entries / 5886 KiB). No previous release report exists to compare
against, so there is no delta yet.

CHUNKS: PASS — 117 chunks, 644 static edges, 0 distinct cycles; largest code chunk 579 KiB
(`PromptsDirectoryScreen-DeJs8MI_.js`); boot 31 chunks / 1262 KiB. The two pinned tokens in
IMP-427 (`chunkCount` 118, `staticEdges` 645) were re-recorded to 117/644 because the merge that
deleted `registry-part-05.ts` (`41dad44f`) removed one chunk and one edge and the pin was not
re-recorded then; this run re-pinned them with `verify-chunk-graph.ts --write-budget`.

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
