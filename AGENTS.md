# Repository Guidelines

## Project Structure & Module Organization
- Monorepo is managed by `nx`; all code lives under `packages/`.
- `packages/dashboard-builder` hosts the Vite/React UI (components, hooks, Zustand stores, Tailwind config).
- `packages/api` exposes the Express API and database models.
- `packages/data-layer` contains Cube.js schemas and analytics plumbing.
- `packages/core`, `packages/embed-sdk`, and `packages/embed-demo` provide shared types, embedding helpers, and sample integrations.
- Shared assets live in `public/`, while utility scripts sit in `scripts/` (database bootstrap, seeding, ClickHouse fixes).

## Build, Test, and Development Commands
- `npm run dev` starts all workspaces (frontend, API, data-layer) via Nx.
- `npm run dev:frontend`, `npm run dev:api`, `npm run dev:cube` run services individually on localhost.
- `npm run build`, `npm run lint`, `npm run test` execute the corresponding Nx targets for every package.
- Target a single module with `npx nx <target> <project>` (e.g., `npx nx test dashboard-builder`).
- Bring required services up with `npm run docker:up`; tear them down with `npm run docker:down`.

## Coding Style & Naming Conventions
- TypeScript is mandatory; keep modules typed and prefer explicit return types on exported APIs.
- Follow the root `eslint.config.js` (TypeScript + React Hooks rules). Run `npm run lint` before pushing.
- Use 2-space indentation, PascalCase for React components, camelCase for functions and variables, UPPER_SNAKE_CASE for constants, and kebab-case for file names unless the file exports a component.
- Co-locate component styles and tests beside the component in the same directory.

## Testing Guidelines
- Unit tests rely on Vitest; UI specs use `@testing-library/react` and API specs use `supertest`.
- `npm run test` exercises every workspace; use `npx nx test <project>` or each package’s `test:run` script for focused runs.
- Generate coverage with `npx nx test <project> --coverage` (or package `test:coverage`).
- Place test files next to the subject, named `<name>.spec.ts[x]`. Mock network and storage access to keep tests isolated.

## Commit & Pull Request Guidelines
- Write imperative, present-tense commit subjects (`Add widget filter`, `Fix ClickHouse auth`). Group related changes per commit and reference issues with `#id` when applicable.
- Pull requests should include: concise summary of intent, list of primary changes, tests executed (`npm run test`, Playwright runs, etc.), and relevant screenshots for UI updates.
- Request a reviewer for every PR, ensure lint/tests pass, and confirm database migrations or seed scripts in the description if altered.

## Environment & Data Setup Tips
- Use `npm run setup` for a full Docker-based bootstrap; fall back to `npm run db:init-local` and `npm run db:seed-local` for local PostgreSQL/ClickHouse instances.
- If schema changes land, refresh dependencies with `npm install` and reset Nx cache via `npx nx reset` before re-running builds.
