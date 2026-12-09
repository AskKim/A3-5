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

These rows now live in `src/domain/humanAttentionRegister.ts`, the single owner queue, with an
explicit `hard`/`soft` tier: `device-real-device-smoke`, `settings-about-and-branches`,
`settings-rulesets`, `settings-tag-rulesets`, `settings-dependabot`,
`settings-private-vuln-reporting`, `release-rollback-anchors`, `release-recovery-accepted`,
`settings-licence-notices` and `release-final-go-no-go`. Do not sign them off on someone's behalf:
`preflight-log.mjs` records this step as `awaiting_human`, the release workflow prints every open
row and builds anyway, and `allow_unacked` is a deprecated dispatch input kept only for older
dispatch links.

# 4\. Findings Report (required every run)

- Write `prompts/preflight/uni/reports/release-plan.md` before the exit banner, including when you block; the report is never reverted.
- Required headings, each present even when empty: `## Verdict` (`PASS` when the cut is `ready=yes`, or `FLAG (flagged=<n> unresolved=<n>)` when a precondition, a `FLAG` report or a `preflight:report -- --gate` exit holds it), `## Inventory` (the precondition table: each earlier step's status, `verify`/`build`/`verify:chunks`, the preflight wart totals, and the exact `v<version>` tag), `## Unresolved` (one row per open precondition or owner check, naming the `HUM-<n>` row that closes it, or `None.`), `## Files Changed` (exactly the log entry's `touched_files`), and a final `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` repeating the counts passed to `preflight-log.mjs --severity`.
- The open owner rows named in this report are the same rows as `src/domain/humanAttentionRegister.ts`, never the chat scrollback. A missing report is unknown to the final report, never zero.

# 5\. Exit Contract

- Emit `OK [release-plan] files=<count> report=prompts/preflight/uni/reports/release-plan.md` with the ordered cut plan, the owner rows this run left open (`src/domain/humanAttentionRegister.ts`), and the exact tag name; or `STEP_BLOCKED [release-plan]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.`
- After a clean release run, print `COMPLETE` plus a three-line summary (steps skipped, steps executed, next action: open owner rows in `src/domain/humanAttentionRegister.ts`, then press the release workflow). The run is complete even while those rows are unticked; the workflow is what stops.
