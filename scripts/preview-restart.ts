/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Brings the local preview back from the dead in one command. It stops
 * whatever is holding the preview port, starts a fresh server in the background, and only says it
 * worked once that server actually answers — so "the preview is stale again" is one command, not a
 * hunt for the right process. It leaves your source alone: no reload, and the preview picks up an
 * edit on the next request because the config keeps file watching on.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `npm run preview:restart` (`scripts/preview-restart.ts`).
 *
 * Why it exists: `vite.config.ts` hard-disables HMR and the WebSocket server (`hmr: false`,
 * `ws: false`) so the embedded preview cannot flicker or reload-loop, and a chat VM does not keep
 * the process alive between turns. File watching stays on (`watch` with `node_modules`, `.git` and
 * `dist` ignored) so an edit invalidates Vite's transform cache instead of needing a restart; the
 * process itself is still gone by the next turn, which is what this script recovers from. This
 * script is the recovery path, not a change to that design.
 *
 * Behaviour, in order:
 * 1. Find the listener on the port (`ss -ltnp`, falling back to `lsof -ti`) and terminate it,
 *    treating "nothing is running" as normal. SIGTERM first, SIGKILL only if the port stays held.
 * 2. Relaunch `npx vite` detached (`detached: true` + `unref()`), so it outlives this shell and the
 *    agent run, with its output in `.preview-<port>.log` (gitignored).
 * 3. Poll `http://127.0.0.1:<port>/` until it answers, then exit 0 with the PID, port and log path.
 *    If it never answers, print the tail of its own log and exit 1 — never a bare failure.
 *
 * Preview hostnames change per sandbox, so the allowlist is not hardcoded: `PREVIEW_ALLOWED_HOSTS`
 * wins, then `.preview-hosts` (one host per line, gitignored, written by whoever knows the current
 * preview URL). Only those hosts are admitted — never a blanket allowlist.
 *
 * Usage: `npm run preview:restart` (or `PORT=4321 PREVIEW_ALLOWED_HOSTS=a,b npm run preview:restart`).
 */

import { spawn, spawnSync } from 'node:child_process';
import { closeSync, existsSync, openSync, readFileSync, unlinkSync } from 'node:fs';
import path from 'node:path';

const PORT = Number.parseInt(process.env.PORT ?? '', 10) || 3015;
const ROOT = process.cwd();
const LOG_PATH = process.env.PREVIEW_LOG ?? path.join(ROOT, `.preview-${PORT}.log`);
const HEALTH_TIMEOUT_MS = 45_000;
const PORT_FREE_TIMEOUT_MS = 10_000;

function log(message: string): void {
  console.log(`[preview:restart] ${message}`);
}

/** Preview hosts for `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS`, in precedence order. */
function allowedHosts(): string | undefined {
  const fromEnv = process.env.PREVIEW_ALLOWED_HOSTS?.trim();
  if (fromEnv) return fromEnv;

  const hostFile = path.join(ROOT, '.preview-hosts');
  if (!existsSync(hostFile)) return undefined;

  const hosts = readFileSync(hostFile, 'utf8')
    .split(/[\s,]+/)
    .map((host) => host.trim())
    .filter(Boolean);
  return hosts.length > 0 ? hosts.join(',') : undefined;
}

/** PIDs listening on the port, from `ss` when present and `lsof` otherwise. */
function listenerPids(): number[] {
  const ss = spawnSync('ss', ['-ltnp'], { encoding: 'utf8' });
  if (ss.status === 0 && typeof ss.stdout === 'string') {
    const line = ss.stdout
      .split('\n')
      .find((row) => new RegExp(`:${PORT}\\s`).test(row) && row.includes('LISTEN'));
    if (!line) return [];
    return [...line.matchAll(/pid=(\d+)/g)].map((match) => Number.parseInt(match[1], 10));
  }

  const lsof = spawnSync('lsof', ['-ti', `tcp:${PORT}`, '-sTCP:LISTEN'], { encoding: 'utf8' });
  if (lsof.status === 0 && typeof lsof.stdout === 'string') {
    return lsof.stdout
      .split(/\s+/)
      .filter(Boolean)
      .map((pid) => Number.parseInt(pid, 10))
      .filter((pid) => Number.isFinite(pid));
  }
  return [];
}

/** Resolves true when the port stops being held, false if it is still held at the deadline. */
async function waitForPortFree(): Promise<boolean> {
  const deadline = Date.now() + PORT_FREE_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (listenerPids().length === 0) return true;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return listenerPids().length === 0;
}

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    // ESRCH means the process is already gone, which is exactly what "not alive" answers here.
    return false;
  }
}

async function stopExisting(): Promise<void> {
  const pids = listenerPids();
  if (pids.length === 0) {
    log(`nothing is listening on ${PORT} — nothing to stop.`);
    return;
  }

  for (const pid of pids) {
    log(`stopping pid ${pid} on port ${PORT}.`);
    try {
      process.kill(pid, 'SIGTERM');
    } catch {
      // Already gone between the lookup and the signal: the port check below settles it.
    }
  }

  if (await waitForPortFree()) return;

  for (const pid of pids) {
    if (!isAlive(pid)) continue;
    log(`pid ${pid} ignored SIGTERM — sending SIGKILL.`);
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      // Same race as above.
    }
  }

  if (!(await waitForPortFree())) {
    throw new Error(
      `port ${PORT} is still held after SIGKILL: ${listenerPids().join(', ') || 'unknown pid'}`
    );
  }
}

function startServer(): number {
  if (existsSync(LOG_PATH)) unlinkSync(LOG_PATH);
  // `spawn` needs a live file descriptor, not a stream that has not opened yet.
  const logFd = openSync(LOG_PATH, 'a');
  const hosts = allowedHosts();

  const child = spawn('npx', ['vite'], {
    cwd: ROOT,
    detached: true,
    stdio: ['ignore', logFd, logFd],
    env: {
      ...process.env,
      PORT: String(PORT),
      ...(hosts ? { __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS: hosts } : {}),
    },
  });
  child.unref();
  // The child holds its own duplicate of the descriptor; ours can close now.
  closeSync(logFd);

  if (child.pid === undefined) throw new Error('could not spawn the preview server');
  return child.pid;
}

async function waitForHealth(): Promise<boolean> {
  const deadline = Date.now() + HEALTH_TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/`, {
        signal: AbortSignal.timeout(2_000),
      });
      if (response.ok) return true;
    } catch {
      // Not listening yet, or not answering: keep polling until the deadline.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

/** The server's own last words, so a failure is diagnosable without another command. */
function logTail(): string {
  if (!existsSync(LOG_PATH)) return '(no log was written)';
  return readFileSync(LOG_PATH, 'utf8').trimEnd().split('\n').slice(-20).join('\n');
}

async function main(): Promise<void> {
  await stopExisting();
  const pid = startServer();
  log(`started pid ${pid} on port ${PORT}; log: ${path.relative(ROOT, LOG_PATH)}.`);

  if (!(await waitForHealth())) {
    console.error(`[preview:restart] FAIL — port ${PORT} never answered within ${HEALTH_TIMEOUT_MS / 1000}s.`);
    console.error(logTail());
    process.exit(1);
  }

  const hosts = allowedHosts();
  log(`PASS — http://127.0.0.1:${PORT}/ answers${hosts ? `; preview hosts admitted: ${hosts}` : ''}.`);
}

main().catch((error: unknown) => {
  console.error(`[preview:restart] FAIL — ${error instanceof Error ? error.message : String(error)}`);
  console.error(logTail());
  process.exit(1);
});
