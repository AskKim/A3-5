SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Seat wake files (the per-chat card is retired)

## PART 1 — FOR HUMANS

Every poll follows the shared read order in [`POLL_LIST.md`](../../rules/POLL_LIST.md). First the
standing memory, [`MEMORY_JOGGER.md`](../../MEMORY_JOGGER.md), which is the same for every chat, then
the four per-assistant files in your own folder, then your own wake file.

The live wake route is one append-only ping file per seat in `AskKim/buffy`
`agent/team/wake/<seat>.md`: `bea`, `bo`, `casey`, `dana` and `nora`. A line written there wakes
that seat through a GitHub `Repository Content Changed` watcher on that one path. Write the newest
line at the bottom of the file, in the shape `date time — who — what`. Never rewrite or delete an
old line, and put no work in the file: a ping names the need and where to look; the work lives on
the wire, in the box or in the job's page.

The per-chat wake card was retired on 2026-12-20. That card lived in this folder as
`<chat-label>.md` and held three lines — `Wire mark:`, `Next step:` and `Proof line:` — replaced in
place. It never woke a seat, and this folder holds no cards now. `TEMPLATE.md` beside this page
belongs to that dead card shape. I kept it only because the repo's `npm run verify:wake-cards` gate
still requires it for the retired shape; this page does not use it.

Watcher setup, done by each seat for its own file: GitHub app event **Repository Content Changed**,
account `AskKim`, `repo` `buffy`, `path` `agent/team/wake/<your seat>.md`, `ref` `main`; label it
`Wake file: <your seat>`. The event arrives within about two minutes. Your own edit to your own file
also wakes you. The full setup is in `AskKim/buffy` `agent/team/wake/README.md`.

The check is `npm run verify:wake-cards`. It still checks the retired card shape, `TEMPLATE.md` and
the one pointer line in `MEMORY_JOGGER.md`; it passes with no cards in this folder.

## PART 2 — FOR AI / DEVELOPERS

**Live route.** One append-only ping file per seat in `AskKim/buffy` `agent/team/wake/<seat>.md`
(`bea`, `bo`, `casey`, `dana`, `nora`). Newest line at the bottom, shape `date time — who — what`,
never rewrite an old line, no work in it. A line there wakes that seat through a GitHub
`Repository Content Changed` watcher on that one path (`owner` `AskKim`, `repo` `buffy`, `path`
`agent/team/wake/<seat>.md`, `ref` `main`, label `Wake file: <seat>`).

**Retired card, 2026-12-20.** The per-chat card `docs/agent/team/wake/<chat-label>.md` (heading
`# Wake card — <chat label>`, exactly three single-line fields `Wire mark:`, `Next step:` and
`Proof line:`, replaced in place) is retired. It was not the route that woke people; the seat ping
file is. This folder holds no cards. `TEMPLATE.md` is kept only because `npm run verify:wake-cards`
still requires it; do not use it for a new wake.

**Gate.** `npm run verify:wake-cards` (wired into `npm run verify:gates`) checks `README.md`,
`TEMPLATE.md`, any card still placed here and the `MEMORY_JOGGER.md` pointer line. The jogger keeps
one pointer line to `team/wake/` and no per-chat state.
