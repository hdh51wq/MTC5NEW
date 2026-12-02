import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/types/content";
import BoutiquePageContent from "@/components/boutique/BoutiquePageContent";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "boutique.meta" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function BoutiquePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="min-h-screen bg-white selection:bg-brand-orange/20 selection:text-brand-dark">
      <BoutiquePageContent />
    </div>
  );
}
