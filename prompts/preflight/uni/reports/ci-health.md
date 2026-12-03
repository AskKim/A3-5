# CI Health & Build Smoke

## Verdict
FLAG (flagged=2 unresolved=2)

## Inventory

Remote conclusions for `114da462` (GitHub API, `GH_TOKEN` present this run): `.github/workflows/ci.yml`
**failure** (run 47035596893 — the run is readable but its job list returns 0 objects to this token, so
the failing step is still unread); Preflight CI **success**; Repo Guardrails **success**; Build Android
APK **success**; Push on main **success**. Main has since moved to `47c98b44`, whose `ci.yml` is also
**failure** with Guardrails/Preflight/APK green — the red is not a one-commit fluke.

Local, same tree (`114da462`): `build` exit 0; `verify:chunks` **PASS** — 120 chunks, 680 static edges,
largest code chunk 368 KiB, precache 151 entries / 5,478 KiB, every budget held (this run the precache
is inside its ceiling, unlike the 5,477 > 5,476 KiB failure recorded against `bae76063`);
`hidden-omission` PASS (151/151 precache, 120/120 chunks); `indexability` PASS (12 pages);
`memory` PASS; `reflow-browser` **BLOCKED (no Chromium binary)**; `verify:gates` PASS.

DIST: 9,824 KiB, 192 files, 151 precache entries / 5,478 KiB, 120 chunks; `version.json`
`0.1.0-alpha.3` = `package.json`; manifest `id`/`scope`/`start_url` all `./`; no source maps; no
`localhost` URL outside a bundled dependency script string; `prompts/preflight/` prose ships in
`prompts-prose` (see `security-check`).

PERF: UNVERIFIED (no browser for LCP/TBT/CLS this run). SCOPE: failing CI step unread (job list empty
for this token); reflow-browser and perf unmeasured; Phase A `deferred_gates` recorded by other
branches' ledgers were not applied here.

## Unresolved

| Finding | Owner action |
| --- | --- |
| `ci.yml` red on `114da462` and on main's newer `47c98b44`; local gates green | Open run 47035596893 in the Actions tab with a logged-in session, name the failing job/step, fix or re-run |
| Rendered reflow + performance unmeasured this run | Run `verify:reflow-browser` and the three-run LCP/TBT/CLS baseline on a host with Chromium |

## Re-check 2026-12-03T16:12Z — the red was an invalid workflow file, not a failing gate

Root cause found by reading the run page instead of the API: run 47143603023 (main `ef627ce3`) carries
`total_count: 0` jobs because GitHub rejected the file — `Invalid workflow file:
.github/workflows/ci.yml#L1 (Line: 105, Col: 9) … (Line: 106, Col: 9): There's not enough info to
determine what you meant. Add one of these properties: cancel, run, shell, uses, …`. Three `- name:`
headers were stacked by a merge and only the last kept its `run:` block, so the whole workflow was
invalid and every push showed a red CI run that executed no gate at all.

Fixed in `d107f46e` (landed as `4114292b`): the two orphan headers are gone. `verify:sweep-parity`
gained leg 10, which fails any workflow step carrying neither `run:` nor `uses:`; against the pre-fix
file it reports exactly lines 105 and 106, and it passes on the fixed tree. `npm run verify:gates` is
green on the landed tip and the pre-merge hook passed all 35 gates.

After the fix the run lists its real job again: run 47146416356 on `4114292b` answered
`Test, Typecheck & Build`, and runs 47146773605 / 47147244496 executed steps 1–28 (install, the full
coverage suite and every gate up to `verify:sweep-hygiene`) with **zero failed steps**. None of them
completed: `main` receives a push every minute or two from the other chats, and `ci.yml`'s
`concurrency: cancel-in-progress: true` cancels the in-flight run each time, so every run ends
`cancelled` at steps 29–30.

Still unobserved in CI: steps 30–37 (typecheck, build, chunks, hidden-omission, indexability,
reflow-browser install + run, subpath build). Local `verify:gates` covers steps 1–30's equivalents;
the dist-reading steps and the browser run have not been seen passing in CI on this tip.

## Re-check 2026-12-03T16:48Z — the cancellation is fixed, not worked around

The `cancelled`-at-steps-29–30 outcome above was never the gates: it was `ci.yml` and
`guardrails.yml` each declaring `concurrency: cancel-in-progress: true` while triggering on every
`push`, so on a branch that lands every minute or two each run was killed by the next one and no run
ever reached its dist-reading, browser and subpath steps. Both files now cancel only when the ref is
not `refs/heads/main` (`cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}`), which keeps the
pull-request behaviour and lets a `main` run finish.

`verify:sweep-parity` gained the matching leg — a workflow that triggers on `push` and still sets a
flat `cancel-in-progress: true` fails the gate. Against the pre-fix workflow files it reports both
lines; against the fixed tree it passes.

What that leaves unverified is only observation: no completed `main` run has been read since the fix.
The next landing's run is the evidence, and steps 30–37 are still the ones never seen finishing in CI.

## Re-check 2026-12-03T18:49Z — `main` now enforces two checks, and the guard that could deadlock it

The owner's answer to this report's open HIGH is the fast gate: ruleset `Main` requires `Preflight CI`
and `Validate Workflows, Protected Folders & Architecture`, with no bypass — every agent here pushes
as the owner, so an admin bypass would exempt all of them and enforce nothing. `Test, Typecheck &
Build` and the APK build stay unrequired: they run for minutes while `main` takes a landing every
minute or two, so a required check slower than the branch moves leaves every promotion needing a
fresh merge and a fresh run.

Landing is now two steps — push a branch so the checks attach to that sha, then fast-forward `main`
to the same sha. No pull request. The refusal a chat will now meet is the remote rejecting a sha the
checks have never seen, which is the rule working rather than a sync bug; §8 and
`docs/agent/LANDING_WINDOW.md` say so in the agent's own words.

The deadlock that would have come with it is closed: `ci.yml` and `build-android-apk.yml` carried
`paths-ignore: 'old/**'`, so an `old/**`-only change would never have reported the required check and
that sha would have stayed blocked for good. Both filters are gone in this change.

What this does **not** do: a red build can still reach `main`. Closing that needs the fast-gate job
(`verify:gates`, ~20 s of gates on a cached install) as a third required check, or a PR/merge-queue
path — both are follow-ups, and neither is claimed here.

## Files Changed

`prompts/preflight/uni/reports/ci-health.md`, `prompts/preflight/uni/reports/_triage.md`

## Durable measurement record

- Gate rows this run: REFLOW-BROWSER: BLOCKED (no Chromium), CHUNKS: PASS — 5,478 KiB precache inside
  the recorded budget.

- Prior CI pass (2026-12-02): REFLOW-BROWSER: PASS, 24/24 measurements, PERF: baseline recorded.
- This run (2026-12-03): the rendered half could not run at all, so the row above is quoted as prior
  evidence only; no fresh 24/24 measurements and no new perf baseline were produced.

SEVERITY: crit=0 high=1 med=0 low=1 info=2
