import type { Transition, Variants } from "framer-motion";

export const CATALOGUE_SPRING = {
  type: "spring",
  stiffness: 260,
  damping: 34,
  mass: 0.9,
  bounce: 0,
} satisfies Transition;

export const CATALOGUE_FADE_TRANSITION = {
  duration: 0.35,
  ease: [0.22, 1, 0.36, 1],
} satisfies Transition;

export const CATALOGUE_FADE_VARIANTS = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
} satisfies Variants;

export const CATALOGUE_CONTENT_VARIANTS = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
} satisfies Variants;

export const CATALOGUE_CONTENT_TRANSITION = {
  visible: { ...CATALOGUE_FADE_TRANSITION, delay: 0.1 },
  exit: { duration: 0.12, ease: [0.22, 1, 0.36, 1] },
};

export const CATALOGUE_CAROUSEL_TRANSITION = {
  duration: 0.45,
  ease: [0.22, 1, 0.36, 1],
} satisfies Transition;

// Cascade (2026-12-07, user request: "Cascade" for every popup,
// desktop + mobile). The panel fades in and grows slightly; its
// contents appear one after another (title, then content, then
// buttons) via staggerChildren. The backdrop only fades (blur comes
// from the overlay's backdrop-blur class).
export const CASCADE_TRANSITION = {
  duration: 0.4,
  ease: [0.22, 1, 0.36, 1],
} satisfies Transition;

export const CASCADE_BACKDROP_VARIANTS = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
} satisfies Variants;

export const CASCADE_PANEL_VARIANTS = {
  hidden: { opacity: 0, scale: 0.96, y: 14 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { ...CASCADE_TRANSITION, staggerChildren: 0.07, delayChildren: 0.05 },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 8,
    transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
  },
} satisfies Variants;

// One step of the cascade: fades in and rises slightly. Use on the
// panel's direct motion children.
export const CASCADE_ITEM_VARIANTS = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, y: 6, transition: { duration: 0.15, ease: [0.22, 1, 0.36, 1] } },
} satisfies Variants;

// A cascade item that is also a stagger parent (e.g. the scroll
// container of a big popup): it fades in as one step, then its own
// motion children appear one after another.
export const CASCADE_GROUP_VARIANTS = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1], staggerChildren: 0.07, delayChildren: 0.04 },
  },
  exit: { opacity: 0, y: 6, transition: { duration: 0.15, ease: [0.22, 1, 0.36, 1] } },
} satisfies Variants;
