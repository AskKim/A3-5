# Driving a real screen in the chat browser

## PART 1 — FOR HUMANS

Screen checks were failing for every chat on 2026-12-12, and agents fell back to "builder proofs" — a
unit test that proves a value and never shows the screen. Three symptoms: a Herd row click did nothing,
one field fill in the edit dialog hung, and the sample herd vanished between tool calls.

The cause was the harness, not the app. A new browser per check has no IndexedDB, so the herd was gone.
Rows were looked for as `tbody tr`, but each row is a `button` inside the region `Rabbit herd list`, so a
click landed on something that is not the row. A fixed banner covers the page bottom, and some dialog
fields sit in a collapsed section: in the DOM, not visible, and `fill()` waits until it times out.

Follow this recipe in order.

## PART 2 — FOR AI / DEVELOPERS

The chat browser (`preview` tools) is one persistent tab per chat, and it is the harness to use. A new
context has no IndexedDB, so the seeded herd is gone; the tab outlives tool calls, so seed once and keep
using that tab.

### 1. Open the tab and seed it once

```
preview {action: "open", mode: "browser"}     # resumes the chat's tab; never a new context
```

Then, only when the page shows Getting Started:

- `Continue`, `Continue`, then check `input[name="getting-started-mode"][value="sample"]` and press
  `Finish setup`. That loads the sample herd: 11 active rabbit records, `NZR-201` is
  "Copper Creek Firestorm".
- Seeding twice doubles the herd. Seed only when `#page-title` reads "Welcome to the Free Pedigree
  Project".
- Keep the tab. Closing it or opening a second context loses the herd and the service worker state.

#### The build's base path is not `/`

`dist/index.html` loads the entry script and `/boot/guard.js` under a base path (`/A3-5/assets/index-x.js` for this repo). Read that base from `index.html`, serve the copy under it and open `<base>/herd/`. A wrong base looks exactly like a dead app: every asset answers 404, `div.pedigree-static-intro` stays on screen and `#page-title` never appears — which is also why other chats saw `Not found` pages.

## 2. Serve the build you just measured, from a fresh folder

A dev server is not the build: it answers hundreds of separate module requests, so a measurement can
race a chunk still loading. Serve `dist/` instead, and copy it before you start so a later rebuild
cannot mix into the run:

```bash
npm run build
rm -rf /tmp/serve && cp -a dist /tmp/serve
python3 -m http.server 3008 --directory /tmp/serve --bind 0.0.0.0 &
```

The Cloud browser reaches one origin only: the chat's preview hostname that `preview` opens, on the
port the sandbox reports. It refuses `http://localhost:<port>`.

### 3. Prove the server is up, then empty is only after 200

A screen counts as empty only after the server answers 200 and the app's own heading is on screen.
A blank page, a 403, a 502 or a spinner is not "no data".

Test with the preview hostname, not `127.0.0.1`: the tunnel sends that `Host`, and the dev server
refuses a host it was not told about with a 403, which the tunnel turns into a plain `Not found` page.

```bash
HOST=pv-<chat>.freebuff.site
curl -s -H "Host: $HOST" -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3008/herd/   # 200
```

Start the dev server with both variables, or the 403 returns:

```bash
PREVIEW_ALLOWED_HOSTS="*" __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS="$HOST" \
  npx vite --host 0.0.0.0 --port 3008
```

`PREVIEW_ALLOWED_HOSTS` alone is enough for `vite preview`, not for `vite dev`.

### 3a. Drive the tab the panel opened, never a fresh URL

`preview {action:"open", mode:"browser"}` gives the chat's tab a one-time ticket. A new tab at the
same origin without that ticket answers `Not found`, and a screenshot of it looks like a broken app.
Reload the ticketed tab (`preview {action:"navigate", to:"reload"}`) and drive that one; after a
reload, click the row again, because the tab returns to the herd list.

### 4. Reset the service worker, keep the data

The built app registers a worker that can serve an older bundle from cache. At the start of each check,
inside the page: unregister the workers and delete only the worker's caches. Never clear IndexedDB —
that is the herd.

```js
await page.evaluate(async () => {
  for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
  for (const k of await caches.keys()) await caches.delete(k);
  return { workers: (await navigator.serviceWorker.getRegistrations()).length, caches: (await caches.keys()).length };
});                                                            // { workers: 0, caches: 0 }
```

### 5. Compare the bundle on the page with the build you just made

If the page runs an older entry chunk, every later measurement is about a different app.

```bash
node scripts/check-bundle-hash.mjs            # prints the sha256 prefix of /tmp/serve's entry chunk
```

```js
await page.evaluate(() => Array.from(document.scripts).map((s) => s.src).filter((s) => /assets\/index-/.test(s)));
```

The entry name on the page must match the one `scripts/check-bundle-hash.mjs` printed, or reload once
and compare again before you measure.

### 6. Click the real control, never a coordinate

- Rows are `button` elements inside the region `Rabbit herd list`, named
  `"<Name> <EarTattoo> Sample <Sex> · <Breed> · <Status> …"`. Select
  `page.getByRole('button', { name: /Copper Creek Firestorm/ })`, not `tbody tr`.
- On a phone width the row is below the fold: `isVisible()` is false until the click scrolls to it.
  Scroll first, then click, then read `isVisible()` again.
- Two fixed banners sit over the page bottom and eat the click: the dev build's `Reload app preview`,
  and the shipped build's install offer, dismissed by `Dismiss install offer`. Dismiss by role, only
  when present.
- After a rebuild the app can open **"Browser Storage Cleared — Restore Your Herd?"** over everything.
  It blocks every click until it is answered. Press **"Confirm Reload Sample Data"** (or "Start Over
  with an Empty Workspace") before measuring.
- A dialog can refuse to save and say why in its own text. Read the dialog body before calling it a
  hang: "Update Kindling" needs `Actual Kindling Date` (`input[id$="-out-birth"]`) or
  `Save Outcome` silently does nothing.
- In the edit dialog, some fields live in a collapsed section: the element is in the DOM, is not
  visible, and `fill()` waits until it times out — this is the "fill hangs" report. Press the section
  heading first, then fill `input[id$="-cage"]`, `input[id$="-gc"]`, `input[id$="-name"]`.
- The dialog's own controls: `Save Rabbit`, `Cancel`, `Close modal`.

### 7. The working end-to-end check

Seen on 2026-12-12 at 1280x800, 390x844 and 360x640, all three green:

```
open /herd/ → click the "Copper Creek Firestorm" row → press "Edit" → fill the cage field → press
"Save Rabbit" → the dialog closes and the animal page shows the new cage value
```

Result: `saved: true` at all three widths, `[role="dialog"]` count back to 0.

### 7a. Run it as one command

`npm run screens:walk -- [--port 3008] [--checks herd-edit,kindling,second-litter,certificate]` serves a fresh copy of
`dist/`, checks the bundle hash, clears the worker and its caches, dismisses the two offers, then prints
`PASS` or `FAIL` for `herd-edit`, `kindling-save` and `certificate-download` with the words it saw.
It needs `npm run build`, Playwright's Chromium (`npx playwright install chromium`, then
`sh scripts/setup-browser-libs.sh` on a rootless host) and a free port; it drives `127.0.0.1:<port>`
itself, so the tunnel and its ticket are not in the path. It is not a gate, and it does not cover a
hidden module, a print layout or every screen.

### 7b. A printed document

A second check, for a printed document rather than a screen (2026-12-12): `/breeding/` → `Breeding Cert` →
`Download .HTM`, then read the file. With the workspace name left at the `My Workspace` placeholder
the sire card printed `Owner: The Free Pedigree Project` and the dam card printed the same — the
placeholder never appeared (`grep -c 'My Workspace'` = 0). After setting the sire's own owner name to
`Riverside Rabbitry` in the animal editor (open it with the `More details (optional)` summary, then
fill `input[id$="-owner"]`) and downloading again, the sire card printed `Owner: Riverside Rabbitry`.
The certificate's owner line is the one to watch: it is built per card, so a change to the fallback
shows up twice.

### 8. What this proves, and what it does not

A screen check is a click path with a visible result, with the console open. A passing unit test is not a
screen check. Both are useful; only the first answers "does the owner see it".
