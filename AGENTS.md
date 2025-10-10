# Repository Guidelines

## Project Structure & Module Organization
This npm workspace hosts the Express + Prisma API under `backend/` and the Next.js 15 app under `frontend/`. Backend domain logic stays in `src/` (controllers, services, agents, middleware) with Prisma schema and seeds in `prisma/`. Frontend routes live in `src/app/`, reusable UI in `src/components/`, and shared state in `src/store/`. Ops references — `docs/`, `docker-compose*.yml`, `nginx/`, `scripts/init-db.sql` — cover deployment, proxies, and data seeding.

## Build, Test, and Development Commands
Run `npm run setup` once to install workspace dependencies. Use `npm run dev` for the full stack (API 8080, web app 3000). Build artifacts with `npm run build`, or target packages with `npm run build:backend` / `npm run build:frontend`. Backend routines rely on `npm run dev:backend`, `npm run test:backend`, `npm run lint:backend`, plus Prisma helpers like `npm run prisma:migrate` and `npm run prisma:seed`. Frontend iterations use `npm run dev:frontend` and `npm run lint:frontend`.

## Coding Style & Naming Conventions
TypeScript is mandatory in both workspaces. Match the prevailing two-space indentation, single quotes in Node files, and omit trailing semicolons in React modules. Backend files remain PascalCase (`AuthController.ts`) with camelCase exports for helpers; keep route handlers in `src/routes/` and shared utilities in `src/utils/`. Frontend React components stay in PascalCase with colocated styles, while hooks/utilities follow camelCase (e.g., `src/hooks/useNominaStore.ts`). Always run lint scripts and fix findings instead of suppressing rules.

## Testing Guidelines
The backend uses Jest (ts-jest) with suites in `backend/src/__tests__/` and `backend/tests/`; add new specs near their subject code and name them `*.spec.ts`. Run API tests with `npm run test:backend` and request coverage via `npm run test:backend -- --coverage`. Frontend automated tests are not yet scaffolded—when adding them, wire a `npm test` script in `frontend/` (e.g., React Testing Library) so `npm run test:frontend` succeeds. Document interim manual QA in pull requests until parity is reached.

## Commit & Pull Request Guidelines
Without git history, default to Conventional Commits (`feat:`, `fix:`, `chore:`) with concise scope descriptions. Each pull request should summarise the change, reference the ticket, state test/lint outcomes, and attach screenshots or curl samples when touching UX or APIs. Flag migrations (`npm run prisma:migrate`) and environment variable updates so deployers can coordinate releases.

## Security & Configuration Tips
Environment files follow the `.env.<environment>` pattern consumed in `backend/src/server.ts`; never commit secrets and handle rotations through secure channels. Review `CONFIGURACION.md` for current Traefik routing and database defaults before adjusting ingress rules or ports.
