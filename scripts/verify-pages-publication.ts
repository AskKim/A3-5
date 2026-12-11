/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Protects the live GitHub Pages publish path from being simplified or switched off.
 *   It also checks that the dev publish step is only ever the Merge Train calling the deploy job
 *   after a landing, never a push trigger.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pages publication guardrail.
 *
 * The dev repo publishes itself: `deploy-pages.yml` also carries `workflow_call`, and
 * `.github/workflows/land-queue.yml` calls `.github/workflows/reusable-pages-deploy.yml` after a landing
 * (`publish` job, `needs: drain-queue`, `if: landed != '0'`). That is one caller with one
 * condition. A `push` trigger, a second caller, or an npm toolchain in either Pages file fails here.
 *
 * In the home repository (`AskKim/Pedigree`) this code is what serves the live site: a push to
 * `release` publishes GitHub Pages from that branch, and `deploy-pages.yml` builds the artifact it
 * serves. That workflow is Bun-only on purpose - switching it to npm/Node broke Pages builds before -
 * so the pipeline is production plumbing, not dev scaffolding that a cleanup pass may simplify.
 *
 * Nothing enforced that, so "do not remove Bun" lived only in prose and a future tidy-up could
 * delete the step or swap the toolchain with every other gate still green. This gate fails when the
 * workflow loses Bun, one of its Pages actions, its `release` trigger or the `pages: write`
 * permission, when an npm/yarn/pnpm/npx toolchain appears in its place, or when it calls a package
 * script that `package.json` no longer defines.
 */
import fs from 'node:fs';
import path from 'node:path';

const WORKFLOW_PATH = '.github/workflows/deploy-pages.yml';

/** [needle, what it is] - each one is load-bearing for the live site. */
const REQUIRED_WORKFLOW_TEXT: ReadonlyArray<readonly [string, string]> = [
  ['oven-sh/setup-bun@v2', 'the Bun runtime step'],
  ['bun install', 'dependency install through Bun'],
  ['bun run build', 'the production build through Bun'],
  ['bun scripts/verify-site-identity.ts', 'the site-identity gate through Bun'],
  ['actions/configure-pages@v5', 'the Pages configure action'],
  ['actions/upload-pages-artifact@v3', 'the Pages artifact upload'],
  ['actions/deploy-pages@v4', 'the Pages deploy action'],
  ['pages: write', 'the pages: write permission'],
];

/**
 * Trigger keys are checked as YAML keys, not as words: `workflow_dispatch` also appears in the
 * workflow's own comment explaining why publishing is manual, and a comment cannot dispatch a run.
 */
const REQUIRED_WORKFLOW_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/^ {2}workflow_dispatch:/m, 'the manual dispatch trigger (publishing is a deliberate press)'],
  [/^ {2}workflow_call:/m, 'the workflow_call trigger the dev publish step calls'],
];

/** The files that make up the only allowed automatic publish: the train, and one caller after a landing. */
const TRAIN_PATH = '.github/workflows/land-queue.yml';
const DEV_PUBLISH_PATH = '.github/workflows/reusable-pages-deploy.yml';
/** GitHub reads `uses: ./…` under `.github/workflows/`, so the path is part of the rule. */
const DEV_PUBLISH_CALL = 'uses: ./.github/workflows/reusable-pages-deploy.yml';
const DEV_PUBLISH_CONDITION = "needs.drain-queue.outputs.landed != '0'";

/** Replacing Bun with another toolchain is the documented way this breaks Pages. */
const FORBIDDEN_WORKFLOW_TEXT: ReadonlyArray<readonly [RegExp, string]> = [
  [/actions\/setup-node/, 'an actions/setup-node step (the Pages path must stay Bun-only)'],
  [/\bnpm (?:ci|install|run)\b/, 'an npm command (the Pages path must stay Bun-only)'],
  [/\bnpx\b/, 'an npx command'],
  [/\b(?:yarn|pnpm) (?:install|run)\b/, 'a yarn/pnpm command'],
  [/node scripts\/verify-site-identity\.ts/, 'the site-identity gate through bare Node'],
  [/^ {2}push:/m, 'an automatic push trigger (publishing is a manual press: not main, not release)'],
];

/** Comments explain a trigger; they cannot run one. Only real lines are read for forbidden text. */
const codeLines = (text: string): string =>
  text
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('#'))
    .join('\n');

const problems: string[] = [];

const workflowFile = path.join(process.cwd(), WORKFLOW_PATH);
if (!fs.existsSync(workflowFile)) {
  problems.push(`missing ${WORKFLOW_PATH} - it is what publishes the live GitHub Pages site`);
} else {
  const workflow = fs.readFileSync(workflowFile, 'utf8');

  for (const [needle, description] of REQUIRED_WORKFLOW_TEXT) {
    if (!workflow.includes(needle)) problems.push(`${WORKFLOW_PATH} lost ${description} (\`${needle}\`)`);
  }

  for (const [pattern, description] of REQUIRED_WORKFLOW_PATTERNS) {
    if (!pattern.test(workflow)) problems.push(`${WORKFLOW_PATH} lost ${description}`);
  }

  for (const [pattern, description] of FORBIDDEN_WORKFLOW_TEXT) {
    if (pattern.test(codeLines(workflow))) problems.push(`${WORKFLOW_PATH} gained ${description}`);
  }

  const scripts = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')
  ) as { scripts?: Record<string, string> };
  const defined = new Set(Object.keys(scripts.scripts ?? {}));
  const invoked = new Set(
    Array.from(workflow.matchAll(/\bbun run ([\w:.-]+)/g), (match) => match[1]).filter(
      (name) => !name.startsWith('-')
    )
  );
  for (const name of [...invoked].sort()) {
    if (!defined.has(name)) {
      problems.push(`${WORKFLOW_PATH} runs \`bun run ${name}\`, but package.json has no such script`);
    }
  }
  if (invoked.size === 0) problems.push(`${WORKFLOW_PATH} runs no package script through Bun`);
}

const devPublishFile = path.join(process.cwd(), DEV_PUBLISH_PATH);
const trainFile = path.join(process.cwd(), TRAIN_PATH);
if (!fs.existsSync(devPublishFile)) {
  problems.push(`missing ${DEV_PUBLISH_PATH} - it is the dev Pages deploy the Merge Train calls`);
} else {
  const liveCode = fs.readFileSync(workflowFile, 'utf8');
  const devPublish = fs.readFileSync(devPublishFile, 'utf8');
  // The dev copy is the live job list: a step, an action or a gate added to one must reach the other.
  for (const [needle, description] of REQUIRED_WORKFLOW_TEXT) {
    if (!devPublish.includes(needle)) problems.push(`${DEV_PUBLISH_PATH} lost ${description} (\`${needle}\`)`);
  }
  for (const [pattern, description] of FORBIDDEN_WORKFLOW_TEXT) {
    if (pattern.test(codeLines(devPublish))) problems.push(`${DEV_PUBLISH_PATH} gained ${description}`);
  }
  // The dev copy drops the optional ownership secrets (the caller's secrets are not inherited), and
  // nothing else may differ: a build step added to one file and not the other is a drifted publish.
  const steps = (text: string): string[] =>
    text
      .split(/\r?\n/)
      .filter((line) => !line.trim().startsWith('#'))
      .map((line) => line.trim())
      .filter((line) => line.startsWith('- name:') || line.startsWith('run:') || line.startsWith('uses:'))
      .filter((line) => !/^_SITE_VERIFICATION|^INDEXNOW_KEY/.test(line));
  const liveSteps = steps(liveCode);
  const devSteps = steps(devPublish).filter((line) => line !== 'workflow_call:');
  if (liveSteps.join('\n') !== devSteps.join('\n')) {
    const missing = liveSteps.filter((line) => !devSteps.includes(line));
    const extra = devSteps.filter((line) => !liveSteps.includes(line));
    problems.push(
      `${DEV_PUBLISH_PATH} no longer matches ${WORKFLOW_PATH}: missing ${JSON.stringify(missing)}, unexpected ${JSON.stringify(extra)}`
    );
  }
}
if (!fs.existsSync(trainFile)) {
  problems.push(`missing ${TRAIN_PATH} - it holds the one place a landing publishes Pages`);
} else {
  const train = fs.readFileSync(trainFile, 'utf8');
  const calls = train.split(/\r?\n/).filter((line) => line.trim() === DEV_PUBLISH_CALL).length;
  if (calls !== 1) {
    problems.push(`${TRAIN_PATH} has ${calls} call(s) to ${DEV_PUBLISH_PATH}; the dev publish is exactly one job`);
  }
  if (!train.includes(DEV_PUBLISH_CONDITION)) {
    problems.push(
      `${TRAIN_PATH} no longer gates the dev publish on \`${DEV_PUBLISH_CONDITION}\`, so it could publish without a landing`
    );
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.error(`[verify:pages-publication] ${problem}`);
  console.error(
    '[verify:pages-publication] The Pages build is production: keep Bun, its Pages actions and the manual publish press.'
  );
  process.exit(1);
}

console.log(
  '[verify:pages-publication] Pages workflow keeps Bun, its Pages actions and the manual publish press; the only automatic publish is the Merge Train calling the dev deploy after a landing.'
);
