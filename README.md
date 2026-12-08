# Trainetic

A single-user workout tracker for your own computer, built with Next.js, React and TypeScript. It runs locally and stores data in `data/trainetic.sqlite`.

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

Run `npm run typecheck` for strict TypeScript checks. Run `npm test` to build Next.js and check storage, HTTP and MCP behavior. The `mcp.js` launcher remains available for existing MCP client configurations; its implementation is in TypeScript.
