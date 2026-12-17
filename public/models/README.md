# Animation models

This folder is reserved for the standing, seated, and lying GLB animation
packs. The After Dark runtime will resolve model URLs using Vite's base path
and load packs after the player accepts the invitation.

`runtime-preview.glb` is the temporary Phase 5 fixture for checking model
loading, animation playback, and crossfades. It contains two stylized geometric
mannequins and two looping clips.

| Clip | Duration |
| --- | --- |
| `IDLE_COUPLE_STAND_01` | 8 seconds |
| `STAND_APPROACH_FM_01` | 7 seconds |

Run `node scripts/generate-runtime-preview.mjs` from the repository root with
Node.js 22 and the project's dependencies installed to regenerate the fixture.
Replace the fixture with the Blender-authored animation packs in Phase 6.
