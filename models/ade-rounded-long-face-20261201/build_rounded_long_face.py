"""Lengthen the three smiling Ade faces and round their chins."""
import argparse
import json
import math
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree



# Lower-face drop, upper-face lift, jaw widening and collar clearance.
PROFILES = {
    "01-oval": (.015, .015, .23, .012),
    "02-soft-v": (.016, .017, .26, .013),
    "03-rounded-square": (.014, .014, .198, .011),
}
MOUTHS = ("Sculpted smile", "Soft open smile")
FACIAL_PARTS = ("Curved recorded eye", "Upper eyelid", "Lower eyelid", "Closed lash",
                "Double eyelid detail", "Sculpted brow")
FRONT_RAY = Vector((0, 1, 0))


def smooth(t):
    t = min(1, max(0, t))
    return t*t*(3-2*t)


def reshape(point, drop, lift, jaw):
    front = 1 - smooth((point.y-.01)/.20)
    stretch = -drop + (drop + lift)*smooth((point.z-1.44)/.16)
    stretch *= 1 - smooth((point.z-1.74)/.20)
    lower = math.exp(-((point.z-1.30)/.146)**2)
    return Vector((point.x*(1+front*jaw*lower), point.y, point.z+front*stretch))


def source_points(obj):
    keys = obj.data.shape_keys
    return keys.reference_key.data if keys else obj.data.vertices


def surface_tree(face):
    points = [face.matrix_world @ vertex.co for vertex in source_points(face)]
    return BVHTree.FromPolygons(points,[tuple(p.vertices) for p in face.data.polygons])


def move_mesh(obj, transform):
    world = obj.matrix_world.copy()
    local = world.inverted()
    banks = [obj.data.vertices]
    if obj.data.shape_keys:
        banks.extend(key.data for key in obj.data.shape_keys.key_blocks)
    for vertices in banks:
        for v in vertices:
            v.co = local @ transform(world @ v.co)
    obj.data.update()


def measured_face(face, eyes):
    points = [face.matrix_world @ v.co for v in source_points(face)]
    chin = min(p.z for p in points if abs(p.x)<.055 and p.y<.035)
    eye_z = sum((eye.matrix_world @ source_points(eye)[0].co).z for eye in eyes)/2
    jaw = [abs(p.x) for p in points if abs(p.z-chin-.063)<.006 and p.y<.08]
    return {"eye_to_chin": eye_z-chin, "lower_jaw_width": 2*max(jaw)}


def attached_point(tree, point, x, z):
    origin = tree.ray_cast(Vector((point.x, -1, point.z)), FRONT_RAY)[0]
    target = tree.ray_cast(Vector((x, -1, z)), FRONT_RAY)[0]
    if origin is None or target is None:
        raise ValueError(f"Facial detail projects outside head at ({x:.3f}, {z:.3f})")
    return Vector((x, point.y+target.y-origin.y, z))


def adjust_face(scene, profile):
    drop, lift, jaw, clearance = profile
    face = bpy.data.objects["Soft tapered face"]
    eyes = tuple(bpy.data.objects[f"Curved recorded eye {side}"] for side in ("left", "right"))
    before = measured_face(face, eyes)
    move_mesh(face, lambda point: reshape(point, drop, lift, jaw))
    tree = surface_tree(face)

    for obj in face.parent.children:
        if obj.name.startswith(FACIAL_PARTS):
            move_mesh(obj, lambda point: reshape(point, drop, lift, jaw))

    def keep_mouth_width(original):
        point = reshape(original, drop, lift, jaw)
        return attached_point(tree, point, original.x, point.z)

    for name in MOUTHS:
        move_mesh(bpy.data.objects[name], keep_mouth_width)

    nose = bpy.data.objects["Small sculpted nose"]
    nose_heights = [(nose.matrix_world @ v.co).z for v in source_points(nose)]
    nose_center = (min(nose_heights)+max(nose_heights))/2

    def shape_nose(original):
        point = reshape(original, drop, lift, jaw)
        z = point.z-.14*(original.z-nose_center)
        visible = attached_point(tree, point, 1.23*original.x, z)
        visible.y -= .007
        return visible

    move_mesh(nose, shape_nose)

    # Keep the longer jaw above the collar in standing and animated poses.
    for obj in face.parent.children:
        matrix = obj.matrix_parent_inverse.copy()
        matrix.translation.z += clearance
        obj.matrix_parent_inverse = matrix
    neck = bpy.data.objects["Neck"]
    move_mesh(neck, lambda point: Vector((point.x, point.y, point.z+
        clearance*smooth((point.z-1.307)/.115))))
    scene.frame_set(1)
    after = measured_face(face, eyes)
    return {name: round(100*(after[name]/value-1), 1) for name, value in before.items()}


def render(scene, folder, complete):
    scene.frame_set(1)
    scene.render.engine = "CYCLES"
    scene.render.threads_mode="FIXED"
    scene.render.threads=5
    scene.cycles.samples = 14
    scene.cycles.use_denoising = True
    scene.render.film_transparent=True
    camera=scene.camera
    camera.data.type="ORTHO"
    views = [
        ("face-front",(0,-4,1.66),(0,0,1.65),1.03,660,680),
        ("face-quarter",(1.68,-3.55,1.66),(0,0,1.65),1.05,660,680),
    ]
    if complete:
        views += [
            ("front",(0,-5,1.12),(0,0,1.12),2.49,520,640),
            ("side",(5,0,1.12),(0,0,1.12),2.49,520,640),
            ("back",(0,5,1.12),(0,0,1.12),2.49,520,640),
        ]
    for name,position,target,scale,width,height in views:
        camera.location=position
        camera.rotation_euler=(Vector(target)-camera.location).to_track_quat("-Z","Y").to_euler()
        camera.data.ortho_scale=scale
        scene.render.resolution_x=width
        scene.render.resolution_y=height
        scene.render.resolution_percentage=100
        scene.render.filepath=str(folder/f"{name}.png")
        bpy.ops.render.render(write_still=True)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("source",type=Path,help="Directory containing the three elongated-smile Blender sources")
    parser.add_argument("output",type=Path)
    parser.add_argument("--variant",choices=tuple(PROFILES))
    parser.add_argument("--draft",action="store_true")
    args=parser.parse_args()
    measurements={}
    for name in ([args.variant] if args.variant else PROFILES):
        source=args.source.resolve()/name/f"ade-{name}.blend"
        bpy.ops.wm.open_mainfile(filepath=str(source))
        scene=bpy.context.scene
        scene.frame_set(1)
        measurements[name]=adjust_face(scene,PROFILES[name])
        folder=args.output.resolve()/name
        folder.mkdir(parents=True,exist_ok=True)
        if not args.draft:
            bpy.context.preferences.filepaths.save_version=0
            bpy.ops.wm.save_as_mainfile(filepath=str(folder/f"ade-{name}.blend"))
            for obj in scene.objects:
                obj.select_set(obj.type in ("MESH","EMPTY"))
            bpy.ops.export_scene.gltf(filepath=str(folder/f"ade-{name}.glb"),export_format="GLB",
                use_selection=True,export_animations=True,export_animation_mode="NLA_TRACKS",
                export_current_frame=True,export_morph=True,export_yup=True,
                export_vertex_color="ACTIVE",export_skins=False)
        render(scene,folder,not args.draft)
        print(f"{name}: {measurements[name]}",flush=True)
        if not args.draft:
            (folder/"proportions.json").write_text(json.dumps(measurements[name],indent=2)+"\n",encoding="utf-8")


if __name__=="__main__":
    main()
