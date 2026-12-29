/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Vite writes the same preload filename list into every lazy chunk. This plugin
 * keeps those filenames once in the runtime chunk and makes every chunk carry only short numeric
 * indices into that one table. Every import and preload call behaves the same.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Build-only Vite plugin. Vite's import analysis emits this statement at the top of each chunk that
 * calls a dynamic import with module preload:
 *
 *   const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/a.js",...])))=>i.map(i=>d[i]);
 *
 * The lists repeat almost all of their entries across chunks. This plugin replaces each list with
 * indices into one `__vite__fileNames` table in the `rolldown-runtime` chunk, imported by the chunks
 * that need it. The helper still maps each local index to the same filename, so the preload list
 * and the dynamic imports are unchanged. `generateBundle` runs after Vite has emitted the helper,
 * and rewriting here reaches the service-worker precache and the byte-budget check.
 */

import path from 'node:path';
import type { Plugin } from 'vite';

const PREFIX = 'const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=';
const SUFFIX = ')))=>i.map(i=>d[i]);';
const RUNTIME_CHUNK = /^assets\/rolldown-runtime-[^/]+\.js$/;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function sharedMapDepsPlugin(): Plugin {
  return {
    name: 'pedigree:shared-map-deps',
    apply: 'build',
    enforce: 'post',
    augmentChunkHash() {
      // The table is written in generateBundle, after Rollup has hashed the chunks. Salt every
      // chunk hash so a build with this table cannot reuse the URL and precache entry of a build
      // without it.
      return 'shared-map-deps-table-1';
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const chunks: { fileName: string; code: string; arrays: string[][] }[] = [];
        const uniqueNames = new Set<string>();

        for (const [fileName, output] of Object.entries(bundle)) {
          if (output.type !== 'chunk') continue;
          const code = output.code;
          const marker = 'const __vite__mapDeps=';
          let searchFrom = 0;
          const arrays: string[][] = [];
          while (searchFrom < code.length) {
            const statementStart = code.indexOf(marker, searchFrom);
            if (statementStart === -1) break;
            const statementEnd = code.indexOf(';', statementStart);
            if (statementEnd === -1) {
              throw new Error(`shared-map-deps: ${fileName} has an unterminated __vite__mapDeps statement`);
            }
            const statement = code.slice(statementStart, statementEnd + 1);
            const arrayStart = statement.indexOf('m.f=[');
            const arrayEnd = statement.indexOf(']', arrayStart);
            if (
              !statement.startsWith(PREFIX) ||
              !statement.endsWith(SUFFIX) ||
              arrayStart === -1 ||
              arrayEnd === -1
            ) {
              throw new Error(`shared-map-deps: ${fileName} has an unexpected __vite__mapDeps shape`);
            }
            let names: string[];
            try {
              names = JSON.parse(statement.slice(arrayStart + 4, arrayEnd + 1)) as string[];
            } catch {
              throw new Error(`shared-map-deps: ${fileName} has an unreadable __vite__mapDeps list`);
            }
            if (!Array.isArray(names) || names.some((name) => typeof name !== 'string')) {
              throw new Error(`shared-map-deps: ${fileName} has a non-string __vite__mapDeps entry`);
            }
            for (const name of names) uniqueNames.add(name);
            arrays.push(names);
            searchFrom = statementEnd + 1;
          }
          if (arrays.length > 0) chunks.push({ fileName, code, arrays });
        }

        if (chunks.length === 0) return;

        const runtimeEntry = Object.entries(bundle).find(
          ([fileName, output]) => output.type === 'chunk' && RUNTIME_CHUNK.test(fileName)
        );
        if (!runtimeEntry || runtimeEntry[1].type !== 'chunk') {
          throw new Error('shared-map-deps: could not find the rolldown-runtime chunk for __vite__fileNames');
        }
        const [runtimeFileName, runtimeOutput] = runtimeEntry;

        const fileNames = [...uniqueNames].sort();
        const indices = new Map(fileNames.map((name, index) => [name, index]));
        const table = `const __vite__fileNames=${JSON.stringify(fileNames)};export{__vite__fileNames};`;
        runtimeOutput.code = `${runtimeOutput.code}\n${table}`;

        for (const chunk of chunks) {
          const relativeRuntime = path.posix.relative(path.posix.dirname(chunk.fileName), runtimeFileName);
          const importPath = relativeRuntime.startsWith('.') ? relativeRuntime : `./${relativeRuntime}`;
          const runtimeImport = new RegExp(
            `import\\{([^{}]*)\\}from(["'])${escapeRegExp(importPath)}\\2;`
          );
          const importMatch = chunk.code.match(runtimeImport);
          if (importMatch) {
            const specifiers = importMatch[1].split(',').filter(Boolean);
            if (!specifiers.includes('__vite__fileNames')) {
              const nextImport = `import{${['__vite__fileNames', ...specifiers].join(',')}}from${importMatch[2]}${importPath}${importMatch[2]};`;
              chunk.code = chunk.code.replace(importMatch[0], nextImport);
            }
          } else {
            chunk.code = `import{__vite__fileNames}from"${importPath}";${chunk.code}`;
          }

          let rewritten = chunk.code;
          let cursor = 0;
          for (const names of chunk.arrays) {
            const statement = `${PREFIX}${JSON.stringify(names)}${SUFFIX}`;
            const list = JSON.stringify(names.map((name) => indices.get(name)));
            const nextStatement = `${PREFIX}${list})))=>i.map(i=>__vite__fileNames[d[i]]);`;
            const statementStart = rewritten.indexOf(statement, cursor);
            if (statementStart === -1) {
              throw new Error(`shared-map-deps: ${chunk.fileName} changed while rewriting __vite__mapDeps`);
            }
            rewritten = `${rewritten.slice(0, statementStart)}${nextStatement}${rewritten.slice(statementStart + statement.length)}`;
            cursor = statementStart + nextStatement.length;
          }
          const target = bundle[chunk.fileName];
          if (target && target.type === 'chunk') target.code = rewritten;
        }
      },
    },
  };
}
