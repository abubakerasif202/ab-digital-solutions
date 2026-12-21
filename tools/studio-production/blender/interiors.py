"""Bake local floor receivers in metres. Blender +Y maps to Studio -Z."""
from pathlib import Path
import os
import sys
import json
import time
import bpy
import numpy as np

out = Path(sys.argv[1]).resolve()
out.mkdir(parents=True, exist_ok=True)
# Receiver width, depth and local fixture footprints (x,z,width,depth,bottom,top).
rooms = {
    "reception": (7, 5, [(0,.76,5.65,.89,0,.94),(0,-2,4,.12,0,4.2),(-2,-.8,.13,.13,0,3.8),(2,-.8,.13,.13,0,3.8)]),
    "study": (5.68,3.54,[(0,-.31,3,1,.7,.77),(-1.23,-.31,.35,.83,0,.7),(1.23,-.31,.35,.83,0,.7),(0,-1.23,.65,.65,.08,.98),(-2.55,1,.6,.6,.05,.72)]),
    "work": (6.48,3.6,[(x,-.60,1.78,.84,.68,.76) for x in (-2.27,2.27)]+[(x+s,.0-.60,.066,.68,0,.68) for x in (-2.27,2.27) for s in (-.76,.76)]),
    "gallery": (10.8,4,[(x,0,3.54,.14,.76,3.2) for x in (-3.6,0,3.6)]+[(x,-.1,1.2,.69,0,.07) for x in (-3.6,0,3.6)]),
    "meeting": (6.8,6.8,[(0,0,3.6,3.6,.66,.73),(0,0,1.05,1.05,0,.66)]),
}
for name,(width,depth,parts) in rooms.items():
    start=time.monotonic()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.engine="CYCLES"
    scene.cycles.samples=32
    scene.cycles.max_bounces=3
    scene.cycles.device="CPU"
    if os.getenv("AB_REQUIRE_GPU")=="1":
        prefs=bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type="CUDA"
        prefs.refresh_devices()
        for device in prefs.devices:
            device.use=device.type=="CUDA"
        active=[d.name for d in prefs.devices if d.use]
        if not active:
            raise RuntimeError("No CUDA renderer available")
        scene.cycles.device="GPU"
        scene.cycles.samples=128
        print("Cycles CUDA",active,flush=True)
    scene.world=bpy.data.worlds.new("Neutral studio")
    scene.world.color=(.12,.12,.12)
    bpy.ops.mesh.primitive_plane_add(size=2)
    floor=bpy.context.object
    floor.scale=(width/2,depth/2,1)
    mat=bpy.data.materials.new("Receiver")
    mat.use_nodes=True
    floor.data.materials.append(mat)
    tex=mat.node_tree.nodes.new("ShaderNodeTexImage")
    mat.node_tree.nodes.active=tex
    for x,z,w,d,lo,hi in parts:
        if name=="meeting":
            bpy.ops.mesh.primitive_cylinder_add(vertices=48,location=(x,-z,(lo+hi)/2))
        else:
            bpy.ops.mesh.primitive_cube_add(location=(x,-z,(lo+hi)/2))
        bpy.context.object.scale=(w/2,d/2,(hi-lo)/2)
    for side in (-1,1):
        bpy.ops.object.light_add(type="AREA",location=(side*width*.29,depth*.19,3.1))
        lamp=bpy.context.object.data
        lamp.energy=270
        lamp.color=(1,.78,.51)
        lamp.size=1.7
    bpy.ops.object.select_all(action="DESELECT")
    floor.select_set(True)
    bpy.context.view_layer.objects.active=floor
    scene.render.bake.use_pass_color=False
    scene.render.bake.use_pass_direct=False
    scene.render.bake.use_pass_indirect=True
    n=256
    passes=[]
    for kind in ("AO","DIFFUSE"):
        image=bpy.data.images.new(kind,width=n,height=n,float_buffer=True)
        image.colorspace_settings.name="Non-Color"
        tex.image=image
        if "FINISHED" not in bpy.ops.object.bake(type=kind):
            raise RuntimeError(kind)
        values=np.array(image.pixels[:],dtype=np.float32).reshape(n,n,4)[:,:,:3]
        np.save(out/(name+"-"+kind+".npy"),values)
        passes.append(values)
    # Linear multiplier, faded edges for seamless overlap with the surrounding floor.
    ao,indirect=passes
    y,x=np.mgrid[-1:1:complex(n),-1:1:complex(n)]
    edge=np.clip((1-np.maximum(abs(x),abs(y)))*9,0,1)[:,:,None]
    result=1+edge*np.clip((ao-1)*.82+indirect*.34,-.8,0)
    np.clip(result[::-1]*255,0,255).astype('uint8').tofile(out/(name+".rgb"))
    (out/(name+".json")).write_text(json.dumps(dict(device=scene.cycles.device,seconds=time.monotonic()-start,
        samples=scene.cycles.samples,ao=float(ao.mean()),bounce=float(indirect.mean()))))
