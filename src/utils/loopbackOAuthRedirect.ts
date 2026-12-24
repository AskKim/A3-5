/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks that an OAuth redirect address points at this device's loopback IPv4 address with a port.
 * PART 2 — FOR AI / DEVELOPERS: Shared loopback callback check for the calendar and cloud OAuth clients.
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
