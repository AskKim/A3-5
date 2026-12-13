# A3-5 — Decisions

## PART 1 — FOR HUMANS

The short version of what is already settled, so it is not argued twice.

- Early breeding warns, and never blocks. It is one on/off setting per species, with one age.

- A birth is one litter on the dam's record: a born count and an alive count. Animals inside it are optional.

- Legs stay free text.

- The app works offline first, and never offline only.

- Deleting an animal that is in use shows the counts first, and offers keep or archive before delete.

- A backup is a copy, not a promise. Keepers are told deletions are permanent.

## PART 2 — FOR AI / DEVELOPERS

Newest first. Each line keeps its reason.

### 2026-12-13

- The ARBA registration number and the Grand Champion number are identity, not layout. The registration number is a rabbit's recovery key: ARBA can trace the rabbit from it and find a lost pedigree months later, and the Grand Champion number can sometimes be found from it. So both live in the core animal record, the storage columns, every backup and every export, and the profile shows them whether a module is on or off. Hiding may remove a row from the screen and nothing else; a row that comes back still carries its value. Any future move of either field needs the proof in `src/domain/__tests__/arbaIdentityFields.test.ts` again. The rule is written in `src/domain/arbaIdentity.ts`.

- Licence is AGPL-3.0, with a dual-licence grant on contributions so Apache 2.0 can follow without tracking contributors. Audience is novice developers working with AI, not companies.

- The V3 tag outranks the engine pretest, because two friends are waiting to dogfood.

- The engine pretest comes after the tag: a browser-free script that opens a backup and prints a pedigree, and the ten files that touch browser globals routed through the bridge.

- `main` is protected, so changes arrive by branch. A docs-only pull request triggers no check and cannot satisfy the required-check rule; land it through the train instead.

- A higher-tier model's coding suggestions come to Buffy to judge and shape, never straight to the implementing agent.

### 2026-12-12

- A fix names its defect and the failing check. Never write "independently verified" unless a deterministic check did it.

- Guessing is allowed if it is declared, and any guess can be walked back with no blame.

- Functionality over styling. The basics work on old devices and old browsers, and no screen scrolls sideways.

- Deleting an animal that is in use must show exact counts, offer keep or archive, and allow delete only after a silent internal backup plus a prompt for the keeper's own backup. The internal one is never mentioned.

- An early breeding or birth is a soft warning, per species, off by default, and it never blocks.

- A birth is one litter unit on the dam's record, with a born count and a separate alive count. Individuals inside it are optional, and the app warns rather than blocks.

- Legs stay free text, and sample data never invents legs for foundation animals.

- Offline first, offline stable, never offline only. Show buildings often have no signal, so the QR handoff and the OS share sheet matter.
