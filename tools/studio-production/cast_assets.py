"""Create two rig-compatible render meshes from the licensed Rocketbox sources."""
from pathlib import Path
import struct
import json
import numpy as np
import sys

def read(path):
    data=path.read_bytes()
    end=20+struct.unpack_from("<I",data,12)[0]
    doc=json.loads(data[20:end])
    raw=data[end+8:]
    def view(i):
        v=doc["bufferViews"][i]
        start=v.get("byteOffset",0)
        return raw[start:start+v["byteLength"]]
    def array(i):
        a=doc["accessors"][i]
        dtype={5126:"<f4",5123:"<u2",5121:"u1",5125:"<u4"}[a["componentType"]]
        return np.frombuffer(view(a["bufferView"]),dtype=dtype).reshape(a["count"],-1)
    batches=[]
    for m in range(len(doc["materials"])):
        pieces=[p for p in doc["meshes"][0]["primitives"] if p["material"]==m]
        attrs={k:np.concatenate([array(p["attributes"][k]) for p in pieces]) for k in pieces[0]["attributes"]}
        indices=[]
        offset=0
        for part in pieces:
            indices.append(array(part["indices"]).reshape(-1,3)+offset)
            offset+=len(array(part["attributes"]["POSITION"]))
        batches.append((attrs,np.concatenate(indices)))
    return doc,batches,[view(i["bufferView"]) for i in doc["images"]],array(doc["skins"][0]["inverseBindMatrices"])

def normalise(x):
    return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-9)

def refine(attrs,faces):
    # Hermite edge midpoints using endpoint normals, without welding eyelids to eyeballs.
    a,b,c=faces.T
    edges,lookup=np.unique(np.sort(np.stack([np.r_[a,b,c],np.r_[b,c,a]],1),1),axis=0,return_inverse=True)
    i,j=edges.T
    p=attrs["POSITION"]
    n=attrs["NORMAL"]
    extra={k:(v[i]+v[j])*.5 for k,v in attrs.items()}
    delta=p[j]-p[i]
    tangent=(delta*n[i]).sum(1)[:,None]*n[i]-(delta*n[j]).sum(1)[:,None]*n[j]
    extra["POSITION"]-=np.clip(tangent*.1,-.0018,.0018)
    extra["NORMAL"]=normalise(extra["NORMAL"])
    joints=np.hstack([attrs["JOINTS_0"][i],attrs["JOINTS_0"][j]])
    weights=np.hstack([attrs["WEIGHTS_0"][i],attrs["WEIGHTS_0"][j]])*.5
    for col in range(7):
        matches=joints[:,col,None]==joints[:,col+1:]
        weights[:,col]+=(matches*weights[:,col+1:]).sum(1)
        weights[:,col+1:][matches]=0
    order=np.argsort(-weights,axis=1)[:,:4]
    extra["JOINTS_0"]=np.take_along_axis(joints,order,axis=1)
    w=np.take_along_axis(weights,order,axis=1)
    extra["WEIGHTS_0"]=w/w.sum(1,keepdims=True)
    ab,bc,ca=np.split(lookup+len(p),3)
    triangles=np.vstack([np.c_[a,ab,ca],np.c_[ab,b,bc],np.c_[ca,bc,c],np.c_[ab,bc,ca]])
    return {k:np.vstack([v,extra[k]]) for k,v in attrs.items()},triangles


def detailing(doc,batches,role):
    # Surface-fitted strips inherit the same four bone influences as the closest vertex.
    names=[doc["nodes"][i]["name"] for i in doc["skins"][0]["joints"]]
    head,tri=batches[1]
    pos=head["POSITION"]
    vertices=[]
    faces=[]
    def strip(points,colour,source,width):
        base=len(vertices)
        for index,(point,anchor) in enumerate(points):
            for sign in (-1,1):
                vertices.append((point+[0,sign*width,0],[0,0,1],colour,source["JOINTS_0"][anchor],source["WEIGHTS_0"][anchor]))
            if index:
                k=base+index*2
                faces.extend([(k-2,k-1,k),(k,k-1,k+1)])
    def surface(x,y,source,triangles):
        verts=source["POSITION"]
        v=verts[triangles]
        sel=(v[:,:,0].min(1)<=x)&(v[:,:,0].max(1)>=x)&(v[:,:,1].min(1)<=y)&(v[:,:,1].max(1)>=y)
        t=triangles[sel]
        if not len(t): return None
        a,b,c=verts[t].transpose(1,0,2)
        u,v=b-a,c-a
        den=u[:,0]*v[:,1]-v[:,0]*u[:,1]
        valid=abs(den)>1e-11
        den[~valid]=1
        s=((x-a[:,0])*v[:,1]-(y-a[:,1])*v[:,0])/den
        r=(u[:,0]*(y-a[:,1])-u[:,1]*(x-a[:,0]))/den
        hit=valid&(s>=0)&(r>=0)&(s+r<=1)
        if not hit.any(): return None
        z=a[:,2]+s*u[:,2]+r*v[:,2]
        k=np.argmax(np.where(hit,z,-10))
        return np.array([x,y,z[k]+.00056]),t[k,np.argmax([1-s[k]-r[k],s[k],r[k]])]
    if role!="designer":
        # Trace short overlapping locks over the outer hair-card envelope.
        hair,hair_tri=batches[-1]
        rng=np.random.default_rng(1257)
        crown=hair["POSITION"][:,1].max()
        for i in range(190):
            t=rng.uniform(-.95,.95)
            curve=[]
            for f in np.linspace(0,1,8):
                x=.079*t+.019*f
                y=crown-.008-.023*t*t-rng.uniform(0,.0004)-.032*f+.008*np.sin(f*3.14)
                hit=surface(x,y,hair,hair_tri)
                if hit and hit[0][2]>-.012:
                    if curve and abs(hit[0][2]-curve[-1][0][2])>.013: break
                    curve.append(hit)
            if len(curve)>2:
                shade=rng.uniform(.48,1.67)
                base=np.array([.168,.098,.054] if role=="walker" else [.033,.017,.012])
                strip(curve,base*shade,hair,.00032)
    for side,sign in (("L",1),("R",-1)):
        eye=names.index("Bip01_"+side+"Eye")
        idx=np.where((head["JOINTS_0"]==eye).any(1))[0]
        centre=(pos[idx].max(0)+pos[idx].min(0))/2
        x,y,_=centre
        # Two tapered eyebrow ridges, aligned to the brow bones.
        for row in range(5):
            curve=[]
            for t in np.linspace(0,1,17):
                hit=surface(x+sign*(t-.48)*.042,y+.0155+.0043*np.sin(np.pi*t)-.003*t+row*.00059*(1-t),head,tri)
                if hit is not None: curve.append(hit)
            strip(curve,[.115,.062,.042] if role=="designer" else [.055,.027,.017],head,.00022)
        # Micro catchlights on the eye surface. Anchor to the eye, never the upper lid.
        front=pos[idx,2].max()
        for dx,dy,radius in ((-.002,.0017,.00087),(.0025,.00055,.00037)):
            ring=[]
            for t in np.linspace(-1,1,5):
                ring.append((np.array([x+dx+t*radius,y+dy,front-.0004]),idx[0]))
            strip(ring,[1,.97,.89],head,radius*.72)
    body,tri=batches[0]
    # Twin rows of welt stitching over the pocket and a turned gold pocket pin.
    chest=1.31 if role in ("developer","designer") else 1.26
    for sign in (-1,1):
        for row in range(2):
            line=[]
            for t in np.linspace(0,1,14):
                hit=surface(sign*(.073+t*.076),chest-.17+.012*t+.003*row,body,tri)
                if hit is not None: line.append(hit)
            strip(line,[.053,.038,.032],body,.0012)
    for row in range(4):
        line=[]
        for t in np.linspace(0,1,8):
            hit=surface(.081+t*.019,chest+.008*t+row*.0016,body,tri)
            if hit is not None: line.append(hit)
        strip(line,[.88,.55,.18] if row in (0,3) else [.35,.015,.026],body,.001)
    return dict(zip(["POSITION","NORMAL","COLOR_0","JOINTS_0","WEIGHTS_0"],map(np.asarray,zip(*vertices)))),np.asarray(faces)


def write(path,doc,batches,images,bind):
    data=bytearray()
    views=[]
    access=[]
    def chunk(raw):
        data.extend(bytes(-len(data)%4))
        views.append(dict(buffer=0,byteOffset=len(data),byteLength=len(raw)))
        data.extend(raw)
        return len(views)-1
    def attribute(key,values):
        integer=key in ("JOINTS_0","indices")
        if integer and values.max()>=65536: raise ValueError("Index overflow")
        values=np.asarray(values,dtype="<u2" if integer else "<f4")
        if not np.isfinite(values).all(): raise ValueError(key)
        kind={1:"SCALAR",2:"VEC2",3:"VEC3",4:"VEC4",16:"MAT4"}[values.shape[1]]
        entry=dict(bufferView=chunk(values.tobytes()),componentType=5123 if integer else 5126,count=len(values),type=kind)
        if key=="POSITION":
            entry.update(min=values.min(0).tolist(),max=values.max(0).tolist())
        access.append(entry)
        return len(access)-1
    for image,content in zip(doc["images"],images):
        image["bufferView"]=chunk(content)
    parts=[]
    for m,(attrs,tri) in enumerate(batches):
        parts.append(dict(attributes={k:attribute(k,v) for k,v in attrs.items()},indices=attribute("indices",tri.reshape(-1,1)),material=m))
    doc["meshes"][0]["primitives"]=parts
    doc["skins"][0]["inverseBindMatrices"]=attribute("bind",bind)
    doc.update(accessors=access,bufferViews=views,buffers=[dict(byteLength=len(data))])
    text=json.dumps(doc,separators=(",",":")).encode()
    text+=b" "*(-len(text)%4)
    data.extend(bytes(-len(data)%4))
    result=struct.pack("<4sIII4s",b"glTF",2,28+len(text)+len(data),len(text),b"JSON")+text+struct.pack("<I4s",len(data),b"BIN\0")+data
    path.write_bytes(result)
    print(path,len(result),sum(len(t) for _,t in batches),len(batches))

if __name__=="__main__":
    source,out=map(Path,sys.argv[1:3])
    if source.resolve()==out.resolve(): raise ValueError("Keep masters separate")
    out.mkdir(parents=True,exist_ok=True)
    for role in ("developer","designer","receptionist","walker"):
        name="char-"+role+".glb"
        doc,batches,images,bind=read(source/name)
        write(out/name,doc,batches,images,bind)
        hero=[refine(*batch) if i<2 else batch for i,batch in enumerate(batches)]
        hero.append(detailing(doc,hero,role))
        doc["materials"].append(dict(name="Tailoring",doubleSided=True))
        # Close-up geometry borrows the base rig materials at runtime.
        doc["images"]=[]
        doc["textures"]=[]
        doc["samplers"]=[]
        doc["materials"]=[dict(name=m["name"]) for m in doc["materials"]]
        write(out/("portrait-"+role+".glb"),doc,hero,[],bind)
