"use client";

import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/data/siteConfig";
import "maplibre-gl/dist/maplibre-gl.css";
import "./company-map.css";

// Free, no-key map: OpenFreeMap vector tiles (OpenStreetMap data) rendered
// with MapLibre GL. The Positron style is fetched and every "symbol" layer
// is removed before the map is created, so no place names, road names or
// POI icons/labels are drawn at all. The only labels on the map are the
// company marker and the nearby-place dots below. This is not possible
// with the plain Google Maps embed iframe, which has no styling option
// and needs a billed API key for a styled JavaScript map.
//
// Attribution stays on: MapLibre shows the style's attribution control
// and the OpenStreetMap ODbL licence requires it.
const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
const LOAD_TIMEOUT_MS = 12000;

// Landmarks around the company, shown as small dots (click one to see
// its name). Coordinates are [longitude, latitude], verified on
// OpenStreetMap / published sources 2026-11-22. The user listed "la
// poste" twice — one marker. Notes:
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
  { name: "Maison Hachicha", lngLat: [10.20424, 36.8563] },
];

type CompanyMapProps = {
  className?: string;
  directionsLabel: string;
};

export default function CompanyMap({
  className = "",
  directionsLabel,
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
          layers?: { type?: string }[];
        } & Record<string, unknown>;
        if (Array.isArray(style.layers)) {
          style.layers = style.layers.filter(
            (layer) => layer.type !== "symbol",
          );
        }
        if (cancelled || timedOut) return;

        // Frame the company and every nearby place (the airport is
        // ~2 km east, so a fixed zoom would either crop it or lose
        // the neighbourhood). maxZoom keeps the fit from zooming
        // right in if the points ever end up close together.
        const allPoints: [number, number][] = [
          [longitude, latitude],
          ...NEARBY_PLACES.map((place) => place.lngLat),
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
            // Wide side padding: the company label sticks ~95 px
            // left of its pin and the airport's ~75 px right of its
            // dot — with 36 px both were clipped by the map frame.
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

        const markerEl = document.createElement("div");
        markerEl.className = "mtc-map-marker";
        const label = document.createElement("span");
        label.className = "mtc-map-marker__label";
        label.textContent = siteConfig.name;
        const pin = document.createElement("span");
        pin.className = "mtc-map-marker__pin";
        pin.setAttribute("aria-hidden", "true");
        markerEl.append(label, pin);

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
            offset: 14,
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

        let hasLoaded = false;
        map.on("load", () => {
          if (cancelled || timedOut) return;
          hasLoaded = true;
          window.clearTimeout(timeout);
          setLoaded(true);
        });
        // Only a failure before the first load replaces the map: a
        // single bad tile after load must not hide a working map.
        map.on("error", () => {
          if (!cancelled && !timedOut && !hasLoaded) setFailed(true);
        });
      } catch {
        if (!cancelled && !timedOut) setFailed(true);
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
          className="font-semibold text-stone-900 underline underline-offset-4"
        >
          {directionsLabel} ↗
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
        className="inline-flex items-center justify-end gap-1 border-t border-stone-200 bg-white px-3 py-2 text-sm font-semibold text-stone-800 transition hover:text-black"
      >
        {directionsLabel} ↗
      </a>
    </div>
  );
}
