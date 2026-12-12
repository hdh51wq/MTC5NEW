"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getProductSubtypes, type ProductSubtype } from "@/data/productSubtypes";
import type { ProductTypeValue } from "@/data/productTypes";
import type { Locale } from "@/types/content";

export default function ProductSubtypePicker({
  type,
  locale,
  value,
  onChange,
  label,
}: {
  type: ProductTypeValue;
  locale: Locale;
  value?: string;
  onChange: (value: string | undefined) => void;
  label: string;
}) {
  const subtypes = useMemo(() => getProductSubtypes(type), [type]);
  const [preview, setPreview] = useState<ProductSubtype | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const selected = subtypes.find((subtype) => subtype.id === value);
    setPreview(selected ?? subtypes[0] ?? null);
  }, [subtypes, value]);

  const focusItem = (index: number) => {
    const item = itemRefs.current[index];
    item?.focus();
    item?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className="relative">
      <p className="mb-2 block text-sm font-semibold text-brand-dark">{label}</p>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(240px,0.85fr)]">
        {/* 7 rows x 2 columns window (user request 2026-12-12): the
            list scrolls inside itself, the page does not move, and the
            preview photo beside it keeps a normal height. */}
        <div role="listbox" aria-label={label} className="grid max-h-[314px] grid-cols-2 content-start gap-2 overflow-y-auto overscroll-contain pr-1 [grid-auto-rows:38px]">
          {subtypes.map((subtype, index) => {
            const name = subtype.name[locale];
            const selected = subtype.id === value;
            return (
              <button
                key={subtype.id}
                ref={(node) => {
                  itemRefs.current[index] = node;
                }}
                type="button"
                role="option"
                aria-selected={selected}
                tabIndex={selected || (!value && index === 0) ? 0 : -1}
                onMouseEnter={() => setPreview(subtype)}
                onFocus={() => setPreview(subtype)}
                onClick={() => onChange(selected ? undefined : subtype.id)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown" || event.key === "ArrowRight") {
                    event.preventDefault();
                    focusItem((index + 1) % subtypes.length);
                  } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
                    event.preventDefault();
                    focusItem((index - 1 + subtypes.length) % subtypes.length);
                  } else if (event.key === "Home") {
                    event.preventDefault();
                    focusItem(0);
                  } else if (event.key === "End") {
                    event.preventDefault();
                    focusItem(subtypes.length - 1);
                  }
                }}
                title={name}
                className={`h-[38px] overflow-hidden text-ellipsis whitespace-nowrap rounded-lg border px-3 py-2 text-left text-sm transition focus:outline-none focus:ring-2 focus:ring-brand-orange/30 ${
                  selected
                    ? "border-brand-orange bg-brand-orange/10 font-semibold text-brand-dark"
                    : "border-brand-dark/15 bg-white text-text-muted hover:border-brand-orange/60 hover:bg-brand-orange/5"
                }`}
              >
                {name}
              </button>
            );
          })}
        </div>
        {preview && (
          <div className="flex h-[260px] flex-col self-start overflow-hidden rounded-xl border border-brand-orange/20 bg-brand-light shadow-sm md:h-[314px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview.image} alt="" className="min-h-0 w-full flex-1 object-cover" />
            <p className="m-0 shrink-0 px-3 py-1.5 text-xs font-semibold leading-tight text-brand-dark">{preview.name[locale]}</p>
          </div>
        )}
      </div>
    </div>
  );
}
