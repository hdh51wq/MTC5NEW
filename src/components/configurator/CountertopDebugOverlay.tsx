"use client";

import { useEffect, useRef, useState } from "react";
import {
  COUNTERTOP_HOLES,
  COUNTERTOP_POLYGON,
  COUNTERTOP_ZONES,
  PHOTO_H,
  PHOTO_W,
} from "@/components/configurator/PhotoShowroomViewer";

// ---------------------------------------------------------------------------
// Interactive countertop polygon editor with HOLES and ZONES (2026-11-08).
// The user places the isolation points themselves.
// - The outer polygon is the island countertop boundary (green).
// - Holes are cut-outs for objects on/in the countertop — the sink, the
//   fruit bowl, the faucet (red, dashed).
// - Zones are INDEPENDENT marble surfaces at a different place in the
//   photo — e.g. the wall countertop behind the stove, or a waterfall
//   end. Each zone is its own polygon with its own points, NOT linked
//   to the countertop outline. "Add zone" creates a small rectangle
//   the user drags to the new marble place and shapes from there.
// Every polygon is editable the same way: drag a corner to move it,
// click an edge to add a point there, click + for the midpoint,
// right-click a corner to remove it, and "Add point" mode drops a
// point anywhere on the photo. The final isolation is the countertop
// plus every zone, minus the holes. All coordinates are PHOTO pixels.
// ---------------------------------------------------------------------------

export type PolygonPoint = [number, number];

export type Hole = {
  id: number;
  points: PolygonPoint[];
};

export type Zone = {
  id: number;
  points: PolygonPoint[];
};

const CORNER_LABELS = [
  "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L",
];

// One colour per extra zone, so zones stay distinguishable from the
// green countertop and from each other.
export const ZONE_COLORS = [
  { fill: "rgba(56, 189, 248, 0.28)", stroke: "#38bdf8", marker: "#38bdf8" },
  { fill: "rgba(192, 132, 252, 0.28)", stroke: "#c084fc", marker: "#c084fc" },
  { fill: "rgba(251, 146, 60, 0.28)", stroke: "#fb923c", marker: "#fb923c" },
  { fill: "rgba(244, 114, 182, 0.28)", stroke: "#f472b6", marker: "#f472b6" },
  { fill: "rgba(163, 230, 53, 0.28)", stroke: "#a3e635", marker: "#a3e635" },
];

export function zoneColor(index: number) {
  return ZONE_COLORS[index % ZONE_COLORS.length];
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

// Closest point on the segment a->b to the point p (all in display
// pixels), plus the distance. Used to drop a new point exactly where
// the user clicked on an edge.
function closestOnSegment(
  p: [number, number],
  a: [number, number],
  b: [number, number],
): { point: [number, number]; dist: number } {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lenSq = dx * dx + dy * dy;
  let t = lenSq === 0 ? 0 : ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq;
  t = clamp(t, 0, 1);
  const point: [number, number] = [a[0] + t * dx, a[1] + t * dy];
  const dist = Math.hypot(p[0] - point[0], p[1] - point[1]);
  return { point, dist };
}

type DragTarget =
  | { kind: "outer"; pointIndex: number }
  | { kind: "hole"; holeId: number; pointIndex: number }
  | { kind: "zone"; zoneId: number; pointIndex: number }
  | null;

// One editable polygon, whatever it is (countertop, hole or zone).
type EditablePoly = {
  key: string;
  kind: "outer" | "hole" | "zone";
  id?: number;
  label: string;
  points: PolygonPoint[];
  fill: string;
  stroke: string;
  dash?: string;
  markerBg: string;
  markerText: string;
  markerBorder: string;
  onPointsChange: (next: PolygonPoint[]) => void;
};

export default function CountertopDebugOverlay({
  visible,
  polygon,
  onPolygonChange,
  holes,
  onHolesChange,
  zones,
  onZonesChange,
  addPointMode,
}: {
  visible: boolean;
  polygon: PolygonPoint[];
  onPolygonChange: (next: PolygonPoint[]) => void;
  holes: Hole[];
  onHolesChange: (next: Hole[]) => void;
  zones: Zone[];
  onZonesChange: (next: Zone[]) => void;
  addPointMode: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [dragTarget, setDragTarget] = useState<DragTarget>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // object-fit: cover mapping, identical to the <img> and to the
  // viewer's photoToNDC.
  const photoAspect = PHOTO_W / PHOTO_H;
  const viewAspect = size.w > 0 && size.h > 0 ? size.w / size.h : photoAspect;
  let scale = 1;
  let offX = 0;
  let offY = 0;
  if (size.w > 0 && size.h > 0) {
    if (viewAspect > photoAspect) {
      scale = size.w / PHOTO_W;
      offY = (PHOTO_H * scale - size.h) / 2;
    } else {
      scale = size.h / PHOTO_H;
      offX = (PHOTO_W * scale - size.w) / 2;
    }
  }
  const toDisplay = ([px, py]: PolygonPoint): [number, number] => [
    px * scale - offX,
    py * scale - offY,
  ];
  const toPhoto = (dx: number, dy: number): PolygonPoint => [
    Math.round(clamp((dx + offX) / scale, 0, PHOTO_W)),
    Math.round(clamp((dy + offY) / scale, 0, PHOTO_H)),
  ];

  const eventToDisplay = (event: React.PointerEvent): [number, number] => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return [0, 0];
    return [event.clientX - rect.left, event.clientY - rect.top];
  };

  // Every editable polygon, unified so dragging / adding / removing
  // works the same for the countertop, the holes and the zones.
  const editable: EditablePoly[] = [
    {
      key: "outer",
      kind: "outer",
      label: "Countertop",
      points: polygon,
      fill: "rgba(0, 255, 136, 0.28)",
      stroke: "#00ff88",
      markerBg: "#00ff88",
      markerText: "#06281a",
      markerBorder: "#06281a",
      onPointsChange: onPolygonChange,
    },    ...holes.map((hole, holeIndex) => ({
      key: `hole-${hole.id}`,
      kind: "hole" as const,
      id: hole.id,
      label: `Hole ${holeIndex + 1}`,
      points: hole.points,
      fill: "rgba(255, 60, 60, 0.45)",
      stroke: "#ff3c3c",
      dash: "7 4",
      markerBg: "#ff3c3c",
      markerText: "#ffffff",
      markerBorder: "#4d0a0a",
      onPointsChange: (next: PolygonPoint[]) =>
        onHolesChange(
          holes.map((h) =>
            h.id === hole.id ? { ...h, points: next } : h,
          ),
        ),
    })),
    ...zones.map((zone) => {
      // Label and colour come from the zone's stable id, NOT its index
      // in the list, so deleting another zone never renumbers or
      // recolours the survivors.
      const color = zoneColor(zone.id - 1);
      return {
        key: `zone-${zone.id}`,
        kind: "zone" as const,
        id: zone.id,
        label: `Zone ${zone.id + 1}`,
        points: zone.points,
        fill: color.fill,
        stroke: color.stroke,
        markerBg: color.marker,
        markerText: "#06281a",
        markerBorder: "#06281a",
        onPointsChange: (next: PolygonPoint[]) =>
          onZonesChange(
            zones.map((z) =>
              z.id === zone.id ? { ...z, points: next } : z,
            ),
          ),
      };
    }),
  ];

  const handlePointerMove = (event: React.PointerEvent) => {
    if (!dragTarget) return;
    const [dx, dy] = eventToDisplay(event);
    const [px, py] = toPhoto(dx, dy);
    const poly = editable.find((p) => {
      if (dragTarget.kind === "outer") return p.kind === "outer";
      if (dragTarget.kind === "hole")
        return p.kind === "hole" && p.id === dragTarget.holeId;
      return p.kind === "zone" && p.id === dragTarget.zoneId;
    });
    if (!poly) return;
    poly.onPointsChange(
      poly.points.map((point, i) =>
        i === dragTarget.pointIndex
          ? ([px, py] as PolygonPoint)
          : point,
      ),
    );
  };

  const handlePointerUp = () => setDragTarget(null);

  // Insert a point on the nearest edge of `points`, at the clicked
  // display position (projected onto that edge). Returns the new
  // points, or null if the click was not on an edge.
  const insertPointOnEdge = (
    points: PolygonPoint[],
    displayClick: [number, number],
  ): PolygonPoint[] | null => {
    const displayPoints = points.map(toDisplay);
    let bestIndex = -1;
    let bestPoint: [number, number] | null = null;
    let bestDist = Infinity;
    for (let i = 0; i < displayPoints.length; i++) {
      const a = displayPoints[i];
      const b = displayPoints[(i + 1) % displayPoints.length];
      const { point, dist } = closestOnSegment(displayClick, a, b);
      if (dist < bestDist) {
        bestDist = dist;
        bestIndex = i;
        bestPoint = point;
      }
    }
    if (bestIndex < 0 || !bestPoint || bestDist > 16) return null;
    const photoPoint = toPhoto(bestPoint[0], bestPoint[1]);
    const next = [...points];
    next.splice(bestIndex + 1, 0, photoPoint);
    return next;
  };

  const handleEdgeClick = (
    event: React.MouseEvent,
    poly: EditablePoly,
  ) => {
    // An edge click must not also trigger the free-placement handler
    // on the container (which would add a second point).
    event.stopPropagation();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const displayClick: [number, number] = [
      event.clientX - rect.left,
      event.clientY - rect.top,
    ];
    const next = insertPointOnEdge(poly.points, displayClick);
    if (next) poly.onPointsChange(next);
  };

  // Free placement ("Add point" mode): click anywhere on the photo to
  // drop an independent point exactly at the clicked spot. The point
  // goes into the nearest edge of the nearest polygon (countertop, a
  // hole or a zone), at the clicked position — NOT snapped onto the
  // edge — so the boundary can be pulled out to wherever the user
  // wants it. Clicks on buttons (corners, +, etc.) are ignored.
  const handleContainerClick = (event: React.MouseEvent) => {
    if (!addPointMode) return;
    const target = event.target as HTMLElement;
    if (target.closest("button")) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const displayClick: [number, number] = [
      event.clientX - rect.left,
      event.clientY - rect.top,
    ];
    const photoPoint = toPhoto(displayClick[0], displayClick[1]);
    type Candidate = { poly: EditablePoly; edgeIndex: number; dist: number };
    const candidates: Candidate[] = [];
    for (const poly of editable) {
      const displayPoints = poly.points.map(toDisplay);
      for (let i = 0; i < displayPoints.length; i++) {
        const a = displayPoints[i];
        const b = displayPoints[(i + 1) % displayPoints.length];
        const { dist } = closestOnSegment(displayClick, a, b);
        const current = candidates.find((c) => c.poly === poly);
        if (!current || dist < current.dist) {
          if (current) {
            current.edgeIndex = i;
            current.dist = dist;
          } else {
            candidates.push({ poly, edgeIndex: i, dist });
          }
        }
      }
    }
    if (candidates.length === 0) return;
    const best = candidates.reduce((a, b) => (b.dist < a.dist ? b : a));
    const next = [...best.poly.points];
    next.splice(best.edgeIndex + 1, 0, photoPoint);
    best.poly.onPointsChange(next);
  };

  // Edge midpoints for a polygon (display coords + photo coords).
  const midpointsFor = (points: PolygonPoint[]) =>
    points.map((point, i) => {
      const next = points[(i + 1) % points.length];
      return {
        display: toDisplay([
          (point[0] + next[0]) / 2,
          (point[1] + next[1]) / 2,
        ] as PolygonPoint),
        photo: [
          Math.round((point[0] + next[0]) / 2),
          Math.round((point[1] + next[1]) / 2),
        ] as PolygonPoint,
        afterIndex: i,
      };
    });

  if (!visible) {
    return (
      <div
        ref={containerRef}
        className="pointer-events-none absolute inset-0"
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0"
      style={{ cursor: addPointMode ? "crosshair" : undefined }}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onClick={handleContainerClick}
    >
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox={`0 0 ${size.w} ${size.h}`}
        aria-hidden="true"
      >
        {editable.map((poly) => {
          const pts = poly.points.map(toDisplay);
          const attr = pts
            .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
            .join(" ");
          return (
            <g key={`svg-${poly.key}`}>
              <polygon
                points={attr}
                fill={poly.fill}
                stroke={poly.stroke}
                strokeWidth={2.5}
                strokeDasharray={poly.dash}
                strokeLinejoin="round"
              />
              {/* Invisible wide hit edge: click anywhere on the outline
                  to drop a new point exactly there (not just at the
                  midpoint). */}
              <polygon
                points={attr}
                fill="none"
                stroke="rgba(0,0,0,0)"
                strokeWidth={16}
                strokeLinejoin="round"
                style={{ pointerEvents: "stroke", cursor: "copy" }}
                onClick={(event) => handleEdgeClick(event, poly)}
              />
            </g>
          );
        })}
      </svg>

      {editable.map((poly) => {
        const pts = poly.points.map(toDisplay);
        const isOuter = poly.kind === "outer";
        return (
          <span key={`ui-${poly.key}`}>
            {/* Corner handles. */}
            {pts.map(([x, y], i) => (
              <button
                key={`${poly.key}-${i}`}
                type="button"
                aria-label={`Move ${poly.label} point ${isOuter ? CORNER_LABELS[i] ?? i + 1 : i + 1}`}
                title={`Drag to move ${poly.label} point ${isOuter ? CORNER_LABELS[i] ?? i + 1 : i + 1} — right-click to remove`}
                className="absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none rounded-full border-2 text-[11px] font-bold shadow-md active:cursor-grabbing"
                style={{
                  left: x,
                  top: y,
                  backgroundColor: poly.markerBg,
                  color: poly.markerText,
                  borderColor: poly.markerBorder,
                }}
                onPointerDown={(event) => {
                  event.preventDefault();
                  (event.target as HTMLElement).setPointerCapture(
                    event.pointerId,
                  );
                  setDragTarget(
                    poly.kind === "outer"
                      ? { kind: "outer", pointIndex: i }
                      : poly.kind === "hole"
                        ? {
                            kind: "hole",
                            holeId: poly.id as number,
                            pointIndex: i,
                          }
                        : {
                            kind: "zone",
                            zoneId: poly.id as number,
                            pointIndex: i,
                          },
                  );
                }}
                onPointerUp={handlePointerUp}
                onContextMenu={(event) => {
                  event.preventDefault();
                  if (poly.points.length <= 3) return;
                  poly.onPointsChange(
                    poly.points.filter((_, j) => j !== i),
                  );
                }}
              >
                {isOuter ? CORNER_LABELS[i] ?? i + 1 : i + 1}
              </button>
            ))}
            {/* Edge midpoints: click to add a point. */}
            {midpointsFor(poly.points).map((mid, i) => (
              <button
                key={`${poly.key}-mid-${i}`}
                type="button"
                aria-label={`Add a point on ${poly.label} after point ${i + 1}`}
                title="Click to add a point here"
                className="absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 cursor-pointer touch-none rounded-full border border-[#06281a]/60 bg-white/90 text-[11px] font-bold leading-none text-[#06281a] shadow"
                style={{ left: mid.display[0], top: mid.display[1] }}
                onClick={() => {
                  const next = [...poly.points];
                  next.splice(mid.afterIndex + 1, 0, mid.photo);
                  poly.onPointsChange(next);
                }}
              >
                +
              </button>
            ))}
            {/* Label at the first corner. */}
            {poly.kind !== "outer" ? (
              <span
                className="pointer-events-none absolute -translate-x-1/2 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow"
                style={{
                  left: pts[0][0],
                  top: pts[0][1] - 22,
                  backgroundColor: poly.stroke,
                }}
              >
                {poly.label}
              </span>
            ) : null}
          </span>
        );
      })}

      {/* Legend: every polygon in photo pixels. */}
      <div className="pointer-events-none absolute left-3 top-3 max-w-[calc(100%-1.5rem)] rounded-xl bg-black/70 px-3 py-2 text-[11px] leading-relaxed text-white backdrop-blur-sm">
        <span className="font-semibold text-emerald-300">
          DEBUG — drag the points to place them
        </span>
        <span className="text-white/85">
          {"  "}
          {polygon
            .map(
              ([x, y], i) => `${CORNER_LABELS[i] ?? i + 1}(${x}, ${y})`,
            )
            .join(" · ")}
        </span>
        {holes.map((hole, holeIndex) => (
          <span key={`legend-hole-${hole.id}`} className="block text-red-300">
            Hole {holeIndex + 1} (cut out):{" "}
            {hole.points.map(([x, y]) => `(${x}, ${y})`).join(" · ")}
          </span>
        ))}
        {zones.map((zone) => {
          const color = zoneColor(zone.id - 1);
          return (
            <span
              key={`legend-zone-${zone.id}`}
              className="block"
              style={{ color: color.stroke }}
            >
              Zone {zone.id + 1}:{" "}
              {zone.points.map(([x, y]) => `(${x}, ${y})`).join(" · ")}
            </span>
          );
        })}
        <span className="block text-white/60">
          Green = countertop · red = hole (sink, bowl) · blue/purple =
          extra zone · drag a point to move it · click an edge to add a
          point there · click + for the midpoint · right-click a point
          to remove it.
        </span>
        {addPointMode ? (
          <span className="block font-semibold text-amber-300">
            ADD POINT mode on — click anywhere on the photo to drop a
            point exactly there. Click “Add point” again to turn it off.
          </span>
        ) : null}
      </div>
    </div>
  );
}

// Re-export the starting isolation so the parent can initialise its
// state (and Reset can restore it). These are the user's captured
// points — do not re-estimate them.
export { COUNTERTOP_HOLES, COUNTERTOP_POLYGON, COUNTERTOP_ZONES };
