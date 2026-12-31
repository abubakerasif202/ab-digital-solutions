import { FloorBounce, Pendants } from "./Interiors";
import { useContext, useMemo } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { departments } from "../departments";
import { RoundedBox } from "@react-three/drei";
import { monogramUrl, screenTextureUrl } from "../studio-assets";
import { useStudioModel } from "./load-model";
import { AuthoredProp } from "./AuthoredProps";
import { DetailBoxes, FixtureShadows, type BoxDetail } from "./RoomDetails";
import { DisplayImage, HotspotFloorContext, HotspotsHiddenContext } from "./Spaces";
import { WalnutMaterial } from "./Materials";

const ink="#101a1a", gold="#cba761";
const joinery: BoxDetail[] = [
  // Recessed shelf returns and a ribbed crown line carry the walnut ceiling
  // across the window bays. Trim and blinds share the joinery instance batch.
  ...[-3.14, -1.87].map((x): BoxDetail => [ink, [x, 1.575, -1.38], [.037, 3.09, .33]]),
  ...Array.from({length: 4}, (_, i): BoxDetail => [
    "#63412d", [.65, 2.835 - i * .06, -1.495], [4.85, .022, .135],
  ]),
  ...[-1, 1].flatMap((side): BoxDetail[] => [
    [ink, [side * 3.1, 3.055, 1.145], [.092, .135, 5.54]],
    ...[-.34, 1.12, 2.58].map((z): BoxDetail => [ink, [side * 3.1, 1.605, z], [.044, 2.82, .041]]),
    [ink, [side * .39, .825, .05], [.237, .018, .133]],
    [gold, [side * .39, .837, .05], [.22, .006, .12]],
    [ink, [side * .39, .911, .048], [.008, .15, .01]],
    [ink, [side * .39, .976, .08], [.739, .006, .044]],
  ]),
  // Compact laptop keyboard and trackpad sit above the aluminium palm rest.
  ...Array.from({length: 40}, (_, i): BoxDetail => [
    "#535b61", [.829 + i % 10 * .038, .843, .055 + Math.floor(i / 10) * .034], [.034, .003, .028],
  ]),
  ["#434d54", [1, .8425, .242], [.148, .002, .086]],

  // Return glazing rails, window sill and recessed lighting channels.
  [gold,[.65,.23,-1.55],[4.88,.045,.17]],
  [ink,[.65,3.02,-1.57],[4.88,.15,.14]],
  ...[-1,1].flatMap((side):BoxDetail[]=>[
    [gold,[side*3.1,1.57,1.15],[.047,.055,5.54]],
    [ink,[side*3.1,.18,1.15],[.08,.12,5.54]],
  ]),
  // Leather blotter, compact keyboard and stepped material samples.
  ["#432228",[0,.82,.32],[1.11,.006,.32]],
  [ink,[0,.833,.33],[.45,.018,.156]],
  ...Array.from({length:60},(_,i):BoxDetail=>[i===0?"#b3122e":"#747676",
    [-.203+i%15*.029,.847,.28+Math.floor(i/15)*.032],[.025,.01,.027]]),
  ...["#833342",gold,"#ded2bc",ink].map((tone,i):BoxDetail=>[tone,[-1.24+i*.085,.822+i*.006,.34],[.14,.006,.19]]),
  [gold,[1,.851,.025],[.42,.019,.021]],
  ...Array.from({length:9},(_,i):BoxDetail=>[i%2?gold:ink,[-1.155+i*.023,.84,.212],[.012,.014,.008]]),
  [ink,[0,.52,.32],[2.36,.42,.066]],
  [gold,[0,.32,.36],[2.35,.012,.012]],
  ...Array.from({length:46},(_,i):BoxDetail=>[i%2?"#493023":"#644431",[-1.125+i*.05,.525,.361],[.033,.377,.026]]),
  ...Array.from({length:4},(_,i):BoxDetail=>[ink,[-1.8+i*1.64,1.59,-1.61],[.042,3.18,.09]]),
  ...Array.from({length:21},(_,i):BoxDetail=>["#60412d",[-3+i*.3,3.155,1.1],[.09,.05,5.69]]),
  [ink,[0,3.26,1.1],[6.5,.16,5.8]],
  [ink,[-2.51,1.6,-1.6],[1.33,3.17,.16]],
  ...Array.from({length:5},(_,i):BoxDetail=>[gold,[-2.51,.56+i*.53,-1.42],[1.32,.035,.41]]),
  ...Array.from({length:27},(_,i):BoxDetail=>{
    const h=.19+.14*Math.abs(Math.sin(i*39));
    return [[ink,gold,"#e4ded0","#762139"][i%4],[-3+i%9*.061+Math.floor(i/9)*.17,.58+Math.floor(i/9)*.53+h/2,-1.38],[.056,h,.19]];
  }),
  ...[-1,1].flatMap((s):BoxDetail[]=>[
    [ink,[s*1.23,.394,0],[.35,.72,.83]],
    [gold,[s*1.23,.075,0],[.36,.045,.84]],
    [ink,[s*3.1,1.59,3.86],[.11,3.18,.11]],
    [gold,[s*.39,.96,.08],[.035,.29,.05]],
    [ink,[s*.39,1.24,.08],[.767,.536,.04]],
  ]),
  [gold,[0,.749,0],[3,.018,.96]],
  [ink,[1,.828,.16],[.46,.027,.29]],
  [ink,[1,.975,.014],[.46,.29,.019]],
  [ink,[-1.06,.84,.12],[.28,.05,.18]],
];
export function ExecutiveOffice({ onVisit }: { onVisit: (slug: string) => void }){
  const {scene}=useStudioModel(monogramUrl);
  const floor = useContext(HotspotFloorContext);
  const hidden = useContext(HotspotsHiddenContext);
  // Raycasting still hits meshes under invisible decks during floor changes.
  const visitScreen = (slug: string) => hidden || floor !== departments.rooftop.floor
    ? undefined
    : (event: ThreeEvent<MouseEvent>) => {
        if (event.delta > 5) return;
        for (let node = event.eventObject.parent; node; node = node.parent) {
          if (!node.visible) return;
        }
        event.stopPropagation();
        onVisit(slug);
      };
  const mark=useMemo(()=>scene.clone(true),[scene]);
  return <group position={[-6.5,0,2.7]}>
    <mesh position={[.66,1.61,-1.61]}>
      <boxGeometry args={[4.9,3.12,.018]}/>
      <meshStandardMaterial color="#92b5cb" transparent opacity={.09} roughness={.16} depthWrite={false}/>
    </mesh>
    {[-1,1].map(side=><mesh key={side} position={[side*3.1,1.58,1.15]}>
      <boxGeometry args={[.014,2.92,5.5]}/>
      <meshStandardMaterial color="#a4c1d1" transparent opacity={.075} depthWrite={false} roughness={.12}/>
    </mesh>)}
    <mesh position={[.36,.842,.33]} scale={[.037,.024,.059]}>
      <sphereGeometry args={[1,16,10]}/><meshStandardMaterial color="#232425"/>
    </mesh>
    <RoundedBox args={[5.68,.04,3.54]} position={[0,.023,.31]} radius={.018} smoothness={2}>
      <meshStandardMaterial color="#31252a" roughness={.99}/>
    </RoundedBox>
    <DetailBoxes pieces={joinery} />
    <FloorBounce room="study"/>
    <Pendants study/>
    <DetailBoxes luminous pieces={[-1,1].map((s):BoxDetail=>["#ffe0a6",[s*2.86,3.12,1.1],[.032,.02,5.7]])} />
    <FixtureShadows fixtures={[[-.39,.05,.22,.105],[.39,.05,.22,.105],[1,.16,.32,.22],[-1.06,.12,.21,.16]]} height={.8165}/>
    <FixtureShadows fixtures={[[0,0,1.98,.85],[-2.55,1.35,.72,.7]]} height={.046}/>
    <RoundedBox args={[3.06,.06,1]} position={[0,.786,0]} radius={.022} smoothness={2}><WalnutMaterial /></RoundedBox>
    <primitive object={mark} position={[-2.51,2.36,-1.3]} scale={.19} />
    {["wild-pest-solutions","hf-removals-adelaide"].map((slug,i)=><group key={slug} position={[(i-.5)*.78,1.24,.079]} scale={.217}
      onClick={visitScreen(slug)}>
      <DisplayImage image={screenTextureUrl(slug,false)} dimmed={false}/>
    </group>)}
    <group position={[1,.975,.013]} scale={.12} onClick={visitScreen("wild-pest-solutions")}><DisplayImage image={screenTextureUrl("wild-pest-solutions",false)} dimmed={false}/></group>
    <AuthoredProp model="loungeChair" position={[0,.04,-.92]}/>
    <AuthoredProp model="accentChair" position={[-2.55,.04,1.35]} rotation={[0,2.1,0]}/>
    <AuthoredProp model="indoorPlant" position={[2.65,.04,-1.15]}/>
  </group>;
}
