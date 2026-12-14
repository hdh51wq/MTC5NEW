"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useTranslations, useLocale } from "next-intl";
import { finitions } from "@/data/finitions";
import type { Finition } from "@/data/finitions";
import type { Locale } from "@/types/content";
import { localized } from "@/types/content";
import ModalPortal from "@/components/common/ModalPortal";
import CatalogueImageCarousel from "./CatalogueImageCarousel";
import { lockBodyScroll } from "@/lib/scrollLock";
import { CATALOGUE_FADE_TRANSITION, CATALOGUE_FADE_VARIANTS, CASCADE_GROUP_VARIANTS, CASCADE_ITEM_VARIANTS, CASCADE_PANEL_VARIANTS, CASCADE_TRANSITION } from "@/lib/motion";

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

// Same card as the Projects / Usine popups (2026-12-10, user request):
// one photo shown, arrows/dots to flip through the finish's other
// photos once expanded, click to expand. Card shows only the finish
// name below the photo — no category pill, no description. Two
// arrow buttons sit on the photo when collapsed (2026-12-10, user
// request) — previous/next, mid-height left and right, cycling the
// photo without expanding the card.
const FinitionsCard = memo(function FinitionsCard({
  finition,
  expanded,
  onToggle,
}: {
  finition: Finition;
  expanded: boolean;
  onToggle: (id: string) => void;
}) {
  const locale = useLocale() as Locale;
  const tb = useTranslations("boutique");
  const title = localized(finition.name, locale);
  const handleToggle = useCallback(() => onToggle(finition.id), [onToggle, finition.id]);
  // Photo shown on the card (2026-12-10, user request): the arrow
  // button below cycles it without expanding the card. The index
  // lives here and drives the carousel in controlled mode, so the
  // card keeps the photo the user picked — the carousel's own
  // arrows (expanded) update the same index.
  const [photoIndex, setPhotoIndex] = useState(0);
  const hasMultiple = finition.images.length > 1;
  const prevPhoto = useCallback(() => {
    setPhotoIndex((value) => (value - 1 + finition.images.length) % finition.images.length);
  }, [finition.images.length]);
  const nextPhoto = useCallback(() => {
    setPhotoIndex((value) => (value + 1) % finition.images.length);
  }, [finition.images.length]);

  return (
    <motion.article
      data-finitions-card={finition.id}
      style={{ borderRadius: 16 }}
      className={`relative overflow-hidden bg-white ${expanded ? "z-10 md:col-span-2 lg:col-span-2" : "cursor-pointer"}`}
      onClick={() => { if (!expanded) handleToggle(); }}
    >
      <div className="relative">
        <CatalogueImageCarousel images={finition.images} alt={title} expanded={expanded} onToggle={handleToggle} index={photoIndex} onIndexChange={setPhotoIndex} collapsedAspect="aspect-square" expandedAspect="aspect-square" />
        {!expanded && hasMultiple ? (
          <>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); prevPhoto(); }}
              className="absolute left-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-brand-dark shadow-sm transition-colors hover:bg-brand-orange hover:text-white active:bg-brand-orange active:text-white focus:outline-none focus:ring-2 focus:ring-brand-orange/60"
              aria-label={tb("finitionsPreviousPhoto")}
            >
              <ChevronLeftIcon />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); nextPhoto(); }}
              className="absolute right-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-brand-dark shadow-sm transition-colors hover:bg-brand-orange hover:text-white active:bg-brand-orange active:text-white focus:outline-none focus:ring-2 focus:ring-brand-orange/60"
              aria-label={tb("finitionsNextPhoto")}
            >
              <ChevronRightIcon />
            </button>
          </>
        ) : null}
      </div>
      <div className={`p-4 ${expanded ? "md:p-6" : ""}`}>
        <h3 className={`font-display font-bold text-brand-dark ${expanded ? "mb-3 text-xl md:text-2xl" : "mb-1 text-base md:text-lg"}`}>{title}</h3>
      </div>
      {expanded ? <button type="button" onClick={(e) => { e.stopPropagation(); handleToggle(); }} className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full border border-white/70 bg-white/90 text-brand-dark shadow-sm transition-colors hover:bg-brand-orange hover:text-white active:bg-brand-orange active:text-white focus:outline-none focus:ring-2 focus:ring-brand-orange/60" aria-label="Collapse"><CloseIcon /></button> : null}
    </motion.article>
  );
});

// "Les Finitions" popup (2026-12-10, user request): same shell and same
// cards as the Projects / Usine popups — title + photo cards, just it.
export default function FinitionsPopup({
  open,
  onClose,
  onBack,
}: {
  open: boolean;
  onClose: () => void;
  // When the popup was opened from the chooser, going back returns to
  // the chooser instead of closing — same pattern as the Collection
  // popup's onBack.
  onBack?: () => void;
}) {
  const tb = useTranslations("boutique");
  const t = useTranslations("projets");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!expandedId) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    const frame = window.requestAnimationFrame(() => {
      const card = Array.from(
        container.querySelectorAll<HTMLElement>("[data-finitions-card]"),
      ).find((item) => item.dataset.finitionsCard === expandedId);
      if (!card) return;

      const containerRect = container.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      const targetScrollTop =
        container.scrollTop +
        cardRect.top -
        containerRect.top +
        cardRect.height / 2 -
        container.clientHeight / 2;

      container.scrollTo({
        top: Math.max(
          0,
          Math.min(targetScrollTop, container.scrollHeight - container.clientHeight),
        ),
        behavior: "smooth",
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [expandedId]);

  const toggleExpanded = useCallback((id: string) => {
    setExpandedId((previous) => (previous === id ? null : id));
  }, []);

  const handleClose = useCallback(() => {
    setExpandedId(null);
    onClose();
  }, [onClose]);

  // Retour steps back: if a card is open it collapses back to the list;
  // if none is open it goes back to the chooser (or closes the popup).
  const handleBack = useCallback(() => {
    if (expandedId) {
      setExpandedId(null);
      return;
    }
    if (onBack) {
      onBack();
      return;
    }
    handleClose();
  }, [expandedId, onBack, handleClose]);

  useEffect(() => {
    if (!open) {
      setExpandedId(null);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };

    document.addEventListener("keydown", onKeyDown);
    const unlockScroll = lockBodyScroll();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      unlockScroll();
    };
  }, [open, handleClose]);

  return (
    <ModalPortal>
      <MotionConfig reducedMotion="user">
      <AnimatePresence initial={false}>
        {open ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="finitions-popup-title"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm md:p-6"
          initial="hidden"
          animate="visible"
          exit="exit"
          variants={CATALOGUE_FADE_VARIANTS}
          transition={CATALOGUE_FADE_TRANSITION}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <motion.div
            className="relative flex max-h-[92vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-brand-light shadow-xl md:rounded-3xl"
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={CASCADE_PANEL_VARIANTS}
            transition={CASCADE_TRANSITION}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleBack}
              className="absolute left-4 top-4 z-30 inline-flex h-11 items-center gap-2 rounded-full border border-brand-dark/10 bg-white/90 px-4 font-sans text-sm font-semibold text-brand-dark shadow-sm transition-all duration-300 hover:bg-brand-orange hover:text-white active:bg-brand-orange active:text-white focus:outline-none focus:ring-2 focus:ring-brand-orange/50 md:left-6 md:top-6"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <polyline points="15 18 9 12 15 6" />
              </svg>
              {t("back")}
            </button>

            <motion.div
              ref={scrollContainerRef}
              variants={CASCADE_GROUP_VARIANTS}
              className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-8 md:py-6"
            >
              <motion.header variants={CASCADE_ITEM_VARIANTS} className="mb-5 border-b border-black/5 px-12 pb-5 text-center md:mb-6 md:px-6 md:pb-6">
                <h2
                  id="finitions-popup-title"
                  className="font-display text-2xl font-bold text-brand-dark md:text-4xl"
                >
                  {tb("chooserFinitionsTitle")}
                </h2>
                <p className="mt-2 font-serif text-sm text-text-muted md:text-base">
                  {tb("chooserFinitionsText")}
                </p>
              </motion.header>

              <motion.div variants={CASCADE_ITEM_VARIANTS} className="grid auto-rows-auto grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3 lg:gap-6">
                {finitions.map((finition) => (
                  <FinitionsCard
                    key={finition.id}
                    finition={finition}
                    expanded={expandedId === finition.id}
                    onToggle={toggleExpanded}
                  />
                ))}
              </motion.div>
            </motion.div>
          </motion.div>
        </motion.div>
        ) : null}
      </AnimatePresence>
      </MotionConfig>
    </ModalPortal>
  );
}
