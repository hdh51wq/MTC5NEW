"use client";

import { useEffect, useRef } from "react";

// ---------------------------------------------------------------------------
// Side-table configurator (2026-11-30) — one marble surface per table.
// The base is the table's ORIGINAL photo (square: Herakleia/Knidos 1254px,
// Nysa 1024px); the marble is one transparent WebP layer drawn on
// top of it, extracted from the AI render with the user's own mask
// (see ~/workspace/sam-tables/). Same layer system as the other
// photographic showrooms (original photo + transparent Blob layer);
// the layers come from Vercel Blob, so they load with
// crossOrigin="anonymous" and the canvas stays untainted for the
// watermarked download (sceneShare.ts).
// ---------------------------------------------------------------------------

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load ${src}`));
    img.src = src;
  });
}

type SideTableSceneComposerProps = {
  /** The original table photo (the base — never changes). */
  baseImage: string;
  /** Transparent layer for the selected marble. */
  marbleLayer: string;
  /** Canvas size in px (the base photo's size: 1254 or 1024). */
  size: number;
  alt: string;
};

export default function SideTableSceneComposer({
  baseImage,
  marbleLayer,
  size,
  alt,
}: SideTableSceneComposerProps) {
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
        off.width = size;
        off.height = size;
        const octx = off.getContext("2d");
        if (!octx) return;
        octx.drawImage(base, 0, 0, size, size);

        // A missing layer leaves the table as the original photo.
        try {
          const layer = await getCached(marbleLayer);
          if (seq !== seqRef.current) return;
          octx.drawImage(layer, 0, 0, size, size);
        } catch {
          // Keep the bare photo.
        }

        if (seq !== seqRef.current) return;
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(off, 0, 0);
      } catch {
        // If the base fails, the canvas stays blank and the parent's
        // loading state / fallback image covers it.
      }
    };

    compose();
  }, [baseImage, marbleLayer, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      role="img"
      aria-label={alt}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}
