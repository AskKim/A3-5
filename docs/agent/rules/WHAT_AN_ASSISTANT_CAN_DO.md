SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# What an assistant can do without spending agent hours

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Three things an assistant does with the tools it already holds, so it needs no owner, no second chat
and no wait: it can read the whole repo, it can commit files to a branch, and it can open the preview
in a cloud browser and read or click the page.

- **Read the whole repo.** Every file, every branch, every commit, read and searched. A plain fetch
  needs no credentials, so `git show origin/main:path`, `git log` and `git blame` answer almost every
  question about what the tree holds and when it changed.
- **Commit files to a branch.** The connected GitHub app pushes commits to a branch. To land, push a
  `queue-<unix_ms>-<shortsha>` branch: the Merge Train merges only `queue-*` branches onto `main`,
  and that is a landing with its own command.
- **Open the preview and use it.** The server starts in the sandbox bound to `0.0.0.0`, the chat shows
  the port, and the preview panel opens the page in a cloud browser. There the assistant reads the
  screen, clicks a control, types in a field and takes a screenshot.

What that does not buy: a write to `main`, the live deploy, another person's account, or an answer
from the owner. Those need the Merge Train, the owner's hand, or her decision.

## PART 2 — FOR AI / DEVELOPERS

- **Read:** the file tools and `git` cover the whole checkout and every ref that has been fetched.
  Fetch `origin/main` explicitly when ancestry looks wrong; a stale tracking ref reads as "not landed"
  when the landing is fine.
- **Write a branch:** `cloud_git` fetches, pulls and pushes commits. Commit with plain `git`, then push
  a `queue-*` branch: in a cloud chat, `cloud_git push` to `refs/heads/queue-<unix_ms>-<shortsha>` and
  check `origin/main` by hand; where the shell has push credentials, `npm run land`. `main` refuses a
  direct push and the Merge Train is its only writer; its rules are in [`LANDING.md`](./LANDING.md).
- **Drive the preview:** start the server on `0.0.0.0` in the background, show the port, then open the
  page. The cloud browser reaches the chat's own preview origin and nothing else, which is why a build
  is served there rather than a hand-made page. For the click recipe, the banners that eat a click and
  the dialogs that block one, read [`BROWSER_EVIDENCE.md`](./BROWSER_EVIDENCE.md).
- **Runner deltas:** the tool names above are Freebuff's; the platform delta pages are under
  [`docs/agent/platforms/`](../platforms/), and Codex CLI, Devin CLI and Aider read the root rule files
  directly and have no page there.
- **When the hours really are gone** — no chat open at all — the page is
  `AskKim/buffy` `agent/TOKEN_FREE_WORK.md`: what still works from a plain shell, and what has to wait for a
  window.
