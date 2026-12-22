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

## Current scope

The starter exercise library is deliberately small and uses no third-party exercise images. The training photograph on the overview was generated for this project. Workouts record a set count, rep text, one weight, optional distance and duration per exercise; individual set weights, a running rest timer, accounts, synchronization and cloud deployment are not implemented yet. Save an in-progress workout to resume it later.

## Frontend

`app/trainetic.tsx` coordinates screen changes and `app/lib/training-data.ts` handles API requests. Screen components and shared controls live in `app/components`. The `editor` directory contains the routine and workout editor. The `exercises` directory contains the library, picker, shared filters and custom exercise form. See [DESIGN.md](DESIGN.md) for the styling conventions.

## Checks

- `npm run typecheck` runs strict TypeScript checks.
- `npm test` builds Next.js and checks storage, HTTP and MCP behavior.
- `npm run test:ui` builds Next.js and runs Playwright in headless Google Chrome at desktop and mobile sizes. It requires Chrome installed locally and port 31861 available. The tests use a separate SQLite database under `.next`.
