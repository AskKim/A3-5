# Crawl Guide

This readme is **dual-audience**: **Part 1** explains the step in plain English for whoever is running the preflight; **Part 2** is the technical record for an AI agent or developer.

---

## Part 1: Plain-English Guide

**In plain terms:** Re-checks the site is still discoverable: robots.txt, sitemap, canonical links, and that the 404 fallback still works.

- **You need this step when:** every release, after the subpath build exists.
- **How often:** every release.
- **Which assistant runs it:** Anti-Gravity or Freebuff (Phase B).
- **How you know it worked:** `OK [crawl-guide] files=<count>`.

---

## Part 2: Technical Reference

- **Prompt:** `prompts/preflight/uni/run/crawl-guide.md`
- **Step ID:** crawl-guide - **Type:** REUSABLE - **Phase:** B (antigravity)
- **Run it when:** every release, after the subpath build exists.
- **Reads:** `dist/robots.txt`, `dist/sitemap.xml`, `dist/404.html`, `dist/manifest.webmanifest`, `dist/index.html`, `dist/` artifact sizes, and the previous `prompts/preflight/uni/reports/crawl-audit.md`.
- **Writes:** nothing by default; a broken pointer may be fixed in the three `public/` static files; always appends a re-check section to `prompts/preflight/uni/reports/crawl-audit.md` plus one triage line.
- **Pass signal:** `OK [crawl-guide] files=<count> issues=<n>`.
- **Fail signal:** `STEP_BLOCKED [crawl-guide]: ... issues=<n>`.
- **Human-only:** submitting an updated sitemap to Search Console - reported `UNRESOLVED` and counted HIGH, not waved through.
- **Notes:** This step is the single owner of the build-dependent crawl tests (`verify:site-identity`, `verify:indexability`, crawler view, crawl traps, structured data, link graph, live crawl); `crawl-setup` and `release-check` quote its result. Quote the grep counts you ran. Every release prints the crawler view (`text`/`h1`) and a `SCORE: <before> -> <after>` delta against the last report, so a fix that silently regressed shows up as a reappeared issue. §4 is a live crawl: `curl` for cold status codes and a headless browser for the rendered view, the anchor count, two `?route=` samples and every shell anchor. Test status with `curl`, never from a tab that has already installed the service worker. The report's issue count must equal the exit line's count.
