"""Clean-import each GLB with Blender 4.3.2 and inspect finite skin geometry."""

import bpy, json, struct, math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def validate_exports():
    report = []
    for pack, count in [("standing", 11), ("seated", 8), ("lying", 4)]:
        path = ROOT / f"public/models/{pack}-pack.glb"
        data = path.read_bytes()
        assert data[:4] == b"glTF"
        length = struct.unpack_from("<I", data, 12)[0]
        doc = json.loads(data[20 : 20 + length])
        assert len(doc["skins"]) == 2
        assert len(doc["animations"]) == count
        assert len(data) < 8_000_000
        assert not doc.get("cameras")
        assert not any(
            "KHR_lights_punctual" in n.get("extensions", {}) for n in doc["nodes"]
        )
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.object.delete(use_global=False)
        for action in list(bpy.data.actions):
            bpy.data.actions.remove(action)
        bpy.ops.import_scene.gltf(filepath=str(path), import_pack_images=True)
        rigs = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
        assert rigs
        deps = bpy.context.evaluated_depsgraph_get()
        for frame in [1, 60, 120, 240]:
            bpy.context.scene.frame_set(frame)
            for obj in bpy.context.scene.objects:
                if obj.type != "MESH":
                    continue
                mesh = obj.evaluated_get(deps).to_mesh()
                assert all(math.isfinite(c) for vert in mesh.vertices for c in vert.co)
                obj.evaluated_get(deps).to_mesh_clear()
        report.append(
            {
                "pack": pack,
                "bytes": len(data),
                "clips": [a["name"] for a in doc["animations"]],
                "skins": len(doc["skins"]),
                "cleanImport": "passed",
            }
        )
    assert sum(item["bytes"] for item in report) < 20_000_000
    output = ROOT / "blender/validation-report.json"
    output.write_text(json.dumps(report, indent=2) + "\n")
    print("CLEAN_IMPORT_VALIDATED", json.dumps(report), flush=True)


if __name__ == "__main__":
    validate_exports()
