"use client";

import { useTranslations } from "next-intl";

export interface PanelInfo {
  id: string;
  nameKey: string;
  defaultLabel: string;
  isLight?: boolean;
}

interface PanelIndicatorProps {
  panels: PanelInfo[];
  activeIndex: number;
  onSelect: (index: number) => void;
  isLightActive?: boolean;
}

export default function PanelIndicator({
  panels,
  activeIndex,
  onSelect,
  isLightActive = false,
}: PanelIndicatorProps) {
  const t = useTranslations("nav");
  const progress = panels.length > 1 ? activeIndex / (panels.length - 1) : 0;
  const active = panels[activeIndex];
  const activeLabel = active
    ? t.has(active.nameKey)
      ? t(active.nameKey)
      : active.defaultLabel
    : "";

  return (
    <aside
      aria-label="Navigation des sections"
      className="fixed right-3 md:right-7 top-1/2 z-40 -translate-y-1/2 select-none max-md:right-2"
    >
      <div className="relative flex h-[46dvh] w-10 flex-col items-center">
        {/* vein track */}
        <div
          className="absolute left-1/2 top-0 h-full w-[7px] -translate-x-1/2 overflow-hidden rounded-full shadow-inner ring-1 ring-black/25"
          style={{
            backgroundImage: "url(/materiaux/marbre/marbre-noir-portoro.webp)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        {/* orange fill grows */}
        <div
          className="absolute left-1/2 top-0 w-[7px] -translate-x-1/2 rounded-full bg-[#ef5d36]/85 shadow-[0_0_10px_rgba(239,93,54,0.55)] transition-all duration-700 ease-out"
          style={{ height: `${progress * 100}%` }}
        />
        {/* section ticks (clickable) */}
        {panels.map((panel, index) => {
          const label = t.has(panel.nameKey) ? t(panel.nameKey) : panel.defaultLabel;
          const top = panels.length > 1 ? (index / (panels.length - 1)) * 100 : 0;
          return (
            <button
              key={panel.id}
              type="button"
              onClick={() => onSelect(index)}
              aria-label={`Aller à la section ${label}`}
              aria-current={activeIndex === index ? "true" : undefined}
              className="group absolute left-1/2 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center focus:outline-none"
              style={{ top: `${top}%` }}
            >
              <span
                className={`block h-1.5 w-1.5 rotate-45 transition-all duration-300 group-hover:scale-150 ${
                  index <= activeIndex
                    ? "bg-[#ef5d36]"
                    : isLightActive
                      ? "bg-brand-dark/40"
                      : "bg-white/50"
                }`}
              />
            </button>
          );
        })}
        {/* diamond marker + section label */}
        <div
          className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ease-out"
          style={{ top: `${progress * 100}%` }}
        >
          <span
            className="block h-4 w-4 rotate-45 border-2 border-[#ef5d36] shadow-[0_0_12px_rgba(239,93,54,0.7)]"
            style={{
              backgroundImage: "url(/materiaux/marbre/marbre-noir-portoro.webp)",
              backgroundSize: "cover",
            }}
          />
          <span
            className={`absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] shadow-md transition-colors duration-500 max-md:hidden ${
              isLightActive ? "bg-brand-dark text-white" : "bg-white text-brand-dark"
            }`}
          >
            {activeLabel}
          </span>
        </div>
      </div>
    </aside>
  );
}
