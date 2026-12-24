#!/bin/sh
# PART 1 — FOR HUMANS: Gives this machine the system libraries the layout check's browser needs, without
# administrator rights and without touching anything outside your home folder. Run it once per machine,
# then `npm run verify:reflow-browser` works with no extra variables. It downloads Ubuntu packages,
# unpacks them under `~/.local/pw-libs`, and writes a small font config as well.
# PART 2 — FOR AI / DEVELOPERS:
#
# Rootless browser libraries for `scripts/verify-reflow-browser.ts` and `scripts/click-through-browser.ts`.
#
# Why it exists: a cloud runner usually has a home cache for Playwright's Chromium but none of the
# shared libraries it links against, and `npx playwright install --with-deps chromium` needs root. The
# gate then prints `BLOCKED — system library libglib-2.0.so.0 is missing`, which is honest but leaves the
# measurement undone. This script gives apt a private state directory, fetches the packages into
# `~/.local/pw-libs`, and leaves them there: the home folder survives a sandbox reset, `/tmp` does not.
#
# `scripts/browser-harness.ts` prepends `~/.local/pw-libs/usr/lib/<triplet>-linux-gnu` to
# `LD_LIBRARY_PATH` before it launches Chromium, so nothing else has to set it. On a host that already
# has the libraries (CI) the folder is absent and the helper does nothing.
#
# No package needs root and none is licence-gated: they are the standard Ubuntu 24.04 runtime libraries.
# If a future host cannot reach `archive.ubuntu.com`, this script exits non-zero and says so — it never
# pretends the gate can run.
set -eu

HOME_DIR=${HOME:?HOME is not set}
APT_DIR="$HOME_DIR/.local/pw-apt"
LIB_DIR="$HOME_DIR/.local/pw-libs"
FONT_DIR="$HOME_DIR/.config/fontconfig"
FONT_CACHE="$HOME_DIR/.cache/fontconfig"

# The roots Chromium links against directly; `apt-cache depends --recurse` adds their own dependencies.
ROOTS="libglib2.0-0t64 libnss3 libnspr4 libatk1.0-0t64 libatk-bridge2.0-0t64 libatspi2.0-0t64 libcups2t64
libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libxext6 libgbm1 libasound2t64 libcairo2
libpango-1.0-0 libdrm2 libx11-6 libxcb1 libxi6 libxtst6 libdbus-1-3 libexpat1 libfontconfig1 libfreetype6
fonts-dejavu-core"

SOURCES="$APT_DIR/sources.list"
APT_OPTS="-o Dir::State=$APT_DIR/state -o Dir::Cache=$APT_DIR/cache
  -o Dir::Etc::sourcelist=$SOURCES -o Dir::Etc::sourceparts=$APT_DIR/none
  -o APT::Get::List-Cleanup=0 -o Debug::NoLocking=1"

mkdir -p "$APT_DIR/state/lists/partial" "$APT_DIR/cache/cold/partial" "$APT_DIR/none" "$APT_DIR/debs" "$LIB_DIR"
printf 'deb http://archive.ubuntu.com/ubuntu noble main universe\ndeb http://archive.ubuntu.com/ubuntu noble-updates main universe\ndeb http://security.ubuntu.com/ubuntu noble-security main universe\n' > "$SOURCES"

echo "[browser-libs] reading the package lists (home folder, no root)"
# shellcheck disable=SC2086 # APT_OPTS is a word list on purpose
apt-get $APT_OPTS update >/dev/null

echo "[browser-libs] resolving the dependencies of $ROOTS"
# shellcheck disable=SC2086
DEPS=$(apt-cache $APT_OPTS depends --recurse --no-recommends --no-suggests --no-conflicts \
  --no-breaks --no-replaces --no-enhances $ROOTS \
  | awk '/Depends:/{sub(/.*Depends: /,"");print}' | grep -v '^<' | sed 's/ (.*//' | sort -u)

cd "$APT_DIR/debs"
# The roots are named again after the dependency list: `apt-cache depends` prints only the dependencies,
# and a first run that omits them dies on `libnss3.so`.
# shellcheck disable=SC2086
apt-get $APT_OPTS download $DEPS $ROOTS >/dev/null

echo "[browser-libs] unpacking into $LIB_DIR"
for deb in "$APT_DIR"/debs/*.deb; do
  dpkg-deb -x "$deb" "$LIB_DIR"
done

mkdir -p "$FONT_DIR" "$FONT_CACHE"
cat > "$FONT_DIR/fonts.conf" <<EOF
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <dir>/usr/share/fonts</dir>
  <dir>$LIB_DIR/usr/share/fonts</dir>
  <cachedir>$FONT_CACHE</cachedir>
  <include ignore_missing="yes">$LIB_DIR/etc/fonts/conf.d</include>
</fontconfig>
EOF

LIBDIR=$(find "$LIB_DIR" -type d -name '*-linux-gnu*' | head -1)
if [ -z "$LIBDIR" ]; then
  echo "[browser-libs] FAIL — no unpacked library directory under $LIB_DIR" >&2
  exit 1
fi
CHROME=$(find "$HOME_DIR/.cache/ms-playwright" -type f -name chrome 2>/dev/null | head -1)
if [ -z "$CHROME" ]; then
  echo "[browser-libs] FAIL — no Playwright Chromium binary under $HOME_DIR/.cache/ms-playwright; run 'npx playwright install chromium' first" >&2
  exit 1
fi
if ! LDD_OUTPUT=$(LD_LIBRARY_PATH="$LIBDIR" ldd "$CHROME" 2>&1); then
  echo "[browser-libs] FAIL — ldd could not inspect $CHROME: $LDD_OUTPUT" >&2
  exit 1
fi
MISSING=$(printf '%s\n' "$LDD_OUTPUT" | grep -c "not found" || true)
MISSING=${MISSING:-0}
echo "[browser-libs] libraries in $LIBDIR; missing for Chromium: $MISSING"
echo "[browser-libs] font config written to $FONT_DIR/fonts.conf"
if [ "$MISSING" -ne 0 ]; then
  echo "[browser-libs] FAIL — $MISSING Chromium library match(es) still missing; fix the package download before running a browser gate" >&2
  exit 1
fi
echo "[browser-libs] done — run 'npm run build && npm run verify:reflow-browser'; no variable needs setting"
