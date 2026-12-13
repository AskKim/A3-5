# A3-5 — Decisions

Newest first. Each line keeps the reason, because the reason is what stops the same argument twice.

## 2026-12-13

- The licence is AGPL-3.0, firm, with a dual-licence grant on contributions so Apache 2.0 can follow later without tracking every contributor. The engine's audience is novice developers working with AI on open-source projects, not companies.

- The V3 tag outranks the engine pretest. Two friends are waiting to dogfood, and the live app cannot go out until it is stable enough to test.

- The engine pretest comes after the tag: a browser-free script that opens a backup and prints a pedigree, and the ten files that touch browser globals routed through the bridge. A failure before the cut is recoverable; after the cut it loses a day.

- `main` is protected, so changes arrive by branch and pull request. A docs-only pull request triggers no check and cannot satisfy the required-check rule, so Kim merges it from the GitHub app.

- The human queue is Kim's own list of things waiting on a person. The team is considering the name "Your Move"; "Needs You" is out because it clashes with the app's needs-attention flag.

- A higher-tier model's coding suggestions come to Buffy to judge and shape. They are never relayed straight to the implementing agent.

## 2026-12-12

- Deleting an animal that is in use shows exact counts of where it is used, offers keep or archive first, and allows delete anyway only after a silent internal backup plus a prompt for the keeper's own backup. The internal one is never mentioned.

- A backup is a copy, not a promise. Keepers keep being told deletions are permanent. Selective recovery is a direction, not a feature, and never a V3 promise.

- An early breeding or birth is a soft warning that the keeper can keep. Never a hard block. It is a per-species setting, off by default, with only a yes or no and one age.

- A birth is one litter unit on the dam's record, with a born count and a separate alive count. Individuals inside it are optional, and the app warns rather than blocks.

- Legs stay free text. Sample data never invents legs for foundation animals.

- The app is offline first, offline stable, never offline only. Many show buildings have no Wi-Fi and no cellular, so the QR handoff and the OS share sheet matter.

- Functionality over styling. Basics work on old devices and old browsers. No sideways scroll.

- Guessing is allowed if it is declared, and any guess can be walked back with no blame.

- A fix names its defect and the failing check. Never write "independently verified" unless a deterministic check did it.
