"use client";

import { useEffect, useRef } from "react";

// ---------------------------------------------------------------------------
// Living-room 2 (2026-11-21) — two independent image layers.
// The base is the ORIGINAL top-view living-room photo (581x499);
// the two surfaces are transparent WebP layers drawn on top of
// it, extracted from AI photos with masks:
//   - floor: the user's v2 mask (the whole marble floor, 190,924 px)
//   - sofa: the user's own mask (2026-12-10, from the Sofa Mask
//     Editor — the sectional + throw blanket, tables holed out)
// The floor takes one marble at a time (the picker); the sofa takes
// one fabric at a time (beige, blanc, écru, ivoire) or none, which
// leaves the original grey sofa. Unlike the kitchen/tables
// composers there is NO ratio tint here — the surfaces are
// pre-rendered transparent layers, so the compose is just
// drawImage (base, floor, sofa) with no getImageData at all. The
// layers come from the Pages host, so they load with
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
  /** Transparent layer for the selected sofa fabric (null = the
      original grey sofa, no layer). */
  sofaLayer?: string | null;
  alt: string;
};

export default function LivingRoomSceneComposer({
  baseImage,
  floorLayer,
  sofaLayer,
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

        // Sofa fabric (2026-12-10): drawn after the floor, so the
        // sofa sits on top of the floor. Null = original grey sofa.
        if (sofaLayer) {
          try {
            const sofa = await getCached(sofaLayer);
            if (seq !== seqRef.current) return;
            octx.drawImage(sofa, 0, 0, LIVINGROOM2_SIZE, LIVINGROOM2_HEIGHT);
          } catch {
            // A missing sofa layer leaves the original grey sofa.
          }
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
  }, [baseImage, floorLayer, sofaLayer]);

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
