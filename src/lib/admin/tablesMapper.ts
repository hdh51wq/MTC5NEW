// ---------------------------------------------------------------------------
// TEST PROTOTYPE (2026-11-15): Roomvo-style mapper for the TABLES scene,
// ported to browser Canvas/JS from ~/workspace/sam-bl5814/render_roomvo_test.py
// (same approach, reimplemented — no Python copied).
//
// What it does, in order:
//  1. FLATTEN the slab texture: divide it by its own heavily blurred
//     luminance, so only the vein pattern survives (no double lighting),
//     then re-anchor it to the stone's own mean brightness. The anchor is
//     the TEXTURE's own mean — NOT the original tabletop's mean (the
//     original is dark labradorite, mean ~96; anchoring to it would turn
//     even a white stone dark grey, while the live AI layers render each
//     stone at its natural brightness with the room's light on top).
//  2. WARP the flattened texture onto the tabletop quad with a perspective
//     homography. The quad is subdivided into an 8x8 grid and each cell
//     is drawn as two triangles with an affine transform (Canvas 2D
//     setTransform + clip), which approximates the perspective smoothly.
//  3. SHADE with the room's light: the base photo's luminance, blurred
//     (which kills the original marble's veins and keeps the light
//     gradient), normalised so its mean over the marble mask is 1.0 and
//     softened to [0.70, 1.15] so no shadow reads as a stain.
//  4. CUT to the exact marble mask (the user's v2 mask — tabletop ONLY,
//     pedestal stays concrete grey, bowl/vases cut out), with a ~1px
//     feather so the edge blends into the photo.
//
// The output is a transparent WebP layer (1024x1024) that drops straight
// into the existing layer system (TablesSceneComposer draws it over the
// original photo). Production will replace this mapper with AI generation
// for kitchen-quality layers; the mapper is used here because it needs no
// API key.
// ---------------------------------------------------------------------------

export const TABLES_MAPPER_SIZE = 1024;

export type Pt = { x: number; y: number };

// Tabletop quad fitted from the USER's v2 marble mask
// (public/configurateur/photo-tables/dining/masks/marble.png, bbox
// x[170-852] y[474-676], trapezoid widening toward the camera).
// NOTE: the 640-polygon quad [(344,435),(672,435),(840,643),(136,643)]
// does NOT match the v2 mask — it sits ~40 px too high and misses the
// bottom edge. The quad below is fitted from the mask's actual row
// extents (left edge x = -1.132*y + 922.8, right edge x = 1.033*y +
// 153.0) and is expanded 1.04x at warp time so the warp covers the
// whole mask. The mask is the final cut, so over-coverage is safe.
export const TABLES_QUAD: Pt[] = [
  { x: 386, y: 474 }, // top-left
  { x: 643, y: 474 }, // top-right
  { x: 852, y: 671 }, // bottom-right
  { x: 170, y: 664 }, // bottom-left
];

export const TABLES_BASE_PHOTO_URL =
  "/configurateur/photo-tables/dining/dining-original.webp";
export const TABLES_MARBLE_MASK_URL =
  "/configurateur/photo-tables/dining/masks/marble.png";

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Impossible de charger ${src}`));
    img.src = src;
  });
}

function expandQuad(quad: Pt[], factor: number): Pt[] {
  const cx = quad.reduce((s, p) => s + p.x, 0) / quad.length;
  const cy = quad.reduce((s, p) => s + p.y, 0) / quad.length;
  return quad.map((p) => ({
    x: cx + (p.x - cx) * factor,
    y: cy + (p.y - cy) * factor,
  }));
}

// 3x3 homography (row-major, h33 = 1) mapping src -> dst, solved by
// Gaussian elimination with partial pivoting.
export function computeHomography(src: Pt[], dst: Pt[]): number[] {
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i];
    const { x: u, y: v } = dst[i];
    A.push([x, y, 1, 0, 0, 0, -x * u, -y * u]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -x * v, -y * v]);
    b.push(v);
  }
  const n = 8;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(A[row][col]) > Math.abs(A[pivot][col])) pivot = row;
    }
    if (Math.abs(A[pivot][col]) < 1e-12) {
      throw new Error("Homographie singulière — quad dégénéré.");
    }
    [A[col], A[pivot]] = [A[pivot], A[col]];
    [b[col], b[pivot]] = [b[pivot], b[col]];
    for (let row = col + 1; row < n; row++) {
      const factor = A[row][col] / A[col][col];
      for (let k = col; k < n; k++) A[row][k] -= factor * A[col][k];
      b[row] -= factor * b[col];
    }
  }
  const h = new Array(n).fill(0);
  for (let row = n - 1; row >= 0; row--) {
    let s = b[row];
    for (let k = row + 1; k < n; k++) s -= A[row][k] * h[k];
    h[row] = s / A[row][row];
  }
  return [...h, 1];
}

export function applyHomography(H: number[], x: number, y: number): Pt {
  const w = H[6] * x + H[7] * y + H[8];
  return {
    x: (H[0] * x + H[1] * y + H[2]) / w,
    y: (H[3] * x + H[4] * y + H[5]) / w,
  };
}

// Affine transform (Canvas setTransform params) mapping one triangle
// onto another. Returns null for a degenerate triangle.
function affineFromTriangles(
  src: Pt[],
  dst: Pt[],
): { a: number; b: number; c: number; d: number; e: number; f: number } | null {
  const [x0, y0] = [src[0].x, src[0].y];
  const [x1, y1] = [src[1].x, src[1].y];
  const [x2, y2] = [src[2].x, src[2].y];
  const [u0, v0] = [dst[0].x, dst[0].y];
  const [u1, v1] = [dst[1].x, dst[1].y];
  const [u2, v2] = [dst[2].x, dst[2].y];
  const denom = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  if (Math.abs(denom) < 1e-9) return null;
  const a = ((u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0)) / denom;
  const b = ((v1 - v0) * (y2 - y0) - (v2 - v0) * (y1 - y0)) / denom;
  const c = ((u2 - u0) * (x1 - x0) - (u1 - u0) * (x2 - x0)) / denom;
  const d = ((v2 - v0) * (x1 - x0) - (v1 - v0) * (x2 - x0)) / denom;
  const e = u0 - a * x0 - c * y0;
  const f = v0 - b * x0 - d * y0;
  return { a, b, c, d, e, f };
}

// Heavy blur via downscale + upscale (deterministic, works in every
// browser — no ctx.filter dependency). smallSize 48 ≈ sigma 30 for the
// texture flattening, 128 ≈ sigma 12 for the room shading.
function blurCanvas(
  source: HTMLCanvasElement,
  smallSize: number,
): HTMLCanvasElement {
  const small = document.createElement("canvas");
  small.width = smallSize;
  small.height = smallSize;
  const sctx = small.getContext("2d");
  if (!sctx) throw new Error("Canvas 2D indisponible.");
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = "high";
  sctx.drawImage(source, 0, 0, smallSize, smallSize);
  const out = document.createElement("canvas");
  out.width = source.width;
  out.height = source.height;
  const octx = out.getContext("2d");
  if (!octx) throw new Error("Canvas 2D indisponible.");
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = "high";
  octx.drawImage(small, 0, 0, source.width, source.height);
  return out;
}

function luminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

// Flatten the slab texture: divide by its own blurred luminance, then
// re-anchor to the stone's own mean brightness (see the header note).
function flattenTexture(texCanvas: HTMLCanvasElement): {
  canvas: HTMLCanvasElement;
  meanLum: number;
} {
  const w = texCanvas.width;
  const h = texCanvas.height;
  const ctx = texCanvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponible.");
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  let sum = 0;
  for (let i = 0; i < w * h; i++) {
    sum += luminance(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  }
  const mean = sum / (w * h);

  const blurred = blurCanvas(texCanvas, 48);
  const bctx = blurred.getContext("2d");
  if (!bctx) throw new Error("Canvas 2D indisponible.");
  const bd = bctx.getImageData(0, 0, w, h).data;

  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const octx = out.getContext("2d");
  if (!octx) throw new Error("Canvas 2D indisponible.");
  const outImg = octx.createImageData(w, h);
  const od = outImg.data;
  let flatSum = 0;
  for (let i = 0; i < w * h; i++) {
    const bl = Math.max(
      luminance(bd[i * 4], bd[i * 4 + 1], bd[i * 4 + 2]),
      1,
    );
    const f = mean / bl;
    od[i * 4] = Math.min(255, d[i * 4] * f);
    od[i * 4 + 1] = Math.min(255, d[i * 4 + 1] * f);
    od[i * 4 + 2] = Math.min(255, d[i * 4 + 2] * f);
    od[i * 4 + 3] = 255;
    flatSum += luminance(od[i * 4], od[i * 4 + 1], od[i * 4 + 2]);
  }
  // Anchor: keep the stone's own mean brightness.
  const flatMean = flatSum / (w * h);
  const anchor = mean / Math.max(flatMean, 1);
  if (Math.abs(anchor - 1) > 0.001) {
    for (let i = 0; i < w * h; i++) {
      od[i * 4] = Math.min(255, od[i * 4] * anchor);
      od[i * 4 + 1] = Math.min(255, od[i * 4 + 1] * anchor);
      od[i * 4 + 2] = Math.min(255, od[i * 4 + 2] * anchor);
    }
  }
  octx.putImageData(outImg, 0, 0);
  return { canvas: out, meanLum: mean };
}

function drawTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  tex: HTMLCanvasElement,
  srcTri: Pt[],
  dstTri: Pt[],
): void {
  const m = affineFromTriangles(srcTri, dstTri);
  if (!m) return;
  // Expand the destination triangle ~0.6 px away from its centroid so
  // neighbouring triangles overlap slightly — otherwise anti-aliasing
  // leaves hairline seams along the shared edges.
  const cx = (dstTri[0].x + dstTri[1].x + dstTri[2].x) / 3;
  const cy = (dstTri[0].y + dstTri[1].y + dstTri[2].y) / 3;
  const expanded = dstTri.map((p) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    return { x: p.x + (dx / len) * 0.6, y: p.y + (dy / len) * 0.6 };
  });
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(expanded[0].x, expanded[0].y);
  ctx.lineTo(expanded[1].x, expanded[1].y);
  ctx.lineTo(expanded[2].x, expanded[2].y);
  ctx.closePath();
  ctx.clip();
  ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
  ctx.drawImage(tex, 0, 0);
  ctx.restore();
}

// Warp the flattened texture onto the (expanded) quad, 8x8 cells.
function warpTexture(
  flatCanvas: HTMLCanvasElement,
  quad: Pt[],
  size: number,
): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = size;
  out.height = size;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponible.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const W = flatCanvas.width;
  const H = flatCanvas.height;
  const srcCorners: Pt[] = [
    { x: 0, y: 0 },
    { x: W, y: 0 },
    { x: W, y: H },
    { x: 0, y: H },
  ];
  const homography = computeHomography(srcCorners, quad);
  const N = 8;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const sA = { x: (i / N) * W, y: (j / N) * H };
      const sB = { x: ((i + 1) / N) * W, y: (j / N) * H };
      const sC = { x: ((i + 1) / N) * W, y: ((j + 1) / N) * H };
      const sD = { x: (i / N) * W, y: ((j + 1) / N) * H };
      const dA = applyHomography(homography, sA.x, sA.y);
      const dB = applyHomography(homography, sB.x, sB.y);
      const dC = applyHomography(homography, sC.x, sC.y);
      const dD = applyHomography(homography, sD.x, sD.y);
      drawTexturedTriangle(ctx, flatCanvas, [sA, sB, sC], [dA, dB, dC]);
      drawTexturedTriangle(ctx, flatCanvas, [sA, sC, sD], [dA, dC, dD]);
    }
  }
  return out;
}

// Multiply the warped texture by the room's light (base photo luminance,
// blurred, normalised to mean 1.0 over the marble mask, softened).
function applyShading(
  warpCanvas: HTMLCanvasElement,
  baseCanvas: HTMLCanvasElement,
  maskCanvas: HTMLCanvasElement,
  size: number,
): void {
  const blurred = blurCanvas(baseCanvas, 128);
  const bctx = blurred.getContext("2d");
  const mctx = maskCanvas.getContext("2d");
  const wctx = warpCanvas.getContext("2d");
  if (!bctx || !mctx || !wctx) throw new Error("Canvas 2D indisponible.");
  const bd = bctx.getImageData(0, 0, size, size).data;
  const md = mctx.getImageData(0, 0, size, size).data;
  let sum = 0;
  let count = 0;
  for (let i = 0; i < size * size; i++) {
    if (md[i * 4] > 127) {
      sum += luminance(bd[i * 4], bd[i * 4 + 1], bd[i * 4 + 2]);
      count++;
    }
  }
  const mean = count ? sum / count : 1;
  const wimg = wctx.getImageData(0, 0, size, size);
  const wd = wimg.data;
  for (let i = 0; i < size * size; i++) {
    if (wd[i * 4 + 3] === 0) continue;
    const l = luminance(bd[i * 4], bd[i * 4 + 1], bd[i * 4 + 2]);
    const s = Math.min(
      1.15,
      Math.max(0.7, 1 + (l / Math.max(mean, 1) - 1) * 0.5),
    );
    wd[i * 4] = Math.min(255, wd[i * 4] * s);
    wd[i * 4 + 1] = Math.min(255, wd[i * 4 + 1] * s);
    wd[i * 4 + 2] = Math.min(255, wd[i * 4 + 2] * s);
  }
  wctx.putImageData(wimg, 0, 0);
}

// ---------------------------------------------------------------------------
// Objects sitting ON the tabletop (fruit bowl, vases, glasses, flowers).
// The user's marble mask paints the whole tabletop INCLUDING these
// objects (that's fine for the AI layers, because the AI photo keeps
// the objects as objects — the live AI layer is opaque over the bowl
// but its pixels there are the AI's bowl, so it reads as a bowl).
// The mapper warps a flat texture, so it must cut the objects out
// explicitly, or the marble covers them. Positions from the v4 mask
// build (verified by overlay on the photo), at 640, scaled to 1024.
// The bowl is a pedestal bowl: the ellipse is the dish, the rect is
// its stem + foot.
// ---------------------------------------------------------------------------
type ObjectCutout =
  | { kind: "ellipse"; cx: number; cy: number; rx: number; ry: number }
  | { kind: "rect"; x0: number; y0: number; x1: number; y1: number };

const OBJECT_CUTOUTS_640: ObjectCutout[] = [
  { kind: "ellipse", cx: 302, cy: 305, rx: 42, ry: 18 }, // fruit bowl dish
  { kind: "rect", x0: 286, y0: 315, x1: 317, y1: 342 }, // bowl stem + foot
  { kind: "rect", x0: 345, y0: 283, x1: 412, y1: 333 }, // vases
  { kind: "rect", x0: 325, y0: 305, x1: 380, y1: 330 }, // glasses
  { kind: "rect", x0: 310, y0: 275, x1: 355, y1: 295 }, // flowers
];

const OBJECT_CUTOUTS: ObjectCutout[] = OBJECT_CUTOUTS_640.map((c) => {
  const s = TABLES_MAPPER_SIZE / 640;
  return c.kind === "ellipse"
    ? { kind: "ellipse", cx: c.cx * s, cy: c.cy * s, rx: c.rx * s, ry: c.ry * s }
    : { kind: "rect", x0: c.x0 * s, y0: c.y0 * s, x1: c.x1 * s, y1: c.y1 * s };
});

// Erase the objects from the layer (destination-out) so the original
// photo's bowl, vases, glasses and flowers show through — exactly as
// the live AI layers do. ~1px feather so the edge blends.
function applyObjectCutouts(
  layerCanvas: HTMLCanvasElement,
  size: number,
): void {
  const shapes = document.createElement("canvas");
  shapes.width = size;
  shapes.height = size;
  const sctx = shapes.getContext("2d");
  if (!sctx) throw new Error("Canvas 2D indisponible.");
  sctx.fillStyle = "#ffffff";
  for (const c of OBJECT_CUTOUTS) {
    if (c.kind === "ellipse") {
      sctx.beginPath();
      sctx.ellipse(c.cx, c.cy, c.rx, c.ry, 0, 0, Math.PI * 2);
      sctx.fill();
    } else {
      sctx.fillRect(c.x0, c.y0, c.x1 - c.x0, c.y1 - c.y0);
    }
  }
  const feathered = document.createElement("canvas");
  feathered.width = size;
  feathered.height = size;
  const fctx = feathered.getContext("2d");
  if (!fctx) throw new Error("Canvas 2D indisponible.");
  fctx.filter = "blur(1px)";
  fctx.drawImage(shapes, 0, 0);
  fctx.filter = "none";
  const lctx = layerCanvas.getContext("2d");
  if (!lctx) throw new Error("Canvas 2D indisponible.");
  lctx.globalCompositeOperation = "destination-out";
  lctx.drawImage(feathered, 0, 0);
  lctx.globalCompositeOperation = "source-over";
}

// Cut the layer to the exact marble mask with a ~1px feather.
// BUG FIX (2026-11-15): the mask PNG is black/white but FULLY
// OPAQUE — black pixels have alpha 255, only their RGB is 0. So
// `destination-in` on the raw image is a no-op (it keeps the layer
// everywhere, including over the bowl and vases, because the source
// alpha is 255 everywhere). Convert the mask to an ALPHA mask first
// (alpha = red channel: white = opaque, black = transparent), blur
// it ~1px for the feather, then destination-in with that.
function applyMask(
  layerCanvas: HTMLCanvasElement,
  maskCanvas: HTMLCanvasElement,
  size: number,
): void {
  const mctx = maskCanvas.getContext("2d");
  if (!mctx) throw new Error("Canvas 2D indisponible.");
  const mimg = mctx.getImageData(0, 0, size, size);
  const md = mimg.data;
  // Alpha mask: white RGB, alpha = mask red channel.
  const alphaCanvas = document.createElement("canvas");
  alphaCanvas.width = size;
  alphaCanvas.height = size;
  const actx = alphaCanvas.getContext("2d");
  if (!actx) throw new Error("Canvas 2D indisponible.");
  const aimg = actx.createImageData(size, size);
  const ad = aimg.data;
  for (let i = 0; i < size * size; i++) {
    ad[i * 4] = 255;
    ad[i * 4 + 1] = 255;
    ad[i * 4 + 2] = 255;
    ad[i * 4 + 3] = md[i * 4]; // red channel -> alpha
  }
  actx.putImageData(aimg, 0, 0);
  // Feather ~1px (ctx.filter blur is supported in Chrome/Edge/
  // Firefox; where it is a no-op the mask stays binary — a hard
  // 1 px edge — acceptable).
  const feathered = document.createElement("canvas");
  feathered.width = size;
  feathered.height = size;
  const fctx = feathered.getContext("2d");
  if (!fctx) throw new Error("Canvas 2D indisponible.");
  fctx.filter = "blur(1px)";
  fctx.drawImage(alphaCanvas, 0, 0);
  fctx.filter = "none";
  const lctx = layerCanvas.getContext("2d");
  if (!lctx) throw new Error("Canvas 2D indisponible.");
  lctx.globalCompositeOperation = "destination-in";
  lctx.drawImage(feathered, 0, 0);
  lctx.globalCompositeOperation = "source-over";
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type = "image/webp",
  quality = 0.92,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("toBlob a échoué."))),
      type,
      quality,
    );
  });
}

export type TablesLayerResult = {
  /** Transparent 1024x1024 marble layer, ready to publish. */
  layerCanvas: HTMLCanvasElement;
  /** Mean luminance of the slab texture (0-255) — for the UI stats. */
  textureMeanLum: number;
  /** Pixels of the layer that are opaque (inside the mask). */
  opaquePx: number;
};

/**
 * Generate the tables marble layer for a slab texture image.
 * textureImg: the slab photo (catalogue texture or upload). baseImg:
 * the original dining photo (1024). maskImg: the user's v2 marble
 * mask (1024, tabletop only).
 */
export function generateTablesLayer(
  textureImg: HTMLImageElement,
  baseImg: HTMLImageElement,
  maskImg: HTMLImageElement,
): TablesLayerResult {
  const size = TABLES_MAPPER_SIZE;

  // Texture canvas (opaque — transparent areas become white).
  const texCanvas = document.createElement("canvas");
  texCanvas.width = textureImg.naturalWidth;
  texCanvas.height = textureImg.naturalHeight;
  const tctx = texCanvas.getContext("2d");
  if (!tctx) throw new Error("Canvas 2D indisponible.");
  tctx.fillStyle = "#ffffff";
  tctx.fillRect(0, 0, texCanvas.width, texCanvas.height);
  tctx.drawImage(textureImg, 0, 0);

  // Base photo + mask at the working size.
  const baseCanvas = document.createElement("canvas");
  baseCanvas.width = size;
  baseCanvas.height = size;
  const bctx = baseCanvas.getContext("2d");
  if (!bctx) throw new Error("Canvas 2D indisponible.");
  bctx.drawImage(baseImg, 0, 0, size, size);
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = size;
  maskCanvas.height = size;
  const mctx = maskCanvas.getContext("2d");
  if (!mctx) throw new Error("Canvas 2D indisponible.");
  mctx.drawImage(maskImg, 0, 0, size, size);

  const { canvas: flatCanvas, meanLum } = flattenTexture(texCanvas);
  const quad = expandQuad(TABLES_QUAD, 1.04);
  const warpCanvas = warpTexture(flatCanvas, quad, size);
  applyShading(warpCanvas, baseCanvas, maskCanvas, size);
  applyMask(warpCanvas, maskCanvas, size);
  // Cut the objects (bowl, vases, glasses, flowers) out of the layer
  // — the user's mask paints over them, which is fine for the AI
  // layers but would leave marble on the objects with the mapper.
  applyObjectCutouts(warpCanvas, size);

  const lctx = warpCanvas.getContext("2d");
  if (!lctx) throw new Error("Canvas 2D indisponible.");
  const ld = lctx.getImageData(0, 0, size, size).data;
  let opaquePx = 0;
  for (let i = 0; i < size * size; i++) {
    if (ld[i * 4 + 3] > 127) opaquePx++;
  }
  return { layerCanvas: warpCanvas, textureMeanLum: meanLum, opaquePx };
}
