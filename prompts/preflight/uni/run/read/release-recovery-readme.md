# Release Recovery Readme

**Step prompt:** `prompts/preflight/uni/run/release-recovery.md` · **Track:** release · **Runs in:** Anti-Gravity or Freebuff

## Part 1: Plain-English Guide

Before you publish a release, this step answers one question: **how would we undo this?**

It looks at what is live right now — the last successful website deploy, the last APK anyone installed, the last tag — and writes down each one with the command that read it. Then it writes the way back: revert the site commit and let it republish, or unpublish it; ship a new patch tag instead of moving the old one, because a published tag cannot be moved; and install a new APK with a higher build number instead of replacing the old file.

It publishes nothing, deletes nothing, and presses no buttons. The buttons that could publish, unpublish or delete a release belong to the owner, and this step lists them with the two owner checks it queues: `HUM-12` (the anchors are right) and `HUM-13` (the recovery route is rehearsed or accepted).

If it prints `ready=no`, that is not a crash: it means one of the three ways back is missing, and the decision to publish anyway is yours.

## Part 2: Technical Reference

- **Read-only plan.** One write only: `prompts/preflight/uni/reports/release-recovery.md`. No workflow, tag, version file, changelog or `release` branch is touched; the step never dispatches a workflow or unpublishes a site.
- **Anchors are measured, not recalled:** the previous site SHA comes from the Pages workflow's last successful run (or `HUMAN-ONLY` with the Actions page), the previous version from `git show <sha>:public/version.json`, the previous APK from `gradle.properties` at that SHA, and the last tag from `git tag --sort=-v:refname`.
- **Routes are forward-only where the platform is:** tags are immutable by ruleset, so a "fix" is a new patch (`versionCode` + 1, new `changelogs/<n>.txt`), never a moved tag. The site route is a revert plus republish, or an owner unpublish; the APK route is a new artefact with a higher `versionCode` signed by the recorded certificate.
- **Hotfix plan:** branch from the last good tag or from `dev_branch`, name the base SHA, and require `release-check-p1`/`p2` on the hotfix commit before its tag is dispatched.
- **Not a human gate:** it never blocks the tail. Its owner actions are listed in the report and mirrored by the `HUM-12`/`HUM-13` rows that `release-plan` declares.
- **Exit:** `OK [release-recovery] anchors=<n> routes=<n> ready=<yes|no>`, or `STEP_BLOCKED` with only the step's own report reverted.
