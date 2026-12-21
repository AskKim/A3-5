/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one source edit `npm run verify:hidden-builds` makes: turn a live
 * module's status line from active to hidden, and refuse when the line is missing or ambiguous.
 * It is kept apart from the build loop so a unit test can prove the edit still matches the status
 * table's current spelling.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The pure half of `verify-hidden-builds.ts`. `withHidden` reads the module registry to check an
 * id is registered and active, then replaces exactly one matching `MODULE_STATUS` line in the
 * source text with the hidden word. The status table uses the `ACTIVE` constant (and still accepts
 * a literal `'active'`), so the matcher must recognize both spellings without touching other lines.
 */
import {
  CONTENT_MODULE_IDS,
  FRAMEWORK_MODULE_IDS,
  MODULE_STATUS,
} from '../src/app/moduleHiderIds.ts';

const ALL_MODULE_IDS: readonly string[] = [...FRAMEWORK_MODULE_IDS, ...CONTENT_MODULE_IDS];

function fail(message: string): never {
  throw new Error(message);
}

function escapeForRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Flip the named ids to `hidden`, touching nothing else in the file. */
export function withHidden(source: string, ids: readonly string[]): string {
  let next = source;
  for (const id of ids) {
    if (!ALL_MODULE_IDS.includes(id)) {
      fail(`"${id}" is not a registered module id — see FRAMEWORK_MODULE_IDS / CONTENT_MODULE_IDS`);
    }
    if (MODULE_STATUS[id as keyof typeof MODULE_STATUS] === 'hidden') {
      // Already hidden on this tree — the release ships without it whatever this scenario asks for,
      // so there is nothing to flip. The scenario is still valid: what it audits is the build this
      // hide list produces, not the word it started from. The caller fails a scenario that changes
      // nothing, so this cannot quietly turn an audit into a no-op.
      continue;
    }
    if (MODULE_STATUS[id as keyof typeof MODULE_STATUS] !== 'active') {
      fail(`"${id}" has no usable status word in MODULE_STATUS`);
    }
    const pattern = new RegExp(
      `^(\\s*)'?${escapeForRegExp(id)}'?:\\s*(?:'active'|ACTIVE)[ \\t]*,`,
      'gm'
    );
    const matches = next.match(pattern) ?? [];
    if (matches.length !== 1) {
      fail(`expected exactly one MODULE_STATUS line for "${id}", found ${matches.length}`);
    }
    next = next.replace(pattern, `$1'${id}': 'hidden',`);
  }
  return next;
}
