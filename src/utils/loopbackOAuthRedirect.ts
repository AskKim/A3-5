/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks an OAuth redirect address against this device's loopback IPv4 address, and finds this build's deployment path.
 * PART 2 — FOR AI / DEVELOPERS: Shared OAuth redirect helpers for the calendar and cloud clients: the loopback callback check and the deployment base path.
 */

/** True only for a loopback IPv4 callback with an explicit port. */
export function isLoopbackOAuthRedirectUri(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'http:' &&
      url.hostname === '127.0.0.1' &&
      /^[1-9]\d{0,4}$/.test(url.port) &&
      Number(url.port) <= 65535
    );
  } catch {
    // Capability probe: an unparsable configured URI is ignored and the page URI is used.
    return false;
  }
}

/** Vite's deployment base with one leading and trailing slash: `/`, `/subpath/` or `/A3-5/`. */
export function webOAuthRedirectPath(): string {
  const raw = import.meta.env?.BASE_URL;
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed || trimmed === '.' || trimmed === './') return '/';
  const stripped = trimmed.replace(/^\/+/, '').replace(/\/+$/, '');
  return stripped ? `/${stripped}/` : '/';
}
