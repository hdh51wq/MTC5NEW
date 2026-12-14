"use client";

import { memo, useCallback, useEffect, useRef, useState, type TouchEvent } from "react";
import { motion } from "framer-motion";
import { CATALOGUE_CAROUSEL_TRANSITION } from "@/lib/motion";

// Which stones get the dual (white + dark) watermark (2026-12-07):
// EVERY stone except the Alpinus pair. It started as light colours
// only (?v=112–117: blanc, then beige/rose/gris/jaune/orange +
// Marron Imperador Clair), but the user asked for the dark layer on
// the rest too — Baltic Brown, Travertin Noce (brun), Onyx
// Fantastique, Rosso Levanto (rouge), all vert, all multicolore.
// On dark stone the dark copy is invisible anyway, so it costs
// nothing there; on mid-tones (mid-grey, mid-green, banded onyx)
// it gives the marks a second chance to read where the white
// marks alone wash out. The marks are faint, so the dark copy
// never overpowers a stone — it only adds grey where the stone
// is light enough to show it.
// EXCEPTION: Alpinus + Alpinus White stay white-only — on their busy
// texture (amber crystals, black shards, mottling) the dark marks
// fragment and read as scratches/stains. Single source of truth
// for the popup and the collection page.
export function shouldUseDualWatermark(color: string, id: string) {
  if (id === "quartzite-alpinus" || id === "quartzite-alpinus-2") {
    return false;
  }
  return true;
}

// Which stones get the halo glow (2026-12-07, user request): the
// dark/busy/speckled stones where the sharp marks stay invisible
// even with both layers (?v=118 check: Baltic Brown, Travertin
// Noce, Rosso Levanto, Vert Alpin, Gris Perla, Rosa Porrino all
// invisible) — all gris, all vert, all multicolore, plus the named
// stones Baltic Brown, Travertin Noce, Jaune Topaze, Patagonia,
// Rosa Porrino, Onyx Fantastique, Rosso Levanto. Light/plain
// stones keep the clean look without a halo.
const HALO_WATERMARK_COLORS = new Set(["gris", "vert", "multicolore"]);
const HALO_WATERMARK_SLUGS = new Set([
  "granit-baltic-brown",
  "travertin-noce",
  "granit-jaune-topaze",
  "patagonia",
  "granit-rosa-porrino",
  "onyx-fantastique",
  "marbre-rosso-levanto",
]);

// Stones with NO halo (2026-12-07, user request): the user wants the
// watermark clear on these with no white glow — the halo's light
// ring washes the black marks out when the image is downscaled to
// thumbnail size, so these stones get the sharp marks only (black
// file, no glow). Checked first, so it wins over the colour/slug
// rules below.
const NO_HALO_WATERMARK_SLUGS = new Set([
  "marbre-green-forest",
  "marbre-azul-macaubas",
  "marbre-grey-foussana",
  "marbre-gris-bardiglio",
  "marbre-rosso-levanto",
  "marbre-vert-alpin",
  "marbre-vert-ming",
  "granit-orissa-bleu",
  "granit-bleu-sodalite",
  "granit-baltic-brown",
  "quartzite-alpinus-2",
  "quartzite-alpinus",
  "patagonia",
  "travertin-noce",
]);

export function shouldUseWatermarkHalo(color: string, id: string) {
  if (NO_HALO_WATERMARK_SLUGS.has(id)) return false;
  return HALO_WATERMARK_COLORS.has(color) || HALO_WATERMARK_SLUGS.has(id);
}

// Which stones get the BLACK watermark file (2026-12-07, user
// request — his exact list, nothing else): public/watermark-black.jpg,
// the same marks darkened much harder from the original (×4.0:
// darkest parts pure black, mid marks dark grey, field still pure
// white). On these dark/busy/speckled stones the normal file's
// marks stay invisible even at ×2.6 (?v=120 check); the black file
// makes the dark marks near-black AND the inverted white marks
// near-white, so both directions read. The other stones keep the
// normal file — nothing else changes.
const BLACK_WATERMARK_SLUGS = new Set([
  "marbre-khadel-clair",
  "marbre-brown-forest",
  "marbre-green-forest",
  "marbre-green-guatemala",
  "marbre-grey-foussana",
  "marbre-gris-bardiglio",
  "marbre-jurassic",
  "marbre-rosso-levanto",
  "marbre-rouge-alicante",
  "marbre-vert-alpin",
  "marbre-vert-antigua",
  "marbre-vert-guatemala",
  "marbre-vert-ming",
  "marbre-white-beauty",
  "marbre-azul-macaubas",
  "granit-orissa-bleu",
  "granit-bleu-sodalite",
  "granit-gris-perla",
  "granit-jaune-topaze",
  "granit-baltic-brown",
  "granit-rosa-porrino",
  "onyx-fantastique",
  "onyx-vert-pakistan",
  "onyx-vert-2",
  "quartzite-alpinus-2",
  "quartzite-alpinus",
  "travertin-noce",
]);

export function shouldUseBlackWatermark(id: string) {
  return BLACK_WATERMARK_SLUGS.has(id);
}

// Which stones carry the watermark BAKED into the card photo
// (2026-12-07, user request — he made the images himself): for
// these 14 stones the card's first photo is the user's own
// watermarked version (<slug>-wm.webp), so the live CSS watermark
// overlay is switched OFF for them — otherwise the card would show
// two sets of marks (his clear baked-in ones plus the faint live
// ones at different positions). The 3D slab keeps the original
// texture (product.image), so only the card changes.
const BAKED_WATERMARK_SLUGS = new Set([
  "marbre-green-forest",
  "marbre-azul-macaubas",
  "marbre-grey-foussana",
  "marbre-gris-bardiglio",
  "marbre-rosso-levanto",
  "marbre-vert-alpin",
  "marbre-vert-ming",
  "granit-orissa-bleu",
  "granit-bleu-sodalite",
  "granit-baltic-brown",
  "quartzite-alpinus-2",
  "quartzite-alpinus",
  "patagonia",
  "travertin-noce",
]);

export function shouldUseBakedWatermark(id: string) {
  return BAKED_WATERMARK_SLUGS.has(id);
}


function ChevronLeftIcon() {
  return <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><polyline points="15 18 9 12 15 6" /></svg>;
}

function ChevronRightIcon() {
  return <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><polyline points="9 18 15 12 9 6" /></svg>;
}

export type CatalogueImageCarouselProps = {
  images: string[];
  alt: string;
  expanded: boolean;
  onToggle: () => void;
  // Aspect of the image when the card is collapsed. Defaults to 4/3;
  // the Notre Collection popup passes a square 1/1
  // (2026-11-29, user request: image a little bigger in the card).
  collapsedAspect?: string;
  // Aspect of the image when the card is opened. Defaults to 16/9;
  // the Notre Collection popup passes a taller 4/3
  // (2026-11-29, user request: opened image bigger too).
  expandedAspect?: string;
  // Portrait shots (2026-12-05): shown whole with object-contain
  // instead of cropped to fill the frame. The Usine popup passes
  // USINE_PORTRAIT_IMAGES; other popups pass nothing.
  portraitImages?: ReadonlySet<string>;
  // Bottom-anchored shots (2026-12-13, Les Finitions popup): square
  // scene photos cropped by the 4/3 / 16/9 frame lose their bottom
  // when centred — these render object-bottom so the crop comes off
  // the top instead. Finitions passes images.slice(1); the first
  // texture close-up stays centred.
  bottomImages?: ReadonlySet<string>;
  // Watermark (2026-12-07, user request): the MTC watermark image the
  // user sent (public/watermark.jpg — column logo + "MARBRERIE TUNIS
  // CARTHAGE" + Arabic line, 6 marks across the field). Its marks
  // were darkened twice in the file itself with the user's approval
  // (?v=117 ×1.8, ?v=118 ×2.0 — original backed up at
  // ~/workspace/watermark-original-2026-12-07.jpg). Only the Notre
  // Collection popup passes this — the collection page, Usine and
  // Projets popups stay clean.
  watermark?: boolean;
  // Dual watermark (2026-12-07, user request — white stones first,
  // then all light colours): adds one copy of the same image blended
  // multiply (dark marks) on top of the white screen marks. White
  // marks are invisible on light stone (white on white), so the
  // dark copy is what makes the marks read there; on dark stone
  // the dark copy is invisible and the white marks do the work.
  // Single copy since ?v=117: the file's marks were darkened in
  // the file itself (user-approved), so one pass is enough.
  watermarkDual?: boolean;
  // Halo glow (2026-12-07, user request — dark/busy/speckled
  // stones only, see shouldUseWatermarkHalo): a blurred,
  // brightened, inverted copy blended screen under the sharp
  // layers, so each mark carries a soft light ring that reads
  // where the thin sharp marks camouflage into the stone.
  watermarkHalo?: boolean;
  // Black watermark file (2026-12-07, user request — his exact
  // list, see shouldUseBlackWatermark): uses
  // public/watermark-black.jpg instead of /watermark.jpg in all
  // three layers (screen, multiply, halo).
  watermarkBlack?: boolean;
  // Controlled index (2026-12-10, Les Finitions popup): when the
  // parent passes `index` + `onIndexChange`, the carousel uses them
  // instead of its own state — so a card can change the photo from
  // its own arrow button without expanding, and collapsing does NOT
  // reset the photo. All other callers pass nothing and keep the
  // internal state + reset-on-collapse.
  index?: number;
  onIndexChange?: (nextIndex: number) => void;
};


const CatalogueImageCarousel = memo(function CatalogueImageCarousel({
  images,
  alt,
  expanded,
  onToggle,
  collapsedAspect = "aspect-[4/3]",
  expandedAspect = "aspect-[16/9]",
  portraitImages,
  bottomImages,
  watermark,
  watermarkDual,
  watermarkHalo,
  watermarkBlack,
  index: controlledIndex,
  onIndexChange,
}: CatalogueImageCarouselProps) {
  const [internalIndex, setInternalIndex] = useState(0);
  // Controlled index (2026-12-10, Les Finitions popup): when the
  // parent passes `index` + `onIndexChange`, the carousel is
  // controlled — its own arrows and the card's arrow button both
  // drive the same index, and collapsing does NOT reset it, so the
  // card keeps the photo the user picked. Every other caller passes
  // nothing and keeps the internal state + reset-on-collapse.
  const controlled = controlledIndex !== undefined;
  const index = controlled ? controlledIndex : internalIndex;
  const setIndex = useCallback(
    (update: number | ((value: number) => number)) => {
      const resolve = (current: number) =>
        typeof update === "function" ? update(current) : update;
      if (controlled) {
        onIndexChange?.(resolve(controlledIndex));
      } else {
        setInternalIndex(resolve);
      }
    },
    [controlled, controlledIndex, onIndexChange],
  );
  const touchStartX = useRef<number | null>(null);
  const hasMultiple = images.length > 1;

  useEffect(() => {
    if (!expanded && !controlled) setIndex(0);
  }, [expanded, controlled, setIndex]);

  const prev = useCallback(() => {
    setIndex((value) => (value - 1 + images.length) % images.length);
  }, [images.length, setIndex]);

  const next = useCallback(() => {
    setIndex((value) => (value + 1) % images.length);
  }, [images.length, setIndex]);

  useEffect(() => {
    if (!hasMultiple || typeof window === "undefined") return;
    const previous = images[(index - 1 + images.length) % images.length];
    const following = images[(index + 1) % images.length];
    [previous, following].forEach((src) => {
      const image = new window.Image();
      image.decoding = "async";
      image.src = src;
    });
  }, [hasMultiple, images, index]);

  const onTouchStart = useCallback((event: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  }, []);

  const onTouchEnd = useCallback((event: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || !hasMultiple) return;
    const delta = event.changedTouches[0]?.clientX - touchStartX.current;
    if (Math.abs(delta) > 40) {
      if (delta > 0) prev();
      else next();
    }
    touchStartX.current = null;
  }, [hasMultiple, next, prev]);

  const onKeyDown = useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onToggle();
    }
  }, [onToggle]);

  const visibleIndexes = Array.from(new Set([
    (index - 1 + images.length) % images.length,
    index,
    (index + 1) % images.length,
  ]));

  return (
    <div
      className={`relative cursor-pointer overflow-hidden bg-black ${
        expanded ? expandedAspect : collapsedAspect
      }`}
      role="button"
      tabIndex={0}
      aria-expanded={expanded}
      aria-label={expanded ? `Collapse ${alt}` : `Expand ${alt}`}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      onKeyDown={onKeyDown}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {visibleIndexes.map((imageIndex) => (
        <motion.img
          key={`${alt}-${imageIndex}`}
          src={images[imageIndex]}
          alt={imageIndex === index ? alt : ""}
          aria-hidden={imageIndex === index ? undefined : true}
          loading="lazy"
          decoding="async"
          className={`pointer-events-none absolute inset-0 h-full w-full ${
            portraitImages?.has(images[imageIndex]) ? "object-contain" : bottomImages?.has(images[imageIndex]) ? "object-cover object-bottom" : "object-cover"
          }`}
          initial={{ opacity: imageIndex === index ? 1 : 0 }}
          animate={{ opacity: imageIndex === index ? 1 : 0 }}
          transition={CATALOGUE_CAROUSEL_TRANSITION}
        />
      ))}

      {watermark && watermarkHalo ? (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 mix-blend-screen">
          {/* Halo glow (2026-12-07, user request — dark/busy/speckled
              stones only): a blurred, brightened, inverted copy of
              the same image, blended screen, UNDER the sharp layers.
              The blur spreads each mark into a soft light ring
              around it, so the mark's shape reads on dark, veined
              or speckled stone where the thin sharp marks
              camouflage into the stone's own pattern (?v=118 check:
              Baltic Brown, Travertin Noce, Rosso Levanto, Vert
              Alpin, Gris Perla, Rosa Porrino all invisible with
              sharp marks only). The inverted field is black, so
              screen makes it a no-op away from the marks;
              brightening (1.6×) keeps the blurred ring strong
              enough to read. Rendered first so the sharp layers
              sit on top. Blend on the wrapper (see the screen
              layer's lesson). */}
          <img
            src={watermarkBlack ? "/watermark-black.jpg" : "/watermark.jpg"}
            alt=""
            className="h-full w-full object-cover"
            style={{ filter: "invert(1) brightness(1.6) blur(3px)" }}
          />
        </div>
      ) : null}
      {watermark ? (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 mix-blend-screen">
          {/* User's watermark image (2026-12-07), used exactly as sent —
              the file is never edited. It is a JPG, so its white field
              is not transparent: invert turns the white field black and
              the light-grey marks dark grey, then screen blend makes
              black invisible and the marks read as subtle white marks
              over the stone — the same transparent-white look as the
              old DOM watermark, without touching the file. Full-frame
              cover: the image already carries 6 marks spread across
              its field.
              LESSON (2026-12-07, ?v=110 failed this): the blend mode
              MUST sit on this positioned wrapper, not on the img
              inside it. The wrapper's z-10 makes it a stacking
              context, so a blend on the img blends against the
              wrapper's transparent background instead of the photo —
              the inverted image then composites normally and its black
              field veils every light stone grey. Blending the wrapper
              itself blends against the photo, where black is a no-op. */}
          <img
            src={watermarkBlack ? "/watermark-black.jpg" : "/watermark.jpg"}
            alt=""
            className="h-full w-full object-cover invert"
          />
        </div>
      ) : null}
      {watermark && watermarkDual ? (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 mix-blend-multiply">
          {/* Dark copy of the same image (2026-12-07, light stones):
              the plain image, blended multiply — its white field is a
              no-op and the marks darken the stone, so they read on
              light stone where the white screen marks are invisible.
              Single copy again since ?v=117: the file's marks were
              darkened in the file itself (user-approved), so one
              pass is enough — the doubled pass from ?v=116 would now
              be near-black. Blend on the wrapper (see the screen
              layer's lesson): a blend on the img would be isolated
              by the wrapper's z-10. */}
          <img
            src={watermarkBlack ? "/watermark-black.jpg" : "/watermark.jpg"}
            alt=""
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}

      {hasMultiple && expanded ? (
        <>
          <button type="button" onClick={(event) => { event.stopPropagation(); prev(); }} className="absolute left-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-brand-dark shadow-sm transition-colors hover:bg-brand-orange hover:text-white active:bg-brand-orange active:text-white focus:outline-none focus:ring-2 focus:ring-brand-orange/60" aria-label="Previous image"><ChevronLeftIcon /></button>
          <button type="button" onClick={(event) => { event.stopPropagation(); next(); }} className="absolute right-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/90 text-brand-dark shadow-sm transition-colors hover:bg-brand-orange hover:text-white active:bg-brand-orange active:text-white focus:outline-none focus:ring-2 focus:ring-brand-orange/60" aria-label="Next image"><ChevronRightIcon /></button>
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
            {images.map((_, imageIndex) => <span key={imageIndex} className={`h-1.5 rounded-full ${imageIndex === index ? "w-4 bg-brand-orange" : "w-1.5 bg-white/70"}`} />)}
          </div>
        </>
      ) : null}
    </div>
  );
});

export default CatalogueImageCarousel;
