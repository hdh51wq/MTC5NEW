"use client";

import dynamic from "next/dynamic";
import type { Locale } from "@/types/content";

// The side-table showroom uses browser-only APIs (canvas), so it loads
// on the client only; the server renders a loading placeholder
// instead.
const SideTableShowroom = dynamic(
  () => import("@/components/configurator/SideTableShowroom"),
  {
    ssr: false,
    loading: () => (
      <div className="mx-auto w-full max-w-7xl px-4 pb-20 pt-28 md:px-8 md:pt-36">
        <div className="aspect-square min-h-[420px] w-full max-w-[560px] animate-pulse rounded-3xl bg-brand-dark/10" />
      </div>
    ),
  },
);

export default function SideTableShowroomLoader({
  locale,
  table,
}: {
  locale: Locale;
  table: "herakleia" | "knidos" | "nysa" | "smyrna" | "claros";
}) {
  return <SideTableShowroom locale={locale} table={table} />;
}
