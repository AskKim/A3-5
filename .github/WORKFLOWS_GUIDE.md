# GitHub Actions Workflows — Beginner's Guide

GitHub Actions are automated helpers that run on GitHub's servers whenever you save code or click a button. You do **not** need developer tools installed on your own computer to use them.

## Where to Find and Run Workflows on GitHub

1. Open your repository on GitHub (for example `AskKim/Pedigree` or a dev repo like `AskKim/A3-5`).
2. Click the **Actions** tab near the top of the page.
3. On the left sidebar, click the workflow you want to view or run.
4. For **manual** workflows (or any workflow that supports manual runs):
   - Click the **Run workflow** button on the right.
   - Choose your branch (usually `main`), check the options (safe preview options like `dry_run` are turned on by default), and click the green **Run workflow** button.
5. When the run finishes with a green checkmark, click the run title to read its **Summary** and download any attached **Artifacts** (ZIPs or Android APKs) at the bottom of the page.

---

## Settings, Secrets & Reuse (No Coding Required)

Where to add keys in GitHub's website (never paste tokens or passwords into code files):
- Go to **Repo → Settings → Secrets and variables → Actions → New repository secret**.

| Secret / Variable | Used By | What to Put In It |
| --- | --- | --- |
| `PEDIGREE_PROMOTE_TOKEN` or `DEV_REPO_PUSH_TOKEN` *(secret)* | **Promote Main to Pedigree**, **Push Main to Dev Repo**, **AI Studio (1/2) & (2/2)** | One PAT works across all four workflows: Fine-grained PAT (`All repositories` or dev + live repos) with **Contents: Read & write**, **Workflows: Read & write**, **Metadata: Read** (auto-creating a brand-new personal repo in **Push Main to Dev Repo** needs a Classic PAT with `repo` + `workflow`). |
| `PROMOTE_TARGET_REPO` *(optional var or secret)* | **Promote Main to Pedigree** | Default target repo when `target_repo` is left blank (blank defaults to this repo, useful when pulling `source_repo` into the current repo). |
| `DEV_REPO` *(optional var or secret)* | **Push Main to Dev Repo** | Optional default dev repo name (blank defaults to `<this-repo>-dev`). |
| `AI_STUDIO_DEV_REPO` *(optional var or secret)* | **AI Studio (1/2) & (2/2)** | Default dev repo name, e.g. `Pedigree-AIStudio`. Set it once, or type the name in the `dev_repo` box on each run. **AI Studio (2/2) cannot run without a dev repo.** |
| `MERGE_TRAIN_APP_ID` & `MERGE_TRAIN_APP_PRIVATE_KEY` | **Merge Train** | Your `askkim-merge-train` GitHub App ID and `.pem` private key (only needed in repos using `npm run land`). The app also needs three repository permissions, all **Read and write**: **Contents** (push and delete `queue-*`/`failed-*` branches, advance `main`), **Actions** (send the one "run workflow" request to `deploy-pages.yml`) and **Commit statuses** (post the `merge-train` status). The API calls the last one `statuses`, but the list labels it **Commit statuses**, not "Statuses". After you save new permissions, approve the update once on each account where the app is installed. |
| `ANDROID_KEYSTORE_*` *(optional)* | **Build Android APK** & **Release** | `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` for Play Store signing (debug-signed automatically if omitted). |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`, `INDEXNOW_KEY` *(optional)* | **Release** & **Deploy to GitHub Pages** | The ownership strings for the search engines. The build emits the meta tags, `BingSiteAuth.xml` and the IndexNow key file from them; empty values leave those files out. |

> **Tip when rotating dev repos:** Save either `PEDIGREE_PROMOTE_TOKEN` or `DEV_REPO_PUSH_TOKEN` (Variables/Secrets work too) once in `AskKim/Pedigree`. After your initial move, you can trigger **Promote Main to Pedigree**, **Push Main to Dev Repo**, and **AI Studio (1/2)/(2/2)** from `AskKim/Pedigree` and type any dev repo name into the box — no need to re-enter secrets in every new dev repo.

---

## Quick Overview of All 18 Workflows

| Workflow Name (in GitHub Actions) | File | When It Runs | What It Does in Plain English |
| --- | --- | --- | --- |
| **Orphan Docs and Retired Wake Cards** | `orphan-docs-retired-cards.yml` | Weekly (Sundays 02:41 UTC), or manual | Lists tracked `docs/**/*.md` pages with no inbound link and no index mention, and wake cards whose chat label is retired, on fresh `main`; updates one rolling issue labelled `orphan-docs-retired-cards` with paths and reasons or a short clean result; read-only, never edits files, pushes `main` or opens a PR. |
| **Weekly Doc Sweep** | `weekly-doc-sweep.yml` | Weekly (Sundays 02:23 UTC), or manual | Runs the full `check:doc-claims`, `verify:agent-doc-links` and `audit:docs -- --check` sweep on fresh `main` and updates one rolling issue labelled `weekly-doc-sweep` with file-path findings or a short clean result; read-only, never edits files, pushes `main` or opens a PR. |
| **CI** | `ci.yml` | Automatic on pushes (`main`/feature branches) & PRs | Runs every unit test, coverage floor, all repo gates, root + subpath builds, and mobile reflow checks. |
| **CI (Reusable Trial)** | `ci-reusable.yml` | PRs to `main`, or manual | Modular trial pipeline checking changed areas, bundle gzip budget, AGPL license, workflow lint, and round-trip tests. |
| **Merge Train (`queue-* -> main`)** | `land-queue.yml` | Automatic on `queue-*` push, 30-min poll, or manual | Safely merges `npm run land` branches onto `main` one by one and checks every gate (parks broken ones on `failed-*`). Skips polls cleanly if secrets aren't set. After a drain its script asks `deploy-pages.yml` to run once, which publishes the dev GitHub Pages site; a refused request now shows as a red annotation and a `merge-train-pages` error status instead of a warning. |
| **Repo Guardrails & Workflow Validation** | `guardrails.yml` | Automatic on pushes & PRs, or manual | Checks workflow syntax (`actionlint`), protected folders (`import/`, `export/`, `upload/`, `old/`), and React entrypoints. |
| **Preflight CI** | `preflight.yml` | Automatic on pushes & PRs, or manual | Validates the PreFlight checklists and release-readiness manifest. |
| **Build Android APK** | `build-android-apk.yml` | Push/PR to `main`, or manual | Calls the shared platform setup (tests, all gates, root PWA build), then builds the Android `.apk` files (debug and release) wrapping the web app. |
| **Deploy to GitHub Pages** | `deploy-pages.yml` | **Manual only** — press Run workflow | Runs Bun checks and publishes the live website on GitHub Pages (never automatic on push). The dev repo also gets one automatic publish after each Merge Train run that moves `main`, because the train asks this workflow to run once. |
| **Release PWA & Android Bundle** | `release.yml` | Manual dispatch (or `v*.*.*` tag push) | Verifies versions & PreFlight gates, packages the PWA `.zip` and `.apk` with SHA-256 checksums, and can publish a GitHub Release. |
| **Promote Main to Pedigree** | `promote-to-pedigree.yml` | **Manual only** | Copies `source_repo` `main` → `target_repo` `main` (or `PROMOTE_TARGET_REPO`; blank pulls `source_repo` into this repo), previewing diffs (`dry_run: true`) and creating backup branches (`create_backups: true`) by default. After a successful push it keeps the two newest backups per repo and deletes older ones with the same prefix. |
| **Push Main to Dev Repo** | `push-to-dev-repo.yml` | **Manual** or reusable (`workflow_call`) | Copies this repo's `main` to a Dev repo (auto-creating `<this-repo>-dev` if unassigned/missing; `dry_run: true` & `create_backup: true` defaults). After a successful push it keeps the two newest backups on the dev repo and deletes older ones with the same prefix. |
| **AI Studio (1/2) — Build & Push Lean Dev Repo** | `ai-studio-1-launch-dev-repo.yml` | **Manual only** | Strips tests/docs/wrappers (<1,000 files), verifies TypeScript + build, and pushes a slim copy for AI Studio (`dry_run: true` default). |
| **AI Studio (2/2) — Sync Dev Repo Changes Back (PR)** | `ai-studio-2-sync-back-pr.yml` | **Manual only** | Pulls code edits from your AI Studio dev repo back into a Pull Request while keeping tests, docs, and wrappers safe. The `anchor` input picks the merge base: `snapshot` (default) starts the branch at the original `main` snapshot commit for a true 3-way merge, so parallel `main` work is not overwritten; `latest` starts it at the current `main` tip. |
| **Repository Operations** | `repo-ops.yml` | Weekly (Sundays 02:00 UTC), or manual | Checks live site uptime (auto-detected Pages URL), doc links, build reproducibility, image sizes, expired artifacts, and security advisories. |
| **Doc Index Check** | `doc-index-check.yml` | Every day at 09:53 UTC (`53 9 * * *`), or manual | Checks on fresh `main` that every state and findings page has its row in the `docs/agent/README.md` tables and its entry in `docs/README.md` (via `audit:docs`), that no README entry is stale, and that every page a rule in `docs/agent/rules/` names exists. Updates one rolling issue labelled `doc-index-check` (a clean run included); never edits a file, pushes or opens a pull request. |
| **Owner Register Digest** | `owner-register-digest.yml` | Every day at 09:27 UTC (`27 9 * * *`), or manual | Runs `verify:human-register` and `owner:queue` on fresh `main`, lists every open row waiting on Kim split into hard and soft with a one-line ask, flags any moved evidence anchor or closed tracked plan, and updates one rolling issue labelled `owner-register-digest` (a clean run included); report-only, never edits the register or any file. |
| **Plans Check** | `plans-check.yml` | Every day at 07:37 UTC (`37 7 * * *`), or manual | Checks out `main` and `AskKim/staging` read-only, runs `verify:plans` and `verify:plan-freshness` with `PLANS_ROOT` pointing at the staging plans, and prints the plan file and one-line fix from the scripts when a check fails; never edits a file, pushes or opens a pull request. |
| **Cleanup Failed Queue Branches** | `cleanup-failed-branches.yml` | Every 6 hours (`17 */6 * * *`), or manual | Fetches fresh `origin/main` and deletes only `failed-*` Merge Train branches older than the grace period whose changes are all on current `origin/main` (`git cherry` shows no `+` lines, so a patch-equivalent or merge-only branch whose content is on main is deleted too). Keeps any branch with a `+` line or fetch/ref error, the two named branches and every other prefix, and updates one rolling issue with the kept-unmerged list. A manual run defaults to `dry_run: true`. |
| **Failed Branch Unmerged Report** | `report-failed-branches.yml` | Daily (08:47 UTC), or manual | Fetches fresh `origin/main` and origin `failed-*` heads and reports `failed-*` branches whose changes are not yet on main (`git cherry` shows `+` lines), with age, old-branch naming and the failed gate from the `merge-train` commit status if known. Notes the three kept branches that need a call, never marks anything for deletion, and comments only on the existing `failed-branch-cleanup` rolling issue. |
| **CodeQL** | `codeql.yml` | Automatic on pushes & PRs, weekly (Mondays 05:00 UTC), or manual | Reads the workflow files, the React app and the Android wrapper for security problems and lists them on the **Security** tab. **Advanced setup needs Default setup to stay off** — the two cannot run together, and while Default is on every upload fails with `CodeQL analyses from advanced configurations cannot be processed when the default setup is enabled`. Keep **Settings → Code security → CodeQL analysis** on Advanced. |
| **Security & Dependency Hygiene Audit** | `security-audit.yml` | Weekly (Mondays 06:00 UTC), dependency edits, or manual | Checks no keys/`.env` files were committed, verifies Android wrapper dependency policy, and runs `npm audit`. |
| **Export Codebase to Markdown** | `export_repo_to_md.yml` | **Manual only** | Splits code & docs into `<= 100 KB` Markdown parts and saves two flat ZIPs in Artifacts (commits via PR only if you check `commit_to_repo`). |
| **Extract Android Wrapper** | `unzip.yml` | **Manual only** | Previews (`dry_run: true`) or safely unpacks an uploaded `.zip` file into a folder (default `android-wrapper/`) and opens a PR on `main`. |

---

## Understanding the Toggles & Options (Plain English)

When you click **Run workflow**, GitHub shows checkboxes, dropdowns, and text boxes. Here is what every toggle means, why it has its default, and when to change it:

| Toggle / Option | Where It Appears | Default | What It Does & When Each Choice Is Valuable |
| --- | --- | --- | --- |
| **`dry_run`** *(Preview mode)* | **Promote Main to Pedigree**, **Push Main to Dev Repo**, **AI Studio (1/2)**, **Extract Android Wrapper** | **Checked (`true`)** | **Preview without changing anything.** Checks your token, verifies branch names, and prints a file-by-file diff or ZIP listing. **Always run with `dry_run` checked first** when targeting a new repo or branch; uncheck it only after the preview looks right. |
| **`create_backups` / `create_backup`** | **Promote Main to Pedigree**, **Push Main to Dev Repo** | **Checked (`true`)** | **Safety net before replacing a branch.** Saves timestamped `backup/pre-promote-...` or `backup/pre-dev-sync-...` branches pointing to the old commits before anything is overwritten. After the push succeeds, **keeps the two newest backups** for that workflow and deletes older ones with the same prefix; a dry run or failed run never deletes a branch. **Keep this checked** for real runs so you can undo a mistake in one click; uncheck only for disposable scratch repos. |
| **`mode`** (`replace-history` vs `replace-tree`) *(Force vs Commit)* | **Promote Main to Pedigree** | **`replace-history`** | **`replace-history`** force-pushes the exact commit SHA so the target `main` becomes byte-for-byte identical (including commit history) — best when promoting a complete dev milestone (like V2 → V3) or keeping dev/live commits aligned. **`replace-tree`** keeps the target's existing commit history and adds one clean `"chore(promote): replace ..."` commit on top — valuable if you want to preserve live repo commit history or avoid force-pushing. *(Note: **Push Main to Dev Repo** and **AI Studio (1/2)** always force-push a clean replacement to the dev repo.)* |
| **`visibility`** (`private` vs `public`) | **Push Main to Dev Repo** | **`private`** | Only used when creating a brand-new dev repo that does not exist yet. **`private`** is best for active experiments and unfinished work; choose **`public`** if you want external testers or public AI tools to clone it without auth. *(Note: creating a new personal repo requires a Classic PAT with `repo` + `workflow` scopes; Fine-grained PATs can push to an empty repo you created in the GitHub UI first.)* |
| **`commit_to_repo`** | **Export Codebase to Markdown** | **Unchecked (`false`)** | **Unchecked** saves the ZIPs only under the run's **Artifacts** tab (keeps git history clean — best 99% of the time). **Checked** commits the ZIPs into the repo (opens a PR when run on `main`) — only useful if you want the ZIPs checked into git for external download links. |
| **`include_rules`** | **AI Studio (1/2)** | **Checked (`true`)** | **Checked** keeps `AGENTS.md`, `GEMINI.md`, and `prompts/master_system_prompt.md` so AI Studio stays aligned with project rules. Uncheck only if you need a few extra slots under the 1,000-file cap. |
| **`verify_build`** | **AI Studio (1/2)** | **Checked (`true`)** | **Checked** runs `tsc --noEmit` and `npm run build` on the trimmed tree before pushing, proving the slim snapshot actually compiles. Uncheck only for an emergency fast snapshot when you already verified the build. |
| **`allow-live-target`** / **`prune-branches`** *(template flags)* | Reusable templates (`reusable-branch-promote`, `reusable-repo-transfer`, `reusable-build-hygiene`) | **`false`** | Deliberately **off** by default so scheduled or reusable jobs never delete branches or overwrite live branches (`release`, `gh-pages`, `live`) by accident. Only enable in a deliberate one-off run after reading a `dry-run` preview. |

---

## Key Workflows Step by Step

### Promote Main to Pedigree (`promote-to-pedigree.yml`) — *Move Dev `main` into Live `main`*
- **Safe defaults:** `dry_run` starts **checked (`true`)** and `create_backups` starts **checked (`true`)**. Live branches (`release`, `gh-pages`, `live`) are always blocked. Needs only `PEDIGREE_PROMOTE_TOKEN` or `DEV_REPO_PUSH_TOKEN`.
- **Target/source flexibility:** Enter `target_repo` (e.g. `Pedigree`) when pushing from a dev repo, or set repository variable `PROMOTE_TARGET_REPO`; leave `target_repo` blank when running from a live repo and fill in `source_repo` (e.g. `A3-5`) to pull dev `main` in.
- **First preview:** Leave `dry_run` checked → click **Run workflow** → check the log/Summary to see the diff summary and verify your token works.
- **To replace the target `main`:** Run again with `dry_run` **unchecked**, leaving `create_backups` checked. It automatically saves timestamped `backup/pre-promote-...` branches on both the source and target repos before updating `main`, then keeps the two newest backups per repo and deletes older ones with the same prefix after the push succeeds.

### Push Main to Dev Repo (`push-to-dev-repo.yml`) — *Spin Up or Refresh a Dev Repo*
- **Safe defaults:** `dry_run` starts **checked (`true`)** and `create_backup` starts **checked (`true`)**. Target defaults to `DEV_REPO` var/secret, or `<this-repo>-dev` if left blank.
- **First preview:** Leave `dry_run` checked → click **Run workflow** → check the summary to see whether the target repo exists, whether a new repo would be created (`private`/`public`), and the diff against `main`.
- **To replace the dev repo's `main`:** Run again with `dry_run` **unchecked**. It force-pushes a complete replacement of `main` in the dev repo (creating a backup branch first if the branch already existed, then keeping the two newest backups and deleting older ones with the same prefix after the push succeeds).
- **Token write check:** before it checks out or copies anything, an existing target repo is checked for write access. If the token can read the repo but cannot write to it, or a classic PAT lacks the `workflow` scope, the run stops in the first step and names the fix. The copy includes `.github/workflows`, so the token needs **Workflows: Read & write** too.
- **Auto-creating a new repo:** GitHub Fine-grained PATs can push to any existing repo, **but cannot create new personal-account repositories**. Either create an empty repo in GitHub first, or use a Classic PAT (`repo` + `workflow`) in `DEV_REPO_PUSH_TOKEN` if you want it created automatically.

### AI Studio (1/2) & (2/2) — *Work in AI Studio Without Hitting the 1,000-File Limit*
- **Step 1 (`ai-studio-1-launch-dev-repo.yml`):** Leave `dry_run` checked first to verify the file count (< 1,000) and build. Uncheck `dry_run` to push the slim snapshot to your AI Studio dev repo (`dev_repo` or `AI_STUDIO_DEV_REPO`). It also writes `.ai-studio-slim-meta.json` into the dev repo; **Step 2 with `anchor: snapshot`** reads that file.
- **A live Step 1 run needs a writable dev repo.** It never creates a repo, and it stops in its first check with the fix text if the repo is missing, the token cannot read it, or the token can read but not write. Set repository variable `AI_STUDIO_DEV_REPO` and secret `DEV_REPO_PUSH_TOKEN` with **Contents: Read and write**. A dry run needs neither.
- **Step 2 (`ai-studio-2-sync-back-pr.yml`):** After editing in AI Studio, run this workflow to copy only your changed runtime files (`src/`, `public/`, `index.html`, etc.) back into a Pull Request on `main` — leaving tests, docs, scripts, and native wrappers untouched.
- **Step 2 needs one dev repo set up first.** It now stops in its first check and prints the fix if either item is missing:
  1. **The dev repo name** — repository variable `AI_STUDIO_DEV_REPO`, or type the name in the `dev_repo` box.
  2. **Secret `DEV_REPO_PUSH_TOKEN`** — a fine-grained token with **Contents: Read and write** on that dev repo. No other token can read it.
- **Step 2 needs no write check:** it only reads the dev repo; it pushes the PR branch inside this repo with `GITHUB_TOKEN`, so the dev-repo write-access and workflow-scope preflight does not apply.
- **Which `anchor` to pick:** `latest` needs only the dev repo and an existing `dev_branch` (`main` is usual). `snapshot` also needs `.ai-studio-slim-meta.json` in the dev repo (Step 1 writes it); without it the run warns and starts at the `main` tip instead of failing.

### Deploy to GitHub Pages (`deploy-pages.yml`) — *Publish the Live Website*
- **Manual only:** Never runs automatically on push. Only press **Actions → Deploy to GitHub Pages → Run workflow** (usually from the `release` branch after promoting `main` to `release`).
- **One-time GitHub setup:** **Settings → Pages → Source: GitHub Actions**.
- **Important:** Intentionally uses **Bun** (do not switch to npm/Node).

### Build Android APK (`build-android-apk.yml`) & Release (`release.yml`)
- **To grab a test APK:** Open any green **Build Android APK** run → scroll to **Artifacts** → download `pedigree-debug-apk` or `pedigree-release-apk`.
- **To cut a full release:** See `AskKim/buffy` `HOW_TO_CREATE_A_RELEASE.md` and [How to Update the `release` Branch From `main`](../docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md).

### Export Codebase to Markdown (`export_repo_to_md.yml`) & Extract Archive (`unzip.yml`)
- **Export:** By default (`commit_to_repo: false`), ZIPs attach under **Artifacts** without cluttering git history. Tick `commit_to_repo` only if you want them committed (opens a PR when run on `main`).
- **Unzip:** By default (`dry_run: true`), lists the archive contents safely first. Uncheck `dry_run` when ready to unpack into `target_dir` (default `android-wrapper`).
