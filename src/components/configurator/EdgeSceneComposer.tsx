"use client";

import { useEffect, useRef } from "react";

// ---------------------------------------------------------------------------
// Countertop Edge Profiles (2026-11-22) — one independent image layer.
// The base is the ORIGINAL island-corner photo (1638x2048); the single
// surface is a transparent WebP layer drawn on top of it, extracted
// from AI photos with the scene mask: the whole countertop (top +
// edge face) in the chosen marble cut with the chosen edge profile.
// Same pattern as LivingRoomSceneComposer: drawImage (base, layer),
// no getImageData, no tints. The layer comes from Vercel Blob, so it
// loads with crossOrigin="anonymous" (the Blob migration lesson,
// 2026-11-18).
// Mask + layer work lives in ~/workspace/sam-edge-profiles/.
// ---------------------------------------------------------------------------

export const EDGE_SIZE = 1254;
export const EDGE_HEIGHT = 1254;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load ${src}`));
    img.src = src;
  });
}

type EdgeSceneComposerProps = {
  /** The original island-corner photo (the base — never changes). */
  baseImage: string;
  /** Transparent layer for the selected marble + edge profile. */
  edgeLayer: string;
  alt: string;
};

export default function EdgeSceneComposer({
  baseImage,
  edgeLayer,
  alt,
}: EdgeSceneComposerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cacheRef = useRef(new Map<string, HTMLImageElement>());
  const seqRef = useRef(0);

  useEffect(() => {
    const seq = ++seqRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const getCached = async (src: string) => {
      const cached = cacheRef.current.get(src);
      if (cached) return cached;
      const img = await loadImage(src);
      cacheRef.current.set(src, img);
      return img;
    };

    const compose = async () => {
      try {
        const base = await getCached(baseImage);
        if (seq !== seqRef.current) return;
        // Composite offscreen, then paint once, so a control change
        // never flashes a half-finished frame.
        const off = document.createElement("canvas");
        off.width = EDGE_SIZE;
        off.height = EDGE_HEIGHT;
        const octx = off.getContext("2d");
        if (!octx) return;
        octx.drawImage(base, 0, 0, EDGE_SIZE, EDGE_HEIGHT);

        try {
          if (!edgeLayer) throw new Error("no layer yet");
          const layer = await getCached(edgeLayer);
          if (seq !== seqRef.current) return;
          octx.drawImage(layer, 0, 0, EDGE_SIZE, EDGE_HEIGHT);
        } catch {
          // A missing layer leaves the countertop as the original photo.
        }

        if (seq !== seqRef.current) return;
        ctx.clearRect(0, 0, EDGE_SIZE, EDGE_HEIGHT);
        ctx.drawImage(off, 0, 0);
      } catch {
        // If the base fails, the canvas stays blank and the parent's
        // loading state / fallback image covers it.
      }
    };

    compose();
  }, [baseImage, edgeLayer]);

  return (
    <canvas
      ref={canvasRef}
      width={EDGE_SIZE}
      height={EDGE_HEIGHT}
      role="img"
      aria-label={alt}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}
