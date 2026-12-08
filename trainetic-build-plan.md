# Trainetic MVP build plan

Build a mobile-friendly workout tracker with an authenticated MCP server that can manage each user's own data without a subscription requirement.

## Observed reference behavior

- Hevy routines contain ordered exercises and sets; the saved sample displays rep ranges and set counts. The editor offers weight, reps, rest timers and pinned notes.
- Exercise selection supports search and muscle/equipment filters, including strength and cardio activities. Profile statistics include duration, reps and a calendar.
- The saved routine offers edit, delete and link sharing. Starting and completing a workout on the web remains unverified.

## Build sequence

- [ ] Establish a TypeScript web application and local development setup; verify a clean install and production build.
- [ ] Model users, exercises, routines, planned sets, workouts and performed sets in a persistent database. Include weight, reps, duration and distance, units, notes, and rep ranges; verify data survives restart.
- [ ] Add user authentication and isolate all data by account; verify cross-user reads and writes are rejected.
- [ ] Build a searchable exercise catalog and custom exercises; verify strength and cardio entries can be found and created.
- [ ] Build routine creation and editing with ordered exercises, sets, targets, notes and rest timers; verify the saved routine reloads correctly.
- [ ] Build workout logging from a routine or from scratch, including completed sets and relevant measurements; verify an unfinished workout can be resumed and a completed one appears in history.
- [ ] Add workout history and basic progress summaries; verify totals against recorded sample workouts.
- [ ] Implement an MCP server using the same application services, with authenticated, user-scoped tools for exercises, routines and workouts; verify read and write operations from an MCP client and reject unauthorized access.
- [ ] Verify the complete flow on mobile and desktop, including accessibility, validation, persistence, account isolation and MCP error handling.

## Decisions to resolve during implementation

- Target Vercel for the web app and evaluate Supabase's free PostgreSQL, Auth and OAuth server for launch. Vercel Hobby is restricted to personal, non-commercial use; Supabase free projects may pause after inactivity.
- Use OAuth 2.1 with PKCE for remote MCP authorization, subject to client compatibility and implementation verification. App sign-in method remains to be chosen.
- Use only free-to-use exercise content and artwork. Evaluate the public-domain free-exercise-db, verify asset provenance before inclusion, and create original assets where needed.
