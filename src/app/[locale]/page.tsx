import { setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import HomePanelManager from "@/components/home/HomePanelManager";
import LoadingScreen from "@/components/home/LoadingScreen";
import WhatsAppFloatButton from "@/components/layout/WhatsAppFloatButton";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      {/* Geode hero: start fetching stone assets with the HTML */}
      <link rel="preload" href="/hero-geode/geode-smooth.glb" as="fetch" type="model/gltf-binary" crossOrigin="anonymous" />
      <link rel="preload" href="/hero-geode/studio.hdr" as="fetch" crossOrigin="anonymous" />
      <link rel="preload" href="/hero-geode/face-sdf.png" as="image" />
      <link rel="preload" href="/hero-geode/textures/patagonia.webp" as="image" />
      <link rel="preload" href="/hero-geode/textures/onyx-vert.webp" as="image" />
      <LoadingScreen />
      <div id="mtc-home-content" className="invisible">
        <HomePanelManager />
      </div>
      {/* WhatsApp floating button — homepage only (not in the global
          layout, so it never appears on other pages). */}
      <WhatsAppFloatButton />
    </>
  );
}
