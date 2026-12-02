"use client";

import { useEffect, useRef } from "react";

// ---------------------------------------------------------------------------
// Bathroom scene 1 (2026-11-21) — three independent image layers.
// The base is the ORIGINAL bathroom photo (1600x1600, square); the
// three surfaces are transparent WebP layers drawn on top of it, one
// per surface, extracted from AI photos with the user's own v2 mask:
//   - walls:      red  (back shower wall, left wall, right wall,
//                  floor, and the mirror glass, 1,807,950 px)
//   - countertop: blue (vanity countertop, 80,699 px)
//   - cabinet:    yellow (wooden vanity + open shelf, 227,374 px)
// The two marble surfaces each take their own marble (independent
// pickers); the cabinet takes one of the 6 user-supplied wood
// finishes (Aubrac, Salers, Limousin, Mokka, Périgord, Piemont —
// the same woods as the bathroom-3 cabinet, wired 2026-11-21).
// The dark shower tray stays dark (unpainted in the mask).
// Like the bathroom-3 composer there is NO ratio tint here — every
// surface is a pre-rendered transparent layer, so the compose is
// just drawImage in order (base, walls, countertop, cabinet) with
// no getImageData at all. The layers come from Vercel Blob, so they
// load with crossOrigin="anonymous" (the Blob migration lesson,
// 2026-11-18).
// Mask + layer work lives in ~/workspace/sam-bathroom/.
// ---------------------------------------------------------------------------

export const BATHROOM1_SIZE = 1600;
export const BATHROOM1_HEIGHT = 1600;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load ${src}`));
    img.src = src;
  });
}

type Bathroom1SceneComposerProps = {
  /** The original bathroom photo (the base — never changes). */
  baseImage: string;
  /** Transparent layer for the selected walls+floor marble. */
  wallsLayer: string;
  /** Transparent layer for the selected countertop marble. */
  countertopLayer: string;
  /** Transparent layer for the selected cabinet wood. */
  cabinetLayer: string;
  alt: string;
};

export default function Bathroom1SceneComposer({
  baseImage,
  wallsLayer,
  countertopLayer,
  cabinetLayer,
  alt,
}: Bathroom1SceneComposerProps) {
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
        off.width = BATHROOM1_SIZE;
        off.height = BATHROOM1_HEIGHT;
        const octx = off.getContext("2d");
        if (!octx) return;
        octx.drawImage(base, 0, 0, BATHROOM1_SIZE, BATHROOM1_HEIGHT);

        // The three surfaces are independent and never overlap, so
        // the draw order is free. A missing layer leaves that
        // surface as the original photo.
        for (const [key, layerUrl] of [
          ["walls", wallsLayer],
          ["countertop", countertopLayer],
          ["cabinet", cabinetLayer],
        ] as const) {
          try {
            const layer = await getCached(layerUrl);
            if (seq !== seqRef.current) return;
            octx.drawImage(layer, 0, 0, BATHROOM1_SIZE, BATHROOM1_HEIGHT);
          } catch {
            // A missing layer leaves that surface as the original photo.
          }
        }

        if (seq !== seqRef.current) return;
        ctx.clearRect(0, 0, BATHROOM1_SIZE, BATHROOM1_HEIGHT);
        ctx.drawImage(off, 0, 0);
      } catch {
        // If the base fails, the canvas stays blank and the parent's
        // loading state / fallback image covers it.
      }
    };

    compose();
  }, [baseImage, wallsLayer, countertopLayer, cabinetLayer]);

  return (
    <canvas
      ref={canvasRef}
      width={BATHROOM1_SIZE}
      height={BATHROOM1_HEIGHT}
      role="img"
      aria-label={alt}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}
