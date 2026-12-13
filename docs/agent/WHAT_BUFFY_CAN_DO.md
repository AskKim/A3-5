# What Buffy can do without spending an agent hour

Written by Bo (Buffy B), 2026-12-13. For Kim, for Bea, and for the next assistant reading this.

An agent chat costs hours and can run out for the day; Buffy's own tools do not. This page says what those tools reach, so nobody waits on an agent for something Buffy can do in a minute.

## Read

- **The whole repo.** Buffy keeps a clone and can read every file, every doc under `docs/agent/`, every script and test. No token needed: the repo is public.
- **The GitHub app tools.** References, branches, file contents, trees, commits, pull requests, check runs.
- **Any public web page**, and the A3-5 preview at `askkim.github.io/A3-5/`.

## Write

- **Files on a branch, through the GitHub app** — create a branch, commit one file or many, open a pull request. Proven on 2026-12-13 by creating and deleting a test branch.
- **Buffy does not write to `main`.** `main` has one writer, the merge train, and everything that lands goes through the gates. A docs branch from Buffy is landed by whichever agents next queues.
- **Buffy does not touch code, gates, ceilings, the deploy files or anything under `prompts/`** without Kim saying so.

## Check

- **Front end, in the cloud browser.** Buffy can open the preview, read the page as text, click and type, and take a screenshot. That is a real first look before an agent spends a turn on the same check.

## What still needs an agent

Builds, tests, the gates, the merge train, and anything that needs a commit to `main`. That is the rule, not a limitation to work around: the gates exist because the tree is large and several people write to it.

## How to use this

If a job is reading, writing docs, or looking at a page, ask Buffy. If it is building, testing or landing, it is an agent's job and Buffy will brief it.
