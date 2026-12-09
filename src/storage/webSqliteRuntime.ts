/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Loads the SQLite engine the browser adapter runs on, only when a storage call first needs it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The lazy `sql.js` runtime loader moved verbatim out of `src/storage/webSqliteAdapter.ts`: the two
 * memoized import promises (reset on failure so a transient chunk/WASM error is retryable) and
 * `createSqlJsStatic`, which pairs the runtime with its WASM URL. No behaviour, cache or error path
 * changed; the adapter imports `createSqlJsStatic` from here.
 */

import type { SqlJsStatic } from 'sql.js';

type InitSqlJs = (typeof import('sql.js'))['default'];

type SqlJsInitConfig = NonNullable<Parameters<InitSqlJs>[0]> & {
  useOldExtensionFunctions: boolean;
};

// The SQLite WASM build (~670 KB) is loaded lazily on the first storage call instead of at
// module import, so it stays out of the first-paint graph and only downloads when the app
// actually opens its local database. Both promises are memoized and reset on failure so a
// transient chunk/WASM fetch error can be retried by the next storage call.
let sqlJsRuntimePromise: Promise<InitSqlJs> | null = null;
let sqlWasmUrlPromise: Promise<string> | null = null;

function loadSqlJsRuntime(): Promise<InitSqlJs> {
  if (!sqlJsRuntimePromise) {
    sqlJsRuntimePromise = import('sql.js')
      .then((module) => module.default)
      .catch((error: unknown) => {
        sqlJsRuntimePromise = null;
        throw error;
      });
  }
  const pending = sqlJsRuntimePromise;
  return pending;
}

function loadSqlWasmUrl(): Promise<string> {
  if (!sqlWasmUrlPromise) {
    sqlWasmUrlPromise = import('sql.js/dist/sql-wasm.wasm?url')
      .then((mod) => mod.default)
      .catch((error: unknown) => {
        sqlWasmUrlPromise = null;
        throw error;
      });
  }
  const pending = sqlWasmUrlPromise;
  return pending;
}

// The compiled runtime (~670 KB of WASM, expensive to instantiate) is memoized for the worker, so
// every storage caller in this thread shares one `SqlJsStatic` instead of compiling per call. The
// promise is cleared on failure so a transient load error is retryable by the next caller.
let sqlJsStaticPromise: Promise<SqlJsStatic> | null = null;

export function createSqlJsStatic(): Promise<SqlJsStatic> {
  if (!sqlJsStaticPromise) {
    const created = (async () => {
      const [initSqlJs, wasmUrl] = await Promise.all([loadSqlJsRuntime(), loadSqlWasmUrl()]);
      const config: SqlJsInitConfig = {
        locateFile: () => wasmUrl,
        useOldExtensionFunctions: false,
      };
      return initSqlJs(config);
    })();
    sqlJsStaticPromise = created;
    created.catch(() => {
      if (sqlJsStaticPromise === created) {
        sqlJsStaticPromise = null;
      }
    });
  }
  const pending = sqlJsStaticPromise;
  return pending;
}

// DDL schema and IndexedDB quota-safe persistence are imported from ./sqliteSchema and ./sqliteIdbPersistence.
