/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A check that the owner's dev build keeps Admin on, and that the keeper build
 *   keeps it off. The dev site lost its build stamp and its Admin launcher once, because `admin` was
 *   hidden in the one build that ships to her phone. This gate fails if that happens again, and it
 *   reads the real switch and the real deploy step — a comment is not proof.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `verify:dev-preview-admin` — static, no `dist/`: run it by hand, or from the infra PR that adds its
 * CI step. It is deliberately not in `scripts/gates.json` yet, because every gate in that list must
 * also be a named CI step (`verify:sweep-parity`) and the CI step edits a protected path.
 *
 * Two builds come out of this tree, and one compiled word tells them apart:
 *
 *   keeper  — the live site, CI, `npm run dev` and `tsx`. `MODULE_STATUS.admin` is `hidden`, so the
 *             Admin page, its Settings launcher, the Prompts Directory, the Suggestion Backlog, the
 *             workflows chart, the module reference and the build stamp are all gone.
 *   dev     — the owner's Pages site. The repository names itself in `DEV_PAGES_REPO`, so
 *             `isDevPreviewRepo` is true, `vite.config.ts` compiles `__PEDIGREE_ADMIN_STATUS__` as
 *             `active`, and `MODULE_STATUS.admin` ships `active` with everything it owns.
 *
 * Checks, in the order the failure would matter:
 * 1. The keeper direction still hides `admin`: the word `tsx`, CI and a Node import read is
 *    `hidden`, the build plugin's list contains it, and the whole Admin cluster is closed. That is
 *    how the live site and a local build behave.
 * 2. The dev direction opens the cluster: `moduleStatusForBuild(true)` re-words `admin` to `active`,
 *    takes it out of the omitted list, and opens all five routes `MODULE_OWNERS` ties to it.
 * 3. The repository proof is still a proof: the live repo never counts, and an unset or mismatched
 *    `DEV_PAGES_REPO` is a keeper build, so a stray variable cannot turn the product into a preview.
 * 4. The dev deploy asks for the switch: its build step exports `GITHUB_REPOSITORY` and
 *    `DEV_PAGES_REPO`, which is what `isDevPreviewRepo` reads. A workflow that stopped passing them
 *    would publish a keeper build to her phone, and nothing else would notice.
 * 5. The two halves are wired from one value: `vite.config.ts` compiles `__PEDIGREE_ADMIN_STATUS__`
 *    from `devPreview` (so the running app's `MODULE_STATUS` opens Admin) and passes `devPreview` to
 *    both the app and the worker build of the omission plugin (so its chunk is not stubbed away).
 *    The leaf must still read that name, or the define lands on nothing and the app keeps `hidden`.
 * 6. The dev direction's only budget exception is honest: `chunk-budget.json` carries a `devPreview`
 *    block with its own measured totals, a written reason, and a boot allowance of at most the 4 KiB
 *    the owner allowed. That allowance is NOT headroom — it is the measured extra boot the Admin
 *    screens' icons and their five lazy route entries cost on the phone, and a keeper build never
 *    reads it: `verify:chunks` applies the keeper numbers to every keeper build and refuses to
 *    `--write-budget` from a dev preview build. The keeper boot chunk count is shared by both
 *    directions, so a 30th boot chunk still fails everywhere. The block is at its edge on purpose,
 *    which `devPreview.margin` states in words; the five totals are re-recorded alone by
 *    `verify:chunks -- --write-dev-preview-budget`, a command that refuses any other build — and, since
 *    the block describes the deploy's build, any dist whose base is not the deploy's own `--base
 *    /<repo>/` (a root-base build measured 1 KiB smaller and quarantined a landing).
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  MODULE_STATUS,
  hiddenModuleIdsForBuild,
  isRouteVisibleWithHidden,
  moduleStatusForBuild,
} from '../src/app/moduleHiderIds';
import { LIVE_REPO } from './assert-dev-pages-repo';
import { isDevPreviewRepo } from './siteIdentity';

const WORKFLOW_PATH = '.github/workflows/deploy-pages.yml';
const KEEPER_WINDOWS_WORKFLOW_PATH = '.github/workflows/build-windows-installer.yml';
const ADMIN_TEST_WINDOWS_WORKFLOW_PATH = '.github/workflows/build-windows-admin-test.yml';
/** The Windows admin-test caller must pass this exact proof to the shared Windows workflow. */
const ADMIN_TEST_DEV_PROOF = 'dev-pages-repo: AskKim/A3-5';
const WINDOWS_REUSABLE_WORKFLOW_PATH = '.github/workflows/reusable-windows-installer.yml';
const PLATFORM_SETUP_WORKFLOW_PATH = '.github/workflows/reusable-platform-setup.yml';
/** Distinct artifact names for the admin-test build, so the keeper installer cannot be confused with it. */
const ADMIN_TEST_ARTIFACTS = [
  'windows-admin-test-installer',
  'windows-admin-test-msi',
  'windows-admin-test-portable',
] as const;
const VITE_CONFIG_PATH = 'vite.config.ts';
const LEAF_PATH = 'src/app/moduleHiderIds.ts';
const CHUNK_BUDGET_PATH = 'scripts/chunk-budget.json';
/** The most extra boot the dev preview direction may take. The owner set this cap; never raise it. */
const MAX_DEV_BOOT_ALLOWANCE_KIB = 4;
/** The step that runs the build, and the two variables that prove the build is the dev preview. */
const BUILD_STEP_NAME = 'Build subpath-safe production bundle (Bun CLI --base)';
const DEV_PROOF_ENV = [
  'GITHUB_REPOSITORY: ${{ github.repository }}',
  'DEV_PAGES_REPO: ${{ vars.DEV_PAGES_REPO }}',
] as const;
/** Modules that follow `admin` and must open with it. */
const ADMIN_CLUSTER = [
  'admin',
  'prompts',
  'suggestions',
  'hider-helper',
  'workflows',
] as const;

const failures: string[] = [];

function fail(message: string): void {
  failures.push(message);
}

/** The text of one `- name:` step of a workflow, up to the next sibling step. */
function workflowStep(text: string, name: string): string | null {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === `- name: ${name}`);
  if (start === -1) return null;
  const indent = lines[start].length - lines[start].trimStart().length;
  let end = lines.length;
  for (let index = start + 1; index < lines.length; index += 1) {
    const sibling = /^(\s*)- \S/.exec(lines[index]);
    if (sibling && sibling[1].length <= indent) {
      end = index;
      break;
    }
  }
  return lines.slice(start, end).join('\n');
}

// 1. The keeper direction: the live site, CI and a local build keep the toolkit off.
if (MODULE_STATUS.admin !== 'hidden') {
  fail(
    '`MODULE_STATUS.admin` reads `active` outside a dev preview build, so a keeper build (the live site, CI, a local build) would ship the Admin page and the build stamp. The keeper direction must keep `admin` hidden.'
  );
}
const keeperHidden = hiddenModuleIdsForBuild(false);
if (!keeperHidden.includes('admin')) {
  fail(
    'the keeper build no longer omits `admin`, so the Admin page and its tools would reach the live release.'
  );
}
for (const routeId of ADMIN_CLUSTER) {
  if (isRouteVisibleWithHidden(keeperHidden, routeId)) {
    fail(`the keeper build no longer closes "${routeId}" with \`admin\`.`);
  }
}

// 2. The dev direction: the toolkit comes back as one cluster, and is not stubbed out of the bundle.
const dev = moduleStatusForBuild(true);
if (dev.admin !== 'active') {
  fail(
    '`moduleStatusForBuild(true)` still reads `admin` as hidden, so the dev preview build would ship without the build stamp and the queue.'
  );
}
const devHidden = hiddenModuleIdsForBuild(false, true);
if (devHidden.includes('admin')) {
  fail(
    'the dev preview build still asks the build plugin to omit `admin`, so its chunk would be stubbed out although the registry says the screen is open.'
  );
}
for (const routeId of ADMIN_CLUSTER) {
  if (!isRouteVisibleWithHidden(devHidden, routeId)) {
    fail(
      `the dev preview build reads "${routeId}" as closed even though it keeps \`admin\` on, so the Admin cluster would arrive half drawn.`
    );
  }
}
if (hiddenModuleIdsForBuild(true, false).length !== 0 || hiddenModuleIdsForBuild(true, true).length !== 0) {
  fail('an audit build must omit nothing, in either direction.');
}

// 3. The repository proof: a preview is the exception, and the live repository is never one.
const proofCases: ReadonlyArray<readonly [boolean, string, string, string]> = [
  [true, 'AskKim/A3-5', 'AskKim/A3-5', 'a repository that names itself in DEV_PAGES_REPO'],
  [false, LIVE_REPO, LIVE_REPO, `the live repository (${LIVE_REPO}), even when it names itself`],
  [false, 'AskKim/A3-5', '', 'an unset DEV_PAGES_REPO (production, CI, a local build)'],
  [false, 'AskKim/A3-5', 'AskKim/Somewhere-Else', 'a DEV_PAGES_REPO that names another repository'],
  [false, '', 'AskKim/A3-5', 'a build with no repository identity'],
];
for (const [expected, repository, declaredDevRepo, description] of proofCases) {
  const actual = isDevPreviewRepo({
    GITHUB_REPOSITORY: repository,
    DEV_PAGES_REPO: declaredDevRepo,
  });
  if (actual !== expected) {
    fail(
      `isDevPreviewRepo reads ${actual ? 'a dev preview' : 'a keeper build'} for ${description}; it must read ${expected ? 'a dev preview' : 'a keeper build'}, or the module switch lands on the wrong build.`
    );
  }
}

// 4. The dev deploy asks for the switch: the build step carries the proof, so the dev site is a dev build.
const workflowFile = path.join(process.cwd(), WORKFLOW_PATH);
if (!fs.existsSync(workflowFile)) {
  fail(`${WORKFLOW_PATH} is missing, so the dev site has no build that could keep Admin on.`);
} else {
  const workflow = fs.readFileSync(workflowFile, 'utf8');
  const buildStep = workflowStep(workflow, BUILD_STEP_NAME);
  if (buildStep === null) {
    fail(
      `${WORKFLOW_PATH} has no "${BUILD_STEP_NAME}" step, so the dev deploy no longer builds the app this gate can read.`
    );
  } else {
    for (const needle of DEV_PROOF_ENV) {
      if (!buildStep.includes(needle)) {
        fail(
          `${WORKFLOW_PATH} no longer passes \`${needle}\` into the build, so \`isDevPreviewRepo\` reads the dev site as a keeper build and Admin disappears from her phone again.`
        );
      }
    }
  }
}

// 4b. The Windows build split is hard: the admin-test workflow turns Admin on with DEV_PAGES_REPO,
// and the keeper Windows workflow never sets it, so a stray edit cannot silently flip either one.
const keeperWorkflowFile = path.join(process.cwd(), KEEPER_WINDOWS_WORKFLOW_PATH);
const adminTestWorkflowFile = path.join(process.cwd(), ADMIN_TEST_WINDOWS_WORKFLOW_PATH);
if (!fs.existsSync(keeperWorkflowFile)) {
  fail(`${KEEPER_WINDOWS_WORKFLOW_PATH} is missing, so the keeper Windows builds have no workflow this gate can read.`);
} else {
  const keeperWorkflow = fs.readFileSync(keeperWorkflowFile, 'utf8');
  if (/DEV_PAGES_REPO|dev-pages-repo/.test(keeperWorkflow)) {
    fail(
      `${KEEPER_WINDOWS_WORKFLOW_PATH} names DEV_PAGES_REPO or passes dev-pages-repo; the keeper Windows installer must stay a keeper build with Admin hidden. Put the dev proof only in ${ADMIN_TEST_WINDOWS_WORKFLOW_PATH}.`
    );
  }
}
if (!fs.existsSync(adminTestWorkflowFile)) {
  fail(`${ADMIN_TEST_WINDOWS_WORKFLOW_PATH} is missing, so there is no admin-test Windows build with Admin active.`);
} else {
  const adminTestWorkflow = fs.readFileSync(adminTestWorkflowFile, 'utf8');
  if (!/^on:\s*\n\s+workflow_dispatch:\s*$/m.test(adminTestWorkflow)) {
    fail(`${ADMIN_TEST_WINDOWS_WORKFLOW_PATH} must stay workflow_dispatch only; it is a test build and must never trigger automatically.`);
  }
  for (const forbidden of ['push:', 'pull_request:', 'schedule:', 'workflow_call:']) {
    if (new RegExp(`^on:[\\s\\S]*?^\\s{2}${forbidden}`, 'm').test(adminTestWorkflow)) {
      fail(`${ADMIN_TEST_WINDOWS_WORKFLOW_PATH} must stay workflow_dispatch only; found \`${forbidden}\` under \`on:\`.`);
    }
  }
  for (const forbidden of ['gh release', 'git tag', 'git push', 'softprops/action-gh-release', 'actions/create-release', 'deploy-pages', 'workflow_call']) {
    if (adminTestWorkflow.includes(forbidden)) {
      fail(`${ADMIN_TEST_WINDOWS_WORKFLOW_PATH} contains \`${forbidden}\`; the admin-test build must never publish a release, tag or deploy.`);
    }
  }
  const adminTestCode = adminTestWorkflow
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('#'))
    .join('\n');
  if (!/^\s+dev-pages-repo:\s*AskKim\/A3-5\s*$/m.test(adminTestCode)) {
    fail(`${ADMIN_TEST_WINDOWS_WORKFLOW_PATH} does not pass \`${ADMIN_TEST_DEV_PROOF}\` to the shared Windows workflow, so the admin-test build would compile Admin hidden.`);
  }
  for (const artifact of ADMIN_TEST_ARTIFACTS) {
    if (!adminTestWorkflow.includes(artifact)) {
      fail(`${ADMIN_TEST_WINDOWS_WORKFLOW_PATH} does not upload its artifact as \`${artifact}\`, so the admin-test build could be mixed with the keeper installer.`);
    }
  }
  const windowsReusableFile = path.join(process.cwd(), WINDOWS_REUSABLE_WORKFLOW_PATH);
  const platformSetupFile = path.join(process.cwd(), PLATFORM_SETUP_WORKFLOW_PATH);
  if (!fs.existsSync(windowsReusableFile)) {
    fail(`${WINDOWS_REUSABLE_WORKFLOW_PATH} is missing, so the Windows callers have no shared build.`);
  } else {
    const windowsReusable = fs.readFileSync(windowsReusableFile, 'utf8');
    if (!windowsReusable.includes('dev-pages-repo: ${{ inputs.dev-pages-repo }}')) {
      fail(`${WINDOWS_REUSABLE_WORKFLOW_PATH} no longer passes dev-pages-repo to the shared platform setup.`);
    }
  }
  if (!fs.existsSync(platformSetupFile)) {
    fail(`${PLATFORM_SETUP_WORKFLOW_PATH} is missing, so the shared PWA build has no dev proof wiring.`);
  } else {
    const platformSetup = fs.readFileSync(platformSetupFile, 'utf8');
    if (!platformSetup.includes('DEV_PAGES_REPO: ${{ inputs.dev-pages-repo }}')) {
      fail(`${PLATFORM_SETUP_WORKFLOW_PATH} no longer maps inputs.dev-pages-repo to DEV_PAGES_REPO on the PWA build.`);
    }
  }
  if (!adminTestWorkflow.includes('Build Windows Admin-Test Portable')) {
    fail(`${ADMIN_TEST_WINDOWS_WORKFLOW_PATH} lost its distinct Admin-Test workflow name, so Kim cannot tell it apart on the Actions page.`);
  }
}

// 5. One value wires both halves: the compiled word the app reads, and the plugin that omits screens.
const configFile = path.join(process.cwd(), VITE_CONFIG_PATH);
if (!fs.existsSync(configFile)) {
  fail(`${VITE_CONFIG_PATH} is missing, so the dev preview flag cannot reach the app or the plugin.`);
} else {
  const config = fs.readFileSync(configFile, 'utf8');
  if (!/__PEDIGREE_ADMIN_STATUS__:\s*JSON\.stringify\(devPreview \? 'active' : 'hidden'\)/.test(config)) {
    fail(
      `${VITE_CONFIG_PATH} no longer compiles \`__PEDIGREE_ADMIN_STATUS__\` from \`devPreview\`, so the dev build's \`MODULE_STATUS\` would keep the keeper word and Admin would stay hidden.`
    );
  }
  const pluginCalls = config.match(/omitHiddenScreensPlugin\(\{[^}]*\}\)/g) ?? [];
  if (pluginCalls.length < 2) {
    fail(
      `${VITE_CONFIG_PATH} must pass \`{ devPreview }\` to both the app and the worker build of \`omitHiddenScreensPlugin\`, or a kept module is dropped from one of them.`
    );
  }
  for (const call of pluginCalls) {
    if (!/\bdevPreview\b/.test(call)) {
      fail(`${VITE_CONFIG_PATH} calls \`${call}\` without \`devPreview\`, so the registry and the omission disagree.`);
    }
  }
}

// 6. The dev direction's one budget exception is written down, capped, and cannot reach the release.
const budgetFile = path.join(process.cwd(), CHUNK_BUDGET_PATH);
if (!fs.existsSync(budgetFile)) {
  fail(`${CHUNK_BUDGET_PATH} is missing, so the dev preview's own measured budget cannot be read.`);
} else {
  interface DevPreviewBudget {
    reason?: unknown;
    margin?: unknown;
    bootAllowanceKiB?: unknown;
  }
  const parsed = JSON.parse(fs.readFileSync(budgetFile, 'utf8')) as {
    boot?: { maxChunks?: unknown; maxKiB?: unknown };
    devPreview?: DevPreviewBudget;
  };
  const devPreview = parsed.devPreview;
  if (!devPreview) {
    fail(
      `${CHUNK_BUDGET_PATH} has no \`devPreview\` block, so the dev preview build has no recorded budget of its own and its deploy gate would fail on the keeper numbers.`
    );
  } else {
    const allowance = devPreview.bootAllowanceKiB;
    if (typeof allowance !== 'number' || allowance <= 0) {
      fail(
        `${CHUNK_BUDGET_PATH} \`devPreview.bootAllowanceKiB\` must be a positive number of KiB; it is the measured extra boot the dev direction takes, not headroom.`
      );
    } else if (allowance > MAX_DEV_BOOT_ALLOWANCE_KIB) {
      fail(
        `the dev preview boot allowance is ${allowance} KiB, above the ${MAX_DEV_BOOT_ALLOWANCE_KIB} KiB the owner allowed: the Admin screens' icons and route entries are the only measured cost, and anything above that is a boot regression in disguise.`
      );
    }
    if (typeof devPreview.reason !== 'string' || devPreview.reason.trim().length < 40) {
      fail(
        `${CHUNK_BUDGET_PATH} must say WHY the dev preview takes an allowance, in \`devPreview.reason\`, so the next person does not read it as headroom.`
      );
    }
    if (typeof devPreview.margin !== 'string' || devPreview.margin.trim().length < 80) {
      fail(
        `${CHUNK_BUDGET_PATH} must carry the deliberate position in \`devPreview.margin\`: that the allowance is spent to its edge, that the keeper build is unchanged, and that the next Admin change must find its own room instead of raising the number. Without it the next reader takes 4 KiB as headroom.`
      );
    }
  }
  if (parsed.boot?.maxKiB === undefined || parsed.boot?.maxKiB === null) {
    fail(`${CHUNK_BUDGET_PATH} has no keeper \`boot.maxKiB\`; the release boot ceiling must stay written down.`);
  }
}

const leafFile = path.join(process.cwd(), LEAF_PATH);
if (!fs.existsSync(leafFile)) {
  fail(`${LEAF_PATH} is missing, so \`MODULE_STATUS\` has no \`admin\` word to compile.`);
} else {
  const leaf = fs.readFileSync(leafFile, 'utf8');
  if (!/__PEDIGREE_ADMIN_STATUS__/.test(leaf)) {
    fail(
      `${LEAF_PATH} no longer reads \`__PEDIGREE_ADMIN_STATUS__\`, so the compiled dev word lands on nothing and \`MODULE_STATUS.admin\` stays \`hidden\` in every build.`
    );
  }
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`[verify:dev-preview-admin] ${failure}`);
  console.error(
    '[verify:dev-preview-admin] The dev preview build compiles `admin` as `active`; the keeper build compiles it as `hidden` from `MODULE_STATUS`.'
  );
  process.exit(1);
}

console.log(
  '[verify:dev-preview-admin] PASS — the dev preview build compiles `admin` as `active` (build stamp, queue, Storage Stress) and the keeper build keeps it `hidden`; both read one repository proof, the dev deploy passes it into the build, and the Windows admin-test workflow alone passes it while the keeper Windows workflow does not.'
);
