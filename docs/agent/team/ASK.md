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

### 2026-12-13 09:08 CST — Buffy B

- Question: When a chat takes over work another chat started, does the entry name the assistant that
  typed it or the account it runs on? Tried: read `AGENTS.md` §1 and `WIRE.md`; the rule says "your
  name", and nothing says where that name comes from when the chat changed hands.
- Answer:
- Answered:
