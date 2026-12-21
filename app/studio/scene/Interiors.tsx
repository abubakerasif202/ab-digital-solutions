import { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { STUDIO_ASSET_REV } from "../studio-assets";
import { useStudioTexture } from "./load-model";
import { BrassMaterial } from "./Materials";

type Room = "meeting" | "study" | "gallery" | "reception" | "work";
const footprints: Record<Room,[number,number,number,number,number]> = {
  meeting:[5.6,.083,4.3,6.8,6.8], study:[0,.045,.31,5.68,3.54],
  gallery:[-4.9,.044,-4.9,10.8,4], reception:[-5,.123,3.4,7,5], work:[0,.024,-.05,6.48,3.6],
};

// The receiver stores only fixture occlusion and local electric bounce in linear space.
export function FloorBounce({room}:{room:Room}) {
  const map = useStudioTexture(`/studio/${STUDIO_ASSET_REV}/textures/bounce-${room}.webp`);
  const [x,y,z,w,d] = footprints[room];
  return <mesh position={[x,y,z]} rotation={[-Math.PI/2,0,0]} raycast={()=>{}} renderOrder={-1}>
    <planeGeometry args={[w,d]}/>
    <meshBasicMaterial map={map} blending={THREE.MultiplyBlending} premultipliedAlpha transparent depthWrite={false} fog={false} toneMapped={false}/>
  </mesh>;
}

function join(parts: THREE.BufferGeometry[]) {
  const geometry = mergeGeometries(parts);
  parts.forEach(part=>part.dispose());
  return geometry;
}

// Each canopy is batched by finish. The drops sit outside the monogram's sightline.
export function Pendants({study=false}:{study?:boolean}) {
  const [metal,opal] = useMemo(()=>{
    const hardware:THREE.BufferGeometry[]=[], bulbs:THREE.BufferGeometry[]=[];
    for (const side of [-1,1]) {
      const x=side*(study?1.86:2.48), z=study?.5:3.72;
      hardware.push(new THREE.CylinderGeometry(.37,.37,.049,32).translate(x,-.023,z));
      for(let i=0;i<7;i++){
        const angle=i*2.39996, r=Math.sqrt(i)*.123;
        const px=x+r*Math.sin(angle), pz=z+r*Math.cos(angle);
        const drop=(study?.43:.67)+.125*i;
        hardware.push(new THREE.CylinderGeometry(.006,.006,drop,6).translate(px,-drop/2,pz),
          new THREE.CylinderGeometry(.036,.048,.155,14).translate(px,-drop,pz));
        bulbs.push(new THREE.SphereGeometry(.072,14,10).scale(1,1.6,1).translate(px,-drop-.16,pz));
      }
    }
    return [join(hardware),join(bulbs)];
  },[study]);
  return <group position={study?[0,3.14,0]:[-5,4.32,0]} userData={{studioOcclusion:false}}>
    <mesh geometry={metal}><BrassMaterial/></mesh>
    <mesh geometry={opal}><meshStandardMaterial color="#fff6df" emissive="#ffcd83" emissiveIntensity={1.4} roughness={.28}/></mesh>
  </group>;
}

export function ConferenceTable() {
  const flutes = useMemo(()=>join(Array.from({length:64},(_,i)=>{
    const theta=i*Math.PI/32;
    return new THREE.CylinderGeometry(.023,.026,.613,8)
      .translate(.515*Math.cos(theta),.422,.515*Math.sin(theta));
  })),[]);
  const trim = useMemo(()=>join([
    new THREE.CylinderGeometry(.595,.61,.045,64).translate(0,.106,0),
    new THREE.CylinderGeometry(.575,.555,.039,64).translate(0,.724,0),
    ...[1.775,1.54].map(radius=>new THREE.TorusGeometry(radius,.009,6,96).rotateX(Math.PI/2).translate(0,.777,0)),
  ]),[]);
  return <group position={[5.6,0,4.3]}>
    <mesh position={[0,.42,0]}><cylinderGeometry args={[.51,.51,.615,64]}/><meshStandardMaterial color="#201711"/></mesh>
    <mesh geometry={flutes}><meshStandardMaterial color="#805332" roughness={.34} metalness={.28}/></mesh>
    <mesh geometry={trim}><BrassMaterial/></mesh>
    <mesh position={[0,.762,0]}>
      <cylinderGeometry args={[1.8,1.8,.042,96]}/>
      <meshStandardMaterial color="#37565c" metalness={.2} roughness={.104} transparent opacity={.67} depthWrite={false} envMapIntensity={1.3}/>
    </mesh>
  </group>;
}
