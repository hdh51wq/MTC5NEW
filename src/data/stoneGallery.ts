// ---------------------------------------------------------------------------
// Stone Gallery (2026-12-12, user): a black, editorial gallery page per
// stone (/[locale]/stone-gallery/[slug]) plus Instagram-style stories
// under the stone name on the product page. Prototype first on Noir
// Portoro, live; the template is data-driven, so rolling out to the
// rest of the stones means adding entries here (3 gallery photos per
// stone) — the stories and the pieces index follow automatically.
//
// The 4 story pieces are the same for every stone (user 2026-12-12).
// They are chosen from the full-pool Boutique pieces on purpose: the
// 7 reduced-pool pieces (Lystra, Kyme, Gordion, Nicaea, Ephesus,
// Melitene, Sinope) only offer Marbre + Travertin minus eleven, so a
// story on an Onyx or Granit page could not show them in that stone.
// Story videos are online placeholders for now (Pexels free licence,
// downloaded to public/stone-gallery/videos/) — the user will supply
// the real product videos later; replace the files or these paths.
// ---------------------------------------------------------------------------

export interface StoneGalleryPhoto {
  src: string;
  /** Boutique piece the photo shows (hover name + lightbox link). */
  pieceId: string;
}

export interface StoneGalleryEntry {
  /** The 3 portrait lifestyle photos of the gallery section. */
  photos: StoneGalleryPhoto[];
}

/** The same 4 Boutique pieces in the stories of every stone. */
export const STORY_PIECE_IDS = [
  "table-kibyra",
  "meuble-vasque-simena",
  "console-lagine",
  "table-perge",
] as const;

/** Placeholder story video per piece (user replaces them later). */
export const STORY_VIDEOS: Record<string, string> = {
  "table-kibyra": "/stone-gallery/videos/kibyra.mp4",
  "meuble-vasque-simena": "/stone-gallery/videos/simena.mp4",
  "console-lagine": "/stone-gallery/videos/lagine.mp4",
  "table-perge": "/stone-gallery/videos/perge.mp4",
};

export const STONE_GALLERY: Record<string, StoneGalleryEntry> = {
  "marbre-noir-portoro": {
    // AI-generated lifestyle photos (2026-12-12, user: generate now,
    // change later), anchored on the real Noir Portoro texture.
    photos: [
      { src: "/stone-gallery/noir-portoro-kibyra.webp", pieceId: "table-kibyra" },
      { src: "/stone-gallery/noir-portoro-ephesus.webp", pieceId: "bathtub-ephesus" },
      { src: "/stone-gallery/noir-portoro-lagine.webp", pieceId: "console-lagine" },
    ],
  },
};

export function hasStoneGallery(slug: string): boolean {
  return slug in STONE_GALLERY;
}
