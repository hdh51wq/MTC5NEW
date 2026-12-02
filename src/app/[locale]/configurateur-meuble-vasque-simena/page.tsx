import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/types/content";
import SinkShowroomLoader from "@/components/configurator/SinkShowroomLoader";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "configuratorSink" });

  return {
    title: t("simenaTitle"),
    description: t("simenaDescription"),
  };
}

// 2026-11-29: the Simena configurator — the vanity unit with
// integrated sink in one of 8 marbles, from the user's own photo.
// Same layout and layer system as the other photographic showrooms.
export default async function ConfigurateurMeubleVasqueSimenaPage({
  params,
}: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="min-h-screen bg-brand-light selection:bg-brand-orange/20 selection:text-brand-dark">
      <SinkShowroomLoader locale={locale as Locale} sink="simena" />
    </div>
  );
}
