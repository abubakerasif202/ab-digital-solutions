"""Run under CPython 3.11 with bpy 4.5.3. Each output is independently resumable."""
import hashlib
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys
import zipfile

import bpy
from mathutils import Vector

out = Path(sys.argv[1]).resolve()
out.mkdir(parents=True, exist_ok=True)
vram = 0
if shutil.which("nvidia-smi"):
    probe = subprocess.run(["nvidia-smi", "--query-gpu=name,memory.free", "--format=csv,noheader,nounits"],
                           capture_output=True, text=True)
    print(probe.stdout, probe.stderr)
    if not probe.returncode:
        vram = max([int(row.split(",")[-1]) for row in probe.stdout.splitlines()] or [0])
gpu_only = os.getenv("AB_REQUIRE_GPU") == "1"
if gpu_only and not vram:
    raise RuntimeError("Pilot requires an NVIDIA GPU with free memory")
free = shutil.disk_usage(out).free
print(sys.version, bpy.app.version, "storage", free, "free VRAM MiB", vram)
if free < 256 * 1024**2:
    raise RuntimeError("Need 256 MiB free")
preset = os.getenv("QUALITY", "AUTO").upper()
if preset == "AUTO":
    preset = "ULTRA" if vram >= 20000 and free > 8e9 else "PRODUCTION" if vram >= 6000 else "PREVIEW"
width, samples = {"PREVIEW": (640, 4), "PRODUCTION": (1920, 128), "ULTRA": (3840, 512)}[preset]
inputs = sorted(Path("models").glob("char-*.glb"))
digest = hashlib.sha256(Path(__file__).read_bytes())
digest.update(bytes([gpu_only]))
for source in inputs:
    digest.update(source.read_bytes())
job = out / (os.getenv("AB_JOB","all") + "-" + preset + "-" + digest.hexdigest()[:12])
job.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.render.resolution_x, scene.render.resolution_y = width, width * 9 // 16
scene.render.resolution_percentage = 100
scene.cycles.samples = samples
scene.cycles.use_denoising = True
scene.cycles.seed = 54
scene.world = bpy.data.worlds.new("Dusk")
scene.world.color = (.12, .18, .28)
prefs = bpy.context.preferences.addons["cycles"].preferences


def render(name, eye, target):
    dest = job / (name + ".png")
    if (not (gpu_only and name == "reception") and dest.exists() and dest.with_suffix(".json").exists() and
            hashlib.sha256(dest.read_bytes()).hexdigest() == json.loads(dest.with_suffix(".json").read_text())["sha256"]):
        return
    bpy.ops.object.camera_add(location=eye)
    scene.camera = bpy.context.object
    scene.camera.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(dest)
    for backend in (["OPTIX", "CUDA"] if vram else []) + ([] if gpu_only else ["CPU"]):
        try:
            devices = []
            if backend != "CPU":
                prefs.compute_device_type = backend
                prefs.refresh_devices()
                for d in prefs.devices:
                    d.use = d.type == backend
                    if d.use:
                        devices.append(d.name)
                if not devices:
                    continue
            scene.cycles.device = "GPU" if devices else "CPU"
            print("Cycles", backend, devices, flush=True)
            if "FINISHED" not in bpy.ops.render.render(write_still=True):
                raise RuntimeError("Render cancelled")
            dest.with_suffix(".json").write_text(json.dumps(dict(backend=backend, devices=devices,
                samples=samples, preset=preset, sha256=hashlib.sha256(dest.read_bytes()).hexdigest())))
            return
        except Exception as error:
            print(backend, error)
            if backend == "CPU":
                raise
    raise RuntimeError("No working GPU backend for this pilot")


def finish(name, color, metallic, rough):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    inputs = mat.node_tree.nodes["Principled BSDF"].inputs
    inputs["Base Color"].default_value = (*color, 1)
    inputs["Metallic"].default_value = metallic
    inputs["Roughness"].default_value = rough
    return mat


def light(pos, energy, color, target):
    bpy.ops.object.light_add(type="AREA", location=pos)
    lamp = bpy.context.object
    lamp.data.energy, lamp.data.color, lamp.data.size = energy, color, 3
    lamp.rotation_euler = (Vector(target) - lamp.location).to_track_quat("-Z", "Y").to_euler()


# A continuous arched acoustic screen with a scalloped front and brass edge beads.
ink = finish("Petrol felt", (.009, .031, .034), .08, .66)
gold = finish("Satin champagne", (.69, .47, .21), .78, .3)
vertices, faces, slots = [], [], []
for i in range(65):
    x = (i - 32) * .06
    top = 2.43 + math.sqrt(1.97**2 - x*x)
    start = len(vertices)
    for dx, y in [(-.029, .05), (-.029, -.02), (-.021, -.036), (0, -.041),
                  (.021, -.036), (.029, -.02), (.029, .05)]:
        vertices.extend([(x + dx, y, .02), (x + dx, y, top)])
    for j in range(7):
        a, b = start + j*2, start + (j+1)%7*2
        faces.append((a, b, b+1, a+1))
        slots.append(int(i % 8 == 0 and j in (2, 3)))
    faces.extend([tuple(range(start+12, start-1, -2)), tuple(range(start+1, start+14, 2))])
    slots.extend([0, 0])
mesh = bpy.data.meshes.new("Fluted arch")
mesh.from_pydata(vertices, [], faces)
mesh.materials.append(ink)
mesh.materials.append(gold)
for face, slot in zip(mesh.polygons, slots):
    face.material_index = slot
arch = bpy.data.objects.new("Reception", mesh)
scene.collection.objects.link(arch)
arch.select_set(True)
bpy.context.view_layer.objects.active = arch
asset = job / "reception.glb"
bpy.ops.export_scene.gltf(filepath=str(asset), use_selection=True, export_format="GLB", export_yup=True)
light((-3, -3, 5), 550, (1, .76, .47), (0, 0, 2))
light((3, -2, 2), 220, (.6, .85, 1), (0, 0, 2))
render("reception", (2, -11, 3), (0, 0, 2.2))

# Diagnostic diffuse irradiance, separate from runtime PBR to avoid double lighting.
# Only front facets receive atlas space. The back and end caps use no lightmap.
if os.getenv("AB_JOB") != "render":
    size = {"PREVIEW": 512, "PRODUCTION": 2048, "ULTRA": 4096}[preset]
    bpy.ops.object.select_all(action="DESELECT")
    arch.select_set(True)
    bpy.context.view_layer.objects.active = arch
    uv = mesh.uv_layers.new(name="Lightmap", do_init=False)
    for face in mesh.polygons:
        column, facet = divmod(face.index, 9)
        if facet > 5:
            continue
        for loop in face.loop_indices:
            idx = mesh.loops[loop].vertex_index
            uv.data[loop].uv = ((column + .2 + (idx % 14 // 2) * .1) / 65,
                                .015 + mesh.vertices[idx].co.z * .22)
    image = bpy.data.images.new("Dusk irradiance", width=size, height=size, float_buffer=True)
    image.colorspace_settings.name = "Non-Color"
    for mat in mesh.materials:
        nodes = mat.node_tree.nodes
        node = nodes.new("ShaderNodeTexImage")
        node.image = image
        nodes.active = node
    scene.render.bake.use_pass_color = False
    scene.render.bake.use_pass_indirect = True
    scene.render.bake.use_pass_direct = True
    scene.render.bake.margin = max(1, size // 512)
    for name, kind in (("irradiance", "DIFFUSE"), ("occlusion", "AO")):
        atlas = job / (name + ".png")
        record = atlas.with_suffix(".json")
        if atlas.exists() and record.exists() and hashlib.sha256(atlas.read_bytes()).hexdigest() == json.loads(record.read_text())["sha256"]:
            continue
        try:
            result = bpy.ops.object.bake(type=kind)
        except RuntimeError:
            if gpu_only:
                raise
            scene.cycles.device = "CPU"
            result = bpy.ops.object.bake(type=kind)
        if "FINISHED" not in result:
            raise RuntimeError(f"Cancelled {kind} bake")
        image.filepath_raw = str(atlas)
        image.file_format = "PNG"
        image.save()
        record.write_text(json.dumps(dict(backend=scene.cycles.device, pixels=size, pass_type=kind,
                                          sha256=hashlib.sha256(atlas.read_bytes()).hexdigest())))
        print("Baked", atlas, scene.cycles.device)

arch.hide_render = True
light((1, -2, 3), 95, (1, .9, .8), (0, 0, 1.6))
for path in ([] if os.getenv("AB_JOB") == "bake" else inputs):
    bpy.ops.import_scene.gltf(filepath=str(path.resolve()))
    actors = list(bpy.context.selected_objects)
    body = max((o for o in actors if o.type == "MESH"), key=lambda o: len(o.data.vertices))
    bounds = [body.matrix_world @ Vector(v) for v in body.bound_box]
    z = max(v.z for v in bounds) - .14
    y = sum(v.y for v in bounds)/8

    render(path.stem, (.24, y-.94, z), (0, y, z))
    render(path.stem+"-tailoring", (.55,y-1.55,z-.32), (0,y,z-.38))
    evaluated = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
    hand = [evaluated.matrix_world @ v.co for v in evaluated.data.vertices if
            any("L_Finger" in body.vertex_groups[g.group].name and g.weight > .25 for g in v.groups)]
    if hand:
        centre = sum(hand, Vector()) / len(hand)
        print("hand centre", centre)
        render(path.stem+"-hand", centre + Vector((.32,-.46,.05)), centre)
    for obj in actors:
        obj.hide_render = True
with zipfile.ZipFile(out / "production.zip", "w", zipfile.ZIP_DEFLATED) as bundle:
    bundle.write(asset, asset.name)
    bundle.writestr("sha256", hashlib.sha256(asset.read_bytes()).hexdigest())
print(job)
