# AI Studio Secrets & Reusable Dev Repo Setup Guide (Resume File)

- **Purpose:** Pick up right where we left off on the 2-step AI Studio workflow set (`.github/workflows/ai-studio-1-launch-dev-repo.yml` and `.github/workflows/ai-studio-2-sync-back-pr.yml`) and walk the owner through creating the reusable dev repo + saving the two GitHub Actions secrets.
- **Trigger for future agent:** If the owner asks to "finish setting up AI Studio keys", "set up the AI Studio dev repo", or references this file, follow the interactive walkthrough below one step at a time, then delete this file via `git rm docs/plans/ai-studio-secrets-setup-guide.md` and land via `npm run land` once verified.

---

## Context Already Completed on `main`
- Collapsed the old 3-workflow AI Studio pipeline into 2 manual `workflow_dispatch` workflows:
  1. `AI Studio (1/2) — Build & Push Lean Dev Repo` (`.github/workflows/ai-studio-1-launch-dev-repo.yml`)
  2. `AI Studio (2/2) — Sync Dev Repo Changes Back (PR)` (`.github/workflows/ai-studio-2-sync-back-pr.yml`)
- Both workflows read `DEV_REPO_PUSH_TOKEN` and `AI_STUDIO_DEV_REPO` from **GitHub Actions Secrets** (`${{ secrets.* }}`) so neither the token nor a private dev repo's name ever sits in the public repository.

---

## Interactive Walkthrough for the Owner (Step-by-Step)

### Step 1 — Create (or pick) one reusable dev repository
- On GitHub (or via `create_github_repository` if the owner asks you to create it for them), create/pick **one** empty reusable repository under `AskKim` (for example `AskKim/Pedigree-AIStudio`, private or public).
- Nothing needs to be pushed to it manually; Workflow 1/2 will initialize and force-push the lean `<1,000`-file snapshot to its `main` branch.

### Step 2 — Mint a single-repo Fine-Grained PAT
Guide the owner on GitHub:
1. Profile menu (top-right) → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Name: `pedigree-ai-studio-dev-push` (or similar); Expiration: 90 days or 1 year.
3. **Repository access:** **Only select repositories** → select **only** the reusable dev repo from Step 1 (no access to `AskKim/Pedigree`, no account-wide delete/admin permissions).
4. **Permissions → Repository permissions → Contents:** **Read and write**.
5. Generate and copy the token (never paste it into chat!).

### Step 3 — Save the two Secrets in the main repository
Guide the owner in `AskKim/Pedigree` (or the active home repo):
1. **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.
2. Create secret **`DEV_REPO_PUSH_TOKEN`** = the Fine-Grained PAT from Step 2.
3. Create secret **`AI_STUDIO_DEV_REPO`** = the reusable dev repo name (e.g., `Pedigree-AIStudio` or `AskKim/Pedigree-AIStudio`).

### Step 4 — Smoke-test & Clean Up
1. Have the owner click **Actions → AI Studio (1/2) — Build & Push Lean Dev Repo → Run workflow** (leaving inputs blank so it uses `AI_STUDIO_DEV_REPO`).
2. Confirm it finishes green (< 1,000 files pushed) and imports cleanly into AI Studio.
3. Once confirmed, delete this guide file (`git rm docs/plans/ai-studio-secrets-setup-guide.md`), run `npm run verify:gates`, and land via `npm run land`.
