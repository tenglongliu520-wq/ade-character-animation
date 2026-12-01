"""Set a warm resting expression on the three long-face Ade models."""
import argparse
import json
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


# Bias for the existing smile shape, cheek lift, and extra rise at the corners.
VARIANTS = {
    "01-oval": (.52, .42, .0060),
    "02-soft-v": (.57, .45, .0063),
    "03-rounded-square": (.49, .47, .0058),
}
FRONT = Vector((0, 1, 0))


def basis_surface(face):
    basis = face.data.shape_keys.reference_key.data
    points = [face.matrix_world @ vertex.co for vertex in basis]
    faces = [tuple(poly.vertices) for poly in face.data.polygons]
    return BVHTree.FromPolygons(points,faces)


def bias_shape(obj, name, strength, keep=()):
    """Move Basis and relative targets by the same vector, preserving their deltas."""
    keys=obj.data.shape_keys.key_blocks
    movement=[(target.co-origin.co)*strength for origin,target in zip(keys[0].data,keys[name].data)]
    for vertex,delta in zip(obj.data.vertices,movement):
        vertex.co+=delta
    for key in keys:
        if key.name in keep:
            continue
        for vertex,delta in zip(key.data,movement):
            vertex.co+=delta
    obj.data.update()


def soften_mouth(obj, surface, uplift):
    world=obj.matrix_world.copy()
    local=world.inverted()
    basis=[world @ v.co for v in obj.data.shape_keys.reference_key.data]
    left=min(p.x for p in basis)
    right=max(p.x for p in basis)
    mid=(left+right)*.5
    span=(right-left)*.5
    # Use each strip column's neutral coordinate to keep the lip and opening aligned
    # in every mouth pose. A broad arc keeps the corners from forming sharp hooks.
    adjustments=[]
    for point in basis:
        u=min(1,abs((point.x-mid)/span))
        adjustments.append(uplift*u*u*(2-u*u))
    for bank in [obj.data.vertices,*[key.data for key in obj.data.shape_keys.key_blocks]]:
        for vertex,amount in zip(bank,adjustments):
            pos=world @ vertex.co
            old=surface.ray_cast(Vector((pos.x,-1,pos.z)),FRONT)[0]
            new=surface.ray_cast(Vector((pos.x,-1,pos.z+amount)),FRONT)[0]
            if old is None or new is None:
                raise ValueError(f"Lip no longer follows face: {obj.name}")
            vertex.co=local @ Vector((pos.x,pos.y+new.y-old.y,pos.z+amount))
    obj.data.update()


def smile_lift(obj):
    world=obj.matrix_world
    coords=[world @ v.co for v in obj.data.shape_keys.reference_key.data]
    # Lip vertices are arranged in pairs along a single continuous strip.
    center=(coords[48].z+coords[49].z)*.5
    corners=(coords[0].z+coords[1].z+coords[-2].z+coords[-1].z)*.25
    return round(corners-center,5)


def apply_expression(scene, profile):
    smile,cheek,uplift=profile
    face=bpy.data.objects["Soft tapered face"]
    lip=bpy.data.objects["Sculpted smile"]
    before=smile_lift(lip)
    bias_shape(face,"cheekLift",cheek)
    surface=basis_surface(face)
    for name in ("Sculpted smile","Soft open smile"):
        mouth=bpy.data.objects[name]
        bias_shape(mouth,"smile",smile)
        soften_mouth(mouth,surface,uplift)
    for side in ("left","right"):
        bias_shape(bpy.data.objects[f"Lower eyelid {side}"],"smileSquint",.12,keep=("blink",))
    scene.frame_set(1)
    after=smile_lift(lip)
    assert after>before+.006,(before,after)
    return {"corner_height_before":before,"corner_height_after":after}


def render(scene, folder, draft):
    scene.frame_set(1)
    scene.render.engine="CYCLES"
    scene.cycles.samples=16
    scene.cycles.use_denoising=True
    scene.render.film_transparent=True
    camera=scene.camera
    camera.data.type="ORTHO"
    views=[("face-front",(0,-4,1.66),(0,0,1.65),1.03,660,680)]
    if not draft:
        views.extend([
            ("face-quarter",(1.68,-3.55,1.66),(0,0,1.65),1.05,660,680),
            ("front",(0,-5,1.12),(0,0,1.12),2.49,520,640),
            ("side",(5,0,1.12),(0,0,1.12),2.49,520,640),
            ("back",(0,5,1.12),(0,0,1.12),2.49,520,640),
        ])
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
    parser.add_argument("source",type=Path)
    parser.add_argument("output",type=Path)
    parser.add_argument("--variant",choices=tuple(VARIANTS))
    parser.add_argument("--draft",action="store_true")
    args=parser.parse_args()
    measurements={}
    for name in ([args.variant] if args.variant else VARIANTS):
        bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()/name/f"ade-{name}.blend"))
        scene=bpy.context.scene
        scene.frame_set(1)
        measurements[name]=apply_expression(scene,VARIANTS[name])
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
        render(scene,folder,args.draft)
        print(name,measurements[name],flush=True)
    if not args.draft:
        (args.output/"smile-verification.json").write_text(
            json.dumps(measurements,indent=2)+"\n",encoding="utf-8")


if __name__ == "__main__":
    main()
