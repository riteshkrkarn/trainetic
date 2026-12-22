# Trainetic deployment and remote MCP

## Choose a mode

| Mode | Data | Sign-in | Assistant |
| --- | --- | --- | --- |
| Default local | SQLite on one computer | None | Local stdio via `mcp.js` |
| `npm run preview:cloud` | Temporary PostgreSQL via PGlite | Test email and password | HTTP on the same computer |
| Hosted cloud | Private PostgreSQL schema | Email and password | Streamable HTTP with OAuth 2.1 and PKCE |

Cloud accounts start empty. There is no background upload of SQLite history. The stdio server always uses the local database. For a cloud account, connect the assistant to the hosted HTTP endpoint.

## Hosting evaluation

For a personal pilot, Vercel serves the Next.js app and Supabase hosts PostgreSQL. [Vercel Hobby](https://vercel.com/legal/terms) is limited to personal or non-commercial use. Revisit the plan before a commercial launch. [Supabase Free](https://supabase.com/pricing) lists 500 MB per database, two active projects and pausing after a week of inactivity. Check current quotas before provisioning.

[Better Auth](https://better-auth.com/docs/plugins/oauth-provider) handles browser sessions, OAuth discovery, registration, consent and resource-specific access tokens. Using one provider keeps account IDs consistent and supports OAuth resource indicators without a separate token hook. Supabase supplies PostgreSQL. Its Auth and Data API services are unnecessary here. This design requires the application to operate the authentication service. Email verification, credential recovery and outbound email are outside this pilot. Use a controlled signup window and test accounts.

## Set up PostgreSQL

1. Use a dedicated database project. As a database administrator, create a [login role](https://supabase.com/docs/guides/database/postgres/roles) named `trainetic_app` with a unique random password. Leave superuser and `BYPASSRLS` disabled. Keep the password in a secret manager.
2. Create a schema named `trainetic` owned by that role. Keep the schema private and outside the Supabase Data API's exposed schemas. An administrator with permission to grant the role can run the following after creating it.

```sql
GRANT trainetic_app TO postgres;
CREATE SCHEMA trainetic AUTHORIZATION trainetic_app;
REVOKE ALL ON SCHEMA trainetic FROM PUBLIC, anon, authenticated;
```

3. Choose a direct PostgreSQL connection or the [Supabase session pooler](https://supabase.com/docs/guides/database/connecting-to-postgres) on port 5432. For the pooler, use the dashboard connection string with username `trainetic_app.<project-ref>`. URL-encode the password. Remove query parameters. The app sets the private schema on each connection, so transaction pooling is incompatible. Each hosted pool uses up to three connections. Monitor project connection limits as server instances scale.
4. Remote connections verify TLS certificates. If your endpoint requires the project's CA, supply its PEM text in `TRAINETIC_DATABASE_CA`. The app accepts actual line breaks and escaped newlines.

## Configure and migrate

Use the variable names in [.env.example](.env.example). Keep secrets in the server environment. Configure the same values in the shell running migrations and the intended Vercel environment. The migration script reads shell variables. Next.js also reads `.env.local` when running locally.

| Variable | Value |
| --- | --- |
| `TRAINETIC_MODE` | `cloud` for an account-based deployment. Vercel rejects local mode. |
| `TRAINETIC_DATABASE_URL` | Connection URL for the dedicated role |
| `TRAINETIC_ORIGIN` | Exact public HTTPS origin without a path or trailing slash |
| `BETTER_AUTH_SECRET` | A stable random secret unique to the environment. Generate 32 bytes or more. |
| `TRAINETIC_ALLOW_SIGNUP` | Set to `true` only while accepting new accounts. The default is closed. |
| `TRAINETIC_DATABASE_CA` | Optional CA certificate |

Install dependencies with `npm ci`. Back up the target database first. Run `npm run db:migrate` from the configured shell once per release that changes schema. It creates Better Auth tables and applies [row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) to training records. Each transaction sets an account ID from the verified session or token. Reads and writes also filter by that account.

Use the Vercel Next.js preset, a [supported Node.js release](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) such as 24.x, and the default build command. Use a stable domain for OAuth. Keep preview environments separate from production accounts, secrets and databases. Do not run migrations in a request handler or in each preview build.

## Use cloud sync

Sign in on two devices. After saving, return focus to the second device or choose **Sync now**. The app also refreshes when connectivity returns. A new version is assigned to each saved record. Concurrent updates to older versions return HTTP 409. Reopen the record and reapply your edits. Unsaved changes stay in the editor until you leave it. There is no offline write queue.

## Connect an assistant

Use an MCP client that supports [OAuth discovery and resource indicators](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization). Set the Streamable HTTP URL to `https://your-domain/api/mcp`. The server advertises protected resource metadata and supports dynamic registration, S256 PKCE, signed consent requests and audience-bound access tokens.

- `training:read` grants access to the eight read tools and training review prompt.
- `training:write` adds the four write tools and routine planning prompt. The approval screen leaves the write permission unchecked. Grant it only to trusted clients. A client may call save tools directly.
- `offline_access` allows a client to request refresh tokens. Browser sign-out and assistant consent are separate. Use **Connected assistants** to disconnect a client and block its future MCP requests.
- Before approving, check the redirect address and client ID. Client names are self-reported. Connected clients can send workout data to their model provider.
- When updating an existing record over MCP, send its latest `id` and `version`. Use `propose_routine` to send a draft for review.

## Verify a hosted pilot

Run the automated tests locally before release. The cloud suite exercises PostgreSQL semantics using an in-memory database. It cannot verify the provider's network, certificate chain or project configuration. On the selected HTTPS domain, repeat signup, a two-device save, a second-account isolation check, OAuth approval and disconnection before using personal data. Close signup once the intended testers have joined.
