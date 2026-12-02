"use client";

import dynamic from "next/dynamic";
import type { Locale } from "@/types/content";

// The bathroom showroom uses browser-only APIs (canvas), so it loads
// on the client only; the server renders a loading placeholder instead.
const BathroomShowroom = dynamic(
  () => import("@/components/configurator/BathroomShowroom"),
  {
    ssr: false,
    loading: () => (
      <div className="mx-auto w-full max-w-7xl px-4 pb-20 pt-28 md:px-8 md:pt-36">
        <div className="aspect-[1080/1350] min-h-[420px] w-full max-w-[560px] animate-pulse rounded-3xl bg-brand-dark/10" />
      </div>
    ),
  },
);

export default function BathroomShowroomLoader({
  locale,
}: {
  locale: Locale;
}) {
  return <BathroomShowroom locale={locale} />;
}
