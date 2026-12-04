"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import gsap from "gsap";
import { siteConfig } from "@/data/siteConfig";
import BrandLogo from "@/components/common/BrandLogo";

const SESSION_KEY = "mtc-loading-shown";

export default function LoadingScreen() {
  const t = useTranslations("loading");
  const [show, setShow] = useState(false);
  const [isClient, setIsClient] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const logoWrapperRef = useRef<HTMLDivElement>(null);
  const logoFrameRef = useRef<HTMLDivElement>(null);
  const brandMarkRef = useRef<HTMLDivElement>(null);
  const blackCurtainRef = useRef<HTMLDivElement>(null);
  const liquidContainerRef = useRef<HTMLDivElement>(null);

  const revealHome = () => {
    document.getElementById("mtc-home-content")?.classList.remove("invisible");
  };

  useEffect(() => {
    setIsClient(true);
    const alreadyShown = sessionStorage.getItem(SESSION_KEY);
    if (alreadyShown) {
      revealHome();
      return;
    }

    setShow(true);
    sessionStorage.setItem(SESSION_KEY, "true");
  }, []);

  useEffect(() => {
    if (!show) return;

    // Master GSAP timeline
    const tl = gsap.timeline({
      onComplete: () => {
        window.clearInterval(fillInterval);
        revealHome();
        setShow(false);
      },
    });

    // Safari can pause or interrupt long animation timelines when the tab
    // changes visibility. Never leave the homepage behind a permanent loader.
    const failsafeTimer = window.setTimeout(() => {
      window.clearInterval(fillInterval);
      revealHome();
      setShow(false);
    }, 8000);

    // Liquid fill is driven by a wall-clock interval, NOT by
    // GSAP's onUpdate: on the user's Safari the GSAP progress tween stalls
    // (the fill stays at 0% until the failsafe reveals the homepage), while
    // a Date.now() interval keeps filling even if GSAP pauses. The GSAP
    // timeline below only sequences the ending (Phase 3);
    // the 5s fill itself is the interval.
    const fillStart = Date.now();
    const fillInterval = window.setInterval(() => {
      const elapsed = (Date.now() - fillStart) / 1000;
      const val = Math.min((elapsed / 5.0) * 100, 100);
      if (liquidContainerRef.current) {
        // Rise from 0% to 106% so liquid completely covers the top of the logo
        liquidContainerRef.current.style.height = `${val * 1.06}%`;
      }
      if (val >= 100) window.clearInterval(fillInterval);
    }, 50);

    // Reset initial states
    if (liquidContainerRef.current) {
      liquidContainerRef.current.style.height = "0%";
    }
    tl.set(logoWrapperRef.current, { scale: 1, opacity: 1, y: 0 });

    // Phase 1 & 2: 5.0s slot for the fill (driven by the wall-clock
    // interval above, so the fill moves even if GSAP stalls).
    tl.to({}, { duration: 5.0 });

    // Phase 3 (TEST — Telha-style ending): the black curtain slides
    // straight up to reveal the hero, and the logo shrinks into the
    // navbar's spot so it stays as the header instead of floating away.
    // The logo move is measured at runtime against the navbar's own
    // logo image, so it lands in the same place on any screen size.
    tl.add(() => {
      const frame = logoFrameRef.current;
      const target = document.getElementById("mtc-navbar-logo-img");
      if (!frame || !target) return;
      const fr = frame.getBoundingClientRect();
      const tr = target.getBoundingClientRect();
      if (!fr.width || !fr.height || !tr.width || !tr.height) return;
      const scale = tr.height / fr.height;
      const dx = tr.left + tr.width / 2 - (fr.left + fr.width / 2);
      const dy = tr.top + tr.height / 2 - (fr.top + fr.height / 2);
      gsap.to(frame, {
        x: dx,
        y: dy,
        scale,
        duration: 0.9,
        ease: "power3.inOut",
      });
      // Quick crossfade at the end so the orange fill hands over to the
      // navbar's own logo in the same spot.
      gsap.to(frame, {
        opacity: 0,
        duration: 0.25,
        delay: 0.65,
        ease: "power1.out",
      });
    }, "+=0.1");

    // The black curtain lifts (straight slide-up, no curved wipe) while
    // the brand mark under the logo fades out.
    tl.to(
      blackCurtainRef.current,
      { yPercent: -100, duration: 0.9, ease: "power3.inOut" },
      "<"
    );
    tl.to(
      brandMarkRef.current,
      { opacity: 0, duration: 0.4, ease: "power1.out" },
      "<"
    );

    return () => {
      tl.kill();
      window.clearTimeout(failsafeTimer);
      window.clearInterval(fillInterval);
    };
  }, [show]);

  // Keep the black opening layer in the server-rendered HTML so the Hero
  // cannot flash before hydration starts the animation.
  if (isClient && !show) return null;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[9999] pointer-events-none overflow-hidden select-none"
      role="status"
      aria-live="polite"
      aria-label={t("text")}
    >
      {/* Hidden image to guarantee instant browser decode of the logo asset */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={siteConfig.assets.logo}
        alt=""
        className="hidden"
        aria-hidden="true"
      />

      {/* Black curtain: slides straight up to reveal the hero (TEST —
          Telha-style ending, replaces the old curved wipe). The curtain
          carries the black, so the container itself has no background. */}
      <div ref={blackCurtainRef} className="absolute inset-0 bg-black" />

      {/* Centered Content Container */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <div
          ref={logoWrapperRef}
          className="relative flex flex-col items-center justify-center transition-shadow duration-500"
          style={{ willChange: "transform, opacity, filter" }}
        >
          {/* Logo Frame: 140px width x 215px height (286x439 aspect ratio) */}
          <div
            ref={logoFrameRef}
            className="relative w-36 h-[221px] md:w-44 md:h-[270px]"
          >
            {/* 1. Neutral Base Silhouette: visible against black background */}
            <div
              className="absolute inset-0"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.22)",
                WebkitMaskImage: `url(${siteConfig.assets.logo})`,
                WebkitMaskSize: "contain",
                WebkitMaskRepeat: "no-repeat",
                WebkitMaskPosition: "center",
                maskImage: `url(${siteConfig.assets.logo})`,
                maskSize: "contain",
                maskRepeat: "no-repeat",
                maskPosition: "center",
              }}
            />

            {/* 2. Liquid Fill Layer: clipped by the exact same logo silhouette */}
            <div
              className="absolute inset-0"
              style={{
                WebkitMaskImage: `url(${siteConfig.assets.logo})`,
                WebkitMaskSize: "contain",
                WebkitMaskRepeat: "no-repeat",
                WebkitMaskPosition: "center",
                maskImage: `url(${siteConfig.assets.logo})`,
                maskSize: "contain",
                maskRepeat: "no-repeat",
                maskPosition: "center",
              }}
            >
              {/* Rising Fluid Container from bottom (0% to 106% height) */}
              <div
                ref={liquidContainerRef}
                className="absolute inset-x-0 bottom-0 overflow-hidden"
                style={{
                  height: "0%",
                  willChange: "height",
                }}
              >
                {/* Full-width water body */}
                <div className="relative w-full h-full bg-[#ef5d36]">
                  {/* Wave 2: Back Wave (Translucent coral/amber highlight) */}
                  <div
                    className="absolute -top-3.5 left-0 w-[300%] h-6 flex animate-[mtc-wave-back_2.4s_linear_infinite] pointer-events-none"
                    style={{ opacity: 0.65 }}
                  >
                    <svg
                      viewBox="0 0 600 24"
                      preserveAspectRatio="none"
                      className="w-1/3 h-full fill-[#ffa07a]"
                    >
                      <path d="M 0 12 Q 75 0 150 12 T 300 12 T 450 12 T 600 12 L 600 24 L 0 24 Z" />
                    </svg>
                    <svg
                      viewBox="0 0 600 24"
                      preserveAspectRatio="none"
                      className="w-1/3 h-full fill-[#ffa07a]"
                    >
                      <path d="M 0 12 Q 75 0 150 12 T 300 12 T 450 12 T 600 12 L 600 24 L 0 24 Z" />
                    </svg>
                    <svg
                      viewBox="0 0 600 24"
                      preserveAspectRatio="none"
                      className="w-1/3 h-full fill-[#ffa07a]"
                    >
                      <path d="M 0 12 Q 75 0 150 12 T 300 12 T 450 12 T 600 12 L 600 24 L 0 24 Z" />
                    </svg>
                  </div>

                  {/* Wave 1: Front Wave (Vibrant brand orange #ef5d36) */}
                  <div className="absolute -top-3 left-0 w-[300%] h-5 flex animate-[mtc-wave-front_1.7s_linear_infinite] pointer-events-none">
                    <svg
                      viewBox="0 0 600 20"
                      preserveAspectRatio="none"
                      className="w-1/3 h-full fill-[#ef5d36]"
                    >
                      <path d="M 0 10 Q 75 0 150 10 T 300 10 T 450 10 T 600 10 L 600 20 L 0 20 Z" />
                    </svg>
                    <svg
                      viewBox="0 0 600 20"
                      preserveAspectRatio="none"
                      className="w-1/3 h-full fill-[#ef5d36]"
                    >
                      <path d="M 0 10 Q 75 0 150 10 T 300 10 T 450 10 T 600 10 L 600 20 L 0 20 Z" />
                    </svg>
                    <svg
                      viewBox="0 0 600 20"
                      preserveAspectRatio="none"
                      className="w-1/3 h-full fill-[#ef5d36]"
                    >
                      <path d="M 0 10 Q 75 0 150 10 T 300 10 T 450 10 T 600 10 L 600 20 L 0 20 Z" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Brand mark below the logo */}
          <div
            ref={brandMarkRef}
            className="mt-8 flex flex-col items-center gap-2"
          >
            <BrandLogo size="sm" className="scale-[1.8] opacity-60" />
          </div>
        </div>
      </div>

      {/* Seamless looping wave keyframe animations */}
      <style jsx global>{`
        @keyframes mtc-wave-front {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-33.333%);
          }
        }
        @keyframes mtc-wave-back {
          0% {
            transform: translateX(-33.333%);
          }
          100% {
            transform: translateX(0);
          }
        }
      `}</style>
    </div>
  );
}
