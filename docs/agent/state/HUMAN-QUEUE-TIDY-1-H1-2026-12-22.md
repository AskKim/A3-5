SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Owner queue tidy — HUMAN-QUEUE-TIDY-1 row H1 on fresh main — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22

## PART 1 — FOR HUMANS

**Job:** `HUMAN-QUEUE-TIDY-1` row H1 only, on fresh `AskKim/A3-5` `origin/main` `c8f398eff` on 2026-12-22. H1 removes owner-queue rows that are done or no longer needed, so every row left is one thing Kim still has to do.

**What fresh main already held.** The 2026-12-21 landings were already on main: H1 dropped 12 rows (`3df9e687f`), H2 merged four overlapping rows into two (`c8dafe697`), H3 sorted the queue into 12 topic groups (`8a1ce8c38`), and H4 updated the admin intro, docs and digest test (`e26b3cd3c`). The three owner-call rows were also already gone: `decision-csv-conflict-default` (`3454f19bf`), `decision-pedigree-card-text` (`16ee7c416`) and `decision-repeat-import-duplicate-skip` (`2c3f4e746`). The sample rows `decision-v3-tag-start-gate` and `decision-shows-elegs-door-and-certificate-entry` are not in the register on fresh main.

**Removed by this run (1 row):**

- `decision-master-prompt-plan-lifecycle-line` (soft). The row said the rewritten Plan Lifecycle line for `prompts/master_system_prompt.md` was held off main until Kim signed it, and that nothing in the master prompt changed until she answered. That is no longer true. Commit `0fbf6ebf2` (2026-12-20, "docs(prompt): replace master prompt Plan Lifecycle bullet") already put the rewritten bullet on line 32 of `prompts/master_system_prompt.md`. `git diff origin/main origin/failed-!0-fc94ce18e -- prompts/master_system_prompt.md` is empty, and the same diff is empty for `failed-!0-0458d0f22` and `failed-!0-4fb8be2a1`, so the three old failed branches carry no unique patch. The only follow-up is deleting those branches, which is agent work (`cleanup-failed-branches.yml`), not something Kim must do.

**Queue now:** 55 open rows across 12 groups (11 hard, 44 soft).

**Rows left, and why.** Every row still asks Kim for a decision, a real-device proof, a secret or account step, a release step, or a repository setting an agent cannot do for her. Rows were checked against fresh `origin/main`, the staging plans and the release pages; where an answer may still be pending, the row stays.

| Group | Row id | Why it stays |
| --- | --- | --- |
| Before the release | `release-human-testing` | Kim has not human-tested the module surfaces yet. |
| Before the release | `release-post-merge-smoke` | Fresh-window smoke of the live site is still needed for the next release. |
| Before the release | `release-offline-reload` | Airplane-mode reload proof is still needed. |
| Before the release | `release-recovery-accepted` | The recovery route is not accepted in writing yet. |
| Before the release | `release-final-go-no-go` | Kim alone gives the final go/no-go. |
| Before the release | `release-dispatch` | Only Kim presses the release workflow. |
| Before the release | `release-branch` | Kim decides whether the live site moves and promotes the release branch. |
| Version, V4 and modules | `decision-v4-start` | Staging `workorder-mvp-transfer-importers-and-photos.yaml` still says the owner will not say V4 until the importers work. |
| Version, V4 and modules | `decision-v5-extras` | Kim has not said yes or no to the shelved V5 extras. |
| Version, V4 and modules | `decision-qr-module-scope` | The three QR scope questions are still open; staging `QR-HANDOFF-FACTS-2026-12-21.md` records facts only. |
| Version, V4 and modules | `decision-engine-package-name` | Kim has not confirmed or changed the engine package name before an npm release. |
| Build, budget and browsers | `decision-back-button` | `enableOnBackInvokedCallback` is still not set; Kim chooses the Android back-button route. |
| Build, budget and browsers | `decision-legacy-browser-session` | One real old-browser session per release is still unrecorded. |
| Build, budget and browsers | `decision-install-budget-room` | Hard row; no agent can set the install-budget rule. |
| First-run and phone wording | `decision-ios-home` | Kim still chooses the iPhone/iPad wording and when it shows. |
| First-run and phone wording | `decision-first-run-device-card` | Kim still chooses what a brand-new keeper reads first. |
| Herd and Shows screens | `decision-herd-search-copy` | Herd search hint, field list and no-match wording still wait on Kim. |
| Herd and Shows screens | `decision-shows-gc-eligibility-and-copy` | The GC rule and award/certificate wording still wait on Kim. |
| Herd and Shows screens | `decision-shows-identity-field-placement` | Registration and GC number placement and labels still wait on Kim. |
| Reports and Economics | `decision-reports-catalogue-hidden-modules` | Reports still counts hidden-module entries; policy choice open. |
| Reports and Economics | `decision-reports-ledger-project-book-field` | The ledger modal still offers the hidden youth project-book field. |
| Reports and Economics | `decision-reports-mileage-export-error-presentation` | Failed Mileage tax export still uses the global alert; copy choice open. |
| Reports and Economics | `decision-reports-processed-harvest-scheduled-date` | Processed harvest still shows a Scheduled line; rule choice open. |
| Reports and Economics | `decision-reports-hub-card-hidden-module-naming` | The Rabbit hub card still names 4-H while youth modules are hidden. |
| Reports and Economics | `decision-reports-empty-copy` | Generic empty Reports sentence still shows; wording choice open. |
| Reports and Economics | `decision-reports-projects-tab-youth-wording` | ProjectsTab still names both youth organisations; wording choice open. |
| Imports and offline | `decision-sweep-campaign-calls` | Four sweep campaign calls are still marked open for the owner. |
| Imports and offline | `decision-import-show-fields` | `importShowName` and `importShowAward` are still in schema and backup parsing; removal or display choice open. |
| Imports and offline | `decision-offline-outbox-drain-or-stop` | Hard row; the outbox design is recorded as a leaning, not built. |
| Imports and offline | `decision-offline-switch-stops-updates` | Hard row; the offline-switch promise choice is still open. |
| Pedigree and printing | `decision-blank-print-six-generations` | Kim still decides whether a blank sheet keeps six generations. |
| Repo, gates and housekeeping | `decision-soft-404-gate-direction` | The not-found gate direction still needs Kim's acceptance. |
| Repo, gates and housekeeping | `decision-personal-branch` | Kim has not decided whether to cut a personal test branch. |
| Repo, gates and housekeeping | `decision-backup-branches-and-screenshot-rule` | The backup, Dependabot and old staging-folder cleanup calls still wait on Kim; the branches still exist. |
| Repo, gates and housekeeping | `decision-pedigree-branch-listing-workflow` | Kim has not said yes or no to a read-only Pedigree branch listing workflow. |
| Accounts and secrets | `account-android-signing` | Four Android signing secrets must be added by Kim. |
| Accounts and secrets | `account-verification-strings` | Search-engine secrets and property verification must be done by Kim. |
| Accounts and secrets | `account-oauth-two-device-proofs` | Two-device cloud sync proofs need real accounts and devices. |
| Accounts and secrets | `account-sign-in-redirect-uris` | Exact redirect URIs must be registered in the Google console by Kim. |
| Accounts and secrets | `account-calendar-oauth-client-id` | The calendar OAuth client ID variable must be set by Kim. |
| Repository and policy settings | `settings-about-and-branches` | Home-repo About box and stale branches still wait on Kim. |
| Repository and policy settings | `settings-licence-notices` | Kim must sign off the licence and third-party notices. |
| Repository and policy settings | `settings-privacy-sweep` | The privacy sweep is still a human read. |
| Repository and policy settings | `settings-rotate-leaked-key` | Deferred to the 2027-01-09 recheck. |
| Repository and policy settings | `settings-pedigree-advisories` | Three Dependabot advisories in `AskKim/Pedigree` still wait on Kim. |
| Repository and policy settings | `settings-owner-created-repos` | Hard row; Kim must create the `engine` and `starter` repositories. |
| Proofs that need a device | `device-real-device-smoke` | Needs a real phone, airplane mode and print. |
| Proofs that need a device | `device-apk-upgrade` | Needs the Galaxy A16 upgrade install. |
| Proofs that need a device | `device-galaxy-site-data-clear` | Needs a real Chrome-on-Android site-data clear. |
| Proofs that need a device | `device-windows-exe-run` | Needs the Phase 2 Windows and updater checks on Windows 11. |
| Proofs that need a device | `device-breed-filter-phone-check` | Needs the phone check of the No breed filter. |
| Proofs that need a device | `proof-ios-iphone-15` | Needs a real iPhone 15 session. |
| Proofs that need a device | `device-webkit-select-keyboard-recheck` | Needs real Safari and on-screen keyboard checks. |
| Proofs that need a device | `device-share-sheet` | Needs a deployed share-sheet send and reload check. |
| Proofs that need a device | `device-calendar-final-check` | Needs Kim's full 469-event calendar import on her own device. |

## PART 2 — FOR AI / DEVELOPERS

- **Base:** fresh `origin/main` `c8f398eff` from `AskKim/A3-5` on 2026-12-22. Branch `hqueue-h1`.
- **Register change:** removed `decision-master-prompt-plan-lifecycle-line` from `ALL_REGISTER_ITEMS` and from the `repo-gates-housekeeping` section. Every surviving row keeps its tier and its evidence anchors. No other app code, test, boot lock, ceiling, budget, release or deploy file changed.
- **Evidence for the removal:** `prompts/master_system_prompt.md` line 32 contains `**Plan Lifecycle (Delete on Wrap-Up):**` with the rewritten wording, landed in `0fbf6ebf2` (2026-12-20). `git diff origin/main origin/failed-!0-fc94ce18e -- prompts/master_system_prompt.md` is empty; so are the same diffs for `failed-!0-0458d0f22` and `failed-!0-4fb8be2a1`. The cleanup workflow `cleanup-failed-branches.yml` deletes branches whose patch is already on main.
- **Counts:** queue goes from 56 to 55 open rows (11 hard, 44 soft), across 12 groups: 7, 4, 3, 2, 3, 7, 4, 1, 4, 5, 6 and 9.
- **Checks:** see the landing wire entry; `npm run verify:human-register`, the register tests, typecheck and lint run on the branch.
