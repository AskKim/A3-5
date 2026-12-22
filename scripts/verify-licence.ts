/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks the repository still carries both halves of its licence — the
 * AGPL-3.0-or-later `LICENSE`, and the Apache-2.0 `LICENSE-APACHE` plus `NOTICE` that let
 * Apache-2.0 tooling reuse this code — so a landing cannot quietly delete or soften one of them.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Dual-licence gate (one check in `npm run verify:docs`).
 *
 * Why this gate exists: `.github/workflows/reusable-license-check.yml` runs on pull requests only,
 * and the Merge Train lands directly on `main`, so a landing that deleted `NOTICE` or dropped a term
 * reached `main` with no PR and no CI run to see it. This gate checks the same terms in
 * `verify:gates`, which the Merge Train runs before it lands.
 *
 * Fails on:
 *   - a missing `LICENSE`, or one without "GNU AFFERO GENERAL PUBLIC LICENSE"
 *   - a missing `LICENSE-APACHE`, or one without "Apache License" and "Version 2.0"
 *   - a missing `NOTICE`, or one without "AGPL-3.0-or-later" or without "Apache-2.0"
 *   - `.github/workflows/ci-reusable.yml` no longer passing `dual-licence: true`, so the pull-request
 *     half of the check silently stops running as well
 *
 * Absence is a failure, never a skip: the whole point is the file that is not there.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

const LICENSE = 'LICENSE';
const LICENSE_APACHE = 'LICENSE-APACHE';
const NOTICE = 'NOTICE';
const CI_CALLER = '.github/workflows/ci-reusable.yml';

interface Requirement {
  file: string;
  /** Every one of these must appear verbatim in the file. */
  terms: readonly string[];
  /** Why the file exists, printed when it is missing or weak. */
  purpose: string;
}

const REQUIREMENTS: readonly Requirement[] = [
  {
    file: LICENSE,
    terms: ['GNU AFFERO GENERAL PUBLIC LICENSE'],
    purpose: 'the AGPL-3.0-or-later outbound licence',
  },
  {
    file: LICENSE_APACHE,
    terms: ['Apache License', 'Version 2.0'],
    purpose: 'the Apache-2.0 half that Apache-2.0 tooling interoperates with',
  },
  {
    file: NOTICE,
    terms: ['AGPL-3.0-or-later', 'Apache-2.0'],
    purpose: 'the notice naming both licence options',
  },
];

const failures: string[] = [];

function read(relPath: string): string | null {
  try {
    return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  } catch {
    // Absence is the failure this gate exists to catch, so a missing file returns null.
    return null;
  }
}

for (const requirement of REQUIREMENTS) {
  const text = read(requirement.file);
  if (text === null) {
    failures.push(`${requirement.file} is missing — it carries ${requirement.purpose}.`);
    continue;
  }
  for (const term of requirement.terms) {
    if (!text.includes(term)) {
      failures.push(`${requirement.file} no longer states "${term}" (${requirement.purpose}).`);
    }
  }
}

const caller = read(CI_CALLER);
if (caller === null) {
  failures.push(`${CI_CALLER} is missing, so the pull-request licence check no longer runs.`);
} else if (!caller.includes('dual-licence: true')) {
  failures.push(
    `${CI_CALLER} no longer passes \`dual-licence: true\` to the reusable licence check, so pull requests stop checking it.`
  );
}

if (failures.length > 0) {
  for (const failure of failures) {
    process.stderr.write(`[verify:licence] FAIL — ${failure}\n`);
  }
  process.stderr.write(
    '[verify:licence] The dual licence (AGPL-3.0-or-later + Apache-2.0) is a project requirement; restore the file or term rather than softening this gate.\n'
  );
  process.exitCode = 1;
} else {
  process.stdout.write(
    '[verify:licence] PASS — LICENSE is AGPL-3.0-or-later, LICENSE-APACHE and NOTICE state the Apache-2.0 option, and CI still checks both.\n'
  );
}
