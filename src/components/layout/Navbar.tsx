"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "@/lib/i18n/routing";
import GhostButton from "@/components/common/GhostButton";
import BrandLogo from "@/components/common/BrandLogo";
import { siteConfig } from "@/data/siteConfig";
import LanguageSwitcher from "./LanguageSwitcher";
import { lockBodyScroll } from "@/lib/scrollLock";

const navItems = [
  { key: "accueil", href: "/" },
  { key: "apropos", href: "/a-propos" },
  { key: "usine", href: "#usine" },
  { key: "produits", href: "#produits" },
  { key: "configurateur", href: "#configurateur" },
  { key: "projets", href: "#projets" },
  { key: "blog", href: "#conseils" },
  { key: "devis", href: "/devis" },
  { key: "contact", href: "/contact" },
] as const;

// Two-row desktop navbar (2026-12-16, user, preview approved):
// thin top strip with Contact / Blog & Conseil + FR/EN,
// main row centre links below, big solid orange Catalogue button
// on the right. Below xl the single-row bar is unchanged; the
// mobile drawer keeps all nine links.
// Devis moved down beside Projets in the main row (2026-12-17, user).
const mainNavItems = navItems.filter((item) =>
  ["accueil", "apropos", "usine", "produits", "configurateur", "projets", "devis"].includes(item.key),
);
const topNavItems = [
  navItems.find((item) => item.key === "contact")!,
  navItems.find((item) => item.key === "blog")!,
];

// Homepage panels with a light (white) background — keep in sync with
// HOME_PANELS in HomePanelManager.tsx (isLight: true). Used to colour
// the navbar correctly on a refresh landing directly on one of them
// (/#conseils, /#faq, /#footer): the initial hash landing fires no
// panel-change event, so without this the navbar starts with white
// text over the white panel.
const LIGHT_PANEL_IDS = new Set(["accueil", "configurateur", "projets", "conseils", "faq", "footer", "produits", "usine"]);

const blackAtTopRoutes = [
  "/devis",
  "/contact",
  "/a-propos",
  "/catalogue",
  "/configurateur-cuisine",
  "/configurateur-tables",
  // 2026-11-22: the edge page (and the salon + bathroom pages,
  // same omission) — without this the nav starts white-on-
  // transparent over the light page background until you scroll.
  "/configurateur-bords",
  "/configurateur-salle-de-bain",
  "/configurateur-salon",
  // 2026-11-30: same omission on the boutique + the sink
  // configurators (live since 2026-11-29) + the photo configurator
  // + the console configurator — white nav text over the light
  // page background until you scroll.
  "/boutique",
  // 2026-12-10: Texture murale collection + product pages — same
  // light background.
  "/textures-murales",
  "/configurateur-photo",
  "/configurateur-vasque-lystra",
  "/configurateur-vasque-kyme",
  "/configurateur-meuble-vasque-simena",
  "/configurateur-console-lagine",
  "/configurateur-table-herakleia",
  "/configurateur-table-knidos",
  "/configurateur-table-nysa",
  // 2026-12-10: the two new side tables — same light background,
  // same omission (photo-only showrooms).
  "/configurateur-table-smyrna",
  "/configurateur-table-claros",
  // 2026-12-06: the 17 Boutique-only configurator pages — same
  // light background, same omission (photo-only showrooms).
  "/configurateur-table-gordion",
  "/configurateur-table-nicaea",
  "/configurateur-table-kibyra",
  "/configurateur-table-parion",
  "/configurateur-table-assos",
  "/configurateur-table-perge",
  "/configurateur-table-limyra",
  "/configurateur-table-priene",
  "/configurateur-table-laodicea",
  "/configurateur-console-xanthos",
  "/configurateur-console-miletus",
  "/configurateur-console-patara",
  "/configurateur-console-aigai",
  "/configurateur-baignoire-sinope",
  "/configurateur-baignoire-ephesus",
  "/configurateur-baignoire-melitene",
  "/configurateur-bureau-selge",
];

export default function Navbar() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const isHomePage =
    !pathname ||
    pathname === "/" ||
    pathname === "/fr" ||
    pathname === "/en" ||
    pathname === "/fr/" ||
    pathname === "/en/";
  const isCataloguePage = Boolean(
    pathname &&
      (pathname === "/catalogue" ||
        pathname.endsWith("/catalogue") ||
        pathname.endsWith("/catalogue/")),
  );
  // Stone Gallery pages (2026-12-12, user): the header is black with
  // white text, blending into the continuous black page; nav links
  // use the orange underline-draw hover and the footer stays as it is.
  const isStoneGalleryPage = Boolean(
    pathname && pathname.includes("/stone-gallery/"),
  );
  const useBlackAtTop = Boolean(
    pathname &&
      (blackAtTopRoutes.some(
        (route) =>
          pathname === route ||
          pathname.endsWith(route) ||
          pathname.endsWith(`${route}/`),
      ) ||
        // 2026-12-08: article pages (/conseils/[slug]) are white at the
        // top — without this the nav starts white-on-transparent over
        // the white page background until you scroll.
        pathname.includes("/conseils/") ||
        // 2026-12-09: same omission on the stone pages and the
        // /produits listing — white nav text over the light page
        // background until you scroll.
        pathname.includes("/produits") ||
        // 2026-12-10: same on the Texture murale product pages.
        pathname.includes("/textures-murales") ||
        // 2026-12-17: catalogue page — navbar text was white on the
        // light page, invisible; dark text at the top (user).
        isCataloguePage),
  );
  const [scrolled, setScrolled] = useState(false);
  // Hide on scroll down, back on scroll up (2026-12-18, user) —
  // only on the Boutique and Texture murale pages.
  const [navHidden, setNavHidden] = useState(false);
  const lastScrollY = useRef(0);
  const isHideOnScrollPage = Boolean(
    pathname &&
      (pathname.endsWith("/boutique") ||
        pathname.endsWith("/boutique/") ||
        pathname.endsWith("/textures-murales") ||
        pathname.endsWith("/textures-murales/")),
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activePanelId, setActivePanelId] = useState<string>("accueil");
  const [isPanelLight, setIsPanelLight] = useState(true);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("mtc-nav-visibility", { detail: { hidden: navHidden } }),
    );
  }, [navHidden]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 50);
      if (isHideOnScrollPage && !mobileOpen) {
        if (y > 160 && y > lastScrollY.current + 4) setNavHidden(true);
        else if (y < lastScrollY.current - 4 || y <= 160)
          setNavHidden(false);
      } else {
        setNavHidden(false);
      }
      lastScrollY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHideOnScrollPage, mobileOpen]);

  // Listen to homepage panel changes
  useEffect(() => {
    if (!isHomePage) return;

    const onPanelChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ index: number; id: string; isLight?: boolean }>;
      if (customEvent.detail) {
        setActivePanelId(customEvent.detail.id);
        setIsPanelLight(Boolean(customEvent.detail.isLight));
      }
    };

    // Sync from the current URL hash in case the panel manager's
    // initial broadcast fired before this listener was attached
    // (e.g. landing on /#produits from another page) — otherwise the
    // navbar keeps underlining "Accueil" while another panel is shown.
    // 2026-12-10: same gap for the panel's lightness — a refresh on
    // /#footer (or /#conseils /#faq) left the navbar with white text
    // over the white panel until you moved panels.
    const syncFromHash = () => {
      const hash = window.location.hash.replace("#", "");
      if (hash) {
        setActivePanelId(hash);
        setIsPanelLight(LIGHT_PANEL_IDS.has(hash));
      } else {
        setActivePanelId("accueil");
        setIsPanelLight(true);
      }
    };

    window.addEventListener("mtc-panel-change", onPanelChange);
    window.addEventListener("hashchange", syncFromHash);
    syncFromHash();
    // Re-sync on the next frame: on a refresh landing on /#footer the
    // first read can arrive before the hash / panel state has settled,
    // so the navbar stayed on its initial white text. By the next
    // frame the URL hash is final and this corrects it.
    const raf = requestAnimationFrame(syncFromHash);

    return () => {
      window.removeEventListener("mtc-panel-change", onPanelChange);
      window.removeEventListener("hashchange", syncFromHash);
      cancelAnimationFrame(raf);
    };
  }, [isHomePage]);

  // Mobile menu scroll lock (ref-counted with the homepage/popup
  // locks — see src/lib/scrollLock.ts).
  useEffect(() => {
    if (!mobileOpen) return;
    return lockBodyScroll();
  }, [mobileOpen]);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (isHomePage) {
      if (href === "/" || href === "#accueil") {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("mtc-goto-panel", { detail: { index: 0, id: "accueil" } }));
        setMobileOpen(false);
        return;
      }
      if (href.startsWith("#")) {
        e.preventDefault();
        const id = href.replace("#", "");
        window.dispatchEvent(new CustomEvent("mtc-goto-panel", { detail: { id } }));
        setMobileOpen(false);
        return;
      }
    }
    setMobileOpen(false);
  };

  const isLightMode = isStoneGalleryPage
    ? false
    : isHomePage
      ? isPanelLight
      : scrolled || useBlackAtTop;

  // On the full-bleed video panel (2026-11-29) the navbar is solid black
  // so it blends with the video instead of floating transparent over it.
  const isVideoPanel = isHomePage && activePanelId === "video";

  const navLinkClass = isStoneGalleryPage
    ? "text-white"
    : isLightMode
      ? "text-brand-dark/80"
      : "text-white/90";

  const renderDesktopLink = (
    item: (typeof navItems)[number],
    variant: "main" | "top",
  ) => {
    const isPanelActive =
      isHomePage &&
      ((item.href === "#" + activePanelId) ||
        (item.href === "/" && activePanelId === "accueil"));
    const sizeClass =
      variant === "top"
        ? "text-[11px] font-semibold uppercase tracking-[0.18em]"
        : "text-sm font-semibold";
    const linkClass = isPanelActive
      ? `link-underline-draw link-underline-draw--active whitespace-nowrap text-brand-orange font-bold ${sizeClass}`
      : `link-underline-draw whitespace-nowrap ${sizeClass} ${navLinkClass}`;

    return item.href.startsWith("#") ? (
      isHomePage ? (
        <a
          key={item.key}
          href={item.href}
          onClick={(e) => handleNavClick(e, item.href)}
          className={linkClass}
        >
          {t(item.key)}
        </a>
      ) : (
        <Link key={item.key} href={`/${item.href}`} className={linkClass}>
          {t(item.key)}
        </Link>
      )
    ) : (
      <Link
        key={item.key}
        href={item.href}
        onClick={(e) => handleNavClick(e, item.href)}
        className={linkClass}
      >
        {t(item.key)}
      </Link>
    );
  };

  // Thin top strip (xl+ only): Devis · Contact · Blog & Conseil ·
  // FR/EN, right-aligned, divider line under it.
  const topStrip = (
    <div
      className={`hidden h-8 w-full items-center justify-end gap-7 px-10 xl:flex ${
        isLightMode && !isStoneGalleryPage
          ? "border-b border-black/10"
          : "border-b border-white/15"
      }`}
    >
      <nav className="flex items-center gap-7 whitespace-nowrap" aria-label="Top">
        {topNavItems.map((item) => renderDesktopLink(item, "top"))}
      </nav>
      <LanguageSwitcher
        variant="plain"
        light={isLightMode && !isStoneGalleryPage}
      />
    </div>
  );


  // MENU word button + mobile drawer, shared by the main header and
  // the catalogue-page header (catalogue got the MENU button on
  // mobile 2026-12-15, user request; its desktop header stays
  // logo-only, so the button is hidden at md+ there via the wrapper).
  const renderMenuButton = (forceDark: boolean) => (
      <button
        type="button"
        className="relative z-50 flex h-11 w-11 max-md:w-[76px] md:h-10 md:w-10 flex-col items-center justify-center gap-1.5 xl:hidden cursor-pointer"
        onClick={() => setMobileOpen((v) => !v)}
        aria-label={mobileOpen ? t("menuClose") : t("menuOpen")}
        aria-expanded={mobileOpen}
      >
        {/* MENU word button (mobile only, user 2026-12-15,
            style 2 from the navbar luxury test page, gold
            changed to brand orange): the word rolls up to
            FERMER/CLOSE and an orange vein line draws under
            it while the menu is open. Burger lines stay for
            md-xl (tablet), desktop nav untouched. */}
        <span className="relative hidden max-md:block" aria-hidden="true">
          <span className="block h-4 overflow-hidden">
            <span
              className={`flex flex-col items-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileOpen ? "-translate-y-4" : "translate-y-0"}`}
            >
              <span className={`h-4 whitespace-nowrap text-[11px] font-semibold uppercase leading-4 tracking-[0.24em] ${forceDark ? "text-brand-dark" : isStoneGalleryPage ? "text-white" : isLightMode ? "text-brand-dark" : "text-white"}`}>
                {t("menuWord")}
              </span>
              <span className="h-4 whitespace-nowrap text-[11px] font-semibold uppercase leading-4 tracking-[0.24em] text-brand-orange">
                {t("menuCloseWord")}
              </span>
            </span>
          </span>
          <svg
            className="absolute -bottom-1.5 left-0 h-[6px] w-full"
            viewBox="0 0 76 6"
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              d="M1 4 C 20 1, 38 6, 75 2"
              stroke="#ef5d36"
              strokeWidth="1.4"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={mobileOpen ? 0 : 1}
              style={{ opacity: mobileOpen ? 1 : 0, transition: "stroke-dashoffset 700ms cubic-bezier(0.22,1,0.36,1), opacity 200ms" }}
            />
          </svg>
        </span>
        <span
          className={`block h-0.5 w-6 max-md:hidden transition-all ${forceDark || isLightMode || mobileOpen ? "bg-brand-dark" : "bg-white"} ${mobileOpen ? "translate-y-2 rotate-45" : ""}`}
        />
        <span
          className={`block h-0.5 w-6 max-md:hidden transition-all ${forceDark || isLightMode || mobileOpen ? "bg-brand-dark" : "bg-white"} ${mobileOpen ? "opacity-0" : ""}`}
        />
        <span
          className={`block h-0.5 w-6 max-md:hidden transition-all ${forceDark || isLightMode || mobileOpen ? "bg-brand-dark" : "bg-white"} ${mobileOpen ? "-translate-y-2 -rotate-45" : ""}`}
        />
      </button>
  );

  const mobileDrawer = (
<AnimatePresence>
  {mobileOpen && (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-40 bg-black/50 xl:hidden"
        onClick={() => setMobileOpen(false)}
      />
      <motion.nav
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 280 }}
        className="fixed inset-y-0 right-0 z-40 flex w-[min(100%,20rem)] flex-col bg-brand-dark p-6 pt-20 xl:hidden"
        data-modal="true"
        aria-label="Mobile"
      >
        {navItems.map((item, i) => {
          const isPanelActive =
            isHomePage &&
            ((item.href === "#" + activePanelId) ||
              (item.href === "/" && activePanelId === "accueil"));

          return (
            <motion.div
              key={item.key}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              {item.href.startsWith("#") ? (
                isHomePage ? (
                  <a
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item.href)}
                    className={`group block border-b border-white/10 py-4 text-lg ${
                      isPanelActive ? "text-brand-orange font-bold" : "text-white"
                    }`}
                  >
                    <span className={`link-underline-draw ${isPanelActive ? "link-underline-draw--active" : ""}`}>{t(item.key)}</span>
                  </a>
                ) : (
                  <Link
                    href={`/${item.href}`}
                    onClick={() => setMobileOpen(false)}
                    className="group block border-b border-white/10 py-4 text-lg text-white"
                  >
                    <span className="link-underline-draw">{t(item.key)}</span>
                  </Link>
                )
              ) : (
                <Link
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.href)}
                  className={`group block border-b border-white/10 py-4 text-lg ${
                    isPanelActive ? "text-brand-orange font-bold" : "text-white"
                  }`}
                >
                  <span className={`link-underline-draw ${isPanelActive ? "link-underline-draw--active" : ""}`}>{t(item.key)}</span>
                </Link>
              )}
            </motion.div>
          );
        })}
        <div className="mt-6">
          <GhostButton
            href="/catalogue"
            onClick={() => setMobileOpen(false)}
            variant="orangeWhite"
            size="md"
            fullWidth
            className="scale-[1.1]"
          >
            {t("catalogue")}
          </GhostButton>
        </div>
      </motion.nav>
    </>
  )}
</AnimatePresence>
  );

  return (
    <>
      <header
        // Solid bar on light homepage panels (2026-12-08): window never
        // scrolls on the homepage (body overflow hidden), so `scrolled`
        // stayed false and the navbar stayed transparent over the white
        // footer panel — scrolling content showed through it and got
        // "cut" behind it. Light panels now get the same solid bar as a
        // scrolled page. Dark panels keep the transparent float-over
        // design.
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 max-md:pt-[env(safe-area-inset-top)] ${
          navHidden ? "-translate-y-full" : "translate-y-0"
        } ${
          isStoneGalleryPage
            ? "border-b border-white/10 bg-black"
            : isVideoPanel
              ? "bg-black"
              : scrolled || (isHomePage && isPanelLight)
                ? "bg-white/95 shadow-md backdrop-blur-md"
                : "bg-transparent"
        }`}
      >
        {topStrip}
        <div className="flex w-full items-center justify-between gap-3 px-4 py-2.5 sm:gap-4 sm:px-8 sm:py-3 lg:px-10 xl:py-2">
          <Link
            href="/"
            onClick={(e) => handleNavClick(e, "/")}
            className="flex min-w-0 items-center gap-2 max-md:overflow-hidden sm:gap-3"
          >
            <Image
              id="mtc-navbar-logo-img"
              src={siteConfig.assets.logo}
              alt=""
              width={48}
              height={48}
              className="h-[26px] w-auto shrink-0 sm:h-10 md:h-12"
              priority
            />
            <BrandLogo size="sm" />
          </Link>

          <nav className="hidden shrink-0 items-center gap-6 whitespace-nowrap 2xl:gap-8 xl:flex" aria-label="Main">
            {mainNavItems.map((item) => renderDesktopLink(item, "main"))}
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* FR/EN lives in the top strip at xl+; below xl it
                stays here in the single row. */}
            <div className="xl:hidden">
              <LanguageSwitcher />
            </div>
            {/* max-md:hidden! needs the ! : GhostButton's own base
                class is inline-flex, which beats a plain `hidden`
                in stylesheet order, so the button showed at 390px
                despite hidden md:inline-flex. Catalogue stays
                reachable below md via the mobile menu drawer.
                At xl+ the big solid button below replaces it. */}
            <GhostButton
              href="/catalogue"
              variant={isLightMode ? "orangeOnLight" : "orangeWhite"}
              size="sm"
              className="max-md:hidden! md:inline-flex xl:hidden! px-4! py-1.5! text-[10px]! md:px-5! md:py-2! md:text-[12px]!"
            >
              {t("catalogue")}
            </GhostButton>
            <Link
              href="/catalogue"
              className="hidden items-center bg-brand-orange px-9 py-3 text-[13px] font-semibold uppercase tracking-[0.18em] text-white transition-colors hover:bg-brand-orange/85 xl:inline-flex"
            >
              {t("catalogue")}
            </Link>
            {renderMenuButton(false)}
          </div>
        </div>
      </header>

      {mobileDrawer}
    </>
  );
}
