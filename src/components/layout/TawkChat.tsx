"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { MessageCircle } from "lucide-react";
import { useQuoteBasket } from "@/components/devis/QuoteBasketContext";

// tawk.to live chat (free plan, user choice 2026-12-12) with our own
// launcher button: variant E from the chat-button-test page — black
// circle, orange icon, "Discuter" label underneath (user pick
// 2026-12-12). tawk.to's default bubble is hidden on load; clicking
// our button shows + maximises the chat, minimising hides their
// bubble again so only our button ever shows.
//
// IDs from the user's tawk.to embed code (2026-12-12):
// https://embed.tawk.to/<PROPERTY_ID>/<WIDGET_ID>.
// They are public embed IDs, not secrets. While either is empty the
// component does nothing.
//
// Inside look (colours, logo, French greeting, offline form) is
// configured in the tawk.to dashboard, not here.
const TAWK_PROPERTY_ID = "6b1d8f5cfd2fc043e2c8e2df";
const TAWK_WIDGET_ID = "1k9lng0fj";
const WHATSAPP_FALLBACK = "https://wa.me/21670836518";

type TawkApi = {
  onLoad?: () => void;
  onStatusChange?: (status: string) => void;
  onUnreadCountChanged?: (count: number) => void;
  onChatMaximized?: () => void;
  onChatMinimized?: () => void;
  hideWidget?: () => void;
  showWidget?: () => void;
  maximize?: () => void;
  getStatus?: () => string;
};

declare global {
  interface Window {
    Tawk_API?: TawkApi;
    Tawk_LoadStart?: Date;
  }
}

export default function TawkChat() {
  const locale = useLocale();
  const { count: basketCount } = useQuoteBasket();
  const [status, setStatus] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    if (!TAWK_PROPERTY_ID || !TAWK_WIDGET_ID) return;

    const api: TawkApi = window.Tawk_API || {};
    window.Tawk_API = api;
    api.onLoad = () => {
      api.hideWidget?.();
      const current = api.getStatus?.();
      if (current) setStatus(current);
    };
    api.onStatusChange = (next) => setStatus(next);
    api.onUnreadCountChanged = (next) => setUnread(next);
    api.onChatMaximized = () => setChatOpen(true);
    api.onChatMinimized = () => {
      api.hideWidget?.();
      setChatOpen(false);
    };

    if (document.getElementById("tawk-to-script")) return;
    window.Tawk_LoadStart = new Date();
    const script = document.createElement("script");
    script.id = "tawk-to-script";
    script.async = true;
    script.src = `https://embed.tawk.to/${TAWK_PROPERTY_ID}/${TAWK_WIDGET_ID}`;
    script.charset = "UTF-8";
    script.setAttribute("crossorigin", "*");
    document.body.appendChild(script);
  }, []);

  if (!TAWK_PROPERTY_ID || !TAWK_WIDGET_ID || chatOpen) return null;

  const label = locale === "en" ? "Chat" : "Discuter";
  const online = status === "online";

  const openChat = () => {
    const api = window.Tawk_API;
    if (api?.maximize) {
      api.showWidget?.();
      api.maximize();
    } else {
      // tawk.to script blocked or not loaded yet — never a dead button.
      window.open(WHATSAPP_FALLBACK, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <button
      type="button"
      onClick={openChat}
      aria-label={label}
      className={`group fixed right-4 z-[109] flex flex-col items-center gap-1.5 transition-all duration-300 focus:outline-none sm:right-6 ${
        basketCount > 0 ? "bottom-24 sm:bottom-28" : "bottom-5 sm:bottom-6"
      }`}
    >
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full border border-brand-orange bg-brand-dark text-brand-orange shadow-xl transition-colors duration-300 group-hover:bg-brand-orange group-hover:text-white group-focus-visible:ring-2 group-focus-visible:ring-brand-orange/50 group-focus-visible:ring-offset-2">
        <MessageCircle className="h-6 w-6" strokeWidth={1.8} aria-hidden />
        {unread > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-orange px-1 text-[11px] font-bold text-white ring-2 ring-white">
            {unread}
          </span>
        ) : status ? (
          <span
            className={`absolute right-0.5 top-0.5 h-3 w-3 rounded-full ring-2 ring-white ${
              online ? "bg-green-500" : "bg-stone-400"
            }`}
            aria-hidden
          />
        ) : null}
      </span>
      <span className="rounded-full bg-brand-dark/85 px-2.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-[#f4f0e6] backdrop-blur-sm transition-colors duration-300 group-hover:bg-brand-orange group-hover:text-white">
        {label}
      </span>
    </button>
  );
}
