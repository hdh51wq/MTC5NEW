"use client";

import { useEffect, useState } from "react";

/**
 * Casual-copy deterrents (user-approved 2026-12-18):
 * - right-click / long-press save / drag blocked on IMAGES only
 *   (text, links, phone numbers keep their normal menus)
 * - Print Screen: black flash + clipboard cleared (desktop, best effort)
 * - tab/window loses focus: black cover until the user returns
 *   (app-switcher previews and snipping tools capture the cover)
 * Honest limits: OS screenshot buttons and screen recording cannot be
 * blocked or detected by a web page; the watermark covers those.
 */
export default function ContentProtection() {
  const [covered, setCovered] = useState(false);

  useEffect(() => {
    const isImage = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      (target.tagName === "IMG" || target.closest("img") !== null);

    const onContextMenu = (event: MouseEvent) => {
      if (isImage(event.target)) event.preventDefault();
    };
    const onDragStart = (event: DragEvent) => {
      if (isImage(event.target)) event.preventDefault();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === "PrintScreen") {
        setCovered(true);
        navigator.clipboard?.writeText("").catch(() => {});
        window.setTimeout(() => setCovered(false), 600);
      }
    };
    const onVisibility = () => setCovered(document.hidden);
    const onBlur = () => setCovered(true);
    const onFocus = () => setCovered(false);

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("dragstart", onDragStart);
    document.addEventListener("keyup", onKeyUp);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("dragstart", onDragStart);
      document.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  if (!covered) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] bg-black"
    />
  );
}
