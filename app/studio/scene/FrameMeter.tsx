import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";

export function FrameMeter() {
  const output = useRef<HTMLOutputElement | null>(null);
  const frames = useRef<number[]>([]);
  useEffect(() => {
    const meter = document.createElement("output");
    meter.hidden = !new URLSearchParams(location.search).has("stats");
    meter.style.cssText = "position:fixed;top:80px;left:12px;background:#071516ef;color:white;padding:10px;z-index:9999;pointer-events:none";
    document.body.append(meter);
    output.current = meter;
    const toggle = (e: KeyboardEvent) => {
      if (e.key === "F8") meter.hidden = !meter.hidden;
    };
    window.addEventListener("keydown", toggle);
    return () => { window.removeEventListener("keydown", toggle); meter.remove(); };
  }, []);
  useFrame(({ gl }, dt) => {
    if (!output.current || output.current.hidden) return;
    const sample = frames.current;
    sample.push(dt);
    if (sample.length < 60) return;
    sample.sort((a,b)=>a-b);
    const {render,memory} = gl.info;
    const {width,height} = gl.domElement;
    output.current.value = `${width}×${height} · ${Math.round(1/sample[30])} median fps · ${render.calls} calls · ${render.triangles} triangles · ${memory.textures} textures`;
    sample.length = 0;
  });
  return null;
}
