import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/lib/i18n/routing";
import {
  findVisibleProduct,
  getSimilarProducts,
  getVisibleCatalogueProducts,
} from "@/lib/catalogue";
import { localized, type Locale } from "@/types/content";
import ProductDetailContent from "@/components/produits/ProductDetailContent";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

/** One static page per browse-visible stone, in both locales. */
export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    getVisibleCatalogueProducts().map((product) => ({
      locale,
      slug: product.slug,
    })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = findVisibleProduct(slug);
  if (!product) return { title: "MARBRERIE TUNIS CARTHAGE" };
  const loc = locale as Locale;
  return {
    title: `${localized(product.name, loc)} — ${localized(product.category, loc)} | MARBRERIE TUNIS CARTHAGE`,
    description: localized(product.description, loc),
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const { locale, slug } = await params;
  const loc = locale as Locale;
  setRequestLocale(loc);

  // Hidden catalogue stones (and unknown slugs) have no page.
  const product = findVisibleProduct(slug);
  if (!product) notFound();

  const similar = getSimilarProducts(product, loc, 4);

  return <ProductDetailContent product={product} similar={similar} />;
}
