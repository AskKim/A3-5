# Worker update — what a keeper's copy does when a new build ships

## PART 1 — FOR HUMANS

For an offline-first app, the worst bug is a device that never sees a fix. This check builds two
versions of the same tree, the second with one word changed in the Getting Started heading, serves the
first, loads it in a real browser so the worker installs, then serves the second at the same address
and reloads. It prints a five-row table:

```bash
npm run check:worker-update
```

| It answers | What a good answer looks like |
| --- | --- |
| Does the new version arrive on a normal reload, then a second reload? | reload 1 may still show the old build; reload 2 is new |
| Does it ever serve the old version once the new one is available? | no |
| Does the precache keep both versions' shell, or clean the old one out? | one revision of the shell, and all seven update-set items present |
| With the network cut, do the deep links still open, and on which version? | all of them open; the row reports whether they opened on the first or second build |
| What happens on a first visit when the worker cannot install? | the page still renders; the row reports how many console errors were named |

The check exits non-zero when a row fails: the second reload is still old, the old build returns, the
precache keeps more than one shell revision or misses an update-set item, a deep link does not open,
or a first visit does not render. The offline row reports which build opened the links and the first-visit row reports how
many console errors were named; neither is a pass condition. Two builds and a browser run cost about
four minutes, so **it is not in the gates**: every landing would pay for it. Run it when the worker,
the precache, the update path or `vite.config.ts` changes, or before a release.

What it cannot check: a real deploy (the second build is served from the local harness, not the
host), a browser that refuses service workers (it blocks `sw.js` on purpose to test the page, not the
browser), a keeper who leaves the tab open for days without a reload, storage quota failures, and
whether the new version's data migration is correct — this check is about delivery, not content.

## PART 2 — FOR AI / DEVELOPERS

`npm run check:worker-update` → `scripts/check-worker-update.ts`, with the rules in
`scripts/lib/worker-update.ts` and their test in `src/app/__tests__/workerUpdate.test.ts`.

What a new build changes in the cache: `src/sw.ts` is built in `injectManifest` mode; it adds
`self.__WB_MANIFEST` to a `PrecacheController` cache list, and the build inlines one `{ url, revision }`
entry per precached file into `dist/sw.js`. A different build writes a different `sw.js`, the browser
installs it, and this worker waits after install until the page sends `SKIP_WAITING`; it then calls
`skipWaiting()` and claims open pages on activate. Workbox's own cleanup then drops outdated
revisions. With Pause App Updates on, install stops before the precache and the old worker stays in
place. The check measures that path instead of trusting the comment that describes it.

The update set the precache row checks has seven items: `/`, `/index.html`, `/sw.js`,
`/manifest.webmanifest`, `/404.html`, the app shell entry chunk from the second build's
`build.json`, and the `workbox-precache-v2-<origin>/` cache name.

The two builds: version A is `npm run build` in this tree; version B is `git archive HEAD` unpacked in
a temporary folder, with `node_modules` linked in and the Getting Started heading given
` (second build)`. Both are served from the harness's `serveDist` on one fixed port, because a worker
update needs one origin; the port is the one harness option this check added.

Answers are read from the page: the heading carries the marker, `document.title` is the app's own,
and the cache is read with `caches.keys()` and `caches.open()` inside the page. The shell's revisions
are counted by path (`/index.html`), because `import-export/index.html` is a different page that ends
the same way.

A failing answer is a finding, not a reason to soften the table: write it as a plan row with the
acceptance you would hold the fix to.
