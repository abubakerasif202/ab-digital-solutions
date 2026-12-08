import {
  Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, Texture, WebGLRenderer,
} from "three";

/**
 * A single textured plane in a physical perspective camera. The same decoded
 * image powers both layers; the little dolly move never needs a second asset.
 */
export function mountHarbourScene(frame: HTMLElement, layer: HTMLElement, image: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (!context) throw new Error("No suitable graphics context");
  const renderer = new WebGLRenderer({ canvas, context, antialias: false });
  canvas.setAttribute("aria-hidden", "true");
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, .1, 20);
  camera.position.z = 3;
  const geometry = new PlaneGeometry(1, 1);
  const texture = new Texture(image);
  texture.colorSpace = SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = texture.magFilter;
  texture.needsUpdate = true;
  const material = new MeshBasicMaterial({ map: texture, toneMapped: false });
  const plane = new Mesh(geometry, material);
  scene.add(plane);
  const compact = matchMedia("(max-width: 720px), (pointer: coarse)");
  const constrained = navigator.hardwareConcurrency <= 4;
  let ratio = Math.min(devicePixelRatio || 1, compact.matches || constrained ? 1 : 1.4);
  let width = 0;
  let height = 0;
  let request = 0;
  let lastTime = 0;
  let slowFrames = 0;
  let animating = true;
  let lost = false;
  let disposed = false;
  let start = 0;
  let pointerX = 0;
  let pointerY = 0;
  let moved = false;

  const queue = () => {
    if (!request && animating && !lost && !disposed) request = requestAnimationFrame(draw);
  };
  const resize = () => {
    width = frame.clientWidth;
    height = frame.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const viewHeight = 6 * Math.tan(35 * Math.PI / 360);
    const aspect = image.naturalWidth / image.naturalHeight;
    const coverWidth = Math.max(viewHeight * camera.aspect, viewHeight * aspect) * 1.045;
    plane.scale.set(coverWidth, coverWidth / aspect, 1);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    queue();
  };
  function draw(now: number) {
    request = 0;
    if (!width || !height || !animating || lost || disposed) return;
    start ||= now;
    const phase = Math.min(1, (now - start) / 1650);
    const opening = (1 - phase) ** 3;
    const goalX = pointerX * .025;
    const goalY = pointerY * .018;
    plane.position.x += (goalX - plane.position.x) * .12;
    plane.position.y += (goalY - plane.position.y) * .12;
    camera.position.z = 3 - opening * .02;
    plane.rotation.y = plane.position.x * .16;
    renderer.render(scene, camera);
    layer.dataset.ready = "true";
    if (lastTime && now - lastTime > 34 && ratio > 1) {
      slowFrames += 1;
      if (slowFrames >= 8) {
        ratio = 1;
        resize();
      }
    }
    if (phase < 1 || Math.abs(goalX - plane.position.x) + Math.abs(goalY - plane.position.y) > .0006) {
      lastTime = now;
      queue();
    } else {
      lastTime = 0;
    }
  }

  const drift = () => {
    const bounds = frame.getBoundingClientRect();
    pointerY = Math.max(-1, Math.min(1, 1 - bounds.bottom / (window.innerHeight || 1)));
    if (!moved) queue();
  };
  const onMove = (event: PointerEvent) => {
    if (!animating || event.pointerType === "touch") return;
    const bounds = frame.getBoundingClientRect();
    moved = true;
    pointerX = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    pointerY = 1 - ((event.clientY - bounds.top) / bounds.height) * 2;
    queue();
  };
  const onLeave = () => { pointerX = 0; moved = false; drift(); };
  const onScroll = () => { if (animating && !moved) drift(); };
  const contextLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    lastTime = 0;
    queueStop();
    layer.removeAttribute("data-ready");
  };
  const contextRestored = () => {
    lost = false;
    texture.needsUpdate = true;
    queue();
  };
  function queueStop() {
    if (request) cancelAnimationFrame(request);
    request = 0;
  }

  layer.append(canvas);
  const observer = new ResizeObserver(resize);
  observer.observe(frame);
  image.addEventListener("load", syncImage);
  function syncImage() { texture.needsUpdate = true; resize(); }
  canvas.addEventListener("webglcontextlost", contextLost);
  canvas.addEventListener("webglcontextrestored", contextRestored);
  frame.addEventListener("pointermove", onMove, { passive: true });
  frame.addEventListener("pointerleave", onLeave);
  window.addEventListener("scroll", onScroll, { passive: true });
  resize();

  return {
    setVisible(visible: boolean) {
      animating = visible;
      if (visible) { drift(); queue(); }
      else { lastTime = 0; queueStop(); }
    },
    dispose() {
      disposed = true;
      queueStop();
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      image.removeEventListener("load", syncImage);
      frame.removeEventListener("pointermove", onMove);
      frame.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("webglcontextlost", contextLost);
      canvas.removeEventListener("webglcontextrestored", contextRestored);
      layer.removeAttribute("data-ready");
      canvas.remove();
      geometry.dispose();
      texture.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
