"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQuoteBasket } from "@/components/devis/QuoteBasketContext";
import { flyQuoteArrow } from "@/lib/flyQuoteArrow";
import {
  LectureBanner,
  SceneActions,
} from "@/components/configurator/SceneActions";
import {
  downloadSceneImage,
  isLectureSearch,
  plainSceneHref,
  readSceneSearch,
} from "@/lib/configurator/sceneShare";
import { configuratorMarbles } from "@/data/configuratorMarbles";
import {
  EDGE_MARBLE_PROFILES,
  EDGE_MARBLE_SLUGS,
  EDGE_PROFILES,
  EDGE_PROFILE_PHOTOS,
  edgeLayerUrl,
  type EdgeMarbleId,
  type EdgeProfileId,
} from "@/data/edgeProfiles";
import type { Locale, Product } from "@/types/content";
import { localized } from "@/types/content";
import EdgeSceneComposer from "@/components/configurator/EdgeSceneComposer";
import EdgeProfileDiagram from "@/components/configurator/EdgeProfileDiagram";

// ---------------------------------------------------------------------------
// Countertop Edge Profiles (2026-11-22) — the island-corner photo
// (1638x2048). ONE surface — the countertop — but TWO choices: the
// marble (Calacatta / Marron Emperador) and the edge profile (13 MSI
// profiles). Each combo is one transparent layer from Blob
// (layers/edge/<marble>-<profile>.webp), drawn over the original
// photo by EdgeSceneComposer. The cabinets, dappled light and slatted
// island base never change.
// 22 of the 26 combos are wired: all 13 Calacatta + 9 Marron. The 4
// Marron profiles the AI could never cut right (bullnose,
// double-bevel, step-half-bullnose, bevel-bullnose) are simply not
// offered when Marron is picked — switching to Marron while one of
// them is selected resets the profile to Eased. The add-to-quote
// button quotes the selected marble (the profile is a finish choice
// on that stone). Hotspots are dots only (2026-11-21): one on the
// top surface (marble picker), one on the edge face (profile picker).
// Mask + layer work lives in ~/workspace/sam-edge-profiles/.
// ---------------------------------------------------------------------------

const REFERENCE_IMAGE =
  "/configurateur/photo-edge/edge-kitchen-2026.webp";

const MARBLE_DOT = { left: "50%", top: "38%" };
const PROFILE_DOT = { left: "65%", top: "49%" };

function HotspotDot({
  left,
  top,
  label,
  active,
  onClick,
}: {
  left: string;
  top: string;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  // Hotspot labels (2026-11-23, user request): the name pill above
  // the dot is visible on arrival; clicking the hotspot hides ITS
  // label (only the dot stays) until the page is refreshed — the
  // hidden flag lives in component state, so a refresh (a fresh
  // mount) brings the name back.
  const [labelHidden, setLabelHidden] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        setLabelHidden(true);
        onClick();
      }}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-2 transition"
      style={{ left, top }}
    >
      {!labelHidden ? (
        <span
          className={`absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm ${
            active ? "bg-brand-orange" : "bg-black/55"
          }`}
        >
          {label}
        </span>
      ) : null}
      <span className="relative flex h-[9px] w-[9px] shrink-0">
        {!active ? (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
        ) : null}
        <span
          className={`relative inline-flex h-[9px] w-[9px] rounded-full shadow ring-1 ring-black/40 ${
            active ? "bg-brand-orange" : "bg-white"
          }`}
        />
      </span>
    </button>
  );
}

export default function EdgeShowroom({ locale }: { locale: Locale }) {
  const t = useTranslations("configuratorEdge");
  const toolT = useTranslations("configurator.tool");
  const activeLocale = useLocale() as Locale;
  const displayLocale = locale ?? activeLocale;

  const marbles = useMemo(
    () =>
      (Object.keys(EDGE_MARBLE_SLUGS) as EdgeMarbleId[])
        .map((id) =>
          configuratorMarbles.find(
            (product) => product.slug === EDGE_MARBLE_SLUGS[id],
          ),
        )
        .filter((product): product is Product => Boolean(product)),
    [],
  );

  const calacatta =
    marbles.find((product) => product.slug === EDGE_MARBLE_SLUGS.calacatta) ??
    marbles[0];
  const [selectedMarble, setSelectedMarble] = useState<Product>(calacatta);
  const [selectedProfile, setSelectedProfile] =
    useState<EdgeProfileId>("eased");
  // Download + share (2026-11-23): the scene wrapper holds the
  // composer's canvas (download exports it, watermarked); lecture
  // mode is a shared scene opened read-only (?lecture=1).
  const sceneWrapRef = useRef<HTMLDivElement>(null);
  const [lecture, setLecture] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const selectedMarbleId = (
    Object.keys(EDGE_MARBLE_SLUGS) as EdgeMarbleId[]
  ).find((id) => EDGE_MARBLE_SLUGS[id] === selectedMarble.slug) ?? "calacatta";

  const availableProfiles = useMemo(
    () =>
      EDGE_PROFILES.filter((profile) =>
        EDGE_MARBLE_PROFILES[selectedMarbleId].includes(profile.id),
      ),
    [selectedMarbleId],
  );

  // Marron offers only 9 profiles: if the current profile is one of
  // the 4 missing ones, fall back to Eased (which exists for both).
  const handleSelectMarble = (product: Product) => {
    setSelectedMarble(product);
    const id = (Object.keys(EDGE_MARBLE_SLUGS) as EdgeMarbleId[]).find(
      (key) => EDGE_MARBLE_SLUGS[key] === product.slug,
    );
    if (id && !EDGE_MARBLE_PROFILES[id].includes(selectedProfile)) {
      setSelectedProfile("eased");
    }
  };

  const {
    addCatalogueProduct,
    isCatalogueProductSelected,
    canAddCatalogueProduct,
  } = useQuoteBasket();
  const inQuote = isCatalogueProductSelected(selectedMarble);
  const canAdd = canAddCatalogueProduct(selectedMarble);
  const handleAdd = (event: React.MouseEvent<HTMLElement>) => {
    if (inQuote || !canAdd) return;
    addCatalogueProduct(selectedMarble);
    flyQuoteArrow(event.currentTarget);
  };

  // Download (2026-11-23): export the composer's canvas as a PNG
  // with the company logo + name watermarked in the corner.
  const handleDownload = async () => {
    const canvas = sceneWrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    setDownloading(true);
    try {
      await downloadSceneImage(
        canvas,
        `marbrerie-tunis-carthage-bords-${selectedMarble.slug}-${selectedProfile}.png`,
      );
    } finally {
      setDownloading(false);
    }
  };

  // Share (2026-11-23): the current choices as short query params;
  // buildShareUrl adds lecture=1 so the recipient opens it read-only.
  const shareParams: Record<string, string | undefined> = {
    m: selectedMarble.slug,
    profil: selectedProfile,
  };

  const [activeSection, setActiveSection] = useState<
    "marble" | "profile" | null
  >(null);
  const [highlighted, setHighlighted] = useState<
    "marble" | "profile" | null
  >(null);
  // Oval-layout port (2026-11-25, user request): one list at a
  // time — Marbre / Profil — like the tables, kitchen and bathroom
  // scenes. The tab state lives here so the hotspots can open the
  // matching tab.
  const [edgeTab, setEdgeTab] = useState<"marble" | "profile">("marble");
  const marbleSectionRef = useRef<HTMLDivElement>(null);
  const profileSectionRef = useRef<HTMLDivElement>(null);
  const highlightTimerRef = useRef<number | undefined>(undefined);

  const focusSection = (section: "marble" | "profile") => {
    setActiveSection(section);
    setEdgeTab(section);
    (section === "marble"
      ? marbleSectionRef
      : profileSectionRef
    ).current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setHighlighted(section);
    window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlighted(null);
    }, 2000);
  };

  useEffect(() => {
    return () => window.clearTimeout(highlightTimerRef.current);
  }, []);

  // Share link (2026-11-23): restore a shared scene from the URL and
  // switch to lecture (read-only) mode when ?lecture=1 is present.
  // Only values that exist in this scene's own lists are applied.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const search = readSceneSearch();
    if (isLectureSearch(search)) setLecture(true);
    const marble = search.get("m");
    if (marble) {
      const match = configuratorMarbles.find(
        (product) => product.slug === marble,
      );
      if (match) setSelectedMarble(match);
    }
    const profil = search.get("profil");
    if (profil) {
      const match = EDGE_PROFILES.find((profile) => profile.id === profil);
      if (match) setSelectedProfile(match.id);
    }
  }, []);

  const highlightClass = (section: "marble" | "profile") =>
    highlighted === section
      ? "-m-3 bg-brand-orange/5 p-3 ring-2 ring-brand-orange"
      : "";

  // The selected profile object (for the "Votre scène" block).
  const selectedProfileObj =
    EDGE_PROFILES.find((profile) => profile.id === selectedProfile) ??
    EDGE_PROFILES[0];

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 pb-8 pt-24 md:px-8 md:pt-28">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold text-brand-dark md:text-4xl">
            {t("title")}
          </h1>
          {!lecture && (
            <p className="mt-2 font-serif text-base leading-relaxed text-brand-dark/75">
              {t("description")}
            </p>
          )}
        </div>
      </div>

      {lecture ? (
        <LectureBanner
          labels={{
            title: t("lectureTitle"),
            text: t("lectureText"),
            createOwn: t("createOwnScene"),
          }}
          createHref={plainSceneHref()}
        />
      ) : null}

      {/* Oval-layout port (2026-11-25, user request): narrow 440px
          scene column + wide panel, 30px gap — like the tables,
          kitchen and bathroom scenes. */}
      <div
        className={
          lecture
            ? "mt-5 grid items-start gap-5"
            : "mt-5 grid items-start gap-5 gap-x-[30px] lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]"
        }
      >
        <div className="lg:sticky lg:top-24">
          {/* Lecture (shared scene, 2026-12-02): the panel is gone,
              so the scene would stretch to the full container width
              and stand taller than the viewport. Cap it so it fits:
              height = viewport minus the header, title and banner
              (~18rem desktop, ~26rem on a phone where the banner
              wraps), width follows from the photo's aspect (1638/2048). */}
          <div
            className={`relative mx-auto w-full overflow-hidden rounded-3xl bg-[#1c1a18] shadow-xl${
              lecture
                ? " max-w-[calc(100dvh_-_18rem)] max-md:max-w-[calc(100dvh_-_26rem)]"
                : ""
            }`}
          >
            <div
              ref={sceneWrapRef}
              className="relative mx-auto aspect-square w-full transition-opacity duration-500"
            >
              <EdgeSceneComposer
                baseImage={EDGE_PROFILE_PHOTOS[selectedProfile] ?? REFERENCE_IMAGE}
                edgeLayer={edgeLayerUrl(selectedMarbleId, selectedProfile)}
                alt={t("referenceAlt")}
              />
              {!lecture ? (
              <div className="absolute inset-0 z-10" aria-hidden={false}>
                <HotspotDot
                  left={MARBLE_DOT.left}
                  top={MARBLE_DOT.top}
                  label={t("marbleLabel")}
                  active={activeSection === "marble"}
                  onClick={() => focusSection("marble")}
                />
                <HotspotDot
                  left={PROFILE_DOT.left}
                  top={PROFILE_DOT.top}
                  label={t("profileLabel")}
                  active={activeSection === "profile"}
                  onClick={() => focusSection("profile")}
                />
              </div>
              ) : null}
            </div>
          </div>
          {!lecture ? (
            <SceneActions
              onDownload={handleDownload}
              shareParams={shareParams}
              downloading={downloading}
              darkDownload
              labels={{
                download: t("downloadScene"),
                share: t("shareScene"),
                copied: t("linkCopied"),
              }}
            />
          ) : null}
        </div>

        {!lecture ? (
        <aside className="flex flex-col gap-5">
          {/* Oval-layout port (2026-11-25, user request): one list at
              a time — Marbre / Profil — like the tables, kitchen and
              bathroom scenes. */}
          <div
            className="flex gap-5 border-b border-black/10"
            role="tablist"
            aria-label={t("title")}
          >
            {(
              [
                { id: "marble", label: t("marbleLabel") },
                { id: "profile", label: t("profileLabel") },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={edgeTab === tab.id}
                onClick={() => setEdgeTab(tab.id)}
                className={`-mb-px border-b-2 pb-2 font-display text-sm font-bold uppercase tracking-[0.18em] transition ${
                  edgeTab === tab.id
                    ? // Active tab underline (2026-11-24, user
                      // request): orange, the logo colour.
                      "border-brand-orange text-brand-dark"
                    : "border-transparent text-brand-dark/45 hover:text-brand-dark"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {/* Marbre: the 2 stones as round swatches (like the other
              scenes' marble lists) + detail line + black quote
              button. The section stays mounted but hidden when the
              Profil tab is open. */}
          <div
            ref={marbleSectionRef}
            className={`scroll-mt-28 rounded-2xl transition-all duration-500 ${highlightClass("marble")}${edgeTab !== "marble" ? " hidden" : ""}`}
          >
            <h2 className="font-display text-lg font-bold text-brand-dark">
              {t("marbleLabel")}
            </h2>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {marbles.map((product) => {
                const active = product.slug === selectedMarble.slug;
                return (
                  <span key={product.slug} className="group relative">
                    <button
                      type="button"
                      onClick={() => handleSelectMarble(product)}
                      aria-pressed={active}
                      aria-label={localized(product.name, displayLocale)}
                      title={localized(product.name, displayLocale)}
                      className={`block h-[45px] w-[45px] overflow-hidden rounded-full transition ${
                        active
                          ? "ring-[3px] ring-black"
                          : "ring-1 ring-black/15 hover:ring-2 hover:ring-black/40"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={product.image}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </button>
                    <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden w-44 -translate-x-1/2 rounded-xl bg-white p-3 text-left shadow-xl ring-1 ring-black/10 group-hover:block">
                      <span className="block font-display text-sm font-bold text-brand-dark">
                        {localized(product.name, displayLocale)}
                      </span>
                      <span className="block text-xs text-brand-dark/60">
                        {localized(product.tag, displayLocale)}
                      </span>
                    </span>
                  </span>
                );
              })}
            </div>
            <p className="mt-4 border-t border-black/10 pt-3">
              <span className="font-display text-lg font-bold text-brand-dark">
                {localized(selectedMarble.name, displayLocale)}
              </span>
              <span className="block text-xs text-brand-dark/60">
                {localized(selectedMarble.tag, displayLocale)}
              </span>
            </p>
            <div className="mt-4">
              {/* Oval-layout port (2026-11-25): solid black button
                  with white text, instead of the orange ghost button.
                  Same label, size and disabled behaviour. */}
              <button
                type="button"
                disabled={inQuote || !canAdd}
                onClick={handleAdd}
                className="lux-btn lux-double-frame w-full transition disabled:cursor-not-allowed disabled:opacity-60"
              >
                {inQuote ? toolT("addedToQuote") : toolT("addToQuote")}
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-brand-dark/65">
              {t("marbleNote")}
            </p>
          </div>

          {/* Profil: the 13 profile cards with their cross-section
              diagrams, in a wider grid now that the panel is wide.
              The section stays mounted but hidden when the Marbre
              tab is open. */}
          <div
            ref={profileSectionRef}
            className={`scroll-mt-28 rounded-2xl transition-all duration-500 ${highlightClass("profile")}${edgeTab !== "profile" ? " hidden" : ""}`}
          >
            <h2 className="font-display text-lg font-bold text-brand-dark">
              {t("profileLabel")}
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-3">
              {availableProfiles.map((profile) => {
                const active = profile.id === selectedProfile;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => setSelectedProfile(profile.id)}
                    aria-pressed={active}
                    className={`group overflow-hidden rounded-2xl border-2 bg-[#f4f1ea] text-center shadow-sm transition hover:shadow-md ${
                      active
                        ? "border-brand-orange"
                        : "border-black/[0.06] hover:border-brand-orange/50"
                    }`}
                  >
                    {/* Cross-section diagram (2026-11-25, user
                        request): the card shows the profile's 2D
                        cross-section drawing instead of the full-scene
                        photo — the full-scene thumbnails all looked
                        the same, because the profile is only a thin
                        strip on the edge. The drawing makes the shape
                        unmistakable. */}
                    <span className="flex aspect-[16/10] w-full items-center justify-center bg-[#f4f1ea] px-5 py-2">
                      <EdgeProfileDiagram
                        profileId={profile.id}
                        className="h-full w-full"
                      />
                    </span>
                    <span className="block px-3 py-2">
                      {/* Long names (Moulure spéciale de pointe …)
                          wrap to two lines, never truncated; the
                          reserved two-line height keeps every card
                          the same height (2026-12-27, user OK). */}
                      <span className="flex min-h-[2.7em] items-center justify-center text-[11px] font-semibold uppercase leading-[1.35] tracking-[0.18em] text-brand-dark [overflow-wrap:anywhere]">
                        {localized(profile.name, displayLocale)}
                      </span>
                      <span className="mt-1 block min-h-[2.5em] text-xs leading-snug text-brand-dark/60">
                        {localized(profile.description, displayLocale)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-brand-dark/65">
              {t("profileNote")}
            </p>
          </div>

          {/* Oval-layout port (2026-11-25): "Votre scène" — the
              current picks (or the defaults) for Marbre / Profil,
              always visible whatever tab is open. It reads the same
              state as the scene, so it updates live. */}
          <div className="rounded-2xl bg-white p-4 ring-1 ring-black/10">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-brand-dark">
              {t("yourScene")}
            </h2>
            <dl className="mt-3 space-y-2">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                  {t("marbleLabel")}
                </dt>
                <dd className="text-right font-display text-sm font-bold text-brand-dark">
                  {localized(selectedMarble.name, displayLocale)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-xs uppercase tracking-wide text-brand-dark/60">
                  {t("profileLabel")}
                </dt>
                <dd className="text-right font-display text-sm font-bold text-brand-dark">
                  {localized(selectedProfileObj.name, displayLocale)}
                </dd>
              </div>
            </dl>
          </div>
          <p className="text-xs leading-relaxed text-brand-dark/65">
            {t("surfacesNote")}
          </p>
        </aside>
        ) : null}
      </div>
    </div>
  );
}
