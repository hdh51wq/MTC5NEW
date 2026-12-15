"use client";

import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/data/siteConfig";
import "maplibre-gl/dist/maplibre-gl.css";
import "./company-map.css";

// Free, no-key map: OpenFreeMap vector tiles (OpenStreetMap data) rendered
// with MapLibre GL. The Positron style is fetched and every "symbol" layer
// is removed before the map is created — except the road-name layers
// (2026-12-09, user: street names on the map), so no place names or
// POI icons/labels are drawn at all. The only place labels on the map
// are the company marker, the nearby-place dots and the zone labels
// below. This is not possible with the plain Google Maps embed iframe,
// which has no styling option and needs a billed API key for a styled
// JavaScript map.
//
// Attribution stays on: MapLibre shows the style's attribution control
// and the OpenStreetMap ODbL licence requires it.
const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
// 25s (2026-12-15, user: boutique footer map showed only the company
// name = the failure fallback): on a slow connection the style +
// tiles can take longer than the old 12s, and a single tile/glyph
// error before first load used to kill the whole map instantly.
const LOAD_TIMEOUT_MS = 25000;

// Road-name layers of the Positron style (verified 2026-12-09 against
// the live style JSON), plus the road-number shield layer so numbered
// roads show their badge (GP8) even where OSM carries no street name.
// The minzoom values are the style's own, except minor streets and
// paths, whose minzoom is lowered — verified live 2026-12-09 that at
// the default view no street name was readable and minor streets only
// appeared after 4 zooms in, so they now show from the first zooms.
// latinOnly: the style shows "FrenchName ArabicName" side by side
// whenever a non-Latin name exists — the user wants Latin script
// only, so the Arabic part is dropped (a street with no Latin name
// at all simply gets no label).
const ROAD_LABEL_LAYERS: {
  id: string;
  minzoom?: number;
  latinOnly?: boolean;
}[] = [
  { id: "highway-name-major", latinOnly: true },
  { id: "highway-name-minor", minzoom: 13, latinOnly: true },
  { id: "highway-name-path", minzoom: 13.5, latinOnly: true },
  { id: "highway-shield-non-us" },
];
const ROAD_LABEL_BY_ID = new Map(
  ROAD_LABEL_LAYERS.map((layer) => [layer.id, layer]),
);

// Landmarks around the company, shown as small dots (click one to see
// its name). Coordinates are [longitude, latitude], verified on
// OpenStreetMap / published sources 2026-11-22, new pins verified
// 2026-12-09 (map.geocode + marriott.com for the Marriott). The user
// listed "la poste" twice — one marker. Notes:
// - "BMW" is the Ben Jemâa Motors showroom, 16 Rue de l'Artisanat
//   (Ennakl does not sell BMW); "Ennakl – Volkswagen" is the Ennakl
//   complex, ~2-4 Rue de l'Artisanat.
// - "La Poste" is the Centre de Tri Postal, Rue des Entrepreneurs —
//   the only post office mapped in Charguia II (the Soukra branch is
//   a different office, 2.7 km away).
// - "OLA Energy – GP8" is the station OSM still calls "Oillibya"
//   (old brand name, now OLA Energy), on the GP8/RN8 at Borj Louzir.
// - "Aéroport Tunis-Carthage" coordinates are the airport's published
//   ones (36.8511, 10.2272).
// - "ESPRIT" is the ESPRIT office at 18 Rue de l'Usine, Charguia II
//   (354 m away). The school's main campus moved to El Ghazala /
//   Chotrana II (Rue Newton, 36.89978, 10.18997) — about 5 km away,
//   too far to share this map's framing; if the user meant the
//   campus, swap this entry for it and the bounds below still work.
// - "Maison Hachicha" was removed 2026-12-09 at the user's request.
// - New pins 2026-12-09 (user): Tunis Marriott Hotel (5-star, Centre
//   Urbain Nord, ~1 km), Jumpark (trampoline park, La Soukra, ~1.9 km),
//   Cité des Sciences (~1.6 km), Stade Olympique El Menzah (~2.5 km),
//   Borj Louzir (Collège point, ~1.2 km), Chotrana (École point,
//   ~3.4 km), Mövenpick Hotel du Lac (Lac 2, ~4.4 km). All use the
//   default label anchor (above) — the space around them is clear.
// - Hôtel Royal ASBU Tunis (2026-12-09, user): 5-star, Av. Mohamed
//   Fadhel Ben Achour, Centre Urbain Nord, ~1.6 km; coordinates
//   verified by geocoder (36.84164, 10.1992), default anchor above.
const NEARBY_PLACES: {
  name: string;
  lngLat: [number, number];
  // Where the name label sits relative to its dot ("above" by
  // default). The south cluster is tight, so each label is anchored
  // where it has room — chosen from the live layout at 1919 px, and
  // a label must never sit over another dot: a dot drawn on top of
  // a name hides its letters ("Banq● de Tunisie", "La P●te").
  // OLA below so it does not sit on BT's line; ESPRIT below so it
  // does not sit on BMW's; Ennakl right so it does not sit on
  // BMW's; BT right so Maison Hachicha's dot (just north-west of
  // it) does not sit on its text; La Poste left so Tunisair's dot
  // (just south of it) does not sit on its text; Tunisair below.
  labelAnchor?: "below" | "left" | "right";
}[] = [
  { name: "La Poste", lngLat: [10.2099299, 36.8500246], labelAnchor: "left" },
  { name: "OLA Energy – GP8", lngLat: [10.2031343, 36.8550765], labelAnchor: "below" },
  { name: "Aéroport Tunis-Carthage", lngLat: [10.2272, 36.8511] },
  { name: "BMW", lngLat: [10.206, 36.85167] },
  { name: "Ennakl – Volkswagen", lngLat: [10.21015, 36.8517], labelAnchor: "right" },
  { name: "Banque de Tunisie", lngLat: [10.20493, 36.85514], labelAnchor: "right" },
  { name: "Tunisair", lngLat: [10.21038, 36.84885], labelAnchor: "below" },
  { name: "ESPRIT", lngLat: [10.2077839, 36.8522391], labelAnchor: "below" },
  // New pins 2026-12-09 (user).
  { name: "Tunis Marriott Hotel", lngLat: [10.201019, 36.847406] },
  { name: "Jumpark", lngLat: [10.22156, 36.86668] },
  { name: "Cité des Sciences", lngLat: [10.18839, 36.84968] },
  { name: "Stade Olympique El Menzah", lngLat: [10.18525, 36.83983] },
  { name: "Borj Louzir", lngLat: [10.19574, 36.86251] },
  { name: "Chotrana", lngLat: [10.22161, 36.8836] },
  { name: "Mövenpick Hotel du Lac", lngLat: [10.24838, 36.83546] },
  // Below, so its wide name pill points south, away from the two zone
  // labels north of it (CENTRE URBAIN NORD and CHARGUIA 1) — with the
  // default above-anchor the pill covered the start of both zone
  // labels at the default view (verified live ?v=157).
  { name: "Hôtel Royal ASBU Tunis", lngLat: [10.1992, 36.84164], labelAnchor: "below" },
];

// Zone names (2026-12-09, user): area labels in big grey uppercase
// text, no dot and no click — so a visitor can place the company in
// its neighbourhood. Coordinates are district centres verified
// 2026-12-09, except Charguia 2: its centre (36.85547, 10.2075) is
// 178 m from the company marker, so the label is anchored ~700 m
// south-east, still inside the zone, clear of the company marker
// and of La Poste's dot. Full list with distances in
// ~/workspace/sam-map-places.md.
const ZONE_LABELS: { name: string; lngLat: [number, number] }[] = [
  { name: "Charguia 2", lngLat: [10.217, 36.8505] },
  // Moved 2026-12-09 (user): beside the "Rue d'Énergie" street name,
  // at its right (east). Rue d'Énergie is in Charguia 1 at
  // [10.20644, 36.84708]; the label sits east of it, south of
  // the Tunisair label so the two don't touch. Nudged a touch
  // further east/south 2026-12-09 after the ?v=157 live check: the
  // Royal ASBU pin's label was covering the start of the text.
  // Nudged south again after the ?v=158 live check (2026-12-09):
  // at the default view the Tunisair label still covered "CHARG" —
  // the label now sits just below that label, still east of the
  // street (the street name itself only shows when zoomed in).
  { name: "Charguia 1", lngLat: [10.216, 36.842] },
  { name: "Ariana", lngLat: [10.18929, 36.85723] },
  { name: "La Soukra", lngLat: [10.23108, 36.87805] },
  { name: "Les Berges du Lac 2", lngLat: [10.23835, 36.83592] },
  { name: "El Ghazala", lngLat: [10.18083, 36.89038] },
  { name: "El Menzah", lngLat: [10.16617, 36.84437] },
  { name: "L'Aouina", lngLat: [10.25681, 36.85998] },
  // Anchored south-west of the district centre (2026-12-09, user) so
  // the wide label stays clear of the Marriott pin/label to its east
  // and the Cité des Sciences label to its west. Nudged a touch
  // further west 2026-12-09 after the ?v=157 live check: the Royal
  // ASBU pin was covering the middle of the text. Moved south again
  // after the ?v=158 live check: at the default view the ESPRIT
  // label still covered "NORD" — the label now sits in the open
  // ground south of the district centre, clear of the ESPRIT label
  // above it and the Royal ASBU pin below it.
  { name: "Centre Urbain Nord", lngLat: [10.19, 36.844] },
];

type CompanyMapProps = {
  className?: string;
  directionsLabel: string;
  underlineDirections?: boolean;
};

export default function CompanyMap({
  className = "",
  directionsLabel,
  underlineDirections = false,
}: CompanyMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const { latitude, longitude, googleMapsUrl } = siteConfig.location;

  // The footer map is on every page and MapLibre is a large chunk, so
  // only load it once the map is about to scroll into view.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    const el = containerRef.current;
    if (!el) return;

    let cancelled = false;
    let timedOut = false;
    let retried = false;
    let map: import("maplibre-gl").Map | null = null;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      map?.remove();
      map = null;
      if (!cancelled) setFailed(true);
    }, LOAD_TIMEOUT_MS);

    const init = async () => {
      try {
        // Dynamic import keeps MapLibre out of the initial bundle; it
        // only runs in the browser, never during server rendering.
        const maplibregl = await import("maplibre-gl");
        if (cancelled || timedOut) return;

        const response = await fetch(STYLE_URL);
        if (!response.ok) throw new Error(`map style ${response.status}`);
        const style = (await response.json()) as {
          layers?: {
            id?: string;
            type?: string;
            minzoom?: number;
            layout?: Record<string, unknown>;
          }[];
        } & Record<string, unknown>;
        if (Array.isArray(style.layers)) {
          // Street names (2026-12-09, user): keep the road-name symbol
          // layers and the road-number shields — so every street is
          // named and numbered roads show their badge — with minor
          // streets and paths lowered to show from the first zooms
          // in, and Latin script only (no Arabic). All other symbol
          // layers (place names, POI icons, water labels) stay
          // removed: the only place names on the map are the company
          // marker, the nearby-place dots and the zone labels below.
          style.layers = style.layers.filter((layer) => {
            if (layer.type !== "symbol") return true;
            const kept = ROAD_LABEL_BY_ID.get(layer.id ?? "");
            if (!kept) return false;
            if (kept.minzoom !== undefined) layer.minzoom = kept.minzoom;
            if (kept.latinOnly) {
              layer.layout = {
                ...(layer.layout ?? {}),
                "text-field": [
                  "coalesce",
                  ["get", "name:latin"],
                  ["get", "name_en"],
                ],
              };
            }
            return true;
          });
        }
        if (cancelled || timedOut) return;

        // Frame the company, every nearby place and every zone label
        // (the zones stretch the frame: Mövenpick ~4.4 km south-east,
        // El Ghazala ~4.5 km north, L'Aouina ~4.6 km east — the map
        // zooms out a bit vs the old airport-bounded frame, which is
        // what the user asked for). maxZoom keeps the fit from
        // zooming right in if the points ever end up close together.
        const allPoints: [number, number][] = [
          [longitude, latitude],
          ...NEARBY_PLACES.map((place) => place.lngLat),
          ...ZONE_LABELS.map((zone) => zone.lngLat),
        ];
        const lngs = allPoints.map(([lng]) => lng);
        const lats = allPoints.map(([, lat]) => lat);
        const bounds: [[number, number], [number, number]] = [
          [Math.min(...lngs), Math.min(...lats)],
          [Math.max(...lngs), Math.max(...lats)],
        ];

        map = new maplibregl.Map({
          container: el,
          style: style as unknown as maplibregl.StyleSpecification,
          bounds,
          fitBoundsOptions: {
            // Wide side padding, kept from when the company marker
            // carried a name label sticking ~95 px left of its pin
            // (label removed 2026-12-12, logo-only marker) — the
            // airport's label still sticks ~75 px right of its dot,
            // and keeping the padding leaves the framing unchanged.
            // Extra bottom padding: the attribution strip sits over
            // the map's bottom edge and was cutting the southernmost
            // dot (Tunisair) in half.
            padding: { top: 40, bottom: 96, left: 96, right: 88 },
            maxZoom: 15,
          },
          // Don't trap page scrolling over the map. Attribution is
          // left at its default (on) — see the note at the top of this file.
          scrollZoom: false,
        });
        map.addControl(
          new maplibregl.NavigationControl({ visualizePitch: false }),
          "top-right",
        );

        // Company marker (2026-12-12, user): the company's own logo
        // with one orange dot under it marking the exact spot — no
        // orange pin, no name label. The marker anchors by its
        // bottom edge and the dot is shifted down by half its
        // height (see company-map.css), so the dot's centre sits on
        // the coordinate and the logo stands above it. The marker's
        // z-index (see company-map.css) keeps it over every place
        // dot and zone label.
        const markerEl = document.createElement("div");
        markerEl.className = "mtc-map-marker";
        const logo = document.createElement("img");
        logo.className = "mtc-map-marker__logo";
        logo.src = "/logo.png";
        logo.alt = "";
        logo.setAttribute("aria-hidden", "true");
        const dot = document.createElement("span");
        dot.className = "mtc-map-marker__dot";
        dot.setAttribute("aria-hidden", "true");
        markerEl.append(logo, dot);

        new maplibregl.Marker({ element: markerEl, anchor: "bottom" })
          .setLngLat([longitude, latitude])
          .addTo(map);

        // Nearby places: small dots, one per place, each with its name
        // shown permanently in a label deliberately smaller than the
        // company's (see company-map.css). The name also opens in a
        // popup on click/tap. Only one popup stays open: a stale
        // popup anchored above a dot would cover the neighbouring
        // dot (that made ESPRIT unclickable).
        let openPopup: maplibregl.Popup | null = null;
        for (const place of NEARBY_PLACES) {
          const placeEl = document.createElement("div");
          placeEl.className = "mtc-map-place";
          placeEl.setAttribute("role", "button");
          placeEl.setAttribute("tabindex", "0");
          placeEl.setAttribute("aria-label", place.name);
          const dot = document.createElement("span");
          dot.className = "mtc-map-place__dot";
          dot.setAttribute("aria-hidden", "true");
          const placeLabel = document.createElement("span");
          placeLabel.className = "mtc-map-place__label";
          if (place.labelAnchor) {
            placeLabel.classList.add(
              `mtc-map-place__label--${place.labelAnchor}`,
            );
          }
          placeLabel.textContent = place.name;
          placeEl.append(placeLabel, dot);
          const popup = new maplibregl.Popup({
            // offset 24 + anchor bottom (2026-12-09, after the ?v=157
            // live check): the Royal ASBU popup's name was masked in
            // the middle by its own dot at offset 14 — the popup now
            // sits clearly above the dot and never flips onto it.
            offset: 24,
            anchor: "bottom",
            closeButton: false,
          }).setText(place.name);
          popup.on("close", () => {
            if (openPopup === popup) openPopup = null;
          });
          const showPopup = () => {
            if (!map) return;
            openPopup?.remove();
            openPopup = popup;
            popup.setLngLat(place.lngLat).addTo(map);
          };
          // stopPropagation: the click must not reach the map container.
          // The popup closes on a map click (closeOnClick), so if this
          // click bubbled up to the map it would open the popup and
          // close it again in the same tick — which is exactly what
          // the pointer-click tests showed (keyboard Enter worked,
          // every mouse click did nothing). The keydown path needs no
          // stopPropagation (no bubbling click involved).
          placeEl.addEventListener("click", (event) => {
            event.stopPropagation();
            showPopup();
          });
          placeEl.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              showPopup();
            }
          });
          new maplibregl.Marker({ element: placeEl, anchor: "center" })
            .setLngLat(place.lngLat)
            .addTo(map);
        }

        // Zone names: plain text labels, no dot, no popup, no click.
        // pointer-events:none (see company-map.css) so a zone name
        // can never cover a dot.
        for (const zone of ZONE_LABELS) {
          const zoneEl = document.createElement("div");
          zoneEl.className = "mtc-map-zone";
          const zoneLabel = document.createElement("span");
          zoneLabel.className = "mtc-map-zone__label";
          zoneLabel.textContent = zone.name;
          zoneEl.append(zoneLabel);
          new maplibregl.Marker({ element: zoneEl, anchor: "center" })
            .setLngLat(zone.lngLat)
            .addTo(map);
        }

        map.on("load", () => {
          if (cancelled || timedOut) return;
          window.clearTimeout(timeout);
          setLoaded(true);
        });
        // A single bad tile/glyph must never hide the map (2026-12-15):
        // errors are ignored — only the load timeout above or a failed
        // init (after one retry) shows the fallback card.
        map.on("error", () => {});
      } catch {
        // One retry after a short pause (slow/blocked first fetch),
        // then the fallback card.
        if (!cancelled && !timedOut && !retried) {
          retried = true;
          window.setTimeout(() => {
            if (!cancelled && !timedOut) void init();
          }, 2000);
        } else if (!cancelled && !timedOut) {
          setFailed(true);
        }
      }
    };

    void init();

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      map?.remove();
      map = null;
    };
  }, [visible, latitude, longitude, googleMapsUrl]);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-start justify-center gap-2 bg-stone-100 p-4 text-sm ${className}`}
      >
        <p className="font-semibold text-stone-900">{siteConfig.name}</p>
        <p className="text-stone-600">{siteConfig.address}</p>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={underlineDirections ? "group font-semibold text-stone-900" : "font-semibold text-stone-900 underline underline-offset-4"}
        >
          {underlineDirections ? <span className="link-underline-draw">{directionsLabel}</span> : directionsLabel} ↗
        </a>
      </div>
    );
  }

  return (
    <div className={`flex flex-col ${className}`}>
      <div
        ref={containerRef}
        className="relative min-h-0 flex-1 bg-stone-100"
        role="region"
        aria-label={siteConfig.name}
      >
        {!loaded && (
          <div
            className="absolute inset-0 animate-pulse bg-stone-100"
            aria-hidden="true"
          />
        )}
      </div>
      <a
        href={googleMapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={underlineDirections ? "group inline-flex items-center justify-end gap-1 border-t border-stone-200 bg-white px-3 py-2 text-sm font-semibold text-stone-800" : "inline-flex items-center justify-end gap-1 border-t border-stone-200 bg-white px-3 py-2 text-sm font-semibold text-stone-800 transition hover:text-black"}
      >
        {underlineDirections ? <span className="link-underline-draw">{directionsLabel}</span> : directionsLabel} ↗
      </a>
    </div>
  );
}
