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

Phases 1–5 of the preserved [implementation plan](Closer-Implementation-Plan.md) are implemented. Setup supports 2–12 players, optional names, relationships and English/Slovenian switching. Classic includes 46 bilingual questions with alternating turns, skipping and no repeats.

The pure selection engine uses a session seed, hidden intensity progression, weighted content selection and related follow-ups. A versioned localStorage snapshot restores settings, language, the current card, turn and random generator state after refresh. Invalid or unavailable storage falls back safely to an in-memory game. Names and session history stay in this browser; spoken answers are never collected.

For a two-player couple, the optional 18+ setup toggle enables a one-time After Dark invitation after at least 15 Classic cards and three attraction questions. Declining permanently dismisses it for that session. Accepting opens a darker layout with 20 bilingual questions, a portrait rotation hint and an optional portrait fallback. Exit After Dark returns to Classic at connection intensity while preserving seen cards. After Dark remains question-only in this release; physical challenge content and Blender production are deferred. Its transparent Three.js stage lazy-loads only after acceptance. A temporary 18.8 KB procedural GLB provides a seamless two-character idle loop; it is a runtime fixture, not the final Blender character pack. The manifest also includes an approach clip for testing idle/action cross-fades, without adding physical challenges to the deck.

## Deployment

Public repository: https://github.com/anzeLearns/Closer

Site: https://anzelearns.github.io/Closer/

GitHub Pages is configured for GitHub Actions. `.github/workflows/deploy-pages.yml` builds and deploys `dist` on each main push. CI additionally runs all responsive Playwright tests. Vite defaults to `/Closer/`; the deployment workflow explicitly sets `VITE_BASE_PATH=/Closer/`. `npm run check:base` verifies every generated entry-page asset path. No client-side routes are used, so direct loads and refreshes work at the site URL. Future model paths use `import.meta.env.BASE_URL`.

## Credentials and privacy

The application needs no API keys or secrets. Do not put credentials in `VITE_*` variables: Vite includes those in the public client bundle. Local environment files, private-key files, dependencies and build/test output are ignored by Git. GitHub Actions uses its built-in short-lived token with scoped permissions; no custom deployment token is needed. No analytics, account system, answer storage or network API is included.

## Layout and accessibility

Classic follows the prototype's soft violet/mint background, white rounded 420px shell, centered question, player-only name and fixed lower-right next button. Controls support keyboard use; reduced-motion preferences disable card transitions. Portrait phones, small phones, landscape phones, tablets and desktop are covered in both languages by end-to-end tests. System fonts avoid third-party font requests.

## Animation runtime (Phase 5)

React Three Fiber and Three.js are isolated in a lazy chunk, keeping Classic under the 250 KB compressed target. Only the first required GLB is fetched after acceptance. The fixed camera has no orbit controls, the canvas is transparent, DPR is capped at 1.75, and one hemisphere plus one directional light provide shading. A single mixer plays exact manifest clip names and uses 0.3-second idle/action cross-fades. Question cards return to idle. Hidden documents pause rendering; reduced-motion users see a static pose. Packs release geometries, materials and textures on unload, and pending requests are aborted.

Loading, WebGL failures, missing clips and model errors preserve a bilingual silhouette stage and usable Skip/Next/Exit controls. Character names remain visible alongside the pink/blue figures. Model URLs use Vite's base path. Tests parse the real fixture, exercise mixer cross-fades/disposal, and verify visible animation, transparent capped-DPR rendering, failure fallbacks and reduced motion in the browser.

To regenerate the temporary fixture without Blender:

```sh
node scripts/generate-runtime-preview.mjs
```

The generator uses the official [Three.js GLTFExporter](https://threejs.org/docs/pages/GLTFExporter.html). Replace the fixture and manifest entries with approved standing/seated/lying packs in Phase 6. Blender source files and production animations have not been created.
