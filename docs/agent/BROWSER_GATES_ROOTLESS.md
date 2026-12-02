# Running the browser gates on a rootless host

## PART 1 — FOR HUMANS

The site's layout check (`npm run verify:reflow-browser`) drives a real browser over the built app.
On a shared cloud machine the browser is present but the system libraries it needs are not, and the
usual fix needs administrator rights. This page is the workaround: fetch those libraries into a
scratch folder without installing anything system-wide, then run the check with that folder on the
library path. It is a per-session setup, not a change to the app.

## PART 2 — FOR AI / DEVELOPERS

`npm run verify:reflow-browser` needs Playwright's Chromium and the system libraries it links
against. CI installs them; a cloud runner often has the browser (Playwright downloads it into
`~/.cache/ms-playwright`) but not the libraries, and `npx playwright install --with-deps` needs root.
The gate then reports `BLOCKED — ... libglib-2.0.so.0 is missing`, which is honest but leaves the
measurement undone.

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
FONTCONFIG_FILE=/tmp/pwlibs/etc/fonts/fonts.conf \
FONTCONFIG_PATH=/tmp/pwlibs/etc/fonts \
  npm run verify:reflow-browser
```

`LD_LIBRARY_PATH` is inherited by the Chromium process Playwright starts, so no wrapper or sudoers
entry is needed. The build must already exist (`npm run build`); the gate reads `dist/`.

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
