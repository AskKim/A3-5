## 10 — The live repository and the dev repository

The same app lives in two repositories, and only one of them is the product. A merge here changes a
preview; it reaches a breeder only when Kim republishes the live site.

### PART 1 — FOR HUMANS

**Two repositories.** `AskKim/Pedigree` is the **live** repository: its GitHub Pages site,
`askkim.github.io/Pedigree`, serves the `release` branch there, and that branch is **behind on
purpose**. The repository you are working in is a **development copy** — check `git remote -v`;
it is `AskKim/A3-5` at this writing.

**The dev site is a preview, not the product.** Its Pages site (on the same Pages host, at the path
of this repository's name) is the preview agents and Kim use, including when a built-in preview
fails. Nobody outside the project is meant to use it.

**Who starts a deploy.** The live deploy is manual: Kim presses **Run workflow** in the live
repository. The dev deploy is automatic: when a landing reaches `main` here, the Merge Train asks
`deploy-pages.yml` to run once, on the tip `main` ended at.

**Do not fix the live site.** Agents have **no write rights** in `AskKim/Pedigree`. Do not open a pull
request there, push, dispatch a workflow, change a setting, or try to sync it. Its being behind is the
design, not drift to repair.

### PART 2 — FOR AI / DEVELOPERS

| Repository | Role | Pages | What starts a deploy |
| --- | --- | --- | --- |
| `AskKim/Pedigree` | Live product | Serves the `release` branch, behind on purpose | Kim, by hand (`workflow_dispatch`) |
| This copy | Development | A preview at this repository's Pages path | `scripts/merge-train.ts`, one dispatch per drain that moves `main` |

- **The split is a rule, not background.** [`LIVE_HOSTING_AND_TOPOLOGY.md`](../agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md)
  is the binding text; this chapter is the explanation. `AGENTS.md` §1 carries the short form every
  agent must read before touching a deploy file.
- **One automatic publish path here.** `.github/workflows/deploy-pages.yml` has no `push` trigger, and
  `verify:pages-publication` fails a second publish path. The one dispatch is sent from the Merge
  Train after a drain, retried, and marked on the landing commit when it is refused.
- **The dev workflow refuses to run in the live repo.** Its file also sits in the live repo, so its
  first step runs `scripts/assert-dev-pages-repo.ts` and fails the run before any build when
  `github.repository` is `AskKim/Pedigree`, or when the repository variable `DEV_PAGES_REPO` does not
  name the current repo. A repo that cannot prove it is the dev preview fails; it never skips.
- **The live repository still carries an older automatic publish path.** Its `release` copy of
  `.github/workflows/deploy-pages.yml` runs on `push` to `main` and `release`, so a push there can
  publish without a press. That is **Kim's decision to fix**, it is outside this tree, and **no agent
  may touch it** — reading it is the only allowed action. The three copies, side by side with their
  triggers and URLs, are [what publishes what](../DEPLOY_WHAT_PUBLISHES_WHAT.md); a rule read from
  one copy does not describe the others.
- **No transfer path exists.** Neither workflow dispatches another repository, and the train names
  its own repository only (`GITHUB_REPOSITORY`), so nothing added here can start a deploy in the live
  repository.
