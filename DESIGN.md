# Trainetic design

Trainetic is a practical training journal for people recording workouts on a local machine. Its interface uses saturated cobalt and a warm orange accent against a light, neutral workspace. Condensed Barlow headings give the app a sporting voice, while Outfit carries functional text. The photographic panel uses an original AI-generated image created for this project; exercise symbols use Lucide icons.

The main workspace keeps navigation consistent, gives primary actions prominent placement, and uses restrained surface boundaries for forms and records. The exercise picker groups search, muscle, equipment, and activity filters above selectable results. Controls must remain usable by keyboard, and layouts collapse to a single column on smaller screens.

Avoid em dashes in interface copy. Do not introduce paid or restricted visual assets.

## Tailwind CSS and shared components

`app/globals.css` imports Tailwind v4 and declares the theme. Use utility classes in the component that owns the styling. Keep complete utility names in source so Tailwind can discover every variant.

- Use `font-display` for Barlow Condensed headings and numbers. The body inherits Outfit through `font-sans`.
- Use `bg-paper` for the workspace, `bg-shell` for navigation, `text-ink` for body copy, `text-muted` for supporting text and `border-line` for separators. Use `bg-cobalt` for primary actions and `text-accent` for orange details.
- Start with the phone layout. The `tablet:` breakpoint adds the persistent sidebar above 700px. The `desktop:` breakpoint adds the second column above 980px.
- Reuse `Button`, `Field`, `PageHeading`, `SectionHeading`, `ErrorMessage` and `EmptyState` from `app/components/ui.tsx`. For example, `<Button variant="outline" onClick={openPicker}>Add exercise</Button>` uses the secondary action style. Set `type="submit"` explicitly for form submissions.
- Use `RecordList` and `RecordRow` for list screens. Use `Dialog` for exercise selection and creation. Both exercise screens share `ExerciseFilters` and `filterExercises`.
