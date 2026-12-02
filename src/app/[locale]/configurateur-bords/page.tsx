import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/types/content";
import EdgeShowroomLoader from "@/components/configurator/EdgeShowroomLoader";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "configuratorEdge" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

// 2026-11-22: the countertop edge profiles configurator — the
// photographic showroom for the island-corner photo. One surface
// (the countertop) with two choices: the marble (Calacatta / Marron
// Emperador) and the edge profile (13 MSI profiles, 22 combos wired).
// Same layer system as the other showrooms (original photo +
// transparent layers from Blob).
export default async function ConfigurateurBordsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="min-h-screen bg-brand-light selection:bg-brand-orange/20 selection:text-brand-dark">
      <EdgeShowroomLoader locale={locale as Locale} />
    </div>
  );
}
