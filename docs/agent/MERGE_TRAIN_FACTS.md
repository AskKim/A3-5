# What the merge train really requires, 2026-12-12

## PART 1 — FOR HUMANS

A pushed branch does not land because a chat says its gates are green. The train merges the branch onto
`main` itself and runs four checks there. It never looks at GitHub check results. A green local run can
still fail in the train for three reasons: the bundle budget is measured on a tree that carries other
chats' bytes (and on a different `sitemap.xml` when `DEV_PAGES_REPO` is unset), and `gen-preflight` is
not part of the local habit. Read this before a push that took an hour to prepare.

## PART 2 — FOR AI / DEVELOPERS

The train is `scripts/merge-train.ts`, started by `.github/workflows/land-queue.yml` on a 30-minute cron.
It drains `queue-*` branches onto `main` and quarantines a failure to `failed-<id>` without touching
`main`. `defaultRunChecks` (lines 171-200) runs exactly four steps on the **merged** tree:

1. `npm run verify:gates`
2. `npm run preflight:lint`
3. `node prompts/preflight/uni/scripts/gen-preflight.mjs`
4. `npm run verify:bundle-budget`

- **GitHub check results are never consulted.** A red CI run does not stop the train and a green one does
  not admit it. CI's `coverage` job is `continue-on-error: true` and reports only, so coverage blocks
  nothing — never raise it as the reason a branch is stuck.
- **`verify:bundle-budget` measures a different tree** when `DEV_PAGES_REPO` is unset: that variable
  decides how much `sitemap.xml` carries, so a local number can be smaller than the train's. Set it
  before trusting a precache figure, or expect the train's number to differ.
- **The merged tree carries other chats' bytes.** Two branches that each fit can overflow together, and
  a generated file such as `src/app/adminPlanRunSummary.ts` conflicts on nearly every merge. Merge
  `refs/claim/base` before you push and regenerate the rendered files.
- **`gen-preflight` is step 3 and is not in `verify:fast` or `verify:gates`.** A stale
  `prompts/preflight/uni/manifest/preflight.manifest.json` passes locally and fails in the train.

A branch that sits unmerged for a while is a queue problem, not a code problem: push once, report the SHA,
and do not re-push a second copy of the same work.
