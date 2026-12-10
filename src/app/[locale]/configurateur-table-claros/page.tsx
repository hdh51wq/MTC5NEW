import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/types/content";
import SideTableShowroomLoader from "@/components/configurator/SideTableShowroomLoader";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "configuratorSideTable" });

  return {
    title: t("clarosTitle"),
    description: t("clarosDescription"),
  };
}

// 2026-12-10: the Claros side-table configurator — the round table
// on a cross-shaped base in one of 92 marbles, from the AI photo
// (no local original photo; the base comes from the layers host).
// Photo only: no 3D model exists yet, so the 3D tile is hidden.
// Same layout and layer system as the other side-table configurators.
export default async function ConfigurateurTableClarosPage({
  params,
}: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="min-h-screen bg-brand-light selection:bg-brand-orange/20 selection:text-brand-dark">
      <SideTableShowroomLoader locale={locale as Locale} table="claros" />
    </div>
  );
}
