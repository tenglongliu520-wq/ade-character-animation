"""Build three rig-preserving face variants from the released Ade Blender source."""
import argparse
from math import pi, sin, exp, copysign
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image


PROFILES = {
    "01-oval": {
        "jaw": (0.94, 0.86, 0.85, 0.89, 0.96, 1.0),
        "chin": 0.018, "tilt": 0.0015, "crease": 0.014, "smile": 0.0025,
    },
    "02-soft-v": {
        "jaw": (0.78, 0.77, 0.80, 0.87, 0.96, 1.0),
        "chin": 0.017, "tilt": 0.0065, "crease": 0.016, "smile": 0.004,
    },
    "03-rounded-square": {
        "jaw": (1.21, 1.10, 0.91, 0.86, 0.95, 1.0),
        "chin": 0.012, "tilt": -0.001, "crease": 0.0145, "smile": 0.002,
    },
}
HEIGHTS = (1.337, 1.393, 1.451, 1.498, 1.55, 1.605)
FEATURE_PREFIXES = (
    "Curved recorded eye", "Upper eyelid", "Lower eyelid", "Closed lash",
    "Sculpted brow", "Sculpted smile", "Soft open smile", "Small sculpted nose",
)


def smoothstep(t):
    t = max(0.0, min(1.0, t))
    return t*t*(3-2*t)


def jaw_scale(z, values):
    for i, high in enumerate(HEIGHTS[1:]):
        if z <= high:
            blend = smoothstep((z-HEIGHTS[i])/(high-HEIGHTS[i]))
            return values[i]*(1-blend)+values[i+1]*blend
    return values[-1]


def face_position(p, profile):
    x,y,z = p
    front = smoothstep((0.065-y)/0.235)
    width = 1+(jaw_scale(z, profile["jaw"])-1)*front
    chin = profile["chin"]*exp(-((z-1.357)/0.083)**2)*front
    eye_tilt = profile["tilt"] * max(-1,min(1,(abs(x)-.145)/.068))
    eye_tilt *= exp(-((z-1.590)/.087)**4)*front*smoothstep(abs(x)/.070)
    cheek = .010*exp(-((abs(x)-.197)/.075)**2-((z-1.497)/.069)**2)*front
    return Vector((x*width,y+cheek,z-chin+eye_tilt))


def deform_object(obj, transform):
    world = obj.matrix_world.copy()
    local = world.inverted()
    # Transform both source vertices and absolute key coordinates.
    for vertex in obj.data.vertices:
        vertex.co = local @ transform(world @ vertex.co)
    if obj.data.shape_keys:
        for key in obj.data.shape_keys.key_blocks:
            for vertex in key.data:
                vertex.co = local @ transform(world @ vertex.co)
    obj.data.update()


def face_bvh(head):
    coords = [head.matrix_world @ p.co for p in head.data.shape_keys.key_blocks["Basis"].data]
    return BVHTree.FromPolygons(coords,[polygon.vertices[:] for polygon in head.data.polygons])


def srgb(rgb):
    return tuple(((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in rgb)


def smooth_mask(value,low,high):
    t=np.clip((value-low)/(high-low),0,1)
    return t*t*(3-2*t)


def paint_eyes():
    """Rebuild the iris and upper lash on the existing curved, animated eye mesh."""
    for side,direction in (("left",1),("right",-1)):
        eye=bpy.data.objects[f"Curved recorded eye {side}"]
        uv=eye.data.uv_layers.active.data
        points={loop.vertex_index:uv[loop.index].uv[:] for loop in eye.data.loops}
        perimeter=(len(points)-1)//18
        outline=np.array([points[i] for i in range(len(points)-perimeter,len(points))])
        u,v=np.meshgrid(np.linspace(0,1,512),np.linspace(1,0,512))
        upper=np.full(u.shape,-1.)
        for p,q in zip(outline,np.roll(outline,-1,axis=0)):
            if abs(q[0]-p[0])<1e-7:
                continue
            section=(u>=min(p[0],q[0]))&(u<=max(p[0],q[0]))
            slope=(q[1]-p[1])/(q[0]-p[0])
            upper=np.where(section,np.maximum(upper,p[1]+(u-p[0])*slope),upper)
        color=np.empty((*u.shape,3))
        shadow=smooth_mask(v,.52,1)
        for i,(base,tint) in enumerate(zip((252,244,234),(35,39,37))):
            color[:,:,i]=base-tint*shadow
        x=(u-.506+.19*(v-.497))/.300
        y=(v-.497)/.344
        radius=np.sqrt(x*x+y*y)
        angle=np.arctan2(y,x)
        flecks=(np.sin(61*angle+4*np.sin(radius*20))+np.sin(87*angle+radius*31))/2
        amber=np.clip(.48-.39*y+.20*flecks,0,1)
        iris=np.stack([58+105*amber,29+65*amber,21+36*amber],axis=2)
        rim=smooth_mask(radius,.83,.995)*.68
        iris=iris*(1-rim[:,:,None])+np.array([48,27,24])*rim[:,:,None]
        mask=(1-smooth_mask(radius,.974,1.02))[:,:,None]
        color=color*(1-mask)+iris*mask
        pupil=(1-smooth_mask(radius,.443,.494))[:,:,None]
        color=color*(1-pupil)+np.array([33,20,19])*pupil
        for cx,cy,rx,ry,intensity in (
            (.506-.112*direction,.642,.050,.050,1.0),
            (.506+.105*direction,.416,.023,.023,.72),
        ):
            sparkle=(1-smooth_mask(((u-cx)/rx)**2+((v-cy)/ry)**2,.70,1.15))*intensity
            color=color*(1-sparkle[:,:,None])+np.array([255,251,245])*sparkle[:,:,None]
        lash=(1-smooth_mask(upper-v,.023,.055))*smooth_mask(v,.56,.69)*(upper>0)
        color=color*(1-lash[:,:,None])+np.array([67,36,29])*lash[:,:,None]
        with TemporaryDirectory() as folder:
            filename=Path(folder)/f"ade-iris-{side}.png"
            Image.fromarray(np.uint8(np.clip(color,0,255)),mode="RGB").save(filename)
            texture=bpy.data.images.load(str(filename))
            texture.pack()
        material=eye.data.materials[0].copy()
        material.name=f"Ade amber iris {side}"
        image_node=next(n for n in material.node_tree.nodes if n.type=="TEX_IMAGE")
        image_node.image=texture
        eye.data.materials[0]=material


def make_crease(lid, parent, bvh, profile, material):
    basis, blink = lid.data.shape_keys.key_blocks
    world = lid.matrix_world
    head_local = parent.matrix_world.inverted()
    side = lid.name.split()[-1]
    neutral_positions, blink_positions, tones, polygons = [], [], [], []
    rows = 5
    columns = list(range(4,45))
    for i,col in enumerate(columns):
        t = i/(len(columns)-1)
        taper = sin(pi*t)**.74
        source = world @ basis.data[col*7+6].co
        blink_point = world @ blink.data[col*7+6].co
        neutral_z = source.z + .003 + profile["crease"]*taper
        closed_z = neutral_z+(blink_point.z-source.z)*(.23*taper)
        for r in range(rows):
            row = (r-2)/2
            z_adjust = row*(.00022+.0027*taper)
            for positions,z in ((neutral_positions,neutral_z),(blink_positions,closed_z)):
                z += z_adjust
                hit = bvh.ray_cast(Vector((source.x,-1,z)), Vector((0,1,0)))[0]
                if hit is None:
                    raise ValueError(f"Crease detached from face at {side} column {col}")
                # A small raised lip follows the face surface and softens into the skin.
                hit.y -= .0008 + .0010*(1-abs(row))*taper
                positions.append(head_local@hit)
            strength = taper*(1-abs(row))**1.4
            base = (.973,.845,.780)
            fold = (.650,.410,.336)
            tones.append((*srgb(tuple(a+(b-a)*strength*.85 for a,b in zip(base,fold))),1))
        if i:
            for r in range(rows-1):
                pos = (i-1)*rows+r
                polygons.append((pos,pos+rows,pos+rows+1,pos+1))
    if side=="left" and neutral_positions[0].x>neutral_positions[-1].x:
        polygons=[tuple(reversed(polygon)) for polygon in polygons]
    mesh=bpy.data.meshes.new(f"Double eyelid detail {side}")
    mesh.from_pydata(neutral_positions,[],polygons)
    mesh.update()
    colors=mesh.color_attributes.new(name="FoldColor",type="FLOAT_COLOR",domain="POINT")
    for loop,color in zip(colors.data,tones):
        loop.color=color
    mesh.materials.append(material)
    for polygon in mesh.polygons:
        polygon.use_smooth=True
    crease=bpy.data.objects.new(mesh.name,mesh)
    bpy.context.scene.collection.objects.link(crease)
    crease.parent=parent
    crease.shape_key_add(name="Basis")
    close=crease.shape_key_add(name="blink")
    for vertex,position in zip(close.data,blink_positions):
        vertex.co=position
    source_track=lid.data.shape_keys.animation_data.nla_tracks["RowingDance"]
    original=source_track.strips[0]
    track=mesh.shape_keys.animation_data_create().nla_tracks.new()
    track.name=source_track.name
    strip=track.strips.new(crease.name+" dance",int(original.frame_start),original.action)
    strip.action_slot=original.action_slot
    strip.frame_end=original.frame_end


def style_face(profile):
    head=bpy.data.objects["Soft tapered face"]
    parent=bpy.data.objects["Head expression pivot"]
    original_surface=face_bvh(head)
    for obj in list(parent.children):
        if obj.name==head.name or obj.name.startswith(FEATURE_PREFIXES):
            def transform(p):
                if obj.name.startswith(("Curved recorded eye","Upper eyelid","Lower eyelid","Closed lash")):
                    center_z=1.564
                    x=p.x-copysign(1,p.x)*.24*(p.z-center_z)
                    z=center_z+(p.z-center_z)*.90
                    ray=Vector((0,1,0))
                    a=original_surface.ray_cast(Vector((p.x,-1,p.z)),ray)[0]
                    b=original_surface.ray_cast(Vector((x,-1,z)),ray)[0]
                    if a is not None and b is not None:
                        p=Vector((x,p.y+b.y-a.y,z))
                result=face_position(p,profile)
                if obj.name.startswith(("Sculpted smile","Soft open smile")):
                    lift = smoothstep(abs(result.x)/.061)*profile["smile"]
                    result.z += lift*(1.32 if result.x>0 and profile["tilt"]>.005 else 0.9)
                    result.y -= .0007
                return result
            deform_object(obj,transform)
        elif obj.name.startswith("Soft ear"):
            deform_object(obj,lambda p:Vector((p.x-copysign(.007,p.x),p.y,1.53+(p.z-1.53)*.95)))
    material=bpy.data.materials.new("Soft upper lid fold")
    material.use_nodes=True
    nodes=material.node_tree.nodes
    shader=nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value=.82
    attr=nodes.new("ShaderNodeVertexColor")
    attr.layer_name="FoldColor"
    material.node_tree.links.new(attr.outputs["Color"],shader.inputs["Base Color"])
    bvh=face_bvh(head)
    for side in ("left","right"):
        make_crease(bpy.data.objects[f"Upper eyelid {side}"],parent,bvh,profile,material)
    paint_eyes()
    bpy.context.scene.frame_set(1)


def render_review(scene, folder, thorough):
    scene.frame_set(1)
    scene.render.engine="CYCLES"
    scene.cycles.samples=12
    scene.cycles.use_denoising=True
    scene.render.film_transparent=True
    camera=scene.camera
    camera.data.type="ORTHO"
    views=[("face-front",(0,-4,1.72),(0,0,1.72),.94,660,680),
           ("face-quarter",(1.55,-3.4,1.72),(0,0,1.72),.97,660,680)]
    if thorough:
        views.extend([
            ("front",(0,-5,1.12),(0,0,1.12),2.49,520,640),
            ("side",(5,0,1.12),(0,0,1.12),2.49,520,640),
            ("back",(0,5,1.12),(0,0,1.12),2.49,520,640),
        ])
    for name,position,target,scale,width,height in views:
        camera.location=position
        camera.rotation_euler=(Vector(target)-camera.location).to_track_quat("-Z","Y").to_euler()
        camera.data.ortho_scale=scale
        scene.render.resolution_x,scene.render.resolution_y=width,height
        scene.render.resolution_percentage=100
        scene.render.filepath=str(folder/f"{name}.png")
        bpy.ops.render.render(write_still=True)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("source",type=Path)
    parser.add_argument("output",type=Path)
    parser.add_argument("--variant",choices=tuple(PROFILES))
    parser.add_argument("--draft",action="store_true")
    args=parser.parse_args()
    for name in ([args.variant] if args.variant else PROFILES):
        bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
        scene=bpy.context.scene
        scene.frame_set(1)
        style_face(PROFILES[name])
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
        render_review(scene,folder,not args.draft)
        print(f"Built {name}",flush=True)


if __name__=="__main__":
    main()
