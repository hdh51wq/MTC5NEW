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
  eased: "M8,20 H76 Q80,20 80,24 V40 Q80,44 76,44 H8 Z",
  "rounded-top-bottom": "M8,20 H72 A8,8 0 0 1 80,28 V36 A8,8 0 0 1 72,44 H8 Z",
  "quarter-round": "M8,20 H70 A10,10 0 0 1 80,30 V44 H8 Z",
  "matched-bevel": "M8,20 H68 L80,28 V36 L68,44 H8 Z",
  "quarter-bevel": "M8,20 H72 L80,28 V44 H8 Z",
  "half-bevel": "M8,20 H66 L80,34 V44 H8 Z",
  ogee: "M8,20 H68 C76,20 80,24 80,29 C80,35 74,36 72,39 C70,42 72,44 76,44 H8 Z",
  "cove-ogee": "M8,20 H80 V24 C80,29 74,30 73,34 C72,38 76,39 80,40 V44 H8 Z",
  cove: "M8,20 H80 V22 C80,31 74,34 68,34 V44 H8 Z",
  "cove-dupont": "M8,20 H80 V23 H74 C74,29 78,31 80,33 V44 H8 Z",
  "full-bullnose": "M8,20 H68 A12,12 0 0 1 68,44 H8 Z",
  "hollywood-bevel": "M8,20 H58 L80,40 V44 H8 Z",
  waterfall: "M8,20 H80 V60 H68 V44 H8 Z",
  dupont: "M8,20 H72 V26 H80 A9,9 0 0 1 71,44 H8 Z",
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
        fill="#e9e4db"
        stroke="#1c1a18"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
