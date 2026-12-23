"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import type { WallTexture } from "@/data/wallTextures";
import { TEXTURE_3D_SAMPLES } from "@/data/texture3d";

const TextureSample3DViewer = dynamic(
  () => import("@/components/walltextures/TextureSample3DViewer"),
  { ssr: false },
);
const TextureObject3DViewer = dynamic(
  () => import("@/components/walltextures/TextureObject3DViewer"),
  { ssr: false },
);
// Object 3D test (2026-12-20): colonne + urne, popular dimensions.
const OBJECT_3D: Record<string, "colonne-ronde-cannelee" | "urne-classique-1"> = {
  "colonne-ronde-cannelee": "colonne-ronde-cannelee",
  "urne-de-jardin-classique-1": "urne-classique-1",
};

// Texture murale product page (user, 2026-12-10) — modelled on Fired
// Earth's product page. Two columns: left, a big gallery with
// prev/next arrows, zoom (click to open fullscreen) and 11 thumbnails,
// then a "Chez nos clients" carousel of 10 photos; right, the title,
// dimensions, tiles per m², variant swatches, the product detail text
// and a guidance form (name, message, email — user, 2026-12-12,
// replacing the quantity counter and the "Demander" popup). The form
// is not stored anywhere yet (no Sheet/Resend settings on the site);
// submitting shows a thank-you message. Accordions: Product
// Specification (open by default), Suitable for, Technical
// Information. The back link is fixed top-left, always visible while
// scrolling, mobile included (user, 2026-12-12).

export default function WallTextureDetailContent({
  product,
}: {
  product: WallTexture;
}) {
  const t = useTranslations("wallTextures");
  const locale = useLocale();
  const [index, setIndex] = useState(0);
  // 3D sample (2026-12-19, user): Panneaux 3D + Mosaïques only.
  const sample3d = TEXTURE_3D_SAMPLES[product.slug];
  const object3d = OBJECT_3D[product.slug];
  const [view3d, setView3d] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  // Guidance form (user, 2026-12-12): name + message + email.
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [formError, setFormError] = useState(false);
  const [formSent, setFormSent] = useState(false);
  // Accordions are independent (Fired Earth style): each opens and
  // closes on its own. Product Specification starts open.
  const [openSections, setOpenSections] = useState<Set<string>>(
    new Set(["specification"]),
  );
  const toggleSection = (key: string) =>
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const socialRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  // Keep the active thumbnail visible in the vertical list when the
  // main photo changes with the arrows.
  useEffect(() => {
    railRef.current
      ?.querySelector<HTMLElement>(`[data-thumb="${index}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [index]);

  const prev = () => setIndex((i) => (i - 1 + product.gallery.length) % product.gallery.length);
  const next = () => setIndex((i) => (i + 1) % product.gallery.length);

  const submitForm = () => {
    if (
      !name.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      setFormError(true);
      return;
    }
    setFormSent(true);
  };

  const scrollSocial = (dir: 1 | -1) => {
    socialRef.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  };

  const sections: {
    key: string;
    title: string;
    body: React.ReactNode;
  }[] = [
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
    <div className="min-h-screen bg-white max-md:overflow-x-clip">
      {/* Back link — fixed top-left under the navbar, always visible
          while scrolling, mobile included (user, 2026-12-12). The
          fixed wrapper takes no space in the flow; the spacer in
          main keeps the layout exactly as it was. */}
      <div className="pointer-events-none fixed inset-x-0 top-[4.75rem] z-30 sm:top-24">
        <div className="mx-auto max-w-7xl px-4">
          <Link
            href={`/${locale}/textures-murales`}
            className="arrow-link pointer-events-auto max-md:rounded-full max-md:bg-white/90 max-md:px-3 max-md:py-2 max-md:shadow-md max-md:backdrop-blur"
          >
            <span aria-hidden className="arrow-link__arrow">←</span>
            <span>{t("backToCollection")}</span>
          </Link>
        </div>
      </div>
      <main className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:pt-20">
        <div aria-hidden className="h-9" />

        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)]">
          {/* Left — vertical thumbnail list, gallery, social
              carousel. The thumbnails run down the left of the main
              image as a list (user, 2026-12-12): sticky, following
              the product section while scrolling, then leaving
              naturally at the section's end; the list is capped in
              height so it can travel, scrolling internally.
              Columns 55/45 on desktop (user, 2026-12-12 18:04:
              left visibly bigger than right, everything else
              unchanged). Lesson: plain fr tracks (55fr_45fr) size
              to the gallery image's intrinsic width and push the
              text column off-screen — the unequal split needs
              minmax(0,...) tracks. */}
          <div className="flex min-w-0 gap-3 sm:gap-4">
            <div
              ref={railRef}
              className="sticky top-32 flex max-h-[min(38rem,calc(100vh-9rem))] w-14 shrink-0 flex-col gap-2 self-start overflow-y-auto pb-1 pr-1 sm:top-36 sm:w-20 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {product.gallery.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  data-thumb={i}
                  onClick={() => { setIndex(i); setView3d(false); }}
                  aria-label={`${t("nextPhoto")} ${i + 1}`}
                  className={`relative aspect-square w-full shrink-0 overflow-hidden rounded-lg ring-2 transition ${
                    src.endsWith(".jpg") ? "bg-white" : ""
                  } ${
                    i === index ? "ring-brand-orange" : "ring-transparent hover:ring-black/30"
                  }`}
                >
                  <Image
                    src={src}
                    alt=""
                    fill
                    className={src.endsWith(".jpg") ? "object-contain" : "object-cover"}
                    sizes="80px"
                  />
                </button>
              ))}
            </div>
            <div className="min-w-0 flex-1">
            <div
              className={`relative aspect-square overflow-hidden rounded-2xl ${
                product.gallery[index].endsWith(".jpg") ? "bg-white" : "bg-stone-100"
              }`}
            >
              <Image
                src={product.gallery[index]}
                alt={`${product.name} — photo ${index + 1}`}
                fill
                className={
                  product.gallery[index].endsWith(".jpg")
                    ? "object-contain"
                    : "object-cover"
                }
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
              />
              {view3d && sample3d && (
                <TextureSample3DViewer sample={sample3d} />
              )}
              {view3d && object3d && (
                <TextureObject3DViewer kind={object3d} />
              )}
              {(sample3d || object3d) && (
                <div className="absolute left-3 top-3 z-10 flex overflow-hidden rounded-full bg-black/70 text-xs font-semibold uppercase tracking-widest text-white">
                  <button
                    type="button"
                    onClick={() => setView3d(false)}
                    className={`px-4 py-2 ${!view3d ? "bg-brand-orange" : "hover:bg-black"}`}
                  >
                    Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setView3d(true)}
                    className={`px-4 py-2 ${view3d ? "bg-brand-orange" : "hover:bg-black"}`}
                  >
                    360°
                  </button>
                </div>
              )}
              {!view3d && (
              <>
              <button
                type="button"
                onClick={prev}
                aria-label={t("previousPhoto")}
                className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl font-bold text-brand-orange shadow hover:bg-brand-orange hover:text-white"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={next}
                aria-label={t("nextPhoto")}
                className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl font-bold text-brand-orange shadow hover:bg-brand-orange hover:text-white"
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
              </>
              )}
            </div>

            {/* "Chez nos clients" — 10 photos, horizontal scroll. */}
            <div className="mt-10 min-w-0">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-brand-dark">
                  {t("inYourHome")}
                </h2>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => scrollSocial(-1)}
                    aria-label={t("previousPhoto")}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-orange/40 text-lg font-bold text-brand-orange hover:bg-brand-orange hover:text-white"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollSocial(1)}
                    aria-label={t("nextPhoto")}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-orange/40 text-lg font-bold text-brand-orange hover:bg-brand-orange hover:text-white"
                  >
                    ›
                  </button>
                </div>
              </div>
              <div
                ref={socialRef}
                className="mt-4 flex max-w-full gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
          </div>

          {/* Right — title, specs, detail text, guidance form,
              accordions. */}
          <div className="min-w-0">
            <h1 className="font-display text-4xl font-bold text-brand-dark sm:text-5xl">
              {[product.name, product.size, product.material].filter(Boolean).join(" ")}
            </h1>
            {product.dimensions && (
              <p className="mt-3 text-sm text-brand-dark/70">
                {t("dimensionsLabel")} : {product.dimensions}
              </p>
            )}
            {product.tilesPerM2 > 0 && (
              <p className="mt-1 text-sm text-brand-dark/70">
                {product.tilesPerM2} {t("tilesPerM2")}
              </p>
            )}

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

            {/* Product detail text (moved up from its accordion,
                user 2026-12-12). */}
            <p className="mt-6 text-base leading-relaxed text-brand-dark/80">
              {locale === "en" ? product.detailsEn : product.details}
            </p>

            {/* Guidance form (user, 2026-12-12) — replaces the
                quantity counter and the "Demander" popup. Not stored
                yet (no Sheet/Resend settings); submit shows a
                thank-you message. */}
            <div className="mt-10 border-t border-black/10 pt-8">
              <h2 className="font-display text-2xl font-bold text-brand-dark">
                {t("formTitle")}
              </h2>
              {formSent ? (
                <p className="mt-6 rounded-2xl bg-stone-100 px-5 py-4 text-base text-brand-dark">
                  {t("formThanks")}
                </p>
              ) : (
                <div className="mt-6 flex flex-col gap-5">
                  <label className="block">
                    <span className="block text-sm font-semibold uppercase tracking-[0.14em] text-brand-dark">
                      {t("formName")}{" "}
                      <span className="text-red-600">*</span>
                    </span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setFormError(false);
                      }}
                      placeholder={t("formNamePlaceholder")}
                      className="mt-2 w-full rounded-2xl border border-black/15 bg-white px-5 py-4 text-base text-brand-dark placeholder:text-brand-dark/40 focus:border-brand-orange focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-sm font-semibold uppercase tracking-[0.14em] text-brand-dark">
                      {t("formMessage")}
                    </span>
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t("formMessagePlaceholder")}
                      rows={5}
                      className="mt-2 w-full resize-y rounded-2xl border border-black/15 bg-white px-5 py-4 text-base text-brand-dark placeholder:text-brand-dark/40 focus:border-brand-orange focus:outline-none"
                    />
                  </label>
                  <div>
                    <span className="block text-sm font-semibold uppercase tracking-[0.14em] text-brand-dark">
                      {t("formEmail")}{" "}
                      <span className="text-red-600">*</span>
                    </span>
                    <div className="mt-2 flex items-stretch gap-3">
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setFormError(false);
                        }}
                        placeholder={t("formEmailPlaceholder")}
                        aria-label={t("formEmail")}
                        className="min-w-0 flex-1 rounded-2xl border border-black/15 bg-white px-5 py-4 text-base text-brand-dark placeholder:text-brand-dark/40 focus:border-brand-orange focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={submitForm}
                        className="shrink-0 rounded-full bg-black px-6 text-base font-medium text-white transition hover:bg-black/80 sm:px-10"
                      >
                        {t("formSubmit")}
                      </button>
                    </div>
                  </div>
                  {formError ? (
                    <p className="text-sm text-red-600">
                      {t("formRequired")}
                    </p>
                  ) : null}
                </div>
              )}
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
          role="dialog"
          aria-modal="true"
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
          <div
            className={`relative aspect-square w-full max-w-3xl overflow-hidden rounded-2xl ${
              product.gallery[index].endsWith(".jpg") ? "bg-white" : ""
            }`}
          >
            <Image
              src={product.gallery[index]}
              alt={`${product.name} — photo ${index + 1}`}
              fill
              className={
                product.gallery[index].endsWith(".jpg")
                  ? "object-contain"
                  : "object-cover"
              }
              sizes="768px"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
