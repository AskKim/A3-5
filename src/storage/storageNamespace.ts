/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Scopes browser storage keys and databases to this app's deployment path,
 * while keeping `/` and `/Pedigree/` unprefixed so live user data is never moved.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * App-specific wrapper over `@engine/storage/storageNamespace` (`src/storage/storageNamespace.ts`).
 */

import {
  resolveBaseStoragePrefix,
  scopeStorageIdentifier,
} from '@engine/storage/storageNamespace';
import { MANUAL_OFFLINE_CACHE_NAME, SHARE_INBOX_CACHE } from '../domain/runtimeCacheNames';

const PEDIGREE_UNPREFIXED_SLUGS = ['pedigree'] as const;

export function getStorageNamespacePrefix(baseUrl?: string): string {
  return resolveBaseStoragePrefix({
    baseUrl,
    unprefixedSlugs: PEDIGREE_UNPREFIXED_SLUGS,
  });
}

export function scopeStorageKey(baseKey: string, baseUrl?: string): string {
  return scopeStorageIdentifier(baseKey, {
    baseUrl,
    unprefixedSlugs: PEDIGREE_UNPREFIXED_SLUGS,
  });
}

/** This deployment's service-worker scope: the origin plus the build's base path. */
function getDeploymentScopeUrl(): string {
  return typeof location === 'undefined'
    ? ''
    : `${location.origin}${import.meta.env.BASE_URL || '/'}`;
}

/**
 * Unregisters this deployment's service worker and clears its caches (audit #1 finding 5).
 *
 * Worker first, so it cannot write its precache back. A sibling deployment on the same origin
 * keeps its worker and its precache (named for its scope, which this scope may prefix); shared-name runtime caches lose only this deployment's entries, never a sibling's.
 */
export async function clearDeploymentWorkerAndCaches(
  unregisterWorker = true,
  preserveKeeperCaches = false
): Promise<[number, number, string[]]> {
  const failures: string[] = [];
  let cachesDeleted = 0;
  let serviceWorkersUnregistered = 0;
  const scope = getDeploymentScopeUrl();
  const siblingScopes: string[] = [];
  const recordNamespaceFailure = (what: string, error: unknown) =>
    failures.push(`${what} (${error instanceof Error ? error.message : String(error)}).`);

  if (scope && typeof navigator !== 'undefined' && navigator.serviceWorker) {
    // Even when the worker stays, its sibling scopes are needed to protect sibling entries below.
    try {
      for (const registration of await navigator.serviceWorker.getRegistrations()) {
        if (registration.scope !== scope) {
          siblingScopes.push(registration.scope);
          continue;
        }
        if (!unregisterWorker) continue;
        try {
          if (await registration.unregister()) serviceWorkersUnregistered += 1;
        } catch (error) {
          // Recorded in failures for the caller to report.
          recordNamespaceFailure('Worker stuck', error);
        }
      }
    } catch (error) {
      // Recorded in failures for the caller to report.
      recordNamespaceFailure('Workers unreadable', error);
    }
  }

  if (scope && typeof caches !== 'undefined') {
    try {
      for (const name of await caches.keys()) {
        // Keeper state, not build output: the Pause App Updates flag and unimported shared
        // files survive every purge except a factory wipe (Helium 7-2).
        if (
          preserveKeeperCaches &&
          (name === MANUAL_OFFLINE_CACHE_NAME || name === SHARE_INBOX_CACHE)
        ) {
          continue;
        }
        try {
          // Suffix, not substring: a sibling precache name contains this scope as a prefix
          // (`…-https://host/A3-5/` contains `https://host/`) but ends with its own scope.
          if (
            name.endsWith(scope) ||
            (/workbox|precache/i.test(name) && !name.includes('://'))
          ) {
            if (await caches.delete(name)) cachesDeleted += 1;
          } else if (/workbox|precache/i.test(name) && name.includes('://')) {
            // A sibling deployment's precache is not ours to prune entry by entry.
            continue;
          } else {
            const cache = await caches.open(name);
            for (const request of await cache.keys()) {
              const isSiblingEntry = siblingScopes.some((sibling) =>
                request.url.startsWith(sibling)
              );
              if (request.url.startsWith(scope) && !isSiblingEntry) {
                await cache.delete(request);
              }
            }
          }
        } catch (error) {
          // Recorded in failures for the caller to report.
          recordNamespaceFailure(`Cache "${name}" would not delete`, error);
        }
      }
    } catch (error) {
      // Recorded in failures for the caller to report.
      recordNamespaceFailure('Caches unreadable', error);
    }
  }

  return [cachesDeleted, serviceWorkersUnregistered, failures];
}
