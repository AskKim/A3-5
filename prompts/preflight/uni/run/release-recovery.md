# Release Recovery: Rollback Anchors, Hotfix And Backport

**Last Updated:** December 2, 2026 **Execution & Standalone Mode:** release track, step 5 of 6 (Anti-Gravity / local CLI) \[REUSABLE\] in `pf-release-uni.md`; runnable standalone.

- **Step ID:** release-recovery
- **Track & Lifecycle:** release track (antigravity / freebuff) \[REUSABLE\]; it is a **read-only plan**, and it is deliberately **not** a human gate: it computes the way back and lists the irreversible actions for the owner instead of blocking the cut
- **Allowed Diff Scope:** none — this step writes only `prompts/preflight/uni/reports/release-recovery.md`; it never edits a workflow, a tag, `public/version.json`, `package.json`, `CHANGELOG.md` or `release`
- **Companion Readme:** `prompts/preflight/uni/run/read/release-recovery-readme.md`
- **Log Entry:** `{ "step_id": "release-recovery", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "antigravity", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": ["prompts/preflight/uni/reports/release-recovery.md"] }`
- **Purpose:** Before anything is published, prove there is still a way back: name the last good site commit, the last shipped APK, the last tag, and the exact patch that would replace them — because after the publish the tag is immutable and the site is live.

> **Part 1 — For A Human (plain English):** This is the "how would we undo this?" step. Before you publish, it works out what is live right now, what the previous good version was, and exactly how you would put that version back or ship a fix instead. It changes nothing and publishes nothing; it writes one short plan and hands you the buttons only you can press. *Repeats:* every release, right before the final go/no-go. *Runs in:* Anti-Gravity or Freebuff (Phase B).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.

## 1. Read-Only Lock

- **Never** publish, unpublish, dispatch a workflow, delete or move a tag, delete a release or its assets, force-push, or write to `release`. Every one of those is an owner action in §5.
- The only permitted write is `prompts/preflight/uni/reports/release-recovery.md`. No source, workflow, changelog or version file is touched.
- `git status -s` must be clean apart from this step's report before you start; unrelated uncommitted work is a hard stop, not something to plan around.
- Commit the report in this step's own commit and list it in `touched_files`, or the next step's dirty-tree guard halts.

## 2. Derive The Anchors (Measure, Never Recall)

Record every anchor with the command that produced it; an anchor you did not read is `UNVERIFIED`.

- **Live site commit:** the last successful run of the Pages workflow before this branch — `gh run list --workflow=deploy-pages.yml --limit 5 --json conclusion,headSha,createdAt` with `GH_TOKEN`, or `HUMAN-ONLY (no token / private repository)` with the exact Actions page to open. Read the conclusion, not just the newest run.
- **Previous version:** `git show <live-sha>:public/version.json` — record `appVersion`, `schemaVersion` and `minDirectUpgradeSchema` as three separate values.
- **Previous APK:** `git show <live-sha>:android-wrapper/wrapper.properties` for `pedigree.wrapper.versionCode`/`versionName`, and the release asset name if a release exists (`gh release view <tag> --json assets`).
- **Last tag:** `git tag --sort=-v:refname | head -3` and `git describe --tags --abbrev=0`; the tag is immutable (`HUM-8`), so a published tag is an anchor, never something to move.
- **This commit:** `git rev-parse HEAD` and the version this release intends to publish (`package.json` `version`).

## 3. Prove The Three Routes Without Taking Them

For each route, write the exact sequence and who can run it. A route with no sequence is `ROLLBACK-READY: no`.

1. **Site.** Either revert the offending commit on `dev_branch` and let the Pages workflow republish, or re-run the Pages workflow at the last good revision from the Actions UI (owner). Note that GitHub Pages serves the newest successful deployment, so a revert is a *new* deployment and costs one pipeline. If the site is unpublished instead (Sites panel → Unpublish), say that serving stops within about 30 seconds and the URL keeps the deployment, and that only the owner can unpublish.
2. **Tag and release.** Never delete or move `v<version>`: the tag rule blocks it, and `release.yml` triggers on tag pushes. The route back is forward: the next patch version (`versionCode` + 1, new `changelogs/<n>.txt`) with a new tag from the dispatch. Name that next version and the file the bump would touch.
3. **APK.** The asset on the release cannot be replaced in place without the owner; the route is a new artefact with a higher `versionCode`. Confirm the recorded certificate fingerprint from the security baseline still matches the signing key, or the update is not installable over the shipped app.

## 4. Hotfix And Backport Plan

- Choose the base: the last good tag when `main` has moved past it and the fix is small, otherwise `dev_branch`. Name the base commit SHA, never a branch name alone.
- State the branch (`hotfix/<version>` or the release branch), the files the fix would change, the patch bump (`package.json`, `public/version.json`, `CURRENT_APP_VERSION`, `android-wrapper/wrapper.properties`, `build.gradle.kts`, the new changelog file) and that `release-check-p1`/`p2` must run on the hotfix commit before its tag is dispatched.
- A backport that rewrites a published tag is not a plan; a revert plus a new patch is. Say so explicitly when the only "fix" you can see is a rewrite.

## 5. Owner Actions (Listed, Never Performed)

Write these into the report and reference the row already open in `src/domain/humanAttentionRegister.ts`: `release-recovery-accepted` (HUM-13: unpublish/revert path, next patch number, signing certificate). HUM-12 (are the anchors real) was closed on 2026-12-10 because the anchors it asked about were measured and found real. Do not sign them on the owner's behalf — the rows are hand-authored and gated, and `release-plan` only points at them.

## 6. Report And Exit Contract

- Write `prompts/preflight/uni/reports/release-recovery.md` (cap 50 lines):

```
# Release Recovery Plan | <ISO-8601 UTC> | <runner> | <branch>@<sha>
ANCHORS: site=<sha|UNVERIFIED> version=<appVersion> schema=<n> apk=<versionCode> tag=<vX.Y.Z|none>
ROUTES: site=<sequence|none> tag=<forward-only: next=vX.Y.Z+n> apk=<versionCode+1>
HOTFIX: <branch> @ <base sha> | <files> | verify first
ROLLBACK-READY: <yes|no>
OWNER: HUM-13
```

- The report carries the required headings, each present even when empty: `## Verdict` (`PASS`, or `FLAG (flagged=<n> unresolved=<n>)` when a route is `no` or an anchor is `UNVERIFIED`; this step scores nothing), `## Inventory` (the block above), `## Unresolved` (one row per anchor or route that is `UNVERIFIED` or `no`, with the owner action; `None.` when everything is measured and ready), `## Files Changed` (the report itself, matching `touched_files`), and a closing `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` line repeating the `--severity` counts. A `ROLLBACK-READY: no` is at least HIGH, never zero.
- Every line names the command or the page it came from; a missing token or permission is `UNVERIFIED` with what would unblock it.
- Emit `OK [release-recovery] anchors=<n> routes=<n> ready=<yes|no> severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/release-recovery.md` or `STEP_BLOCKED [release-recovery]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.` The head of the release tail does not need this step to pass, but a `ready=no` publish is a decision for the owner, and the report must say so plainly.
