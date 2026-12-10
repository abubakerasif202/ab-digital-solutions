"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { HeroFallback } from "./HeroFallback";
import { buildParticles, clamp01, glide, type Particle } from "./film/logo-reveal-math";
import {
  HERO_3D_LIGHTING,
  HERO_SWEEP_FRAGMENT_SHADER,
  HERO_SWEEP_VERTEX_SHADER,
  type Hero3DQuality,
} from "./hero-3d-config";

const INTRO_MS = 3800;
const SEEN_KEY = "ab-logo-reveal-seen";
const REST_YAW = -0.06;
const REST_PITCH = -0.025;

interface Hero3DCanvasProps {
  className?: string;
  quality?: Hero3DQuality;
  /** Static stand-in shown until WebGL is ready or if it fails. Defaults to the approved artwork. */
  fallback?: React.ReactNode;
}

/** 1×1 transparent placeholder texture so ShaderMaterial never samples a null sampler2D. */
function createPlaceholderTexture(): THREE.DataTexture {
  const texture = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat);
  texture.needsUpdate = true;
  return texture;
}

function isRectInViewport(rect: DOMRect): boolean {
  return rect.width > 0
    && rect.height > 0
    && rect.bottom > 0
    && rect.top < window.innerHeight
    && rect.right > 0
    && rect.left < window.innerWidth;
}

export function Hero3DCanvas({ className = "", quality = "desktop", fallback }: Hero3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rendererFailed, setRendererFailed] = useState(false);

  useEffect(() => {
    if (rendererFailed) return;

    const container = containerRef.current;
    if (!container) return;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let prefersReducedMotion = reducedMotionQuery.matches;

    // Scene Setup — transparent background so the host Gilt & Ruby surface always shows cleanly.
    const scene = new THREE.Scene();

    // Three-point + hemisphere studio lighting rig so lit PBR materials never appear black.
    const ambientLight = new THREE.AmbientLight(
      HERO_3D_LIGHTING.ambient.color,
      HERO_3D_LIGHTING.ambient.intensity,
    );
    const hemiLight = new THREE.HemisphereLight(
      HERO_3D_LIGHTING.hemisphere.skyColor,
      HERO_3D_LIGHTING.hemisphere.groundColor,
      HERO_3D_LIGHTING.hemisphere.intensity,
    );
    const keyLight = new THREE.DirectionalLight(
      HERO_3D_LIGHTING.key.color,
      HERO_3D_LIGHTING.key.intensity,
    );
    keyLight.position.set(...HERO_3D_LIGHTING.key.position);

    const fillLight = new THREE.DirectionalLight(
      HERO_3D_LIGHTING.fill.color,
      HERO_3D_LIGHTING.fill.intensity,
    );
    fillLight.position.set(...HERO_3D_LIGHTING.fill.position);

    const rimLight = new THREE.PointLight(
      HERO_3D_LIGHTING.rim.color,
      HERO_3D_LIGHTING.rim.intensity,
      HERO_3D_LIGHTING.rim.distance,
      HERO_3D_LIGHTING.rim.decay,
    );
    rimLight.position.set(...HERO_3D_LIGHTING.rim.position);

    scene.add(ambientLight, hemiLight, keyLight, fillLight, rimLight);

    // Camera Setup
    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || 500);
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 6.8);

    // Renderer Setup
    const isMobile = quality === "mobile";
    const isTablet = quality === "tablet";
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        premultipliedAlpha: true,
        powerPreference: isMobile || isTablet ? "low-power" : "high-performance",
      });
    } catch {
      const failureTimer = window.setTimeout(() => setRendererFailed(true), 0);
      return () => window.clearTimeout(failureTimer);
    }

    // Fill-rate budget: the sculpture is soft-edged, so retina desktops gain nothing visible above 1.5x.
    const currentPixelRatio = () => (isMobile
      ? Math.min(window.devicePixelRatio, 1.25)
      : isTablet
        ? 1
        : Math.min(window.devicePixelRatio, 1.5));

    const dpr = currentPixelRatio();
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = HERO_3D_LIGHTING.toneMappingExposure;
    // Explicit transparent clear avoids black background frames on every compositor.
    renderer.setClearColor(0x000000, 0);
    renderer.clear();

    const canvas = renderer.domElement;
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.appendChild(canvas);

    // Render the supplied artwork intact with lit PBR response + subtle emissive self-illumination
    // so the monogram always has luminous gilt warmth and can never crush to black.
    const heroGroup = new THREE.Group();
    heroGroup.rotation.set(REST_PITCH, REST_YAW, 0);
    scene.add(heroGroup);

    const geometry = new THREE.PlaneGeometry(4.8, (4.8 * 792) / 936);
    const placeholderTexture = createPlaceholderTexture();
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xfff1d6),
      emissiveIntensity: 0.42,
      roughness: 0.36,
      metalness: 0.18,
      transparent: true,
      opacity: 1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const artworkMesh = new THREE.Mesh(geometry, material);
    artworkMesh.visible = false;
    heroGroup.add(artworkMesh);

    const sweepMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uArtwork: { value: placeholderTexture },
        uHasTexture: { value: 0 },
        uProgress: { value: -0.35 },
        uSweepStrength: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
      },
      vertexShader: HERO_SWEEP_VERTEX_SHADER,
      fragmentShader: HERO_SWEEP_FRAGMENT_SHADER,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const sweep = new THREE.Mesh(geometry, sweepMaterial);
    sweep.position.z = 0.012;
    sweep.visible = false;
    heroGroup.add(sweep);

    let disposed = false;
    let textureReady = false;
    let contextLost = false;
    let loadedTexture: THREE.Texture | null = null;

    // Animation & Smooth Control State
    let animationFrameId = 0;
    let revealFrame = 0;
    let isVisible = !document.hidden && isRectInViewport(container.getBoundingClientRect());
    let isRunning = false;
    let inputListenersAttached = false;
    let nextRenderTime = 0;
    let lastFrameTime = 0;
    let seen = false;
    try { seen = sessionStorage.getItem(SEEN_KEY) === "1"; } catch { /* storage is optional */ }
    let introProgress = prefersReducedMotion || seen ? 1 : 0;

    const particleGeometry = new THREE.BufferGeometry();
    const particleMaterial = new THREE.PointsMaterial({
      size: isTablet ? 0.018 : 0.015,
      transparent: true,
      opacity: 0,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(particleGeometry, particleMaterial);
    points.frustumCulled = false;
    points.visible = false;
    heroGroup.add(points);

    let particles: Particle[] = [];
    let positions = new Float32Array(0);
    let particlesReady = introProgress === 1;

    let mouseX = 0;
    let mouseY = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let scrollY = 0;
    let targetScrollY = window.scrollY;
    const frameInterval = 1000 / (isMobile || isTablet ? 30 : 60);

    const stopLoop = () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      animationFrameId = 0;
      isRunning = false;
      nextRenderTime = 0;
      lastFrameTime = 0;
    };

    const renderStaticFrame = () => {
      if (!textureReady || disposed || contextLost) return;
      if (container.clientWidth === 0 || container.clientHeight === 0) return;
      artworkMesh.visible = true;
      sweep.visible = true;
      sweepMaterial.uniforms.uSweepStrength.value = 0;
      sweepMaterial.uniforms.uPointer.value.set(mouseX, mouseY);
      material.opacity = 1;
      camera.lookAt(scene.position);
      renderer.render(scene, camera);
      if (revealFrame || container.dataset.renderReady === "true") return;
      // Two frames establish the SVG/canvas before-state for a clean crossfade.
      revealFrame = requestAnimationFrame(() => {
        revealFrame = requestAnimationFrame(() => {
          if (!disposed && !contextLost) container.dataset.renderReady = "true";
          revealFrame = 0;
        });
      });
    };

    const animate = (timestamp: number) => {
      if (!isVisible || document.hidden || prefersReducedMotion || !textureReady || !particlesReady || contextLost || disposed) {
        stopLoop();
        return;
      }

      animationFrameId = requestAnimationFrame(animate);
      if (!nextRenderTime) nextRenderTime = timestamp;
      if (timestamp < nextRenderTime) return;

      do {
        nextRenderTime += frameInterval;
      } while (nextRenderTime <= timestamp);

      mouseX += (targetMouseX - mouseX) * 0.06;
      mouseY += (targetMouseY - mouseY) * 0.06;

      scrollY += (targetScrollY - scrollY) * 0.06;
      const scrollFactor = Math.min(scrollY / 1000, 2);

      if (introProgress < 1) {
        introProgress = Math.min(1, introProgress + (lastFrameTime ? timestamp - lastFrameTime : 0) / INTRO_MS);
      }
      lastFrameTime = timestamp;

      const settle = 1 - Math.pow(1 - introProgress, 3);
      const elapsed = (introProgress * INTRO_MS) / 1000;

      artworkMesh.visible = true;
      // Keep the monogram clearly visible even at intro start so the canvas never dips into darkness.
      material.opacity = introProgress === 1 ? 1 : 0.45 + 0.55 * glide(clamp01((elapsed - 1.0) / 1.4));
      particleMaterial.opacity = clamp01(elapsed / 0.45) * (1 - clamp01((elapsed - 2.3) / 1.3));
      points.visible = introProgress < 1 && particles.length > 0;

      sweep.visible = true;
      const sweepActive = elapsed > 2.0 && elapsed < 3.6;
      sweepMaterial.uniforms.uSweepStrength.value = sweepActive ? 1 : 0;
      sweepMaterial.uniforms.uProgress.value = -0.25 + clamp01((elapsed - 2.0) / 1.5) * 1.65;
      sweepMaterial.uniforms.uPointer.value.set(mouseX, mouseY);

      if (points.visible && particles.length) {
        particles.forEach((particle, index) => {
          const assembly = glide(clamp01((elapsed - particle.t0) / particle.du));
          const x = (particle.tx - 0.5) * 4.8;
          const y = (0.5 - particle.ty) * ((4.8 * 792) / 936);
          positions[index * 3] = particle.sx * 7 * (1 - assembly) + x * assembly;
          positions[index * 3 + 1] = particle.sy * 5 * (1 - assembly) + y * assembly;
          positions[index * 3 + 2] = (particle.sz / 900) * (1 - assembly) + 0.02;
        });
        particleGeometry.attributes.position.needsUpdate = true;
      }

      if (!seen) {
        seen = true;
        try { sessionStorage.setItem(SEEN_KEY, "1"); } catch { /* storage is optional */ }
      }

      // Gently shift key light with pointer for responsive gilt specular reflections.
      keyLight.position.set(
        HERO_3D_LIGHTING.key.position[0] + mouseX * 1.4,
        HERO_3D_LIGHTING.key.position[1] - mouseY * 0.9,
        HERO_3D_LIGHTING.key.position[2],
      );

      heroGroup.rotation.x = REST_PITCH + mouseY * 0.04;
      heroGroup.rotation.y = REST_YAW - (1 - settle) * 0.08 + mouseX * 0.08;
      heroGroup.position.y = -scrollFactor * 0.12;
      camera.position.x = mouseX * 0.12;
      camera.position.y = -mouseY * 0.12;
      camera.position.z = 6.8 + (1 - settle) * 0.22;
      camera.lookAt(scene.position);

      renderer.render(scene, camera);
      if (container.dataset.renderReady !== "true" && !revealFrame) {
        container.dataset.renderReady = "true";
      }

      if (
        introProgress >= 1
        && Math.abs(targetMouseX - mouseX) < 0.001
        && Math.abs(targetMouseY - mouseY) < 0.001
        && Math.abs(targetScrollY - scrollY) < 0.1
      ) {
        stopLoop();
      }
    };

    const startLoop = () => {
      if (isRunning || !isVisible || document.hidden || prefersReducedMotion || !textureReady || !particlesReady || contextLost || disposed) return;
      isRunning = true;
      nextRenderTime = 0;
      animationFrameId = requestAnimationFrame(animate);
    };

    if (!particlesReady) {
      void import("./film/logo-particles").then(({ logoParticles }) => {
        if (disposed) return;
        particles = buildParticles(logoParticles, isTablet ? 450 : 900);
        positions = new Float32Array(particles.length * 3);
        const colours = new Float32Array(particles.length * 3);
        const palette = ["#a87a2c", "#d1a64c", "#efc96a", "#fff1cf", "#d21736"];
        particles.forEach((particle, index) => {
          new THREE.Color(palette[particle.col]).toArray(colours, index * 3);
        });
        particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        particleGeometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
        particlesReady = true;
        startLoop();
      }).catch(() => {
        introProgress = 1;
        particlesReady = true;
        renderStaticFrame();
        startLoop();
      });
    }

    const textureLoader = new THREE.TextureLoader();
    const texture = textureLoader.load(
      "/brand/ab-hero-monogram.webp",
      (loaded) => {
        if (disposed) {
          loaded.dispose();
          return;
        }
        loadedTexture = loaded;
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        loaded.needsUpdate = true;

        material.map = loaded;
        material.emissiveMap = loaded;
        material.needsUpdate = true;

        sweepMaterial.uniforms.uArtwork.value = loaded;
        sweepMaterial.uniforms.uHasTexture.value = 1;

        textureReady = true;
        renderStaticFrame();
        startLoop();
      },
      undefined,
      () => {
        if (!disposed) setRendererFailed(true);
      },
    );

    const handleMouseMove = (event: MouseEvent) => {
      const bounds = container.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      targetMouseX = THREE.MathUtils.clamp(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -1, 1);
      targetMouseY = THREE.MathUtils.clamp(((event.clientY - bounds.top) / bounds.height) * 2 - 1, -1, 1);
      startLoop();
    };

    const handleScroll = () => {
      targetScrollY = window.scrollY;
      startLoop();
    };

    const hasHoverPointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const wantsPointerParallax = hasHoverPointer && !isTablet && !isMobile;

    const attachInputListeners = () => {
      if (inputListenersAttached) return;
      if (wantsPointerParallax) window.addEventListener("mousemove", handleMouseMove, { passive: true });
      window.addEventListener("scroll", handleScroll, { passive: true });
      inputListenersAttached = true;
    };

    const detachInputListeners = () => {
      if (!inputListenersAttached) return;
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("scroll", handleScroll);
      inputListenersAttached = false;
    };

    if (isVisible) attachInputListeners();

    const handleMotionChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
      if (prefersReducedMotion) {
        introProgress = 1;
        material.opacity = 1;
        points.visible = false;
        sweepMaterial.uniforms.uSweepStrength.value = 0;
        stopLoop();
        renderStaticFrame();
      } else {
        startLoop();
      }
    };
    reducedMotionQuery.addEventListener("change", handleMotionChange);

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting && document.visibilityState === "visible";
      if (isVisible) {
        attachInputListeners();
        if (prefersReducedMotion || introProgress >= 1) renderStaticFrame();
        startLoop();
      } else {
        stopLoop();
        detachInputListeners();
      }
    }, { threshold: 0 });
    visibilityObserver.observe(container);

    const handleVisibilityChange = () => {
      isVisible = !document.hidden && isRectInViewport(container.getBoundingClientRect());
      if (isVisible) {
        attachInputListeners();
        renderStaticFrame();
        startLoop();
      } else {
        stopLoop();
        detachInputListeners();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const handleContextLost: EventListener = (event) => {
      event.preventDefault();
      contextLost = true;
      isVisible = false;
      stopLoop();
      detachInputListeners();
      cancelAnimationFrame(revealFrame);
      delete container.dataset.renderReady;
      setRendererFailed(true);
    };

    const handleContextRestored: EventListener = () => {
      if (disposed) return;
      contextLost = false;
      if (loadedTexture) loadedTexture.needsUpdate = true;
      material.needsUpdate = true;
      renderer.setClearColor(0x000000, 0);
      isVisible = !document.hidden && isRectInViewport(container.getBoundingClientRect());
      renderStaticFrame();
      startLoop();
    };

    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);

    let renderedWidth = width;
    let renderedHeight = height;
    let renderedPixelRatio = dpr;

    const handleResize = () => {
      const newWidth = Math.max(1, container.clientWidth || window.innerWidth);
      const newHeight = Math.max(1, container.clientHeight || 500);
      const newPixelRatio = currentPixelRatio();

      if (
        newWidth === renderedWidth
        && newHeight === renderedHeight
        && newPixelRatio === renderedPixelRatio
      ) return;

      renderedWidth = newWidth;
      renderedHeight = newHeight;
      renderedPixelRatio = newPixelRatio;

      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(newPixelRatio);
      renderer.setSize(newWidth, newHeight);
      if (isVisible || prefersReducedMotion) renderStaticFrame();
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(revealFrame);
      delete container.dataset.renderReady;
      stopLoop();
      detachInputListeners();
      reducedMotionQuery.removeEventListener("change", handleMotionChange);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);

      disposed = true;
      placeholderTexture.dispose();
      texture.dispose();
      loadedTexture?.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();
      sweepMaterial.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      // Release the GPU context immediately; browsers cap live WebGL contexts per page.
      renderer.forceContextLoss();

      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    };
  }, [quality, rendererFailed]);

  if (rendererFailed) {
    return <>{fallback ?? <HeroFallback />}</>;
  }

  return (
    <div
      ref={containerRef}
      className={`hero-3d-container ${className}`}
      style={{
        width: "100%",
        height: "100%",
        minHeight: "450px",
        position: "relative",
        overflow: "hidden",
        pointerEvents: "none",
      }}
      aria-hidden="true"
    >
      {fallback ?? <HeroFallback />}
    </div>
  );
}
