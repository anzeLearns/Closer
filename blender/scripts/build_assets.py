"""Rebuild Closer's editable mannequin rigs and all MVP instruction loops.
Run with Blender 4.3.2 --background --factory-startup --python this-file.
No external models, textures, add-ons or simulations are needed.
"""

import bpy, math, sys, json
from pathlib import Path
from mathutils import Vector, Matrix, Quaternion

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).parent))
from validate_scene import validate_scene
from export_glb import export_pack

V = Vector
FPS = 30
PACKS = {
    "standing": [
        ("IDLE_COUPLE_FLOOR_LOTUS_01", 8),
        ("IDLE_COUPLE_STAND_01", 8),
        ("STAND_APPROACH_FM_01", 7),
        ("STAND_APPROACH_MF_01", 7),
        ("STAND_HUG_FRONT_01", 8),
        ("STAND_HUG_BEHIND_MF_01", 8),
        ("STAND_HUG_BEHIND_FM_01", 8),
        ("STAND_SLOW_DANCE_01", 10),
        ("STAND_KISS_01", 8),
        ("STAND_NECK_KISS_MF_01", 8),
        ("STAND_NECK_KISS_FM_01", 8),
    ],
    "seated": [
        ("IDLE_COUPLE_SEATED_01", 8),
        ("SEATED_SIDE_LAP_FM_01", 9),
        ("SEATED_FACE_LAP_FM_01", 9),
        ("SEATED_PULL_CLOSER_MF_01", 8),
        ("SEATED_SLOW_DANCE_FM_01", 10),
        ("SEATED_ROLE_SWAP_01", 9),
        ("TRANSITION_STAND_TO_SEAT_01", 7),
        ("TRANSITION_SEAT_TO_LAP_FM_01", 8),
    ],
    "lying": [
        ("IDLE_COUPLE_LYING_01", 8),
        ("LYING_SIDE_BY_SIDE_01", 9),
        ("LYING_MOVE_CLOSER_FM_01", 9),
        ("LYING_MOVE_CLOSER_MF_01", 9),
    ],
}
# Every rig uses identical rest coordinates and deform hierarchy; proportions live in mesh.
BONES = {
    "Root": ((0, 0, 0), (0, 0, 0.18), None),
    "Hips": ((0, 0, 0.94), (0, 0, 1.04), "Root"),
    "Spine": ((0, 0, 1.04), (0, 0, 1.16), "Hips"),
    "Spine1": ((0, 0, 1.16), (0, 0, 1.28), "Spine"),
    "Chest": ((0, 0, 1.28), (0, 0, 1.43), "Spine1"),
    "Neck": ((0, 0, 1.43), (0, 0, 1.54), "Chest"),
    "Head": ((0, 0, 1.54), (0, 0, 1.79), "Neck"),
}
for sign, side in [(-1, "L"), (1, "R")]:
    BONES.update(
        {
            f"Clavicle.{side}": ((0, 0, 1.40), (sign * 0.205, 0, 1.40), "Chest"),
            f"UpperArm.{side}": (
                (sign * 0.205, 0, 1.40),
                (sign * 0.275, 0, 1.12),
                f"Clavicle.{side}",
            ),
            f"LowerArm.{side}": (
                (sign * 0.275, 0, 1.12),
                (sign * 0.30, -0.025, 0.87),
                f"UpperArm.{side}",
            ),
            f"Hand.{side}": (
                (sign * 0.30, -0.025, 0.87),
                (sign * 0.305, -0.025, 0.76),
                f"LowerArm.{side}",
            ),
            f"UpperLeg.{side}": (
                (sign * 0.105, 0, 0.94),
                (sign * 0.105, -0.025, 0.52),
                "Hips",
            ),
            f"LowerLeg.{side}": (
                (sign * 0.105, -0.025, 0.52),
                (sign * 0.105, 0, 0.10),
                f"UpperLeg.{side}",
            ),
            f"Foot.{side}": (
                (sign * 0.105, 0, 0.10),
                (sign * 0.105, -0.14, 0.055),
                f"LowerLeg.{side}",
            ),
            f"Toe.{side}": (
                (sign * 0.105, -0.14, 0.055),
                (sign * 0.105, -0.205, 0.045),
                f"Foot.{side}",
            ),
        }
    )


def material(name, color, vertex=False):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Metallic"].default_value = 0.04
    p.inputs["Roughness"].default_value = 0.48
    if vertex:
        attr = m.node_tree.nodes.new("ShaderNodeVertexColor")
        attr.layer_name = "CloserGradient"
        m.node_tree.links.new(attr.outputs["Color"], p.inputs["Base Color"])
    return m


def character(role):
    arm = bpy.data.armatures.new(f"{role}_Deform")
    rig = bpy.data.objects.new(f"{role}_Rig", arm)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    for name, (h, t, parent) in BONES.items():
        b = arm.edit_bones.new(name)
        b.head = h
        b.tail = t
        b.use_deform = True
        if parent:
            b.parent = arm.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    rig.select_set(False)
    verts = []
    faces = []
    weights = []

    def ellipsoid(center, scale, bone, segments=16, rings=10, orient=None, chin=False):
        offset = len(verts)
        c = V(center)
        q = orient or Quaternion()
        for i in range(rings + 1):
            phi = math.pi * i / rings
            for j in range(segments):
                th = 2 * math.pi * j / segments
                z = math.cos(phi)
                jaw = 1 if not chin or z > -0.25 else 0.78 + 0.22 * (z + 1) / 0.75
                vec = V(
                    (
                        math.sin(phi) * math.cos(th) * scale[0] * jaw,
                        math.sin(phi) * math.sin(th) * scale[1],
                        z * scale[2],
                    )
                )
                # Subtle chin projects forwards; no face/anatomical details.
                if chin and z < -0.4:
                    vec.y -= 0.018 * (-z - 0.4)
                verts.append(c + q @ vec)
                weights.append(bone)
        for i in range(rings):
            for j in range(segments):
                a = offset + i * segments + j
                b = offset + i * segments + (j + 1) % segments
                faces.append((a, b, b + segments, a + segments))

    def capsule(h, t, r1, r2, bone):
        h = V(h)
        t = V(t)
        d = t - h
        c = (h + t) / 2
        ellipsoid(
            c,
            (r1, r2, d.length * 0.5 + r1 * 0.3),
            bone,
            orient=V((0, 0, 1)).rotation_difference(d.normalized()),
        )

    # Mesh silhouette differs subtly while the two deform rigs remain identical.
    female = role == "Female"
    wide = 0.93 if female else 1.07
    # Continuous fitted torso loft from pelvis through waist to shoulders.
    levels = [
        (0.82, 0.13, 0.095),
        (0.91, 0.165 if female else 0.15, 0.105),
        (1.02, 0.135, 0.09),
        (1.13, 0.115 if female else 0.14, 0.085),
        (1.26, 0.15 if female else 0.185, 0.10),
        (1.36, 0.18 if female else 0.205, 0.10),
        (1.42, 0.155 if female else 0.18, 0.085),
    ]
    off = len(verts)
    for z, rx, ry in levels:
        for j in range(24):
            a = 2 * math.pi * j / 24
            verts.append(V((rx * math.cos(a), ry * math.sin(a), z)))
            weights.append(
                "Hips"
                if z < 1.04
                else "Spine" if z < 1.16 else "Spine1" if z < 1.28 else "Chest"
            )
    for i in range(len(levels) - 1):
        for j in range(24):
            a = off + i * 24 + j
            b = off + i * 24 + (j + 1) % 24
            faces.append((a, b, b + 24, a + 24))
    faces.append(tuple(off + j for j in reversed(range(24))))
    faces.append(tuple(off + (len(levels) - 1) * 24 + j for j in range(24)))
    ellipsoid((0, 0, 1.48), (0.058, 0.058, 0.10), "Neck")
    ellipsoid(
        (0, -0.006, 1.655),
        (0.098 if female else 0.105, 0.094, 0.145),
        "Head",
        segments=24,
        rings=16,
        chin=True,
    )
    for sign, side in [(-1, "L"), (1, "R")]:
        for stem, r in [
            ("UpperArm", 0.065 * wide),
            ("LowerArm", 0.048 * wide),
            ("UpperLeg", 0.093 if female else 0.09),
            ("LowerLeg", 0.064 * wide),
        ]:
            name = f"{stem}.{side}"
            h, t, _ = BONES[name]
            capsule(h, t, r, r * 0.9, name)
        for bone, r in [
            (f"UpperArm.{side}", 0.067 * wide),
            (f"LowerArm.{side}", 0.050 * wide),
            (f"UpperLeg.{side}", 0.09),
            (f"LowerLeg.{side}", 0.065),
        ]:
            ellipsoid(BONES[bone][0], (r, r, r), bone, rings=8)
        ellipsoid((sign * 0.303, -0.025, 0.81), (0.038, 0.027, 0.077), f"Hand.{side}")
        ellipsoid((sign * 0.105, -0.065, 0.065), (0.062, 0.14, 0.062), f"Foot.{side}")
    mesh = bpy.data.meshes.new(f"{role}_BodysuitMesh")
    triangles = []
    for face in faces:
        for j in range(1, len(face) - 1):
            tri = (face[0], face[j], face[j + 1])
            if (verts[tri[1]] - verts[tri[0]]).cross(
                verts[tri[2]] - verts[tri[0]]
            ).length > 1e-10:
                triangles.append(tri)
    mesh.from_pydata(verts, [], triangles)
    mesh.update()
    obj = bpy.data.objects.new(f"{role}_Bodysuit", mesh)
    bpy.context.collection.objects.link(obj)
    for b in BONES:
        obj.vertex_groups.new(name=b)
    for i, b in enumerate(weights):
        obj.vertex_groups[b].add([i], 1, "REPLACE")
    # Smooth bend transitions across the torso's continuous rings.
    for i, vert in enumerate(verts):
        if i >= 24 * len(levels):
            break
        z = vert.z
        for n in ["Hips", "Spine", "Spine1", "Chest"]:
            obj.vertex_groups[n].remove([i])
        centers = [0.97, 1.10, 1.22, 1.35]
        ws = [max(0, 1 - abs(z - c) / 0.16) for c in centers]
        total = sum(ws)
        for n, w in zip(["Hips", "Spine", "Spine1", "Chest"], ws):
            if w:
                obj.vertex_groups[n].add([i], w / total, "REPLACE")
    colors = mesh.color_attributes.new(
        name="CloserGradient", type="BYTE_COLOR", domain="POINT"
    )
    lo = (0.50, 0.030, 0.12) if female else (0.05, 0.075, 0.42)
    hi = (1, 0.15, 0.35) if female else (0.17, 0.27, 1)
    for i, v in enumerate(verts):
        f = max(0, min(1, v.z / 1.8))
        colors.data[i].color = (*[lo[k] * (1 - f) + hi[k] * f for k in range(3)], 1)
    mesh.materials.append(material(f"{role}_Gradient", hi, True))
    for p in mesh.polygons:
        p.use_smooth = True
    mod = obj.modifiers.new("Deform only", "ARMATURE")
    mod.object = rig
    obj.parent = rig
    obj["role"] = role.lower()
    obj["silhouette"] = "adult faceless fitted bodysuit"
    rig["role"] = role.lower()
    # High-contrast facial and wardrobe details keep the original lightweight
    # rigs readable in the web stage without external textures.
    skin = material(f"{role}_Skin", (0.72, 0.30, 0.32) if female else (0.28, 0.42, 0.72))
    hair = material(f"{role}_Hair", (0.08, 0.025, 0.02) if female else (0.025, 0.018, 0.012))
    eye = material(f"{role}_Eyes", (0.96, 0.96, 0.96))
    pupil = material(f"{role}_Pupils", (0.015, 0.01, 0.02))

    def detail(name, loc, scale, mat, bone="Head", segments=16):
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=segments, ring_count=10, location=loc
        )
        item = bpy.context.object
        item.name = f"{role}_{name}"
        item.scale = scale
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        item.data.materials.append(mat)
        for poly in item.data.polygons:
            poly.use_smooth = True
        world = item.matrix_world.copy()
        item.parent = rig
        item.parent_type = "BONE"
        item.parent_bone = bone
        item.matrix_world = world
        return item

    # Face points toward -Y in the rest pose.
    for side in (-1, 1):
        detail("EyeWhite", (side * 0.038, -0.087, 1.69), (0.018, 0.010, 0.014), eye)
        detail("Pupil", (side * 0.038, -0.097, 1.69), (0.008, 0.004, 0.008), pupil)
    detail("HairCap", (0, 0.012, 1.765), (0.108, 0.102, 0.070), hair)
    # A small collar/neck accent adds clothing separation without changing the rig.
    detail("Collar", (0, -0.012, 1.485), (0.082, 0.070, 0.028), skin, bone="Neck")
    return rig, obj


def prop(name, loc, scale, mat, bevel=0.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        m = obj.modifiers.new("Soft upholstery edge", "BEVEL")
        m.width = bevel
        m.segments = 3
        bpy.ops.object.modifier_apply(modifier=m.name)
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def props(pack):
    mat = material("Charcoal upholstery", (0.10, 0.105, 0.125))
    if pack == "standing":
        wall = prop(
            "PROP_WALL_MARKER_01",
            (0, 1.1, 1.0),
            (2.3, 0.014, 2),
            material("Wall marker", (0.16, 0.15, 0.20)),
            0.005,
        )
        # The wall marker is an authoring guide, not a distracting permanent wall.
        wall.hide_render = True
        wall.hide_set(True)
        wm = wall.data.materials[0]
        wm.node_tree.nodes.get("Principled BSDF").inputs["Alpha"].default_value = 0.10
        wm.surface_render_method = "DITHERED"
    if pack == "seated":
        prop("PROP_COUCH_EDGE_01", (0, 0.30, 0.34), (2.25, 0.78, 0.28), mat, 0.07)
        prop("Couch_Back", (0, 0.66, 0.72), (2.25, 0.16, 0.66), mat, 0.06)
        # Separate minimal chair retained in the editable scene; only couch exported.
        chair = prop("PROP_CHAIR_01", (0, 0.30, 0.34), (0.65, 0.72, 0.28), mat, 0.06)
        chair.hide_render = True
        back = prop("Chair_Back", (0, 0.61, 0.72), (0.65, 0.16, 0.66), mat, 0.06)
        back.hide_render = True
    if pack == "lying":
        prop("PROP_BED_EDGE_01", (0, 0, 0.25), (2.15, 2.25, 0.18), mat, 0.07)
        prop("Bed_Base", (0, 0, 0.12), (2.04, 2.14, 0.12), mat, 0.035)


def smooth(x):
    x = max(0, min(1, x))
    return x * x * (3 - 2 * x)


def envelope(t):
    if t < 0.05:
        return 0
    if t < 0.47:
        return smooth((t - 0.05) / 0.42)
    if t < 0.55:
        return 1
    if t < 0.92:
        return 1 - smooth((t - 0.55) / 0.37)
    return 0


def solve(a, target, l1, l2, pole):
    delta = target - a
    d = max(0.001, min(delta.length, l1 + l2 - 0.001))
    axis = delta.normalized()
    p = pole - axis * pole.dot(axis)
    if p.length < 0.001:
        p = V((0, -1, 0)) - axis * axis.dot(V((0, -1, 0)))
    p.normalize()
    cos = max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))
    mid = a + axis * (l1 * cos) + p * l1 * math.sqrt(max(0, 1 - cos * cos))
    return mid, a + axis * d


def pose(
    role, mode, x, y, z=None, yaw=0, lean=(0, 0), hands=None, headlean=0, footshift=0
):
    # Coordinates are Blender Z-up, front=-Y. Each actor uses one coherent IK pose.
    female = role == "Female"
    height = 0.96 if female else 1.02
    hipz = (
        (0.94 * height if mode == "stand" else 0.59 if mode == "seat" else 0.44)
        if z is None
        else z
    )
    origin = V((x, y, hipz))
    q = Quaternion(V((0, 0, 1)), yaw)
    if mode == "lie":
        q = q @ Quaternion(V((1, 0, 0)), math.pi / 2)

    def point(p):
        return origin + q @ V((p[0], p[1], (p[2] - 0.94) * height))

    joints = {}
    for name, (h, t, parent) in BONES.items():
        joints[name] = [point(h), point(t)]
    # Root carries the pelvis displacement, while torso lean bends smoothly across spine.
    for name in ["Hips", "Spine", "Spine1", "Chest", "Neck", "Head"]:
        for j in [0, 1]:
            p = joints[name][j]
            factor = max(0, min(1, (BONES[name][j][2] - 0.94) / 0.70))
            p += q @ V((lean[0] * factor, lean[1] * factor, 0))
    joints["Head"][1] += q @ V((0, -headlean, -headlean * 0.35))
    # Root is positioned below hips to keep origins grounded in neutral stance.
    joints["Root"] = [
        origin + q @ V((0, 0, -0.94 * height)),
        origin + q @ V((0, 0, -0.76 * height)),
    ]
    for sign, side in [(-1, "L"), (1, "R")]:
        shoulder = point((sign * 0.205, 0, 1.40)) + q @ V(
            (lean[0] * 0.66, lean[1] * 0.66, 0)
        )
        clavhead = joints["Chest"][1].copy()
        joints[f"Clavicle.{side}"] = [clavhead, shoulder]
        if hands and side in hands:
            target = V(hands[side])
        else:
            target = (
                point((sign * 0.30, -0.045, 0.86))
                if mode == "stand"
                else (
                    point((sign * 0.26, -0.32, 0.90))
                    if mode == "seat"
                    else point((sign * 0.29, 0, 0.95))
                )
            )
        pole = q @ V((sign * 0.8, -0.4, -0.2))
        elbow, wrist = solve(shoulder, target, 0.289 * height, 0.253 * height, pole)
        joints[f"UpperArm.{side}"] = [shoulder, elbow]
        joints[f"LowerArm.{side}"] = [elbow, wrist]
        handdir = (target - elbow).normalized()
        joints[f"Hand.{side}"] = [wrist, wrist + handdir * 0.105]
        hip = origin + q @ V((sign * 0.105, 0, 0))
        if mode == "stand":
            ankle = V((x, y, 0.10)) + q @ V((sign * 0.11, footshift * sign, 0))
        elif mode == "seat":
            ankle = V((x, y, 0.10)) + q @ V((sign * 0.13, -0.43, 0))
        else:
            ankle = point((sign * 0.105, 0, 0.10))
        knee, ankle = solve(
            hip, ankle, 0.421 * height, 0.421 * height, q @ V((0, -1, 0.1))
        )
        joints[f"UpperLeg.{side}"] = [hip, knee]
        joints[f"LowerLeg.{side}"] = [knee, ankle]
        toe = ankle + q @ V((0, -0.14, -0.045))
        joints[f"Foot.{side}"] = [ankle, toe]
        joints[f"Toe.{side}"] = [toe, toe + q @ V((0, -0.065, -0.010))]
    return joints


def blend(a, b, f):
    return {name: [a[name][j].lerp(b[name][j], f) for j in [0, 1]] for name in BONES}


def build_pose(clip, t, role, pack):
    female = role == "Female"
    sign = -1 if female else 1
    f = envelope(t)
    sway = math.sin(t * math.tau) * 0.025
    if clip == "IDLE_COUPLE_FLOOR_LOTUS_01":
        # Rebuilt from the reference: both partners sit on their sit bones,
        # face inward, raise their knees and meet hands over the shared centre.
        female = role == "Female"
        x, y, z, yaw = (0.34, 0, 0.52, -math.pi / 2) if female else (-0.34, 0, 0.52, math.pi / 2)
        hands = {"L": (-0.04, -0.18, 0.88), "R": (0.04, -0.18, 0.88)}
        baseline = pose(role, "seat", x, y, z=z, yaw=yaw, hands=hands,
                        lean=(0, -0.025), headlean=0.02)
        for sg, sd in [(-1, "L"), (1, "R")]:
            hip = baseline[f"UpperLeg.{sd}"][0]
            knee = V((x - (0.30 if female else -0.30) + sg * 0.08, -0.25, 0.34))
            # Keep the ankle within the rig's two-bone reach so the solver
            # produces continuous shins and grounded feet.
            ankle = V((x + sg * 0.10, -0.43, 0.11))
            baseline[f"UpperLeg.{sd}"] = [hip, knee]
            baseline[f"LowerLeg.{sd}"] = [knee, ankle]
            toe = ankle + V((0, -0.10, -0.035))
            baseline[f"Foot.{sd}"] = [ankle, toe]
            baseline[f"Toe.{sd}"] = [toe, toe + V((0, -0.055, -0.01))]
        for name in ["Spine1", "Chest", "Neck", "Head"]:
            for j in [0, 1]:
                baseline[name][j].z += math.sin(t * math.tau) * 0.006
        return baseline
    baseline = pose(
        role,
        "stand" if pack == "standing" else "seat" if pack == "seated" else "lie",
        sign * 0.48,
        0,
    )
    if pack == "seated" and any(
        token in clip for token in ["SIDE_LAP", "FACE_LAP", "SLOW_DANCE"]
    ):
        baseline = pose(
            role,
            "stand" if female else "seat",
            -0.57 if female else 0,
            -0.15 if female else 0.14,
        )
    if clip.startswith("IDLE"):
        # Breathing and small reciprocal weight shifts; endpoints exactly identical.
        for name in ["Spine1", "Chest", "Neck", "Head"]:
            for j in [0, 1]:
                baseline[name][j].z += math.sin(t * math.tau) * 0.006
        return baseline
    target = baseline
    if pack == "standing":
        if "APPROACH" in clip:
            performer = female if "_FM_" in clip else not female
            target = pose(
                role,
                "stand",
                sign * (0.20 if performer else 0.48),
                -0.02 if performer else 0,
                yaw=-sign * math.pi / 2,
                lean=(0, -0.04),
                footshift=0.035,
            )
        elif "BEHIND" in clip or "NECK_KISS" in clip:
            performer = (not female) if "_MF_" in clip else female
            px = 0.065 if performer else 0
            py = 0.24 if performer else -0.10
            hands = (
                {"L": (-0.15, -0.13, 1.02), "R": (0.15, -0.13, 1.02)}
                if performer
                else None
            )
            neck = performer and "NECK" in clip
            crouch = (
                (0.94 * (0.96 if female else 1.02) - (0.04 if female else 0.15))
                if neck
                else None
            )
            target = pose(
                role,
                "stand",
                px,
                py,
                z=crouch,
                lean=(
                    0.09 if performer else 0,
                    -0.23 if neck else -0.17 if performer else 0,
                ),
                hands=hands,
                headlean=0.10 if neck else 0,
            )
        else:
            gap = 0.145 if "KISS" in clip else 0.23
            px = sign * gap + (sway if "DANCE" in clip else 0)
            yaw = -sign * math.pi / 2
            # Arms wrap around shoulders/upper back; never throat contact.
            hands = {"L": (-sign * 0.20, -0.13, 1.23), "R": (-sign * 0.20, 0.15, 1.18)}
            if "DANCE" in clip:
                hands = {"L": (0, -0.32, 1.24), "R": (-sign * 0.19, 0.12, 1.05)}
            target = pose(
                role,
                "stand",
                px,
                0,
                yaw=yaw,
                hands=hands,
                lean=(0, -0.055),
                headlean=0.045 if not female and "KISS" in clip else 0,
            )
    elif pack == "seated":
        if "STAND_TO_SEAT" in clip:
            baseline = pose(role, "stand", sign * 0.48, -0.22)
            target = pose(role, "seat", sign * 0.48, 0)
        elif "PULL_CLOSER" in clip:
            target = pose(
                role,
                "seat",
                sign * 0.18,
                0,
                lean=(-sign * 0.055, 0),
                hands=(
                    {"L": (-0.11, -0.11, 0.94), "R": (0.11, -0.12, 0.91)}
                    if not female
                    else None
                ),
            )
        elif "ROLE_SWAP" in clip:
            target = pose(role, "seat", -sign * 0.48, -0.02, lean=(0, -0.03))
        else:
            # Receiver is seated first. Performer settles on top of the thighs, not torso.
            if not female:
                target = pose(
                    role,
                    "seat",
                    0,
                    0.14,
                    hands={"L": (-0.17, -0.18, 0.87), "R": (0.17, -0.18, 0.87)},
                )
            else:
                side = "SIDE" in clip
                target = pose(
                    role,
                    "seat",
                    -0.03,
                    -0.20,
                    z=0.79,
                    yaw=math.pi / 2 if side else math.pi,
                    lean=(sway if "SLOW_DANCE" in clip else 0, -0.025),
                    hands=(
                        {"L": (-0.15, -0.12, 0.98), "R": (0.20, 0.14, 1.15)}
                        if side
                        else {"L": (0.22, 0.14, 1.15), "R": (-0.22, 0.14, 1.15)}
                    ),
                )
                if not side:
                    for sg, sd in [(-1, "L"), (1, "R")]:
                        hip = target[f"UpperLeg.{sd}"][0]
                        knee, ankle = solve(
                            hip,
                            V((sg * 0.36, -0.35, 0.10)),
                            0.404,
                            0.404,
                            V((sg, 0, 0.1)),
                        )
                        target[f"UpperLeg.{sd}"] = [hip, knee]
                        target[f"LowerLeg.{sd}"] = [knee, ankle]
                        toe = ankle + V((0, 0.14, -0.045))
                        target[f"Foot.{sd}"] = [ankle, toe]
                        target[f"Toe.{sd}"] = [toe, toe + V((0, 0.065, -0.010))]
    elif pack == "lying":
        performer = female if "_FM_" in clip else not female
        gap = 0.20 if ("MOVE_CLOSER" not in clip or performer) else 0.48
        target = pose(
            role,
            "lie",
            sign * gap,
            0,
            lean=(0, -0.02),
            hands=(
                {"L": (-0.05, -0.02, 0.57), "R": (0.05, -0.02, 0.57)}
                if "MOVE_CLOSER" in clip and performer
                else None
            ),
        )
    result = blend(baseline, target, f)
    if "ROLE_SWAP" in clip:
        offset = V((0, (-0.35 + sign * 0.24) * math.sin(math.pi * f), 0))
        for points in result.values():
            for point in points:
                point += offset
    return result


def apply_pose(rig, joints):
    matrices = {}
    right = (joints["Clavicle.R"][1] - joints["Clavicle.L"][1]).normalized()
    up = (joints["Neck"][0] - joints["Hips"][0]).normalized()
    forward = up.cross(right).normalized()
    up = right.cross(forward).normalized()
    base = Matrix((right, forward, up)).transposed().to_quaternion()
    for name, (h, t, parent) in BONES.items():
        a, b = joints[name]
        direction = b - a
        if direction.length < 0.0001:
            continue
        rest = rig.data.bones[name].matrix_local.to_quaternion()
        restdir = base @ rest @ V((0, 1, 0))
        rotation = restdir.rotation_difference(direction.normalized()) @ base @ rest
        # Rest lengths are retained; targets are solved within exact limb reach.
        desired = Matrix.LocRotScale(a, rotation, V((1, 1, 1)))
        matrices[name] = desired
        bone = rig.data.bones[name]
        kwargs = (
            {
                "parent_matrix": matrices[parent],
                "parent_matrix_local": rig.data.bones[parent].matrix_local,
            }
            if parent
            else {}
        )
        rig.pose.bones[name].matrix_basis = bone.convert_local_to_pose(
            desired, bone.matrix_local, invert=True, **kwargs
        )


def animate(rigs, pack):
    for clip, seconds in PACKS[pack]:
        last = seconds * FPS + 1
        for rig in rigs:
            rig.animation_data_create()
            rig.animation_data.action = None
            for track in rig.animation_data.nla_tracks:
                track.mute = True
            action = bpy.data.actions.new(f'{clip}__{rig["role"]}')
            rig.animation_data.action = action
            for pb in rig.pose.bones:
                pb.rotation_mode = "QUATERNION"
            # Three-frame authoring keys are sampled to every frame during glTF export.
            for frame in sorted(set(range(1, last + 1, 3)) | {last}):
                bpy.context.scene.frame_set(frame)
                apply_pose(
                    rig,
                    build_pose(
                        clip,
                        (frame - 1) / (last - 1),
                        "Female" if rig["role"] == "female" else "Male",
                        pack,
                    ),
                )
                for pb in rig.pose.bones:
                    pb.keyframe_insert("location", frame=frame, group=pb.name)
                    pb.keyframe_insert(
                        "rotation_quaternion", frame=frame, group=pb.name
                    )
                    pb.keyframe_insert("scale", frame=frame, group=pb.name)
            for curve in action.fcurves:
                for key in curve.keyframe_points:
                    key.interpolation = "LINEAR"
            rig.animation_data.action = None
            track = rig.animation_data.nla_tracks.new()
            track.name = clip
            strip = track.strips.new(clip, 1, action)
            strip.action_frame_start = 1
            strip.action_frame_end = last
            strip.extrapolation = "NOTHING"
            track.mute = True
        print("Authored", pack, clip, flush=True)
    for rig in rigs:
        for i, track in enumerate(rig.animation_data.nla_tracks):
            track.mute = i != 0
    bpy.context.scene.frame_set(1)


def preview_setup(pack):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.render.resolution_x = 960
    scene.render.resolution_y = 720
    scene.render.resolution_percentage = 100
    scene.world.color = (0.055, 0.035, 0.065)
    scene.render.image_settings.file_format = "PNG"
    scene.render.film_transparent = False
    bpy.ops.object.camera_add(
        location=(
            (2.4, -4.6, 1.8)
            if pack == "seated"
            else (0, -4.8, 2.4) if pack != "lying" else (0, -3.3, 4.0)
        )
    )
    cam = bpy.context.object
    cam.name = "ReviewCamera"
    target = V((0, 0, 0.9 if pack == "standing" else 0.7 if pack == "seated" else 0.38))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 2.8 if pack == "standing" else 3.0
    scene.camera = cam
    for name, loc, power, size in [
        ("Key", (-3, -4, 5), 550, 4),
        ("Fill", (3, -1, 3), 350, 3),
        ("Rim", (0, 3, 4), 650, 3),
    ]:
        bpy.ops.object.light_add(type="AREA", location=loc)
        light = bpy.context.object
        light.name = name
        light.data.energy = power
        light.data.shape = "DISK"
        light.data.size = size
        light.rotation_euler = (
            (target - light.location).to_track_quat("-Z", "Y").to_euler()
        )


def main():
    assert bpy.app.version[:3] == (4, 3, 2), "Rebuild using Blender 4.3.2"
    bpy.context.preferences.filepaths.save_version = 0
    requested = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    for pack in requested or PACKS:
        assert pack in PACKS
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.object.delete(use_global=False)
        for data in list(bpy.data.actions):
            bpy.data.actions.remove(data)
        scene = bpy.context.scene
        scene.unit_settings.system = "METRIC"
        scene.unit_settings.scale_length = 1
        scene.render.fps = FPS
        scene.frame_start = 1
        scene.frame_end = 301
        pair = [character("Female"), character("Male")]
        rigs = [p[0] for p in pair]
        props(pack)
        animate(rigs, pack)
        preview_setup(pack)
        scene["closer_pack"] = pack
        scene["closer_blender_version"] = "4.3.2"
        scene["closer_source"] = (
            "Procedural original mannequin model; editable deform rigs and baked actions"
        )
        if pack == "standing":
            bpy.ops.wm.save_as_mainfile(
                filepath=str(ROOT / "blender/master/closer-characters.blend"),
                compress=True,
            )
        source = ROOT / f"blender/packs/{pack}.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(source), compress=True)
        validate_scene()
        export_pack(ROOT / f"public/models/{pack}-pack.glb")
        # Every clip is rendered at neutral, contact and return from the fixed review camera.
        for clip, seconds in PACKS[pack]:
            for rig in rigs:
                for track in rig.animation_data.nla_tracks:
                    track.mute = track.name != clip
            if pack == "seated":
                use_chair = any(
                    token in clip for token in ["SIDE_LAP", "FACE_LAP", "SLOW_DANCE"]
                )
                for ob in scene.objects:
                    if ob.name.startswith(("PROP_CHAIR", "Chair_")):
                        ob.hide_render = not use_chair
                    if ob.name.startswith(("PROP_COUCH", "Couch_")):
                        ob.hide_render = use_chair
            for label, t in [("start", 0), ("contact", 0.55), ("return", 1)]:
                scene.frame_set(round(seconds * FPS * t) + 1)
                scene.render.filepath = str(
                    ROOT / f"blender/previews/{clip}-{label}.png"
                )
                bpy.ops.render.render(write_still=True)
        print("COMPLETE", pack, flush=True)


if __name__ == "__main__":
    main()
