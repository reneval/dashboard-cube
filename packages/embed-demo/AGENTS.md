# Repository Guidelines

## Project Structure & Module Organization
- `src/`: app code (React + TS)
  - `components/` reusable UI, `pages/` demos, `services/` API helpers, `data/` sample data, `styles/` CSS, `context/` auth.
- `e2e/`: Playwright tests (`*.spec.ts`) and `auth.setup.ts` for login state.
- `index.html`, `vite.config.ts`, `tsconfig.json`.
- Uses monorepo packages via aliases: `@dashboard/core`, `@dashboard/dashboard-builder`, `@dashboard/embed-sdk`.
 - Demo pages include `DashboardBuilder` integrating the builder package.

## Monorepo & Real Data Setup
- Configure real backend: copy `.env.example` → `.env` and set `VITE_API_URL` (e.g., `http://localhost:3000/api`).
- Start all required workspaces from the monorepo root:
  - `npm run dev --workspace=@dashboard/api` (real API, JWT + CORS enabled for `http://localhost:5175`).
  - `npm run dev --workspace=@dashboard/embed-demo` (this app).
- To use latest sources from internal packages, run or build them as needed:
  - `npm run build --workspace=@dashboard/core`
  - `npm run build --workspace=@dashboard/dashboard-builder`
  - `npm run build --workspace=@dashboard/embed-sdk`

## Build, Test, and Development Commands
- `npm run dev`: start Vite dev server on `http://localhost:5175`.
- `npm run build`: type-check (`tsc`) then build with Vite.
- `npm run preview`: preview production build.
- `npm run lint`: run ESLint on `src/`.
- `npm run test:e2e`: run Playwright tests (expects API at `VITE_API_URL` and dev server at 5175).
- Useful: `test:e2e:ui`, `test:e2e:debug`, `test:e2e:headed`, `test:e2e:chromium`, `test:e2e:report`.

## Coding Style & Naming Conventions
- TypeScript (strict), React 19, Vite.
- Imports use workspace aliases: `@dashboard/core`, `@dashboard/embed-sdk`, `@dashboard/dashboard-builder`.
- Components: PascalCase (`BasicEmbedding.tsx`); variables/functions: camelCase; folders/files under `src/`: lower-kebab-case or PascalCase for components.
- Indentation: 2 spaces; prefer named exports; avoid default unless ergonomic.
- Run `npm run lint` before pushing; fix lint errors/warnings.

## Dashboard Builder Usage
- Import from the package, not local copies:
  - Example: `import { DashboardCanvas, WidgetPalette, DashboardToolbar } from '@dashboard/dashboard-builder'`.
- Verify alias resolution in `vite.config.ts` points to the monorepo package source.
- Build or run the package when making changes: `npm run build --workspace=@dashboard/dashboard-builder`.
- Demo page: `src/pages/DashboardBuilder.tsx` shows end-to-end integration (toolbar, canvas, palette, Zustand stores).

## Testing Guidelines
- Framework: Playwright (`e2e/`), baseURL `http://localhost:5175`.
- Real data: ensure `@dashboard/api` is running and seeded for the test user.
- Auth setup: `e2e/auth.setup.ts` performs real login and writes `.auth/user.json`.
- Conventions: E2E specs `*.spec.ts`; shared helpers in `e2e/fixtures/`.
- Run locally with servers running: start API + app, then `npm run test:e2e`.

## Commit & Pull Request Guidelines
- Commits: concise, imperative subject; optional scope, e.g. `embed-demo: add filter controls`.
- PRs: include description, motivation, screenshots for UI changes, and steps to test with real API.
- Link issues (e.g., `Closes #123`); update `README.md` when adding pages/scripts.
- CI-ready: ensure `npm run build`, `npm run lint`, and `npm run test:e2e` pass locally.

## Security & Configuration Tips
- `.env`: set `VITE_API_URL` and `VITE_PORT`; never commit secrets.
- API must enable CORS for the dev origin and issue JWTs consumed by the Embed SDK.
- Avoid mock data in production; keep `src/services/` pointing at real endpoints.

## UI Troubleshooting
- Layout: ensure containers (e.g., canvas/chart) have explicit height; min-height `600px` is used in the builder wrapper.
- Palette/overlays: if hidden, increase z-index in local CSS or wrapper; check parent `overflow` styles.
- Theme/contrast: wrapper sets a white background; avoid dark-on-dark by verifying page-level styles in `src/styles/demo.css`.
- Responsiveness: use flexible widths and avoid fixed pixel widths in new components; test at 1280px and 1920px.
- Verify with Playwright: add assertions for visibility and layout to catch regressions.
