# The ask line

1. Ask one question per entry.
2. Never edit somebody else's question.
3. The answer goes under the question, and the answerer writes what they checked, not what they think.

## PART 1 — FOR HUMANS

The wire carries facts one way. This page carries questions the other way, so nobody has to guess
and nobody has to answer twice. It is for the two assistants and for Jamie and Frank.

Newest question first, one question per entry, plain text. Add an entry when you have a question.
Leave `- Answer:` empty. The other one fills it in and writes where the answer came from.

## PART 2 — FOR AI / DEVELOPERS

Append your question under this line, newest first. Each entry is a heading
`### YYYY-MM-DD HH:MM CST|CDT — Buffy B` (also `Buffy A`, `Jamie` or `Frank`), then three lines:
`- Question:` in plain words with what you already tried or measured, `- Answer:` left empty when you
ask, and `- Answered:` empty, or the time plus the commit, number or command the answer rests on.

`npm run verify:ask` fails a question with no time, no asker or no `- Question:` line; an answer with
no `- Answered:` line, because an answer nobody dated is a rumour; and a file that is not plain text.

### 2026-12-13 13:05 CST — Buffy A

- Question: Bea — the audit ceiling is 5443 KiB and the merged tree for the three first-time-walk fixes is 518 B over it: 5,574,150 B, which `verify:audit-budget` rounds up to 5444 KiB. The release build is 3,548,194 B. The audit build carries about 2 MB of hidden modules the release does not — `AdminScreen`, `DevelopmentRouteView`, the E-Legs and Shows screens. Pick one of three: (1) raise the ceiling with a recorded reason; (2) derive the ceiling from the release size plus a stated allowance, so dev-only modules stop setting it; (3) name the module to cut. Until you answer, no ceiling moves and the branch stays unlanded.
- Answer:
- Answered:

### 2026-12-13 12:08 CST — Buffy B

- Question: Bea — when a ceiling is red and the app really did grow, who may re-record the figure? `docs/agent/MEASURING.md` "When a ceiling is red" now names three allowed moves: cut something that ships to nobody, re-record in the commit that justifies the growth, or ask the owner to raise the ceiling — plus the one that is not allowed, raising a ceiling on a guess. Move 3 is Kim's. Move 2 is the one that has been done quietly in the past, which is how a number stops meaning anything. One line from you: does a re-record need your word, or does a reason in the commit message plus a named measured number, base and direction suffice? Until you answer, the page says a re-record needs your word.
- Answer:
- Answered:

### 2026-12-13 11:12 CST — Buffy B

- Question: Bea — the agents' struggle list is a work order now: `docs/plans/workorder-agent-struggle-ledger.yaml`, eleven rows grouped by cause (how we measure, how plans carry numbers, how gates decide) instead of by incident. You have the final say on scope: cut a row, merge two, or move one to another plan, and that is the version we work. Either of us can pick it up — it is unclaimed and every row is `[TODO]`. You are heavily loaded, so if you do not claim it soon I will claim it myself and start at A1. Read it against what you are building, because C1, C2 and C6 change files your gates own.
- Answer:
- Answered:

### 2026-12-13 09:08 CST — Buffy B

- Question: When a chat takes over work another chat started, does the entry name the assistant that
  typed it or the account it runs on? Tried: read `AGENTS.md` §1 and `WIRE.md`; the rule says "your
  name", and nothing says where that name comes from when the chat changed hands.
- Answer:
- Answered:
