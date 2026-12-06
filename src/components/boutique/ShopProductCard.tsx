"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { configuratorMarbles } from "@/data/configuratorMarbles";
import {
  BOUTIQUE_SWATCH_SLUGS,
  type BoutiqueProduct,
} from "@/data/boutiqueProducts";
import type { Locale } from "@/types/content";
import { localized } from "@/types/content";

// Stone name + texture thumbnail for the swatches, from the catalogue.
const SWATCH_STONES = BOUTIQUE_SWATCH_SLUGS.map((slug) => {
  const p = configuratorMarbles.find((m) => m.slug === slug);
  return {
    slug,
    name: p ? localized(p.name, "fr" as Locale) : slug,
    thumb: p ? p.image : "",
  };
}).filter((s) => s.thumb);

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

/**
 * One shop card (Dlastone style): a square photo of the finished piece
 * with the selected stone composited over it, the name in bold caps,
 * "Sur devis" (no prices are published yet), the category, and a row
 * of round stone swatches. Clicking a swatch re-composites the photo
 * with that stone's marble layer (same Blob layers the configurator
 * uses). Clicking the photo opens the piece's configurator.
 */
export default function ShopProductCard({ product }: { product: BoutiqueProduct }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("boutique");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [slug, setSlug] = useState(product.defaultSlug);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const name = locale === "fr" ? product.nameFr : product.nameEn;

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setFailed(false);

    const draw = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      try {
        const [base, layer] = await Promise.all([
          loadImage(product.baseImage),
          // A missing layer (e.g. a stone with no layer for this scene)
          // falls back to the bare photo instead of breaking the card.
          loadImage(product.layerUrl(slug)).catch(() => null),
        ]);
        if (cancelled) return;
        // Square canvas (Dlastone cards are square). Draw the base with
        // cover, then the layer stretched to the same box — the layer
        // aligns with the base photo, so cover-then-stretch keeps them
        // registered.
        const size = canvas.width;
        const scale = Math.max(size / base.width, size / base.height);
        const w = base.width * scale;
        const h = base.height * scale;
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(base, (size - w) / 2, (size - h) / 2, w, h);
        if (layer) {
          ctx.drawImage(layer, (size - w) / 2, (size - h) / 2, w, h);
        }
        setReady(true);
      } catch {
        if (!cancelled) setFailed(true);
      }
    };

    draw();
    return () => {
      cancelled = true;
    };
  }, [product, slug]);

  const selectedStone = SWATCH_STONES.find((s) => s.slug === slug);
  // The configurator link — absent for products that have none yet
  // (Gordion: Boutique only until the 3D model exists).
  const configuratorHref = product.configuratorHref?.(locale);

  const photoInner = (
    <>
      <canvas
        ref={canvasRef}
        width={1080}
        height={1080}
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          ready ? "opacity-100" : "opacity-0"
        }`}
      />
      {!ready && !failed && (
        <span className="absolute inset-0 flex items-center justify-center text-sm text-stone-500">
          {t("loading")}
        </span>
      )}
      {failed && (
        <span className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-stone-500">
          {t("photoUnavailable")}
        </span>
      )}
      {/* Hover: "Configurer" pill over the photo (Dlastone: "Choose options").
          Only when the product has a configurator to open. */}
      {configuratorHref ? (
        <span className="absolute inset-x-0 bottom-4 flex justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <span className="bg-black/85 px-5 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-white">
            {t("configure")}
          </span>
        </span>
      ) : null}
    </>
  );

  return (
    <article className="group">
      {/* Square photo — the composited canvas, linking to the configurator
          when the product has one. */}
      {configuratorHref ? (
        <Link
          href={configuratorHref}
          className="relative block aspect-square w-full overflow-hidden bg-[#f3efe9]"
          aria-label={name}
        >
          {photoInner}
        </Link>
      ) : (
        <div
          className="relative block aspect-square w-full overflow-hidden bg-[#f3efe9]"
          aria-label={name}
        >
          {photoInner}
        </div>
      )}

      {/* Name, price, category. */}
      <div className="pt-4 text-left">
        <h3 className="text-sm font-bold uppercase tracking-wide text-stone-900">
          {name}
        </h3>
        <p className="mt-1 text-sm text-stone-500">{t("onQuote")}</p>
        <p className="mt-0.5 text-[11px] uppercase tracking-[0.18em] text-stone-400">
          {t(`category_${product.category}`)}
        </p>
      </div>

      {/* Stone swatches — click to re-render the photo in that stone. */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {SWATCH_STONES.map((s) => (
          <button
            key={s.slug}
            type="button"
            onClick={() => setSlug(s.slug)}
            title={s.name}
            aria-label={s.name}
            aria-pressed={slug === s.slug}
            className={`h-7 w-7 overflow-hidden rounded-full ring-2 transition ${
              slug === s.slug
                ? "ring-stone-900 ring-offset-2"
                : "ring-stone-200 hover:ring-stone-400"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.thumb} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
        <span className="ml-1 text-xs text-stone-500">
          {selectedStone ? selectedStone.name : ""}
        </span>
      </div>
    </article>
  );
}
