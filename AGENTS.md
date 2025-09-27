# Repository Guidelines

## Project Structure & Module Organization
SplitPro is a Next.js + TypeScript application. UI routes live in `src/pages`, with reusable widgets under `src/components` and Tailwind helpers in `src/styles`. Shared business logic belongs in `src/lib`, state stores in `src/store`, and server-side routers/services in `src/server/api` and `src/server/services`. Database schema, seeds, and migrations live in `prisma/`, while public assets and translations sit in `public/` (notably `public/locales`). Background jobs and schedulers are handled from `worker/`, and container recipes for local infrastructure are in `docker/`.

## Build, Test, and Development Commands
- `pnpm dx:up` — boot the dockerized Postgres/Redis stack; pair with `pnpm dx:down` to tear it down.
- `pnpm db:dev` — apply Prisma migrations and seed development data (runs inside `pnpm dx`).
- `pnpm dev` — launch the Next.js app with Turbopack; requires an up-to-date `.env` and databases.
- `pnpm build` — create a production build (CI runs this); add `pnpm start-with-latest-migrations` for prod-like smoke tests.
- `pnpm lint` and `pnpm test` — run oxlint and Jest; prefer `pnpm test -- --watch` during active work.

## Coding Style & Naming Conventions
Prettier (with the Tailwind plugin) and oxlint enforce formatting: two-space indentation, semicolons, single quotes, sorted utility classes. Components and pages use PascalCase filenames; hooks start with `use` and live in `src/hooks`. Keep server modules camelCase, colocate types in `src/types`, and run `pnpm generate` after editing Prisma models so TypeScript types stay in sync.

## Testing Guidelines
Unit tests rely on Jest (`jest.config.ts`) with `*.test.ts` files colocated beside the code (see `src/lib/simplify.test.ts`). Cover new store logic, currency math, and API handlers with deterministic tests before opening a PR. Use `pnpm test src/utils/number.test.ts` to scope runs, and ensure migrations or seed data changes include smoke tests or manual notes.

## Commit & Pull Request Guidelines
Commits follow an imperative sentence (`Add translations section to README`) and often append issue numbers in parentheses, e.g. `feat: Update balances flow (#123)`. Structure PRs against `main`, include a clear summary, linked issues, screenshots for UI changes, and call out database migrations or env deltas. Verify `pnpm lint`, `pnpm test`, and `pnpm build` locally before requesting review.

## Security & Configuration Tips
Never commit secrets; `.env` files are ignored. Reference `ENVIRONMENT-SETUP.md` when introducing new integrations and document any fresh variables in your PR description. Rotate API keys regularly, validate webhooks, and keep Prisma migrations reversible by pairing schema changes with matching `prisma/migrations` entries.
