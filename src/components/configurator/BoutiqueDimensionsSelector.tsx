"use client";

import {
  formatDimension,
  type BoutiqueDimensionValue,
} from "@/data/boutiqueDimensions";

// DLA Stone style dimensions selector (user, 2026-12-10): a
// "DIMENSIONS" heading with a grid of selectable size cards, plus a
// "CUSTOM DIMENSIONS" block with Width / Depth / Height inputs, placed
// directly above the "Ajouter ce marbre à mon devis" button on every
// product configurator page. The selected card is black with white
// text, like DLA's. No prices — the site has no per-size pricing yet.
// Controlled: the parent holds the chosen dimension and shows it in
// "Votre scène". Typing a custom size selects it; picking a catalogue
// size clears the custom inputs.

const EMPTY_CUSTOM = { width: "", depth: "", height: "" };

export default function BoutiqueDimensionsSelector({
  sizes,
  value,
  onChange,
}: {
  sizes: string[];
  value: BoutiqueDimensionValue;
  onChange: (value: BoutiqueDimensionValue) => void;
}) {
  if (sizes.length === 0) return null;
  const custom =
    value.kind === "custom" ? value : { ...EMPTY_CUSTOM };

  const setCustom = (patch: Partial<typeof EMPTY_CUSTOM>) => {
    onChange({
      kind: "custom",
      width: patch.width ?? custom.width,
      depth: patch.depth ?? custom.depth,
      height: patch.height ?? custom.height,
    });
  };

  return (
    <div className="mt-4 border-t border-black/10 pt-4">
      <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-[0.18em] text-brand-dark">
        Dimensions
        <span
          title="Rectangulaire : L × P × H (longueur × profondeur × hauteur). Rond : Ø × H (diamètre × hauteur). Toutes les mesures sont en centimètres."
          className="flex h-4 w-4 cursor-help items-center justify-center rounded-full border border-black/25 text-[10px] font-bold text-brand-dark/60"
        >
          ?
        </span>
      </h3>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {sizes.map((size) => {
          const active =
            value.kind === "standard" && value.size === size;
          return (
            <button
              key={size}
              type="button"
              onClick={() => onChange({ kind: "standard", size })}
              aria-pressed={active}
              className={`rounded-lg border px-3 py-2.5 text-left text-xs leading-relaxed transition ${
                active
                  ? "border-black bg-black text-white"
                  : "border-black/15 bg-white text-brand-dark hover:border-black/40"
              }`}
            >
              {formatDimension(size)}
            </button>
          );
        })}
      </div>

      <div className="mt-4 rounded-xl border border-black/10 p-3">
        <h4 className="font-display text-xs font-bold uppercase tracking-[0.18em] text-brand-dark">
          Dimensions sur mesure
        </h4>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <label className="block">
            <span className="block text-xs text-brand-dark/60">
              Largeur (cm)
            </span>
            <input
              type="number"
              min={1}
              inputMode="decimal"
              value={custom.width}
              onChange={(e) => setCustom({ width: e.target.value })}
              className="mt-1 w-full rounded-lg border border-black/15 bg-white px-2 py-2 text-sm text-brand-dark focus:border-brand-orange focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="block text-xs text-brand-dark/60">
              Profondeur (cm)
            </span>
            <input
              type="number"
              min={1}
              inputMode="decimal"
              value={custom.depth}
              onChange={(e) => setCustom({ depth: e.target.value })}
              className="mt-1 w-full rounded-lg border border-black/15 bg-white px-2 py-2 text-sm text-brand-dark focus:border-brand-orange focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="block text-xs text-brand-dark/60">
              Hauteur (cm)
            </span>
            <input
              type="number"
              min={1}
              inputMode="decimal"
              value={custom.height}
              onChange={(e) => setCustom({ height: e.target.value })}
              className="mt-1 w-full rounded-lg border border-black/15 bg-white px-2 py-2 text-sm text-brand-dark focus:border-brand-orange focus:outline-none"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
