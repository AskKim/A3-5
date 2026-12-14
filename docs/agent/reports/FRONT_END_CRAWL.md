# Front-end crawl, 2026-12-13

## PART 1 — FOR HUMANS

I built the site and walked it with a real browser, the way a search engine or a shared link
arrives. Every real page loads cleanly, names itself, carries its own address and a written
description, and works with JavaScript switched off. The offline cold open works: with the network
cut, opening `/herd/` straight away still showed the Herd screen.

Three things are wrong. A deep link to Economics, Reports or Journal answers `404` and drops the
reader on the landing page with no explanation, because those three screens are switched off in
this build but still on the list of addresses the app hands out. The page a crawler reads without
JavaScript has two headings instead of one, and neither carries the page-title name. And a wrong
address is answered by a bare "Redirecting…" stub, so a person who mistypes learns nothing.

## PART 2 — FOR AI / DEVELOPERS

Measured on `main` at `3b675fc3` on 2026-12-13, read-only: no source, test, gate, floor, budget or
allowlist was changed to produce this page. The fixes were rows F1–F4 of
`docs/plans/workorder-front-end-crawl.yaml`, and all four landed on 2026-12-13, so the plan file was
deleted.

### How it was measured

```bash
npm run build -- --base=/Pedigree/     # the deploy shape: base is a CLI flag, hard-coded `/` in vite.config.ts
node /tmp/serve.mjs                    # static server on :4173, dist mounted at /Pedigree/, 404.html for unknown paths
node /tmp/crawl.mjs                    # Playwright Chromium: 14 URLs, every internal link, then an offline context
```

The browser is not on this host by default. `npx playwright install chromium` plus
`sh scripts/setup-browser-libs.sh` is the recipe in
[`BROWSER_GATES_ROOTLESS.md`](../rules/BROWSER_EVIDENCE.md); the crawl then ran with
`LD_LIBRARY_PATH=~/.local/pw-libs/usr/lib/x86_64-linux-gnu` and `FONTCONFIG_FILE` set by hand,
because this script does not import `scripts/browser-harness.ts`.

Two earlier readings were the harness, not the app, and are recorded here so nobody repeats them:
the first run served `.wasm` as `application/octet-stream`, which printed a WebAssembly MIME error
on every page, and it fetched `sitemap.xml` URLs against the real `askkim.github.io` origin, which
read as nine 404s. With `.wasm` mapped and the origin rewritten to the local server, both went
away. A crawl you cannot run, or a harness that lies, is not a pass.

### What the crawl saw

Fourteen URLs: the landing page, the twelve `DEEP_LINKABLE_ROUTE_NAMES`, and the legacy
`/importExport/` segment. Ten answered `200`: `/`, `/dashboard/`, `/herd/`, `/bench/`,
`/breeding/`, `/growth/`, `/pedigree/`, `/memo/`, `/import-export/`, `/settings/`, plus the
`/importExport/` alias (eleven documents, ten indexed addresses).

| Check | Result |
| --- | --- |
| Console and network | No console error, no page error, no failed request and no missing asset on any `200` page. |
| One `<h1 id="page-title">` | Yes after boot on every page. **No** without JavaScript — see F2. |
| Self-referential canonical | Yes on all ten. `/importExport/` canonicals to `/import-export/`, which is the legacy-alias rule working. |
| Title and description | Non-empty everywhere, unique across the ten indexed addresses. `/importExport/` repeats the hub's title and description by design, and its canonical points away from itself. |
| No-JS content floor | Present: one prerendered `<h1>` and two paragraphs, 374–565 characters of text and nine screen anchors per page. The hidden three carry the 404 stub instead (389 characters, one anchor). |
| JSON-LD | Every block parses. No `@id` repeats within a page. `#organization` and `#website` repeat across pages by design (one site identity); the alias repeats `#webpage`/`#breadcrumb` of the published hub page. |
| Non-allowlisted route | `/admin/` and `/crm/` answer `404` and boot the landing page — no half-rendered screen. |
| Unknown URL | `404` status with `404.html`, a 1,697-byte `noindex` redirect stub; the browser then moves to `/Pedigree/`. Same for `/herd/animal-1`. See F3. |
| `sitemap.xml` | Ten URLs, every one `200`, and they match the ten emitted pages exactly. The hidden three are pruned. |
| `robots.txt` | `200`, `Allow: /`, the three non-content `Disallow` lines repeated for the named AI crawlers, and `Sitemap:` naming the canonical host. |
| Internal links | 15 unique same-origin links across all pages, all `200`. |
| `?route=` alias | `?route=herd` boots, rewrites to `/Pedigree/herd/` and reads `Herd — The Free Pedigree Project`. `?route=economics` stays on `/Pedigree/` with no message (F1). |
| Offline cold open | Loaded `/Pedigree/` once, waited for `navigator.serviceWorker.ready`, then went offline and opened `/Pedigree/herd/`. Result: `200`, title `Herd — The Free Pedigree Project`, one `<h1 id="page-title">`, body text `Offline Ready`, one cache with 133 entries. The route resolved from the precached shell. |

### Findings

**F1 — HIGH — three allowlisted deep links are dead.** `/economics/`, `/reports/` and `/journal/`
are in `DEEP_LINKABLE_ROUTE_NAMES` and in `PRERENDERED_PAGE_COPY`, but the module hider prunes
their pages, so each answers `404` and boots the landing page. The `?route=` alias for the same
three is accepted by `resolveDeepLinkableRouteName` and then dropped, leaving the reader on `/`
with no sentence saying the screen is not in this build. QR codes, app shortcuts and the Android
mirror all hand out those names. Silence is the defect, not the pruning.

**F2 — MEDIUM — the no-JS document has two `<h1>` and no page-title id.** Each emitted page
carries the app's prerendered `<h1>` and, in `<noscript>`, the preflight
`<h1 class="pedigree-preflight-title">`. Neither has `id="page-title"`; only the React app adds it
after boot. A crawler that runs no script therefore cannot see the one-heading contract.

**F3 — MEDIUM — a wrong address gets a bare redirect.** `404.html` says "Redirecting to The Free
Pedigree Project…", carries `noindex`, and sends the reader to `/Pedigree/`. It names neither the
address that failed nor the nine screens that do exist, so a mistyped or retired URL looks like
the site quietly ignoring it. The status and the `noindex` are right; the copy is not.

**F4 — LOW — the docs disagree with the build about how many pages there are.**
`docs/knowledge/06-platform-build-release.md` says eleven deep-linkable routes and "one real page
per deep-linkable screen"; the allowlist holds twelve names, `scripts/prerender.ts` says "thirteen
real pages", and the build emits nine screen pages plus the landing page and one legacy alias.
`PRERENDERED_PAGE_COPY` still holds copy for the three hidden screens.

### What F1 changed, 2026-12-13

`404.html` is a real not-found page now. It keeps `noindex`, keeps status `404`, and no longer
redirects. It says the address is not here, names the screen when the first segment is a
switched-off deep-linkable screen, lists the nine screens that exist and links back to the app.
The names come from `scripts/siteIdentity.ts`, which fills `%OFF_SCREEN_NAMES%` from the allowlist
minus the pages the build emits, so the sentence follows the module switches.

`?route=economics` no longer lands on the hub in silence. `public/boot/guard.js`, which already loads
on every page, now answers it: when `?route=` names a screen this build switched off, it goes to that
screen's own address, where the page above answers. The handler is in the guard, not in the app
chunk, because the boot closure sits at its 1,213 KiB ceiling (keeper build, base `/`,
`scripts/chunk-budget.json` `boot.maxKiB`) with no room — two attempts that added
app-side code were quarantined by the Merge Train — and not in the page HTML, because the app's
Content-Security-Policy allows only the two inline scripts it hashes. `scripts/siteIdentity.ts` fills
the guard's list from the same allowlist minus the emitted pages, so a module switch cannot leave it
stale. Measured in Chromium on the built site: `/Pedigree/economics/`, `/Pedigree/reports/`,
`/Pedigree/journal/` and each `?route=` alias show `Economics` / `Reports` / `Journal is not switched
on in this build` with ten links, and `?route=herd` still opens Herd.

One gate line moved. `verify-indexability` used to fail a `404.html` without `location.replace`;
that redirect was the defect. It now fails a page that redirects automatically, fails one without the
`click here` link back to the app, fails one that does not name the address it refused, fails one
without the `is not switched on in this build` sentence, and fails one that has lost a hidden
screen's address. No other gate, floor, budget or allowlist changed. The owner has one open decision
about it (`decision-soft-404-gate-direction` in `src/domain/humanAttentionRegister.ts`).

Two-way proof of the softened check, run on 2026-12-13 against the built tree. The good tree passes;
three scratch copies of `dist/` with one promise removed each fail and name the file:

| Tree | Result |
| --- | --- |
| `dist/` as built | PASS |
| `404.html` with `"Address "+p+". "` removed | FAIL — `404.html: no copy that names the address it refused.` |
| `404.html` with ` is not switched on in this build` removed | FAIL — `404.html: no sentence saying a switched-off screen is not in this build.` |
| `404.html` with `"economics",` removed from the list | FAIL — `404.html: names no address for the hidden screen "economics", so its sentence cannot fire on that link.` |

### What changed next: the warm worker offline, 2026-12-13

The gate above made the online answer right, and the offline answer was still wrong: with the
network off, `/Pedigree/economics/` opened the cached landing shell and the app landed on the hub
with no words. The worker chose the shell by route *name* alone, and `economics` is a name it knows,
so a screen this build does not emit still got the app.

The choice now sits in one pure function, `planOfflineNavigation`
(`src/domain/swNavigationPlan.ts`): the landing page answers with `index.html`, a screen this build
emits answers with its own shell (or the landing shell when its page is not precached, which is how
a screen still opens offline), and every other path answers with `404.html` at status 404. The
worker bakes the emitted set in at build time from `DEEP_LINKABLE_ROUTE_NAMES` minus what the module
hider prunes, so the worker, `scripts/prerender.ts` and the sitemap read one list. `404.html` was
already in the precache (it is one of the 133 entries); nothing was added, so the precache stayed at
4,417 KiB of its 4,439 KiB ceiling.

Who answers a switched-off screen: the boot guard answers the `?route=` alias by rewriting the
address to the canonical path, and the worker answers that path with the 404 document. The guard
never answers a path itself and the worker never answers an alias, so no request is answered twice.
Measured offline in Chromium: `?route=economics` ends at `/Pedigree/economics/` showing `Address
/Pedigree/economics/. Economics is not switched on in this build.`

Offline, network cut after one online load, on the built site at `/Pedigree/`:

| Path | Before | After |
| --- | --- | --- |
| `/Pedigree/` | 200 landing | 200 landing |
| `/Pedigree/herd/` | 200, Herd | 200, Herd |
| `/Pedigree/zzz-wrong/` | 404, address, screens | 404, address, screens |
| `/Pedigree/economics/` | **200, landing page, no words** | 404, `Address /Pedigree/economics/. Economics is not switched on in this build.` |
| `/Pedigree/reports/` | **200, landing page, no words** | 404, the same sentence for Reports |
| `/Pedigree/journal/` | **200, landing page, no words** | 404, the same sentence for Journal |

`verify-indexability` grew section 6c in the same direction as the soft-404 check: `src/sw.ts` must hand
the decision to `planOfflineNavigation`, must carry the `SHELL_ROUTES` set, and must not read
`routeNameFromPathname` itself; then the planner is asked about the landing path, every emitted
screen, every switched-off screen and a path that is no screen. The emitted worker is minified and
rebuilds its screen set from the bundled module table, which is why the source contract is checked
together with the planner's answers.

Two-way proof of 6c, run on 2026-12-13 against the built tree:

| Tree | Result |
| --- | --- |
| `dist/` as built | PASS |
| `src/sw.ts` back to `routeNameFromPathname` alone | FAIL — `src/sw.ts does not call planOfflineNavigation…` and `src/sw.ts reads routeNameFromPathname itself…` |
| planner answering `shell` for any known route name | FAIL — `planOfflineNavigation answers "shell" for /economics/, a switched-off screen this build emits no page for; it must answer "not-found".` (also `reports`, `journal`) |

### What F3 changed, 2026-12-13

The not-found page now prints the address it refused (`Address /Pedigree/herd/animal-1.`), keeps
the nine screens as links, and gives a nested address its own sentence: `The app has no record here. If a
label named an animal or a cage, open Herd and search for it.` Measured in
Chromium on the built site — `/Pedigree/herd/animal-1` answers `404`, stays at its own address and
shows that sentence; `/Pedigree/zzz-nope/` shows the address and the screens;
`/Pedigree/economics/` still names the switched-off screen. Nothing bounces to the hub.

### What F4 changed, 2026-12-13

The build chapter, the prerender header, the site-identity header and the hosting notes each carried
a different count of screens and pages. Each now says twelve deep-linkable names, that the module
hider prunes `economics`, `reports` and `journal`, and that nine screen pages plus the landing page
and the `/importExport/` alias are what the build emits. `docs/knowledge/06-platform-build-release.md`
also stops calling the 404 a redirect.

### What was not checked

- Only Chromium, headless, one desktop viewport. No phone viewport, no touch, no Firefox or Safari.
- The site was served from a local static server that mimics GitHub Pages (`/Pedigree/` mount,
  `404.html` for unknown paths), not from Pages itself, and not from the `release` branch.
- No OAuth, no cloud sync, no native bridge: none of them is reachable from a crawl.
- The crawl read the HTML a browser receives. It did not check image bytes, CSS layout, print
  output, or whether a prerendered page's copy matches the screen's live content word for word.
- `verify:indexability` was not re-run on this `dist/`; it is the repo's own gate for this surface
  and it is a separate check from this crawl.
