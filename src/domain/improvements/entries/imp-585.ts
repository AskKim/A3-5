/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Files kept landing on `main` and then vanishing, and `git log` on the missing
 * file showed nothing — as if it had never existed. The landing merge had recorded `main` as a parent
 * while keeping its own branch tree, so everything main gained in the meantime was thrown away, and
 * the next update copied the loss forward. A gate now names those merges and the files they lost, and
 * the dev HMR stub, the deep-link notice and the rootless-browser page are back.
 * PART 2 — FOR AI / DEVELOPERS: IMP-585, allocated from `claims/IMP-585.json` (claimToken below).
 *
 * `main` is advanced by pushing a chat branch's tip. Three landings on 2026-12-02 (`8956134b`,
 * `4e191c53`, `87b67eee`) had `tree(M) == tree(M^1)` while `tree(M^2)` differed: the merge named
 * `origin/main` as its second parent and integrated none of it, so every path main had added since
 * the fork disappeared. Git's history simplification then reports nothing for
 * `git log -- <path>` (no commit deleted it — a merge stopped carrying it), and the next chat's real
 * merge applies main's removal without a conflict because its side never touched the path. That is
 * how one bad landing became three, and how the dev HMR stub, `deepLinkRouteNotice.ts`, their tests
 * and `docs/agent/BROWSER_GATES_ROOTLESS.md` kept landing and then disappearing.
 *
 * `scripts/verify-merge-integrity.ts` reads `scripts/merge-integrity.json` and checks two legs: every
 * `mustExist` path is in the tree (history-free, so it runs in CI's shallow checkout and turns the
 * landing red immediately), and no merge reachable from `origin/main` after `cutoff` deleted a path
 * its other side still had — a path absent from the merge base was removed on purpose, and
 * `ignorePathPrefixes` keeps the `docs/plans/` lifecycle out of that leg. An `allowedDrops` entry is
 * `{merge, paths, reason}` and excuses only the paths it names \u2014 any other drop or still-stale file
 * in the same merge fails on its own; an entry that stops matching a dropping merge fails the gate. The
 * build only answers the history leg where history exists, so a shallow clone prints `SKIP` instead
 * of passing silently. The stub text moved into `src/app/devHmrClientStub.ts` (served through
 * `VITE_HMR_CLIENT_STUB_SOURCE`, tested as a string), startup hydration names a refused `?route=`
 * through `explainUnavailableRouteHint`, and `docs/agent/MERGE_INTEGRITY.md` carries the full account.
 * The guard's first run found a live drop in main's own tip and two in this branch's re-merges.
 *
 * A third check covers the quieter half: a merge does not have to copy a whole tree to lose work, it
 * can keep its own copy of a single file the other side changed, and nothing shows it \u2014 the file
 * still exists, so no delete diff names it and `git log -- <path>` stays silent while the stale copy
 * carries forward. For every merge since `cutoff`, a path that changed on one side only since the
 * merge base must match that side's blob in the merge; `regeneratedPaths` and every `merge=ours` file
 * are exempt because a merge rebuilds those. Five historical landings (`b75e9f07`, `5d146ca9`,
 * `8e0f3df0`, `8e7d8c39`, `1787368d`) were still holding 20 such paths, now recorded in
 * `allowedDrops` as losses this run does not repair rather than as wanted rollbacks.
 */
import type { ImprovementEntry } from '../types';

export const IMP_585: ImprovementEntry = {
  id: 'IMP-585',
  claimToken: '254960e2-66ee-4aba-a3b4-adafc84ef664',
  title: 'A Landing Merge That Drops Landed Files Fails The Gate',
  category: 'ci-tooling',
  topic: 'gate-chain',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'scripts/verify-merge-integrity.ts',
    'scripts/merge-integrity.json',
    'docs/agent/MERGE_INTEGRITY.md',
    'docs/README.md',
    'docs/agent/README.md',
    'AGENTS.md',
    'package.json',
    '.github/workflows/ci.yml',
    'scripts/README.md',
    'src/app/devHmrClientStub.ts',
    'src/app/__tests__/devHmrClientStub.test.ts',
    'src/app/README.md',
    'src/hooks/workspaceStore/deepLinkRouteNotice.ts',
    'src/hooks/__tests__/deepLinkRouteNotice.test.ts',
    'src/hooks/workspaceStore/useStartupHydration.ts',
    'src/hooks/workspaceStore/README.md',
    'vite.config.ts',
    'docs/agent/BROWSER_GATES_ROOTLESS.md',
    'EXTRACTION_INVENTORY.md',
    'src/domain/improvements/entries/imp-585.ts',
    'src/domain/improvements/prose/imp-585.ts',
    'src/domain/improvements/claims/IMP-585.json',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-merge-integrity.ts',
      requiredSubstrings: ['allowedDrops', 'ignorePathPrefixes', 'merge-base', 'excuses the paths it names'],
    },
    {
      filePath: 'scripts/verify-merge-integrity.ts',
      requiredSubstrings: ['notCarriedFrom', 'regeneratedPaths'],
    },
    {
      filePath: 'scripts/merge-integrity.json',
      requiredSubstrings: ['mustExist', 'docs/agent/BROWSER_GATES_ROOTLESS.md', 'regeneratedPaths'],
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['VITE_HMR_CLIENT_STUB_SOURCE'],
    },
    {
      filePath: 'src/hooks/workspaceStore/useStartupHydration.ts',
      requiredSubstrings: ['explainUnavailableRouteHint'],
    },
    {
      filePath: 'src/app/devHmrClientStub.ts',
      requiredSubstrings: ['updateStyle', 'removeStyle'],
    },
  ],
};
