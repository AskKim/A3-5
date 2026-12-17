# Offline deep links

## PART 1 — FOR HUMANS

"Does a deep link still open with the network off?" was a look someone did by hand, and a chat
answering from memory. One command answers it from a real build now:

```bash
npm run build
npm run check:offline-deep-links
```

It loads the built site once in Chromium so the service worker installs, cuts the network, then opens
every deep-linkable route by the path the build publishes. A local `npm run build` uses base `/`
(`/herd/`, `/import-export/`, …); the A3-5 Pages deploy build, made with `--base=/A3-5/`, gives
`/A3-5/herd/`, `/A3-5/import-export/`, …. Run the check with `--base=/A3-5/` to open those paths.
For each route it checks four things: the page rendered a heading, that heading belongs to the route
(most screens use the title; `Bench` reads `Bench · Rabbit` and `memo` reads `Rabbit Memo Pad`), the
`document.title` starts with the route's title, and no request reached the network.

It prints one line per route: route, path, whether it loaded, the title it got, and PASS or FAIL with
the reason.

**It is not in the gates.** Adding it to `scripts/gates.json` would mean every future landing needs a
Chromium download and a browser run, which is minutes on every change and a new way for the train to
fail for a reason the change did not cause. Run it when the service worker, the precache, the route
list, the base path or the `globIgnores` list changes — or before a release.

The script name starts with `check:`, not `verify:`, because the preflight lint reads every `verify:`
script as a gate that a step must reach. This one is not a gate, and the name says so.

If Chromium is not installed the command fails and prints the install commands. It never skips
silently: a browser that is not there is not a pass.

## PART 2 — FOR AI / DEVELOPERS

`npm run check:offline-deep-links` → `scripts/verify-offline-deep-links.ts`.

| It reads | Why |
| --- | --- |
| `dist/` | The build is what ships. `npm run build` first. |
| `src/domain/deepLinkRoutes.ts` | The allowlist of routes an outside link may open. |
| `scripts/hidden-omission-plan.ts` (`visibleDeepLinkRoutes`) | A route whose module is hidden is not in this build, so it is not measured. |
| `src/domain/routePaths.ts` (`routeSlugFor`) | The published path, which is not the route name for every screen. |
| `ROUTE_TITLES` in `src/hooks/workspaceStore/workspaceRoutes.ts` | The expected title and heading. |
| the build's asset URLs (`assetBaseFromIndex`) | The build's base; `resolveBuiltBase` (the canonical link) is the fallback, and `--base=/<repo>/` overrides both. |

Serving and the browser come from the one harness the other browser checks use:
`serveDist(dist, { base })` and `launchBrowser()` in `scripts/browser-harness.ts`, with the install
hints and the rootless recipe beside them. The pure half — the route list, the URL, the verdict, the
table — is `scripts/lib/offline-deep-links.ts`, tested by
`src/app/__tests__/offlineDeepLinks.test.ts`, so the rules are checked without a browser.

**What it cannot check.** It starts from a warm install: the first online load is what precaches, so a
route that fails on a *cold* first visit while offline is not covered here. It does not prove the
service worker serves the right bytes for a hidden module, does not open a route's deeper links or
forms, does not test offline writes, and does not measure phone widths — those stay with
`verify:reflow-browser` and `verify:click-through`. It runs in one browser on one machine.

When a route fails, the failure is the finding: write it as a row in a plan file with the path, the
heading it got and the expected title. Do not widen this command to make it pass.
