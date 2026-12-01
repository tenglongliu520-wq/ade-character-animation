"""Refine the three smiling Ade models with longer mid- and lower faces."""
import argparse
import json
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


# Chin displacement, upper-face lift, mouth width multiplier and head clearance.
PROFILES = {
    "01-oval": (.033, .013, 1.14, .019),
    "02-soft-v": (.041, .017, 1.18, .024),
    "03-rounded-square": (.030, .011, 1.13, .017),
}
MOUTHS = ("Sculpted smile", "Soft open smile")
FACIAL_PARTS = ("Curved recorded eye", "Upper eyelid", "Lower eyelid", "Closed lash",
                "Double eyelid detail", "Small sculpted nose", "Sculpted brow")
FRONT_RAY = Vector((0, 1, 0))


def smooth(t):
    t = min(1, max(0, t))
    return t*t*(3-2*t)


def elongate(p, chin, upper):
    front = smooth((.145-p.y)/.185)
    lower = smooth((1.538-p.z)/.213)
    upper_face = smooth((p.z-1.414)/.154)
    z = p.z + front*(upper*upper_face-chin*lower)
    return Vector((p.x,p.y,z))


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


def measured_face(head, lip, left_eye, right_eye):
    chin = min(p.z for p in (head.matrix_world @ v.co for v in source_points(head))
               if abs(p.x)<.055 and p.y<.035)
    eye_height = sum((eye.matrix_world @ source_points(eye)[0].co).z
                     for eye in (left_eye,right_eye))/2
    mouth = [lip.matrix_world @ vertex.co for vertex in source_points(lip)]
    return {"under_eye_height":eye_height-chin,
            "mouth_width":max(point.x for point in mouth)-min(point.x for point in mouth)}


def adjust_face(scene, profile):
    chin, upper, mouth_width, clearance = profile
    face = bpy.data.objects["Soft tapered face"]
    lip = bpy.data.objects["Sculpted smile"]
    eyes = tuple(bpy.data.objects[f"Curved recorded eye {side}"] for side in ("left","right"))
    before = measured_face(face,lip,*eyes)
    move_mesh(face,lambda point:elongate(point,chin,upper))
    tree = surface_tree(face)
    for obj in face.parent.children:
        if obj.name.startswith(FACIAL_PARTS):
            move_mesh(obj,lambda point:elongate(point,chin,upper))
    for name in MOUTHS:
        def alter_mouth(point):
            point = elongate(point,chin,upper)
            x = point.x*mouth_width
            z = point.z
            old = tree.ray_cast(Vector((point.x,-1,point.z)),FRONT_RAY)[0]
            new = tree.ray_cast(Vector((x,-1,z)),FRONT_RAY)[0]
            if old is None or new is None:
                raise ValueError(f"Mouth projection outside face: {name}")
            return Vector((x,point.y+new.y-old.y,z))
        move_mesh(bpy.data.objects[name],alter_mouth)
    # Give the longer chin room above the collar throughout the head poses.
    for obj in face.parent.children:
        matrix=obj.matrix_parent_inverse.copy()
        matrix.translation.z+=clearance
        obj.matrix_parent_inverse=matrix
    neck=bpy.data.objects["Neck"]
    move_mesh(neck,lambda point: Vector((point.x,point.y,point.z+
        clearance*smooth((point.z-1.307)/.115))))
    scene.frame_set(1)
    after = measured_face(face,lip,*eyes)
    return {key:round(100*(after[key]/value-1),1) for key,value in before.items()}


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
    parser.add_argument("source",type=Path,help="Directory containing the three resting-smile Blender sources")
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
