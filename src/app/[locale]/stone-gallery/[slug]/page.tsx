import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/lib/i18n/routing";
import { findVisibleProduct, getSameColorProducts } from "@/lib/catalogue";
import { STONE_GALLERY } from "@/data/stoneGallery";
import { localized, type Locale } from "@/types/content";
import StoneGalleryContent from "@/components/stone-gallery/StoneGalleryContent";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

/**
 * Stone Gallery (2026-12-12, user): black editorial gallery page per
 * stone. Prototype on Noir Portoro first — only stones with an entry
 * in src/data/stoneGallery.ts get a page; the rest 404 until the
 * rollout.
 */
export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    Object.keys(STONE_GALLERY).map((slug) => ({ locale, slug })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = findVisibleProduct(slug);
  if (!product) return { title: "MARBRERIE TUNIS CARTHAGE" };
  const loc = locale as Locale;
  return {
    title: `${localized(product.name, loc)} — Stone Gallery | MARBRERIE TUNIS CARTHAGE`,
    description: localized(product.description, loc),
  };
}

export default async function StoneGalleryPage({ params }: Props) {
  const { locale, slug } = await params;
  const loc = locale as Locale;
  setRequestLocale(loc);

  const product = findVisibleProduct(slug);
  if (!product || !(slug in STONE_GALLERY)) notFound();

  // DISCOVER shows only stones of the same colour as this one
  // (user 2026-12-12).
  const similar = getSameColorProducts(product, loc);

  return (
    <StoneGalleryContent product={product} similar={similar} locale={loc} />
  );
}
