"""Add a soft frontal fill mask to the homepage Ade model's projected face UVs."""

import argparse
import io
import json
import struct
from pathlib import Path

from PIL import Image


def smoothstep(low, high, value):
    factor = max(0, min(1, (value - low) / (high - low)))
    return factor * factor * (3 - 2 * factor)


def create_fill_texture():
    # UVs use the 720 x 950 front reference. The back of the head uses a corner UV.
    size = 256
    columns = [
        1 - 0.55 * smoothstep(86, 127, abs(x * 720 / (size - 1) - 302))
        for x in range(size)
    ]
    rows = []
    for y in range(size):
        reference_y = y * 950 / (size - 1)
        frontal = 0.46 * smoothstep(240, 296, reference_y)
        lower = 0.54 * smoothstep(340, 388, reference_y)
        opacity = (frontal + lower) * (1 - smoothstep(432, 460, reference_y))
        rows.extend(round(255 * opacity * column) for column in columns)
    texture = Image.frombytes("L", (size, size), bytes(rows))
    data = io.BytesIO()
    texture.save(data, format="PNG", optimize=True)
    return data.getvalue()


def build(source, destination):
    data = source.read_bytes()
    magic, version, length, json_length, chunk_type = struct.unpack_from("<4s4I", data)
    if (magic, version, length, chunk_type) != (b"glTF", 2, len(data), 0x4E4F534A):
        raise ValueError("Expected a glTF 2 binary model")
    model = json.loads(data[20:20 + json_length])
    offset = 20 + json_length
    bin_length, bin_type = struct.unpack_from("<2I", data, offset)
    if bin_type != 0x004E4942 or offset + 8 + bin_length != len(data):
        raise ValueError("Expected one embedded binary chunk")
    binary = data[offset + 8:]
    face = next(mat for mat in model["materials"] if mat["name"] == "Skin and blush only")
    if "emissiveTexture" in face:
        raise ValueError("Face already has a fill texture")

    mask = create_fill_texture()
    view_index = len(model["bufferViews"])
    model["bufferViews"].append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(mask)})
    image_index = len(model["images"])
    model["images"].append({"name": "Soft frontal face fill mask", "mimeType": "image/png", "bufferView": view_index})
    face["emissiveTexture"] = {"index": len(model["textures"])}
    model["textures"].append({"source": image_index})
    face["emissiveFactor"] = [0.145, 0.178, 0.198]

    binary += mask + bytes(-len(mask) % 4)
    model["buffers"][0]["byteLength"] = len(binary)
    metadata = json.dumps(model, separators=(",", ":")).encode()
    metadata += b" " * (-len(metadata) % 4)
    header = struct.pack("<4s4I", magic, version, 28 + len(metadata) + len(binary),
                         len(metadata), chunk_type)
    destination.write_bytes(header + metadata + struct.pack("<2I", len(binary), bin_type) + binary)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    paths = parser.parse_args()
    build(paths.source, paths.destination)
