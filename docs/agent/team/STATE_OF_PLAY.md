# A3-5 — State of play

As of 2026-12-13 01:20 Central time. `main` tip is `1c6930794`.

## Where the queue stands

A freeze is on. Until the landing set below is fully down there are no new work orders, no new checks, no budget moves and no new branches beyond the work already queued.

Landing order, one at a time, each proven by the new `main` tip:

- The five V3 blockers: `#38` landed, `#35` landed, `#36` landed, `#33` landed. `#34` is the last one and it is in hand now.

- Then the rest, in this order: `#32`, `#27`, `#31`, `#30`, `#26`.

- `#26`, `#30` and `#31` land last because they share generated renders.

## What the build can do

- The suite is 6,962 tests, 3 skipped, 0 failed on the landed tip.

- `docs/agent/known-red-tests.json` holds `"tests": []`. It stays empty. A list of noise stops being a list of red.

- A failing test can now block a landing. The only way past it is an owner-applied `allow-red-tests` label, which records the red tests by name.

- Admin is on in the owner's dev build. The screens are reviewed.

- The dev site is `askkim.github.io/A3-5/`. Dev builds are no-index; the live build stays indexable.

## Not checked yet

- The delete-in-use dialog and the certificate screens have not been seen with human eyes.

- The installed app on Kim's phone is behind the repo, so a check on her screen cannot prove a new fix.

- Photos and the tier limits: the tiers were built for devices, and the estimate that an eight-generation pedigree with 25 percent images fits was never properly tested.

## What a fresh assistant cannot see

An assistant on another account cannot open another assistant's folder, and cannot see Kim's chats. That is normal, not a loss. The repo and these four files are the shared record.
