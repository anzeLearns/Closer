"""Validate the editable Blender production source, not a filename stand-in."""

import bpy, json, math

REQUIRED = {"Root", "Hips", "Spine", "Spine1", "Chest", "Neck", "Head"} | {
    f"{stem}.{side}"
    for stem in [
        "Clavicle",
        "UpperArm",
        "LowerArm",
        "Hand",
        "UpperLeg",
        "LowerLeg",
        "Foot",
        "Toe",
    ]
    for side in ["L", "R"]
}


def validate_scene():
    scene = bpy.context.scene
    assert bpy.app.version[:3] == (4, 3, 2)
    assert scene.render.fps == 30
    assert scene.unit_settings.scale_length == 1
    rigs = [o for o in scene.objects if o.type == "ARMATURE"]
    assert len(rigs) == 2
    structures = []
    report = {
        "blender": bpy.app.version_string,
        "pack": scene.get("closer_pack"),
        "characters": [],
        "clips": [],
    }
    for rig in rigs:
        assert set(rig.data.bones.keys()) == REQUIRED
        structures.append(
            {b.name: b.parent.name if b.parent else None for b in rig.data.bones}
        )
        assert all(b.use_deform for b in rig.data.bones)
        assert not any(pb.constraints for pb in rig.pose.bones)
        mesh = next(o for o in scene.objects if o.type == "MESH" and o.parent == rig)
        tris = sum(len(p.vertices) - 2 for p in mesh.data.polygons)
        assert tris <= 25000
        assert len(mesh.data.materials) <= 2
        assert tuple(mesh.scale) == (1, 1, 1)
        assert all(abs(a) < 1e-6 for a in mesh.rotation_euler)
        assert all(v.groups for v in mesh.data.vertices)
        assert not any(
            n.type == "TEX_IMAGE"
            for m in mesh.data.materials
            for n in m.node_tree.nodes
        )
        report["characters"].append(
            {
                "role": rig["role"],
                "triangles": tris,
                "materials": len(mesh.data.materials),
                "bones": len(rig.data.bones),
            }
        )
        tracks = list(rig.animation_data.nla_tracks)
        assert tracks
        for track in tracks:
            action = track.strips[0].action
            assert not track.name.endswith(".001")
            # Every authored scalar channel must close exactly; glTF tests check baked output too.
            for curve in action.fcurves:
                assert (
                    abs(curve.keyframe_points[0].co.y - curve.keyframe_points[-1].co.y)
                    < 1e-4
                ), (track.name, curve.data_path)
        if not report["clips"]:
            report["clips"] = [t.name for t in tracks]
        else:
            assert report["clips"] == [t.name for t in tracks]
    assert structures[0] == structures[1]
    for obj in scene.objects:
        if obj.type == "MESH" and not obj.parent and not obj.get("export_guide_only"):
            assert sum(len(p.vertices) - 2 for p in obj.data.polygons) < 5000
    print("VALIDATED", json.dumps(report), flush=True)
    return report


if __name__ == "__main__":
    validate_scene()
