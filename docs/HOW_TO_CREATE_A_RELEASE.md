# How to Create a GitHub Release (Now & After Updating)

## PART 1 — FOR HUMANS

Releases here are always a manual press: you open **Actions → Release PWA & Android Bundle → Run
workflow**, and that press is the only thing that builds, verifies and creates the tag and Release.
There are two paths below. Use **Path 1** when the branch you want to freeze does not yet have the
newest release workflow; use **Path 2** after that branch has been updated from `main`.

> **Golden Rule:** You do **not** need to rename your `release` branch to create a release.
> - A **branch** (like `main` or `release`) is a moving line of work.
> - A **tag / GitHub Release** (like `v0.1.0-alpha.1`) is a permanent frozen snapshot of a branch at one moment in time. Even after you update the `release` branch later, your saved release stays frozen forever under **Releases**.

> **Owner decision (2026-12-01): every release is a manual dispatch.** Nothing publishes a release by itself. You open **Actions → Release PWA & Android Bundle → Run workflow**, and that press is the only thing that builds, verifies and — when you tick the box — creates the tag and the GitHub Release. **Never push a `v*.*.*` tag:** `release.yml` still listens for tag pushes, so a pushed tag is the one path that starts a release without your press. Use **Option A** below. The trigger itself stays — owner decision 2026-12-01: the workflows are left exactly as they are, so this warning is the safeguard rather than a pending edit.

> **There is no in-place upgrade path from Alpha 1 or Alpha 2 to Alpha 3.** No tag exists for either
> alpha, so no published build can be installed and moved forward, and the app's own gate refuses a
> direct swap: `public/version.json` ships `schemaVersion: 6` with `minDirectUpgradeSchema: 4`, so an
> install below schema v4 is routed to the safe-harbor reset (verified backup → clear cached shell →
> re-import) and any jump of two or more schema versions demands a SHA-256 verified pre-upgrade backup
> first (`src/domain/upgradeGate.ts`). The supported path is: export a verified backup, install Alpha 3
> clean, re-import. Never describe Alpha 3 as an in-place upgrade from Alpha 1 or Alpha 2 in release
> notes, a store listing or a support reply — this is a property of the release history, not a defect
> waiting on a fix.

---

### Path 1: Creating a Release RIGHT NOW (Before Updating an Older Branch)

Use this method when the branch you want to freeze (for example, an older `release` branch holding Alpha.1) does **not** yet have the newer `.github/workflows/release.yml` workflow file on it.

1. Open your repository on GitHub (`AskKim/Pedigree`).
2. On the right-hand sidebar, click **Releases** (or go to the **Releases** tab), then click **Draft a new release**.
3. Click **Choose a tag**.
4. Type the version name — for example: **`v0.1.0-alpha.1`** — and click **Create new tag: v0.1.0-alpha.1 on publish**.
5. Right next to the tag box, click **Target** and change it from `main` to **`release`** *(or whichever branch you want to snapshot)*.
   - *Double-check this dropdown!* Setting **Target** to `release` ensures GitHub snapshots the `release` branch, not `main`.
6. Enter a **Release title** (for example: `The Free Pedigree Project v0.1.0-alpha.1`).
7. *(Optional)* Click **Generate release notes** to auto-fill a list of changes, or write a short note of your own.
8. If this is an alpha, beta, or test version, check **Set as a pre-release** near the bottom.
9. Click the green **Publish release** button.

Your Alpha.1 version is now permanently saved on GitHub's **Releases** page with downloadable source `.zip` / `.tar.gz` archives!

---

### Path 2: Creating a Release AFTER Updating (Automated Workflow Method)

Once a branch has `.github/workflows/release.yml` (which `main` already has, and `release` will have after you update it from `main`), pressing **Run workflow** makes GitHub Actions verify cross-file version alignment, run tests/lint/builds, package **both** the PWA `.zip` + `.sha256` and the thin Android WebView `.apk` + `.sha256` files, and — when you tick **Also create an official GitHub Release & tag** — create the tag and publish everything together on the GitHub Release. Nothing happens until that press.

### Option A: One-Click Release From Any Branch (Recommended — No Terminal Needed)
1. Open your repository on GitHub and click the **Actions** tab.
2. In the left sidebar, click **Release PWA & Android Bundle**.
3. On the right, click **Run workflow**.
4. Fill out the form:
   - **Use workflow from:** Pick the branch you want to release (for example `main` or `release`).
   - **Version tag/label:** Enter a new version starting with `v` (for example `v0.1.0-alpha.2` or `v0.2.0`).
   - **Also create an official GitHub Release & tag on the selected branch:** Check this box (`true`).
   - **Mark the GitHub Release as a pre-release:** Keep checked for `-alpha`, `-beta`, or `-rc` versions; uncheck for full stable releases.
5. Click the green **Run workflow** button.
6. Wait for the green checkmark (~3–5 minutes including Android APK packaging). Your new release and built PWA `.zip`, Android `.apk` files, and `.sha256` checksums will appear automatically under **Releases** (and under **Artifacts** on the workflow run).

### Option B: Test-Build a Release Bundle Without Publishing Yet
Follow Option A, but **leave "Also create an official GitHub Release & tag" unchecked**. GitHub will still run all tests, verify version sync, build the PWA `.zip` + Android `.apk` + `.sha256` files, and attach them under **Artifacts** on the workflow run page so you can download and test them first.

### Option C: Don't push a tag (retired)
This guide used to offer `git tag v0.2.0 && git push origin v0.2.0`. That is retired: `release.yml` still triggers on a `v*.*.*` tag push, so a pushed tag starts a release run with none of the form's inputs and without your press — the opposite of a manual release. Use **Option A**. If a tag was pushed by mistake, delete it with `git push origin :refs/tags/v0.2.0` and cancel the run it started.

---

### Quick Troubleshooting
- **"Tag already exists" error:** Every GitHub Release needs a unique version number. Bump the last number (for example `v0.1.0-alpha.1` → `v0.1.0-alpha.2`).
- **"Release PWA Bundle doesn't appear or skips my inputs on an older branch":** That older branch hasn't received the updated `release.yml` file yet. Use **Path 1** above for that branch, or update it from `main` first.

## PART 2 — FOR AI / DEVELOPERS

- `release.yml` is the only job that builds both bundles and creates the Release. It is
  `workflow_dispatch`-only but still listens for `v*.*.*` tag pushes, so a pushed tag is the one path
  that starts a release without the form — never push one.
- The dispatch gate runs `npm run verify:versions` and prints the open owner rows from
  `src/domain/humanAttentionRegister.ts` (`npm run owner:queue`) into the run summary. It never stops
  for an open row: the queue is a record, not a gate, so the run builds anyway. `allow_unacked` is a deprecated input kept only so
  older dispatch links still work.
- Artifacts are the PWA `.zip`, the debug/release `.apk` and their `.sha256` files; a release run
  attaches them to the Release it creates.
- Publishing the site is separate: `deploy-pages.yml` serves the `release` branch and is
  `workflow_dispatch`-only, so a tag or a Release never publishes the site.
