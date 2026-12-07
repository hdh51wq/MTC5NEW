import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/types/content";
import BoutiqueShowroomLoader from "@/components/configurator/BoutiqueShowroomLoader";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "configuratorBoutique" });

  return {
    title: t("nicaeaTitle"),
    description: t("nicaeaDescription"),
  };
}

// 2026-12-06: the configurator for the Nicaea coffee table — the wavy-edged rectangular top on four sphere legs in one of 8 marbles, from the user's own photo.
// Photo-only showroom (no 3D model yet): same layout and layer system
// as the side-table configurators, no Photo/3D toggle, no "Voir chez
// vous" until the 3D model exists.
export default async function ConfigurateurTableNicaeaPage({
  params,
}: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="min-h-screen bg-brand-light selection:bg-brand-orange/20 selection:text-brand-dark">
      <BoutiqueShowroomLoader locale={locale as Locale} product="nicaea" />
    </div>
  );
}
