"use client";

import { createElement, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { CASCADE_BACKDROP_VARIANTS, CASCADE_ITEM_VARIANTS, CASCADE_PANEL_VARIANTS, CASCADE_TRANSITION } from "@/lib/motion";
import { TABLE_AR_SLUGS, tableARUrls } from "@/lib/configurator/sideTableAR";
import { generateSideTableARModel } from "@/lib/configurator/sideTableARGenerate";
import type { SideTable3DId } from "@/components/configurator/SideTableShowroom";

/**
 * AR ("Voir chez vous") for the side tables — user request 2026-11-30,
 * same pattern as the sinks (SinkAR, 2026-11-29).
 * The model files are pre-generated per stone (.glb for Android Scene
 * Viewer, .usdz for iPhone AR Quick Look) — the same free web-AR
 * pattern Dlastone uses (one file per stone, the button hands it to
 * the phone's built-in AR, no app, no paid SDK). All 8 table stones
 * have a file for each table (see TABLE_AR_SLUGS in
 * @/lib/configurator/sinkAR).
 *
 * Measurement popup (2026-11-26 pattern, tested on the user's iPhone
 * for the dining table): tapping "Voir chez vous" opens a popup where
 * the customer TYPES the size in cm (no fixed preset sizes).
 * Lystra: length x width. Kyme: diameter (one field). Simena: width
 * x depth. The height stays fixed (13 / 15 / 90 cm). Confirming
 * builds the piece at exactly that size IN THE BROWSER
 * (generateSideTableARModel — loads the table's base .glb, bakes the typed
 * size into the geometry, exports a .glb + .usdz as blob URLs) and
 * opens the camera at that size, LOCKED with ar-scale="fixed", so
 * the customer cannot pinch-resize it. The size on the page is
 * therefore always the true size in their room.
 *
 * How the camera opens (v6, proven 2026-11-25): Google's
 * <model-viewer>. A VISIBLE model-viewer element, button-sized, sits
 * at the bottom right of the 3D view; an opaque custom button fills
 * it and covers the tiny canvas behind it, so no second 3D model is
 * visible — the Three.js viewer underneath keeps rendering the
 * scene. The custom button opens the measurement popup (it is NOT
 * model-viewer's slotted ar-button, because the size must be typed
 * first); the popup's confirm generates the model and calls
 * activateAR() once it loads. The .usdz is the static file in
 * public/ar/tables/<table>/ (inline, Content-Length set); the .glb is
 * in Blob. The model-viewer script is loaded from the CDN on mount;
 * the element upgrades once it arrives and then loads the model.
 */

const MODEL_VIEWER_SRC =
  "https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js";

type SideTableARConfig = {
  /** Popup fields: "lw" = length x width, "d" = diameter. */
  fields: "lw" | "d";
  defaultA: number;
  defaultB: number;
  minA: number;
  maxA: number;
  minB: number;
  maxB: number;
  titleKey:
    | "arPopupTitleHerakleia"
    | "arPopupTitleKnidos"
    | "arPopupTitleNysa";
  textKey:
    | "arPopupTextHerakleia"
    | "arPopupTextKnidos"
    | "arPopupTextNysa";
  preparingKey:
    | "arPreparingHerakleia"
    | "arPreparingKnidos"
    | "arPreparingNysa";
};

const TABLE_AR_CONFIG: Record<SideTable3DId, SideTableARConfig> = {
  herakleia: {
    fields: "lw",
    defaultA: 45,
    defaultB: 40,
    minA: 20,
    maxA: 100,
    minB: 20,
    maxB: 80,
    titleKey: "arPopupTitleHerakleia",
    textKey: "arPopupTextHerakleia",
    preparingKey: "arPreparingHerakleia",
  },
  knidos: {
    fields: "d",
    defaultA: 40,
    defaultB: 40,
    minA: 20,
    maxA: 80,
    minB: 20,
    maxB: 80,
    titleKey: "arPopupTitleKnidos",
    textKey: "arPopupTextKnidos",
    preparingKey: "arPreparingKnidos",
  },
  nysa: {
    fields: "lw",
    defaultA: 35,
    defaultB: 35,
    minA: 20,
    maxA: 80,
    minB: 20,
    maxB: 80,
    titleKey: "arPopupTitleNysa",
    textKey: "arPopupTextNysa",
    preparingKey: "arPreparingNysa",
  },
};

function clampSize(
  value: number,
  fallback: number,
  min: number,
  max: number,
): number {
  const v = Number.isFinite(value) && value > 0 ? value : fallback;
  return Math.min(max, Math.max(min, v));
}

export default function SideTableAR({ table, slug }: { table: SideTable3DId; slug: string }) {
  const t = useTranslations("configuratorSideTable");
  const config = TABLE_AR_CONFIG[table];
  const [isTouch, setIsTouch] = useState(false);
  const [popupOpen, setPopupOpen] = useState(false);
  const [aStr, setAStr] = useState(String(config.defaultA));
  const [bStr, setBStr] = useState(String(config.defaultB));
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  // The model-viewer's files: the base size (Blob .glb + static
  // .usdz, the v6 pair) until a size is generated, then blob URLs.
  const [modelUrls, setModelUrls] = useState(() => ({
    glb: tableARUrls(table, TABLE_AR_SLUGS.includes(slug) ? slug : TABLE_AR_SLUGS[0]).glb,
    usdz: `/ar/tables/${table}/${TABLE_AR_SLUGS.includes(slug) ? slug : TABLE_AR_SLUGS[0]}.usdz`,
  }));
  const viewerRef = useRef<HTMLElement | null>(null);
  const blobUrlsRef = useRef<{ glb: string; usdz: string } | null>(null);

  // AR is phone-only: only render on a coarse-pointer device.
  // On desktop there is no button. Load the model-viewer script
  // once (the element upgrades and loads the model when it arrives).
  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsTouch(window.matchMedia("(pointer: coarse)").matches);
    if (!window.customElements?.get("model-viewer")) {
      const s = document.createElement("script");
      s.type = "module";
      s.src = MODEL_VIEWER_SRC;
      document.head.appendChild(s);
    }
    return () => {
      if (blobUrlsRef.current) {
        URL.revokeObjectURL(blobUrlsRef.current.glb);
        URL.revokeObjectURL(blobUrlsRef.current.usdz);
        blobUrlsRef.current = null;
      }
    };
  }, []);

  if (!isTouch) return null;

  const clampedA = clampSize(
    parseFloat(aStr),
    config.defaultA,
    config.minA,
    config.maxA,
  );
  const clampedB =
    config.fields === "d"
      ? clampedA
      : clampSize(parseFloat(bStr), config.defaultB, config.minB, config.maxB);

  async function handleConfirm() {
    const A = clampedA;
    const B = clampedB;
    setBusy(true);
    setStatus(t(config.preparingKey));
    try {
      const { glbUrl, usdzUrl } = await generateSideTableARModel(table, slug, A, B);
      if (blobUrlsRef.current) {
        URL.revokeObjectURL(blobUrlsRef.current.glb);
        URL.revokeObjectURL(blobUrlsRef.current.usdz);
      }
      blobUrlsRef.current = { glb: glbUrl, usdz: usdzUrl };
      // Attach the load listener BEFORE swapping the model, then swap.
      const viewer = viewerRef.current as unknown as {
        addEventListener: (type: string, cb: () => void) => void;
        removeEventListener: (type: string, cb: () => void) => void;
        activateAR: () => void;
      } | null;
      const loaded = new Promise<void>((resolve) => {
        if (!viewer) {
          resolve();
          return;
        }
        const onLoad = () => {
          viewer.removeEventListener("load", onLoad);
          resolve();
        };
        viewer.addEventListener("load", onLoad);
        setTimeout(resolve, 8000);
      });
      setModelUrls({ glb: glbUrl, usdz: usdzUrl });
      await loaded;
      setPopupOpen(false);
      setBusy(false);
      setStatus("");
      if (viewer) viewer.activateAR();
    } catch (err) {
      console.error(err);
      setBusy(false);
      setStatus(t("arGenerateError"));
    }
  }

  return (
    <>
      <div className="pointer-events-auto absolute bottom-4 right-4 z-10 h-11 w-48 origin-bottom-right scale-90">
        {/* model-viewer as a React element (createElement avoids the JSX
            intrinsic-element type issue for the custom element). It is
            button-sized and visible (a hidden model-viewer never loads);
            the opaque button below covers its canvas. "ar" must be
            present as an attribute; React sets a boolean true as a
            present attribute on a custom element. */}
        {createElement("model-viewer", {
          ref: (el: HTMLElement | null) => {
            viewerRef.current = el;
          },
          src: modelUrls.glb,
          "ios-src": modelUrls.usdz,
          ar: true,
          "ar-modes": "webxr scene-viewer quick-look",
          "ar-scale": "fixed",
          className: "h-full w-full",
        })}
        <button
          type="button"
          onClick={() => {
            setStatus("");
            setPopupOpen(true);
          }}
          aria-label={t("viewInAR")}
          className="absolute inset-0 flex items-center justify-center whitespace-nowrap rounded-full bg-black px-5 text-sm font-semibold text-white shadow-lg transition hover:bg-neutral-800"
        >
          {t("viewInAR")}
        </button>
      </div>
      <AnimatePresence initial={false}>
        {popupOpen ? (
          <motion.div
            className="absolute inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/55 p-3 backdrop-blur-sm"
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={CASCADE_BACKDROP_VARIANTS}
            transition={CASCADE_TRANSITION}
          >
            <motion.div
              className="max-h-full w-full max-w-[300px] overflow-y-auto rounded-xl bg-white px-4 pb-4 pt-4 shadow-2xl"
              initial="hidden"
              animate="visible"
              exit="exit"
              variants={CASCADE_PANEL_VARIANTS}
              transition={CASCADE_TRANSITION}
              role="dialog"
              aria-modal="true"
              aria-labelledby="ar-size-title"
            >
            <motion.h2
              variants={CASCADE_ITEM_VARIANTS}
              id="ar-size-title"
              className="text-base font-semibold text-neutral-900"
            >
              {t(config.titleKey)}
            </motion.h2>
            <motion.p variants={CASCADE_ITEM_VARIANTS} className="mt-1 text-[13px] leading-snug text-neutral-600">
              {t(config.textKey)}
            </motion.p>
            <motion.div variants={CASCADE_ITEM_VARIANTS} className="mt-3 rounded-lg bg-neutral-100 px-2 py-1.5 text-center text-sm font-bold text-neutral-900">
              {config.fields === "d" ? `Ø ${clampedA} cm` : `${clampedA} × ${clampedB} cm`}
            </motion.div>
            {config.fields === "d" ? (
              <motion.label variants={CASCADE_ITEM_VARIANTS} className="mt-3 block text-[13px] font-semibold text-neutral-900">
                {t("arDiameter")}
                <input
                  type="number"
                  value={aStr}
                  min={config.minA}
                  max={config.maxA}
                  inputMode="decimal"
                  onChange={(e) => setAStr(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-neutral-300 px-2.5 py-2 text-sm text-neutral-900"
                />
              </motion.label>
            ) : (
              <>
                <motion.label variants={CASCADE_ITEM_VARIANTS} className="mt-3 block text-[13px] font-semibold text-neutral-900">
                  {table === "nysa" ? t("arWidth") : t("arLength")}
                  <input
                    type="number"
                    value={aStr}
                    min={config.minA}
                    max={config.maxA}
                    inputMode="decimal"
                    onChange={(e) => setAStr(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-neutral-300 px-2.5 py-2 text-sm text-neutral-900"
                  />
                </motion.label>
                <motion.label variants={CASCADE_ITEM_VARIANTS} className="mt-2 block text-[13px] font-semibold text-neutral-900">
                  {table === "nysa" ? t("arDepth") : t("arWidth")}
                  <input
                    type="number"
                    value={bStr}
                    min={config.minB}
                    max={config.maxB}
                    inputMode="decimal"
                    onChange={(e) => setBStr(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-neutral-300 px-2.5 py-2 text-sm text-neutral-900"
                  />
                </motion.label>
              </>
            )}
            {status ? (
              <p className="mt-2 text-center text-[13px] text-neutral-600">
                {status}
              </p>
            ) : null}
            <motion.div variants={CASCADE_ITEM_VARIANTS} className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setPopupOpen(false)}
                disabled={busy}
                className="flex-1 rounded-full bg-neutral-200 px-3 py-2.5 text-[13px] font-semibold text-neutral-900 disabled:opacity-50"
              >
                {t("arCancel")}
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={busy}
                className="flex-1 rounded-full bg-black px-3 py-2.5 text-[13px] font-semibold text-white disabled:opacity-50"
              >
                {busy ? t(config.preparingKey) : t("arConfirm")}
              </button>
            </motion.div>
          </motion.div>
        </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
