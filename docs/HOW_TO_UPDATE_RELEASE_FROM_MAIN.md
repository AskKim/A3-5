# How to Update the `release` Branch From `main` (and Redeploy GitHub Pages)

In this repository:
- **`main`** is where new features, fixes, and workflows live. A push to `main` publishes nothing in this tree or in `AskKim/Pedigree`'s `main` copy. On `AskKim/Pedigree`'s `release` copy, a push to `main` also starts the live deploy. AI Studio can only write code there, so `main` is always mid-change.
- **`release`** is the stable production branch. The three copies of `deploy-pages.yml` behave differently:
  - **This tree (`AskKim/A3-5`):** its `main` copy has no `push` trigger. A Merge Train drain or a **Run workflow** press publishes the preview, and a push to `release` here publishes nothing until **Run workflow** is pressed.
  - **`AskKim/Pedigree`, `main`:** only a **Run workflow** press publishes the live site.
  - **`AskKim/Pedigree`, `release`:** a push to `main` or `release` publishes the live site with no press, and a **Run workflow** press also starts it. Promoting to `release` here is what publishes.
  All three copies: [what publishes what](./DEPLOY_WHAT_PUBLISHES_WHAT.md).

> **Do This First If Needed:** If your current `release` branch holds an older milestone you want to preserve (like Alpha.1), follow `AskKim/buffy` `HOW_TO_CREATE_A_RELEASE.md` (**Path 1**) *before* updating `release` from `main`. That saves a permanent snapshot first.

## PART 1 — FOR HUMANS

This page walks you through copying the finished work on `main` onto the stable `release` branch and
then publishing it to the live site. On `AskKim/Pedigree`'s `release` copy, merging or pushing to
`release` starts the publish with no press. In this tree's (`AskKim/A3-5`) copy, a push publishes
nothing; you must press **Run workflow** (Method 2). The live repo keeps `main` and `release`
Kim-only, which is why its push copy stays a person's step
([what publishes what](./DEPLOY_WHAT_PUBLISHES_WHAT.md)). The steps below need no terminal.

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
6. **Publish it and wait for the run** (on `AskKim/Pedigree`'s `release` copy, the merge is a push to `release` and starts the deploy by itself):
   - Click the **Actions** tab and open the **Deploy to GitHub Pages** (`deploy-pages.yml`) run that the merge started.
   - Wait until the run turns green, then open it to see the live `github.io` website link.
   - If no run started, or you are publishing from this tree's copy where a push publishes nothing, choose **Deploy to GitHub Pages** in the left sidebar, click **Run workflow** on the right, pick the `release` branch, and press the green **Run workflow** button.
   - If you forget to check, the merge is done and the live site simply serves the previous build — no error, no red run, just an older site.

---

## Method 2: Publish GitHub Pages by hand

Use this when you publish from this tree's copy, or when you need to start a deploy by hand on
`AskKim/Pedigree`'s `main` or `release` copy. A push to `release` in `AskKim/Pedigree` already
publishes by itself, so no press is needed there:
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
In this tree's copy, pushing `release` publishes nothing by itself — press **Run workflow** afterwards (Method 2). In `AskKim/Pedigree`'s `release` copy, that push starts the deploy by itself; wait for the run.

---

## Verifying Your Live PWA Updated
1. Make sure a run started and wait until it shows a green checkmark. In `AskKim/Pedigree`, a push to `release` starts it; in this tree's copy, press **Actions → Deploy to GitHub Pages → Run workflow** (a push starts no run of this tree's copy).
2. Open your GitHub Pages URL.
3. Because this app is an offline-first PWA, your browser may show the previous cached version for a moment until the Service Worker updates — accept the in-app update prompt or do a hard refresh (`Ctrl+Shift+R` / `Cmd+Shift+R`).

## PART 2 — FOR AI / DEVELOPERS

- This tree's `deploy-pages.yml` is `workflow_dispatch`-only (plus the one `workflow_call` from the
  Merge Train) and Bun-only; `npm run verify:pages-publication` fails if a push trigger or another
  toolchain returns here. It reads this copy only, and the live repo's `release` copy also runs on a
  push — [what publishes what](./DEPLOY_WHAT_PUBLISHES_WHAT.md).
- Pages serves the `release` branch. In this tree's copy, promoting `main` changes nothing until
  **Run workflow** is pressed. In `AskKim/Pedigree`'s `release` copy, a push to `release` starts
  the deploy by itself.
- The subpath build must pass `npm run verify:site-identity -- --base="/<repo-name>/"`; the same gate
  runs inside the workflow under Bun.
- `npm run verify:versions` is the cross-file version check; it must be green before the tag exists.
