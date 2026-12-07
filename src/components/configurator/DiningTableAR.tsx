"use client";

import { createElement, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { CASCADE_BACKDROP_VARIANTS, CASCADE_ITEM_VARIANTS, CASCADE_PANEL_VARIANTS, CASCADE_TRANSITION } from "@/lib/motion";
import { DINING_AR_SLUGS, diningARUrls } from "@/lib/configurator/diningAR";
import { generateDiningARModel } from "@/lib/configurator/diningARGenerate";

/**
 * AR ("Voir chez vous") for the dining table — user request 2026-11-25.
 * The model files are pre-generated per stone (.glb for Android Scene
 * Viewer, .usdz for iPhone AR Quick Look) — the same free web-AR
 * pattern Dlastone uses (one file per stone, the button hands it to
 * the phone's built-in AR, no app, no paid SDK). Only the first 10
 * Marbre stones have a file (see DINING_AR_SLUGS in
 * @/lib/configurator/diningAR); for any other stone the button is
 * not shown. The AR model carries the TOP stone on the whole table
 * (top + pedestal share one texture in the file), so when the
 * pedestal has its own stone the AR still shows the top stone there.
 *
 * Measurement popup (user request 2026-11-26, tested on their
 * iPhone): tapping "Voir chez vous" opens a popup where the customer
 * TYPES the table's length and width in cm (no fixed preset sizes).
 * Confirming builds the table at exactly that size IN THE BROWSER
 * (generateDiningARModel — loads the stone's base .glb, bakes the
 * typed size into the geometry, exports a .glb + .usdz as blob URLs)
 * and opens the camera at that size, LOCKED with ar-scale="fixed",
 * so the customer cannot pinch-resize it. The size on the page is
 * therefore always the true size in their room — that is how the
 * customer keeps track of the measurement. Proven on the user's
 * iPhone 2026-11-26 (test page, Test 4): a browser-made blob .usdz
 * opens in Quick Look at the typed size, locked. (model-viewer scale
 * does NOT reach Quick Look when ios-src is set, so the size must be
 * baked into the file — here it is baked at generation time.)
 *
 * How the camera opens (2026-11-25, v6): Google's <model-viewer>,
 * exactly like the standalone test page that worked. A VISIBLE
 * model-viewer element, button-sized, sits at the bottom right of
 * the 3D view; an opaque custom button fills it and covers the tiny
 * canvas behind it, so no second 3D model is visible — the Three.js
 * viewer underneath keeps rendering the scene. The custom button
 * opens the measurement popup (it is NOT model-viewer's slotted
 * ar-button, because the size must be typed first); the popup's
 * confirm generates the model and calls activateAR() once it loads.
 * The .usdz is the static file in public/ar/dining-table/ (inline,
 * Content-Length set); the .glb is in Blob. The model-viewer script
 * is loaded from the CDN on mount; the element upgrades once it
 * arrives and then loads the model.
 *
 * Why not a plain link: five plain-link versions failed. v1/v2
 * (hidden model-viewer + activateAR / slotted button) failed
 * because a hidden model-viewer never loads its file. v3 (direct
 * Blob .usdz link, no rel="ar") showed a download prompt — Blob
 * serves the .usdz with Content-Disposition: attachment. v4 (a
 * route re-serving the Blob file inline + rel="ar") and v5 (the
 * static .usdz in public/ + rel="ar") both opened the USDZ
 * PREVIEW page instead of the camera — the user had to tap the
 * model a second time. A plain rel="ar" anchor does not open
 * Quick Look directly here, so the camera is opened through
 * model-viewer's activateAR(), the same mechanism as the working
 * test page.
 */

const MODEL_VIEWER_SRC =
  "https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js";
const DEFAULT_LEN = 280;
const DEFAULT_WID = 110;

function clampSize(len: number, wid: number): [number, number] {
  const l = Number.isFinite(len) && len > 0 ? len : DEFAULT_LEN;
  const w = Number.isFinite(wid) && wid > 0 ? wid : DEFAULT_WID;
  return [Math.min(600, Math.max(50, l)), Math.min(300, Math.max(50, w))];
}

export default function DiningTableAR({ slug }: { slug: string }) {
  const t = useTranslations("configuratorTables");
  const [isTouch, setIsTouch] = useState(false);
  const [popupOpen, setPopupOpen] = useState(false);
  const [lenStr, setLenStr] = useState(String(DEFAULT_LEN));
  const [widStr, setWidStr] = useState(String(DEFAULT_WID));
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  // The model-viewer's files: the default 280x110 (Blob .glb + static
  // .usdz, the v6 pair) until a size is generated, then blob URLs.
  const [modelUrls, setModelUrls] = useState(() => ({
    glb: diningARUrls(slug).glb,
    usdz: `/ar/dining-table/${slug}.usdz`,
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

  if (!isTouch || !DINING_AR_SLUGS.includes(slug)) return null;

  const [clampedLen, clampedWid] = clampSize(
    parseFloat(lenStr),
    parseFloat(widStr),
  );

  async function handleConfirm() {
    const [L, W] = clampSize(parseFloat(lenStr), parseFloat(widStr));
    setBusy(true);
    setStatus(t("arPreparing"));
    try {
      const { glbUrl, usdzUrl } = await generateDiningARModel(slug, L, W);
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
              {t("arPopupTitle")}
            </motion.h2>
            <motion.p variants={CASCADE_ITEM_VARIANTS} className="mt-1 text-[13px] leading-snug text-neutral-600">
              {t("arPopupText")}
            </motion.p>
            <motion.div variants={CASCADE_ITEM_VARIANTS} className="mt-3 rounded-lg bg-neutral-100 px-2 py-1.5 text-center text-sm font-bold text-neutral-900">
              {clampedLen} × {clampedWid} cm
            </motion.div>
            <motion.label variants={CASCADE_ITEM_VARIANTS} className="mt-3 block text-[13px] font-semibold text-neutral-900">
              {t("arLength")}
              <input
                type="number"
                value={lenStr}
                min={50}
                max={600}
                inputMode="decimal"
                onChange={(e) => setLenStr(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-neutral-300 px-2.5 py-2 text-sm text-neutral-900"
              />
            </motion.label>
            <motion.label variants={CASCADE_ITEM_VARIANTS} className="mt-2 block text-[13px] font-semibold text-neutral-900">
              {t("arWidth")}
              <input
                type="number"
                value={widStr}
                min={50}
                max={300}
                inputMode="decimal"
                onChange={(e) => setWidStr(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-neutral-300 px-2.5 py-2 text-sm text-neutral-900"
              />
            </motion.label>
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
                {busy ? t("arPreparing") : t("arConfirm")}
              </button>
            </motion.div>
          </motion.div>
        </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
