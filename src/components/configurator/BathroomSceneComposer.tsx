"use client";

import { useEffect, useRef } from "react";

// ---------------------------------------------------------------------------
// Bathroom scene 3 (2026-11-20) — four independent image layers.
// The base is the ORIGINAL bathroom photo (1080x1350, portrait); the
// four surfaces are transparent WebP layers drawn on top of it, one
// per surface, extracted from AI photos with the user's own v3 mask:
//   - walls:      red   (walls + mirror doors, 564,610 px)
//   - floor:      green (floor, 145,782 px)
//   - countertop: blue  (vanity countertop, 197,914 px)
//   - cabinet:    yellow (wooden vanity + shelf, 344,085 px)
// The three marble surfaces each take their own marble (independent
// pickers); the cabinet takes one of the 6 user-supplied wood
// finishes (Aubrac, Salers, Limousin, Mokka, Périgord, Piemont).
// Unlike the kitchen/tables composers there is NO ratio tint here —
// every surface is a pre-rendered transparent layer, so the compose
// is just drawImage in order (base, walls, floor, countertop,
// cabinet) with no getImageData at all. The layers come from Vercel
// Blob, so they load with crossOrigin="anonymous" (the Blob
// migration lesson, 2026-11-18 — a tainted canvas would blank the
// scene, though this composer never reads pixels, the CORS load
// keeps the canvas clean for any future read).
// Mask + layer work lives in ~/workspace/sam-bathroom-3/.
// ---------------------------------------------------------------------------

export const BATHROOM3_SIZE = 1080;
export const BATHROOM3_HEIGHT = 1350;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load ${src}`));
    img.src = src;
  });
}

type BathroomSceneComposerProps = {
  /** The original bathroom photo (the base — never changes). */
  baseImage: string;
  /** Transparent layer for the selected walls marble. */
  wallsLayer: string;
  /** Transparent layer for the selected floor marble. */
  floorLayer: string;
  /** Transparent layer for the selected countertop marble. */
  countertopLayer: string;
  /** Transparent layer for the selected cabinet wood. */
  cabinetLayer: string;
  alt: string;
};

export default function BathroomSceneComposer({
  baseImage,
  wallsLayer,
  floorLayer,
  countertopLayer,
  cabinetLayer,
  alt,
}: BathroomSceneComposerProps) {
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
        off.width = BATHROOM3_SIZE;
        off.height = BATHROOM3_HEIGHT;
        const octx = off.getContext("2d");
        if (!octx) return;
        octx.drawImage(base, 0, 0, BATHROOM3_SIZE, BATHROOM3_HEIGHT);

        // The four surfaces are independent and never overlap, so
        // the draw order is free. A missing layer leaves that
        // surface as the original photo.
        for (const [key, layerUrl] of [
          ["walls", wallsLayer],
          ["floor", floorLayer],
          ["countertop", countertopLayer],
          ["cabinet", cabinetLayer],
        ] as const) {
          try {
            const layer = await getCached(layerUrl);
            if (seq !== seqRef.current) return;
            octx.drawImage(layer, 0, 0, BATHROOM3_SIZE, BATHROOM3_HEIGHT);
          } catch {
            // A missing layer leaves that surface as the original photo.
          }
        }

        if (seq !== seqRef.current) return;
        ctx.clearRect(0, 0, BATHROOM3_SIZE, BATHROOM3_HEIGHT);
        ctx.drawImage(off, 0, 0);
      } catch {
        // If the base fails, the canvas stays blank and the parent's
        // loading state / fallback image covers it.
      }
    };

    compose();
  }, [baseImage, wallsLayer, floorLayer, countertopLayer, cabinetLayer]);

  return (
    <canvas
      ref={canvasRef}
      width={BATHROOM3_SIZE}
      height={BATHROOM3_HEIGHT}
      role="img"
      aria-label={alt}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}
