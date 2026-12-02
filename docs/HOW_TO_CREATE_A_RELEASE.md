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

### The PreFlight wart gate — the one thing that can stop a release

Before anything is built, the workflow runs **Refuse the release while a PreFlight wart is open**.
It reads `docs/handoff-state.json`, where every PreFlight step records how many findings it left
unresolved (`crit`, `high`, `med`, `low`, `info`) and which report it wrote. Three outcomes:

| What the run says | What it means | What to do |
| --- | --- | --- |
| `WART_GATE: PASS` | No critical/high finding is open, and every step reported counts and wrote its report. | Nothing — the release continues. |
| `WART_GATE: FAIL — critical or high findings are open.` | A step finished but left something serious open. | Read the run's **Summary** tab: the per-step table lists every count and the report to dig into. Fix them, re-run those steps, dispatch again. |
| `WART_GATE: UNKNOWN — … unknown is not zero.` | A step never reported counts, never ran for this branch/version, or declared a report it never wrote. | Run the sweep to the end (`pf-launcher-uni.md`), then dispatch again. |

A `—` in that table means **unknown**, never zero. That is the whole point of the gate: an
unmeasured step must not look clean.

**Where to look, without a terminal**

1. The run page → **Summary** tab. The whole wart table is copied there on every release run,
   including a run that passes or is overridden.
2. The run page → the failed step's log. Same table, plus one line naming the reason.
3. The repository file `prompts/preflight/uni/reports/final-report.md`, which the sweep writes.

**To fix it properly (preferred)**

1. Read the step's report — the table names it, for example `reports/security-check.md`.
2. Resolve the critical/high rows, or consciously re-classify them with the reason in that step's run.
3. Re-run the affected step, then dispatch the release again.

**To override it on the record**

1. Open the repository's **Actions** tab.
2. Click **Release PWA & Android Bundle** in the left-hand list.
3. Click **Run workflow** on the right.
4. Set **allow_warts** to **true**. Leave **allow_unacked** alone unless you also mean to skip the
   owner sign-off queue.
5. Click the green **Run workflow** button.

The run then prints `WART_GATE: overridden — allow_warts=true on this dispatch`, shows a yellow
warning annotation on the run page, and still puts the full table in the Summary tab — so the
findings you accepted are on the record. The override is per dispatch: the next release needs it
again unless the findings are gone.

**If GitHub shows you `release.yml` in an editor, you are in the Code tab.** Click **Actions**
instead: overriding never requires editing a file. Do not delete or comment out the gate step,
hand-edit `docs/handoff-state.json`, or change the numbers in a report. Those hide a finding; the
checkbox accepts it out loud, which is the difference between a decision and an accident.

---

### Quick Troubleshooting
- **"Tag already exists" error:** Every GitHub Release needs a unique version number. Bump the last number (for example `v0.1.0-alpha.1` → `v0.1.0-alpha.2`).
- **"Release PWA Bundle doesn't appear or skips my inputs on an older branch":** That older branch hasn't received the updated `release.yml` file yet. Use **Path 1** above for that branch, or update it from `main` first.

## PART 2 — FOR AI / DEVELOPERS

- `release.yml` is the only job that builds both bundles and creates the Release. It is
  `workflow_dispatch`-only but still listens for `v*.*.*` tag pushes, so a pushed tag is the one path
  that starts a release without the form — never push one.
- The dispatch gate runs `npm run verify:versions` and prints any open owner check from
  `docs/HUMAN_ACK.md`, stopping unless `allow_unacked` is ticked.
- The PreFlight wart gate runs `preflight-final-report.mjs --gate` before the build: exit 1 on an
  open critical/high finding, exit 2 when a step is unmeasured (no counts, no report on disk, or no
  entry for this branch/version), 0 otherwise. Counts come from each step's `severity` record in
  `docs/handoff-state.json`, never from report prose, and the report path comes only from the
  manifest's `report` field. `allow_warts` is the logged override; the table is written to
  `$GITHUB_STEP_SUMMARY` on every run.
- Artifacts are the PWA `.zip`, the debug/release `.apk` and their `.sha256` files; a release run
  attaches them to the Release it creates.
- Publishing the site is separate: `deploy-pages.yml` serves the `release` branch and is
  `workflow_dispatch`-only, so a tag or a Release never publishes the site.
