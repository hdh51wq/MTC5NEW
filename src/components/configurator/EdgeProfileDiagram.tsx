import type { EdgeProfileId } from "@/data/edgeProfiles";

// ---------------------------------------------------------------------------
// Edge profile cross-section diagrams (2026-11-25, user request) —
// the first 4 profiles (Eased, Waterfall, Bevel, Half Bullnose) look
// the same in the photo, because the profile is only a thin strip on
// the countertop's front edge. Each profile gets a 2D cross-section
// line drawing (the slab in section, the profile shaping its right
// end), so the shape is unmistakable even when the photo is subtle.
// The paths were drawn by hand and verified by rendering them to a
// PNG sheet first (~/workspace/render_edge_diagrams.py) — the ogee
// and double-ogee use arcs so the S-curves read, the double-radius
// keeps a clear flat band between its two rounds, and the waterfall
// is the L-shape (top + leg) that makes it obvious.
// Slab: x 8..78, y 24..40 (16 thick) in a 100x64 viewBox.
// ---------------------------------------------------------------------------

const PROFILE_PATHS: Record<EdgeProfileId, string> = {
  eased: "M6,18 H74 Q80,18 80,24 V40 Q80,46 74,46 H6",
  "rounded-top-bottom": "M6,18 H68 A12,9 0 0 1 80,27 V37 A12,9 0 0 1 68,46 H6",
  "quarter-round": "M6,18 H64 A16,14 0 0 1 80,32 V46 H6",
  "matched-bevel": "M6,18 H64 L80,27 V37 L64,46 H6",
  "quarter-bevel": "M6,18 H70 L80,28 V46 H6",
  "half-bevel": "M6,18 H62 L80,36 V46 H6",
  ogee: "M6,18 H72 C72,26 66,28 66,33 C66,39 74,40 80,42 V46 H6",
  "cove-ogee": "M6,18 H80 V24 H68 C68,32 74,36 80,40 V46 H6",
  cove: "M6,18 H80 V22 C80,32 72,36 64,36 V46 H6",
  "cove-dupont": "M6,18 H80 V23 H70 C70,30 76,32 80,34 V46 H6",
  "full-bullnose": "M6,18 H66 A14,14 0 0 1 66,46 H6",
  "hollywood-bevel": "M6,18 H52 L80,42 V46 H6",
  waterfall: "M6,18 H66 Q80,18 80,32 V58 H64 V46 H6",
  dupont: "M6,18 H68 V26 H74 A10,10 0 0 1 68,46 H6",
};

export default function EdgeProfileDiagram({
  profileId,
  className,
}: {
  profileId: EdgeProfileId;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 64"
      className={className}
      role="img"
      aria-hidden="true"
    >
      <path
        d={PROFILE_PATHS[profileId]}
        fill="none"
        stroke="#1c1a18"
        strokeWidth="1.4"
        strokeLinejoin="round"
        strokeLinecap="square"
      />
    </svg>
  );
}
