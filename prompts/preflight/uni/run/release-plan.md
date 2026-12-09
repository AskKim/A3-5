# Per-Release Plan, Cut And Sign-Off

**Last Updated:** November 28, 2026, 2:30 AM CST **Execution & Standalone Mode:** last of the five release steps (Anti-Gravity / local CLI) \[REUSABLE\] in `pf-release-uni.md`; runnable standalone.

- **Step ID:** release-plan
- **Track & Lifecycle:** release track, step 5 of 5 (antigravity / freebuff) \[REUSABLE\] (never retired by AGENT\_SKIP\_LINE)
- **Allowed Diff Scope:** `ROADMAP.md` (release section only), `CHANGELOG.md` (final wording only); everything else read-only
- **Companion Readme:** `prompts/preflight/uni/run/read/release-plan-readme.md`
- **Log Entry:** `{ "step_id": "release-plan", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "antigravity", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": [] }`
- **Purpose:** Turn every prior step's evidence into one ordered cut plan, then hand the irreversible parts to the human.

> **Part 1 — For A Human (plain English):** Turns everything the earlier steps proved into one ordered cut plan, then hands the irreversible parts - publishing, the live site, legal sign-off - to you. *Repeats:* every release. *Runs in:* Anti-Gravity or Freebuff; it ends in a sign-off only you can give.
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.


# 1\. Preconditions For The Cut

- Every earlier step is `completed` in `docs/handoff-state.json` for this branch, version, and `HEAD`; `last_error` is `null`; `verify` and `build` + `verify:chunks` are green on exactly this commit.
- `prompts/preflight/uni/reports/attribution-audit.md` exists and its `## Unresolved` section says `None.` When it names an entry, carry that entry into the sign-off rows below and do not cut until it is cleared — a `FLAG` from the attribution audit is not a pass.
- `prompts/preflight/uni/run/release-recovery.md` exists and states `ROLLBACK-READY: yes`, or says plainly why not.
- `npm run -s preflight:report -- --gate` exits 0: no critical or high finding is open and every step reported counts. Exit 1 (a critical or high is open) or exit 2 (a step reported no counts, or never ran) is named in the sign-off rows and holds the tag — unknown is not zero. Cutting with `ready=no` is the owner's call, and it belongs in the sign-off rows, not in a silent skip.
- `git status -s` is clean apart from files this run intentionally changed; no scratch files, no `/tmp` output, no `dist/` staged.

# 2\. The Cut Plan (agent-executable)

- Merge order comes from `prompts/preflight/uni/preflight.config.json`: the working branch merges into `dev_branch`, and only the owner promotes `dev_branch` into `release_branch` (the branch that serves the live site). Never push to `release_branch` unless the owner asked for "update release".
- Run `npm run -s pre-merge:check` before each merge of `origin/main` (`-- --no-fetch` when the fetch already ran). Exit 1 means the merge will conflict and exit 2 means the fetch is stale; a merge done first and checked after is the failure this command exists to catch. `npm run -s handoff:sync` at each top-level block boundary is the agent rule, not a substitute for this check.
- Tag name is exactly `v<package.json version>`; a tag that does not match the four version files fails `release.yml` by design. The tag comes from the owner's **Run workflow** press (`publish_github_release`), never from `git push`: `release.yml` also triggers on `v*.*.*` tag pushes, and a pushed tag would start a release nobody dispatched.
- Confirm the release notes body and pre-release flag before publishing; `release.yml` marks `-alpha`/`-beta`/`-rc` as pre-release automatically.

# 3\. Human-Only Sign-Off (list, never perform)

- Real-device install and smoke test (touch targets, offline reload in airplane mode, backup export/import, print/PDF output).
- GitHub About box, branch protection, and stale branch cleanup.
- Legal/licensing sign-off on `THIRD_PARTY_NOTICES.md`, and Search Console submission when the sitemap changed.
- Final go/no-go on publishing the GitHub Release and updating the live site.

These are listed here so the person sees them, and mirrored into `docs/HUMAN_ACK.md` from the block
below. Do not sign them off on someone's behalf: `preflight-log.mjs` records this step as
`awaiting_human`, and the release workflow prints every unticked row and builds anyway. Tick one with
`npm run human-ack -- sign <id> --note "<what you checked>"` to record that the check happened;
`allow_unacked` is a deprecated dispatch input kept only for older dispatch links.

<!-- HUMAN_ITEMS_START -->
- [ ] HUM-3 — Real-device install and smoke test: touch targets, offline reload in airplane mode, backup export/import, print/PDF output.
- [ ] HUM-4 — GitHub About box, branch protection rules, and stale branch cleanup.
- [ ] HUM-7 — Rulesets, strict only on the live repo: AskKim/Pedigree → "Main" (refs/heads/main) with Restrict deletions, Block force pushes, Require a pull request (1 approval) and Require status checks → "Test, Typecheck & Build", Bypass → Repository admin; Pedigree "Release" and all three AskKim/A3-5 rulesets keep deletion and force-push protection only, because GitHub Actions cannot be a bypass actor and dev chats must land directly. Done when the rulesets match that split.
- [ ] HUM-8 — v* tag rule: Settings → Rules → Rulesets → New ruleset → New tag ruleset → Target tags "v*" → Enforcement Active → tick "Restrict deletions" and "Block force pushes" → Create. Done when a published tag is never moved or deleted, which is what makes it immutable.
- [ ] HUM-9 — Dependabot in both repos: AskKim/A3-5 and AskKim/Pedigree → Settings → Security and quality → Advanced security → "Dependabot alerts" on, then "Dependabot security updates" on; .github/dependabot.yml adds weekly npm, gradle and actions PRs. Done when a dependabot[bot] PR exists — the alerts API answers 403 saying "disabled" only while the feature is off, and "not accessible" once it is on.
- [ ] HUM-10 — Private vulnerability reporting on the live repo (AskKim/Pedigree): Settings → Security and quality → Advanced security → "Private vulnerability reporting" → Enable. Done when a signed-out visitor sees "Report a vulnerability" on `/security/advisories`, which is the route SECURITY.md sends a reporter to — the owner signed in as admin sees "New draft security advisory" instead, because admins open advisories directly rather than filing reports.
- [ ] HUM-12 — Rollback anchors confirmed: the last good site commit, the last shipped APK `versionCode` and the last tag in `prompts/preflight/uni/run/release-recovery.md` are still the versions you would return to, and none of them was guessed.
- [ ] HUM-13 — Recovery route accepted: you have read the unpublish/revert path, the next patch number and the signing-certificate check, and you accept cutting this release with that way back (or you have recorded why no way back is needed).
- [ ] HUM-5 — Legal/licensing sign-off on `THIRD_PARTY_NOTICES.md`, and Search Console submission when the sitemap changed.
- [ ] HUM-6 — Final go/no-go on publishing the GitHub Release and updating the live site.
<!-- HUMAN_ITEMS_END -->

# 4\. Findings Report (required every run)

- Write `prompts/preflight/uni/reports/release-plan.md` before the exit banner, including when you block; the report is never reverted.
- Required headings, each present even when empty: `## Verdict` (`PASS` when the cut is `ready=yes`, or `FLAG (flagged=<n> unresolved=<n>)` when a precondition, a `FLAG` report or a `preflight:report -- --gate` exit holds it), `## Inventory` (the precondition table: each earlier step's status, `verify`/`build`/`verify:chunks`, the preflight wart totals, and the exact `v<version>` tag), `## Unresolved` (one row per open precondition or owner check, naming the `HUM-<n>` row that closes it, or `None.`), `## Files Changed` (exactly the log entry's `touched_files`), and a final `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` repeating the counts passed to `preflight-log.mjs --severity`.
- The sign-off rows in `docs/HUMAN_ACK.md` are mirrored from this report, never from the chat scrollback. A missing report is unknown to the final report, never zero.

# 5\. Exit Contract

- Emit `OK [release-plan] files=<count> report=prompts/preflight/uni/reports/release-plan.md` with the ordered cut plan, the owner checks this run queued (`docs/HUMAN_ACK.md`), and the exact tag name; or `STEP_BLOCKED [release-plan]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.`
- After a clean release run, print `COMPLETE` plus a three-line summary (steps skipped, steps executed, next action: owner checks in `docs/HUMAN_ACK.md`, then press the release workflow). The run is complete even while those rows are unticked; the workflow is what stops.
