"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  submitNewsletterFromClient,
  type SubmitNewsletterState,
} from "@/app/actions/submitNewsletter";

export default function NewsletterForm() {
  const t = useTranslations("conseils");
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<SubmitNewsletterState>({
    status: "idle",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    const formData = new FormData(e.currentTarget);
    formData.set("locale", locale);
    setIsSubmitting(true);
    const result = await submitNewsletterFromClient(formData);
    setIsSubmitting(false);
    setState(result);
    if (result.status === "success") setEmail("");
  };

  if (state.status === "success") {
    return (
      <p className="mt-4 rounded-lg bg-brand-dark px-4 py-3 text-sm font-semibold text-white">
        {t("newsletterSuccess")}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="newsletter-email" className="sr-only">
          {t("newsletterPlaceholder")}
        </label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("newsletterPlaceholder")}
          className="min-w-0 flex-1 rounded-full border border-brand-dark/20 bg-white px-5 py-3 text-sm text-brand-dark outline-none placeholder:text-brand-dark/40 focus:border-brand-orange"
        />
        {/* Honeypot: hidden from real users, catches bots. */}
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
          className="shrink-0 cursor-pointer rounded-full bg-brand-orange px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {t("newsletterButton")}
        </button>
      </div>
      {state.status === "error" && state.code === "validation" && (
        <p className="mt-2 text-sm text-red-600">{t("newsletterInvalid")}</p>
      )}
      {state.status === "error" && state.code === "config" && (
        <p className="mt-2 text-sm text-red-600">{t("newsletterError")}</p>
      )}
      <p className="mt-3 text-xs leading-relaxed text-brand-dark/50">
        {t("newsletterConsent")}
      </p>
    </form>
  );
}
