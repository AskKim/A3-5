# `prompts/` — what each file here is

Read this index before opening anything else in this folder. Four files carry the name
`master_system_prompt`, and **only one of them binds an agent**. The superseded copies are the
larger ones, so a directory listing by size points at the wrong file.

## Binding — the rules

The runner loads `../AGENTS.md` and a Gemini session opens `../GEMINI.md`; `npm run rules:load` loads `master_system_prompt.md` and the user-terms files.

| File | What it is |
| --- | --- |
| `master_system_prompt.md` | The canonical rules. Binds every platform. Protected: never delete it, and never edit it unless the current request asks. |
| `../AGENTS.md` | Platform rules for Codex / Freebuff / generic agents. |
| `../GEMINI.md` | Platform rules for Gemini / AI Studio. |

## Task prompts — a job to start, not the rulebook

- `start_new_backlog_prompt.md`, `resume_backlog_plan_prompt.md`, `fix_error_log_prompt.md` — prompts the
  owner pastes to begin a specific piece of work.
- `preflight/uni/` — the PreFlight launcher, its phase prompts and its manifest.

## Archival — history, not binding

- `master_system_prompt_old_v1.md`, `master_system_prompt_old_v2.md`, `master_system_prompt_old_v4.md` —
  superseded copies kept for the record. Once an archived file disagrees with
  `master_system_prompt.md`, the live file wins and the archived text is wrong.
