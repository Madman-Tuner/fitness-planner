## Design Review Process
For any frontend change:
1. Briefly identify the current visual weaknesses.
2. Propose a cleaner and more consistent direction.
3. Implement the design with minimal complexity.
4. Preserve functionality unless behavior changes are explicitly requested.

# Repository Guidelines

## Project Structure & Module Organization
- `src/app/`: Next.js App Router pages, layout, PWA manifest, and API routes under `src/app/api/*`.
- `src/components/`: Client-side UI components. The main application surface lives here and should stay modular, readable, and visually consistent.
- `src/lib/`: Shared server/client helpers (Prisma client, HTTP helpers, Zod schemas, serializers).
- `prisma/`: Database schema (`schema.prisma`) and seed data (`seed.ts`).
- `public/`: Static assets, icons, and service worker (`sw.js`).
- `scripts/`: Operational scripts such as DB restore.

## Build, Test, and Development Commands
- `npm run dev`: Start local development server.
- `npm run build`: Production build (includes type checks).
- `npm run start`: Run production server from build output.
- `npm run lint`: Run ESLint across the repository.
- `npm run prisma:generate`: Generate Prisma client.
- `npm run prisma:push`: Sync Prisma schema to the configured database.
- `npm run db:seed`: Seed initial users/plans/exercises.
- `docker compose up -d --build`: Start app + Postgres + backup services.

## Coding Style & Naming Conventions
- Language: TypeScript (`strict` mode).
- Indentation: 2 spaces.
- Prefer trailing commas and double quotes to match the existing codebase.
- Components/types: `PascalCase` (`WorkoutApp`, `SessionExercise`).
- Variables/functions: `camelCase`.
- API route handlers: export named HTTP functions (`GET`, `POST`, `PATCH`, `DELETE`).
- Validate request payloads with Zod schemas in `src/lib/schemas.ts`.

## UI and Design Standards
- Treat UI quality as a first-class requirement, not as a cosmetic afterthought.
- Prefer a clean, calm, and modern interface over a developer-centric default look.
- Keep layouts structured and balanced with clear spacing, visual hierarchy, and consistent alignment.
- Avoid clutter, oversized borders, unnecessary gradients, loud colors, and inconsistent card/button/input styles.
- Use a restrained color palette. Prefer neutral surfaces with one consistent accent color.
- Typography must be clear and consistent:
  - strong page headings,
  - readable section titles,
  - subdued secondary text,
  - no random font-size jumps.
- Spacing must be deliberate and consistent. Prefer generous spacing over cramped layouts.
- Cards, buttons, inputs, dialogs, and navigation elements must follow one coherent style system across the app.
- Avoid mixing too many visual patterns in one screen.
- Prioritize usability:
  - obvious primary actions,
  - clear grouping of related content,
  - good contrast,
  - readable forms,
  - mobile-friendly layouts.
- Prefer improving existing components over adding more UI complexity.
- When changing UI, first identify visual weaknesses, then simplify and unify before adding new decoration.
- Do not change application behavior when the task is only about visual improvement.
- When asked to improve design, focus on:
  - spacing,
  - typography,
  - hierarchy,
  - consistency,
  - responsive behavior,
  - cleaner component styling.

## Frontend Implementation Rules
- Reuse shared UI patterns wherever possible.
- Do not introduce one-off styles when an existing component pattern can be extended.
- Keep components small and composable.
- Prefer editing the main UI in `src/components/` through reusable subcomponents rather than growing one large monolithic file.
- Ensure good mobile behavior and sensible desktop scaling.
- Avoid hardcoded pixel-heavy layouts unless there is a strong reason.
- Keep styling readable and maintainable.

## UX Expectations
- The interface should feel straightforward and solid.
- Important actions should be easy to find.
- Dense screens should be broken into clear sections.
- Forms should be easy to scan and complete.
- Feedback states should be obvious: loading, empty, success, and error states must feel intentional.
- Do not leave raw, unstyled fallback states in the UI.

## Testing Guidelines
- No automated test suite is configured yet.
- Required checks before merge: `npm run lint` and `npm run build`.
- For data-flow changes, verify manually via `/api/bootstrap` and key POST/PATCH endpoints.
- For UI changes, verify manually on both mobile-width and desktop-width layouts.
- When adding tests later, prefer colocated `*.test.ts`/`*.test.tsx` files near changed modules.

## Commit & Pull Request Guidelines
- Use Conventional Commit style:
  - `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`.
- Keep commits focused. Separate UI, API, schema, and infra changes when practical.
- PRs should include:
  - concise summary and motivation,
  - list of changed areas (UI/API/DB),
  - validation steps run (`lint`, `build`, DB commands),
  - screenshots/GIFs for UI changes,
  - migration/seed notes if Prisma schema changed.

## Security & Configuration Tips
- Node requirement: `>=20`.
- Copy `.env.example` to `.env`; never commit secrets.
- Backups are written to `./backups`; keep restore steps reproducible via `scripts/restore.sh`.
