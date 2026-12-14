"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import FadeInSection from "@/components/common/FadeInSection";
import { TextEffect } from "@/components/core/text-effect";
import GhostButton from "@/components/common/GhostButton";
import ModalPortal from "@/components/common/ModalPortal";
import { CASCADE_BACKDROP_VARIANTS, CASCADE_ITEM_VARIANTS, CASCADE_PANEL_VARIANTS, CASCADE_TRANSITION } from "@/lib/motion";
import { siteConfig } from "@/data/siteConfig";
import ProductsCataloguePopup from "./ProductsCataloguePopup";
import FinitionsPopup from "./FinitionsPopup";
import { OPEN_CATALOGUE_SESSION_KEY } from "@/components/devis/QuoteBasketContext";
import type { Locale } from "@/types/content";

interface ProductsPreviewProps {
  isActive?: boolean;
}

export default function ProductsPreview({ isActive = true }: ProductsPreviewProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations("products");
  const tb = useTranslations("boutique");
  const [catalogueOpen, setCatalogueOpen] = useState(false);
  const [chooserOpen, setChooserOpen] = useState(false);
  // True when the catalogue was opened from the chooser — then its
  // "Retour" button goes back to the chooser instead of just closing.
  const [catalogueFromChooser, setCatalogueFromChooser] = useState(false);
  // Same pattern for the finitions popup (2026-12-10).
  const [finitionsOpen, setFinitionsOpen] = useState(false);
  const [finitionsFromChooser, setFinitionsFromChooser] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const bgUrl = siteConfig.assets.productsSectionBackground;

  useEffect(() => {
    if (window.sessionStorage.getItem(OPEN_CATALOGUE_SESSION_KEY) !== "1") return;
    window.sessionStorage.removeItem(OPEN_CATALOGUE_SESSION_KEY);
    setCatalogueFromChooser(false);
    setCatalogueOpen(true);
  }, []);

  // Hero "Parcourir la collection" button (2026-11-29): the hero lives in
  // another panel, so it asks for the chooser through a window event.
  useEffect(() => {
    const openChooser = () => setChooserOpen(true);
    window.addEventListener("mtc-open-collection", openChooser);
    return () => window.removeEventListener("mtc-open-collection", openChooser);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { clientX, clientY, currentTarget } = e;
    const rect = currentTarget.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width - 0.5;
    const y = (clientY - rect.top) / rect.height - 0.5;
    setMousePos({ x, y });
  };

  return (
    <>
      <div
        onMouseMove={handleMouseMove}
        className="relative flex h-full min-h-[100dvh] w-full items-center justify-center overflow-hidden px-4 py-8 text-center max-md:bg-[#141210]"
      >
        {/* Parallax Background with Mouse Tracking & Subtle Scaling */}
        {/* Mobile blurred fill (user 2026-12-13) */}
        <div className="absolute inset-0 hidden overflow-hidden max-md:block" aria-hidden>
          <Image src={bgUrl} alt="" fill className="scale-110 object-cover blur-2xl brightness-[0.55]" sizes="100vw" quality={40} />
        </div>
        <motion.div
          className="absolute inset-0 max-md:inset-x-0 max-md:top-[calc(50%-62.5vw)] max-md:bottom-auto max-md:aspect-[4/5] max-md:h-auto"
          animate={{
            x: mousePos.x * -25,
            y: mousePos.y * -25,
            scale: isActive ? 1.06 : 1,
          }}
          transition={{
            x: { type: "spring", stiffness: 100, damping: 20 },
            y: { type: "spring", stiffness: 100, damping: 20 },
            scale: { duration: 1.2, ease: "easeOut" },
          }}
          aria-hidden
        >
          <Image
            src={bgUrl}
            alt=""
            fill
            className="object-cover max-md:object-[55%_55%]"
            sizes="(max-width: 767px) 100vw, 100vw"
            quality={75}
          />
        </motion.div>

        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(135deg, rgba(0, 0, 0, 0.72) 0%, rgba(0, 0, 0, 0.52) 50%, rgba(0, 0, 0, 0.72) 100%)",
          }}
          aria-hidden
        />

        <div className="relative z-10 mx-auto max-w-5xl px-4 max-md:pr-12 lg:px-8">
          <FadeInSection trigger={isActive} delay={0.1}>
            <TextEffect
              per="word"
              as="h2"
              preset="slide"
              trigger={isActive}
              className="mb-6 font-display text-4xl font-bold text-white max-md:text-3xl max-[480px]:text-2xl sm:text-5xl"
              style={{ textShadow: "0 4px 6px rgba(0, 0, 0, 0.3)" }}
            >
              {t("title")}
            </TextEffect>
          </FadeInSection>

          <FadeInSection trigger={isActive} delay={0.25}>
            <p
              className="mx-auto mb-8 max-w-3xl text-base sm:text-lg leading-relaxed text-white/90 md:mb-10"
              style={{ textShadow: "0 2px 4px rgba(0, 0, 0, 0.3)" }}
            >
              {t("description")}
            </p>
          </FadeInSection>

          <FadeInSection trigger={isActive} delay={0.4}>
            <div className="inline-block">
              <GhostButton
                variant="orangeWhite"
                size="lg"
                onClick={() => setChooserOpen(true)}
              >
                {t("viewAll")}
              </GhostButton>
            </div>
          </FadeInSection>
        </div>
      </div>

      {/* Chooser popup (2026-11-26, restyled 2026-11-28): "Explorer les
          produits" offers two ways in — the Boutique and Notre Collection.
          The Collection door was restored 2026-12-08 when the Couleurs
          homepage section was removed (it had gone Boutique-only with
          ?v=127). Same big shell as the Notre Collection popup (max-w-7xl,
          max-h-[92vh], bg-black/80 backdrop, round close button, centred
          header) and each side's image is the FULL background of its
          panel, with the text and button overlaid on it. */}
      <ModalPortal>
        <AnimatePresence initial={false}>
          {chooserOpen && (
            <motion.div
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm md:p-6"
              initial="hidden"
              animate="visible"
              exit="exit"
              variants={CASCADE_BACKDROP_VARIANTS}
              transition={CASCADE_TRANSITION}
              onClick={() => setChooserOpen(false)}
              role="dialog"
              aria-modal="true"
              aria-label={tb("chooserTitle")}
            >
              <motion.div
                className="relative flex h-[92vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-brand-light shadow-xl md:rounded-3xl"
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={CASCADE_PANEL_VARIANTS}
                transition={CASCADE_TRANSITION}
                onClick={(e) => e.stopPropagation()}
              >
              <button
                type="button"
                onClick={() => setChooserOpen(false)}
                aria-label="Fermer"
                className="absolute right-4 top-4 z-30 flex size-11 items-center justify-center rounded-full border border-brand-dark/10 bg-white/90 text-brand-dark shadow-sm transition-colors hover:bg-brand-orange hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-orange/50 md:right-6 md:top-6"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>

              <motion.header variants={CASCADE_ITEM_VARIANTS} className="mb-5 border-b border-black/5 px-12 pb-5 pt-6 text-center md:mb-6 md:px-6 md:pb-6">
                <h2 className="font-display text-3xl font-bold text-stone-900 md:text-4xl">
                  {tb("chooserTitle")}
                </h2>
                <p className="mt-2 font-serif text-base text-stone-500">
                  {tb("chooserSubtitle")}
                </p>
              </motion.header>

              <motion.div variants={CASCADE_ITEM_VARIANTS} className="grid min-h-0 w-full flex-1 gap-4 overflow-y-auto px-4 pb-6 auto-rows-[50%] sm:grid-cols-2 sm:grid-rows-[100%_100%] md:px-6 md:pb-8">
                {/* Notre Collection — Noir Portoro (user's pick) is the panel's
                    full background; the text and button sit on top of it. */}
                <button
                  type="button"
                  onClick={() => {
                    setChooserOpen(false);
                    setCatalogueFromChooser(true);
                    setCatalogueOpen(true);
                  }}
                  className="group relative block overflow-hidden rounded-2xl text-left"
                >
                  <Image
                    src="/materiaux/marbre/marbre-noir-portoro.webp"
                    alt=""
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, 560px"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.45) 40%, rgba(0,0,0,0.08) 62%, rgba(0,0,0,0.38) 100%)",
                    }}
                    aria-hidden
                  />
                  <div className="absolute inset-x-0 top-0 p-6 md:p-8">
                    <h3 className="font-script text-[3.74038236rem] font-bold text-white md:text-[4.67589395rem]">
                      {tb("chooserCollectionTitle")}
                    </h3>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                    <p className="max-w-md text-sm leading-relaxed text-white/90 md:text-base">
                      {tb("chooserCollectionText")}
                    </p>
                    <span className="mt-5 inline-block bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-stone-900 transition group-hover:bg-brand-orange group-hover:text-white">
                      {tb("chooserCollectionButton")}
                    </span>
                  </div>
                </button>

                {/* Les Finitions (2026-12-10, user request) — third door
                    after La Collection, same layout; the second Sablé
                    photo (sable-4) is the panel's full background
                    (user, 2026-12-10). Opens the finitions popup
                    (title + photos only). */}
                <button
                  type="button"
                  onClick={() => {
                    setChooserOpen(false);
                    setFinitionsFromChooser(true);
                    setFinitionsOpen(true);
                  }}
                  className="group relative block overflow-hidden rounded-2xl text-left"
                >
                  <Image
                    src="/finitions/sable-4.webp"
                    alt=""
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, 560px"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.45) 40%, rgba(0,0,0,0.08) 62%, rgba(0,0,0,0.38) 100%)",
                    }}
                    aria-hidden
                  />
                  <div className="absolute inset-x-0 top-0 p-6 md:p-8">
                    <h3 className="font-script text-[3.74038236rem] font-bold text-white md:text-[4.67589395rem]">
                      {tb("chooserFinitionsTitle")}
                    </h3>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                    <p className="max-w-md text-sm leading-relaxed text-white/90 md:text-base">
                      {tb("chooserFinitionsText")}
                    </p>
                    <span className="mt-5 inline-block bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-stone-900 transition group-hover:bg-brand-orange group-hover:text-white">
                      {tb("chooserFinitionsButton")}
                    </span>
                  </div>
                </button>

                {/* Texture murale (2026-12-10, user request) — fourth
                    door after Les Finitions, same layout; links to the
                    wall-texture collection page (Fired Earth style).
                    Online Unsplash placeholder photo until the user
                    sends the real product photos. */}
                <Link
                  href={`/${locale}/textures-murales`}
                  className="group relative block overflow-hidden rounded-2xl"
                >
                  <Image
                    src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1200&q=80&auto=format&fit=crop"
                    alt=""
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, 560px"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.45) 40%, rgba(0,0,0,0.08) 62%, rgba(0,0,0,0.38) 100%)",
                    }}
                    aria-hidden
                  />
                  <div className="absolute inset-x-0 top-0 p-6 md:p-8">
                    <h3 className="font-script text-[3.74038236rem] font-bold text-white md:text-[4.67589395rem]">
                      {tb("chooserWallTextureTitle")}
                    </h3>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                    <p className="max-w-md text-sm leading-relaxed text-white/90 md:text-base">
                      {tb("chooserWallTextureText")}
                    </p>
                    <span className="mt-5 inline-block bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-stone-900 transition group-hover:bg-brand-orange group-hover:text-white">
                      {tb("chooserWallTextureButton")}
                    </span>
                  </div>
                </Link>

                {/* Quelques créations — the user's travertine
                    coffee-table photo (Nicaea on the new background)
                    is the panel's full background
                    (user, 2026-12-10). */}
                <Link
                  href={`/${locale}/boutique`}
                  className="group relative block overflow-hidden rounded-2xl"
                >
                  <Image
                    src="/boutique/quelques-creations.webp"
                    alt=""
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, 560px"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.45) 40%, rgba(0,0,0,0.08) 62%, rgba(0,0,0,0.38) 100%)",
                    }}
                    aria-hidden
                  />
                  <div className="absolute inset-x-0 top-0 p-6 md:p-8">
                    <h3 className="font-script text-[3.74038236rem] font-bold text-white md:text-[4.67589395rem]">
                      {tb("chooserShopTitle")}
                    </h3>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                    <p className="max-w-md text-sm leading-relaxed text-white/90 md:text-base">
                      {tb("chooserShopText")}
                    </p>
                    <span className="mt-5 inline-block bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-stone-900 transition group-hover:bg-brand-orange group-hover:text-white">
                      {tb("chooserShopButton")}
                    </span>
                  </div>
                </Link>
              </motion.div>
            </motion.div>
          </motion.div>
          )}
        </AnimatePresence>
        </ModalPortal>

      <ProductsCataloguePopup
        open={catalogueOpen}
        onClose={() => {
          setCatalogueOpen(false);
          setCatalogueFromChooser(false);
        }}
        onBack={
          catalogueFromChooser
            ? () => {
                setCatalogueOpen(false);
                setCatalogueFromChooser(false);
                setChooserOpen(true);
              }
            : undefined
        }
      />

      <FinitionsPopup
        open={finitionsOpen}
        onClose={() => {
          setFinitionsOpen(false);
          setFinitionsFromChooser(false);
        }}
        onBack={
          finitionsFromChooser
            ? () => {
                setFinitionsOpen(false);
                setFinitionsFromChooser(false);
                setChooserOpen(true);
              }
            : undefined
        }
      />
    </>
  );
}
