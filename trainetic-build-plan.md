# Trainetic MVP build plan

Build a mobile-friendly workout tracker with an authenticated MCP server that can manage each user's own data without a subscription requirement.

## Observed reference behavior

- Hevy routines contain ordered exercises and sets; the saved sample displays rep ranges and set counts. The editor offers weight, reps, rest timers and pinned notes.
- Exercise selection supports search and muscle/equipment filters, including strength and cardio activities. Profile statistics include duration, reps and a calendar.
- The saved routine offers edit, delete and link sharing. Starting and completing a workout on the web remains unverified.

## Build sequence

- [x] Build and verify the Next.js TypeScript app with Tailwind CSS and local SQLite.
- [x] Persist local training records in SQLite and cloud account records in PostgreSQL.
- [x] Add user authentication and isolate all data by account. Verify cross-user reads and writes are rejected.
- [x] Build a searchable exercise catalog and custom exercises. Verify strength and cardio entries can be found and created.
- [x] Build routine creation and editing with ordered exercises, sets, targets, notes and rest timers. Verify the saved routine reloads correctly.
- [x] Build workout logging from a routine or from scratch, including completed sets and relevant measurements. Verify an unfinished workout can be resumed and a completed one appears in history.
- [x] Add workout history and basic progress summaries. Verify totals against recorded sample workouts.
- [x] Implement an MCP server using the same application services, with authenticated, user-scoped tools for exercises, routines and workouts. Verify read and write operations from an MCP client and reject unauthorized access.
- [x] Run desktop and mobile flows, validation, account isolation and MCP permission tests.
- [ ] Verify a live hosted pilot against the selected domain and database. Keep signup limited to testers while email verification and recovery remain open.

## Deployment decisions

- Use the [deployment guide](DEPLOYMENT.md) to evaluate Vercel and Supabase PostgreSQL for a personal pilot.
- Better Auth provides email and password sign-in and OAuth 2.1 with PKCE for remote MCP. Local SQLite and stdio remain available without an account.
- Use the public-domain exercise catalog and original artwork described in [README.md](README.md).
