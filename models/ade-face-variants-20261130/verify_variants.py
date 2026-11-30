"""Verify portable model data and inherited motion in all three GLB exports."""
from hashlib import sha256
import json
import struct
from pathlib import Path
import sys


def inspect(file):
    data=file.read_bytes()
    magic,version,size=struct.unpack_from("<4sII",data)
    assert (magic,version,size)==(b"glTF",2,len(data)), file
    count,kind=struct.unpack_from("<I4s",data,12)
    assert kind==b"JSON",file
    return data,json.loads(data[20:20+count]),28+count


def channels(gltf):
    dance,=[clip for clip in gltf["animations"] if clip["name"]=="RowingDance"]
    return {(gltf["nodes"][channel["target"]["node"]]["name"],channel["target"]["path"]):
            dance["samplers"][channel["sampler"]] for channel in dance["channels"]}


def animation_bounds(gltf,sampler):
    accessor=gltf["accessors"][sampler["input"]]
    return accessor["min"][0],accessor["max"][0]


def floats(raw,gltf,offset,index):
    accessor=gltf["accessors"][index]
    assert accessor["componentType"]==5126 and accessor["type"]=="SCALAR"
    view=gltf["bufferViews"][accessor["bufferView"]]
    start=offset+view.get("byteOffset",0)+accessor.get("byteOffset",0)
    return tuple(v[0] for v in struct.iter_unpack("<f",raw[start:start+accessor["count"]*4]))


def main():
    source,output=map(Path,sys.argv[1:])
    _,baseline,_=inspect(source)
    original=channels(baseline)
    all_reports=[]
    for name in ("01-oval","02-soft-v","03-rounded-square"):
        file=output/name/f"ade-{name}.glb"
        raw,gltf,offset=inspect(file)
        animation=channels(gltf)
        assert original.keys()<=animation.keys(), (file,original.keys()-animation.keys())
        assert all(abs(animation_bounds(baseline,s)[1]-animation_bounds(gltf,animation[k])[1])<.04
                   for k,s in original.items()), file
        assert all("uri" not in im for im in gltf["images"]),file
        assert all("uri" not in buf for buf in gltf["buffers"]),file
        for side in ("left","right"):
            name_key=f"Double eyelid detail {side}"
            mesh=next(gltf["meshes"][n["mesh"]] for n in gltf["nodes"] if n["name"]==name_key)
            assert mesh["extras"]["targetNames"]==["blink"],file
            assert "COLOR_0" in mesh["primitives"][0]["attributes"],file
            tracked=animation[(name_key,"weights")]
            reference=animation[(f"Upper eyelid {side}","weights")]
            a=floats(raw,gltf,offset,tracked["output"])
            b=floats(raw,gltf,offset,reference["output"])
            assert a==b and max(a)>.4 and min(a)<.01,(file,side)
        all_reports.append({"file":str(file.relative_to(output)),"bytes":len(raw),
                            "sha256":sha256(raw).hexdigest(),"clip":"RowingDance",
                            "seconds":round(max(animation_bounds(gltf,s)[1] for s in animation.values()),2),
                            "channels":len(animation),"embedded_images":len(gltf["images"]),
                            "synced_eyelid_folds":2})
    (output/"verification.json").write_text(json.dumps(all_reports,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(all_reports,ensure_ascii=False,indent=2))


if __name__=="__main__":
    main()
