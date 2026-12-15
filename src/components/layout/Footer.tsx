"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { Link } from "@/lib/i18n/routing";
import { siteConfig } from "@/data/siteConfig";
import CompanyMap from "@/components/maps/CompanyMap";

const footerLinks = [
  { key: "usine", panelId: "usine" },
  { key: "produits", panelId: "produits" },
  { key: "configurateur", panelId: "configurateur" },
  { key: "projets", panelId: "projets" },
  { key: "devis", href: "/devis", panelId: undefined },
  { key: "contact", href: "/contact", panelId: undefined },
  { key: "catalogue", href: "/catalogue", panelId: undefined },
] as const;

const socialItems = [
  { key: "facebook", href: siteConfig.social.facebook },
  { key: "instagram", href: siteConfig.social.instagram },
  { key: "youtube", href: siteConfig.social.youtube },
  { key: "linkedin", href: siteConfig.social.linkedin },
] as const;

export default function Footer({
  className = "",
  fillHeight = false,
  fullScreenDesktop = true,
}: {
  className?: string;
  // fullScreenDesktop (2026-12-15, user — replaces the Task 7 compact
  // footer): on inner pages at lg+ the regular footer height is
  // exactly viewport minus navbar (100dvh - --header-h), so scrolled
  // to the bottom its top edge sits at the navbar's bottom edge and
  // everything is visible at once. Desktop-only; mobile/tablet
  // unchanged, and the
  // homepage panel (fillHeight) is untouched. fillHeight is NOT reused
  // because it carries max-md tweaks for the homepage dot rail.
  fullScreenDesktop?: boolean;
  // fillHeight (homepage footer panel only): the footer stretches to
  // fill the whole 100dvh panel — map and logo shrink/grow with the
  // viewport (desktop only, lg+) — so everything is visible on one
  // fixed section with no internal scroll. Other pages render the
  // footer at its natural height (fillHeight false).
  fillHeight?: boolean;
}) {
  const fullScreen = !fillHeight && fullScreenDesktop;
  const pathname = usePathname();
  const locale = useLocale();
  const tNav = useTranslations("nav");
  const tFooter = useTranslations("footer");
  const tSocial = useTranslations("social");
  const isHomePage = Boolean(
    pathname &&
      (pathname === "/" || pathname === "/fr" || pathname === "/en" ||
        pathname === "/fr/" || pathname === "/en/"),
  );

  const handlePanelLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    panelId: string,
  ) => {
    event.preventDefault();

    if (!isHomePage) {
      window.location.assign(`/${locale}#${panelId}`);
      return;
    }

    window.dispatchEvent(
      new CustomEvent("mtc-goto-panel", {
        detail: { id: panelId },
      }),
    );
  };

  return (
    <footer
      id="site-footer"
      className={`relative isolate overflow-hidden border-t border-stone-200 bg-white text-black ${fillHeight ? "lg:flex lg:h-full lg:flex-col" : fullScreen ? "footer-fullscreen-desktop lg:flex lg:flex-col" : ""} ${className}`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-brand-orange/10 blur-3xl" />
        <div className="absolute -bottom-28 left-10 h-80 w-80 rounded-full bg-brand-orange/5 blur-3xl" />
      </div>

      <div
        className={`relative z-10 mx-auto grid max-w-7xl grid-cols-1 gap-x-12 gap-y-12 px-4 py-16 max-md:grid-cols-2 max-md:gap-x-6 max-md:gap-y-6 md:grid-cols-2 lg:grid-cols-[0.85fr_1fr_1.65fr] lg:gap-x-16 lg:px-8 ${fillHeight ? "max-md:grid-cols-2 max-md:gap-x-6 max-md:gap-y-6 max-md:py-6 max-md:pr-12 lg:min-h-0 lg:flex-1 lg:py-8" : fullScreen ? "max-md:py-10 lg:w-full lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)] lg:py-6" : "max-md:py-10 lg:py-10"}`}
      >
        <div className={fullScreen ? "lg:min-h-0 lg:overflow-hidden" : undefined}>
          <h3 className="mb-4 font-display text-lg font-bold text-black">
            {tFooter("usefulLinks")}
          </h3>
          <ul className={fullScreen ? "space-y-2 lg:space-y-1.5" : "space-y-2"}>
            {footerLinks.map((link) => (
              <li key={link.key}>
                {link.panelId ? (
                  <a
                    href={`/${locale}#${link.panelId}`}
                    onClick={(event) => handlePanelLinkClick(event, link.panelId)}
                    className="link-underline-draw text-sm text-stone-600"
                  >
                    {tNav(link.key)}
                  </a>
                ) : (
                  <Link
                    href={link.href}
                    className="link-underline-draw text-sm text-stone-600"
                  >
                    {tNav(link.key)}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Contact column: logo sits UNDER the contact text (user
            2026-12-08, red-square screenshot) — no longer behind it.
            ~200px wide, left-aligned with the contact text (user
            2026-12-10 — starts at the same side as "Contactez-nous"
            and the lines under it), 21.5% opacity,
            mix-blend-multiply, so it fills the space below "Tunisie"
            without overpowering the column. (The 300px left-aligned
            version from 2026-12-09 was reverted at the user's word
            the same evening — "get it back like it was first".) */}
        <div className={`flex flex-col ${fillHeight ? "lg:min-h-0" : fullScreen ? "lg:min-h-0 lg:overflow-hidden" : ""}`}>
          <div className={fullScreen ? "lg:shrink-0" : undefined}>
            <h3 className="mb-4 font-display text-lg font-bold text-black">
              {tFooter("contactUs")}
            </h3>
            <ul className="space-y-2 text-sm text-stone-600">
              <li>
                <a
                  href={`tel:${siteConfig.phone.replace(/\s/g, "")}`}
                  className="link-underline-draw"
                >
                  {siteConfig.phone}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${siteConfig.email}`}
                  className="link-underline-draw max-md:break-all"
                >
                  {siteConfig.email}
                </a>
              </li>
              <li>{siteConfig.address}</li>
            </ul>
          </div>
          {/* In fill mode the logo fills the column height (user
              2026-12-10: bigger, so its bottom touches exactly the
              divider line above the bottom bar) and sits at the
              bottom-left of the column, aligned with the contact
              text. Width follows the height, capped at the column
              width so it never overflows. */}
          <div
            className={
              fillHeight
                ? "mt-6 flex justify-start lg:min-h-0 lg:flex-1 lg:items-end"
                : fullScreen ? "mt-6 flex justify-start lg:relative lg:mt-4 lg:min-h-0 lg:flex-1" : "mt-6 flex justify-start lg:mt-4"
            }
          >
            <Image
              src={siteConfig.assets.logo}
              alt=""
              width={286}
              height={439}
              className={
                fillHeight
                  ? "w-[120px] object-contain opacity-[0.215] mix-blend-multiply md:w-[200px] lg:h-full lg:w-auto lg:max-w-full lg:object-left-bottom"
                  : fullScreen ? "w-[120px] object-contain opacity-[0.215] mix-blend-multiply md:w-[200px] lg:absolute lg:inset-0 lg:h-full lg:w-full lg:object-left-bottom" : "w-[120px] object-contain opacity-[0.215] mix-blend-multiply md:w-[200px] lg:w-[110px]"
              }
            />
          </div>
        </div>

        <div
          className={
            fillHeight
              ? "flex min-h-[24rem] flex-col max-md:col-span-2 max-md:min-h-0 md:col-span-2 lg:col-span-1 lg:min-h-0"
              : fullScreen ? "flex min-h-[24rem] flex-col max-md:col-span-2 max-md:min-h-0 md:col-span-2 lg:col-span-1 lg:min-h-0 lg:overflow-hidden" : "flex min-h-[24rem] flex-col max-md:col-span-2 max-md:min-h-0 md:col-span-2 lg:col-span-1 lg:min-h-[18rem]"
          }
        >
          <h3 className={`mb-4 font-display text-lg font-bold text-black ${fullScreen ? "lg:shrink-0" : ""}`}>
            {tFooter("mapTitle")}
          </h3>
          <div className={fullScreen ? "flex min-h-0 flex-1 flex-col lg:relative" : "contents"}>
          <div
            className={
              fillHeight
                ? "min-h-[14rem] flex-1 overflow-hidden rounded-xl border border-stone-200 bg-white/70 shadow-sm md:min-h-[26rem] lg:min-h-[10rem]"
                : fullScreen ? "min-h-[22rem] flex-1 overflow-hidden rounded-xl border border-stone-200 bg-white/70 shadow-sm max-md:min-h-[14rem] md:min-h-[26rem] lg:absolute lg:inset-0 lg:min-h-0" : "min-h-[22rem] flex-1 overflow-hidden rounded-xl border border-stone-200 bg-white/70 shadow-sm max-md:min-h-[14rem] md:min-h-[26rem] lg:min-h-0"
            }
          >
            <CompanyMap
              className="h-full w-full"
              directionsLabel={tFooter("directions")}
              underlineDirections
            />
          </div>
          </div>
        </div>
      </div>

      <div className={`border-t border-stone-200 ${fillHeight ? "shrink-0" : fullScreen ? "lg:shrink-0" : ""}`}>
        <div
          className={`mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 md:flex-row lg:px-8 ${fillHeight ? "max-md:pr-12 lg:py-4" : "max-md:pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pr-48"}`}
        >
          <div className="flex gap-4">
            {socialItems.map(({ key, href }) => (
              <a
                key={key}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={tSocial(key)}
                className="link-underline-draw text-sm text-stone-600"
              >
                {tSocial(key)}
              </a>
            ))}
          </div>
          <p className="text-center text-xs text-stone-500">
            {tFooter("copyright", { year: new Date().getFullYear() })}
          </p>
        </div>
      </div>
    </footer>
  );
}
