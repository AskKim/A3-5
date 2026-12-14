# Permissions: whose, and where they come from

The permissions talked about on this page belong to **the assistant who runs the loop** — what she may do on the owner's behalf while a plan is open. They are not a general grant to any agent that finds this page. Another agent's permissions come from its own agent files, or from the chat it is running in, unless those files already define them.

The list itself is not written here. It lives in the files that already hold it:

- `AGENTS.md` §8 — landing authority: an agent may commit and merge to `main`; the release command, release names, the release and APK workflows, and `AskKim/Pedigree` stay off limits.
- `FREEBUFF.md` — the rules of the runner the assistant works inside.
- `AGENT_EXPECTATIONS.md` (beside this page) — how a run reports what it did, and when it must push back instead of guessing.
- `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md` — why the live copy is never treated as scratch space.

If those files change, this page is still right: it points, it does not copy.
