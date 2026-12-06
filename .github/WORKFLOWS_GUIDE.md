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
| `AI_STUDIO_DEV_REPO` *(optional var or secret)* | **AI Studio (1/2) & (2/2)** | Optional default dev repo name, e.g. `Pedigree-AIStudio`. |
| `MERGE_TRAIN_APP_ID` & `MERGE_TRAIN_APP_PRIVATE_KEY` | **Merge Train** | Your `askkim-merge-train` GitHub App ID and `.pem` private key (only needed in repos using `npm run land`). |
| `ANDROID_KEYSTORE_*` *(optional)* | **Build Android APK** & **Release** | `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` for Play Store signing (debug-signed automatically if omitted). |

> **Tip when rotating dev repos:** Save either `PEDIGREE_PROMOTE_TOKEN` or `DEV_REPO_PUSH_TOKEN` (Variables/Secrets work too) once in `AskKim/Pedigree`. After your initial move, you can trigger **Promote Main to Pedigree**, **Push Main to Dev Repo**, and **AI Studio (1/2)/(2/2)** from `AskKim/Pedigree` and type any dev repo name into the box — no need to re-enter secrets in every new dev repo.

---

## Quick Overview of All 16 Workflows

| Workflow Name (in GitHub Actions) | File | When It Runs | What It Does in Plain English |
| --- | --- | --- | --- |
| **CI** | `ci.yml` | Automatic on pushes (`main`/feature branches) & PRs | Runs every unit test, coverage floor, all repo gates, root + subpath builds, and mobile reflow checks. |
| **CI (Reusable Trial)** | `ci-reusable.yml` | PRs to `main`, or manual | Modular trial pipeline checking changed areas, bundle gzip budget, AGPL license, workflow lint, and round-trip tests. |
| **Merge Train (`queue-* -> main`)** | `land-queue.yml` | Automatic on `queue-*` push, 5-min poll, or manual | Safely merges `npm run land` branches onto `main` one by one and checks every gate (parks broken ones on `failed-*`). Skips polls cleanly if secrets aren't set. |
| **Repo Guardrails & Workflow Validation** | `guardrails.yml` | Automatic on pushes & PRs, or manual | Checks workflow syntax (`actionlint`), protected folders (`import/`, `export/`, `upload/`, `old/`), and React entrypoints. |
| **Preflight CI** | `preflight.yml` | Automatic on pushes & PRs, or manual | Validates the PreFlight checklists and release-readiness manifest. |
| **Build Android APK** | `build-android-apk.yml` | Push/PR to `main`, or manual | Runs all gates + builds the Android `.apk` files (debug and release) wrapping the web app. |
| **Deploy to GitHub Pages** | `deploy-pages.yml` | **Manual only** — press Run workflow | Runs Bun checks and publishes the live website on GitHub Pages (never automatic on push). |
| **Release PWA & Android Bundle** | `release.yml` | Manual dispatch (or `v*.*.*` tag push) | Verifies versions & PreFlight gates, packages the PWA `.zip` and `.apk` with SHA-256 checksums, and can publish a GitHub Release. |
| **Promote Main to Pedigree** | `promote-to-pedigree.yml` | **Manual only** | Copies `source_repo` `main` → `target_repo` `main` (or `PROMOTE_TARGET_REPO`; blank pulls `source_repo` into this repo), previewing diffs (`dry_run: true`) and creating backup branches (`create_backups: true`) by default. |
| **Push Main to Dev Repo** | `push-to-dev-repo.yml` | **Manual** or reusable (`workflow_call`) | Copies this repo's `main` to a Dev repo (auto-creating `<this-repo>-dev` if unassigned/missing; `dry_run: true` & `create_backup: true` defaults). |
| **AI Studio (1/2) — Build & Push Lean Dev Repo** | `ai-studio-1-launch-dev-repo.yml` | **Manual only** | Strips tests/docs/wrappers (<1,000 files), verifies TypeScript + build, and pushes a slim copy for AI Studio (`dry_run: true` default). |
| **AI Studio (2/2) — Sync Dev Repo Changes Back (PR)** | `ai-studio-2-sync-back-pr.yml` | **Manual only** | Pulls code edits from your AI Studio dev repo back into a Pull Request while keeping tests, docs, and wrappers safe. |
| **Repository Operations** | `repo-ops.yml` | Weekly (Sundays 02:00 UTC), or manual | Checks live site uptime (auto-detected Pages URL), doc links, build reproducibility, image sizes, expired artifacts, and security advisories. |
| **Security & Dependency Hygiene Audit** | `security-audit.yml` | Weekly (Mondays 06:00 UTC), dependency edits, or manual | Checks no keys/`.env` files were committed, verifies Android wrapper dependency policy, and runs `npm audit`. |
| **Export Codebase to Markdown** | `export_repo_to_md.yml` | **Manual only** | Splits code & docs into `<= 100 KB` Markdown parts and saves two flat ZIPs in Artifacts (commits via PR only if you check `commit_to_repo`). |
| **Extract Android Wrapper** | `unzip.yml` | **Manual only** | Previews (`dry_run: true`) or safely unpacks an uploaded `.zip` file into a folder (default `android-wrapper/`) and opens a PR on `main`. |

---

## Key Workflows Step by Step

### Promote Main to Pedigree (`promote-to-pedigree.yml`) — *Move Dev `main` into Live `main`*
- **Safe defaults:** `dry_run` starts **checked (`true`)** and `create_backups` starts **checked (`true`)**. Live branches (`release`, `gh-pages`, `live`) are always blocked. Needs only `PEDIGREE_PROMOTE_TOKEN` or `DEV_REPO_PUSH_TOKEN`.
- **Target/source flexibility:** Enter `target_repo` (e.g. `Pedigree`) when pushing from a dev repo, or set repository variable `PROMOTE_TARGET_REPO`; leave `target_repo` blank when running from a live repo and fill in `source_repo` (e.g. `A3-5`) to pull dev `main` in.
- **First preview:** Leave `dry_run` checked → click **Run workflow** → check the log/Summary to see the diff summary and verify your token works.
- **To replace the target `main`:** Run again with `dry_run` **unchecked**, leaving `create_backups` checked. It automatically saves timestamped `backup/pre-promote-...` branches on both the source and target repos before updating `main`.

### Push Main to Dev Repo (`push-to-dev-repo.yml`) — *Spin Up or Refresh a Dev Repo*
- **Safe defaults:** `dry_run` starts **checked (`true`)** and `create_backup` starts **checked (`true`)**. Target defaults to `DEV_REPO` secret, or `<this-repo>-dev` if left blank.
- **First preview:** Leave `dry_run` checked → click **Run workflow** → check the summary to see whether the repo exists, whether it would be created (`private`/`public`), and the diff against `main`.
- **Auto-creating a new repo:** GitHub Fine-grained PATs can push to any existing repo, **but cannot create new personal-account repositories**. Either create an empty repo in GitHub first, or use a Classic PAT (`repo` + `workflow`) in `DEV_REPO_PUSH_TOKEN` if you want it created automatically.

### Deploy to GitHub Pages (`deploy-pages.yml`) — *Publish the Live Website*
- **Manual only:** Never runs automatically on push. Only press **Actions → Deploy to GitHub Pages → Run workflow** (usually from the `release` branch after promoting `main` to `release`).
- **One-time GitHub setup:** **Settings → Pages → Source: GitHub Actions**.
- **Important:** Intentionally uses **Bun** (do not switch to npm/Node).

### Build Android APK (`build-android-apk.yml`) & Release (`release.yml`)
- **To grab a test APK:** Open any green **Build Android APK** run → scroll to **Artifacts** → download `pedigree-debug-apk` or `pedigree-release-apk`.
- **To cut a full release:** See [How to Create a GitHub Release](../docs/HOW_TO_CREATE_A_RELEASE.md) and [How to Update the `release` Branch From `main`](../docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md).

### Export Codebase to Markdown (`export_repo_to_md.yml`) & Extract Archive (`unzip.yml`)
- **Export:** By default (`commit_to_repo: false`), ZIPs attach under **Artifacts** without cluttering git history. Tick `commit_to_repo` only if you want them committed (opens a PR when run on `main`).
- **Unzip:** By default (`dry_run: true`), lists the archive contents safely first. Uncheck `dry_run` when ready to unpack into `target_dir` (default `android-wrapper`).
