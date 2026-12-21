"""Create a metre-scale, continuous curved concierge counter and baked mineral pattern."""
import bpy
import numpy as np
from math import sin, cos, pi
from pathlib import Path
from PIL import Image
import sys
from mathutils import Vector

out = Path(sys.argv[1]).resolve()
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rng = np.random.default_rng(704)
w,h = 1536,512
y,x = np.mgrid[:h,:w]
def noise(n):
    pixels = rng.normal(size=(n,3*n)).astype('float32')
    return np.array(Image.fromarray(pixels).resize((w,h),Image.Resampling.BICUBIC))

fault = x + .91*y + sum(noise(n)*gain for n,gain in [(3,46),(8,19),(21,7),(64,3),(180,1.4)])
distance = np.abs((fault+105)%365-182)
calcite = np.exp(-distance/13)*(.55+.35*noise(11)) + np.exp(-distance/1.6)
gold = np.exp(-np.abs((fault+noise(12)*23)%591-295)/1.9)
stone = (23+noise(3)*4+noise(25)*2+noise(100)*2+noise(350)*1.5)[:,:,None]*[.74,1,1.08]
pixels = stone+calcite[:,:,None]*[76,75,68]+gold[:,:,None]*[182,127,48]
Image.fromarray(np.clip(pixels,0,255).astype('uint8')).save(out/'stone.jpg',quality=91)

def finish(name,color,metal,rough,emit=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',(*color,1)),('Metallic',metal),('Roughness',rough),
                ('Emission Color',(*color,1)),('Emission Strength',emit)]:
        p.inputs[k].default_value=v
    return m

stone=finish('Harbour stone',(.04,.04,.04),.09,.34)
node=stone.node_tree.nodes.new("ShaderNodeTexImage")
node.image=bpy.data.images.load(str(out/'stone.jpg'))
stone.node_tree.links.new(node.outputs[0],stone.node_tree.nodes.get('Principled BSDF').inputs[0])
materials=[stone,finish('Champagne',(.68,.44,.18),.84,.28),
           finish('Graphite',(.008,.012,.014),.3,.45),finish('Cove',(1,.63,.26),0,.5,1.1),
           finish('Smoked oak',(.13,.055,.024),.07,.48)]
verts,faces,slots,uv=[],[],[],[]
# Rounded rectangle lofts, with a shallow convex guest side and recessed toe kick.
def shell(profile,mat):
    loops=[]
    for height,a,b in profile:
        ring=[]
        r=min(.32,b*.95)
        for j in range(4):
            for i in range(11):
                t=(j+i/10)*pi/2
                cx=(a-r)*(1 if j in (0,3) else -1)
                cy=(b-r)*(1 if j in (0,1) else -1)
                ring.append((cx+r*cos(t),cy+r*sin(t),height))
                if i==10 and j in (0,2):
                    for k in range(1,12):
                        ring.append((cx+r*cos(t)-2*cx*k/12,cy+r*sin(t),height))
        loops.append(list(range(len(verts),len(verts)+len(ring))))
        for u,v,z in ring:
            verts.append((u,v-.125*(1-(u/a)**2),z))
    def add(indices,cap=False):
        faces.append(indices)
        slots.append(mat)
        uv.extend([(.5+verts[n][0]/6,.5+verts[n][1]/2 if cap else verts[n][2]) for n in indices])
    add(loops[0][::-1],True)
    for l,m in zip(loops,loops[1:]):
        for i in range(len(l)):
            add([l[i-1],l[i],m[i],m[i-1]])
    add(loops[-1],True)

def band(low,high,a,b,material,bevel=.005):
    shell([(low,a-bevel,b-bevel),(low+bevel,a,b),(high-bevel,a,b),(high,a-bevel,b-bevel)],material)

band(.12,.245,2.59,.255,2)
band(.151,.172,2.61,.265,3)
band(.215,.256,2.70,.30,1)
shell([(.25,2.69,.30),(.27,2.72,.31),(.80,2.81,.345),(.823,2.79,.34)],0)
band(.815,.844,2.82,.35,1)
band(.84,.91,2.75,.31,2)
band(.858,.88,2.77,.32,3)
band(.898,.92,2.89,.405,1)
band(.918,1,2.9,.41,0,.016)
mesh=bpy.data.meshes.new("Contour")
mesh.from_pydata(verts,[],faces)
for m in materials: mesh.materials.append(m)
layer=mesh.uv_layers.new()
for loop,coord in zip(layer.data,uv): loop.uv=coord
for face,mat in zip(mesh.polygons,slots): face.material_index=mat
obj=bpy.data.objects.new("Sydney concierge",mesh)
scene.collection.objects.link(obj)
bpy.ops.export_scene.gltf(filepath=str(out/'concierge.glb'),export_format='GLB',export_image_format='AUTO')
scene.render.engine='CYCLES'
scene.cycles.samples=8
scene.cycles.use_denoising=True
scene.render.resolution_x,scene.render.resolution_y=1000,450
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new("Room")
scene.world.color=(.25,.27,.32)
def aim(ob): ob.rotation_euler=(Vector((0,0,.55))-ob.location).to_track_quat('-Z','Y').to_euler()
for pos,col in [((-3,-3,4),(1,.8,.55)),((3,0,3),(.65,.83,1))]:
    bpy.ops.object.light_add(type="AREA",location=pos)
    lamp=bpy.context.object
    lamp.data.energy=400
    lamp.data.color=col
    lamp.data.size=3
    aim(lamp)
bpy.ops.object.camera_add(location=(3,-8,2.9))
scene.camera=bpy.context.object
aim(scene.camera)
scene.render.filepath=str(out/'desk.png')
bpy.ops.render.render(write_still=True)
