# Animation packs

The After Dark stage resolves model URLs using Vite's base path. Accepting the invitation loads `standing-pack.glb` and plays `IDLE_COUPLE_STAND_01` for question cards. The manifest maps the remaining clips for use by future action cards.

| Pack | Clip | Seconds |
| --- | --- | ---: |
| `standing-pack.glb` | `IDLE_COUPLE_STAND_01` | 8 |
| | `STAND_APPROACH_FM_01` | 7 |
| | `STAND_APPROACH_MF_01` | 7 |
| | `STAND_HUG_FRONT_01` | 8 |
| | `STAND_HUG_BEHIND_MF_01` | 8 |
| | `STAND_HUG_BEHIND_FM_01` | 8 |
| | `STAND_SLOW_DANCE_01` | 10 |
| | `STAND_KISS_01` | 8 |
| | `STAND_NECK_KISS_MF_01` | 8 |
| | `STAND_NECK_KISS_FM_01` | 8 |
| `seated-pack.glb` | `IDLE_COUPLE_SEATED_01` | 8 |
| | `SEATED_SIDE_LAP_FM_01` | 9 |
| | `SEATED_FACE_LAP_FM_01` | 9 |
| | `SEATED_PULL_CLOSER_MF_01` | 8 |
| | `SEATED_SLOW_DANCE_FM_01` | 10 |
| | `SEATED_ROLE_SWAP_01` | 9 |
| | `TRANSITION_STAND_TO_SEAT_01` | 7 |
| | `TRANSITION_SEAT_TO_LAP_FM_01` | 8 |
| `lying-pack.glb` | `IDLE_COUPLE_LYING_01` | 8 |
| | `LYING_SIDE_BY_SIDE_01` | 9 |
| | `LYING_MOVE_CLOSER_FM_01` | 9 |
| | `LYING_MOVE_CLOSER_MF_01` | 9 |

Use the [Blender pipeline](../../blender/README.md) to regenerate and validate the packs.

`runtime-preview.glb` is the small Phase 5 fixture used by the runtime unit tests. Regenerate it with `node scripts/generate-runtime-preview.mjs`.
