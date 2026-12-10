import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { WALL_TEXTURES, getWallTexture } from "@/data/wallTextures";
import WallTextureDetailContent from "@/components/walltextures/WallTextureDetailContent";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export function generateStaticParams() {
  return WALL_TEXTURES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = getWallTexture(slug);
  if (!product) return {};
  const t = await getTranslations({ locale, namespace: "wallTextures.meta" });
  return {
    title: `${product.name} ${product.size} ${product.material} | ${t("title")}`,
    description: product.details,
  };
}

export default async function WallTextureDetailPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const product = getWallTexture(slug);
  if (!product) notFound();

  return (
    <div className="min-h-screen bg-white selection:bg-brand-orange/20 selection:text-brand-dark">
      <WallTextureDetailContent product={product} />
    </div>
  );
}
