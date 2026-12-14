# How to Update the `release` Branch From `main` (and Redeploy GitHub Pages)

In this repository:
- **`main`** is where new features, fixes, and workflows live. A push to it never publishes anything: AI Studio can only write code there, so it is always mid-change.
- **`release`** is the stable production branch. In the copy of `deploy-pages.yml` that sits on this branch, a push publishes nothing — that copy has no `push` trigger at all. The copy on the live repo's `release` branch is a different file, and it starts on a push to `main` or `release`. Promoting to `release` is step one; step two is pressing **Run workflow**, and that press is what publishes. All three copies: [what publishes what](./DEPLOY_WHAT_PUBLISHES_WHAT.md).

> **Do This First If Needed:** If your current `release` branch holds an older milestone you want to preserve (like Alpha.1), follow [How to Create a GitHub Release](./HOW_TO_CREATE_A_RELEASE.md) (**Path 1**) *before* updating `release` from `main`. That saves a permanent snapshot first.

## PART 1 — FOR HUMANS

This page walks you through copying the finished work on `main` onto the stable `release` branch and
then publishing it to the live site. With this tree's copy nothing publishes by itself: promoting the
branch is step one, and pressing **Run workflow** is step two. The live repo's `release` copy does
start on a push, which is why its `main` and `release` stay Kim-only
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
6. **Publish it by hand** (the merge alone deploys nothing):
   - Click the **Actions** tab.
   - Choose **Deploy to GitHub Pages** (`deploy-pages.yml`) in the left sidebar, then **Run workflow** on the right, pick the `release` branch, and press the green **Run workflow** button.
   - Once the run turns green, open it to see the live `github.io` website link.
   - If you forget this step, the merge is done and the live site simply serves the previous build — no error, no red run, just an older site.

---

## Method 2: Publish GitHub Pages (the only publish path)

This is not just a retrigger — it is how the live site is published. Use it after a `release` promotion, and after any commit you want live:
1. Go to **Actions** → **Deploy to GitHub Pages**.
2. Click **Run workflow** on the right.
3. Choose `release` and click **Run workflow**. Don't pick `main`: it publishes whatever development state AI Studio last left there to the live URL.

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
Pushing `release` publishes nothing by itself — press **Run workflow** afterwards (Method 2).

---

## Verifying Your Live PWA Updated
1. Make sure you actually started a run (**Actions → Deploy to GitHub Pages → Run workflow**) and wait until it shows a green checkmark; a push to `release` starts no run of this tree's copy (the live repo's `release` copy does start one).
2. Open your GitHub Pages URL.
3. Because this app is an offline-first PWA, your browser may show the previous cached version for a moment until the Service Worker updates — accept the in-app update prompt or do a hard refresh (`Ctrl+Shift+R` / `Cmd+Shift+R`).

## PART 2 — FOR AI / DEVELOPERS

- This tree's `deploy-pages.yml` is `workflow_dispatch`-only (plus the one `workflow_call` from the
  Merge Train) and Bun-only; `npm run verify:pages-publication` fails if a push trigger or another
  toolchain returns here. It reads this copy only, and the live repo's `release` copy also runs on a
  push — [what publishes what](./DEPLOY_WHAT_PUBLISHES_WHAT.md).
- Pages serves the `release` branch. Promoting `main` changes nothing until **Run workflow** is
  pressed.
- The subpath build must pass `npm run verify:site-identity -- --base="/<repo-name>/"`; the same gate
  runs inside the workflow under Bun.
- `npm run verify:versions` is the cross-file version check; it must be green before the tag exists.
