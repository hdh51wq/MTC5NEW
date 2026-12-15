// ---------------------------------------------------------------------------
// Stone lifestyle photos (user, 2026-12-15): 6 photos per stone —
// 01 hero room, 02 bathroom sink, 03 table lifestyle, 04 tray/bowl
// detail, 05 kitchen backsplash, 06 living-room coffee table — shown
// on the stone product page gallery (01 first, slab photo kept after
// them) and on the Stone Gallery page (01 first and biggest).
//
// The photos live in their OWN Cloudflare Pages project
// (mtc-stone-gallery) — never in mtc-layers (configurator) or
// mtc-boutique-layers (Boutique): a Pages deploy replaces 100% of a
// project's files and would wipe those images.
//
// PILOT (2026-12-15): Calacatta Micheal Angelo only, awaiting user
// approval before the other 81 stones are added here.
// ---------------------------------------------------------------------------

export const STONE_LIFESTYLE_BASE =
  "https://mtc-stone-gallery.pages.dev";

/** Product slug -> the 6 photo paths in display order (01 to 06). */
export const STONE_LIFESTYLE_PHOTOS: Record<string, string[]> = {
  "marbre-calacatta-micheal-angelo": [
    "/calacatta-micheal-angelo/01-hero-kitchen-wide.webp",
    "/calacatta-micheal-angelo/02-bathroom-sink-closeup.webp",
    "/calacatta-micheal-angelo/03-table-lifestyle-closeup.webp",
    "/calacatta-micheal-angelo/04-tray-detail-closeup.webp",
    "/calacatta-micheal-angelo/05-kitchen-backsplash-closeup.webp",
    "/calacatta-micheal-angelo/06-living-coffee-table-closeup.webp",
  ],
};

/** The 6 lifestyle photo URLs for a stone, or [] when it has none yet. */
export function stoneLifestylePhotos(slug: string): string[] {
  return (STONE_LIFESTYLE_PHOTOS[slug] ?? []).map(
    (path) => `${STONE_LIFESTYLE_BASE}${path}`,
  );
}
