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
      <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-24 sm:px-8 md:pt-28">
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
              <h3 className="mt-2 font-display text-2xl leading-snug transition-colors group-hover:text-brand-orange">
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

  return (
    <div
      className={`relative w-full bg-white text-brand-dark transition-opacity duration-500 ${
        isActive ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Watermark logo (user 2026-12-10, live site): the company
          column logo, very faint, centred behind the questions like
          a ghost image. Clipped to the section, never clickable, and
          it takes no space — the content below sits above it. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 select-none overflow-hidden"
      >
        <Image
          src="/logo.png"
          alt=""
          width={320}
          height={491}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.06]"
        />
      </div>
      <div className="relative mx-auto w-full max-w-6xl px-4 pb-4 pt-20 sm:px-8">
        {/* ---------- Questions fréquentes ---------- */}
        <div className="text-center">
          <h2 className="font-display text-3xl uppercase leading-tight tracking-wide md:text-4xl">
            {t("faqTitle")}
          </h2>
          <div className="mx-auto mt-3 h-px w-16 bg-brand-orange" />
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-brand-dark/70">
            {t("faqSubtitle")}
          </p>
        </div>

        <div className="mx-auto mt-6 max-w-3xl">
          {faqGroups.map((group) => (
            <div key={group.label}>
              <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-brand-orange first:mt-0">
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
                      className="flex w-full items-center justify-between gap-4 py-3 text-left"
                    >
                      <span
                        className={`font-display text-lg leading-snug ${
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
                          <p className="pb-5 text-sm leading-relaxed text-brand-dark/70">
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
    </div>
  );
}
