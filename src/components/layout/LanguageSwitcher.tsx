"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/lib/i18n/routing";
import { routing } from "@/lib/i18n/routing";

export default function LanguageSwitcher({
  variant = "pill",
  light = false,
}: {
  // "plain" = preview style (2026-12-16, user): plain "FR / EN"
  // text, active language in orange, no pill background. Used in
  // the desktop top strip; the pill stays on mobile/tablet.
  variant?: "pill" | "plain";
  light?: boolean;
}) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const switchLocale = (nextLocale: string) => {
    router.replace(pathname, { locale: nextLocale });
  };

  if (variant === "plain") {
    return (
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em]">
        {routing.locales.map((loc, i) => (
          <span key={loc} className="flex items-center gap-1.5">
            {i > 0 ? (
              <span className={light ? "text-brand-dark/40" : "text-white/40"}>/</span>
            ) : null}
            <button
              type="button"
              onClick={() => switchLocale(loc)}
              className={`uppercase transition-colors ${
                locale === loc
                  ? "text-brand-orange"
                  : light
                    ? "text-brand-dark/70 hover:text-brand-dark"
                    : "text-white/80 hover:text-white"
              }`}
              aria-current={locale === loc ? "true" : undefined}
            >
              {loc}
            </button>
          </span>
        ))}
      </div>
    );
  }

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
