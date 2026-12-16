SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Daily free-model limit — stopped chats, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

On 2026-12-15, five agent chats stopped in the middle of their work with the same provider
error. One chat stopped on the same limit again on the morning of 2026-12-16. Until now, no page
recorded this limit, how it behaves, or what a chat or poller should do when it hits one.

### What the error looks like

The exact wording reported is:

> You've reached the daily limit on free-model requests ... It resets in about 3 hours.

The limit itself and its reset time are controlled by the provider and are not recorded here.
The repo does not state the limit amount or a reset clock time. The quoted error wording is the
one known fact. Do not write a number or a reset time into this page unless the repo or the
error text states it.

### When it happened

- **2026-12-15:** five chats stopped mid-job on this limit.
- **2026-12-16:** one chat stopped again in the morning.

### A chat stopped on the limit is not a chat that failed for another reason

- **Stopped on the limit:** the chat ends mid-job and its last message carries the exact daily
  free-model limit wording above. No check failed and no code or test is known to be wrong. The
  stop is the provider refusing more model requests, not the work breaking.
- **Failed for another reason:** the chat ends with a different error, or with a red check, a
  failed test or a wrong result that names its own cause. Treat that as a real failure and fix
  or name the cause.

If the last message does not carry the daily-limit wording, do not treat the stop as this limit.

### What to do about it

1. **The work already committed on the branch is safe.** A stopped chat does not undo commits
   already on its branch. Check the branch tip before assuming work was lost.
2. **A chat that stops on the limit should release any plan claim and leave the work sitting.**
   Release the claim so another chat can pick the work up. Do not try to force more model calls
   inside the limit window. Leave the branch and its commits where they are.
3. **A poller should not keep retrying a stopped chat inside the limit window.** Retrying during
   the window only hits the same limit again. Wait until the window has passed before retrying
   or handing the work to another chat.

## PART 2 — FOR AI / DEVELOPERS

Page kind: operating fact, dated 2026-12-16. Sources: the 2026-12-15 and 2026-12-16 stopped
chats and Casey's report that no page recorded the limit reset or the five chats stopping.

Known fact (quoted exactly as reported):

```
You've reached the daily limit on free-model requests ... It resets in about 3 hours.
```

Not recorded here because no repo file or error text states it: the limit amount (how many
requests per day) and a fixed reset clock time. The provider controls both. The quote's
"about 3 hours" is the provider's relative estimate in the error text, not a recorded reset
clock time.

- Stopped-on-limit signal: the chat's last message contains the exact wording above; no check
  failed and no defect is named.
- Other-failure signal: a different error, a red check, a failing test, or another named cause.
- Safe work: commits already on the chat's branch stay safe.
- Chat action: release the plan claim (`npm run plans:claim -- release --plan <plan> --mine
  <label>`), leave the branch and its commits sitting, and stop retrying inside the limit
  window.
- Poller action: do not keep retrying a stopped chat inside the limit window; resume after the
  window passes.

Docs-only page. No code, gate, ceiling, budget, keep-off list or `AskKim/Pedigree` file changed.
