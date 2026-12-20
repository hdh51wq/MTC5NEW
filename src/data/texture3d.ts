// Texture murale 3D samples (2026-12-19, user): Panneaux 3D +
// Mosaïques (43 products). Front motif photo cropped square in
// public/textures-murales/3d/, relief estimated from a blurred
// luminance height map. No AR (user). Panneaux use the last
// sample image of each gallery (not the first scene photo).

export type Texture3DSample = { image: string; height: string; relief: number };

export const TEXTURE_3D_SAMPLES: Record<string, Texture3DSample> = {
  "feuilles-chevron-1": { image: "/textures-murales/3d/feuilles-chevron-1.webp?v=3", height: "/textures-murales/3d/feuilles-chevron-1-height.webp?v=3", relief: 0.16 },
  "feuilles-chevron-2": { image: "/textures-murales/3d/feuilles-chevron-2.webp?v=3", height: "/textures-murales/3d/feuilles-chevron-2-height.webp?v=3", relief: 0.16 },
  "geometrique-lignes": { image: "/textures-murales/3d/geometrique-lignes.webp?v=3", height: "/textures-murales/3d/geometrique-lignes-height.webp?v=3", relief: 0.16 },
  "mosaique-pixels": { image: "/textures-murales/3d/mosaique-pixels.webp?v=3", height: "/textures-murales/3d/mosaique-pixels-height.webp?v=3", relief: 0.16 },
  "cubes-3d": { image: "/textures-murales/3d/cubes-3d.webp?v=3", height: "/textures-murales/3d/cubes-3d-height.webp?v=3", relief: 0.16 },
  "drape": { image: "/textures-murales/3d/drape.webp?v=3", height: "/textures-murales/3d/drape-height.webp?v=3", relief: 0.16 },
  "vagues-verticales": { image: "/textures-murales/3d/vagues-verticales.webp?v=3", height: "/textures-murales/3d/vagues-verticales-height.webp?v=3", relief: 0.16 },
  "rosaces-florales-sculptees": { image: "/textures-murales/3d/rosaces-florales-sculptees.webp?v=3", height: "/textures-murales/3d/rosaces-florales-sculptees-height.webp?v=3", relief: 0.16 },
  "vagues-1": { image: "/textures-murales/3d/vagues-1.webp?v=3", height: "/textures-murales/3d/vagues-1-height.webp?v=3", relief: 0.16 },
  "vagues-2": { image: "/textures-murales/3d/vagues-2.webp?v=3", height: "/textures-murales/3d/vagues-2-height.webp?v=3", relief: 0.16 },
  "mosaique-petales-feuilles-1": { image: "/textures-murales/3d/mosaique-petales-feuilles-1.webp", height: "/textures-murales/3d/mosaique-petales-feuilles-1-height.webp", relief: 0.018 },
  "mosaique-petales-feuilles-2": { image: "/textures-murales/3d/mosaique-petales-feuilles-2.webp", height: "/textures-murales/3d/mosaique-petales-feuilles-2-height.webp", relief: 0.018 },
  "mosaique-bandes-cannelees-1": { image: "/textures-murales/3d/mosaique-bandes-cannelees-1.webp", height: "/textures-murales/3d/mosaique-bandes-cannelees-1-height.webp", relief: 0.018 },
  "mosaique-bandes-cannelees-2": { image: "/textures-murales/3d/mosaique-bandes-cannelees-2.webp", height: "/textures-murales/3d/mosaique-bandes-cannelees-2-height.webp", relief: 0.018 },
  "mosaique-hexagones-grappe": { image: "/textures-murales/3d/mosaique-hexagones-grappe.webp", height: "/textures-murales/3d/mosaique-hexagones-grappe-height.webp", relief: 0.018 },
  "mosaique-octogones-points": { image: "/textures-murales/3d/mosaique-octogones-points.webp", height: "/textures-murales/3d/mosaique-octogones-points-height.webp", relief: 0.018 },
  "mosaique-octogones-losanges": { image: "/textures-murales/3d/mosaique-octogones-losanges.webp", height: "/textures-murales/3d/mosaique-octogones-losanges-height.webp", relief: 0.018 },
  "mosaique-petits-carres": { image: "/textures-murales/3d/mosaique-petits-carres.webp", height: "/textures-murales/3d/mosaique-petits-carres-height.webp", relief: 0.018 },
  "mosaique-galets-goutte-1": { image: "/textures-murales/3d/mosaique-galets-goutte-1.webp", height: "/textures-murales/3d/mosaique-galets-goutte-1-height.webp", relief: 0.018 },
  "mosaique-galets-goutte-2": { image: "/textures-murales/3d/mosaique-galets-goutte-2.webp", height: "/textures-murales/3d/mosaique-galets-goutte-2-height.webp", relief: 0.018 },
  "mosaique-arches-bandes": { image: "/textures-murales/3d/mosaique-arches-bandes.webp", height: "/textures-murales/3d/mosaique-arches-bandes-height.webp", relief: 0.018 },
  "mosaique-marguerites-1": { image: "/textures-murales/3d/mosaique-marguerites-1.webp", height: "/textures-murales/3d/mosaique-marguerites-1-height.webp", relief: 0.018 },
  "mosaique-marguerites-2": { image: "/textures-murales/3d/mosaique-marguerites-2.webp", height: "/textures-murales/3d/mosaique-marguerites-2-height.webp", relief: 0.018 },
  "mosaique-fleurs-cinq-petales": { image: "/textures-murales/3d/mosaique-fleurs-cinq-petales.webp", height: "/textures-murales/3d/mosaique-fleurs-cinq-petales-height.webp", relief: 0.018 },
  "ecailles-arches": { image: "/textures-murales/3d/ecailles-arches.webp", height: "/textures-murales/3d/ecailles-arches-height.webp", relief: 0.018 },
  "quatre-feuilles-points": { image: "/textures-murales/3d/quatre-feuilles-points.webp", height: "/textures-murales/3d/quatre-feuilles-points-height.webp", relief: 0.018 },
  "hexagones-allonges-tissage": { image: "/textures-murales/3d/hexagones-allonges-tissage.webp", height: "/textures-murales/3d/hexagones-allonges-tissage-height.webp", relief: 0.018 },
  "chevron-brique-1": { image: "/textures-murales/3d/chevron-brique-1.webp", height: "/textures-murales/3d/chevron-brique-1-height.webp", relief: 0.018 },
  "chevron-brique-2": { image: "/textures-murales/3d/chevron-brique-2.webp", height: "/textures-murales/3d/chevron-brique-2-height.webp", relief: 0.018 },
  "petit-chevron-blanc": { image: "/textures-murales/3d/petit-chevron-blanc.webp", height: "/textures-murales/3d/petit-chevron-blanc-height.webp", relief: 0.018 },
  "hexagones-allonges-points-carres": { image: "/textures-murales/3d/hexagones-allonges-points-carres.webp", height: "/textures-murales/3d/hexagones-allonges-points-carres-height.webp", relief: 0.018 },
  "treillis-losanges": { image: "/textures-murales/3d/treillis-losanges.webp", height: "/textures-murales/3d/treillis-losanges-height.webp", relief: 0.018 },
  "treillis-losanges-inserts-noirs": { image: "/textures-murales/3d/treillis-losanges-inserts-noirs.webp", height: "/textures-murales/3d/treillis-losanges-inserts-noirs-height.webp", relief: 0.018 },
  "mosaique-hexagones": { image: "/textures-murales/3d/mosaique-hexagones.webp", height: "/textures-murales/3d/mosaique-hexagones-height.webp", relief: 0.018 },
  "petits-losanges-grille": { image: "/textures-murales/3d/petits-losanges-grille.webp", height: "/textures-murales/3d/petits-losanges-grille-height.webp", relief: 0.018 },
  "tissage-panier": { image: "/textures-murales/3d/tissage-panier.webp", height: "/textures-murales/3d/tissage-panier-height.webp", relief: 0.018 },
  "hexagones-tisses": { image: "/textures-murales/3d/hexagones-tisses.webp", height: "/textures-murales/3d/hexagones-tisses-height.webp", relief: 0.018 },
  "panier-points-losanges-noirs": { image: "/textures-murales/3d/panier-points-losanges-noirs.webp", height: "/textures-murales/3d/panier-points-losanges-noirs-height.webp", relief: 0.018 },
  "arabesque-lanterne-1": { image: "/textures-murales/3d/arabesque-lanterne-1.webp", height: "/textures-murales/3d/arabesque-lanterne-1-height.webp", relief: 0.018 },
  "arabesque-lanterne-2": { image: "/textures-murales/3d/arabesque-lanterne-2.webp", height: "/textures-murales/3d/arabesque-lanterne-2-height.webp", relief: 0.018 },
  "cercles-entrelaces-petales": { image: "/textures-murales/3d/cercles-entrelaces-petales.webp", height: "/textures-murales/3d/cercles-entrelaces-petales-height.webp", relief: 0.018 },
  "etoile-geometrique-points-noirs": { image: "/textures-murales/3d/etoile-geometrique-points-noirs.webp", height: "/textures-murales/3d/etoile-geometrique-points-noirs-height.webp", relief: 0.018 },
  "rosace-florale-petales": { image: "/textures-murales/3d/rosace-florale-petales.webp", height: "/textures-murales/3d/rosace-florale-petales-height.webp", relief: 0.018 },
};
