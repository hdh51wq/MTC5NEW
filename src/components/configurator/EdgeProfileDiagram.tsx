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
  "chanfrein-lustre": "M8,24 H70 L78,32 V40 H8 Z",
  eased: "M8,24 H75 Q78,24 78,27 V37 Q78,40 75,40 H8 Z",
  "quarter-round": "M8,24 H74 A4,4 0 0 1 78,28 V40 H8 Z",
  "board-ledge": "M8,24 H82 V30 H78 V40 H8 Z",
  "soft-rounded-top": "M8,24 H66 Q78,24 78,34 V40 H8 Z",
  "chanfrein-fin": "M8,24 H74 L78,28 V40 H8 Z",
  "quarter-bevel": "M8,24 H72 L78,30 V40 H8 Z",
  "half-bevel": "M8,24 H68 L78,34 V40 H8 Z",
  "matched-bevel": "M8,24 H70 L78,30 V34 L70,40 H8 Z",
  ogee: "M8,24 H70 A8,6 0 0 1 78,30 A8,6 0 0 0 70,40 H8 Z",
  "cove-ogee": "M8,24 H78 V28 A6,5 0 0 1 72,33 A6,5 0 0 0 78,38 V40 H8 Z",
  cove: "M8,24 H78 V26 A8,7 0 0 1 70,33 V40 H8 Z",
  "cove-dupont": "M8,24 H78 V27 A7,6 0 0 1 71,33 H74 A5,5 0 0 1 74,40 H8 Z",
  "full-bullnose": "M8,24 H78 A8,8 0 0 1 78,40 H8 Z",
  "hollywood-bevel": "M8,24 H62 L78,38 V40 H8 Z",
  waterfall: "M8,24 H78 V60 H68 V40 H8 Z",
  dupont: "M8,24 H74 V28 H78 A6,6 0 0 1 78,40 H8 Z",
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
