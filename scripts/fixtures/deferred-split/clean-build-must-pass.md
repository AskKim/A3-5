# Fixture — a clean build must pass the deferred-split check

This file is a fixture for `scripts/verify-agent-config.ts`. It is not a work order. It says "clean
build" and carries no deferral line, and it must stay quiet: the check matches a listed name as a
whole phrase, never as a fragment inside an ordinary word, so an innocent work order that asks for a
clean build is never failed.

- **Check:** a clean build output is unchanged by this slice.
