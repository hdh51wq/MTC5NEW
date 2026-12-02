# Photographic Showroom + Interactive 3D Marble — Phase 1 architecture

Prepared 2026-11-07 (17:32 CET) from an inspection of the working copy in
`~/workspace/audits/MTC5D-manus`. This is the Phase 1 answer to the user's
2026-11-07 direction change ("stop improving the procedural kitchen; one
photographic kitchen + one interactive 3D marble island"). No code was
changed; the production configurator is untouched.

## 1. Recommended rendering strategy

**Photo background + transparent WebGL canvas on top, one fixed camera,
one 3D object (the island only).**

- The kitchen photograph is a full-bleed `<img>` (or CSS background) behind
  the viewer. The Three.js canvas is transparent (`alpha: true`, no
  `scene.background`) and renders **only** the island: countertop slab,
  waterfall sides, oak body, sink/faucet if kept. Everything else in the
  frame is the photograph, so it stays photographic by construction.
- Camera is **locked to the photo's viewpoint**. No OrbitControls orbit.
  Allowed movement only: tiny parallax (a few degrees of rotation and a
  small dolly, e.g. ±5°, zoom 0.95–1.05×) driven by pointer drag, plus the
  existing preset-style framing if needed. Any wider move breaks the
  illusion because the photo has no depth behind the island.
- This is the opposite of the current approach: today the whole room is
  procedural Three.js (`KitchenViewer.tsx`, `PhotoKitchenViewer.tsx`) with
  the photo used only as cropped textures. The new prototype keeps no
  procedural room at all.

Why not the alternatives:
- **Photo as a textured plane inside the 3D scene** — worse: the photo
  would go through ACES tone mapping / colour-space conversion a second
  time and drift from the original, and the plane still needs the same
  camera match. The DOM-background route keeps the photo pixel-exact.
- **Gaussian Splatting / photogrammetry from the 4 AI photos** — already
  ruled out with the user: the 4 images disagree (veins, stool colours,
  fruit bowl move), so they cannot reconstruct one rigid room.
- **A real modelled room (Sketchfab)** — still the only route to a freely
  orbitable photoreal room, but the user has now chosen the photo route
  instead; do not re-propose it unprompted.

## 2. How the photographic environment is created

- Base image: one of the four Gemini kitchen photos the user sent
  2026-11-07 (`workspace/user/media_library/image/Gemini_Generated_Image_*.jpeg`,
  all 1193×896). The current reference
  `public/configurateur/photo-kitchen/photo-kitchen-reference.webp` is one
  of them at the same 1193×896 size.
- **Blocking prerequisite — a clean plate.** All four photos already
  contain a marble island. The 3D island must sit exactly where the photo's
  island is, or the photo island will show around/behind it (ghost edges,
  double countertop). Two ways to get a clean plate, in order of preference:
  1. Generate the same kitchen **without any island** (same prompt/scene,
     empty centre floor) and use that as the background. The 3D island then
     occupies genuinely empty floor.
  2. Inpaint/remove the island from the chosen photo (object removal) and
     rebuild the floor underneath it.
  3. Fallback only: align the 3D island to cover the photo island
     pixel-for-pixel. Fragile — any camera move or size mismatch exposes it.
- Until the clean plate exists, Phase 2 cannot start honestly. Ask the user
  which of the four photos is the base (or to generate the no-island
  version of it). Do not upscale the 1193×896 base beyond ~1.5×; it is the
  resolution ceiling for the prototype.

## 3. How the 3D countertop is built and aligned

Reuse the island geometry already proven in `PhotoKitchenViewer.tsx`
(lines ~918–930) as the starting dimensions, then re-fit to the photo:
- Island body 2.5 × 0.8 × 1.0 m (oak), countertop 2.72 × 0.08 × 1.28 m,
  waterfall sides 0.08 m thick × 0.86 m high × 1.28 m deep, top at y≈0.86.
- Edges: `RoundedBoxGeometry` with small radius (0.015–0.02) — the existing
  code already does this because razor-sharp 90° corners read as a sketch.
- Alignment method: fixed `PerspectiveCamera`; estimate the photo's FOV
  from its vanishing points (start from the current FOV 40, then fit), then
  a dev-only overlay mode (photo at 50% opacity over the render, or
  sliders for camera x/y/z, FOV, island x/z/rotation) to match the island's
  four top corners to the photo's island corners. Lock the values once
  matched and remove the overlay before shipping.
- UV/texture scale: map the slab texture 1:1 to real metres — the island
  top is 2.72 × 1.28 m, so one repeat of the slab photo across the top
  (not the current arbitrary repeats: top 1.7×0.8, side 0.8×0.6, wall
  0.5×2.0 in `PhotoKitchenViewer.tsx`). Vein scale is currently guessed;
  for the prototype, measure it against the photo's island instead.
- Contact/shadows: the island casts no real shadow onto a photo. Use a
  `ShadowMaterial` shadow-catcher plane at floor level under the island
  (transparent, receives the directional shadow only) plus the existing
  radial-gradient contact-shadow canvas (`makeShadowCanvas`, used at
  `contactShadow(3.6, 2.0, 0.25, 0.15)` in the current viewers). Keep the
  shadow soft, dark and tight to the island base — a floating look comes
  from a missing contact shadow, not from the marble.
- Lighting/reflections — the key lesson from the last 10 rounds: the
  current scenes light the stone with the generic Kloppenheim sky HDRI
  (`public/configurateur/pbr/kloppenheim_06_puresky_1k.hdr`) via PMREM,
  which is why polished Noir Aziza lifted to pale blue-grey on the
  exposed top while shaded sides stayed black. For the photo island the
  environment must come from **the photo itself**: build the PMREM env
  from a blurred/cropped version of the background photo (or a
  low-intensity RoomEnvironment tinted to the photo's warm palette), with
  a directional light placed to match the window/garden-doors direction in
  the photo. Keep the hard-cut polished values already proven in
  `PhotoKitchenViewer.tsx` (roughness 0.25, clearcoat 0.3,
  envMapIntensity 0.15) as the starting point — do not go back to the
  KitchenViewer values (0.05 / 1.0 / 1.4), which caused the washout.

## 4. Existing code to reuse (verified in the working copy)

| Piece | Location | Reuse as-is / adapt |
|---|---|---|
| Marble list (4 test stones) | `src/data/configuratorMarbles.ts` — slugs `marbre-calacatta`, `marbre-noir-aziza`, `marbre-gris-bardiglio`, `onyx-miel`, resolved from `src/data/products.ts` | Reuse; prototype uses only the first two |
| Slab textures | `public/configurateur/textures/marbre-calacatta.webp` (1200×900), `marbre-noir-aziza.webp` (1200×758); fallback = catalogue image `/materiaux/marbre/<slug>.webp` | Reuse; note Calacatta/Noir Aziza have no separate enhanced copy — the loader falls back to the catalogue photo |
| Texture loading | `PhotoKitchenViewer.tsx` stone-swap `useEffect`: `ImageLoader` → cover-crop onto a 1024² canvas → `CanvasTexture`, sRGB, anisotropy ≤ 8, per-face repeats + `bumpMap` | Reuse the loader; change only the repeats to real-world scale (see §3) |
| Finish switching | Same file: polished (`lustre`) vs matte (`ponceMat`) sets roughness/clearcoat/envMapIntensity on the three stone materials | Reuse; the two finishes in `Configurator3D.tsx` are `lustre` / `ponceMat` |
| Picker + quote | `src/components/configurator/Configurator3D.tsx` — `selected`/`finish` state, marble cards, finish toggle, `useQuoteBasket().addCatalogueProduct` + `flyQuoteArrow`; `src/components/devis/QuoteBasketContext.tsx` | Reuse whole panel; new viewer receives the same `viewerProps` (`textureUrl`, `fallbackTextureUrl`, `finish`, labels) |
| Client-only loading | `src/components/configurator/Configurator3DLoader.tsx` — `next/dynamic(..., { ssr: false })`; page `src/app/[locale]/configurateur-3d/page.tsx` | Reuse; prototype must stay behind the same loader |
| WebGL fallback | Viewers render the reference image + `webglUnavailable` message when WebGL fails | Reuse in the new viewer |
| Stack | `three` 0.187, `next` 15.2, React 19 (`package.json`); renderer ACES tone mapping, exposure 1.18, `PCFSoftShadowMap`, pixel ratio ≤ 2 | Keep; no new dependency needed for Phase 2 |

## 5. Proposed file plan (incremental, production untouched)

- **Phase 2:** new `src/components/configurator/PhotoShowroomViewer.tsx`
  (photo background + transparent canvas + island only), new route or
  `?showroom` variant — e.g. a separate prototype page — so
  `/fr/configurateur-3d` keeps working until the prototype is approved.
- **Phase 3:** wire the existing `textureUrl`/`finish` props; verify
  Calacatta → Noir Aziza changes **only** the island (screenshot diff of
  the rest of the frame).
- **Phase 4:** test polished vs matte against the photo's light.
- **Phase 5:** side-by-side comparison vs the current procedural kitchen;
  only then decide on replacing it.

## 6. Limitations to state to the user before coding

1. **One viewpoint only.** No orbit, no walk-around; a few degrees of
   parallax at most. A visitor who drags far will see the island slide
   against a flat photo.
2. **The photo is AI-generated, 1193×896.** Fine for a prototype; not
   print quality, and its light is baked in — the 3D island's light can
   only approximate it, never match it exactly.
3. **Reflections are approximate.** A polished top can reflect a blurred
   version of the photo environment, not the real room; true mirror
   reflections of the photo's contents are not possible from one image.
4. **The clean plate is the critical dependency** (§2). Without it the
   prototype starts with a compromised background.
5. **Vein continuity:** the waterfall sides and the top come from the same
   slab photo but are separate faces; book-matched veining across the
   waterfall edge will not be exact.
6. **Patagonia decision is NOT a blocker here** — the prototype uses only
   Calacatta and Noir Aziza. The open tables question (darken Patagonia /
   keep real colour / Noir Aziza default, asked 2026-11-07 ~00:15 CET)
   stays open for the tables page only; do not re-ask it as part of this.

## 7. Decisions needed from the user (Phase 1 → Phase 2)

1. Which of the four Gemini photos is the base image (or send a new
   no-island version of it)?
2. Confirm the island stays at the photo's island position/size, or give
   different dimensions.
3. OK to build the prototype on a separate route/page, leaving
   `/fr/configurateur-3d` live until approval?
