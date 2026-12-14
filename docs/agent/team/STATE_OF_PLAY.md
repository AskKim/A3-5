# A3-5 — State of play

## PART 1 — FOR HUMANS

As of 2026-12-13, the five fixes that blocked the V3 tag are almost down. Four have landed. The last one is being landed now.

A freeze is on until they are all in: no new work, no new checks, no budget changes.

After that comes a short queue of pull requests that are already written and reviewed. Docs land last, because three of them share generated files.

Three things nobody has checked yet: the delete dialog on screen, the certificate screens, and the photo limits on a weak phone.

## PART 2 — FOR AI / DEVELOPERS

`main` tip is `ee8331ab6`. On that tip the suite is 6,973 tests: 6,970 passed, 3 skipped, 0 failed, across 617 test files plus 1 skipped. `docs/agent/known-red-tests.json` holds `"tests": []` and stays empty.

Landing order, one at a time, each proven by the new tip:

- The five V3 blockers: `#38`, `#35`, `#36` and `#33` are landed. `#34` is in hand.

- Then `#32`, `#27`, `#31`, `#30`, `#26`.

- `#26`, `#30` and `#31` land last because they share generated renders.

- `handoff-v4-package-shell-and-gate-split` and `handoff-v4-boot-lock-shims-and-cutover` are unclaimed again as of 2026-12-14.

A red test now blocks a landing. The only way past it is an owner-applied `allow-red-tests` label, which records the red tests by name.

The dev site is `askkim.github.io/A3-5/`. Dev builds are no-index; the live build stays indexable.

Not verified: the delete-in-use dialog and the certificate screens on a real screen, and the tier limits against a real 25 percent-image workspace. Kim's installed app is behind the repo, so her screen cannot prove a fix.

An assistant on another account cannot open another assistant's folder or chats. This folder is the shared record instead.

The branch `freebuff/3bd52159473ec2ed6d199d8f` carries 31 unlanded commits from other chats, and nobody claims them, so do not land that branch whole: a bulk landing would put code on `main` that no one has read. It is left in place as a record, not as a landing.
