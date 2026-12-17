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

The [implementation plan](Closer-Implementation-Plan.md) covers the Classic and After Dark game modes, the animation runtime and the Blender asset pipeline. Setup supports 2–12 players, optional names, relationships and English/Slovenian switching. Classic includes 46 bilingual questions with alternating turns, skipping and no repeats.

The pure selection engine uses a session seed, hidden intensity progression, weighted content selection and related follow-ups. A versioned localStorage snapshot restores settings, language, the current card, turn and random generator state after refresh. Invalid or unavailable storage falls back safely to an in-memory game. Names and session history stay in this browser; spoken answers are never collected.

For a two-player couple, the optional 18+ setup toggle enables a one-time After Dark invitation after at least 15 Classic cards and three attraction questions. Declining permanently dismisses it for that session. Accepting opens a darker layout with 20 bilingual questions, a portrait rotation hint and an optional portrait fallback. Exit After Dark returns to Classic at connection intensity while preserving seen cards. After Dark question cards play the standing idle from the Phase 6 Blender assets. Action cards are planned for Phase 7.

## Deployment

Public repository: https://github.com/anzeLearns/Closer

Site: https://anzelearns.github.io/Closer/

GitHub Pages is configured for GitHub Actions. `.github/workflows/deploy-pages.yml` builds and deploys `dist` on each main push. CI additionally runs all responsive Playwright tests. Vite defaults to `/Closer/`, and the deployment workflow explicitly sets `VITE_BASE_PATH=/Closer/`. `npm run check:base` verifies every generated entry-page asset path. Direct loads and refreshes use the same site URL. Model paths use `import.meta.env.BASE_URL`.

## Credentials and privacy

The application needs no API keys or secrets. Do not put credentials in `VITE_*` variables: Vite includes those in the public client bundle. Local environment files, private-key files, dependencies and build/test output are ignored by Git. GitHub Actions uses its built-in short-lived token with scoped permissions; no custom deployment token is needed. No analytics, account system, answer storage or network API is included.

## Layout and accessibility

Classic follows the prototype's soft violet/mint background, white rounded 420px shell, centered question, player-only name and fixed lower-right next button. Controls support keyboard use; reduced-motion preferences disable card transitions. Portrait phones, small phones, landscape phones, tablets and desktop are covered in both languages by end-to-end tests. System fonts avoid third-party font requests.

## Animation runtime and Blender packs

React Three Fiber and Three.js are isolated in a lazy chunk, keeping Classic under the 250 KB compressed target. Only the first required GLB is fetched after acceptance. The fixed camera has no orbit controls, the canvas is transparent, DPR is capped at 1.75, and one hemisphere plus one directional light provide shading. A single mixer plays exact manifest clip names and uses 0.3-second idle/action cross-fades. Question cards return to idle. Hidden documents pause rendering; reduced-motion users see a static pose. Packs release geometries, materials and textures on unload, and pending requests are aborted.

Loading, WebGL failures, missing clips and model errors preserve a bilingual silhouette stage and usable game controls. Character names remain visible alongside the pink and blue figures. Phase 6 includes standing, seated and lying packs with 22 named clips. See the [pack inventory](public/models/README.md) and [Blender pipeline](blender/README.md).

Browser tests enter After Dark through the invitation and verify on-demand loading, motion, transparent capped-DPR rendering, fallbacks and reduced motion. A Playwright-only fixture plays every manifest clip at a phone viewport and checks the stage copy in English and Slovenian.
