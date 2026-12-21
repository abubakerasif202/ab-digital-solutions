"""Local pack commands. Only the generated screen and its hash may enter the runtime."""
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import subprocess
import struct
import sys
import zipfile

base = Path("public/studio")
work = Path(".asset-cache/premium")
work.mkdir(parents=True, exist_ok=True)
tool = Path(__file__).parent
target = base / "models/reception.glb"


def check(ok, message):
    if not ok:
        raise ValueError(message)


def inspect(data):
    magic, version, size, length, kind = struct.unpack_from("<4sIII4s", data)
    check((magic, version, size, kind) == (b"glTF", 2, len(data), b"JSON"), "Invalid GLB")
    doc = json.loads(data[20:20+length])
    check(len(doc["buffers"]) == 1 and "uri" not in doc["buffers"][0] and
          not any("uri" in i for i in doc.get("images", [])), "External dependency")
    limit, chunk = struct.unpack_from("<I4s", data, 20+length)
    check(chunk == b"BIN\0" and limit+length+28 == size, "Invalid binary chunk")
    for view in doc["bufferViews"]:
        check(view.get("byteOffset", 0)+view["byteLength"] <= limit, "Invalid view")
    parts = [p for m in doc["meshes"] for p in m["primitives"]]
    triangles = sum(doc["accessors"][p.get("indices", p["attributes"]["POSITION"])]["count"]//3 for p in parts)
    check(triangles > 0, "Empty mesh")
    return doc, triangles


def install(path):
    with zipfile.ZipFile(path) as z:
        check(sorted(z.namelist()) == ["reception.glb", "sha256"] and
              z.getinfo("reception.glb").file_size < 500000 and z.getinfo("sha256").file_size == 64, "Unexpected pack")
        data = z.read("reception.glb")
        check(hashlib.sha256(data).hexdigest() == z.read("sha256").decode(), "Digest mismatch")
    doc, tris = inspect(data)
    check(tris < 10000 and len(doc["meshes"]) == 1 and len(doc["materials"]) == 2 and
          not doc.get("images") and not doc.get("extensionsRequired"), "Unexpected reception geometry")
    if target.exists() and target.read_bytes() == data:
        return
    if target.exists():
        check("--replace" in sys.argv, "Review changes then use --replace and bump both asset revisions")
    temp = target.with_suffix(".incoming")
    temp.write_bytes(data)
    temp.replace(target)


def inventory():
    entries = []
    # Use the same decoders as the runtime derivative generator.
    images = sorted(str(p) for p in base.rglob("*") if p.suffix in (".webp", ".jpg", ".png"))
    sizes = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", """
        import sharp from "sharp";
        const result = {};
        for (const path of process.argv.slice(1)) {
          const { width, height } = await sharp(path).metadata();
          result[path] = [width, height];
        }
        console.log(JSON.stringify(result));
    """, *images]))
    for path in sorted(base.rglob("*")):
        if not path.is_file():
            continue
        data = path.read_bytes()
        tris, dimensions = 0, None
        if path.suffix == ".glb":
            doc, tris = inspect(data)
            positions = [doc["accessors"][part["attributes"]["POSITION"]]
                         for mesh in doc["meshes"] for part in mesh["primitives"]]
            dimensions = [round(max(a["max"][i] for a in positions) - min(a["min"][i] for a in positions), 5)
                          for i in range(3)]
        elif path.suffix == ".bin":
            check(data[:8] == b"ABENV001" and len(data) == 16 + 384*512*8, "Environment header")
            dimensions = [384, 512]
        else:
            dimensions = sizes.get(str(path))
        if path.suffix == ".webp":
            check(data[:4] == b"RIFF" and data[8:12] == b"WEBP", str(path))
        authored = path == target or path.name == "concierge.glb"
        entries.append(dict(id=str(path.relative_to(base)), bytes=len(data), triangles=tris,
                            dimensions=dimensions, compression="uncompressed mesh" if tris else path.suffix[1:],
                            generated="2026-12-20" if authored and hashlib.sha256(data).hexdigest() in (
                            "fecc8c74be14cb9003d1cbf0c3cfee9884837f46860949f38e997ee86a085211",
                             "9935e388355c72c905a48dffd2aae43579c7dc4ed2cd020853eff38a007fde75") else None,
                            dependencies=[],
                            source="cast_assets.py" if path.name.startswith(("char-", "portrait-")) else "blender/interiors.py" if path.name.startswith("bounce-") else "blender/concierge.py" if path.name == "concierge.glb" else "blender/render.py" if authored else "docs/studio-asset-inventory.md" if path.parent.name in ("textures","models") else "repository",
                            licence="AB original" if authored or path.name.startswith("bounce-") else "MIT" if path.name.startswith(("char-", "portrait-")) else "CC0" if path.parent.name in ("textures","models") else "see project records",
                            tier="close" if path.name.startswith("portrait-") else "selected" if "@2x" in path.name else "shared",
                            sha256=hashlib.sha256(data).hexdigest()))
    (work/"inventory.json").write_text(json.dumps(dict(scanned=datetime.now(timezone.utc).isoformat(), assets=entries), indent=2))
    print(len(entries), "assets", sum(e["bytes"] for e in entries), "bytes")


if __name__ == "__main__":
    command = sys.argv[1]
    check(command in ("import", "export", "prepare"), "Unknown command")
    if command == "import":
        install(sys.argv[2])
    elif command == "export":
        with zipfile.ZipFile(work/"source.zip", "w", zipfile.ZIP_DEFLATED) as z:
            for path in [tool/"blender/render.py", tool/"blender/interiors.py", *sorted(base.glob("models/char-*.glb"))]:
                info = zipfile.ZipInfo(path.name if path.suffix == ".py" else "models/"+path.name)
                z.writestr(info, path.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
    inventory()
