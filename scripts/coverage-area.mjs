/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs coverage for one named area and reports it. It enforces no floor.
 * PART 2 — FOR AI / DEVELOPERS: Launches vitest with COVERAGE_AREA set; unknown area names fail
 * with one line and run no tests.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const COVERAGE_AREAS = ['domain', 'components', 'storage', 'hooks', 'engine', 'native', 'scripts', 'app', 'utils'];
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const area = process.argv[2];

if (!COVERAGE_AREAS.includes(area)) {
  console.error(`[coverage:area] "${area ?? ''}" is not one of: ${COVERAGE_AREAS.join(', ')}`);
  process.exit(1);
}

const tests = area === 'scripts' ? ['src/domain/__tests__', 'scripts'] : [`src/${area}`];
const result = spawnSync(
  process.execPath,
  [path.join(root, 'node_modules/vitest/vitest.mjs'), 'run', ...tests, '--coverage'],
  { cwd: root, stdio: 'inherit', env: { ...process.env, COVERAGE_AREA: area } },
);
if (result.error) {
  console.error(`[coverage:area] could not start vitest: ${result.error.message}`);
  process.exit(1);
}
if (result.status !== 0) process.exit(result.status ?? 1);

const messages = {
  native:
    '[coverage:native] the native app shard is green: its tests pass and its coverage — the bridge and the native release checks — is in coverage/shards/native/, reported, not enforced, because verify:coverage is the gate and only the whole suite can judge a floor.',
  scripts:
    '[coverage:scripts] the scripts shard is green: its tests pass and its coverage is in coverage/shards/scripts/ under its own scripts/** floors.',
};
console.log(
  messages[area] ??
    `[coverage:${area}] the ${area} shard is green: its tests pass and its coverage is in coverage/shards/${area}/ — reported, not enforced, because verify:coverage is the gate and only the whole suite can judge a floor.`,
);
