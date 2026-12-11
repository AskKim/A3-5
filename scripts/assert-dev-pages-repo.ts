/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stops the dev GitHub Pages workflow from publishing anywhere except the dev
 *   repository. It refuses the live repository by name, and it refuses any repository that cannot
 *   prove it is the dev one with the `DEV_PAGES_REPO` repository variable. A refusal is an error, not
 *   a skip: the run goes red before anything is built.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Dev-repo guard for `.github/workflows/deploy-pages.yml` (`bun scripts/assert-dev-pages-repo.ts`).
 *
 * The dev workflow also sits in the live repo so it survives the copy back to dev, so a copy can be
 * started there. This script is the first step of the workflow's `guard` job, so a refusal happens
 * before checkout, build or deploy.
 *
 * Two checks, and a repo must pass both:
 *
 *   1. `github.repository` must not be the live repo. The live site is published by hand from the
 *      `release` branch, and an automatic publish there would ship development work.
 *   2. `vars.DEV_PAGES_REPO` must be set and must equal `github.repository`. This is the positive
 *      proof, and it must be a repository setting rather than a name or a file: the dev repo has been
 *      renamed before (a name breaks), and the whole tree is copied to the live repo (a file breaks).
 *      A setting lives in one repository and is not copied, so only the dev repo carries it.
 *
 * An unset variable fails the run and names what to set, because a repo that cannot prove it is dev
 * must not publish, and a silent skip reads like a published site.
 */
import { pathToFileURL } from 'node:url';

/** The live repository. Its Pages site serves `release` and is published by hand. */
export const LIVE_REPO = 'AskKim/Pedigree';

/** The repository variable the dev repo sets, and the only positive proof this file accepts. */
export const DEV_MARKER_VARIABLE = 'DEV_PAGES_REPO';

export interface RepoGuardInput {
  /** `github.repository`, for example `AskKim/A3-5`. */
  repository: string;
  /** `vars.DEV_PAGES_REPO`; empty or absent outside the dev repo. */
  declaredDevRepo?: string;
}

export type RepoGuardVerdict = { ok: true; reason: string } | { ok: false; message: string };

const normalize = (value: string | undefined): string =>
  (value ?? '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');

/** The whole decision, pure, so a test can hold both answers without a workflow run. */
export function devPagesRepoVerdict(input: RepoGuardInput): RepoGuardVerdict {
  const repo = normalize(input.repository);
  const declared = normalize(input.declaredDevRepo);

  if (!repo) {
    return {
      ok: false,
      message:
        'github.repository is empty, so this run cannot prove which repository it is in. The dev Pages site publishes only from the dev repo.',
    };
  }
  if (repo === normalize(LIVE_REPO)) {
    return {
      ok: false,
      message: `This is the live repository ${LIVE_REPO}. Its GitHub Pages site serves the release branch and is published by hand from there, so the dev workflow must never build or publish in it. Nothing was built or deployed.`,
    };
  }
  if (!declared) {
    return {
      ok: false,
      message: `Cannot prove this repository (${input.repository.trim()}) is the dev preview: the repository variable ${DEV_MARKER_VARIABLE} is not set. Set ${DEV_MARKER_VARIABLE} to ${input.repository.trim()} in Settings -> Secrets and variables -> Actions -> Variables in the dev repo. Only the repo named there may publish the dev Pages site, so an unproven repo fails here instead of publishing.`,
    };
  }
  if (declared !== repo) {
    return {
      ok: false,
      message: `Cannot prove this repository (${input.repository.trim()}) is the dev preview: ${DEV_MARKER_VARIABLE} names ${input.declaredDevRepo?.trim()}, which is a different repository. Set ${DEV_MARKER_VARIABLE} to ${input.repository.trim()} in the repo that may publish the dev Pages site, and only there.`,
    };
  }
  return { ok: true, reason: `Dev repo confirmed: ${input.repository.trim()} is named by ${DEV_MARKER_VARIABLE}.` };
}

/** Runs the guard from the environment of the workflow step. */
function main(): void {
  const verdict = devPagesRepoVerdict({
    repository: process.env.GITHUB_REPOSITORY ?? '',
    declaredDevRepo: process.env.DEV_PAGES_REPO ?? '',
  });
  if (!verdict.ok) {
    console.error(`::error::${verdict.message}`);
    process.exit(1);
  }
  console.log(`[assert-dev-pages-repo] ${verdict.reason}`);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
