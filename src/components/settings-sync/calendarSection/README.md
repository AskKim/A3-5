# `src/components/settings-sync/calendarSection/` — Settings Calendar Section Parts

The render parts of the Settings calendar section, composed by `CalendarSection.tsx`. The section
keeps its props and export names; behaviour, wording, ids and test selectors stay the same.

| File | Owns |
| --- | --- |
| `CalendarSectionPart1.tsx` | The calendar destination mode choice: Google Calendar links with ICS fallback, an external calendar app or offline ICS only. |
| `CalendarSectionPart2.tsx` | The Google Calendar connect, calendar list, event fetch and disconnect controls. |
| `CalendarSectionPart3.tsx` | The incoming calendar import card: file or Google Calendar review, species fallback and task export entries. |
| `CalendarSectionPart4.tsx` | The automatic task dispatch, alarm lead times, Quiet Hours and morning digest controls. |
| `shared.ts` | `CalendarSectionProps`, the `Pick<SettingsSyncBindings, …>` slice, and the `H` type for the section hook. |

## Data and module owner

No data is owned here and no file opens storage. `CalendarSection.tsx` owns the quiet-hours and
alarm state hook, and `useSettingsSyncBindings.tsx` supplies the handlers and values. The Settings
screen owns the section's buttons and text; the section reads module gates such as `tasks`.
