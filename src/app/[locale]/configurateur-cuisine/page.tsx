import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/types/content";
import PhotoShowroomLoader from "@/components/configurator/PhotoShowroomLoader";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ scene?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "configurator" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

// 2026-11-10: the kitchen configurator is now the photographic
// showroom (bl5814 photo, marble swapped in) instead of the procedural
// Three.js kitchen. The old 3D code (Configurator3D / KitchenViewer)
// is left in the repo unused. /configurateur-photo keeps rendering the
// same showroom.
// 2026-11-17: route renamed from /configurateur-3d to
// /configurateur-cuisine (old URL redirects in next.config.ts).
// 2026-11-17: the kitchen has 3 scenes (?scene=white for the white
// kitchen, scene 2; ?scene=wood for the wood kitchen, scene 3; no
// param = bl5814, scene 1). The scene picker in the homepage popup
// links here with the scene param.
export default async function ConfigurateurPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const scene = (await searchParams)?.scene;
  const showroomScene =
    scene === "white"
      ? "kitchen-white"
      : scene === "wood"
        ? "kitchen-wood"
        : "kitchen";

  return (
    <div className="min-h-screen bg-brand-light selection:bg-brand-orange/20 selection:text-brand-dark">
      <PhotoShowroomLoader locale={locale as Locale} scene={showroomScene} />
    </div>
  );
}
