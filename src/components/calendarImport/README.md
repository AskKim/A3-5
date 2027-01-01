# `src/components/calendarImport/` — Calendar Import Review

The calendar import review dialog split parts. Callers keep their public props and export names; behaviour, wording, ids and test selectors stay the same.

| File | Owns |
| --- | --- |
| `CalendarImportSections.tsx` | Thin entry that re-exports the dialog body and its refusal helpers. |
| `CalendarImportSectionsBody.tsx` | Thin entry; the dialog and its helpers live in `calendarImportBodyHelpers.tsx`. |
| `calendarImportBodyHelpers.tsx` | The calendar import dialog render: modal shell and chrome, date window, file picker, status and empty states, review list and apply panel. |
| `shared.ts` | Shared types, limits and small helpers for the calendar import review dialog. |
| `tasks.ts` | Works out the tasks each imported pairing implies, using the same dates as the Breeding page. |