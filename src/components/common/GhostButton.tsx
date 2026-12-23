"use client";

import React, { forwardRef } from "react";
import { Link } from "@/lib/i18n/routing";

const LocalizedLink = Link as unknown as React.ForwardRefExoticComponent<
  React.AnchorHTMLAttributes<HTMLAnchorElement> &
    { href: string } &
    React.RefAttributes<HTMLAnchorElement>
>;

export type GhostButtonVariant =
  | "black"
  | "orange"
  | "white"
  | "orangeWhite"
  | "orangeOnLight"
  | "blackOrange";
export type GhostButtonSize = "sm" | "md" | "lg";
export type GhostButtonRounded = "full" | "xl" | "lg" | "md" | "none";

export interface GhostButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: GhostButtonVariant;
  size?: GhostButtonSize;
  rounded?: GhostButtonRounded;
  href?: string;
  target?: string;
  rel?: string;
  download?: boolean | string;
  isLoading?: boolean;
  fullWidth?: boolean;
  className?: string;
  // Fill effect (2026-12-10, luxury buttons): "rise" is the default —
  // the fill rises from the bottom on hover (Rising Stone Fill).
  // "none" skips the fill entirely, for buttons that carry their own
  // hover effect (e.g. lux-double-frame on devis/contact buttons).
  fillEffect?: "rise" | "none";
  children: React.ReactNode;
}

const variantStyles: Record<
  GhostButtonVariant,
  {
    border: string;
    text: string;
    hoverText: string;
    fill: string;
    line: string;
    focusRing: string;
  }
> = {
  // Test-page look (2026-12-10, luxury buttons): the shared base is
  // near-black #1c1913 on transparent, ivory #f4f0e6 text on hover.
  // The test page has no orange button, so the orange variant renders
  // as the same dark luxury style — the variant prop stays so no
  // caller changes, but the colour is the test page's, not the
  // site's orange.
  black: {
    border: "border-[#1c1913]",
    text: "text-[#1c1913]",
    hoverText: "group-hover:text-[#f4f0e6] group-active:text-[#f4f0e6]",
    fill: "bg-[#1c1913]",
    line: "bg-[#b08d4f]",
    focusRing: "focus-visible:ring-[#1c1913]/30",
  },
  orange: {
    border: "border-[#1c1913]",
    text: "text-[#1c1913]",
    hoverText: "group-hover:text-[#f4f0e6] group-active:text-[#f4f0e6]",
    fill: "bg-[#1c1913]",
    line: "bg-[#b08d4f]",
    focusRing: "focus-visible:ring-[#1c1913]/30",
  },
  white: {
    border: "border-[#f4f0e6]",
    text: "text-[#f4f0e6]",
    hoverText: "group-hover:text-[#1c1913] group-active:text-[#1c1913]",
    fill: "bg-[#f4f0e6]",
    line: "bg-[#b08d4f]",
    focusRing: "focus-visible:ring-white/40",
  },
  // Orange fill on a dark background (2026-12-10, user — homepage):
  // the section CTAs sit on dark photos, so the dark luxury text was
  // unreadable there. White/ivory text and border at rest, brand
  // orange #ef5d36 rising fill on hover (the "black animation" turned
  // orange), text stays white over the orange, ivory line.
  orangeWhite: {
    border: "border-[#f4f0e6]",
    text: "text-[#f4f0e6]",
    hoverText: "group-hover:text-white group-active:text-white",
    fill: "bg-[#ef5d36]",
    line: "bg-[#f4f0e6]",
    focusRing: "focus-visible:ring-white/40",
  },
  // Orange on a light background (2026-12-12, user — navbar
  // CATALOGUE button): orange text and border at rest, the same
  // brand-orange rising fill on hover, text turns white. No black
  // anywhere — the CATALOGUE button rises orange in both navbar
  // modes (orangeWhite on dark, orangeOnLight on light).
  blackOrange: {
    border: "border-[#1c1913]",
    text: "text-[#1c1913]",
    hoverText: "group-hover:text-white group-active:text-white",
    fill: "bg-[#ef5d36]",
    line: "bg-[#f4f0e6]",
    focusRing: "focus-visible:ring-[#ef5d36]/40",
  },
  orangeOnLight: {
    border: "border-[#ef5d36]",
    text: "text-[#ef5d36]",
    hoverText: "group-hover:text-white group-active:text-white",
    fill: "bg-[#ef5d36]",
    line: "bg-[#f4f0e6]",
    focusRing: "focus-visible:ring-[#ef5d36]/40",
  },
};

const sizeStyles: Record<GhostButtonSize, string> = {
  // Test-page padding: 19px 36px (md/lg). sm is the same style,
  // smaller. text-[12px] is literal — Tailwind text-xs on this site
  // is 14.4px (body +20% rule), not the test page's 12px.
  sm: "px-6 py-3 text-[12px]",
  md: "px-9 py-[19px] text-[12px]",
  lg: "px-9 py-[19px] text-[12px]",
};

const roundedStyles: Record<GhostButtonRounded, string> = {
  full: "rounded-full",
  xl: "rounded-xl",
  lg: "rounded-lg",
  md: "rounded-md",
  none: "rounded-none",
};

export const GhostButton = forwardRef<
  HTMLButtonElement | HTMLAnchorElement,
  GhostButtonProps
>(function GhostButton(
  {
    variant = "black",
    size = "md",
    rounded = "none",
    href,
    target,
    rel,
    download,
    isLoading = false,
    fullWidth = false,
    disabled = false,
    className = "",
    fillEffect = "rise",
    children,
    type = "button",
    ...rest
  },
  ref,
) {
  const currentVariant = variantStyles[variant] ?? variantStyles.black;
  const currentSize = sizeStyles[size] ?? sizeStyles.md;
  const currentRounded = roundedStyles[rounded] ?? roundedStyles.full;

  const containerClasses = [
    // Test-page base (2026-12-10): Jost (inherited), 12px, weight 400,
    // tracking .24em widening to .3em on hover, uppercase, square.
    "group relative inline-flex items-center justify-center overflow-hidden border bg-transparent font-normal uppercase tracking-[0.24em] hover:tracking-[0.3em] active:tracking-[0.3em] select-none transition-all duration-300 ease-out focus:outline-none focus-visible:ring-2 isolate",
    currentVariant.border,
    currentVariant.focusRing,
    currentSize,
    currentRounded,
    fullWidth ? "w-full" : "w-fit",
    disabled || isLoading
      ? "cursor-not-allowed opacity-60"
      : "cursor-pointer active:scale-[0.98]",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  // Rising Stone Fill (2026-12-10, luxury buttons): the fill rises
  // from the bottom on hover, instead of sweeping left-right, and a
  // 1px gold line draws across the bottom (test-page ::after).
  const fillEnabled = fillEffect !== "none";
  const fillActive = fillEnabled && !disabled && !isLoading;
  const fillSweepClasses = [
    "pointer-events-none absolute inset-0 translate-y-full transition-transform duration-350 ease-[cubic-bezier(0.22,1,0.36,1)]",
    currentVariant.fill,
    fillActive
      ? "group-hover:translate-y-0 group-focus-visible:translate-y-0 group-active:translate-y-0"
      : "group-hover:translate-y-full",
  ]
    .filter(Boolean)
    .join(" ");

  const goldLineClasses = [
    "pointer-events-none absolute inset-x-0 bottom-0 z-10 h-px scale-x-0 transition-transform duration-350 ease-[cubic-bezier(0.22,1,0.36,1)]",
    currentVariant.line,
    fillActive ? "group-hover:scale-x-100 group-focus-visible:scale-x-100 group-active:scale-x-100" : "",
  ]
    .filter(Boolean)
    .join(" ");

  // A disabled button never gets its fill sweep, so its text must
  // not turn white on hover either — white text on a light page is
  // unreadable. Keep the base colour when disabled or loading.
  // Same when the fill is off (lux-double-frame buttons): the text
  // stays its base colour, the frame does the talking.
  const contentClasses = [
    "relative z-10 inline-flex items-center justify-center gap-2 transition-colors duration-300 font-normal",
    disabled || isLoading || !fillEnabled
      ? currentVariant.text
      : `${currentVariant.text} ${currentVariant.hoverText}`,
  ]
    .filter(Boolean)
    .join(" ");

  const innerContent = (
    <>
      {fillEnabled ? (
        <>
          <span aria-hidden="true" className={fillSweepClasses} />
          <span aria-hidden="true" className={goldLineClasses} />
        </>
      ) : null}
      <span className={contentClasses}>
        {isLoading && (
          <span
            className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
            aria-hidden="true"
          />
        )}
        {children}
      </span>
    </>
  );

  if (href) {
    const isExternal =
      Boolean(target === "_blank") ||
      Boolean(download) ||
      href.startsWith("http://") ||
      href.startsWith("https://") ||
      href.startsWith("mailto:") ||
      href.startsWith("tel:");

    if (isExternal) {
      return (
        <a
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={href}
          target={target}
          rel={target === "_blank" ? (rel ?? "noopener noreferrer") : rel}
          download={download}
          className={containerClasses}
          {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
        >
          {innerContent}
        </a>
      );
    }

    return (
      <LocalizedLink
        ref={ref as React.Ref<HTMLAnchorElement>}
        href={href}
        className={containerClasses}
        {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {innerContent}
      </LocalizedLink>
    );
  }

  return (
    <button
      ref={ref as React.Ref<HTMLButtonElement>}
      type={type}
      disabled={disabled || isLoading}
      className={containerClasses}
      {...rest}
    >
      {innerContent}
    </button>
  );
});

export default GhostButton;
