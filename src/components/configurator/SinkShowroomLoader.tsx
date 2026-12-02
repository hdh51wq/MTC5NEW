"use client";

import dynamic from "next/dynamic";
import type { Locale } from "@/types/content";
import type { SinkId } from "@/components/configurator/SinkShowroom";

// The sink showroom uses browser-only APIs (canvas), so it loads on
// the client only; the server renders a loading placeholder instead.
const SinkShowroom = dynamic(
  () => import("@/components/configurator/SinkShowroom"),
  {
    ssr: false,
    loading: () => (
      <div className="mx-auto w-full max-w-7xl px-4 pb-20 pt-28 md:px-8 md:pt-36">
        <div className="aspect-square min-h-[420px] w-full max-w-[560px] animate-pulse rounded-3xl bg-brand-dark/10" />
      </div>
    ),
  },
);

export default function SinkShowroomLoader({
  locale,
  sink,
}: {
  locale: Locale;
  sink: SinkId;
}) {
  return <SinkShowroom locale={locale} sink={sink} />;
}
