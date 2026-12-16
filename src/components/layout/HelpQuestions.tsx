"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { submitContactMessageFromClient } from "@/app/actions/submitContactMessage";
import { siteConfig } from "@/data/siteConfig";

type FaqItem = { q: string; a: string };
type FaqGroup = { label: string; items: FaqItem[] };
type Tip = { id: string; title: string; body: string[] };
type Answer = { q: string; paragraphs: string[] };
type Screen =
  | { kind: "home" }
  | { kind: "topic"; topic: number }
  | { kind: "answer"; answer: Answer }
  | { kind: "form" }
  | { kind: "sent" };

const DARK_PANELS = new Set([
  "accueil",
  "video",
  "usine",
  "produits",
  "configurateur",
  "projets",
]);
const LIGHT_PANELS = new Set(["conseils", "faq", "footer"]);

function luminance(r: number, g: number, b: number) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export default function HelpQuestions() {
  const t = useTranslations("help");
  const conseils = useTranslations("conseils");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [popupOpen, setPopupOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [basketPresent, setBasketPresent] = useState(false);
  const [stack, setStack] = useState<Screen[]>([{ kind: "home" }]);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const screen = stack[stack.length - 1];

  const answers = useMemo<Answer[]>(() => {
    const groups = conseils.raw("faqGroups") as FaqGroup[];
    return groups.flatMap((group) =>
      group.items.map((item) => ({ q: item.q, paragraphs: [item.a] })),
    );
  }, [conseils]);

  const topics = useMemo(() => {
    const tips = conseils.raw("tips") as Tip[];
    const care = tips.find((tip) => tip.id === "entretien");
    const careAnswer: Answer[] = care
      ? [{ q: care.title, paragraphs: care.body }]
      : [];
    return [
      { label: t("topicDelivery"), items: [answers[4], answers[5]].filter(Boolean) },
      { label: t("topicOrder"), items: [answers[2], answers[3]].filter(Boolean) },
      { label: t("topicCare"), items: careAnswer },
      { label: t("topicMaterials"), items: [answers[0], answers[1]].filter(Boolean) },
    ];
  }, [answers, conseils, t]);

  const close = useCallback(() => {
    setOpen(false);
    setStack((prev) =>
      prev.length === 1 && prev[0].kind === "home" ? prev : [{ kind: "home" }],
    );
    setFormError(false);
  }, []);

  const toggle = () => {
    if (open) close();
    else {
      setStack([{ kind: "home" }]);
      setOpen(true);
    }
  };

  const go = (next: Screen) => setStack((prev) => [...prev, next]);
  const back = () =>
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, open]);

  useEffect(() => {
    const updateBasket = () =>
      setBasketPresent(Boolean(document.getElementById("quote-basket-button")));
    updateBasket();
    const observer = new MutationObserver(updateBasket);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  // Hide the QUESTIONS ? button while any other popup is open (chooser,
  // catalogue, Finitions, configurator, newsletter, lightboxes, mobile
  // menu…), on desktop and mobile alike; it comes back when the popup
  // closes. Every popup on the site is a dialog / aria-modal / data-modal
  // element, so watch the DOM for one outside this component.
  useEffect(() => {
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const dialogs = document.querySelectorAll(
          '[role="dialog"], [aria-modal="true"], [data-modal="true"]',
        );
        const external = Array.from(dialogs).some(
          (element) => !rootRef.current?.contains(element),
        );
        setPopupOpen(external);
        if (external) close();
      });
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["role", "aria-modal", "data-modal"],
    });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [close]);

  useEffect(() => {
    let frame = 0;
    const detect = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (window.location.pathname.includes("/stone-gallery/")) {
          setDark(true);
          return;
        }
        const x = window.innerWidth - 100;
        const y = window.innerHeight - (basketPresent ? 107 : 48);
        const elements = document.elementsFromPoint(x, y).filter(
          (element) => !rootRef.current?.contains(element),
        );
        for (const element of elements) {
          let node: Element | null = element;
          while (node && node !== document.body) {
            if (node.id && DARK_PANELS.has(node.id)) {
              setDark(true);
              return;
            }
            if (node.id && LIGHT_PANELS.has(node.id)) {
              setDark(false);
              return;
            }
            const style = window.getComputedStyle(node);
            const match = style.backgroundColor.match(
              /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/,
            );
            if (match && Number(match[4] ?? 1) > 0.05) {
              setDark(
                luminance(Number(match[1]), Number(match[2]), Number(match[3])) <
                  0.35,
              );
              return;
            }
            if (style.backgroundImage !== "none") {
              const section = node.closest("section[id]");
              if (section && DARK_PANELS.has(section.id)) {
                setDark(true);
                return;
              }
            }
            node = node.parentElement;
          }
        }
        setDark(false);
      });
    };
    detect();
    const interval = window.setInterval(detect, 700);
    window.addEventListener("scroll", detect, { passive: true });
    window.addEventListener("resize", detect);
    window.addEventListener("mtc-panel-change", detect);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(interval);
      window.removeEventListener("scroll", detect);
      window.removeEventListener("resize", detect);
      window.removeEventListener("mtc-panel-change", detect);
    };
  }, [basketPresent]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSending(true);
    setFormError(false);
    try {
      const formData = new FormData(event.currentTarget);
      formData.set("locale", locale);
      formData.set("source", "questions");
      const result = await submitContactMessageFromClient(formData);
      if (result.status === "success") go({ kind: "sent" });
      else setFormError(true);
    } catch {
      setFormError(true);
    } finally {
      setSending(false);
    }
  };

  const bottom = basketPresent ? 84 : 25;
  const buttonColors = dark
    ? { bg: "#141210", fg: "#EDE8E0" }
    : { bg: "#FFFFFF", fg: "#1A1816" };

  const contactButtons = (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => go({ kind: "form" })}
        className="block w-full bg-[#141210] px-5 py-4 text-center text-[12px] font-semibold uppercase tracking-[0.22em] text-[#EDE8E0] transition-colors hover:bg-[#C75306]"
      >
        {t("writeTeam")}
      </button>
      <p className="text-center text-[13px] text-[#6B665F]">{t("reply24")}</p>
      <a
        href={`https://wa.me/${siteConfig.whatsapp.number}`}
        target="_blank"
        rel="noopener noreferrer"
        className="block w-full border border-[#1A1816] px-5 py-4 text-center text-[12px] font-semibold uppercase tracking-[0.18em] text-[#1A1816] transition-colors hover:bg-[#FBEFE4]"
      >
        {t("writeWhatsapp")}
        <span className="mt-1 block text-[13px] font-normal normal-case tracking-normal">
          {siteConfig.phone}
        </span>
      </a>
    </div>
  );

  return (
    <div ref={rootRef} data-help-questions>
      {open && (
        <section
          aria-label={t("title")}
          data-modal="true"
          className="fixed right-4 z-[120] w-[min(360px,calc(100vw-32px))] overflow-y-auto overscroll-contain border border-[rgba(26,24,22,.12)] bg-white text-[#1A1816] shadow-[0_18px_50px_rgba(20,18,16,0.18)] sm:right-[25px]"
          style={{
            bottom: bottom + 58,
            maxHeight: `min(600px, calc(100dvh - ${bottom + 82}px))`,
          }}
        >
          <div className="px-6 py-6">
            {screen.kind === "home" ? (
              <>
                <div className="flex items-start justify-between gap-4">
                  <h2
                    className="text-[30px] font-light leading-[1.12]"
                    style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
                  >
                    {t("title")}
                  </h2>
                  <button
                    type="button"
                    onClick={close}
                    aria-label={t("close")}
                    className="shrink-0 text-[26px] font-light leading-none text-[#1A1816]"
                  >
                    ×
                  </button>
                </div>
                <p className="mt-3 text-[14px] leading-relaxed text-[#6B665F]">
                  {t("intro")}
                </p>

                <h3 className="mt-7 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C75306]">
                  {t("faqLabel")}
                </h3>
                <div className="mt-2">
                  {answers.map((answer) => (
                    <button
                      key={answer.q}
                      type="button"
                      onClick={() => go({ kind: "answer", answer })}
                      className="group flex w-full items-center justify-between gap-4 border-b border-[rgba(26,24,22,.12)] py-3.5 text-left first:border-t"
                    >
                      <span className="text-[15px] leading-snug group-hover:underline group-hover:underline-offset-4">
                        {answer.q}
                      </span>
                      <span aria-hidden className="text-[20px] leading-none text-[#E8650A]">
                        ›
                      </span>
                    </button>
                  ))}
                </div>

                <h3 className="mt-7 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C75306]">
                  {t("topicsLabel")}
                </h3>
                <div className="mt-3 space-y-2.5">
                  {topics.map((topic, index) => (
                    <button
                      key={topic.label}
                      type="button"
                      onClick={() => go({ kind: "topic", topic: index })}
                      className="block w-full border border-[rgba(26,24,22,.12)] bg-transparent px-4 py-3.5 text-left text-[14px] text-[#1A1816] transition-colors hover:border-[#E8650A] hover:bg-[#FBEFE4] hover:text-[#C75306]"
                    >
                      {topic.label}
                    </button>
                  ))}
                </div>

                <div className="mt-7">{contactButtons}</div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={back}
                    className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#1A1816] hover:underline hover:underline-offset-4"
                  >
                    ← {t("back")}
                  </button>
                  <button
                    type="button"
                    onClick={close}
                    aria-label={t("close")}
                    className="text-[26px] font-light leading-none text-[#1A1816]"
                  >
                    ×
                  </button>
                </div>

                {screen.kind === "topic" && (
                  <>
                    <h2
                      className="mt-6 text-[30px] font-light leading-[1.12]"
                      style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
                    >
                      {topics[screen.topic].label}
                    </h2>
                    <div className="mt-5">
                      {topics[screen.topic].items.map((answer) => (
                        <button
                          key={answer.q}
                          type="button"
                          onClick={() => go({ kind: "answer", answer })}
                          className="group flex w-full items-center justify-between gap-4 border-b border-[rgba(26,24,22,.12)] py-3.5 text-left first:border-t"
                        >
                          <span className="text-[15px] leading-snug group-hover:underline group-hover:underline-offset-4">
                            {answer.q}
                          </span>
                          <span aria-hidden className="text-[20px] leading-none text-[#E8650A]">
                            ›
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {screen.kind === "answer" && (
                  <>
                    <h2
                      className="mt-6 text-[28px] font-light leading-[1.18]"
                      style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
                    >
                      {screen.answer.q}
                    </h2>
                    <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-[#1A1816]">
                      {screen.answer.paragraphs.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
                    </div>
                    <div className="mt-8 border-t border-[rgba(26,24,22,.12)] pt-6">
                      <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C75306]">
                        {t("anotherQuestion")}
                      </h3>
                      {contactButtons}
                      <p className="mt-5 text-center text-[14px] text-[#6B665F]">
                        {t("orWhatsapp")}
                      </p>
                      <Link
                        href={`/${locale}#faq`}
                        onClick={close}
                        className="mt-3 block text-center text-[14px] text-[#1A1816] underline underline-offset-4 hover:text-[#C75306]"
                      >
                        {t("allQuestions")}
                      </Link>
                    </div>
                  </>
                )}

                {screen.kind === "form" && (
                  <>
                    <h2
                      className="mt-6 text-[30px] font-light leading-[1.12]"
                      style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
                    >
                      {t("formTitle")}
                    </h2>
                    <p className="mt-3 text-[14px] leading-relaxed text-[#6B665F]">
                      {t("formIntro")}{" "}
                      <a href={`tel:${siteConfig.phone.replace(/\s/g, "")}`} className="text-[#1A1816] underline underline-offset-4">
                        {siteConfig.phone}
                      </a>
                    </p>
                    <form onSubmit={submit} className="mt-6 space-y-4">
                      <label className="block">
                        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.2em]">
                          {t("name")} *
                        </span>
                        <input
                          name="name"
                          required
                          autoComplete="name"
                          className="w-full border border-[rgba(26,24,22,.12)] bg-white px-3.5 py-3 text-[15px] text-[#1A1816] outline-none focus:border-[#E8650A]"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.2em]">
                          {t("email")} *
                        </span>
                        <input
                          name="email"
                          type="email"
                          required
                          autoComplete="email"
                          className="w-full border border-[rgba(26,24,22,.12)] bg-white px-3.5 py-3 text-[15px] text-[#1A1816] outline-none focus:border-[#E8650A]"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.2em]">
                          {t("message")} *
                        </span>
                        <textarea
                          name="message"
                          required
                          rows={5}
                          className="w-full resize-none border border-[rgba(26,24,22,.12)] bg-white px-3.5 py-3 text-[15px] text-[#1A1816] outline-none focus:border-[#E8650A]"
                        />
                      </label>
                      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
                      {formError && (
                        <p role="alert" className="text-[14px] leading-relaxed text-[#C75306]">
                          {t("formError")}
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={sending}
                        className="block w-full bg-[#141210] px-5 py-4 text-center text-[12px] font-semibold uppercase tracking-[0.22em] text-[#EDE8E0] transition-colors hover:bg-[#C75306] disabled:opacity-60"
                      >
                        {sending ? t("sending") : t("send")}
                      </button>
                      <p className="text-center text-[13px] text-[#6B665F]">
                        {siteConfig.email}
                      </p>
                    </form>
                  </>
                )}

                {screen.kind === "sent" && (
                  <div className="py-8 text-center">
                    <h2
                      className="text-[30px] font-light leading-[1.12]"
                      style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
                    >
                      {t("sentTitle")}
                    </h2>
                    <p className="mt-3 text-[14px] leading-relaxed text-[#6B665F]">
                      {t("sentText")}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {!popupOpen && (
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={open ? t("close") : t("button")}
        className={`fixed right-[25px] z-[121] flex h-[46px] items-center justify-center text-[11px] font-semibold uppercase tracking-[0.24em] transition-[width,background-color,color,bottom] duration-300 max-md:right-4 max-md:h-11 ${open ? "max-md:w-11!" : "max-md:w-[132px]!"} ${basketPresent ? "" : "max-md:bottom-[calc(1rem+env(safe-area-inset-bottom))]!"}`}
        style={{
          bottom,
          width: open ? 46 : 150,
          backgroundColor: buttonColors.bg,
          color: buttonColors.fg,
          border: `1px solid ${buttonColors.fg}`,
          boxShadow: `inset 0 0 0 3px ${buttonColors.bg}, inset 0 0 0 4px ${buttonColors.fg}`,
        }}
      >
        {open ? <span className="text-[24px] font-light leading-none">×</span> : t("button")}
      </button>
      )}
    </div>
  );
}
