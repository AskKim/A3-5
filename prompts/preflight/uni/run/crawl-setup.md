# One-Time Crawl And Discoverability Setup

**Last Updated:** November 30, 2026, 12:00 PM CST **Execution & Standalone Mode:** Phase A (AI Studio) \[FIRST-TIME-SINGLE-USE\] in pf-launcher-uni.md; can also be read and run standalone.

- **Step ID:** crawl-setup
- **Phase & Lifecycle:** Phase A (ai-studio) \[FIRST-TIME-SINGLE-USE\] (retires via AGENT\_SKIP\_LINE)
- **Allowed Diff Scope:** `public/robots.txt`, `public/sitemap.xml`, `index.html` (head/meta only), `public/404.html`; plus its own report files `prompts/preflight/uni/reports/crawl-audit.md` and `prompts/preflight/uni/reports/_triage.md`
- **Companion Readme:** `prompts/preflight/uni/run/read/crawl-setup-readme.md`
- **Log Entry:** `{ "step_id": "crawl-setup", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "ai-studio", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`
- **Purpose:** Make the deployed site discoverable and shareable exactly once per repository, so the per-release crawl check only has to confirm it.

> **Part 1 — For A Human (plain English):** Creates the files search engines look for - robots.txt, sitemap.xml and the canonical site identity - then measures what a search engine actually receives: the page text with JavaScript switched off, how many addresses the site offers, and which large files are wasting a crawler's time. It scores the result, writes a report and says how many issues it found. *Repeats:* once, then it ticks itself off and never runs again. *Runs in:* AI Studio (Phase A).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.


# 0\. Check First (never assume a cold start)

- Read `public/robots.txt`, `public/sitemap.xml`, `public/404.html`, the head of `index.html` and `reports/crawl-audit.md` before writing anything.
- **Already done** — all three files exist, the head carries its canonical and description tags, and the report records them: verify, change nothing.
- **Not applicable** — this repository serves no website (no `index.html`, no Pages workflow): nothing to make discoverable.
- **Done** — a missing file or tag was added, and the report names it.
- **Deploy facts:** `deploy-pages.yml` can never publish the live repo (its first step fails when `github.repository` is `AskKim/Pedigree`), and the live site is published only by the owner's manual press. This step changes neither script.


# 1\. Static Discoverability Files

- `public/robots.txt`: `Allow: /`, one absolute `Sitemap:` line built from the `%SITE_URL%` token (never a hardcoded repository name), and a `Disallow:` line for every large non-page artifact the build ships. Today that is `%SITE_BASE%prompts-manifest.json` (218 KB of prompt text the Prompts Directory fetches at runtime). A `Disallow:` on the app shell, `/assets/`, or `manifest.webmanifest` is a HIGH defect.
- `public/sitemap.xml`: absolute `<loc>` entries only, `<lastmod>` in `YYYY-MM-DD`, and no localhost or preview hostname. Count the `<loc>` entries and report that number as the **indexable URL budget**. One `<loc>` for a multi-screen app is a finding, not a pass.
- `public/404.html`: must exist, must send visitors to `%SITE_BASE%` (search and hash preserved), and must carry `<meta name="robots" content="noindex">`. It is a redirect stub, not a page: without `noindex` every mistyped URL is a thin/soft-404 candidate that a crawler may index.
- **The machine form is two repo gates, not a re-read:** `verify:site-identity` (canonical/sitemap/`404.html`/robots agreement, run in `ci.yml` and `deploy-pages.yml`) and `verify:indexability` (one emitted page per `<loc>`, self-referential canonical, no-JS text floor) assert this section exactly. A Phase A sandbox cannot build, so record `deferred_gates: ["verify:site-identity", "verify:indexability"]` for `crawl-guide`; never report either gate as passing, and never derive by hand what a gate already asserts.
- **Link graph:** count the `<a href>` elements in `dist/index.html` and in the app's navigation. A single-page app that renders zero `?route=` anchors offers a crawler no edges at all — record `anchors=<n> routeAnchors=<n>` and treat zero route anchors as HIGH.
- **Non-content targets:** for every real `<a href>` in the document, resolve where it goes. A link that renders a blocked or empty state — a cache-reset notice, an error card — is a page a crawler can index that is not the product: MED. **Confirm the anchor is parsed markup first.** A `grep` hit on `<a href=` inside an inline `<script>` string is not a link, and reporting one as a trap is a false positive that buries the real finding.

# 2\. Document Head, Manifest And Metadata Agreement

- `index.html`: `<html lang>`, a non-empty `<title>`, `<meta name="description">`, a canonical `<link rel="canonical" href="<live-url>">`, and the Search Console verification meta tag when the owner supplied one. `index.html` is boot-locked (SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS`): if a change is needed, report it and let the human approve rather than editing it mid-run.
- `vite.config.ts` manifest: `id`, `scope`, and `start_url` must all stay `./` so the subpath build keeps working. Read-only during this step.
- **Metadata agreement:** the same product sentence must serve as the `meta description`, `og:description`, `twitter:description`, JSON-LD `description` and manifest `description`. Count every source that disagrees. More than one distinct sentence is a LOW finding — entity matching and snippet selection both suffer when the five sources say five things.
- Confirm the app is fully static: no backend, no required env var, so indexing cannot leak private data.

# 3\. Crawler View — Deferred To `crawl-guide`

This measurement reads `dist/index.html`, and a Phase A sandbox builds nothing. Record `CRAWLER VIEW: UNVERIFIED (no dist/ in Phase A)` in the report and leave the measurement to `crawl-guide` §3, which runs it on the subpath build. Do not run the command below here, and do not report a number you did not measure:

```bash
node -e "const fs=require('fs');const h=fs.readFileSync('dist/index.html','utf8');const body=h.split('<body')[1]||'';const clean=body.replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<style[\s\S]*?<\/style>/gi,'').replace(/<noscript[\s\S]*?<\/noscript>/gi,'');const txt=clean.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();const h1=(clean.match(/<h1\b/gi)||[]).length;console.log('CRAWLER_VIEW text='+txt.length+' h1='+h1)"
```

- In `crawl-guide`: FAIL when `text` is under 400 characters or `h1` is `0`: the site ships a JavaScript-only shell and a non-rendering crawler receives no page content. Record it as `[CRIT] no server-rendered content` and name the fix (static copy in `index.html`, a prerendered landing page, or an SSR adapter) — never report it as fixed when it was only reported.
- Report the **indexable URL space** beside it: `<loc>` count vs the number of app screens. When every screen sits behind a query parameter (`?route=`), say so plainly: the app is crawlable but only one URL can ever carry content.

# 4\. Crawl Traps And Shipped Artifacts

```bash
node -e "const fs=require('fs');for(const f of fs.readdirSync('dist')){const s=fs.statSync('dist/'+f);if(s.isFile()&&s.size>50000&&!/\.(js|css|png|jpg|jpeg|webp|svg|woff2?|wasm)$/.test(f))console.log(f+' '+s.size)}"
```

- Every file this prints is crawl budget the site never asked for. Block each one in `robots.txt` or keep it out of the build, and record any unblocked artifact as HIGH.
- Also flag publicly fetchable internal build metadata (`build.json`, `hidden-omitted.json`) as LOW.

# 5\. Structured Data

```bash
node -e "const fs=require('fs');const h=fs.readFileSync('dist/index.html','utf8');const m=[...h.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];if(!m.length)console.log('LD none');const t=[];m.forEach((x,i)=>{try{const o=JSON.parse(x[1]);t.push(o['@type']);const app=/Application/.test(String(o['@type']));console.log('LD'+i+' OK @type='+o['@type']+(app?' miss='+['name','url','description','applicationCategory','operatingSystem','offers'].filter(k=>!(k in o)).join('|'):''))}catch(e){console.log('LD'+i+' INVALID '+e.message)}});console.log('TYPES='+t.join(','))"
```

- An unparsable block is HIGH. **Judge required keys per type:** a block naming an `Application` type must carry `@context`, `@type`, `name`, `url`, `description`, `applicationCategory`, `operatingSystem` and `offers` (MEDIUM when missing), while a `WebSite` or `Organization` block must not be failed for lacking app keys — a per-block checklist produces exactly that false positive.
- Rich-result gaps are LOW: `softwareVersion`, `screenshot`, `isAccessibleForFree`, `inLanguage`, `offers.availability`, and a `WebSite` **plus** `Organization` node somewhere in the graph (`TYPES=` should list both, alongside the application) for sitelinks eligibility.

# 6\. Human-Only Handoff (Evidenced, Never Assumed)

- Search Console / Bing verification, sitemap submission and "Request Indexing" are human steps. Look for evidence before reporting them: a verification meta value in `index.html`, a `BingSiteAuth.xml`, or a dated note under `docs/`.
- When no evidence exists, record `UNRESOLVED: property not verified / sitemap not submitted` in the report and count it under HIGH. A crawl step marked complete while the site was never submitted is exactly the failure this rule exists for; never claim a human step was done.

# 7\. Report And Issue Ledger (Required)

- Write `prompts/preflight/uni/reports/crawl-audit.md` (create it; refresh the baseline section on a re-run):

```
# Crawl Audit | <ISO-8601 UTC> | <runner>
SCORE: <0-100>
ISSUES: <n> (crit=<n> high=<n> med=<n> low=<n>)
CRAWLER VIEW: text=<n> h1=<n>
URL SPACE: sitemap=<n> screens=<n>
[CRIT] ... / [HIGH] ... / [MED] ... / [LOW] ... / PASS: ...
```

- The report carries the required headings, each present even when empty: `## Verdict` (first word `Done`, `Already done` or `Not applicable`, then `PASS` or `FLAG (flagged=<n> unresolved=<n>)`, with the `SCORE` line beside it), `## Inventory` (the block above), `## Unresolved` (one row per issue not fixed here, including the human-only Search Console and sitemap items; `None.` only when the issue count is zero), `## Files Changed` (exactly the files created or edited, matching `touched_files`), and a closing `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` line repeating the counts passed to `preflight-log.mjs --severity`.
- Every finding names the check that produced it, the wart concretely, and one plain sentence prefixed `Explain it like I'm 5:`.
- Append one line to `prompts/preflight/uni/reports/_triage.md`:
  `CRAWL: <PASS|FLAG> (high=<n>, med=<n>) -> prompts/preflight/uni/reports/crawl-audit.md`
- The issue count in the report and the count in the exit line must be the same number. A step that reports fewer issues than it listed is a reporting defect.

# 8\. Exit Contract

- Emit `OK [crawl-setup] verdict=<Done|Already done|Not applicable> files=<count> issues=<n> severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/crawl-audit.md` or `STEP_BLOCKED [crawl-setup]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher. issues=<n>`.
- A `STEP_BLOCKED` still writes the report: a blocked step that leaves no evidence is the same as a step that never ran.
