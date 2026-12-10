"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/lib/i18n/routing";
import GhostButton from "@/components/common/GhostButton";
import { useQuoteBasket } from "@/components/devis/QuoteBasketContext";
import { flyQuoteArrow } from "@/lib/flyQuoteArrow";
import { configuratorTableMarbles } from "@/data/configuratorTableMarbles";
import type { Locale, Product } from "@/types/content";
import { localized } from "@/types/content";
import TablesViewer from "@/components/configurator/TablesViewer";
import type { ConfiguratorFinish } from "@/components/configurator/KitchenViewer";

const REFERENCE_IMAGE = "/configurateur/furniture-reference.webp";

export default function FurnitureConfigurator({ locale }: { locale: Locale }) {
  const t = useTranslations("configurator.tool");
  const tTables = useTranslations("configuratorTables");
  const activeLocale = useLocale() as Locale;
  const displayLocale = locale ?? activeLocale;

  // Default stays Patagonia (2026-12-07): the reorder put Calacatta
  // first (catalogue order), but Patagonia was deliberately the
  // default — closest to the reference photo's dark top. Resolve by
  // slug so the order change cannot flip the default again.
  const [selected, setSelected] = useState<Product>(
    configuratorTableMarbles.find(
      (product) => product.slug === "patagonia",
    ) ?? configuratorTableMarbles[0],
  );
  const [finish, setFinish] = useState<ConfiguratorFinish>("lustre");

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

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-8 pt-24 md:px-8 md:pt-28">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold text-brand-dark md:text-4xl">
            {tTables("title")}
          </h1>
          <p className="mt-2 font-serif text-base leading-relaxed text-brand-dark/75">
            {tTables("description")}
          </p>
        </div>
        <figure className="w-32 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={REFERENCE_IMAGE}
            alt={tTables("referenceAlt")}
            className="h-24 w-full rounded-xl object-cover shadow-md"
          />
          <figcaption className="mt-1.5 text-center text-xs text-brand-dark/60">
            {tTables("referenceCaption")}
          </figcaption>
        </figure>
      </div>

      {/* One-screen tool: the viewer and every control sit side by side
          on desktop, so nothing below the fold is needed to use it. */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="relative overflow-hidden rounded-3xl bg-[#1c1a18] shadow-xl">
          <div className="h-[54dvh] min-h-[400px] w-full lg:h-[calc(100dvh-16.5rem)] lg:min-h-[440px]">
            <TablesViewer
              textureUrl={textureUrl}
              fallbackTextureUrl={selected.image}
              finish={finish}
              loadingLabel={tTables("loading")}
              unavailableLabel={tTables("webglUnavailable")}
              resetViewLabel={t("resetView")}
              viewLabels={{
                overview: t("viewOverview"),
                table: tTables("viewTable"),
                chairs: tTables("viewChairs"),
                window: t("viewWindow"),
              }}
              referenceImage={REFERENCE_IMAGE}
              referenceAlt={tTables("referenceAlt")}
            />
          </div>
          <p className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/55 px-3 py-1.5 text-xs text-white/90 backdrop-blur-sm">
            {t("dragHint")}
          </p>
          <p className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
            {localized(selected.name, displayLocale)}
          </p>
        </div>

        <aside className="flex flex-col gap-5 lg:max-h-[calc(100dvh-16.5rem)] lg:overflow-y-auto lg:pr-1">
          <div>
            <h2 className="font-display text-lg font-bold text-brand-dark">
              {t("marbleLabel")}
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {configuratorTableMarbles.map((product) => {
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
              {tTables("surfacesNote")}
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
