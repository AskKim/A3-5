# Reusable Crawl And Discoverability Check

**Last Updated:** November 30, 2026, 12:00 PM CST **Execution & Standalone Mode:** Phase B (Anti-Gravity / local CLI) \[REUSABLE\] in pf-launcher-uni.md; runnable standalone.

- **Step ID:** crawl-guide
- **Phase & Lifecycle:** Phase B (antigravity / freebuff) \[REUSABLE\]; moved out of Phase A because it runs the subpath build and inspects `dist/`
- **Allowed Diff Scope:** None by default; fixes limited to `public/robots.txt`, `public/sitemap.xml`, `public/404.html` when a release would otherwise ship a broken pointer; plus its own report files `prompts/preflight/uni/reports/crawl-audit.md` and `prompts/preflight/uni/reports/_triage.md`
- **Gate ownership:** this step is the single owner of the build-dependent crawl tests: `npm run build -- --base=...`, `verify:site-identity`, `verify:indexability`, the crawler view, crawl traps, structured data, metadata agreement, the built link graph and the live crawl. `crawl-setup` and `release-check` quote this step's results and never run those tests again.
- **Companion Readme:** `prompts/preflight/uni/run/read/crawl-guide-readme.md`
- **Log Entry:** `{ "step_id": "crawl-guide", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "antigravity", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`

> **Part 1 — For A Human (plain English):** Re-checks the site is still findable, then re-measures what a search engine actually gets: the page text with JavaScript off, how many addresses exist, which big files eat a crawler's time, and whether the structured data still parses. It compares against the last report so a fix cannot quietly undo itself, then writes the report and states how many issues it found. *Repeats:* every release. *Runs in:* Anti-Gravity or Freebuff (Phase B).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.


# 1\. Build Output Check

- Build with `npm run build -- --base="/<repo-name>/"` and confirm `dist/robots.txt`, `dist/sitemap.xml`, and `dist/404.html` exist, and that `dist/manifest.webmanifest` keeps `"id"`, `"scope"`, and `"start_url"` at `./`.
- Confirm `dist/index.html` keeps the subpath: the canonical `href`, the `<link rel="manifest">` `href`, and the `/assets/` references all carry `/<repo-name>/` and did not fall back to root paths.
- **Run the repo's own gates on that build:** `npm run -s verify:site-identity -- --base="/<repo-name>/"` and then `npm run -s verify:indexability`, and quote each exit status with its first failing line. Those gates are the machine form of §2–§3 (canonical/sitemap/`404.html` agreement, one emitted page per `<loc>`, the no-JS text floor and the anchor floor); §2 explains a failure, it never replaces the gate. A gate that cannot run is `deferred_gates` with the reason, never a hand-derived pass.
- Count the assertions that failed; each one is an issue in §7, not a note.

# 2\. Crawl Surface Review

- `robots.txt` points at the live sitemap URL, does not disallow the app shell, `/assets/`, or the manifest, and carries a `Disallow:` for every large non-page artifact the build ships (see §4).
- `sitemap.xml` `loc` matches the live URL exactly (protocol, trailing slash), `lastmod` is a real `YYYY-MM-DD`, and no localhost or preview hostname leaked in. Report the `<loc>` count as the indexable URL budget.
- `404.html` sends visitors to the deployment base with search and hash preserved, and carries `<meta name="robots" content="noindex">`. A missing `noindex` is a MEDIUM finding: the stub is then indexable thin content.
- No `noindex` on `index.html` and no accidental `Disallow: /` in the diff.

# 3\. Crawler View Measurement (Regression Gate)

```bash
node -e "const fs=require('fs');const h=fs.readFileSync('dist/index.html','utf8');const body=h.split('<body')[1]||'';const clean=body.replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<style[\s\S]*?<\/style>/gi,'').replace(/<noscript[\s\S]*?<\/noscript>/gi,'');const txt=clean.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();const h1=(clean.match(/<h1\b/gi)||[]).length;console.log('CRAWLER_VIEW text='+txt.length+' h1='+h1)"
```

- Read the previous `CRAWLER VIEW:` line from `prompts/preflight/uni/reports/crawl-audit.md` and compare. A drop in `text` or `h1`, or a still-empty shell (`text` under 400 or `h1=0`), is **HIGH**: the site ships JavaScript but a non-rendering crawler gets nothing. Name the fix; do not mark it repaired when it was only observed.
- Compare `<loc>` count against the number of app screens. Screens behind one query parameter are not separate URLs; say so instead of implying they are crawlable.

# 4\. Live Crawl (Browser-Assisted)

Shell checks read the build; this pass reads the deployment. Use `curl` for the cold, no-JavaScript view and a headless browser (Playwright / the cloud browser) for the rendered one. Skip the browser half only when no browser exists, and record `LIVE: BLOCKED (no browser)` rather than `PASS`.

```bash
curl -sS -D /tmp/h.txt -o /tmp/live.html https://<live-url>/
curl -sS https://<live-url>/robots.txt
curl -sS -o /dev/null -w "%{http_code}\n" https://<live-url>/no-such-path-xyz
```

- **Cold status, never a warm browser:** an unknown path must answer `404` to `curl`. Once a service worker is installed the same path answers `200` with the cached shell, so a browser that has already visited hides a soft 404 — always test the status with `curl` and note the worker effect in the report.
- **Deployment parity:** compare the live `<title>`, canonical and JSON-LD `name` with `dist/`. A different product name on the live origin than the build ships means the canonical points at an entity the repo does not describe. Record the mismatch; never “fix” it by editing `index.html`.
- **Link graph:** after the app renders, count `a[href]` and `a[href*="route="]`. A page whose only anchor is a skip link gives a crawler nothing to follow: `routeAnchors=0` is HIGH.
- **Deep links:** open two `?route=` samples and assert the requested **screen** renders. Judge by the rendered heading and body text, not by the address bar: the app consumes the query and then calls `history.replaceState` to clean it, so a bare URL showing the right screen is correct, not a failure. A sample that renders the landing screen instead is HIGH — every QR code, shortcut and shared link then points at the wrong place.
- **Follow every shell anchor:** each `<a href>` in `dist/index.html` is a page a crawler may fetch. A link to a non-content state (the boot fallback's `?emergency_reset=true`) is MED.
- Record `LIVE:` and `LINK GRAPH:` lines in the report.

# 5\. Crawl Trap Scan

```bash
node -e "const fs=require('fs');for(const f of fs.readdirSync('dist')){const s=fs.statSync('dist/'+f);if(s.isFile()&&s.size>50000&&!/\.(js|css|png|jpg|jpeg|webp|svg|woff2?|wasm)$/.test(f))console.log(f+' '+s.size)}"
```

- Every file printed must be blocked in `robots.txt` or removed from the build. An unblocked one over 50 KB is HIGH: it is crawl budget spent on something that is not a page.
- Internal build metadata that stays publicly fetchable (`build.json`, `hidden-omitted.json`) is LOW.

# 6\. Metadata Agreement And Structured Data

```bash
node -e "const fs=require('fs');const h=fs.readFileSync('dist/index.html','utf8');const m=[...h.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];if(!m.length)console.log('LD none');const t=[];m.forEach((x,i)=>{try{const o=JSON.parse(x[1]);t.push(o['@type']);const app=/Application/.test(String(o['@type']));console.log('LD'+i+' OK @type='+o['@type']+(app?' miss='+['name','url','description','applicationCategory','operatingSystem','offers'].filter(k=>!(k in o)).join('|'):''))}catch(e){console.log('LD'+i+' INVALID '+e.message)}});console.log('TYPES='+t.join(','))"
```

- An unparsable block is HIGH. Required keys are judged **per type** — app keys on an `Application` block only, never on a `WebSite`/`Organization` node — and a missing app key is MEDIUM. Rich-result gaps (`softwareVersion`, `screenshot`, `isAccessibleForFree`, `inLanguage`, `offers.availability`, and `TYPES=` listing both `WebSite` and `Organization`) are LOW.
- Confirm the `meta description`, `og:description`, `twitter:description`, JSON-LD `description` and manifest `description` still agree. More than one distinct sentence is LOW.

# 7\. Evidence, Human Gate And Score Delta

- Quote the commands and counts you actually ran, never a summary of intent.
- Search Console / Bing verification and sitemap submission are human steps owned by `crawl-setup`. Quote its open row and severity count from `prompts/preflight/uni/reports/crawl-audit.md`; do not file or count a second HIGH here. Only when `crawl-setup` has no open row and no evidence exists (a verification meta value in `index.html`, a `BingSiteAuth.xml`, or a dated note under `docs/`) record it `UNRESOLVED` (counted HIGH) here.
- Read the previous `SCORE:` line and print `SCORE: <before> -> <after> (<delta>)`, then list any issue that disappeared or reappeared compared with that report.

# 8\. Report And Issue Ledger (Required)

- Append a dated re-check section to `prompts/preflight/uni/reports/crawl-audit.md`:

```
## Re-check | <ISO-8601 UTC> | <runner> | <branch> @ <version>
SCORE: <before> -> <after>
ISSUES: <n> (crit=<n> high=<n> med=<n> low=<n>)
CRAWLER VIEW: text=<n> h1=<n>
URL SPACE: sitemap=<n> screens=<n>
[CRIT] ... / [HIGH] ... / [MED] ... / [LOW] ... / FIXED: ... / PASS: ...
```

- Every re-check section carries the required headings, each present even when empty: `## Verdict` (`PASS` or `FLAG (flagged=<n> unresolved=<n>)`, with the `SCORE: <before> -> <after>` line beside it), `## Inventory` (the block above), `## Unresolved` (one row per issue still open, including the human-only Search Console and sitemap items; `None.` only when the issue count is zero), `## Files Changed` (exactly the files edited, matching `touched_files`), and a closing `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` line repeating the counts passed to `preflight-log.mjs --severity`.
- Every finding names the check that produced it, the wart concretely, and one plain sentence prefixed `Explain it like I'm 5:`.
- Append one line to `prompts/preflight/uni/reports/_triage.md`:
  `CRAWL: <PASS|FLAG> (high=<n>, med=<n>) -> prompts/preflight/uni/reports/crawl-audit.md`
- The issue count in the report and the count in the exit line must be the same number.

# 9\. Exit Contract

- Emit `OK [crawl-guide] files=<count> issues=<n> severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/crawl-audit.md` or `STEP_BLOCKED [crawl-guide]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher. issues=<n>`.
- A `STEP_BLOCKED` still writes the report: a blocked step that leaves no evidence is the same as a step that never ran.
