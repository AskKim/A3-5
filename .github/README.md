# `.github/` — CI, Guardrails and Assistant Instructions

Everything GitHub runs or reads for this repo. The workflow list, their triggers and how they relate to
the local gates are documented once, in
[`../docs/WORKFLOW_DEPLOYMENT.md`](../docs/WORKFLOW_DEPLOYMENT.md); the click-by-click walkthrough is
[`WORKFLOWS_GUIDE.md`](./WORKFLOWS_GUIDE.md). This file only says what lives here.

| Path | Contains |
| --- | --- |
| `workflows/ci.yml`, `guardrails.yml`, `preflight.yml` | The gates that run on every push and pull request. |
| `workflows/deploy-pages.yml` | The live Pages publication path (Bun-only, manual `workflow_dispatch`, `release` only). |
| `workflows/release.yml`, `build-android-apk.yml`, `security-audit.yml` | Release, APK and audit pipelines. |
| `workflows/repo-ops.yml` | The weekly repository-operations digest (health, hygiene and security data), or manual. |
| `workflows/export_repo_to_md.yml`, `unzip.yml` | Manual maintenance jobs: split and convert the codebase to Markdown, and unpack an Android wrapper ZIP. |
| `workflows/reusable-*.yml` | Shared building blocks the workflows above call. |
| `WORKFLOWS_GUIDE.md` | Plain-English walkthrough of the Actions tab: which button runs what, and how to read a finished run. |
| `instructions/android-wrapper.instructions.md` | Path-scoped assistant rules for `android-wrapper/**`. |
| `instructions/engine-and-features.instructions.md` | Path-scoped assistant rules for `src/engine/**`, `src/features/**`, `src/utils/**`. |

## Rules

- **Local equivalents first.** `npm run verify` is the single local command; CI runs the same scripts.
  A new gate is added as an `npm run verify:*` script and wired into `ci.yml`.
- **Live plumbing is not scaffolding.** `deploy-pages.yml` and the Pages settings are production: do not
  delete, retarget or "modernise" them (Bun there is deliberate). `npm run verify:pages-publication`
  enforces that.
- **Workflows need all three keys.** Every `.github/workflows/*.yml` declares `name`, `on` and `jobs`;
  `guardrails.yml` checks it.
