# Repository Guidelines

## Project Structure & Module Organization
- `src/components` hosts reusable React views; widget-specific code lives in `src/components/widgets`, while filter and error handling live under dedicated folders.
- `src/stores` contains Zustand stores orchestrating dashboard state; shared business logic, adapters, and services live in `src/utils`, `src/adapters`, and `src/services`.
- Feature scaffolds and starter layouts reside in `src/templates`; static assets (icons, JSON presets) belong in `src/assets`.
- Vitest setup files sit in `src/test`; Vite, Tailwind, and TypeScript configs stay alongside the package root.

## Build, Test, and Development Commands
- `npm run dev` — start the Vite dev server with hot reload.
- `npm run build` — run the TS project references (`tsc -b`) and produce the production bundle.
- `npm run lint` — execute ESLint against the package; fix issues before pushing.
- `npm run preview` — serve the built bundle locally for smoke testing.
- `npm run test`, `npm run test:run`, `npm run test:coverage` — launch Vitest in watch, CI, and coverage modes respectively.

## Coding Style & Naming Conventions
- Stick to TypeScript, functional React components, and hooks; prefer composition over inheritance.
- Use 2-space indentation, single quotes, and keep props/state strongly typed with shared types in `src/utils` or `src/services`.
- Component files use `PascalCase.tsx`, Zustand stores use `camelCaseStore.ts`, and utility helpers use `camelCase.ts`.
- Run `npm run lint` after meaningful changes; ESLint enforces import order, unused symbols, and React best practices.
- Tailwind classes should emphasize consistency with tokens defined in `tailwind.config.js`; colocate component styles in the component file unless global.

## Testing Guidelines
- Write unit and rendering tests with Vitest and React Testing Library; mirror the production file name (e.g., `MetricCard.tsx` → `MetricCard.test.tsx`).
- Use `describe` blocks per component or store and prefer user-centric assertions (`screen.getByRole`) for UI.
- Run `npm run test:run` before submitting changes; ensure new functionality includes coverage or explain gaps.

## Commit & Pull Request Guidelines
- Follow the imperative mood seen in existing history (`init`, `Add X feature`); scope prefixes are optional but helpful in this monorepo (e.g., `builder: fix widget drag`).
- Each PR should link to the relevant Jira/GitHub issue, summarize functional changes, note testing performed, and include before/after screenshots for UI tweaks.
- Rebase on the latest main branch before requesting review and confirm CI (lint, test, build) passes locally.
