import type { Camera, Object3D, Scene, WebGLRenderer } from "three";

/** Cancellable counterpart to Three 185's non-cancellable compileAsync poll. */
export function compileStageShaders(
  renderer: WebGLRenderer,
  root: Object3D,
  camera: Camera,
  scene: Scene,
  requestFrame = requestAnimationFrame,
  cancelFrame = cancelAnimationFrame,
  maxWaitMs = 2500,
) {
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
    const deadline = performance.now() + maxWaitMs;
    const check = () => {
      if (cancelled) return;
      try {
        if (context.isContextLost()) throw new Error("Studio shader context lost");
        if (!extension || performance.now() >= deadline) { resolveReady(); return; }
        let complete = true;
        for (const entry of entries) {
          // StrictMode effect replay or dynamic quality changes can legitimately release an old program;
          // skip removed/uninitialised entries rather than aborting the entire 3D Studio.
          if (!live.includes(entry) || !entry.program) continue;
          if (!context.getProgramParameter(entry.program as WebGLProgram, extension.COMPLETION_STATUS_KHR)) {
            complete = false;
            break;
          }
        }
        if (complete) resolveReady();
        else frame = requestFrame(check);
      } catch (error) { rejectReady(error); }
    };
    frame = requestFrame(check);
  } catch (error) { rejectReady(error); }
  return { ready, cancel() { cancelled = true; cancelFrame(frame); resolveReady(); } };
}
