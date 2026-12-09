import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/lib/i18n/routing";
import { Link } from "@/lib/i18n/routing";
import { siteConfig, getWhatsAppUrl } from "@/data/siteConfig";
import BrandLogo from "@/components/common/BrandLogo";
import NewsletterForm from "@/components/home/NewsletterForm";
import type { Locale } from "@/types/content";

type Tip = {
  id: string;
  category: string;
  image: string;
  image2: string;
  readingTime: string;
  title: string;
  excerpt: string;
  body: string[];
};

const TIP_SLUGS = ["choisir-cuisine", "entretien", "veinage-continu"];

/** One static page per tip article, in both locales. */
export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    TIP_SLUGS.map((slug) => ({ locale, slug })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "conseils" });
  const tips = t.raw("tips") as Tip[];
  const tip = tips.find((item) => item.id === slug);
  if (!tip) return { title: "MARBRERIE TUNIS CARTHAGE" };
  return {
    title: `${tip.title} | MARBRERIE TUNIS CARTHAGE`,
    description: tip.excerpt,
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const loc = locale as Locale;
  setRequestLocale(loc);
  const t = await getTranslations({ locale, namespace: "conseils" });
  const tips = t.raw("tips") as Tip[];
  const tip = tips.find((item) => item.id === slug);
  if (!tip) notFound();
  const others = tips.filter((item) => item.id !== slug);

  return (
    <main className="w-full bg-white text-brand-dark">
      <article className="mx-auto w-full max-w-3xl px-4 pb-20 pt-28 sm:px-8 md:pt-32">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-dark/50"
        >
          <Link href="/" className="transition-colors hover:text-brand-orange">
            {t("breadcrumbHome")}
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href="/#conseils"
            className="transition-colors hover:text-brand-orange"
          >
            {t("breadcrumbBlog")}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-brand-dark/80">{tip.category}</span>
        </nav>

        {/* Header */}
        <p className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-brand-orange">
          {tip.category}
        </p>
        <h1 className="mt-3 font-display text-4xl leading-tight md:text-5xl">
          {tip.title}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-brand-dark/70 md:text-lg">
          {tip.excerpt}
        </p>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-brand-dark/50">
          {t("readTime", { minutes: tip.readingTime })}
        </p>

        {/* Hero image */}
        <div className="relative mt-8 aspect-[16/9] w-full overflow-hidden bg-brand-dark/5">
          <Image
            src={tip.image}
            alt={tip.title}
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
            priority
          />
        </div>

        {/* Body — second image after the second paragraph */}
        <div className="mt-8">
          {tip.body.map((paragraph, i) => (
            <div key={i}>
              <p className="mt-6 text-base leading-relaxed text-brand-dark/80 first:mt-0 md:text-lg">
                {paragraph}
              </p>
              {i === 1 && (
                <div className="relative mt-8 aspect-[16/10] w-full overflow-hidden bg-brand-dark/5">
                  <Image
                    src={tip.image2}
                    alt={tip.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 768px"
                    className="object-cover"
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* End block: contact + newsletter */}
        <div className="mt-16 grid gap-6 border-t border-brand-dark/10 pt-10 md:grid-cols-2">
          <div className="rounded-2xl bg-brand-dark p-6 text-white sm:p-8">
            <h2 className="font-display text-2xl">{t("contactTitle")}</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              {t("contactText")}
            </p>
            <p className="mt-4 text-sm">
              <span className="font-semibold">{t("contactEmailLabel")}: </span>
              <a
                href={`mailto:${siteConfig.email}`}
                className="underline decoration-white/40 underline-offset-4 transition-colors hover:text-brand-orange"
              >
                {siteConfig.email}
              </a>
            </p>
            <p className="mt-2 text-sm leading-relaxed text-white/80">
              {t("contactWhatsappText")}
            </p>
            <p className="mt-2 text-sm">
              <span className="font-semibold">
                {t("contactWhatsappLabel")}:{" "}
              </span>
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-white/40 underline-offset-4 transition-colors hover:text-brand-orange"
              >
                {siteConfig.phone}
              </a>
            </p>
            <p className="mt-4 text-sm leading-relaxed text-white/80">
              {t("contactClosing")}
            </p>
            <Link
              href="/devis"
              className="mt-6 inline-flex items-center justify-center rounded-full bg-brand-orange px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              {t("getQuote")}
            </Link>
          </div>

          <div className="rounded-2xl border border-brand-dark/10 bg-brand-dark/5 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <Image
                src={siteConfig.assets.logo}
                alt=""
                width={48}
                height={48}
                className="h-10 w-auto shrink-0"
              />
              <BrandLogo size="sm" />
            </div>
            <h2 className="mt-5 font-display text-2xl">{t("newsletterTitle")}</h2>
            <p className="mt-3 text-sm leading-relaxed text-brand-dark/70">
              {t("newsletterText")}
            </p>
            <NewsletterForm />
          </div>
        </div>

        {/* Related articles */}
        <div className="mt-16 border-t border-brand-dark/10 pt-10">
          <h2 className="font-display text-3xl">{t("readAlso")}</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {others.map((other) => (
              <Link
                key={other.id}
                href={`/conseils/${other.id}`}
                className="group"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-brand-dark/5">
                  <Image
                    src={other.image}
                    alt={other.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 384px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <p className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-brand-orange">
                  {other.category}
                </p>
                <h3 className="mt-1 font-display text-xl leading-snug transition-colors group-hover:text-brand-orange">
                  {other.title}
                </h3>
              </Link>
            ))}
          </div>
          <Link
            href="/#conseils"
            className="mt-8 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide transition-colors hover:text-brand-orange"
          >
            ← {t("backToTips")}
          </Link>
        </div>
      </article>
    </main>
  );
}
