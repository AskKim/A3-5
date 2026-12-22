SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — V3 tag start gate ruled (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** owner-queue call by Bea, 2026-12-21 08:30 CST; removes the `decision-v3-tag-start-gate` row from the owner queue.
**Base:** fresh `AskKim/A3-5` `origin/main` `23a8c6116`.

## PART 1 — FOR HUMANS

**Ruling (Bea, 2026-12-21).** The Pedigree release `v0.1.0-alpha.3`, tag at commit `baadeb22` on `AskKim/Pedigree`, published 2026-12-21 at 01:27 CST, satisfies the after-tag start gate. The tag is a Pedigree commit and does not exist as an object in `AskKim/A3-5`, which is why the gate was checked against the release rather than by ancestry. The after-tag tidy rows may start.

**What still waits.** `DB-TIDY-1` touches keeper data and still waits on Bo's read before it lands.

**Whose call the tag is.** The V3 tag call remains Kim's. This ruling only reads her already-published tag against the gate.

## PART 2 — FOR AI / DEVELOPERS

- **Row removed:** `decision-v3-tag-start-gate` from `src/domain/humanAttentionRegister.ts`. No app code, tests or other owner rows changed; `KNOWLEDGE_BASE.md` regenerated.
- **Basis:** the published release `v0.1.0-alpha.3` on `AskKim/Pedigree` at commit `baadeb22`, published 2026-12-21 at 01:27 CST. No tag was created, moved or read on `AskKim/A3-5`.
- **Limits:** the V3 tag call remains Kim's; this page records Bea's ruling on the start gate only. `DB-TIDY-1` still waits on Bo's read because it touches keeper data.
- **Indexed in:** `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`.
