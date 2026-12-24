# Sequence Online

Sequence Online is a web and iOS MVP for playing the Sequence board game online
or as a local pass-and-play game. It includes account sessions, guest invite
joins, lobby/team management, tap and drag play modes, timers,
reconnect/freeze behavior, save/resume, concede, rematch, and game history.

Current public MVP:

- Web: `https://sequence-online.vercel.app`
- API health: `https://sequence-api-production-8687.up.railway.app/health`

No secrets belong in this repository. Keep runtime values in local ignored env
files, Railway, Vercel, or Neon.

## Repository Layout

| Path | Purpose |
| --- | --- |
| `apps/web` | Next.js App Router client, game UI, auth pages, Playwright tests |
| `apps/mobile` | Expo SDK 57 iOS client, simulator tooling, mobile Jest tests |
| `packages/api` | Fastify server, Better Auth, tRPC HTTP/WS API, persistence, timers |
| `packages/client-state` | Shared redacted game-view state, fixtures, and rule-violation copy |
| `packages/design-tokens` | Shared light/dark palette and dimensions, plus web StyleX generation |
| `packages/game-logic` | Pure TypeScript rules engine shared by API, web, and mobile |
| `bruno` | Bruno API smoke collection for local auth/game requests |
| `docs` | Architecture, development, and deployment/operator documentation |
| `tools/git-hooks` | Local git hook installation and management scripts |

## Requirements

- Node from `.nvmrc` (`v26`)
- pnpm `10.34.10` or newer
- A Postgres/Neon connection string for API work
- Optional: a Neon test branch connection string for integration and Playwright
  tests

Install dependencies:

```bash
pnpm install
```

## Environment

The root `.env.example` lists all supported API and web variables.

For local API development, create a package-local env file because
`@sequence/api` scripts run from `packages/api` and use `node --env-file=.env`:

```bash
cp .env.example packages/api/.env
```

Fill in at least:

- `DATABASE_URL`
- `BETTER_AUTH_SECRET` with at least 32 characters
- `BETTER_AUTH_URL=http://localhost:3001`
- `WEB_ORIGIN=http://localhost:3000`

The web app defaults to `http://localhost:3001` and `ws://localhost:3001`, so
`apps/web/.env.local` is only needed when pointing at a non-default API.

The mobile app reads `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_WS_URL` through Expo
config and defaults to the same local API. Set those shell variables only for
non-default simulator sessions or release builds.

## Local Development

Run the API and web app in separate terminals:

```bash
pnpm --filter @sequence/api dev
pnpm --filter @sequence/web dev
```

Open `http://localhost:3000`.

For mobile simulator work, run the API when needed, start Metro, then build or
launch the Expo dev client:

```bash
pnpm --filter @sequence/api dev
EXPO_UNSTABLE_MCP_SERVER=1 pnpm --filter @sequence/mobile exec expo start --dev-client --host lan --port 8081
pnpm --filter @sequence/mobile ios
```

See `apps/mobile/AGENTS.md` for simulator launch fallbacks and MCP tooling.

Useful routes:

- `/` for the public landing page
- `/signup` and `/login` for email/password auth
- `/dashboard` for saved/resumable games
- `/create` for new remote or pass-and-play games
- `/join/<invite-code>` for invite preview and join
- `/game/<game-id>` for active play
- `/history` for logged-in aggregate records

## Common Commands

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm build
```

Package-specific commands:

```bash
pnpm --filter @sequence/game-logic test
pnpm --filter @sequence/api test
pnpm --filter @sequence/web test
pnpm --filter @sequence/web e2e
pnpm --filter @sequence/mobile test
pnpm --filter @sequence/client-state test
pnpm --filter @sequence/design-tokens test
```

`pnpm --filter @sequence/web e2e` loads the root `.env` and only starts its API
and web servers when `DATABASE_URL_TEST` is present. The suite runs one worker
against desktop Chromium and a 375px mobile viewport.

## Database and Migrations

Drizzle migrations live in `packages/api/drizzle`.

Generate migration SQL from schema changes:

```bash
pnpm --filter @sequence/api exec drizzle-kit generate
```

Apply migrations to the connection in `DATABASE_URL`:

```bash
pnpm --filter @sequence/api exec drizzle-kit migrate
```

For local verification, point `DATABASE_URL` at the Neon test branch or another
disposable database. Do not run local experiments against production.

## API Smoke Requests

The Bruno collection in `bruno/` exercises the local Better Auth and tRPC HTTP
surfaces. Start the API first, then open the collection in Bruno with the
`local` environment. See `bruno/README.md`.

## More Documentation

Start at [`docs/index.md`](docs/index.md) for the full documentation map. Key pages:

- `docs/architecture.md` - system boundaries and request/event flow
- `docs/game-rules.md` - the Sequence ruleset as implemented
- `docs/development.md` - local workflows, testing, and UI iteration
- `docs/configuration.md` - environment-variable reference
- `docs/deployment.md` - Railway/Vercel deployment and operator checks
- `docs/mobile-operator-runbook.md` - Apple/EAS/TestFlight/device operator steps
- `docs/api-reference.md` - tRPC API reference
- `docs/game-logic-reference.md` - rules engine API
- `docs/data-model.md` - database schema reference
- `docs/testing.md` - test layers and the test-database workflow
- `CONTRIBUTING.md` - contributor guide, quality gates, and commit convention
- `apps/web/README.md`, `apps/mobile/README.md`, `packages/api/README.md`,
  `packages/client-state/README.md`, `packages/design-tokens/README.md`,
  `packages/game-logic/README.md` - package details
- `bruno/README.md`, `tools/git-hooks/README.md` - API smoke collection and git hooks

## Continuous integration

Application CI generates Next route types, then checks types, lint, formatting, hermetic Vitest/mobile Jest tests
and production builds for ready PRs and main pushes. Docs and `.oat`-only changes
skip that workflow. The separate Docs workflow also reacts to the dependency and
Node-version inputs used to install its pinned checker. Both workflows have
read-only repository permissions; CI receives no live service credentials.

Database integration, Playwright and simulator checks remain explicit local or
operator gates. Their absence is not a passing integration result.

Changing a ready PR's base reruns applicable checks. Title/body edits skip their
jobs and use isolated concurrency groups, preserving useful in-flight validation.
Eligible runs keep the `verify` and `oat docs check` check names. Ignored draft or
title/body events use separate name expressions with `(event ignored)` fallbacks.
GitHub can display the unevaluated expression for a pre-allocation skip; either
representation stays separate from the eligible check names.
