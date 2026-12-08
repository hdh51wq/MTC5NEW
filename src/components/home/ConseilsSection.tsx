"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Link } from "@/lib/i18n/routing";
import {
  CASCADE_BACKDROP_VARIANTS,
  CASCADE_ITEM_VARIANTS,
  CASCADE_PANEL_VARIANTS,
  CASCADE_TRANSITION,
} from "@/lib/motion";
import { lockBodyScroll } from "@/lib/scrollLock";

type Tip = {
  id: string;
  category: string;
  image: string;
  title: string;
  excerpt: string;
  body: string[];
};

type FaqItem = { q: string; a: string };
type FaqGroup = { label: string; items: FaqItem[] };

export default function ConseilsSection({ isActive }: { isActive: boolean }) {
  const t = useTranslations("conseils");
  const tips = t.raw("tips") as Tip[];
  const faqGroups = t.raw("faqGroups") as FaqGroup[];
  const [openTip, setOpenTip] = useState<Tip | null>(null);
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  // Lock the panel scroll while the article dialog is open
  // (ref-counted with the homepage/popup locks).
  useEffect(() => {
    if (!openTip) return;
    return lockBodyScroll();
  }, [openTip]);

  // Close the article with Escape.
  useEffect(() => {
    if (!openTip) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenTip(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openTip]);

  return (
    <div
      className={`w-full bg-white text-brand-dark transition-opacity duration-500 ${
        isActive ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-24 sm:px-8 md:pt-28">
        {/* ---------- Conseils et astuces ---------- */}
        <div className="text-center">
          <h2 className="font-display text-4xl uppercase leading-tight tracking-wide md:text-5xl">
            {t("title")}
          </h2>
          <div className="mx-auto mt-4 h-px w-16 bg-brand-orange" />
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-brand-dark/70 md:text-base">
            {t("subtitle")}
          </p>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
          {tips.map((tip) => (
            <article
              key={tip.id}
              className="group cursor-pointer"
              onClick={() => setOpenTip(tip)}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-brand-dark/5">
                <Image
                  src={tip.image}
                  alt={tip.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-brand-orange">
                {tip.category}
              </p>
              <h3 className="mt-2 font-display text-2xl leading-snug">
                {tip.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-brand-dark/70">
                {tip.excerpt}
              </p>
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide">
                {t("readArticle")}
                <span className="text-brand-orange transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </span>
            </article>
          ))}
        </div>

        {/* ---------- Questions fréquentes ---------- */}
        <div className="mt-20 text-center md:mt-24">
          <h2 className="font-display text-4xl uppercase leading-tight tracking-wide md:text-5xl">
            {t("faqTitle")}
          </h2>
          <div className="mx-auto mt-4 h-px w-16 bg-brand-orange" />
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-brand-dark/70 md:text-base">
            {t("faqSubtitle")}
          </p>
        </div>

        <div className="mx-auto mt-10 max-w-3xl">
          {faqGroups.map((group) => (
            <div key={group.label}>
              <p className="mt-10 text-xs font-bold uppercase tracking-[0.2em] text-brand-orange first:mt-0">
                {group.label}
              </p>
              {group.items.map((item) => {
                const key = `${group.label}:${item.q}`;
                const open = openFaq === key;
                return (
                  <div key={key} className="border-b border-brand-dark/10">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : key)}
                      aria-expanded={open}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left"
                    >
                      <span
                        className={`font-display text-lg leading-snug md:text-xl ${
                          open ? "text-brand-orange" : ""
                        }`}
                      >
                        {item.q}
                      </span>
                      <span
                        className={`shrink-0 text-2xl font-light leading-none text-brand-orange transition-transform duration-300 ${
                          open ? "rotate-45" : ""
                        }`}
                      >
                        +
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.3, ease: "easeInOut" }}
                          className="overflow-hidden"
                        >
                          <p className="pb-6 text-sm leading-relaxed text-brand-dark/70 md:text-base">
                            {item.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* ---------- Article dialog ---------- */}
      <AnimatePresence>
        {openTip && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={openTip.title}
            className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.button
              type="button"
              aria-label={t("backToTips")}
              onClick={() => setOpenTip(null)}
              className="absolute inset-0 cursor-pointer bg-black/60"
              variants={CASCADE_BACKDROP_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="hidden"
            />
            <motion.div
              variants={CASCADE_PANEL_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="hidden"
              transition={CASCADE_TRANSITION}
              className="relative max-h-[85dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden">
                <Image
                  src={openTip.image}
                  alt={openTip.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 672px"
                  className="object-cover"
                />
                <button
                  type="button"
                  onClick={() => setOpenTip(null)}
                  aria-label={t("backToTips")}
                  className="absolute right-4 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white text-xl leading-none text-brand-dark shadow-md transition-colors hover:text-brand-orange"
                >
                  ×
                </button>
              </div>
              <motion.div
                variants={CASCADE_ITEM_VARIANTS}
                className="p-6 sm:p-10"
              >
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-orange">
                  {openTip.category}
                </p>
                <h3 className="mt-2 font-display text-3xl leading-snug">
                  {openTip.title}
                </h3>
                {openTip.body.map((paragraph, i) => (
                  <p
                    key={i}
                    className="mt-4 text-sm leading-relaxed text-brand-dark/75 md:text-base"
                  >
                    {paragraph}
                  </p>
                ))}
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href="/devis"
                    className="inline-flex items-center justify-center rounded-full bg-brand-dark px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-orange"
                  >
                    {t("getQuote")}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setOpenTip(null)}
                    className="inline-flex cursor-pointer items-center justify-center rounded-full border border-brand-dark/20 px-6 py-3 text-sm font-semibold transition-colors hover:border-brand-orange hover:text-brand-orange"
                  >
                    {t("backToTips")}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
