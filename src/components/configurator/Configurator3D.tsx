"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/lib/i18n/routing";
import GhostButton from "@/components/common/GhostButton";
import { useQuoteBasket } from "@/components/devis/QuoteBasketContext";
import { flyQuoteArrow } from "@/lib/flyQuoteArrow";
import { configuratorMarbles } from "@/data/configuratorMarbles";
import type { Locale, Product } from "@/types/content";
import { localized } from "@/types/content";
import KitchenViewer, {
  type ConfiguratorFinish,
} from "@/components/configurator/KitchenViewer";
import PhotoKitchenViewer from "@/components/configurator/PhotoKitchenViewer";

const REFERENCE_IMAGE = "/configurateur/kitchen-reference.webp";
const NEW_REFERENCE_IMAGE =
  "/configurateur/photo-kitchen/photo-kitchen-reference.webp";

// Picker hides the 3 catalogue stones with no card home (2026-12-07):
// Dark Emperador, Khadel Gris Clair, Travertin Navona Résine
// Transparente. They stay in CONFIGURATOR_MARBLE_SLUGS (the shared
// pool) so the floor lists keep resolving them.
const HIDDEN_PICKER_SLUGS = new Set([
  "marbre-dark-emperador",
  "marbre-khadel-gris-clair",
  "travertin-navona-resine-transparente",
]);

export default function Configurator3D({ locale }: { locale: Locale }) {
  const t = useTranslations("configurator.tool");
  const tConfig = useTranslations("configurator");
  const activeLocale = useLocale() as Locale;
  const displayLocale = locale ?? activeLocale;

  // Calacatta is the default (approved first, 2026-11-09) — resolved by
  // slug, not by position, so the catalogue-order reorder of
  // CONFIGURATOR_MARBLE_SLUGS (2026-12-07) cannot flip it.
  const [selected, setSelected] = useState<Product>(
    configuratorMarbles.find(
      (product) => product.slug === "marbre-calacatta",
    ) ?? configuratorMarbles[0],
  );
  const [finish, setFinish] = useState<ConfiguratorFinish>("lustre");
  // Two kitchens side by side: the procedural "Cuisine actuelle" and
  // the new photo-based "Nouvelle cuisine" built from the user's
  // reference photos. The marble picker, finish and quote basket are
  // shared, so switching kitchens never loses the selection.
  const [kitchen, setKitchen] = useState<"current" | "new">("current");
  const isNewKitchen = kitchen === "new";
  const referenceImage = isNewKitchen ? NEW_REFERENCE_IMAGE : REFERENCE_IMAGE;
  const referenceAlt = isNewKitchen
    ? t("referenceAltNew")
    : t("referenceAlt");

  const {
    addCatalogueProduct,
    isCatalogueProductSelected,
    canAddCatalogueProduct,
  } = useQuoteBasket();

  const inQuote = isCatalogueProductSelected(selected);
  const canAdd = canAddCatalogueProduct(selected);
  // Dedicated contrast-enhanced textures for the 3D scene; the catalogue
  // photo is the fallback if one is missing.
  const textureUrl = useMemo(
    () => `/configurateur/textures/${selected.slug}.webp`,
    [selected],
  );

  const handleAdd = (event: React.MouseEvent<HTMLElement>) => {
    if (inQuote || !canAdd) return;
    addCatalogueProduct(selected);
    flyQuoteArrow(event.currentTarget);
  };

  const viewerProps = {
    textureUrl,
    fallbackTextureUrl: selected.image,
    finish,
    loadingLabel: t("loading"),
    unavailableLabel: t("webglUnavailable"),
    resetViewLabel: t("resetView"),
    viewLabels: {
      overview: t("viewOverview"),
      island: t("viewIsland"),
      worktop: t("viewWorktop"),
      window: t("viewWindow"),
    },
    referenceImage,
    referenceAlt,
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-8 pt-24 md:px-8 md:pt-28">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold text-brand-dark md:text-4xl">
            {tConfig("title")}
          </h1>
          <p className="mt-2 font-serif text-base leading-relaxed text-brand-dark/75">
            {tConfig("description")}
          </p>
        </div>
        <figure className="w-32 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={referenceImage}
            alt={referenceAlt}
            className="h-24 w-full rounded-xl object-cover shadow-md"
          />
          <figcaption className="mt-1.5 text-center text-xs text-brand-dark/60">
            {t("referenceCaption")}
          </figcaption>
        </figure>
      </div>

      {/* Kitchen switcher: the current procedural kitchen and the new
          photo-based kitchen, side by side. */}
      <div className="mt-5 flex w-fit rounded-full border border-black/10 bg-white p-1">
        {(
          [
            { value: "current", label: t("kitchenCurrent") },
            { value: "new", label: t("kitchenNew") },
          ] as const
        ).map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setKitchen(option.value)}
            aria-pressed={kitchen === option.value}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              kitchen === option.value
                ? "bg-brand-dark text-white"
                : "text-brand-dark/70 hover:text-brand-dark"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {/* One-screen tool: the viewer and every control sit side by side
          on desktop, so nothing below the fold is needed to use it. */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="relative overflow-hidden rounded-3xl bg-[#1c1a18] shadow-xl">
          <div className="h-[54dvh] min-h-[400px] w-full lg:h-[calc(100dvh-18rem)] lg:min-h-[440px]">
            {isNewKitchen ? (
              <PhotoKitchenViewer {...viewerProps} />
            ) : (
              <KitchenViewer {...viewerProps} />
            )}
          </div>
          <p className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/55 px-3 py-1.5 text-xs text-white/90 backdrop-blur-sm">
            {t("dragHint")}
          </p>
          <p className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
            {localized(selected.name, displayLocale)}
          </p>
        </div>

        <aside className="flex flex-col gap-5 lg:max-h-[calc(100dvh-18rem)] lg:overflow-y-auto lg:pr-1">
          <div>
            <h2 className="font-display text-lg font-bold text-brand-dark">
              {t("marbleLabel")}
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {configuratorMarbles
                .filter((product) => !HIDDEN_PICKER_SLUGS.has(product.slug))
                .map((product) => {
                  const active = product.slug === selected.slug;
                  return (
                    <button
                      key={product.slug}
                      type="button"
                      onClick={() => setSelected(product)}
                      aria-pressed={active}
                      className={`group overflow-hidden rounded-2xl border-2 bg-white text-left shadow-sm transition hover:shadow-md ${
                        active
                          ? "border-brand-orange"
                          : "border-black/[0.06] hover:border-brand-orange/50"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={product.image}
                        alt={localized(product.name, displayLocale)}
                        className="aspect-[16/10] w-full object-cover"
                      />
                      <span className="block px-3 py-2">
                        <span className="block truncate text-sm font-semibold text-brand-dark">
                          {localized(product.name, displayLocale)}
                        </span>
                        <span className="block text-xs text-brand-dark/60">
                          {localized(product.tag, displayLocale)}
                        </span>
                      </span>
                    </button>
                  );
                })}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-brand-dark/65">
              {t("surfacesNote")}
            </p>
          </div>

          <div>
            <h2 className="font-display text-lg font-bold text-brand-dark">
              {t("finishLabel")}
            </h2>
            <div className="mt-3 flex rounded-full border border-black/10 bg-white p-1">
              {(
                [
                  { value: "lustre", label: t("finishPolished") },
                  { value: "ponceMat", label: t("finishMatte") },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFinish(option.value)}
                  aria-pressed={finish === option.value}
                  className={`flex-1 rounded-full px-4 py-2 text-sm font-medium transition ${
                    finish === option.value
                      ? "bg-brand-dark text-white"
                      : "text-brand-dark/70 hover:text-brand-dark"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-brand-dark/65">
              {t("finishNote")}
            </p>
          </div>

          <div>
            <GhostButton
              variant="black"
              size="lg"
              fullWidth
              disabled={inQuote || !canAdd}
              fillEffect="none"
              className="lux-double-frame"
              onClick={handleAdd}
            >
              {inQuote ? t("addedToQuote") : t("addToQuote")}
            </GhostButton>
            {!canAdd && !inQuote ? (
              <p className="mt-2 text-center text-sm text-brand-dark/65">
                {t("quoteFull")}
              </p>
            ) : null}
            {inQuote ? (
              <div className="mt-2 text-center">
                <Link
                  href="/devis"
                  className="text-sm font-medium text-brand-orange underline-offset-4 hover:underline"
                >
                  {t("viewQuote")}
                </Link>
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
