/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared setup the two browser gates use: it serves the built app, starts
 * headless Chromium with the flags and font handling a bare container needs, reports the one line of
 * a browser failure that names the cause, and presses through Getting Started the way a first-time
 * keeper would. One copy, so the reflow gate and the click-through gate measure the same app the same
 * way.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Browser harness for `scripts/verify-reflow-browser.ts` and `scripts/click-through-browser.ts`.
 *
 * Everything here was lifted verbatim out of the reflow gate when the click-through gate needed the
 * same `dist/` server, launch flags, fontconfig fallback and onboarding presses. Keeping two copies
 * would let one gate measure a build served differently from the other — the failure mode this repo
 * has paid for before with two hand-kept lists of the same steps.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';

const MIME: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
};

/** A served `dist/` and the way to stop it. */
export type ServedBuild = { origin: string; close: () => Promise<void> };

/**
 * Serve the production build on an ephemeral loopback port.
 *
 * Unknown paths fall back to `index.html`, which is what the app's own client routing expects, and a
 * path that escapes `dist/` is refused rather than read.
 */
export const serveDist = (
  distPath: string = path.join(process.cwd(), 'dist'),
  options: { base?: string; port?: number } = {}
): Promise<ServedBuild> =>
  new Promise((resolvePromise, rejectPromise) => {
    // A development copy builds for `/<repo>/`, so every asset URL carries that prefix while the
    // files sit at the root of `dist/`. `base` strips it before the file is looked up; without it the
    // server answers each asset with `index.html` and nothing mounts. Default: no prefix.
    const base = (options.base ?? '').replace(/\/$/, '');
    const server = http.createServer((request, response) => {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1');
      let relative = decodeURIComponent(url.pathname);
      if (base !== '' && (relative === base || relative.startsWith(`${base}/`))) {
        relative = relative.slice(base.length) || '/';
      }
      let filePath = path.join(distPath, relative);
      if (!filePath.startsWith(distPath)) {
        response.writeHead(403).end();
        return;
      }
      // A directory is a prerendered page (`herd/index.html`) or the root; the deploy's host serves
      // the page inside it, so this does too instead of handing every route the landing shell.
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        const indexInside = path.join(filePath, 'index.html');
        filePath = fs.existsSync(indexInside) ? indexInside : path.join(distPath, 'index.html');
      }
      if (!fs.existsSync(filePath)) filePath = path.join(distPath, 'index.html');
      const body = fs.readFileSync(filePath);
      response.writeHead(200, { 'content-type': MIME[path.extname(filePath)] ?? 'application/octet-stream' });
      response.end(body);
    });
    server.on('error', rejectPromise);
    // A caller that must serve two builds at one origin (the worker-update check) asks for a port
    // and serves the second build there after closing the first.
    server.listen(options.port ?? 0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      resolvePromise({
        origin: `http://127.0.0.1:${port}`,
        close: () => new Promise((done) => server.close(() => done())),
      });
    });
  });

/**
 * The most informative line of a Playwright failure.
 *
 * A missing shared library, a Chromium `FATAL` or a killed process says what happened; the wrapper
 * sentence Playwright puts first (`browserType.launch: Target page, context or browser has been
 * closed`) says only that something did. This picks the decisive line when there is one, so a launch
 * failure names `libglib-2.0.so.0` rather than asking the reader to scroll a browser log.
 */
export const firstReadableLine = (error: unknown): string => {
  const lines = String(error)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const decisive = lines.find((line) =>
    /error while loading shared libraries|cannot open shared object file|FATAL|SIGSEGV|SIGTRAP|out of memory/i.test(line)
  );
  return (decisive ?? lines[0] ?? 'no message').slice(0, 240);
};

/**
 * Flags that keep a container from killing the browser mid-sweep: no sandbox for an unprivileged
 * runner, /dev/shm-backed memory as a file (a small shm makes the renderer die), and no GPU.
 */
export const LAUNCH_ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'];

/**
 * A container with no `/etc/fonts/fonts.conf` aborts Chromium in Skia's FontConfig interface on any
 * screen that needs a font fallback. CI ships the system config and fonts; a minimal runner may have
 * only a per-user one, so point fontconfig at that instead of reporting the browser as dead.
 */
export const applyUserFontConfig = (): void => {
  if (process.platform !== 'linux' || process.env.FONTCONFIG_FILE) return;
  if (fs.existsSync('/etc/fonts/fonts.conf')) return;
  const candidates = [
    process.env.XDG_CONFIG_HOME ? path.join(process.env.XDG_CONFIG_HOME, 'fontconfig', 'fonts.conf') : null,
    process.env.HOME ? path.join(process.env.HOME, '.config', 'fontconfig', 'fonts.conf') : null,
  ].filter((candidate): candidate is string => candidate !== null);
  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (found) process.env.FONTCONFIG_FILE = found;
};

/** The install, not the symptom, when Chromium died in Skia's font layer. */
export const fontFailureHint = (reason: string): string =>
  /SkFontMgr_FontConfigInterface|Skia[^\n]*Not implemented/i.test(reason)
    ? ' — the container has no usable fontconfig (/etc/fonts/fonts.conf is missing and no font directory was found); install fonts (fonts-dejavu-core) or set FONTCONFIG_FILE to a fonts.conf that points at a font directory, then re-run'
    : '';

/** The install that fixes a browser which will not start, for a BLOCKED line. */
export const BROWSER_INSTALL_HINT =
  'install the browser first with `npx playwright install chromium` (no root needed), then its OS libraries with `npx playwright install --with-deps chromium` (needs root, or an image that ships them); on a rootless host `docs/agent/rules/BROWSER_EVIDENCE.md` has the recipe that made this sweep run, and a browser that is not installed is not a pass';

/** Why Chromium would not start, with the missing library named when there is one. */
export const browserLaunchProblem = (error: unknown): string => {
  const missing = /error while loading shared libraries: ([^:]+):/.exec(String(error))?.[1] ?? null;
  return `${missing === null ? '' : `system library ${missing} is missing — `}${firstReadableLine(error)}`;
};

/**
 * The browser's own library folder, when this machine carries one.
 *
 * A cloud runner can have Playwright's Chromium and none of the shared libraries it links against —
 * this one had no `libglib-2.0.so.0` — and `npx playwright install --with-deps chromium` needs root.
 * `scripts/setup-browser-libs.sh` unpacks the Ubuntu packages under `~/.local/pw-libs` with no root, and
 * Chromium is a child process, so its loader reads `LD_LIBRARY_PATH` from this process's environment.
 * Prepending the folder here is what lets `npm run verify:reflow-browser` run on a rootless host with no
 * wrapper command and no exported variable. A host that already has the libraries (CI) has no such
 * folder, and this returns null without touching the environment.
 */
export const applyPrivateBrowserLibs = (): string | null => {
  if (process.platform !== 'linux') return null;
  const home = process.env.HOME;
  if (!home) return null;
  const triplet = process.arch === 'arm64' ? 'aarch64-linux-gnu' : 'x86_64-linux-gnu';
  const libDir = path.join(home, '.local', 'pw-libs', 'usr', 'lib', triplet);
  if (!fs.existsSync(libDir)) return null;
  const current = process.env.LD_LIBRARY_PATH ?? '';
  if (!current.split(':').includes(libDir)) {
    process.env.LD_LIBRARY_PATH = current === '' ? libDir : `${libDir}:${current}`;
  }
  return libDir;
};

export const launchBrowser = (): Promise<Browser> => {
  applyPrivateBrowserLibs();
  return chromium.launch({ args: LAUNCH_ARGS });
};

/**
 * tsx transpiles these scripts with named-function wrappers (`__name(...)`). The wrapper is looked up
 * inside the page for anything handed to `page.evaluate`, where it does not exist, so every page gets
 * the identity helper before its first measurement.
 */
export const installPageIdentityHelper = async (page: Page): Promise<void> => {
  await page.addInitScript('globalThis.__name = globalThis.__name || ((fn) => fn);');
};

/**
 * The three presses that leave Getting Started on its documented defaults, in order.
 *
 * Step 1 keeps the name blank (the store stamps `DEFAULT_WORKSPACE_NAME`), step 2 keeps the species the
 * screen preselects so no click can silently drop the only required choice, and step 3 picks the empty
 * workspace on purpose: the screen recommends the starter herd (Kim's ruling of 2026-12-14,
 * `docs/decisions/decisions.json`), and the gates measure an empty workspace rather than a sample herd
 * the gate never asked for. The click is deliberate, never a default the screen happens to carry.
 */
const SETUP_CONTINUE_STEPS = [1, 2] as const;

/**
 * Finish Getting Started when this fresh profile is showing it; false when the route is already up.
 *
 * The heading is mounted by all three steps (`[data-getting-started-heading]`, the page heading the
 * setup screen marks), so its appearance is what
 * says "this profile has never finished setup" and its removal is what says the write landed and the
 * route beneath can be measured. A failure names the step it could not press, so a FAIL points at the
 * onboarding screen part that changed instead of reporting a bare timeout.
 */
export const finishGettingStarted = async (page: Page): Promise<boolean> => {
  const heading = page.locator('#page-title[data-getting-started-heading], #getting-started-heading');
  const shown = await heading
    .waitFor({ state: 'visible', timeout: 8_000 })
    .then(() => true)
    .catch(() => false);
  if (!shown) return false;
  for (const step of SETUP_CONTINUE_STEPS) {
    await page
      .getByRole('button', { name: /^Continue$/ })
      .click({ timeout: 15_000 })
      .catch((error: unknown) => {
        throw new Error(`could not leave Getting Started step ${step}: ${firstReadableLine(error)}`);
      });
  }
  await page
    .locator('input[name="getting-started-mode"][value="empty"]')
    .check({ timeout: 15_000 })
    .catch((error: unknown) => {
      throw new Error(`could not choose the empty workspace on step 3: ${firstReadableLine(error)}`);
    });
  await page
    .getByRole('button', { name: /^Finish setup$/ })
    .click({ timeout: 15_000 })
    .catch((error: unknown) => {
      throw new Error(`could not press Finish setup: ${firstReadableLine(error)}`);
    });
  await heading.waitFor({ state: 'detached', timeout: 30_000 }).catch((error: unknown) => {
    throw new Error(`Getting Started did not close after Finish setup: ${firstReadableLine(error)}`);
  });
  return true;
};

/** Poll until the page answers to its own screen name, bounded, so a slow lazy route is not a mismatch. */
export const settleOnRouteTitle = async (page: Page, screen: string, timeoutMs: number): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if ((await page.title()).startsWith(screen)) return;
    await page.waitForTimeout(100);
  }
};
