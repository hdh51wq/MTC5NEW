"use client";

import { useEffect, useRef, useState } from "react";
import { buildShareUrl, copyText } from "@/lib/configurator/sceneShare";

export type SceneActionLabels = {
  download: string;
  share: string;
  copied: string;
};

export type LectureBannerLabels = {
  title: string;
  text: string;
  createOwn: string;
};

/**
 * Download + Share buttons, shown under the scene in normal mode.
 * Download exports the composer's canvas (watermarked, see
 * sceneShare.ts). Share copies a link that reopens the same scene in
 * lecture (read-only) mode.
 */
export function SceneActions({
  onDownload,
  shareParams,
  labels,
  downloading = false,
  darkDownload = false,
}: {
  onDownload: () => void;
  shareParams: Record<string, string | undefined>;
  labels: SceneActionLabels;
  downloading?: boolean;
  /** Tables scenes only (2026-11-24, user request; dining
      2026-11-24): solid black download button with white text
      instead of the orange one. */
  darkDownload?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const handleShare = async () => {
    const ok = await copyText(buildShareUrl(shareParams));
    if (!ok) return;
    setCopied(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onDownload}
        disabled={downloading}
        className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white shadow-sm transition disabled:opacity-60 ${
          darkDownload
            ? "bg-black hover:bg-black/80"
            : "bg-brand-orange hover:bg-brand-orange/90"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path d="M12 3v12" />
          <path d="m6 11 6 6 6-6" />
          <path d="M4 21h16" />
        </svg>
        {labels.download}
      </button>
      <button
        type="button"
        onClick={handleShare}
        className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-brand-dark shadow-sm transition hover:border-brand-orange/50"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.6 10.6 6.8-4.2" />
          <path d="m8.6 13.4 6.8 4.2" />
        </svg>
        {copied ? labels.copied : labels.share}
      </button>
      {copied ? (
        <span className="text-sm font-medium text-brand-dark/70">
          {labels.copied}
        </span>
      ) : null}
    </div>
  );
}

/**
 * Banner shown at the top of a shared scene in lecture mode, with a
 * link back to the plain configurator page so the viewer can build
 * their own scene.
 */
export function LectureBanner({
  labels,
  createHref,
}: {
  labels: LectureBannerLabels;
  createHref: string;
}) {
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-3">
      <div className="flex items-start gap-3">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
          aria-hidden="true"
        >
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <div>
          <p className="text-sm font-bold text-amber-900">{labels.title}</p>
          <p className="text-sm text-amber-900/75">{labels.text}</p>
        </div>
      </div>
      <a
        href={createHref}
        className="inline-flex shrink-0 items-center rounded-full bg-brand-orange px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-orange/90"
      >
        {labels.createOwn}
      </a>
    </div>
  );
}
