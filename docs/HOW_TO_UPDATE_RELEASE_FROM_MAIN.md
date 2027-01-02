# How to Update the `release` Branch From `main` (and Redeploy GitHub Pages)

In this repository:
- **`main`** is where new features, fixes, and workflows live. A push to `main` publishes nothing in this tree or in `AskKim/Pedigree`'s `main` and `release` copies: the live copies have no `push` trigger and only a manual **Run workflow** press starts them. AI Studio can only write code there, so `main` is always mid-change.
- **`release`** is the stable production branch. The three copies of `deploy-pages.yml` behave differently:
  - **This tree (`AskKim/A3-5`):** its `main` copy has no `push` trigger. A Merge Train drain or a **Run workflow** press publishes the preview, and a push to `release` here publishes nothing until **Run workflow** is pressed.
  - **`AskKim/Pedigree`, `main`:** only a **Run workflow** press publishes the live site; its guard script fails other events.
  - **`AskKim/Pedigree`, `release`:** only a **Run workflow** press publishes the live site; its guard script fails other events, and the old push path is gone. Promoting to `release` then pressing **Run workflow** publishes. Live `release` is at `a06c63c7`, tagged `v0.1.0-alpha.3`; the last live deploy run is **51605526484** (2026-12-24).
  All three copies share the CI wait step and are described in [what publishes what](./DEPLOY_WHAT_PUBLISHES_WHAT.md).

> **Do This First If Needed:** If your current `release` branch holds an older milestone you want to preserve (like Alpha.1), follow `AskKim/buffy` `HOW_TO_CREATE_A_RELEASE.md` (**Path 1**) *before* updating `release` from `main`. That saves a permanent snapshot first.

## PART 1 — FOR HUMANS

This page walks you through copying the finished work on `main` onto the stable `release` branch and
then publishing it to the live site. In this tree's (`AskKim/A3-5`) copy and in both live copies,
a push publishes nothing; after promotion you must press **Run workflow** (Method 2). In
`AskKim/Pedigree` only a manual `workflow_dispatch` press is allowed; the guard script fails other
events, and the live copies share the CI wait step, so a deploy run waits for CI on the exact commit
and fails if CI is red or missing. The live repo keeps `main` and `release` Kim-only, which is why
its deploy stays a person's step ([what publishes what](./DEPLOY_WHAT_PUBLISHES_WHAT.md)). The steps
below need no terminal.

---

## Method 1: Update `release` From `main` on GitHub (Recommended — No Terminal Needed)

1. Open your repository on GitHub (`AskKim/Pedigree`).
2. Click the **Pull requests** tab near the top, then click **New pull request**.
3. Set the two branch dropdowns carefully (**direction matters!**):
   - **base:** `release` *(the destination branch you want to update)*
   - **compare:** `main` *(the source branch with your latest code)*
   - Reading left-to-right, the arrow should look like: **`base: release` ← `compare: main`**.
4. Check the status message:
   - If it says **`Able to merge`** (green): click **Create pull request**.
   - Give it a simple title like `Update release from main`, then click **Create pull request**.
5. Scroll down and click **Merge pull request** → **Confirm merge**.
6. **Publish it and wait for the run** (a merge to `release` is a push, and the live repo's `release` copy has no `push` trigger and carries the guard script, so the merge starts no deploy):
   - Click the **Actions** tab, choose **Deploy to GitHub Pages** in the left sidebar, click **Run workflow** on the right, pick the `release` branch, and press the green **Run workflow** button.
   - The run first waits for CI on the exact commit. Wait until the run turns green, then open it to see the live `github.io` website link.
   - If the run is red, read which step failed: a red or missing CI run fails the deploy, and any event other than a manual **Run workflow** press fails the guard.
   - If you forget to check, the merge is done and the live site simply serves the previous build — no error, no red run, just an older site.

---

## Method 2: Publish GitHub Pages by hand

Use this to publish from this tree's copy, or after promotion in `AskKim/Pedigree`: both live copies
have no `push` trigger and only a manual **Run workflow** press is allowed there; other events fail
the guard script.
1. Go to **Actions** → **Deploy to GitHub Pages**.
2. Click **Run workflow** on the right.
3. Choose `release` and click **Run workflow**. Don't pick `main` in `AskKim/Pedigree`: it publishes whatever development state AI Studio last left there to the live URL.

*(One-time check: under GitHub **Settings → Pages**, make sure **Source** is set to **GitHub Actions**.)*

---

## What If GitHub Says "Can't Automatically Merge" (Merge Conflicts)?

If `release` had edits that differ from `main`, GitHub may say there are merge conflicts. You have two easy options:

### Option A: Resolve in GitHub's Web Editor
1. Still create the Pull Request (`base: release` ← `compare: main`).
2. Click the **Resolve conflicts** button on the Pull Request.
3. For each marked section (`<<<<<<< release` ... `=======` ... `>>>>>>> main`), keep the `main` version and remove the `<<<<<<<`, `=======`, `>>>>>>>` marker lines.
4. Click **Mark as resolved** → **Commit merge**, then finish merging the Pull Request.

### Option B: Make `release` an Exact Copy of `main` (Using Local Git Terminal)
Only do this **after** saving any older release milestone as a GitHub Release/tag first, because this replaces `release` with an exact copy of `main`:
```bash
git fetch origin
git checkout release
git reset --hard origin/main
git push --force-with-lease origin release
```
In this tree's copy and in `AskKim/Pedigree`'s `release` copy, pushing `release` publishes nothing by itself — press **Run workflow** afterwards (Method 2).

---

## Verifying Your Live PWA Updated
1. Press **Actions → Deploy to GitHub Pages → Run workflow** in this tree's copy or in `AskKim/Pedigree` (the live copies have no `push` trigger, so a push starts no run in either copy), then wait until the run shows a green checkmark. The run first waits for CI on the exact commit and fails if CI is red or missing.
2. Open your GitHub Pages URL.
3. Because this app is an offline-first PWA, your browser may show the previous cached version for a moment until the Service Worker updates — accept the in-app update prompt or do a hard refresh (`Ctrl+Shift+R` / `Cmd+Shift+R`).

## PART 2 — FOR AI / DEVELOPERS

- This tree's `deploy-pages.yml` is `workflow_dispatch`-only (plus the one `workflow_call` from the
  Merge Train) and Bun-only; `npm run verify:pages-publication` fails if a push trigger or another
  toolchain returns here. It reads this copy only. The live repo's `main` and `release` copies also
  have no push trigger and carry the guard script, which allows only a manual `workflow_dispatch`
  press there and fails other events; all three copies share the CI wait step —
  [what publishes what](./DEPLOY_WHAT_PUBLISHES_WHAT.md).
- Pages serves the `release` branch. In this tree's copy and in both live copies, promoting `main`
  changes nothing until **Run workflow** is pressed. Live `release` is at `a06c63c7`, tagged
  `v0.1.0-alpha.3`; the last live deploy run is 51605526484 (2026-12-24).
- The subpath build must pass `npm run verify:site-identity -- --base="/<repo-name>/"`; the same gate
  runs inside the workflow under Bun.
- `npm run verify:versions` is the cross-file version check; it must be green before the tag exists.
