# Running the browser gates on a rootless host

## PART 1 — FOR HUMANS

The site's layout check (`npm run verify:reflow-browser`) drives a real browser over the built app.
On a shared cloud machine the browser is usually absent and the system libraries it needs are not
installed, and the usual fix needs administrator rights. This page is the setup: download the browser,
fetch those libraries into a scratch folder without installing anything system-wide, write a small
font config, then run the check with those paths set. It is a per-session setup, not a change to the
app. Do it before you report a `BLOCKED` line: a missing browser is a setup step, not a result.

## PART 2 — FOR AI / DEVELOPERS

`npm run verify:reflow-browser` needs Playwright's Chromium and the system libraries it links
against. CI installs them; a cloud runner often has the browser (Playwright downloads it into
`~/.cache/ms-playwright`) but not the libraries, and `npx playwright install --with-deps` needs root.
The gate then reports `BLOCKED — ... libglib-2.0.so.0 is missing`, which is honest but leaves the
measurement undone.

**A `BLOCKED` is never a pass, and the browser is never already there.** On 2026-12-12 this host
reported `BLOCKED` with an empty `~/.cache/ms-playwright`, so the first step was
`npx playwright install chromium` (126 MB, no root, about a minute). After that the gate started and
failed only on the missing libraries, which the recipe below fixes. Install the browser before you
believe a `BLOCKED` line, then run the recipe, then confirm the gate prints a measured `PASS` with a
route count above zero.

On Ubuntu 24.04 without root, `apt` can still fetch and unpack packages into a private directory.
This is what made the gate run here on 2026-12-02 (PASS, 12 link-openable routes × 2 viewports = 24
measurements). It lives in `/tmp`, so a fresh sandbox has to run it again.

## 1. Give apt a private state and cache

```bash
mkdir -p /tmp/apt/{etc/apt/apt.conf.d,state/lists/partial,cache/archives/partial} /tmp/pwlibs /tmp/pwdebs
printf 'deb http://archive.ubuntu.com/ubuntu noble main universe\ndeb http://archive.ubuntu.com/ubuntu noble-updates main universe\n' \
  > /tmp/apt/etc/apt/sources.list

OPTS="-o Dir::State=/tmp/apt/state -o Dir::Cache=/tmp/apt/cache \
  -o Dir::Etc::sourcelist=/tmp/apt/etc/apt/sources.list -o Dir::Etc::sourceparts=/tmp/apt/none \
  -o APT::Get::List-Cleanup=0 -o Debug::NoLocking=1"
apt-get $OPTS update
```

`Debug::NoLocking=1` is required: without root, apt cannot take its usual lock.

## 2. Fetch the browser's libraries and their dependencies

```bash
apt-cache $OPTS depends --recurse --no-recommends --no-suggests --no-conflicts \
  --no-breaks --no-replaces --no-enhances \
  libglib2.0-0t64 libnss3 libatk1.0-0t64 libatk-bridge2.0-0t64 libatspi2.0-0t64 libcups2t64 \
  libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2t64 \
  libcairo2 libpango-1.0-0 libdrm2 libx11-6 libxi6 libxtst6 libdbus-1-3 libexpat1 \
  libfontconfig1 libfreetype6 \
  | awk '/Depends:/{sub(/.*Depends: /,"");print}' | grep -v '^<' | sed 's/ (.*//' | sort -u \
  > /tmp/deps.txt

cd /tmp/pwdebs
apt-get $OPTS download $(cat /tmp/deps.txt) \
  libglib2.0-0t64 libnss3 libatk1.0-0t64 libatk-bridge2.0-0t64 libatspi2.0-0t64 libcups2t64 \
  libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2t64 \
  libcairo2 libpango-1.0-0 libdrm2 libx11-6 libxi6 libxtst6 libdbus-1-3 libexpat1 \
  libfontconfig1 libfreetype6
```

The last line matters: `apt-cache depends` prints only the dependencies, so the roots have to be
named again or the first run fails on `libnss3.so`.

## 3. Unpack and run the gate

```bash
cd /tmp/pwdebs && for f in *.deb; do dpkg-deb -x "$f" /tmp/pwlibs; done

LIBDIRS=$(find /tmp/pwlibs -name '*.so*' -printf '%h\n' | sort -u | tr '\n' ':')
LD_LIBRARY_PATH="$LIBDIRS" \
FONTCONFIG_FILE=/tmp/fonts/fonts.conf \
FONTCONFIG_PATH=/tmp/fonts \
  npm run verify:reflow-browser
```

`LD_LIBRARY_PATH` is inherited by the Chromium process Playwright starts, so no wrapper or sudoers
entry is needed. The build must already exist (`npm run build`); the gate reads `dist/`.

### 4. Write a font config of your own

The extracted `fonts.conf` is not enough on this host. Pointing `FONTCONFIG_FILE` at
`/tmp/pwlibs/etc/fonts/fonts.conf` still left routes aborting with
`FATAL:third_party/skia/src/ports/SkFontMgr_FontConfigInterface.cpp:163 Not implemented.` — on bench at
200% and memo at 400%, at random. That fatal is the whole cause of
`Target page, context or browser has been closed` on a screen that asks for a font fallback.

Write a small config that names the real font folders and a cache folder you own:

```bash
mkdir -p /tmp/fonts /tmp/fccache-fontconfig
cat > /tmp/fonts/fonts.conf <<'EOF'
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <dir>/usr/share/fonts</dir>
  <dir>/tmp/pwlibs/usr/share/fonts</dir>
  <cachedir>/tmp/fccache-fontconfig</cachedir>
  <include ignore_missing="yes">/tmp/pwlibs/etc/fonts/conf.d</include>
</fontconfig>
EOF
```

`XDG_CACHE_HOME` must also point somewhere writable, because fontconfig's default cache is
`/var/cache/fontconfig` and this host cannot write it: `XDG_CACHE_HOME=/tmp/fccache`. That variable
also moves where Playwright looks for its browsers, so keep them found with
`PLAYWRIGHT_BROWSERS_PATH=$HOME/.cache/ms-playwright` in the same command.

### The command that worked on 2026-12-12

```bash
npx playwright install chromium   # once per sandbox; the home cache survives, /tmp does not
LIBDIRS=$(find /tmp/pwlibs -name '*.so*' -printf '%h\n' | sort -u | tr '\n' ':')
LD_LIBRARY_PATH="$LIBDIRS" \
FONTCONFIG_FILE=/tmp/fonts/fonts.conf \
FONTCONFIG_PATH=/tmp/fonts \
XDG_CACHE_HOME=/tmp/fccache \
PLAYWRIGHT_BROWSERS_PATH=$HOME/.cache/ms-playwright \
  npm run verify:reflow-browser
```

With this config the gate printed a `PASS` with 41 rendered measurements and needed no retry: 10
link-openable routes at both zoom widths, plus 7 screens that a link cannot open, each opened through
its own control on the small workspace in `scripts/fixtures/reflow-seed.json` and measured at 320,
640 and 390 CSS pixels. Five more screens stay unmeasured and the pass line names each one: their
modules are `hidden` in `src/app/moduleHiderIds.ts`, so this build ships no screen, card or shortcut
to measure. That is the module switch working, not a missing door.

To measure a hidden screen without shipping it, run the same gate against the audit build and turn the
module on only inside the test browser:

```bash
npm run build:audit
REFLOW_AUDIT=1 npm run verify:reflow-browser   # with the same library and font variables
npm run build                                  # put the release dist back before landing
```

The flag is off by default and refuses a release `dist/`: it reads `hidden-omitted.json` and stops
unless it says `auditBuild: true`. A run with it opens with `PASS (AUDIT BUILD — hidden modules on,
not the shipping build)` and adds one `AUDIT BUILD ONLY:` sentence naming the screens it measured that
way, so it can never be read as a pass of the shipped app. On 2026-12-12 it measured feed, crm and
judge; `tasks` timed out on its own door in that build, and `calendar` and `genetics` have no door
even with the module on. Those limits are `docs/plans/workorder-unreachable-screens.yaml`. The earlier run with the extracted config printed the same PASS but crashed its
browser three times and passed those routes on the retry, which is a fragile pass: treat any fatal in
the log as unfinished setup, not as a flaky host.

The two `FONTCONFIG_*` variables matter as much as the library path: this image has no
`/etc/fonts/fonts.conf`, and Chromium aborts in Skia's FontConfig interface on a screen that needs a
font fallback. Without them the sweep died on Memos/Bench with `Target page, context or browser has
been closed` until the fontconfig config from the extracted packages was pointed at. A single retry is
normal on this host — the gate retries a crashed measurement once and still reports PASS.

## What this does not change

- CI installs the browser with its libraries, so the gate is enforced there. A local `BLOCKED` is a
  host limitation, never a licence to widen a gate or skip a route.
- Nothing here is committed: `/tmp/pwlibs` and `/tmp/pwdebs` are scratch, and a restored sandbox must
  repeat the steps. Do not vendor the `.deb` files into the repository.
- The extracted libraries are the distribution's build, not pinned copies; the gate measures layout,
  and its verdict comes from the app's own DOM and computed styles.
