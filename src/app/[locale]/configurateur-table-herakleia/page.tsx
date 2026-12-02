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
    title: t("herakleiaTitle"),
    description: t("herakleiaDescription"),
  };
}

// 2026-11-30: the Herakleia side-table configurator — the cube with an open shelf in one of 8 marbles, from the user's own photo. Same layout
// and layer system as the sink configurators.
export default async function ConfigurateurTableHerakleiaPage({
  params,
}: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="min-h-screen bg-brand-light selection:bg-brand-orange/20 selection:text-brand-dark">
      <SideTableShowroomLoader locale={locale as Locale} table="herakleia" />
    </div>
  );
}
