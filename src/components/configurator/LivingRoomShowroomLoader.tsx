"use client";

import dynamic from "next/dynamic";
import type { Locale } from "@/types/content";

const LivingRoomShowroom = dynamic(
  () => import("@/components/configurator/LivingRoomShowroom"),
  {
    ssr: false,
    loading: () => (
      <div className="mx-auto w-full max-w-[1600px] px-4 pt-24 md:px-8 md:pt-28">
        <div className="h-96 animate-pulse rounded-3xl bg-black/5" />
      </div>
    ),
  },
);

export default function LivingRoomShowroomLoader({
  locale,
}: {
  locale: Locale;
}) {
  return <LivingRoomShowroom locale={locale} />;
}
