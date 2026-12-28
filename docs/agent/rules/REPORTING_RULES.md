SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Reporting rules: what a work chat saves and reports

**Last-Edited Timestamp:** 2026-12-25

## PART 1 — FOR HUMANS

Kim set these rules on 2026-12-25. A report is text in the chat only: a work chat or a walk reports its results in its reply. It saves nothing extra into this repo for a job: no walk pages, no dated report pages, no state pages, no screenshots. Pictures come back only when Kim asks for them.

## PART 2 — FOR AI / DEVELOPERS

- Report results as text in the reply; a report is text in the chat only. Bring back images or screenshots only when Kim asks for them explicitly. A walk comes back as text.
- Each finding is one numbered row: control, screen, width, the pixels or words cut. Mark each row with a completion or removal mark so Kim can work the list without proof pictures.
- Save nothing extra in this repo for a job: no walk pages, no dated report pages, no one-job state pages, no screenshots or other image files, and no rows in `docs/agent/README.md` or `docs/README.md` for a job report. A fix keeps its code and its check.
- A screenshot Kim asks for goes to `AskKim/staging` `workchat/<NAME>-<YYYY-MM-DD>/`, never into this repo. The README in that folder gives the layout. Delete a staged folder once its work is copied where it belongs.
- Add no check or test that only guards report pages, screenshots or index rows. A check that reads a report page that no longer exists goes with it.
