# Trainetic

A workout tracker built with Next.js, React, TypeScript and Tailwind CSS v4. Local mode is the default and uses `data/trainetic.sqlite` for a single user. Optional cloud mode adds accounts, PostgreSQL, synchronization and remote MCP over OAuth.

## Run

Install Node.js 22.13 or newer, then in this folder run:

```powershell
npm install
npm run dev
```

Open http://127.0.0.1:3000. Leave the terminal running while using the app; press Ctrl+C to stop it. For a production build, run `npm run build` followed by `npm start`. Back up the `data` folder when the server and MCP process are stopped.

## Try accounts and synchronization

Run `npm run preview:cloud` and open http://127.0.0.1:31862. Use a test email and a disposable password. Sign in from another browser profile and try **Sync now**. Stopping the preview discards its in-memory PostgreSQL database. This leaves local workout history untouched. Close the preview before running tests.

See [Deployment and remote MCP](DEPLOYMENT.md) for the Supabase and Vercel evaluation, server settings, migration and OAuth instructions.

## Connect a local MCP client

Configure a stdio MCP server with `node` as the command and the absolute path to `mcp.js` as its argument. For example:

```json
{ "mcpServers": { "trainetic": { "command": "node", "args": ["D:/Projects/trainetic/mcp.js"] } } }
```

The [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) server uses stdio and shares the app's SQLite database. Adjust the path to match your checkout. If you set `TRAINETIC_DATA_DIR`, use the same absolute directory for the app and the client. Restart your MCP client after installing or updating the server.

Trainetic requires no subscription, API key or cloud account. It does not bundle an AI model. Your MCP client supplies the assistant and may send tool results to its provider. Only connect clients you trust to read and change your training data. This local single-user server has no login or remote OAuth.

### Assistant workflows

- In a client that supports MCP prompts, choose `plan_routine` and enter a request such as “Plan 30 minutes of upper body work with dumbbells at home. Skip overhead presses.” For clients with tools only, ask the assistant to use `propose_routine` for your request. Open **Routines** in Trainetic and choose **Review**. Edit and save the suggestion, go back to keep it pending, or dismiss it. Pending suggestions refresh when you open Routines or return to the window.
- Choose `review_training` with an optional month such as `2026-12` for a read-only review. Or ask the assistant to use `training_insights` and `analyze_workout` to compare completed sessions. The prompt asks it to check dates, missing values and partial months.

| MCP tools | Behavior |
| --- | --- |
| `list_exercises`, `get_exercise_guide` | Search names, aliases, muscles or equipment with `query`. Use an exercise `id` for its built-in guide. |
| `list_routines`, `list_workouts` | Filter routines by name with `query` or workouts by `status`, `from` and `to` (inclusive dates). |
| `suggest_routine` | Preview a plan without writing data. Accepts `goal`, `focus`, `equipment`, `minutes` and optional exercise names to `exclude`. |
| `propose_routine` | Add a pending `record` with `name`, `exercises` and optional `reason`. Use exact names from the local library. |
| `analyze_workout`, `training_insights`, `get_personal_records` | Compare a workout by `id`, compare a `month` with the prior month, or retrieve personal records. The last two accept an optional exact `exercise` name. |
| `save_exercise`, `save_routine`, `save_workout` | Write a `record` directly, bypassing review. Use a name to create or an existing ID to update. Supplying exercises replaces the entire list. |

List tools and personal records return 40 items by default. Set `limit` between 1 and 100 and pass `nextOffset` back as `offset` for more. Structured results include `items`, `total`, `offset` and `nextOffset`. The text result keeps the JSON array for older clients.

## Plan a routine without an assistant

Open **Routines** and choose **Suggest routine**. Choose a goal, focus, equipment and time budget. This local planner selects from a curated set of resistance exercises, prioritizing movements with completed reps in your history. It leaves weights blank. Time budgets are approximate and determine exercise and set counts. Skip a movement to rebuild the preview, or use **Review & edit** to customize the plan. Only **Save routine** adds it to your collection.

## Log a workout

Build a routine or start an empty workout. Add exercises, set the weight in kilograms and enter reps for each set. Use the set number to choose normal, warm-up, failure or drop. Routine rep targets appear as hints in a workout. Check off the sets you actually perform. Only checked sets are offered for copying in a later workout.

- The workout clock starts when you open a new workout. Pause freezes both clocks. Leave duration blank to use the elapsed time rounded up to minutes, or enter a manual duration.
- Checking a set starts its exercise's rest countdown. New strength exercises default to 90 seconds. Enter zero to disable it, add 15 seconds during a rest, or skip it.
- Use the arrows to change exercise order. Link adjacent exercises into a superset to move them together. A rest starts when all exercises in the round are checked, using the rest time of the exercise checked last.
- Use **Save for later** before leaving. Resume from History to continue with the saved elapsed and remaining rest times. Unsaved edits are lost on refresh.
- Use **Time and distance** to log cardio or other activities without a set count.

### Workout data

The web API and MCP accept ordered `setDetails` arrays on each exercise. Each set supports `type` (`normal`, `warmup`, `failure`, `drop`), `weight`, `reps`, `targetReps` and `completed`. Set `supersetWithNext` to true to link adjacent exercises. Workouts can carry `elapsedSeconds` and `restRemainingSeconds`. Older `sets`, `weight` and `reps` summaries remain readable. When both formats are present, `setDetails` takes priority.

## Exercise library

Choose an exercise in the library or use the information button in the picker to open a guide. The 896 built-in guides include instructions and highlighted muscle groups. The first 12 also have original AI-generated illustrations. Custom exercises remain separate. Opening an existing database adds the catalog once, retaining existing exercise IDs and giving custom entries priority over conflicting imports.

The catalog adapts 895 entries from the public-domain JSON in [Free Exercise DB](https://github.com/yuhonas/free-exercise-db#license--attribution) at [revision a304abf](https://github.com/yuhonas/free-exercise-db/tree/a304abf2afcf2d2e89db658431f2a1ae52b5ebf1) and adds a yoga guide. The import excludes entries without instructions, calorie estimates and third-party images. The project includes its own illustration sheet and schematic muscle charts. The guides are general references and have not been individually reviewed by a trainer.

Run `node scripts/import-exercises.mjs` to reproduce the bundled snapshot or supply the path to the pinned JSON as an argument. Running the app needs no external exercise API.

## Progress

Open **Progress** to explore completed workouts by month or exercise. Select a chart metric, a month or a training day to drill down. Calendar entries and personal records open the original workout.

**Training insights** compares logged totals for the selected month with the preceding calendar month. An ongoing month only includes what you have logged so far. In **History**, choose **Analyze** on a completed session to compare each movement with its most recent earlier session with recorded reps, time or distance. Repeated entries for one exercise are combined. For sessions on the same date, creation order breaks ties.

- Working sets exclude warm-ups and unchecked sets. Each primary muscle gets one count per working set. Multi-muscle exercises can contribute to several groups.
- Volume uses kilograms multiplied by performed reps. Rep ranges are targets and contribute no volume. The heaviest set requires a positive rep count.
- Duration uses session minutes for all exercises and exercise-level minutes when filtered. Distance is measured in kilometres.
- Personal records span all completed workouts, regardless of the selected month. They recalculate from the saved data after edits or deletions.

## Frontend

`app/trainetic.tsx` coordinates screen changes and `app/lib/training-data.ts` handles API requests. Screen components and shared controls live in `app/components`. The `editor` directory contains the routine and workout editor. The `exercises` directory contains the library, picker, shared filters and custom exercise form. See [DESIGN.md](DESIGN.md) for the styling conventions.

## Checks

- `npm run typecheck` runs strict TypeScript checks.
- `npm test` builds Next.js and checks workout calculations, planning, catalog upgrades, storage, HTTP and MCP behavior. A real stdio test client verifies the reference answers in [coach-evaluation.xml](test/coach-evaluation.xml) against isolated fixtures.
- `npm run test:ui` builds Next.js and runs Playwright in headless Google Chrome at desktop and mobile sizes. It requires Chrome installed locally.
- Both suites use disposable databases. Run them separately. Leave ports 31357, 31861, 31862 and 31863 free for the local app, PostgreSQL emulator and cloud-mode tests.
