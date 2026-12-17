SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — the release walk of 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This page is the memory of one job: walk the seven keeper paths on the app as it is, at 390 px and
1280 px, and write down what happened. No fix was made. The report is
[`audits/RELEASE_WALK_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/RELEASE_WALK_2026-12-14.md).

All seven steps passed at both widths. Two notes went to the report and not to a work order: the
Breeding month grid opens from a button as a dialog, and the delete ask needs two taps on the same
word. Neither is a break.

## PART 2 — FOR AI / DEVELOPERS

| Item | Value |
| --- | --- |
| Chat | `freebuff/11aef1fac84f9b9372935c4b` |
| Branch | `release-walk-2026-12-14`, cut from `origin/main` at `e09c6fa8257ad861be108e208be059eeb00aee00` |
| Done | Read `AGENTS.md`, `prompts/master_system_prompt.md`, `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` and `docs/agent/V3_TAG.md`; `npm ci` and `npm run build` on the tip; served with `vite preview` on port 3004; walked all seven steps at 390×844 and 1280×900 in Playwright Chromium 159; wrote the report and 66 screenshots under `docs/screenshots/release-walk-2026-12-14/` |
| In flight | Nothing. The branch is pushed and this page is the last commit. |
| Next step | Read the report's "Two things to know". If Kim wants the month grid visible without a tap, or the delete ask to say that the first tap did not delete, that is a new work order — this job opened none. |
| Not touched | App code, tests, gates, deploy files, `docs/agent/team/wire/`, `docs/agent/team/ask/`, `main` |
| Sandbox note | The browser needed the rootless `.deb` + fontconfig recipe from `docs/agent/rules/BROWSER_EVIDENCE.md`. Without the fontconfig file the Breeding screen aborted the renderer; that was the sandbox, not the app. |
