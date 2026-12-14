# Running the browser gates on a rootless host

## PART 1 — FOR HUMANS

The layout check (`npm run verify:reflow-browser`) and the journey check (`npm run verify:click-through`)
drive a real browser over the built app. On a shared cloud machine the browser is usually missing and so
are the system libraries it needs, and the usual fix needs administrator rights. This page is the setup.
It downloads the browser and those libraries into your home folder, writes a small font config, and then
the check runs with no extra variables. It changes nothing outside your home folder and nothing in the
app.

Run it once per machine:

```bash
npx playwright install chromium     # the browser itself, ~126 MB, no root
sh scripts/setup-browser-libs.sh    # the libraries it links against, unpacked under ~/.local/pw-libs
npm run build                       # the check reads dist/
npm run verify:reflow-browser
```

A `BLOCKED` line is never a pass. Install the browser first, then run the script, then confirm the check
prints a measured `PASS` with a count above zero.

## PART 2 — FOR AI / DEVELOPERS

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
rendered measurements`, and no retry. The widths are 320x512 @2x, 360x640 @2x (the narrowest width of the
360px–639px phone band), 640x512 @2x, and 390x844 @2x for the screens a link cannot open. Three
deep-linkable names are hidden modules this build does not ship (`economics`, `reports`, `journal`) and
five more screens stay unmeasured for the same reason (`feed`, `crm`, `judge`, `calendar`, `genetics`);
the pass line names each one. That is the module switch working, not a missing door.

To measure a hidden screen without shipping it, run the same gate against the audit build and turn the
module on only inside the test browser:

```bash
npm run build:audit
REFLOW_AUDIT=1 npm run verify:reflow-browser
npm run build               # put the release dist back before landing
```

`REFLOW_AUDIT=1` refuses a release `dist/` (its `hidden-omitted.json` must say `auditBuild: true`), and
the pass line then opens with `PASS (AUDIT BUILD — hidden modules on, not the shipping build)`.
