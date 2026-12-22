# Trainetic

A single-user workout tracker for your own computer, built with Next.js, React, TypeScript and Tailwind CSS v4. It runs locally and stores data in `data/trainetic.sqlite`.

## Run

Install Node.js 22.13 or newer, then in this folder run:

```powershell
npm install
npm run dev
```

Open http://127.0.0.1:3000. Leave the terminal running while using the app; press Ctrl+C to stop it. For a production build, run `npm run build` followed by `npm start`. Back up the `data` folder when the server and MCP process are stopped.

## Connect a local MCP client

Configure a stdio MCP server with `node` as the command and the absolute path to `mcp.js` as its argument. For example:

```json
{ "mcpServers": { "trainetic": { "command": "node", "args": ["D:/Projects/trainetic/mcp.js"] } } }
```

The tools list and save exercises, routines and workouts in the same local database. This is a local single-user server: it has no login or remote OAuth. Only connect MCP clients you trust with your workout data. The web server listens on loopback, not the public network.

## Log a workout

Build a routine or start an empty workout. Add exercises, set the weight in kilograms and enter reps for each set. Use the set number to choose normal, warm-up, failure or drop. Routine rep targets appear as hints in a workout. Check off the sets you actually perform. Only checked sets are offered for copying in a later workout.

- The workout clock starts when you open a new workout. Pause freezes both clocks. Leave duration blank to use the elapsed time rounded up to minutes, or enter a manual duration.
- Checking a set starts its exercise's rest countdown. New strength exercises default to 90 seconds. Enter zero to disable it, add 15 seconds during a rest, or skip it.
- Use the arrows to change exercise order. Link adjacent exercises into a superset to move them together. A rest starts when all exercises in the round are checked, using the rest time of the exercise checked last.
- Use **Save for later** before leaving. Resume from History to continue with the saved elapsed and remaining rest times. Unsaved edits are lost on refresh.
- Use **Time and distance** to log cardio or other activities without a set count.

### Workout data

The web API and MCP accept ordered `setDetails` arrays on each exercise. Each set supports `type` (`normal`, `warmup`, `failure`, `drop`), `weight`, `reps`, `targetReps` and `completed`. Set `supersetWithNext` to true to link adjacent exercises. Workouts can carry `elapsedSeconds` and `restRemainingSeconds`. Older `sets`, `weight` and `reps` summaries remain readable. When both formats are present, `setDetails` takes priority.

The starter library uses no third-party exercise images. The overview photograph was generated for this project. Accounts, synchronization and cloud deployment remain future work.

## Frontend

`app/trainetic.tsx` coordinates screen changes and `app/lib/training-data.ts` handles API requests. Screen components and shared controls live in `app/components`. The `editor` directory contains the routine and workout editor. The `exercises` directory contains the library, picker, shared filters and custom exercise form. See [DESIGN.md](DESIGN.md) for the styling conventions.

## Checks

- `npm run typecheck` runs strict TypeScript checks.
- `npm test` builds Next.js and checks storage, HTTP and MCP behavior.
- `npm run test:ui` builds Next.js and runs Playwright in headless Google Chrome at desktop and mobile sizes. It requires Chrome installed locally and port 31861 available. The tests use a separate SQLite database under `.next`.
