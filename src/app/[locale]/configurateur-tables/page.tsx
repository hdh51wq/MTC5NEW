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
  const t = await getTranslations({ locale, namespace: "configuratorTables" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

// 2026-11-10: the tables configurator is now the photographic
// showroom (dining-table photo, AI marble variants generated from the
// original photo with the real catalogue textures as references)
// instead of the procedural Three.js scene. The old 3D code
// (FurnitureConfigurator / TablesViewer) is left in the repo unused.
// Same setup as the kitchen showroom: no debug button, 500 ms minimum
// spinner on marble change, before/after slider.
// 2026-11-18: the tables configurator has 2 scenes (?scene=oval for
// the oval table, scene 2; no param = dining, scene 1). The scene
// picker in the homepage popup links here with the scene param.
export default async function ConfigurateurTablesPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const scene = (await searchParams)?.scene;
  const showroomScene = scene === "oval" ? "tables-oval" : "tables";

  return (
    <div className="min-h-screen bg-brand-light selection:bg-brand-orange/20 selection:text-brand-dark">
      <PhotoShowroomLoader locale={locale as Locale} scene={showroomScene} />
    </div>
  );
}
