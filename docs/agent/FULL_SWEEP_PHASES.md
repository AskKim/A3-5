SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Full sweep — Phase 2 and Phase 3 detail

## PART 1 — FOR HUMANS

A full sweep checks the whole project and reports what it finds without changing anything. This page
holds the two phases that are too detailed for the always-loaded rule file: the repository inventory
and the live browser measurements.

## PART 2 — FOR AI / DEVELOPERS

`AGENTS.md` "Full sweep" keeps Phase 1 (the gate table that `verify:sweep-parity` reads) and the
report contract; the repo-inventory and browser phases live here so the always-loaded file stays
inside its budget. The portable mirror is `docs/FULL_SWEEP_SKILL.md`.

## No-root setup for the browser and YAML rows

This container runs **unprivileged**: `sudo` does not work, `npx playwright install-deps` fails, and
`pip install` into the system Python is blocked. That does not make the browser or YAML rows
`BLOCKED` — extract what they need into `$HOME` instead. Measured 2026-12-03 on `fe71eb90`: with the
steps below, `verify:reflow-browser` passed all 24 measurements and all 34 workflow files parsed.

```sh
# 1. Chromium's shared libraries: download the distro packages, unpack them under $HOME.
R="$HOME/.apt"; mkdir -p "$R"/{lists,archives,debs,root}
OPTS="-o Dir::State::Lists=$R/lists -o Dir::Cache::Archives=$R/archives -o Debug::NoLocking=1 -o Acquire::Languages=none"
apt-get $OPTS update
cd "$R/debs" && apt-get $OPTS download \
  libglib2.0-0t64 libnss3 libnspr4 libatk1.0-0t64 libatk-bridge2.0-0t64 libatspi2.0-0t64 \
  libdbus-1-3 libgbm1 libxkbcommon0 libx11-6 libxcomposite1 libxdamage1 libxext6 \
  libxfixes3 libxrandr2 libxcb1 libasound2t64 \
  libxau6 libxdmcp6 libxi6 libxrender1 libdrm2
for d in *.deb; do dpkg-deb -x "$d" "$R/root"; done
export LD_LIBRARY_PATH="$R/root/usr/lib/x86_64-linux-gnu"

# 2. Fonts. Without a font config Skia aborts mid-route (FATAL SkFontMgr_FontConfigInterface), which
#    reads exactly like a layout defect at one random route.
apt-get $OPTS download fontconfig-config fonts-dejavu-core
for d in fontconfig-config*.deb fonts-dejavu-core*.deb; do dpkg-deb -x "$d" "$R/root"; done
printf '<?xml version="1.0"?>\n<fontconfig><dir>%s/usr/share/fonts</dir><cachedir>/tmp/fc-cache</cachedir></fontconfig>\n' \
  "$R/root" > "$HOME/fonts.conf"
export FONTCONFIG_FILE="$HOME/fonts.conf"
```

- Loop step 1 until `ldd "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell | grep 'not found'`
is empty — each round uncovers the next layer of X/GL transitive dependencies.
- **Check the browser can start at all** (`chrome-headless-shell --version`) before blaming a route.
- `python3 -m venv ~/.sweep-venv && ~/.sweep-venv/bin/pip install pyyaml` gives the strict workflow
  parse (`yaml.safe_load_all` over `.github/workflows/*.yml`); run it with the venv's interpreter.
- This image ships **Node 24.22.1** while `.nvmrc`/`engines.node` require **26** (`preflight` reports 24
  as UNSUPPORTED). Install the shipped major into `$HOME/.local` and put it first on `PATH`:
  `curl -fsSL https://nodejs.org/dist/v26.14.0/node-v26.14.0-linux-x64.tar.xz | tar -xJ -C ~/.local`,
  then `export PATH="$HOME/.local/node-v26.14.0-linux-x64/bin:$PATH"`.
- An a11y measurement (axe-core) is not a project dependency: `npm install --no-save --no-package-lock axe-core`
  leaves `package.json`, the lockfile and `git status` untouched.
- Never `sudo`, never `apt-get install`, never write into `/var`, never add these tools to the manifest,
  and keep the extraction, package lists and any scratch script under `$HOME` or `/tmp`. Report what was
  extracted in the report's environment section, so the next sweep does not re-derive it.

## Phase 2 — Repo & Git environment

| Area | What to collect |
| --- | --- |
| Git state | `git status -sb`, unpushed commits, branch vs remote, recent commits, total commit count |
| Pending work | `docs/plans/handoff-*.yaml` and active plans (exclude `suggestions-backlog.md`) |
| CI parity | Compare `.github/workflows/ci.yml`, `guardrails.yml`, `preflight.yml`, `security-audit.yml`, `release.yml` steps against what the sweep actually ran; list any CI step with no local equivalent |
| Docs drift | `MODULES.md` vs `src/` (`verify:modules`), `EXTRACTION_INVENTORY.md` coverage, version files |
| Dependencies | `npm audit --audit-level=high` (advisory only, never `npm audit fix`), `npm outdated`, `npm ls --depth=0` |
| Code inventory | Source and test file counts, total lines, 8 largest files, test-to-source ratio |
| Hygiene | `TODO`/`FIXME`/`HACK` markers in `src/`, `as any` / `@ts-ignore` / `@ts-expect-error` occurrences (repo rule forbids type escapes) |
| Build output | `dist/` size, asset count, largest chunks, PWA precache entry count and size |

Before starting Phase 1 on the storage layer, read
[`SWEEP_ALREADY_RULED_OUT.md`](./SWEEP_ALREADY_RULED_OUT.md): it names the surfaces a previous sweep
already checked by running code, with the result and the tip it was measured on, so the same clean
surface is not re-derived. Add a row whenever a check rules one out.

## Phase 3 — Agent environment

1. `npm run dev`, confirm the listener is on `0.0.0.0:3000`, probe `/` over HTTP (status,
   title, page size) and with the preview hostname header.
2. `cloud_show_dev_server` with that port, then `preview_open` in browser mode at the
   returned hostname, and check `preview_snapshot` / `preview_logs` for a real render:
   `#root` populated, visible text length, `<h1>` text, control count.
3. Accessibility baseline from the live DOM: images missing `alt`, buttons with no
   accessible name, unlabelled form controls, heading-level skips, `h1` count, `lang`.
4. Runtime depth: DOMContentLoaded/load timing, resource count and transfer size,
   service-worker state, console errors and failed requests.
5. No screenshots and no ad-hoc click-through unless the user asks for them. The reproducible
   click-through is the preflight step instead: `npm run verify:click-through` drives first-run,
   add-record and edit-record against `dist/` in headless Chromium. Run it when a browser exists and
   report it; when no browser can start, its `BROWSER: BLOCKED` outcome is a finding, not a pass.
6. Publish the result as a report artifact (Doc) titled `Full Sweep Report — <repo> (<date>)`,
   and keep the chat summary short with a link to it.
