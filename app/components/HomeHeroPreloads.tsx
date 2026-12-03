"use client";

export function HomeHeroPreloads() {
  // SSR emits document links; Flight prefetches only this component's reference.
  return (
    <>
      <link rel="preload" as="image" fetchPriority="high" media="(max-width: 900px)" href="/cinematic/sydney-plate-harbour-mobile.webp" />
      <link rel="preload" as="image" fetchPriority="high" media="(width > 900px)" href="/cinematic/sydney-plate-harbour-desktop.webp" />
    </>
  );
}
