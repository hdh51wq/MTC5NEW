"use client";

import { useEffect, useRef } from "react";

// ---------------------------------------------------------------------------
// Living-room 2 (2026-11-21) — one independent image layer.
// The base is the ORIGINAL top-view living-room photo (581x499);
// the single surface is a transparent WebP layer drawn on top of
// it, extracted from AI photos with the user's own v2 mask:
//   - floor: red (the whole marble floor, 190,924 px)
// The floor takes one marble at a time (the picker). Unlike the
// kitchen/tables composers there is NO ratio tint here — the
// surface is a pre-rendered transparent layer, so the compose is
// just drawImage (base, floor) with no getImageData at all. The
// layer comes from Vercel Blob, so it loads with
// crossOrigin="anonymous" (the Blob migration lesson, 2026-11-18).
// The photo is only 581x499 — it works but looks softer than the
// other scenes; the user was told and sent the corrected mask
// instead of a bigger photo.
// Mask + layer work lives in ~/workspace/sam-living-room-2/.
// ---------------------------------------------------------------------------

export const LIVINGROOM2_SIZE = 581;
export const LIVINGROOM2_HEIGHT = 499;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load ${src}`));
    img.src = src;
  });
}

type LivingRoomSceneComposerProps = {
  /** The original living-room photo (the base — never changes). */
  baseImage: string;
  /** Transparent layer for the selected floor marble. */
  floorLayer: string;
  alt: string;
};

export default function LivingRoomSceneComposer({
  baseImage,
  floorLayer,
  alt,
}: LivingRoomSceneComposerProps) {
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
        off.width = LIVINGROOM2_SIZE;
        off.height = LIVINGROOM2_HEIGHT;
        const octx = off.getContext("2d");
        if (!octx) return;
        octx.drawImage(base, 0, 0, LIVINGROOM2_SIZE, LIVINGROOM2_HEIGHT);

        try {
          const layer = await getCached(floorLayer);
          if (seq !== seqRef.current) return;
          octx.drawImage(layer, 0, 0, LIVINGROOM2_SIZE, LIVINGROOM2_HEIGHT);
        } catch {
          // A missing layer leaves the floor as the original photo.
        }

        if (seq !== seqRef.current) return;
        ctx.clearRect(0, 0, LIVINGROOM2_SIZE, LIVINGROOM2_HEIGHT);
        ctx.drawImage(off, 0, 0);
      } catch {
        // If the base fails, the canvas stays blank and the parent's
        // loading state / fallback image covers it.
      }
    };

    compose();
  }, [baseImage, floorLayer]);

  return (
    <canvas
      ref={canvasRef}
      width={LIVINGROOM2_SIZE}
      height={LIVINGROOM2_HEIGHT}
      role="img"
      aria-label={alt}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}
