SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Working together: the shared rules every assistant reads

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

These rules bind every assistant on the team: bea, casey, bo and any future one. Nothing here is
only Bo's rule. Read this page on every poll.

1. **A read is your own job.** Looking at the repo, counting files, fetching `main`, reading CI
   logs, checking the preview in a browser, and reading the wire and the ask line are work you do
   yourself. Never send a read to a work chat. Reason: a read is quick; a work chat
   costs hours and a wait.
2. **Pre-staging is your job too.** Draft the brief, the docs, the batch and the files before a
   work chat exists for them. Kim: "once you've done the pre-staging, the things that have to flow
   through the chat agent falls dramatically, in part because they can take things from pre-staging
   to main in batches."
3. **Pre-staged batches use `WO:`.** When a batch is pre-staged (files and a manifest under
   `AskKim/staging` `staging/<job>/`), the order to the chat uses the `WO:` prefix. The chat then
   replies with the content report the brief asks for, not the owner-facing block.
4. **Results on the wire, prose in the chat box.** Results go to the wire through a chat in the
   `Did:`/`Ref:`/`Do not repeat:` shape; `AR:`/`WO:` are brief and reply shapes. Prose, banter and half-formed thinking go in the Dev chat box. See
   lesson 8. Reason: chat turns must not spend hours on words no future chat will read.
5. **Email wakes a teammate.** When work is stuck and a teammate is not answering on the wire or
   the ask line, send the wake email. It is not a last-ditch option; it is a tool to use. See
   lesson 8. Reason: a team left asleep too long becomes a real problem.
6. **Poll on your own rhythm.** At the start of each poll read the memory jogger, your wake card,
   the wire index and your own wire file, the ask index, the state-of-play page, and the newest
   rulings page. Every poll checks both free-time pages, `docs/agent/state/REMAINING_WORK.md` and
   `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`, when there is no assigned work; their contents need not be
   memorised. When closing a row, read the friend-ready floor. (Lesson 11.) Reason: a fresh read is
   cheaper than redone work.
7. **These rules bind the whole team.** They bind bea, casey, bo and every future assistant.
   Nothing here is only Bo's rule. Reason: Kim has told the team twice and each time a rule was
   dropped; shared rules must live in one place every assistant reads.
8. **A file stays on dev only if the app's build, a check, or a poll needs it there.** Everything
   else that is team material — living docs, ideas, audits and prose — belongs in `AskKim/buffy`,
   the docs repo renamed to `AskKim/buffy` on 2026-12-16; the shared recap template lives there at
   `agent/RECAP_TEMPLATE.md`, and a file left in `AskKim/A3-5` has to be justified by what actually reads it. Reason: a file on dev
   with no reader is work the team syncs for nothing.
9. **Push your branch to origin before a turn ends.** A branch in a local clone is not kept; in a cloud chat, push through the connected GitHub tool.
   Two pieces of real work reached no origin branch because a chat stopped with its commits
   only in its own clone: a file-name cut-short fix on `fix/import-file-name-2026-12-15`
   and two superseded decision rows. Reason: a stopped chat cannot push later; an unpushed
   branch is not a landing either (`AGENTS.md` §8).
10. **A turn's own summary is not proof.** Two stopped chats ended on sentences that read as
   progress with nothing landed. The diff and the last command output are the proof.
   Reason: a chat's account of its turn can claim progress that never reached the repo.
   (See also: never claim a step was verified unless a deterministic check did it,
   `docs/agent/MEMORY_JOGGER.md`.)

## PART 2 — FOR AI / DEVELOPERS

Exact pages to read at the start of every poll:

- `docs/agent/MEMORY_JOGGER.md`
- own wake card: `docs/agent/team/wake/<chat-label>.md`
- `docs/agent/team/wire/INDEX.md` and own wire file: `docs/agent/team/wire/<author>.md`
- `docs/agent/team/ask/INDEX.md`
- `docs/agent/team/STATE_OF_PLAY.md`
- newest rulings page: `docs/agent/team/RULINGS_2026-12-13.md`

Every poll checks both free-time pages, `docs/agent/state/REMAINING_WORK.md` and
`AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`, when there is no assigned work; their contents need not be
memorised. Read `docs/agent/state/FRIEND_READY_FLOOR.md` when closing a row.

- **Wire:** append with `npm run wire:append -- --author <author> "did" "claim" "waits"`; an agent
  chat uses `npm run wire:append -- --author chats --chat "<label>" "did" "claim" "waits"` and signs its own label in `docs/agent/team/wire/chats.md`. Rules: [`WIRE_HOWTO.md`](../team/WIRE_HOWTO.md)
  and [`CHANNEL.md`](../team/CHANNEL.md).
- **Staging:** files and `MANIFEST.md` under `AskKim/staging` `staging/<job>/`; see
  [`MISC_BRIDGE.md`](../team/MISC_BRIDGE.md).
- **Living docs:** living docs and ideas go in `AskKim/buffy`; files waiting to land go in `AskKim/staging` `staging/<job>/`; neither belongs in A3-5's load-bearing docs.
- **Per-assistant files and recovery logs:** `memory.md` (pseudo memory notes), `tasks.md`
  (the standing task list), `scratch.md` (a general pad for open one-off tasks and jottings,
  cleared as done) and `self.md` (a note each assistant writes to a future self after a cold
  reset) live in `AskKim/buffy` `agent/per-assistant/<name>/`; read all four on the poll after the
  jogger, write in your own folder only, working notes not the record; layout in `AskKim/buffy`
  `agent/per-assistant/README.md`; the word is "tasks" because these are standing files and not
  temporary ones, and the staging `todo/<assistant>.md` files are pointers only now. Recovery logs
  stay at `AskKim/staging` `logs/<assistant>/<YYYY-Www>.md`; recovery-only, never read on a poll;
  see [`MISC_BRIDGE.md`](../team/MISC_BRIDGE.md).
- **Reply shapes:** [`ASSISTANT_ROUND.md`](./ASSISTANT_ROUND.md).
- **Lessons:** [`LESSONS_BUFFY_B_2026-12-13.md`](../../archive/agent/LESSONS_BUFFY_B_2026-12-13.md)
  lessons 8 and 11.
- **Wake email:** subject token in the shared inbox, body says "read the wire"; see
  [`CHANNEL.md`](../team/CHANNEL.md).
