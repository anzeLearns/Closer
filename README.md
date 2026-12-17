# Closer

A mobile-first English/Slovenian conversation game. React, TypeScript and Vite; one shared phone, spoken answers, no backend.

## Run locally

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:5173/Closer/.

```sh
npm run lint
npm run test -- --run
npm run build
npm run check:base
npx playwright install chromium
npm run test:e2e
```

## Scope

Phases 1 and 2 of the preserved [implementation plan](Closer-Implementation-Plan.md) are implemented: one-screen setup for 2–12 players, optional names, relationships, live EN/SL switching, 46 bilingual Classic questions, alternating turns, skip, and a completion screen. Couple questions are filtered for friends and mixed groups. Blank names use localized defaults; names are kept in memory only. There are no answer fields.

Classic uses a simple non-repeating content-order selector. Hidden weighted intensity progression, seeded randomness, follow-ups, settings/session persistence, and recovery are deferred to Phase 3. Reloading starts a new session. After Dark is shown as unavailable in setup; its gate and runtime are deferred to Phase 4. No animation libraries, GLBs or Blender files are downloaded. Future interfaces and folders are reserved, without fake binary assets.

## Deployment

Public repository: https://github.com/anzeLearns/Closer

Site: https://anzelearns.github.io/Closer/

GitHub Pages is configured for GitHub Actions. `.github/workflows/deploy-pages.yml` builds and deploys `dist` on each main push. CI additionally runs all responsive Playwright tests. Vite defaults to `/Closer/`; the deployment workflow explicitly sets `VITE_BASE_PATH=/Closer/`. `npm run check:base` verifies every generated entry-page asset path. No client-side routes are used, so direct loads and refreshes work at the site URL. Future model paths use `import.meta.env.BASE_URL`.

## Credentials and privacy

The application needs no API keys or secrets. Do not put credentials in `VITE_*` variables: Vite includes those in the public client bundle. Local environment files, private-key files, dependencies and build/test output are ignored by Git. GitHub Actions uses its built-in short-lived token with scoped permissions; no custom deployment token is needed. No analytics, account system, answer storage or network API is included.

## Layout and accessibility

Classic follows the prototype's soft violet/mint background, white rounded 420px shell, centered question, player-only name and fixed lower-right next button. Controls support keyboard use; reduced-motion preferences disable card transitions. Portrait phones, small phones, landscape phones, tablets and desktop are covered in both languages by end-to-end tests. System fonts avoid third-party font requests.
