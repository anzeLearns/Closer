# Closer Blender MVP assets

These are original editable Blender 4.3.2 scenes and exported glTF 2.0 animation packs, replacing the Phase 5 placeholder in the app. No downloaded character assets, textures, simulations or runtime subdivision are used.

## Sources and rebuild

- `master/closer-characters.blend`: shared female/male mannequin geometry, materials, identical deform rigs, and standing actions.
- `packs/standing.blend`, `seated.blend`, `lying.blend`: paired character scenes with synchronized named NLA tracks and relevant props.
- `scripts/build_assets.py`: reproducibly authors the scenes, baked deform-bone keys, GLBs, and neutral/contact/return review frames.
- `scripts/validate_scene.py`: validates version, frame rate, units, matching 23-bone hierarchy, weights, loops, constraints, and mesh/material/prop budgets.
- `scripts/export_glb.py`: selected-object GLB export, sampled at every frame, merging matching NLA track names across both rigs. Cameras/lights are review-only and excluded.
- `scripts/validate_exports.py`: imports each final GLB into a clean Blender scene and validates finite evaluated meshes, two skins, exact clip counts and file limits.

Use the official Blender **4.3.2** executable (macOS, Windows or Linux):

```sh
"$BLENDER_BIN" --background --factory-startup --python blender/scripts/build_assets.py
"$BLENDER_BIN" --background --factory-startup --python blender/scripts/validate_exports.py
"$BLENDER_BIN" --background blender/packs/standing.blend --python blender/scripts/validate_scene.py
"$BLENDER_BIN" --background blender/packs/seated.blend --python blender/scripts/validate_scene.py
"$BLENDER_BIN" --background blender/packs/lying.blend --python blender/scripts/validate_scene.py
```

To re-export an edited scene:

```sh
"$BLENDER_BIN" --background blender/packs/standing.blend --python blender/scripts/export_glb.py -- public/models/standing-pack.glb
```

All actions are 30 fps and 7–10 seconds, with a neutral lead-in, slow instruction movement, readable contact hold and matching first/last transforms. Source actions have three-frame keys; the GLB exporter samples every frame. There are no authoring constraints or IK-control bones to leak into exports. Analytic IK is evaluated offline when generating each pose, then baked to the shared deform hierarchy.

## Character and scene conventions

Adult faceless stylized mannequins use fitted opaque geometry and one vertex-colour gradient material each. The female silhouette is subtly narrower through shoulders and waist; the male is taller with broader shoulders. There are no explicit anatomical details. Name labels in the app retain identification independently of pink/blue colours. The forms deliberately resemble articulated mannequins, with rounded joints rather than photorealistic anatomy.

Each character uses `Root`, `Hips`, `Spine`, `Spine1`, `Chest`, `Neck`, `Head` and `.L/.R` pairs of `Clavicle`, `UpperArm`, `LowerArm`, `Hand`, `UpperLeg`, `LowerLeg`, `Foot`, `Toe`. Blender is Z-up, metric; glTF is Y-up. Both roots and mesh objects have unit scale and no object rotation. The front is Blender -Y / glTF +Z. Blender's review camera is fixed per pack; the app uses the corresponding fixed frontal, seated three-quarter or lying overhead angle, adapting distance to viewport aspect.

Standing contains 10 clips; seated contains 8 (including stand-to-seat); lying contains 4. The manifest lists all 22 exact names from the implementation plan. The seated pack includes a chair and couch in the same authored stage; runtime and review renders show the clip's selected prop. The wall is a translucent position guide shown only if requested by a manifest entry. The lying pack uses a low upholstered bed edge. Furniture nodes are switched without additional downloads.

## Validation and review

`validation-report.json` records final export sizes, exact clips and clean import results. Automated Three tests validate skinning, hierarchy, finite data, triangle/material limits, actual animated vertices and seamless endpoints for every clip. Browser tests render every production clip at phone size, check both character colours and motion, and retain no-download-before-acceptance/fallback/orientation/language checks. These are emulated browser checks, not claims of measured physical-phone fps.

The build renders all clips at neutral, contact and return frames under `previews/` (full-resolution frame files are regenerable and ignored). `previews/contact-sheet.jpg` and `previews/character-lineup.png` provide a compact visual review. Review renders were inspected for framing, character/prop contact and role readability; human art-direction approval is not implied by automated checks. The user can refine these editable MVP assets before a production art sign-off.

Phase 6 supplies assets and runtime mapping. New playable action-card content and its progression remain Phase 7; all animation clips can be exercised in the browser test fixture without exposing a development selector in the product.
