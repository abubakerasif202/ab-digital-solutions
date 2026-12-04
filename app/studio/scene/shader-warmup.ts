import type { Camera, Object3D, Scene, WebGLRenderer } from "three";

/** Cancellable counterpart to Three 185's non-cancellable compileAsync poll. */
export function compileStageShaders(renderer: WebGLRenderer, root: Object3D, camera: Camera, scene: Scene, requestFrame = requestAnimationFrame, cancelFrame = cancelAnimationFrame) {
  let cancelled = false;
  let frame = 0;
  let resolveReady!: () => void;
  let rejectReady!: (error: unknown) => void;
  const ready = new Promise<void>((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
  try {
    renderer.compile(root, camera, scene);
    const context = renderer.getContext();
    const extension = context.getExtension("KHR_parallel_shader_compile");
    // info.programs is renderer-owned: three removes an entry when it releases (deletes) that program, so membership
    // is the disposal check. Not gl.isProgram: it is a synchronous round trip that waits for the GPU process to
    // finish every queued command, including the compiles being polled (measured ~5,300 calls and 1.8-2.5 s of
    // main-thread blocking per first entry on Iris Xe/ANGLE D3D11). COMPLETION_STATUS_KHR itself does not block.
    const live = renderer.info.programs ?? [];
    const entries = [...live];
    const check = () => {
      if (cancelled) return;
      try {
        if (context.isContextLost()) throw new Error("Studio shader context lost");
        if (!extension) { resolveReady(); return; } // Functional fallback; first use may still stall.
        let complete = true;
        for (const entry of entries) {
          if (!live.includes(entry)) throw new Error("Studio shader program disposed during preparation");
          if (!context.getProgramParameter(entry.program as WebGLProgram, extension.COMPLETION_STATUS_KHR)) complete = false;
        }
        if (complete) resolveReady();
        else frame = requestFrame(check);
      } catch (error) { rejectReady(error); }
    };
    frame = requestFrame(check);
  } catch (error) { rejectReady(error); }
  return { ready, cancel() { cancelled = true; cancelFrame(frame); resolveReady(); } };
}
