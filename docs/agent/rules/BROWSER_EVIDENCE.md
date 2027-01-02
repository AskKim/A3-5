SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Browser evidence: the rootless setup, the screen recipe and the observed click-through run

**Merged page.** Three pages became this one: `BROWSER_GATES_ROOTLESS.md`,
`BROWSER_SCREEN_CHECKS.md` and `CLICK_THROUGH_EVIDENCE.md`. Nothing was summarized away: each part was
its source page word for word when merged, with its headings moved two levels down and its dates and
commands as written. The sources moved to `AskKim/buffy` under `archive/agent/` and are archived,
not deleted. **Fresh-eyes fixes (2026-12-17):** ten breaks from the 2026-12-16 fresh-eyes read are
corrected in place below; the archive keeps the original wording, and script gaps are marked where
wording alone cannot fix the behavior. **Fresh-eyes fixes (2027-01-02):** the hidden-id count, the
deep-linkable hidden names, the hidden `cages`/`shows` status path, the row's accessible name, the
banner list, the empty-workspace wording and the `screens:walk` empty-match note are corrected in
place below.

## PART 1 — FOR HUMANS

Two browser checks drive a real browser over the built app: the layout check
(`npm run verify:reflow-browser`) and the journey check (`npm run verify:click-through`).

On a shared cloud machine the browser or the system libraries it needs are often missing, and the usual
fix needs administrator rights. `npx playwright install chromium` puts the browser in your home folder,
and `sh scripts/setup-browser-libs.sh` puts the system libraries and font config there.

The chat browser needs different care: one tab, seeded once, then a fresh copy of the build.

Three real journeys were driven in a real browser on 2026-12-02 — first run, add a rabbit, edit it. All
three passed.

A missing browser is never a pass: with `CI` unset the check prints `BLOCKED` and exits `2`; under `CI` it prints `FAIL` and exits `1`. Either way the release gate fails.

## PART 2 — FOR AI / DEVELOPERS

### What this page is

One page for every browser check this repository runs: how to give a rootless host a working Chromium,
how to drive one seeded chat-browser tab and trust the result, and the observed click-through run with
the contract that applies when no browser exists.

### Provenance

| Source page | What it holds | Dates it carries | The reading kept |
| --- | --- | --- | --- |
| `BROWSER_GATES_ROOTLESS.md` | The committed rootless setup (`scripts/setup-browser-libs.sh`), how the harness finds the folder, why the font config matters, the 2026-12-12 measurement, the hidden-screen counts and the audit-build recipe. | Measured 2026-12-12. | The newest reading. |
| `BROWSER_SCREEN_CHECKS.md` | The three symptoms of 2026-12-12, the one-tab recipe, the base-path trap, the service-worker reset, the bundle-hash compare, clicking by role, the working end-to-end check, `npm run screens:walk`, the printed-document check and what a screen check proves. | 2026-12-12. | The only reading of this procedure. |
| `CLICK_THROUGH_EVIDENCE.md` | The observed `verify:click-through` run with its output, how the browser was obtained for that run, the blocked-browser contract, the 2026-12-03 re-observation and the residual caveat. | Run 2026-12-02; page last edited 2026-12-02; re-observed 2026-12-03. | The only reading of that run. |

### Where two pages differ

They differ on how the browser's system libraries are obtained, and both readings are kept:

- `CLICK_THROUGH_EVIDENCE.md` (2026-12-02) says the packages were extracted **for that run only** under
  `/tmp/pwlibs/root` with `/tmp/pwfonts/fonts.conf`, the scratch files were deleted afterwards, and
  "None of this is part of the committed gate". That was true on 2026-12-02.
- `BROWSER_GATES_ROOTLESS.md` (2026-12-12) is the newer reading and the one that now holds: the setup
  **lives in the repo** as `scripts/setup-browser-libs.sh`, unpacks into `~/.local/pw-libs` with apt state
  in `~/.local/pw-apt`, writes `~/.config/fontconfig/fonts.conf`, and `applyPrivateBrowserLibs()` in
  `scripts/browser-harness.ts` finds it with no exported variable. It is newer because it was committed:
  a `/tmp` prefix does not survive a sandbox reset, the home folder does.

### Contents

- [Part 1 — Rootless host: the browser and its libraries](#part-1)
- [Part 2 — Driving a real screen in the chat browser](#part-2)
- [Part 3 — The click-through run: observed record](#part-3)

<a id="part-1"></a>

## Part 1 — AskKim/buffy archive/agent/BROWSER_GATES_ROOTLESS.md

Source page kept below (measured here on 2026-12-12), corrected in place on 2026-12-17; the archive keeps the original. Headings sit two levels down so this page has one
outline.

### Running the browser gates on a rootless host

#### PART 1 — FOR HUMANS

The layout check (`npm run verify:reflow-browser`) and the journey check (`npm run verify:click-through`)
drive a real browser over the built app. On a shared cloud machine the browser is usually missing and so
are the system libraries it needs, and the usual fix needs administrator rights. This page is the setup.
The first command installs the browser; the script unpacks the system libraries into your home folder and
writes a small font config, so the check then runs with no extra variables. It changes nothing outside
your home folder and nothing in the app.

Run it once per machine:

```bash
npx playwright install chromium     # the browser itself, ~126 MB, no root
sh scripts/setup-browser-libs.sh    # the libraries it links against, unpacked under ~/.local/pw-libs
npm run build                       # the check reads dist/
npm run verify:reflow-browser
```

A `BLOCKED` line (or a CI `FAIL`) is never a pass. Install the browser first, then run the script, then confirm the check
prints a measured `PASS` with a count above zero.

#### PART 2 — FOR AI / DEVELOPERS

`npm run verify:reflow-browser` needs Playwright's Chromium and the shared libraries it links against.
CI installs them with `npx playwright install --with-deps chromium`; a cloud runner often has the home
cache of browsers but not the libraries, and `--with-deps` needs root. Before the setup below the gate
printed `BLOCKED — system library libglib-2.0.so.0 is missing`, which is honest but leaves the
measurement undone.

**The setup lives in the repo now.** `scripts/setup-browser-libs.sh` gives `apt` a private state
directory in `~/.local/pw-apt`, resolves the dependency list with `apt-cache depends --recurse` from the
Ubuntu 24.04 archives, unpacks every package into `~/.local/pw-libs` with `dpkg-deb -x`, and writes
`~/.config/fontconfig/fonts.conf` with the extracted font folders and a cache folder you own. Nothing is
installed system-wide, no package here is licence-gated, and the home folder survives a sandbox reset
where `/tmp` does not.

**The gate finds that folder by itself.** `applyPrivateBrowserLibs()` in `scripts/browser-harness.ts`
prepends `~/.local/pw-libs/usr/lib/<triplet>-linux-gnu` to `LD_LIBRARY_PATH` inside
`launchBrowser()`: Chromium is a child process, so its loader reads the variable from the gate's
environment. On CI the folder is absent and the helper returns null, so nothing changes there. The
fontconfig fallback in `applyUserFontConfig()` then points `FONTCONFIG_FILE` at the user config, which is
why no export line is needed in front of `npm run verify:reflow-browser`.

**Why the font config matters.** A container with no `/etc/fonts/fonts.conf` lets Skia abort on the
first screen that asks for a font fallback — `FATAL:third_party/skia/src/ports/SkFontMgr_FontConfigInterface.cpp:163
Not implemented` — which arrives as `Target page, context or browser has been closed` on bench at 200%
and memo at 400%. The font folders and a writable cachedir in the user config are what stop it.

**Measured here on 2026-12-12**, with no `LD_LIBRARY_PATH`, no `FONTCONFIG_FILE` and no `XDG_CACHE_HOME`
exported: `PASS — 10 link-openable route(s) x 3 viewport(s) plus 7 in-app route(s) x 4 widths = 58
rendered measurements`, and that build made no retry. The widths are 320x512 @2x, 360x640 @2x (the
narrowest width of the 360px–639px phone band), 640x512 @2x, and 390x844 @2x for the screens a link
cannot open. That was the 2026-12-12 reading: three deep-linkable names were hidden modules that build
did not ship (`economics`, `reports`, `journal`) and five more screens stayed unmeasured for the same
reason (`feed`, `crm`, `judge`, `calendar`, `genetics`). Today `MODULE_STATUS` in `src/app/moduleHiderIds.ts` has 36 hidden ids; seven deep-linkable names are hidden
(`growth`, `shows`, `e-legs`, `calendar`, `economics`, `reports`, `journal`), other in-app screens whose module is
hidden or limited stay unmeasured for the same reason, and the current gate retries a failed link route
or in-app door once. The pass line names each one. That is the module switch working, not a missing
door.

To measure a hidden screen without shipping it, run the same gate against the audit build and turn the
module on only inside the test browser:

```bash
npm run build:audit
REFLOW_AUDIT=1 npm run verify:reflow-browser
npm run build               # put the release dist back before landing
```

`REFLOW_AUDIT=1` refuses a release `dist/` (its `hidden-omitted.json` must say `auditBuild: true`), and
the pass line then opens with `PASS (AUDIT BUILD — hidden modules on, not the shipping build)`.

---

<a id="part-2"></a>

## Part 2 — AskKim/buffy archive/agent/BROWSER_SCREEN_CHECKS.md

Source page kept below (symptoms seen and recipe measured on 2026-12-12), corrected in place on 2026-12-17; the archive keeps the original. Headings sit two levels down so this page has one
outline.

### Driving a real screen in the chat browser

#### PART 1 — FOR HUMANS

Screen checks were failing for every chat on 2026-12-12, and agents fell back to "builder proofs" — a
unit test that proves a value and never shows the screen. Three symptoms: a Herd row click did nothing,
one field fill in the edit dialog hung, and the sample herd vanished between tool calls.

The cause was the harness, not the app. A new browser per check has no IndexedDB, so the herd was gone.
Rows were looked for as `tbody tr`, but each row is a `button` inside the region `Rabbit herd list`, so a
click landed on something that is not the row. A fixed banner covers the page bottom, and some dialog
fields sit in a collapsed section: in the DOM, not visible, and `fill()` waits until it times out.

Follow this recipe in order.

#### PART 2 — FOR AI / DEVELOPERS

The chat browser (`preview` tools) is one persistent tab per chat, and it is the harness to use. A new
context has no IndexedDB, so the seeded herd is gone; the tab outlives tool calls, so seed once and keep
using that tab.

##### 1. Open the tab and seed it once

```
preview {action: "open", mode: "browser"}     # resumes the chat's tab; never a new context
```

Then, only when the page shows Getting Started:

- `Continue`, `Continue`, then check `input[name="getting-started-mode"][value="sample"]` and press
  `Finish setup`. That loads the sample herd: 11 active rabbit records, `NZR-201` is
  "Copper Creek Firestorm".
- Seeding twice doubles the herd. Seed only when `#page-title` reads "Welcome to The Free Pedigree
  Project".
- Keep the tab. Closing it or opening a second context loses the herd and the service worker state.

###### Read the build's base path from `index.html`

Local `npm run build` uses base `/`, so `dist/index.html` loads `/assets/index-x.js` and `/boot/guard.js`; subpath builds pass `--base` (for example `/A3-5/assets/index-x.js`). Read that base from `index.html`, and when it is not `/`, serve the copy under it and open `<base>/herd/`. A wrong base looks exactly like a dead app: every asset answers 404, `div.pedigree-static-intro` stays on screen and `#page-title` never appears — which is also why other chats saw `Not found` pages.

#### 2. Serve the build you just measured, from a fresh folder

A dev server is not the build: it answers hundreds of separate module requests, so a measurement can
race a chunk still loading. Serve `dist/` instead, and copy it before you start so a later rebuild
cannot mix into the run:

```bash
npm run build
rm -rf /tmp/serve && cp -a dist /tmp/serve
python3 -m http.server 3008 --directory /tmp/serve --bind 0.0.0.0 &
```

The server above serves `/tmp/serve` at `/`; if the build's base is a subpath, put the files under that path or use a server that strips the prefix.

The Cloud browser reaches one origin only: the chat's preview hostname that `preview` opens, on the
port the sandbox reports. It refuses `http://localhost:<port>`.

##### 3. Prove the server is up, then empty is only after 200

A screen counts as empty only after the server answers 200 and the app's own heading is on screen.
A blank page, a 403, a 502 or a spinner is not "no data".

Test with the preview hostname, not `127.0.0.1`: the tunnel sends that `Host`, and the dev server
refuses a host it was not told about with a 403, which the tunnel turns into a plain `Not found` page.

```bash
HOST=pv-<chat>.freebuff.site
BASE=/   # or the subpath read from the build's index.html, e.g. /A3-5/
curl -s -H "Host: $HOST" -o /dev/null -w '%{http_code}\n' "http://127.0.0.1:3008${BASE}herd/"   # 200
```

Start the dev server with the named host, or the 403 returns:

```bash
PREVIEW_ALLOWED_HOSTS="$HOST" \
  npx vite --host 0.0.0.0 --port 3008
```

`PREVIEW_ALLOWED_HOSTS` is read by both `vite dev` and `vite preview` and takes named hosts only; `"*"` is not a wildcard, because `previewAllowedHosts()` keeps it as the literal hostname `"*"` and any other host still gets a 403.

##### 3a. Drive the tab the panel opened, never a fresh URL

`preview {action:"open", mode:"browser"}` gives the chat's tab a one-time ticket. A new tab at the
same origin without that ticket answers `Not found`, and a screenshot of it looks like a broken app.
Reload the ticketed tab (`preview {action:"navigate", to:"reload"}`) and drive that one; after a
reload, click the row again, because the tab returns to the herd list.

##### 4. Reset the service worker, keep the data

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

##### 5. Compare the bundle on the page with the build you just made

If the page runs an older entry chunk, every later measurement is about a different app.

```bash
node scripts/check-bundle-hash.mjs /tmp/serve # prints the sha256 prefix of /tmp/serve's entry chunk
```

```js
await page.evaluate(() => Array.from(document.scripts).map((s) => s.src).filter((s) => /assets\/index-/.test(s)));
```

The entry name on the page must match the one `scripts/check-bundle-hash.mjs` printed, or reload once
and compare again before you measure.

##### 6. Click the real control, never a coordinate

- Rows are `button` elements inside the region `Rabbit herd list`, named
  `"Open <Name>, ear number <EarTattoo>, <Sex> · <Breed> · <Status> …"`. Select
  `page.getByRole('button', { name: /Copper Creek Firestorm/ })`, not `tbody tr`.
- On a phone width the row is below the fold: `isVisible()` is false until the click scrolls to it.
  Scroll first, then click, then read `isVisible()` again.
- A fixed banner sits over the page bottom and eats the click: the shipped build's install offer,
  dismissed by `Dismiss install offer`. Dismiss by role, only when present.
- After a rebuild the app can open **"Browser Storage Cleared — Restore Your Herd?"** over everything.
  It blocks every click until it is answered. Press **"Confirm Reload Sample Data"** (or "Start Over
  with an Empty App") before measuring.
- A dialog can refuse to save and say why in its own text. Read the dialog body before calling it a
  hang: "Update Kindling" needs `Actual Kindling Date` (`input[id$="-out-birth"]`); without it
  `Save Outcome` keeps the dialog open and shows `Pick the actual kindling date before saving.`
- In the edit dialog, some fields live in a collapsed section: the element is in the DOM, is not
  visible, and `fill()` waits until it times out — this is the "fill hangs" report. Press the
  `More details (optional)` summary that holds the field first, then fill the field inside (for example
  `input[id$="-owner"]` or `input[id$="-reg"]`); the Animal Name field `input[id$="-name"]` stays open.
  The cage field `input[id$="-cage"]` is hidden with Cages and `input[id$="-gc"]` is hidden with Shows
  in the current build (`cages: 'hidden'`, `shows: 'hidden'` in `src/app/contentPluginManifest.ts`,
  spread into `MODULE_STATUS` in `src/app/moduleHiderIds.ts`), so neither exists on the shipping build;
  they appear only when those modules are on.
- The dialog's own controls: `Save Rabbit`, `Cancel`, `Close modal`.

##### 7. The working end-to-end check

Seen on 2026-12-12 at 1280x800, 390x844 and 360x640 with the cage field, all three green while Cages
still shipped:

```
open /herd/ → click the "Copper Creek Firestorm" row → press "Edit" → fill the cage field → press
"Save Rabbit" → the dialog closes and the animal page shows the new cage value
```

Result: `saved: true` at all three widths, `[role="dialog"]` count back to 0.

Cages and Shows are hidden in the current shipping build, so the check now uses a field that ships:

```
open /herd/ → click the "Copper Creek Firestorm" row → press "Edit" → fill `input[id$="-name"]` →
press "Save Rabbit" → the dialog closes and the animal page shows the new name
```

**Script gap.** `scripts/screens-walk.mjs` `herd-edit` still fills `input[id$="-cage"]` and times out on
the shipping build; the script needs a field that still ships before `herd-edit` can pass.

##### 7a. Run it as one command

`npm run screens:walk -- [--port 3008] [--checks all]` serves a fresh copy of
`dist/`, checks the bundle hash, clears the worker and its caches, dismisses the two offers, then prints
`PASS` or `FAIL` with the words it saw. The eight check flags are `herd-edit`, `kindling`,
`second-litter`, `certificate`, `setup-empty`, `setup-sample`, `setup-import` and `wiped-recovery`; the
printed records for those checks are `herd-edit`, `kindling-save`, `second-litter`, `certificate-download`,
`setup-empty`, `setup-sample`, `setup-import` and `wiped-recovery`, plus `bundle-hash`. Pass flags, not
printed record names: `--checks kindling-save` matches no check, and a run that matches no check can end
with `PASS — every screen check ran` with no screen check result, only the `bundle-hash` record
(**script gap**). Default `all` runs every check.
The `herd-edit` record still times out on the shipping build (**script gap** above).
It needs `npm run build`, Playwright's Chromium (`npx playwright install chromium`, then
`sh scripts/setup-browser-libs.sh` on a rootless host) and a free port; by default it drives
`127.0.0.1:<port>` itself, so the tunnel and its ticket are not in the path (`--origin` points it at
the preview hostname instead). It is not a gate, and it does not cover a hidden module, a print layout
or every screen.

##### 7b. A printed document

A second check, for a printed document rather than a screen (2026-12-12): `/breeding/` → `Breeding Cert` →
`Download .HTM`, then read the file. With the workspace name left at the `My Workspace` placeholder
the sire card printed `Owner: The Free Pedigree Project` and the dam card printed the same — the
placeholder never appeared (`grep -c 'My Workspace'` = 0). After setting the sire's own owner name to
`Riverside Rabbitry` in the animal editor (open it with the `More details (optional)` summary, then
fill `input[id$="-owner"]`) and downloading again, the sire card printed `Owner: Riverside Rabbitry`.
The certificate's owner line is the one to watch: it is built per card, so a change to the fallback
shows up twice.

##### 8. What this proves, and what it does not

A screen check is a click path with a visible result, with the console open. A passing unit test is not a
screen check. Both are useful; only the first answers "does the owner see it".

---

<a id="part-3"></a>

## Part 3 — AskKim/buffy archive/agent/CLICK_THROUGH_EVIDENCE.md

Source page kept below (run observed 2026-12-02, re-observed 2026-12-03, page last edited 2026-12-02), corrected in place on 2026-12-17; the archive keeps the original. Headings sit two levels down so this page has one
outline.

SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

### Click-Through Gate: Observed Run Record

**Last-Edited Timestamp:** 2026-12-02

#### PART 1 — FOR HUMANS

Three real journeys were driven in a real browser — opening the app for the first time, adding a
rabbit, and editing it — and all three passed. This page records that evidence, how the browser was
made to run on a machine without root, and what happens when no browser exists: the step reports a
HIGH finding and fails the release gate instead of pretending it passed.

#### PART 2 — FOR AI / DEVELOPERS

The commands, their output and the blocked-browser contract. The binding rule stays in
`prompts/preflight/uni/run/guardrails.md`; this page holds the evidence behind it.

The Phase B `click-through` step is proven, not proposed: its three journeys have run in real headless
Chromium against a served `dist/` build, and the blocked-browser path is a HIGH finding rather than a
silent pass. This file records that evidence so a later summary cannot quietly describe the journeys as
unexecuted.

#### The run that was observed

Command `npm run verify:click-through` against `dist/` built from this tree, one browser per journey:

```
JOURNEY first-run PASS
JOURNEY add-record PASS
JOURNEY edit-record PASS
OK [verify:click-through] journeys=3 failed=0 passed=first-run,add-record,edit-record
   — a fresh profile finished Getting Started onto Home (All Species), a new rabbit survived a reload,
     and an edit survived a reload, in headless Chromium against dist/
```

Exit code `0`. The first-run journey finishes Getting Started (choosing the empty workspace on purpose)
and lands on Home (All Species); the add-record journey creates a rabbit and reloads to prove the save
reached storage; the edit-record journey adds its own seed record, renames it and reloads to prove the
edit did too.

#### How the browser was obtained here

The cloud runner has no root and Chromium installed but would not start: its shared libraries
(`libglib-2.0.so.0` and friends) were absent. For that run only, the needed Ubuntu packages were
downloaded with a user-writable APT state/cache, extracted under `/tmp/pwlibs/root`, and used through
`LD_LIBRARY_PATH` plus a `/tmp/pwfonts/fonts.conf` fontconfig. The prefixes and scratch files were
deleted afterwards. None of this is part of the committed gate: `npm run verify:click-through` needs
only a working browser, and on CI `npx playwright install --with-deps chromium` supplies one.

#### The blocked-browser contract

With no browser available (`npm run verify:click-through` and `npm run verify:reflow-browser`, both
through `scripts/browser-harness.ts`), both gates exit `2` and print the line below when `CI` is unset:

```
BROWSER: BLOCKED — system library libglib-2.0.so.0 is missing — …error while loading shared libraries…
```

Under `CI`, both gates exit `1` and print `[verify:click-through] FAIL — headless Chromium will not
start under CI: …` or `[verify:reflow-browser] FAIL — headless Chromium will not start under CI: …`,
with no `BROWSER: BLOCKED` line.

That is the intended outcome, not a pass. The step then writes its report with `BROWSER: BLOCKED`,
`SCORE: 0` and `JOURNEYS: … NOT RUN`, adds `CLICK-THROUGH: FLAG (high=1, med=0, score 0)` to the
triage ledger, and logs the run with `--severity high=1`; `npm run preflight:report -- --gate` then
exits `1` with `WART_GATE: FAIL — critical or high findings are open.` A missing browser is always an
unresolved finding (`prompts/preflight/uni/run/guardrails.md`), never a silent pass.

#### Re-observed on a newer `main`

On 2026-12-03 the same command was run again on a tree 170 commits newer than the first record, and
the gate did its job rather than replaying the old result: `first-run` and `add-record` passed and
`edit-record` failed, because `collectionRevKey` hashed only `id:_rev` and SQLite rows carry no
`_rev` — the rename saved, but the herd list kept its memoised pre-rename rows. `updatedAt` is now
part of the signature, with two regression tests in `src/hooks/__tests__/speciesSelectors.test.ts`,
and the rerun after that fix printed all three `JOURNEY … PASS` lines and exited `0`.

#### Residual caveat

A browserless machine reproduces `BROWSER: BLOCKED` by design, so its sweep reports the journeys as
unexecuted and fails the report gate until a browser exists. That is the contract working, not the
gate being broken.
