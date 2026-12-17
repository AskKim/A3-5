SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A3-5 — The Recap rule

## PART 1 — FOR HUMANS

A Recap is the answer to a request for a recap. Whoever asks — Kim or any teammate — and whoever is
asked, the answer is a Recap in the shape of
[`agent/RECAP_TEMPLATE.md`](https://github.com/AskKim/buffy/blob/main/agent/RECAP_TEMPLATE.md) in `AskKim/buffy`.

The title line is `Dev — Recap (YYYY-MM-DD)`, with no Queue in it, and the nine sections come in
order, with no tenth. Write it from the repo and the chats, never from memory.

The finished Recap is saved as its own document before it is sent — today as a doc artifact with the
same title. The newest Recap and the one before it are kept, newest first; when a third is written,
the oldest goes.

A Recap is not a chat summary. If nothing landed, say so.

## PART 2 — FOR AI / DEVELOPERS

**When the rule fires:** the owner or any teammate asks any assistant for a recap. The reply is a
Recap, never a generic three- or four-part chat message, and it is never left unsaved.

**The shape:** [`agent/RECAP_TEMPLATE.md`](https://github.com/AskKim/buffy/blob/main/agent/RECAP_TEMPLATE.md)
in `AskKim/buffy` holds the title line and the nine
sections. Link to it rather than copying the sections here. The title line is
`Dev — Recap (YYYY-MM-DD)` with no Queue in it, the nine sections stay in that order, and no tenth
is added.

**Source:** the repo and the chats — files, git history, wire entries, ask entries and the artifacts
in the archive — never memory.

**Where each section sends the reader:** the template's §6, `Waiting on You`, has three groups and
never one long list: items settled since the last Recap, so no action; the queue already waiting on
her, so it is not repeated here; and what needs her hands, with the path into the app so she can go
straight to it. Each item that needs her hands is also a row in
`src/domain/humanAttentionRegister.ts`, the single owner queue, with its id, path or state.
The other sections point the reader at what landed, the reusable systems, the docs, what was
learned about the site, the tests a keeper can ask for (`Tests You Can Ask For`), the
`Timer and watcher check`, where the run stopped, and the files where I was cold
(`Where I was cold`).

**Saving and rotation:** the Recap is saved as its own document before it is sent to Kim — today as a
doc artifact titled `Dev — Recap (YYYY-MM-DD)`. The newest Recap and the one before it are kept,
newest first; when a third is written, the oldest goes.

**Not a chat summary:** if nothing landed, the Recap says so.
