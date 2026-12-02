// Download (watermarked export) + share link (lecture / read-only mode)
// for the photographic configurator scenes. Shared by all showrooms so
// every scene offers the same two actions.
//
// Download: the composer's <canvas> already holds the finished scene at
// full resolution (its backing store is the scene size, e.g. 1440x1440),
// so the export copies it to an offscreen canvas, draws the company
// logo + name as a watermark in the bottom-right corner, and saves a
// PNG. The canvas is not tainted (layers load with crossOrigin
// "anonymous" and the logo is same-origin), so toBlob works.
//
// Share: the scene's current choices are encoded as short query params
// on the current URL, plus lecture=1. Opening such a link restores the
// same scene in lecture mode: the panel, hotspots and quote button are
// hidden and nothing can be changed.

export const LECTURE_PARAM = "lecture";

/** The page's query string, client-side only (empty on the server). */
export function readSceneSearch(): URLSearchParams {
  if (typeof window === "undefined") return new URLSearchParams();
  return new URLSearchParams(window.location.search);
}

export function isLectureSearch(search: URLSearchParams): boolean {
  return search.get(LECTURE_PARAM) === "1";
}

// The company logo (public/logo.png, 286x439 RGBA), loaded once and
// reused for every export.
let logoPromise: Promise<HTMLImageElement> | null = null;

export function loadLogo(): Promise<HTMLImageElement> {
  if (!logoPromise) {
    logoPromise = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("logo failed to load"));
      img.src = "/logo.png";
    });
  }
  return logoPromise;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
}

/**
 * Export the composer's canvas as a PNG with the company watermark
 * (logo + "Marbrerie Tunis Carthage") in the bottom-right corner,
 * then trigger the browser download. All sizes scale with the
 * canvas width so the watermark looks the same on every scene.
 */
export async function downloadSceneImage(
  canvas: HTMLCanvasElement,
  filename: string,
): Promise<void> {
  const logo = await loadLogo();
  const off = document.createElement("canvas");
  off.width = canvas.width;
  off.height = canvas.height;
  const ctx = off.getContext("2d");
  if (!ctx) throw new Error("canvas 2d unavailable");
  ctx.drawImage(canvas, 0, 0);

  const W = off.width;
  const H = off.height;
  const margin = Math.round(W * 0.02);
  const logoH = Math.round(W * 0.055);
  const logoW = Math.round((logoH * logo.naturalWidth) / logo.naturalHeight);
  const fontSize = Math.round(W * 0.022);
  const gap = Math.round(W * 0.012);
  const pad = Math.round(W * 0.016);
  const label = "Marbrerie Tunis Carthage";
  ctx.font = `700 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  const textW = ctx.measureText(label).width;
  const pillW = pad + logoW + gap + textW + pad;
  const pillH = Math.max(logoH, fontSize) + pad * 2;
  const pillX = W - margin - pillW;
  const pillY = H - margin - pillH;

  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  roundRectPath(ctx, pillX, pillY, pillW, pillH, Math.round(pillH / 2));
  ctx.fill();
  ctx.drawImage(logo, pillX + pad, pillY + (pillH - logoH) / 2, logoW, logoH);
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  ctx.fillText(label, pillX + pad + logoW + gap, pillY + pillH / 2 + 1);

  const blob = await new Promise<Blob | null>((resolve) =>
    off.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("export failed");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * The plain configurator URL (same page, no state params): used by the
 * lecture banner's "create my own scene" link. Keeps the scene
 * chooser (?scene=...) when the page has one, drops everything else.
 */
export function plainSceneHref(): string {
  if (typeof window === "undefined") return "/";
  const url = new URL(window.location.href);
  const keep = new URLSearchParams();
  const sceneParam = url.searchParams.get("scene");
  if (sceneParam) keep.set("scene", sceneParam);
  const qs = keep.toString();
  return url.pathname + (qs ? `?${qs}` : "");
}

/**
 * Build the share URL from the current page URL: keep the path and
 * the scene params already there (?scene=...), set the given state
 * params, and force lecture=1 so the recipient opens it read-only.
 */
export function buildShareUrl(
  params: Record<string, string | undefined>,
): string {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  url.searchParams.set(LECTURE_PARAM, "1");
  return url.toString();
}

/** Copy text to the clipboard, with a textarea fallback. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      return true;
    } catch {
      return false;
    }
  }
}
