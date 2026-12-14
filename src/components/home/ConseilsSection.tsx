"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Link } from "@/lib/i18n/routing";

type Tip = {
  id: string;
  category: string;
  image: string;
  image2: string;
  readingTime: string;
  title: string;
  excerpt: string;
  body: string[];
};

type FaqItem = { q: string; a: string };
type FaqGroup = { label: string; items: FaqItem[] };

// Conseils and FAQ used to share one panel (2026-12-08). Split into two
// panels 2026-12-10 (user request): "Nos conseils et astuces" alone in
// its own panel, "Questions fréquentes" alone in the next one.
export default function ConseilsSection({ isActive }: { isActive: boolean }) {
  const t = useTranslations("conseils");
  const tips = t.raw("tips") as Tip[];

  return (
    <div
      className={`w-full bg-white text-brand-dark transition-opacity duration-500 ${
        isActive ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-24 max-md:pr-12 sm:px-8 md:pt-28">
        {/* ---------- Conseils et astuces ---------- */}
        <div className="text-center">
          <h2 className="font-display text-4xl uppercase leading-tight tracking-wide md:text-5xl">
            {t("title")}
          </h2>
          <div className="mx-auto mt-4 h-px w-16 bg-brand-orange" />
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-brand-dark/70 md:text-base">
            {t("subtitle")}
          </p>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
          {tips.map((tip) => (
            <Link
              key={tip.id}
              href={`/conseils/${tip.id}`}
              className="group block"
            >
              <div className="relative aspect-square w-full overflow-hidden bg-brand-dark/5">
                <Image
                  src={tip.image}
                  alt={tip.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-orange">
                  {tip.category}
                </p>
                <p className="shrink-0 text-xs font-semibold uppercase tracking-wider text-brand-dark/40">
                  {t("readTime", { minutes: tip.readingTime })}
                </p>
              </div>
              <h3 className="mt-2 font-display text-2xl leading-snug">
                {tip.title}
              </h3>
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide">
                <span className="link-underline-draw">{t("readArticle")}</span>
                <span className="text-brand-orange">
                  →
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function FaqSection({ isActive }: { isActive: boolean }) {
  const t = useTranslations("conseils");
  const faqGroups = t.raw("faqGroups") as FaqGroup[];
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("all");
  const visibleItems = faqGroups.flatMap((group) =>
    activeTab === "all" || activeTab === group.label
      ? group.items.map((item) => ({ ...item, group: group.label }))
      : [],
  );

  return (
    <div
      className={`relative flex min-h-full w-full flex-1 items-center bg-white text-brand-dark max-md:items-start lg:pt-[var(--header-h)] transition-opacity duration-500 ${
        isActive ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Watermark logo (user 2026-12-10, live site): the company
          column logo, very faint, centred behind the vertically
          centred FAQ block like a ghost image. Clipped to the
          section, never clickable, and it takes no space — the
          content below sits above it. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 select-none overflow-hidden lg:top-[var(--header-h)]"
      >
        <Image
          src="/logo.png"
          alt=""
          width={320}
          height={491}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.06]"
        />
      </div>

      {/* FAQ layout (user 2026-12-12): text and tabs on the left,
          questions on the right; stacked on small screens. */}
      <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-4 pb-6 pt-20 max-md:pb-[calc(6rem+env(safe-area-inset-bottom))] max-md:pr-12 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14 lg:py-6">
        <div className="text-left">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#ca5b31]">
            {t("faqTitle")}
          </p>
          <h2 className="mt-4 font-display text-5xl leading-[1.05] md:text-6xl">
            {t("faqHeading")}
          </h2>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-brand-dark/70 md:text-base">
            {t("faqSubtitle")}
          </p>
          <div className="mt-8 flex flex-wrap gap-2 lg:flex-nowrap lg:gap-1.5" role="tablist" aria-label={t("faqTitle")}>
            {[{ label: t("faqAll"), value: "all" }, ...faqGroups.map((group) => ({ label: group.label, value: group.label }))].map((tab) => {
              const active = activeTab === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveTab(tab.value);
                    setOpenFaq(null);
                  }}
                  className={`whitespace-nowrap rounded-full border px-3 py-2 text-[11px] font-semibold transition-colors lg:px-2.5 ${
                    active
                      ? "border-[#ca5b31] bg-[#ca5b31] text-white"
                      : "border-brand-dark/15 bg-transparent text-brand-dark/70 hover:border-[#ca5b31] hover:text-[#ca5b31]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="text-left">
          {visibleItems.map((item) => {
            const key = `${item.group}:${item.q}`;
            const open = openFaq === key;
            return (
              <div key={key} className="border-b border-brand-dark/10 first:border-t">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : key)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-6 py-4 text-left"
                >
                  <span
                    className={`font-display text-lg leading-snug ${
                      open ? "text-brand-orange" : ""
                    }`}
                  >
                    {item.q}
                  </span>
                  <span
                    aria-hidden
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
                      <p className="max-w-2xl pb-5 text-left text-sm leading-relaxed text-brand-dark/70">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
