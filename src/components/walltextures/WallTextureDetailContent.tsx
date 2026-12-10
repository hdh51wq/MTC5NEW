"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { siteConfig } from "@/data/siteConfig";
import type { WallTexture } from "@/data/wallTextures";

// Texture murale product page (user, 2026-12-10) — modelled on Fired
// Earth's product page. Two columns: left, a big gallery with
// prev/next arrows, zoom (click to open fullscreen) and 11 thumbnails,
// then a "Chez nos clients" carousel of 10 photos; right, the title,
// dimensions, tiles per m², a "1. Choose quantity" tile counter and an
// Inquiry button that opens a popup with the quantity and an email
// field — the team calls the customer back. The inquiry is not stored
// anywhere yet (no Sheet/Resend settings on the site); submitting shows
// a thank-you message. Accordions: Product Details (open by default),
// Product Specification, Suitable for, Technical Information.

export default function WallTextureDetailContent({
  product,
}: {
  product: WallTexture;
}) {
  const t = useTranslations("wallTextures");
  const locale = useLocale();
  const [index, setIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [quantity, setQuantity] = useState(11);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryQty, setInquiryQty] = useState(11);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);
  // Accordions are independent (Fired Earth style): each opens and
  // closes on its own. Product Details starts open.
  const [openSections, setOpenSections] = useState<Set<string>>(
    new Set(["details"]),
  );
  const toggleSection = (key: string) =>
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const socialRef = useRef<HTMLDivElement>(null);

  const prev = () => setIndex((i) => (i - 1 + product.gallery.length) % product.gallery.length);
  const next = () => setIndex((i) => (i + 1) % product.gallery.length);

  const openInquiry = () => {
    setInquiryQty(quantity);
    setEmail("");
    setEmailError(false);
    setInquirySent(false);
    setInquiryOpen(true);
  };

  const submitInquiry = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError(true);
      return;
    }
    setInquirySent(true);
  };

  const scrollSocial = (dir: 1 | -1) => {
    socialRef.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  };

  const sections: {
    key: string;
    title: string;
    body: React.ReactNode;
  }[] = [
    { key: "details", title: t("details"), body: <p>{product.details}</p> },
    {
      key: "specification",
      title: t("specification"),
      body: (
        <ul className="list-disc space-y-1 pl-5">
          {product.specification.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      ),
    },
    {
      key: "suitableFor",
      title: t("suitableFor"),
      body: (
        <ul className="list-disc space-y-1 pl-5">
          {product.suitableFor.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      ),
    },
    {
      key: "technical",
      title: t("technical"),
      body: (
        <ul className="list-disc space-y-1 pl-5">
          {product.technical.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      <main className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:pt-20">
        <Link
          href={`/${locale}/textures-murales`}
          className="text-sm text-brand-dark/60 underline-offset-4 hover:text-brand-orange hover:underline"
        >
          ← {t("backToCollection")}
        </Link>

        <div className="mt-6 grid gap-10 lg:grid-cols-2">
          {/* Left — gallery + social carousel. */}
          <div>
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-stone-100">
              <Image
                src={product.gallery[index]}
                alt={`${product.name} — photo ${index + 1}`}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
              />
              <button
                type="button"
                onClick={prev}
                aria-label={t("previousPhoto")}
                className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-brand-dark shadow hover:bg-white"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={next}
                aria-label={t("nextPhoto")}
                className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-brand-dark shadow hover:bg-white"
              >
                ›
              </button>
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="absolute bottom-3 right-3 rounded-full bg-black/70 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-white hover:bg-black"
              >
                {t("zoom")} +
              </button>
            </div>
            {/* 11 thumbnails. */}
            <div className="mt-3 grid grid-cols-6 gap-2">
              {product.gallery.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`${t("nextPhoto")} ${i + 1}`}
                  className={`relative aspect-square overflow-hidden rounded-lg ring-2 transition ${
                    i === index ? "ring-brand-orange" : "ring-transparent hover:ring-black/30"
                  }`}
                >
                  <Image
                    src={src}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="120px"
                  />
                </button>
              ))}
            </div>

            {/* "Chez nos clients" — 10 photos, horizontal scroll. */}
            <div className="mt-10">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-brand-dark">
                  {t("inYourHome")}
                </h2>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => scrollSocial(-1)}
                    aria-label={t("previousPhoto")}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-black/15 text-lg text-brand-dark hover:border-black/40"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollSocial(1)}
                    aria-label={t("nextPhoto")}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-black/15 text-lg text-brand-dark hover:border-black/40"
                  >
                    ›
                  </button>
                </div>
              </div>
              <div
                ref={socialRef}
                className="mt-4 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {product.social.map((src, i) => (
                  <div
                    key={src}
                    className="relative h-44 w-44 shrink-0 overflow-hidden rounded-xl bg-stone-100"
                  >
                    <Image
                      src={src}
                      alt={`${t("inYourHome")} ${i + 1}`}
                      fill
                      className="object-cover"
                      sizes="176px"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right — title, specs, quantity, inquiry, accordions. */}
          <div>
            <h1 className="font-display text-4xl font-bold text-brand-dark sm:text-5xl">
              {product.name} {product.size} {product.material}
            </h1>
            <p className="mt-3 text-sm text-brand-dark/70">
              {t("dimensionsLabel")} : {product.dimensions}
            </p>
            <p className="mt-1 text-sm text-brand-dark/70">
              {product.tilesPerM2} {t("tilesPerM2")}
            </p>

            {/* Variant swatches. */}
            <div className="mt-4 flex items-center gap-2">
              {product.variants.map((v) => (
                <span
                  key={v.name}
                  title={v.name}
                  className="relative h-8 w-8 overflow-hidden rounded-full ring-1 ring-black/15"
                >
                  <Image src={v.image} alt={v.name} fill className="object-cover" sizes="32px" />
                </span>
              ))}
            </div>

            {/* 1. Choose quantity. */}
            <div className="mt-8 border-t border-black/10 pt-6">
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-brand-dark">
                1. {t("chooseQuantity")}
              </h2>
              <div className="mt-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="-"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-black/15 text-xl text-brand-dark hover:border-black/40"
                >
                  −
                </button>
                <span className="w-20 text-center font-display text-xl font-bold text-brand-dark">
                  {quantity} {t("tiles")}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="+"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-black/15 text-xl text-brand-dark hover:border-black/40"
                >
                  +
                </button>
              </div>
              <p className="mt-2 text-sm text-brand-dark/60">
                ≈ {(quantity / product.tilesPerM2).toFixed(2)} m²
              </p>
              <button
                type="button"
                onClick={openInquiry}
                className="mt-5 w-full rounded-full bg-black px-10 py-4 text-sm font-bold uppercase tracking-widest text-white transition hover:bg-black/80 sm:text-base"
              >
                {t("inquiry")}
              </button>
            </div>

            {/* Accordions. */}
            <div className="mt-8 divide-y divide-black/10 border-y border-black/10">
              {sections.map((s) => {
                const open = openSections.has(s.key);
                return (
                  <div key={s.key}>
                    <button
                      type="button"
                      onClick={() => toggleSection(s.key)}
                      aria-expanded={open}
                      className="flex w-full items-center justify-between py-4 text-left"
                    >
                      <span className="font-display text-base font-bold text-brand-dark">
                        {s.title}
                      </span>
                      <span className="text-xl text-brand-dark/60">
                        {open ? "−" : "+"}
                      </span>
                    </button>
                    {open ? (
                      <div className="pb-5 text-sm leading-relaxed text-brand-dark/75">
                        {s.body}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* Zoom lightbox. */}
      {zoomOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label={t("close")}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-xl text-black"
          >
            ×
          </button>
          <div className="relative aspect-square w-full max-w-3xl overflow-hidden rounded-2xl">
            <Image
              src={product.gallery[index]}
              alt={`${product.name} — photo ${index + 1}`}
              fill
              className="object-cover"
              sizes="768px"
            />
          </div>
        </div>
      ) : null}

      {/* Inquiry popup — quantity + email, team calls back. */}
      {inquiryOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            {/* Company logo only (user, 2026-12-10) — the full logo,
                large, at the top left of the popup; no name. */}
            <div className="border-b border-black/10 pb-4">
              <Image
                src={siteConfig.assets.logo}
                alt="Marbrerie Tunis Carthage"
                width={320}
                height={491}
                className="h-28 w-auto"
              />
            </div>
            {inquirySent ? (
              <>
                <h2 className="mt-5 font-display text-2xl font-bold text-brand-dark">
                  {t("inquiryThanks")}
                </h2>
                <button
                  type="button"
                  onClick={() => setInquiryOpen(false)}
                  className="mt-6 w-full rounded-full bg-black px-6 py-3 text-sm font-bold uppercase tracking-widest text-white"
                >
                  {t("close")}
                </button>
              </>
            ) : (
              <>
                <h2 className="mt-5 font-display text-2xl font-bold text-brand-dark">
                  {t("inquiryTitle")}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-brand-dark/70">
                  {t("inquiryText")}
                </p>
                <label className="mt-5 block">
                  <span className="block text-xs uppercase tracking-wide text-brand-dark/60">
                    {t("quantityLabel")}
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={inquiryQty}
                    onChange={(e) =>
                      setInquiryQty(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="mt-1 w-full rounded-lg border border-black/15 bg-white px-3 py-2.5 text-sm text-brand-dark focus:border-brand-orange focus:outline-none"
                  />
                </label>
                <label className="mt-4 block">
                  <span className="block text-xs uppercase tracking-wide text-brand-dark/60">
                    {t("emailLabel")}
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setEmailError(false);
                    }}
                    placeholder={t("emailPlaceholder")}
                    className="mt-1 w-full rounded-lg border border-black/15 bg-white px-3 py-2.5 text-sm text-brand-dark focus:border-brand-orange focus:outline-none"
                  />
                </label>
                {emailError ? (
                  <p className="mt-2 text-sm text-red-600">
                    {t("inquiryEmailRequired")}
                  </p>
                ) : null}
                <button
                  type="button"
                  onClick={submitInquiry}
                  className="mt-6 w-full rounded-full bg-black px-6 py-3 text-sm font-bold uppercase tracking-widest text-white transition hover:bg-black/80"
                >
                  {t("sendInquiry")}
                </button>
                <button
                  type="button"
                  onClick={() => setInquiryOpen(false)}
                  className="mt-3 w-full text-center text-sm text-brand-dark/60 underline-offset-4 hover:underline"
                >
                  {t("close")}
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
