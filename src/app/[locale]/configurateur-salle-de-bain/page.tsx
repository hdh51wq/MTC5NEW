import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/types/content";
import BathroomShowroomLoader from "@/components/configurator/BathroomShowroomLoader";
import Bathroom1ShowroomLoader from "@/components/configurator/Bathroom1ShowroomLoader";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ scene?: string }>;
};

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { locale } = await params;
  const { scene } = await searchParams;
  const namespace =
    scene === "1" ? "configuratorBathroom1" : "configuratorBathroom";
  const t = await getTranslations({ locale, namespace });

  return {
    title: t("title"),
    description: t("description"),
  };
}

// 2026-11-20: the bathroom configurator is the photographic showroom
// for the bathroom-3 scene (vanity with mirror cabinet). Four
// independent surfaces, each with its own picker: walls, floor and
// countertop take a marble; the cabinet takes one of the 6
// user-supplied wood finishes. Same layer system as the kitchen /
// tables showrooms (original photo + transparent layers from Blob).
// 2026-11-21: a second scene joined the room — bathroom 1 (dark
// shower room), picked as ?scene=1 from the bathroom scene picker
// in the configurator popup. Two independent surfaces from the
// user's v2 mask: walls+floor take a marble, the countertop takes
// its own marble; the wooden cabinet stays the original wood.
export default async function ConfigurateurSalleDeBainPage({
  params,
  searchParams,
}: Props) {
  const { locale } = await params;
  const { scene } = await searchParams;
  setRequestLocale(locale);

  return (
    <div className="min-h-screen bg-brand-light selection:bg-brand-orange/20 selection:text-brand-dark">
      {scene === "1" ? (
        <Bathroom1ShowroomLoader locale={locale as Locale} />
      ) : (
        <BathroomShowroomLoader locale={locale as Locale} />
      )}
    </div>
  );
}
