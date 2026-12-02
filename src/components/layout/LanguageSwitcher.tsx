"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/lib/i18n/routing";
import { routing } from "@/lib/i18n/routing";

export default function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const switchLocale = (nextLocale: string) => {
    router.replace(pathname, { locale: nextLocale });
  };

  return (
    <div className="flex items-center gap-1 rounded-full border border-white/20 bg-black/20 p-[3px] backdrop-blur-sm sm:p-1">
      {routing.locales.map((loc) => (
        <button
          key={loc}
          type="button"
          onClick={() => switchLocale(loc)}
          className={`rounded-full px-2.5 py-[3px] text-[10px] font-semibold uppercase tracking-wider transition-colors sm:px-3 sm:py-1 sm:text-xs ${
            locale === loc
              ? "bg-brand-orange text-brand-dark"
              : "text-white/80 hover:text-white"
          }`}
          aria-current={locale === loc ? "true" : undefined}
        >
          {loc}
        </button>
      ))}
    </div>
  );
}
