"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import {
  submitNewsletterFromClient,
  type SubmitNewsletterState,
} from "@/app/actions/submitNewsletter";

// Newsletter popup (user 2026-12-13): first visit only, appears
// after 2 minutes on the site, centre screen. Left panel = light
// Statuaire marble with fine veins, company logo sitting naturally
// on top (user design 2026-12-06: no vein crossing the logo, no
// ring around it). Shown once per browser (localStorage), whether
// subscribed or dismissed. ?newsletter=preview forces it open
// immediately for checking.
const STORAGE_KEY = "mtc-newsletter-popup-seen";
const DELAY_MS = 120_000;

export default function NewsletterPopup() {
  const t = useTranslations("conseils");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<SubmitNewsletterState>({
    status: "idle",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const forced =
      new URLSearchParams(window.location.search).get("newsletter") ===
      "preview";
    if (forced) {
      setOpen(true);
      return;
    }
    try {
      if (window.localStorage.getItem(STORAGE_KEY)) return;
    } catch {
      return;
    }
    const timer = window.setTimeout(() => setOpen(true), DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const close = () => {
    setOpen(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // storage unavailable: popup may reappear next visit
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    const formData = new FormData(e.currentTarget);
    formData.set("locale", locale);
    setIsSubmitting(true);
    const result = await submitNewsletterFromClient(formData);
    setIsSubmitting(false);
    setState(result);
    if (result.status === "success") {
      setEmail("");
      try {
        window.localStorage.setItem(STORAGE_KEY, "1");
      } catch {
        // ignore
      }
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={t("newsletterTitle")}
          onClick={close}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="relative grid w-full max-w-3xl overflow-hidden bg-white shadow-2xl md:grid-cols-[42%_58%]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={close}
              aria-label={t("newsletterPopupClose")}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black/5 text-lg leading-none text-brand-dark transition-colors hover:bg-brand-orange hover:text-white"
            >
              ×
            </button>

            {/* Marble panel with the logo on top */}
            <div className="relative hidden min-h-[420px] md:block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/materiaux/marbre/marbre-statuaire.webp"
                alt=""
                aria-hidden
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-white/35">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo.png"
                  alt="Marbrerie Tunis Carthage"
                  className="h-44 w-auto drop-shadow-[0_2px_10px_rgba(255,255,255,0.9)]"
                />
              </div>
            </div>

            {/* Form side */}
            <div className="flex flex-col justify-center px-7 py-10 sm:px-10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="Marbrerie Tunis Carthage"
                className="mb-5 h-16 w-auto self-start md:hidden"
              />
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-brand-orange">
                {t("newsletterPopupKicker")}
              </p>
              <h2 className="mt-3 font-serif text-3xl leading-tight text-brand-dark">
                {t("newsletterPopupTitle")}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-brand-dark/65">
                {t("newsletterText")}
              </p>

              {state.status === "success" ? (
                <p className="mt-6 rounded-lg bg-brand-dark px-4 py-3 text-sm font-semibold text-white">
                  {t("newsletterSuccess")}
                </p>
              ) : (
                <form onSubmit={onSubmit} noValidate className="mt-6">
                  <label htmlFor="newsletter-popup-email" className="sr-only">
                    {t("newsletterPlaceholder")}
                  </label>
                  <input
                    id="newsletter-popup-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t("newsletterPlaceholder")}
                    className="w-full rounded-full border border-brand-dark/20 bg-white px-5 py-3 text-sm text-brand-dark outline-none placeholder:text-brand-dark/40 focus:border-brand-orange"
                  />
                  <input
                    type="text"
                    name="honeypot"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="hidden"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="mt-3 w-full cursor-pointer rounded-full bg-brand-orange px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {t("newsletterButton")}
                  </button>
                  {state.status === "error" && state.code === "validation" && (
                    <p className="mt-2 text-sm text-red-600">
                      {t("newsletterInvalid")}
                    </p>
                  )}
                  {state.status === "error" && state.code === "config" && (
                    <p className="mt-2 text-sm text-red-600">
                      {t("newsletterError")}
                    </p>
                  )}
                </form>
              )}

              <p className="mt-4 text-xs leading-relaxed text-brand-dark/50">
                {t("newsletterConsent")}
              </p>
              <button
                type="button"
                onClick={close}
                className="mt-5 cursor-pointer self-start text-xs font-semibold uppercase tracking-[0.18em] text-brand-dark/45 underline-offset-4 transition-colors hover:text-brand-dark hover:underline"
              >
                {t("newsletterPopupDismiss")}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
