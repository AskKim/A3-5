# Fixture — a work order that must fail the deferred-split check

This file is a fixture for `scripts/verify-agent-config.ts`. It is not a work order and no agent
should run it. It scopes the build that `AGENTS.md` §5.5 defers and it does not carry the deferral
line, so the check must report it. The build's name is a placeholder: the check fills it in from
`docs/agent/deferred-split-names.json`, so this file names nothing.

- **Goal:** start `{{DEFERRED-SPLIT-NAME}}` scaffolding in this slice.
- **Prompt (copy/paste):**

```text
TASK: scaffold {{DEFERRED-SPLIT-NAME}} and wire its first screen.
```
