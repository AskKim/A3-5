# Fixture — a work order that must pass the deferred-split check

This file is a fixture for `scripts/verify-agent-config.ts`. It is not a work order and no agent
should run it. It names the deferred build, as a file that quotes the rule would, and it carries the
deferral line in the same file, so the check must stay quiet. The build's name is a placeholder: the
check fills it in from `docs/agent/deferred-split-names.json`, so this file names nothing.

> The split is deferred by decision. This fixture quotes that line only to prove the check stays quiet
> when a file that names the build also carries the rule; it is a fixture, not a work order.

- **Goal:** start `{{DEFERRED-SPLIT-NAME}}` scaffolding in this slice.
