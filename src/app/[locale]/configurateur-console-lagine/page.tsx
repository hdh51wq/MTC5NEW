import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/types/content";
import ConsoleShowroomLoader from "@/components/configurator/ConsoleShowroomLoader";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "configuratorConsole" });

  return {
    title: t("lagineTitle"),
    description: t("lagineDescription"),
  };
}

// 2026-11-30: the Lagine media console configurator — the low
// console with three doors in one of 8 marbles, from the user's own
// photo. Same layout and layer system as the sink configurators.
export default async function ConfigurateurConsoleLaginePage({
  params,
}: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="min-h-screen bg-brand-light selection:bg-brand-orange/20 selection:text-brand-dark">
      <ConsoleShowroomLoader locale={locale as Locale} />
    </div>
  );
}
