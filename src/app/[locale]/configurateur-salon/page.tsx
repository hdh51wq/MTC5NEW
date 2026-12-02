import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/types/content";
import LivingRoomShowroomLoader from "@/components/configurator/LivingRoomShowroomLoader";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "configuratorLivingRoom" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

// 2026-11-21: the living-room configurator is the photographic
// showroom for the living-room-2 scene (top view, grey sectional
// sofa on a marble floor). One surface — the floor takes one
// marble at a time. Same layer system as the bathroom showroom
// (original photo + transparent layers from Blob).
export default async function ConfigurateurSalonPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="min-h-screen bg-brand-light selection:bg-brand-orange/20 selection:text-brand-dark">
      <LivingRoomShowroomLoader locale={locale as Locale} />
    </div>
  );
}
