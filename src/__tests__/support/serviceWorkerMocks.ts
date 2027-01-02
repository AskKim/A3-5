/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Light contract mocks for the service-worker suite. The worker keeps its real navigation,
 * share-intake and cache-first code; only the build-hiding table and the activation-only prune
 * helper are stubbed, because no assertion in this suite reads them.
 */

const HIDDEN_DEEP_LINK_ROUTES = [
  'growth',
  'shows',
  'e-legs',
  'calendar',
  'economics',
  'reports',
  'journal',
] as const;

/** Light module-hider contract: the build's hidden deep-linkable route names still resolve. */
export function mh() {
  return {
    HIDDEN_MODULE_IDS: [...HIDDEN_DEEP_LINK_ROUTES],
    isRouteVisibleWithHidden: (
      hiddenIds: readonly string[],
      routeIdOrActiveIds: string | readonly string[],
      maybeRouteId?: string
    ) => {
      const activeIds =
        maybeRouteId === undefined ? [] : (routeIdOrActiveIds as readonly string[]);
      const routeId =
        maybeRouteId === undefined ? (routeIdOrActiveIds as string) : maybeRouteId;
      const isHidden = (id: string) => hiddenIds.includes(id) && !activeIds.includes(id);
      if (routeId === 'growth' && isHidden('breeding')) return false;
      return !isHidden(routeId) || routeId === 'home' || routeId === 'settings';
    },
  };
}

/** Light runtime-cache prune contract; activation cleanup still has the same safe fallback. */
export function rcp() {
  return {
    RUNTIME_CACHE_MANIFEST_FILE: 'runtime-cache-names.json',
    RUNTIME_CACHE_NAMES: ['diagnostics-chunks', 'on-demand-chunks', 'ocr-engine'],
    parseRuntimeCacheManifest: () => null,
    runtimeCacheEntryName: () => null,
    planRuntimeCachePrune: (
      _cacheName: string,
      entries: ReadonlyArray<{ name: string }>
    ) => ({
      deleteAll: true,
      keep: [],
      remove: entries.map((entry) => entry.name),
    }),
  };
}

/** A share POST whose parsed body is the given form. */
export function makeShareRequest(options: {
  files?: File[];
  title?: string;
  text?: string;
  url?: string;
  declaredLength?: string;
  headers?: Record<string, string>;
}): Request {
  const form = new FormData();
  for (const file of options.files ?? []) form.append('files', file);
  if (options.title) form.append('title', options.title);
  if (options.text) form.append('text', options.text);
  if (options.url) form.append('url', options.url);
  return shareRequestWithForm(form, options.declaredLength, options.headers);
}

function shareRequestWithForm(
  form: FormData,
  declaredLength?: string,
  extraHeaders?: Record<string, string>
): Request {
  const headers: Record<string, string> = { ...(extraHeaders ?? {}) };
  if (declaredLength) headers['content-length'] = declaredLength;
  const request = new Request(self.location.origin + '/', {
    method: 'POST',
    headers: Object.keys(headers).length > 0 ? headers : undefined,
  });
  Object.defineProperty(request, 'formData', { configurable: true, value: async () => form });
  return request;
}
