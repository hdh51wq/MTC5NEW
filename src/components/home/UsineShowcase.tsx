"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import GhostButton from "@/components/common/GhostButton";
import UsineCataloguePopup from "./UsineCataloguePopup";

gsap.registerPlugin(ScrollTrigger, SplitText);

// Homepage Usine preview (2026-11-17): a single photo, not a loop —
// the user asked for just the bridge-saw photo here. Keep the array
// form so more slides can be added back later (the auto-advance
// below only runs when there is more than one slide).
const USINE_SLIDES = ["/usine/decoupe/debiteuse-a-pont-1.webp"] as const;
const SLIDE_INTERVAL = 5000;

interface UsineShowcaseProps {
  isActive?: boolean;
}

export default function UsineShowcase({ isActive }: UsineShowcaseProps) {
  const t = useTranslations("usine");
  const sectionRef = useRef<HTMLDivElement>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [catalogueOpen, setCatalogueOpen] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (isActive === false) return;
    // Single slide: no auto-advance (nothing to loop to).
    if (USINE_SLIDES.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % USINE_SLIDES.length);
    }, SLIDE_INTERVAL);

    return () => clearInterval(timer);
  }, [isActive]);

  useEffect(() => {
    // If isActive is explicitly controlled (panel mode)
    if (typeof isActive === "boolean") {
      if (!isActive) return;

      let split: SplitText | null = null;
      const ctx = gsap.context(() => {
        split = SplitText.create(".usine-heading", {
          type: "words,lines",
          mask: "words",
        });

        gsap.from(split.words, {
          y: "100%",
          opacity: 0,
          duration: 0.8,
          stagger: 0.04,
          ease: "power3.out",
        });

        gsap.from(".usine-animate", {
          y: 35,
          opacity: 0,
          duration: 0.8,
          stagger: 0.12,
          ease: "power3.out",
        });
      }, sectionRef);

      return () => {
        split?.revert();
        ctx.revert();
      };
    }

    // Fallback if standalone mode without panel controller
    let split: SplitText | null = null;
    const ctx = gsap.context(() => {
      split = SplitText.create(".usine-heading", {
        type: "words,lines",
        mask: "words",
      });

      gsap.from(split.words, {
        y: "100%",
        opacity: 0,
        duration: 0.8,
        stagger: 0.04,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 75%",
          once: true,
        },
      });

      gsap.from(".usine-animate", {
        y: 40,
        opacity: 0,
        duration: 0.8,
        stagger: 0.15,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 75%",
          once: true,
        },
      });
    }, sectionRef);

    return () => {
      split?.revert();
      ctx.revert();
    };
  }, [isActive]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { clientX, clientY, currentTarget } = e;
    const rect = currentTarget.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width - 0.5;
    const y = (clientY - rect.top) / rect.height - 0.5;
    setMousePos({ x, y });
  };

  return (
    <>
      {/* Full-bleed background layout (2026-11-29): the same concept as
          Produits and Configurateur 3D — the bridge-saw photo is the
          whole page background, with a dark overlay and the title,
          description and button centred on top of it. */}
      <div
        ref={sectionRef}
        onMouseMove={handleMouseMove}
        className="relative flex h-full min-h-[100dvh] w-full items-center justify-center overflow-hidden px-4 py-8 text-center max-md:bg-[#141210]"
      >
        {/* Parallax background with mouse tracking & subtle scaling */}
        {/* Mobile blurred fill (user 2026-12-13) */}
        <div className="absolute inset-0 hidden overflow-hidden max-md:block" aria-hidden>
          <Image src={USINE_SLIDES[0]} alt="" fill className="scale-110 object-cover blur-2xl brightness-[0.55]" sizes="100vw" quality={40} />
        </div>
        <motion.div
          className="absolute inset-0 max-md:inset-x-0 max-md:top-[calc(50%-62.5vw)] max-md:bottom-auto max-md:aspect-[4/5] max-md:h-auto"
          animate={{
            x: mousePos.x * -20,
            y: mousePos.y * -20,
            scale: isActive ? 1.05 : 1,
          }}
          transition={{
            x: { type: "spring", stiffness: 100, damping: 20 },
            y: { type: "spring", stiffness: 100, damping: 20 },
            scale: { duration: 1.2, ease: "easeOut" },
          }}
          aria-hidden
        >
          {USINE_SLIDES.map((src, index) => (
            <div
              key={src}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                index === currentSlide ? "opacity-100" : "opacity-0"
              }`}
            >
              <Image
                src={src}
                alt=""
                fill
                className="object-cover max-md:object-[52%_50%]"
                sizes="(max-width: 767px) 100vw, 100vw"
                quality={75}
                loading="lazy"
              />
            </div>
          ))}
        </motion.div>

        <div className="absolute inset-0 bg-black/65 pointer-events-none" aria-hidden />

        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center text-white max-md:pr-12 lg:px-8">
          <h2
            className="usine-heading font-display text-3xl font-bold sm:text-4xl md:text-5xl"
            style={{ textShadow: "0 4px 6px rgba(0, 0, 0, 0.3)" }}
          >
            {t("title")}
          </h2>

          <p
            className="usine-animate mx-auto mt-4 max-w-2xl text-base leading-relaxed text-white/90 sm:mt-6 sm:text-lg"
            style={{ textShadow: "0 2px 4px rgba(0, 0, 0, 0.3)" }}
          >
            {t("description")}
          </p>

          <div className="usine-animate mt-8 inline-block sm:mt-10">
            <GhostButton
              variant="orangeWhite"
              size="lg"
              onClick={() => setCatalogueOpen(true)}
            >
              {t("cta")}
            </GhostButton>
          </div>
        </div>
      </div>

      <UsineCataloguePopup open={catalogueOpen} onClose={() => setCatalogueOpen(false)} />
    </>
  );
}
