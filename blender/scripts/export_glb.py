"""Export selected original deform rigs, mesh and props; merge same named NLA tracks."""

from pathlib import Path
import bpy


def export_pack(path):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type in {"MESH", "ARMATURE"} and not obj.get("export_guide_only"):
            obj.hide_set(False)
            obj.select_set(True)
    # Muted tracks are exported too by Blender's NLA exporter, with each track isolated.
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_frame_range=False,
        export_frame_step=1,
        export_force_sampling=True,
        export_skins=True,
        export_def_bones=True,
        export_leaf_bone=False,
        export_cameras=False,
        export_lights=False,
        export_materials="EXPORT",
        export_texcoords=False,
        export_normals=True,
        export_vertex_color="MATERIAL",
        export_optimize_animation_size=True,
        export_anim_slide_to_zero=True,
    )
    print("EXPORTED", path, path.stat().st_size, flush=True)


if __name__ == "__main__":
    import sys

    path = (
        sys.argv[sys.argv.index("--") + 1]
        if "--" in sys.argv
        else str(
            Path(bpy.data.filepath).parents[2]
            / "public/models"
            / f'{bpy.context.scene["closer_pack"]}-pack.glb'
        )
    )
    export_pack(path)
