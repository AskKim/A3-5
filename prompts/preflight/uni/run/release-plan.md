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
- `git status -s` is clean apart from files this run intentionally changed; no scratch files, no `/tmp` output, no `dist/` staged.

# 2\. The Cut Plan (agent-executable)

- Merge order comes from `prompts/preflight/uni/preflight.config.json`: the working branch merges into `dev_branch`, and only the owner promotes `dev_branch` into `release_branch` (the branch that serves the live site). Never push to `release_branch` unless the owner asked for "update release".
- Tag name is exactly `v<package.json version>`; a tag that does not match the four version files fails `release.yml` by design. The tag comes from the owner's **Run workflow** press (`publish_github_release`), never from `git push`: `release.yml` also triggers on `v*.*.*` tag pushes, and a pushed tag would start a release nobody dispatched.
- Confirm the release notes body and pre-release flag before publishing; `release.yml` marks `-alpha`/`-beta`/`-rc` as pre-release automatically.

# 3\. Human-Only Sign-Off (list, never perform)

- Real-device install and smoke test (touch targets, offline reload in airplane mode, backup export/import, print/PDF output).
- GitHub About box, branch protection, and stale branch cleanup.
- Legal/licensing sign-off on `THIRD_PARTY_NOTICES.md`, and Search Console submission when the sitemap changed.
- Final go/no-go on publishing the GitHub Release and updating the live site.

These are listed here so the person sees them, and mirrored into `docs/HUMAN_ACK.md` from the block
below. Do not sign them off on someone's behalf: `preflight-log.mjs` records this step as
`awaiting_human`, and the release workflow refuses to cut until every row is ticked with
`npm run human-ack -- sign <id> --note "<what you checked>"` (or the dispatch ticks `allow_unacked`).

<!-- HUMAN_ITEMS_START -->
- [ ] HUM-3 — Real-device install and smoke test: touch targets, offline reload in airplane mode, backup export/import, print/PDF output.
- [ ] HUM-4 — GitHub About box, branch protection rules, and stale branch cleanup.
- [ ] HUM-7 — Required checks, dev and live repo: AskKim/Pedigree has no rulesets yet — Settings → Rules → Rulesets → New branch ruleset "Main" (target main, Active): Restrict deletions, Block force pushes, Require a pull request before merging (approvals 1), Require status checks to pass → "Test, Typecheck & Build"; Bypass list → Repository admin, so your own pushes and agent landings still work. Leave "Release" with Restrict deletions and Block force pushes only: GitHub Actions cannot be a bypass actor, so a PR or status-check rule there would reject the promote workflow's own push. AskKim/A3-5 already has "Main branch" and "Release branch": add the same two rules to each, Repository admin bypassed. Done when both repos' main rulesets list required_status_checks and pull_request while every ruleset still lists deletion and non_fast_forward.
- [ ] HUM-8 — v* tag rule: Settings → Rules → Rulesets → New ruleset → New tag ruleset → Target tags "v*" → Enforcement Active → tick "Restrict deletions" and "Block force pushes" → Create. Done when a published tag is never moved or deleted, which is what makes it immutable.
- [ ] HUM-9 — Dependabot alerts and security updates: Settings → Code security and analysis → "Dependabot alerts" → Enable; then "Dependabot security updates" → Enable. Done when GET /repos/{owner}/{repo}/dependabot/alerts answers 200 instead of 403 and .github/dependabot.yml can open its first PR.
- [ ] HUM-10 — Private vulnerability reporting: Settings → Code security and analysis → "Private vulnerability reporting" → Enable, then confirm the form appears under Security → Advisories → Report a vulnerability, which is the route SECURITY.md sends a reporter to.
- [ ] HUM-5 — Legal/licensing sign-off on `THIRD_PARTY_NOTICES.md`, and Search Console submission when the sitemap changed.
- [ ] HUM-6 — Final go/no-go on publishing the GitHub Release and updating the live site.
<!-- HUMAN_ITEMS_END -->

# 4\. Exit Contract

- Emit `OK [release-plan] files=<count>` with the ordered cut plan, the owner checks this run queued (`docs/HUMAN_ACK.md`), and the exact tag name; or `STEP_BLOCKED [release-plan]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.`
- After a clean release run, print `COMPLETE` plus a three-line summary (steps skipped, steps executed, next action: owner checks in `docs/HUMAN_ACK.md`, then press the release workflow). The run is complete even while those rows are unticked; the workflow is what stops.
