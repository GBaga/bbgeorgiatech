import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ArrowRight, Check, MapPin, X } from "lucide-react";
import { NavigationBar } from "../../../components/NavigationBar";
import { Footer } from "../../../components/Footer";
import { GridLight } from "../../../components/HeroSection";
import { ContactProtocol } from "../../../components/ContactProtocol";
import { Reveal } from "../../../components/marketing/Reveal";
import { ScanCard } from "../../../components/marketing/ScanCard";
import { SectionHeader } from "../../../components/marketing/SectionHeader";
import { FaqList } from "../../../components/marketing/FaqList";
import { HeroBlueprint } from "../../../components/effects/HeroBlueprint";
import { TrustStrip } from "../../../components/effects/TrustStrip";
import { DrawLine } from "../../../components/effects/DrawLine";
import { Link } from "../../../i18n/routing";
import { buildAlternates, socialMeta } from "../../../lib/seo";
import { CURRENCY, GOOGLE_CARE, GOOGLE_FIX, formatUsd, pad2 } from "../../../data/pricing";
import { GOOGLE_BUSINESS_HREF } from "../../../data/navigation";

const BASE_URL = "https://bbgeorgiatech.com";
// Google's own colours for the accents on this page.
const ACCENT = "#4285F4";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "GoogleBusiness" });
  const title = t("meta.title");
  const description = t("meta.description", { fix: formatUsd(GOOGLE_FIX), care: formatUsd(GOOGLE_CARE) });
  return {
    title,
    description,
    alternates: buildAlternates(locale, GOOGLE_BUSINESS_HREF),
    ...socialMeta(locale, title, description),
  };
}

export default async function GoogleBusinessPage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "GoogleBusiness" });
  const tp = await getTranslations({ locale, namespace: "Pricing" });

  const problems = t.raw("problems.items") as { title: string; text: string }[];
  const steps = t.raw("steps.items") as { title: string; text: string }[];
  const faqs = t.raw("faq") as { q: string; a: string }[];
  const chips = t.raw("chips") as string[];
  const fixItems = tp.raw("addons.googleFixInfo.items") as string[];
  const careItems = t.raw("care.items") as string[];

  const pageUrl = `${BASE_URL}/${locale}${GOOGLE_BUSINESS_HREF}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${pageUrl}#service`,
        name: t("name"),
        serviceType: "Google Business Profile management",
        description: t("hero.subtitle"),
        provider: { "@id": `${BASE_URL}/#organization` },
        areaServed: "Worldwide",
        url: pageUrl,
        offers: [
          {
            "@type": "Offer",
            name: t("fix.title"),
            price: GOOGLE_FIX,
            priceCurrency: CURRENCY,
            url: pageUrl,
          },
          {
            "@type": "Offer",
            name: t("care.title"),
            url: pageUrl,
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: GOOGLE_CARE,
              priceCurrency: CURRENCY,
              unitCode: "MON",
              referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "MON" },
            },
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${pageUrl}#faq`,
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "BBGeorgiaTech", item: `${BASE_URL}/${locale}` },
          { "@type": "ListItem", position: 2, name: t("name"), item: pageUrl },
        ],
      },
    ],
  };

  return (
    <main className="flex flex-col min-h-screen overflow-x-clip bg-background-deep">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <NavigationBar />

      {/* Hero */}
      <section className="relative pt-40 pb-20 md:pb-28 px-6 lucien-blueprint overflow-hidden">
        <GridLight />
        <HeroBlueprint color={ACCENT} />
        <div
          aria-hidden="true"
          className="breathe pointer-events-none absolute -top-40 right-0 h-[560px] w-[70%] blur-3xl"
          style={{ background: `radial-gradient(closest-side, ${ACCENT}, transparent)`, ["--breathe-min" as string]: 0.14, ["--breathe-max" as string]: 0.26 }}
        />
        <div className="relative z-10 max-w-6xl mx-auto">
          <div className="hero-fade flex items-center gap-4 mb-8">
            <div className="w-12 h-12 shrink-0 flex items-center justify-center border border-white/10 bg-background-deep" style={{ color: ACCENT }}>
              <MapPin className="icon-draw w-6 h-6" aria-hidden="true" />
            </div>
            <div className="font-mono text-xs md:text-sm tracking-[0.2em] uppercase">
              <span className="text-neutral-500">{t("breadcrumb")} / </span>
              <span className="text-primary">{t("name")}</span>
            </div>
          </div>
          <h1 className="font-logo text-[1.75rem] sm:text-4xl md:text-6xl lg:text-7xl text-neutral-50 uppercase tracking-tighter leading-[1.05] break-words">
            <span className="hero-line"><span>{t("hero.title1")}</span></span>
            <span className="hero-line text-primary"><span style={{ ["--d" as string]: "0.08s" }}>{t("hero.title2")}</span></span>
          </h1>
          <p className="hero-fade mt-8 max-w-2xl text-lg text-neutral-400 leading-relaxed" style={{ ["--d" as string]: "0.25s" }}>
            {t("hero.subtitle")}
          </p>
          <ul className="mt-8 flex flex-wrap gap-2">
            {chips.map((chip, ci) => (
              <li
                key={chip}
                className="hero-fade flex items-center gap-2 border border-white/10 bg-background-deep/70 px-3 py-1.5 font-mono text-xs uppercase tracking-wider text-neutral-300"
                style={{ ["--d" as string]: `${0.32 + ci * 0.06}s` }}
              >
                <span className="w-1.5 h-1.5" style={{ backgroundColor: ACCENT }} aria-hidden="true" />
                {chip}
              </li>
            ))}
          </ul>
          <div className="hero-fade mt-10 flex flex-wrap gap-4" style={{ ["--d" as string]: "0.4s" }}>
            <a
              href="#check"
              className="group/cta inline-flex items-center gap-2 border-2 border-primary bg-primary px-6 py-3 font-mono text-sm uppercase tracking-wider text-white transition-all hover:bg-primary/80"
            >
              {t("hero.cta")}
              <ArrowRight className="w-4 h-4 transition-transform group-hover/cta:translate-x-0.5" aria-hidden="true" />
            </a>
            <a
              href="#prices"
              className="inline-flex items-center gap-2 border-2 border-primary/50 px-6 py-3 font-mono text-sm uppercase tracking-wider text-primary transition-all hover:bg-primary hover:text-white"
            >
              {t("hero.secondary")}
            </a>
          </div>
          <div className="mt-10">
            <TrustStrip items={tp.raw("trust") as string[]} start={0.55 + chips.length * 0.06} />
          </div>
        </div>
      </section>

      {/* Problems */}
      <section className="relative py-24 px-6 bg-surface border-t border-white/5">
        <div className="max-w-6xl mx-auto">
          <SectionHeader eyebrow={t("problems.eyebrow")} title1={t("problems.title1")} title2={t("problems.title2")} />
          <div className="grid gap-4 md:grid-cols-3">
            {problems.map((p, i) => (
              <Reveal key={p.title} delay={i * 0.08} className="h-full">
                <ScanCard color={ACCENT} className="h-full p-6 md:p-8">
                  <div aria-hidden="true" className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: ACCENT }} />
                  <div className="flex items-center gap-4 mb-6">
                    <span className="font-mono text-sm text-primary">{pad2(i + 1)}</span>
                    <DrawLine delay={0.2 + i * 0.1} />
                  </div>
                  <h3 className="font-logo text-lg uppercase tracking-tighter text-neutral-50 leading-snug">{p.title}</h3>
                  <p className="mt-4 text-neutral-400 leading-relaxed">{p.text}</p>
                </ScanCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Offers: Fix (one-time) and Google Care (monthly) */}
      <section id="prices" className="relative py-24 px-6 bg-background-deep border-t border-white/5 lucien-blueprint scroll-mt-24">
        <div className="relative z-10 max-w-6xl mx-auto grid gap-6 lg:grid-cols-2">
          <Reveal className="h-full">
            <article className="relative h-full overflow-hidden border border-transparent border-orbit bg-gradient-to-b from-surface-bright to-surface p-6 md:p-10" style={{ ["--orbit" as string]: ACCENT }}>
              <div aria-hidden="true" className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
              <div className="font-mono text-xs tracking-[0.2em] text-primary uppercase">{t("fix.eyebrow")}</div>
              <h2 className="mt-3 font-logo text-2xl md:text-3xl uppercase tracking-tighter text-neutral-50">{t("fix.title")}</h2>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-logo text-4xl tracking-tighter text-neutral-50 tabular-nums">{formatUsd(GOOGLE_FIX)}</span>
                <span className="font-mono text-xs uppercase tracking-wider text-neutral-500">{t("fix.oneTime")}</span>
              </div>
              <p className="mt-4 text-neutral-400 leading-relaxed">{t("fix.text")}</p>
              <ul className="mt-6 space-y-2">
                {fixItems.map((line) => (
                  <li key={line} className="flex items-start gap-3 text-sm text-neutral-300">
                    <Check className="mt-0.5 w-4 h-4 shrink-0 text-primary" aria-hidden="true" />
                    {line}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-xs text-neutral-500 leading-relaxed">{tp("addons.googleFixInfo.note")}</p>
            </article>
          </Reveal>

          <Reveal delay={0.08} className="h-full">
            <article className="relative h-full overflow-hidden border border-white/10 bg-surface p-6 md:p-10">
              <div aria-hidden="true" className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: ACCENT }} />
              <div className="font-mono text-xs tracking-[0.2em] text-primary uppercase">{t("care.eyebrow")}</div>
              <h2 className="mt-3 font-logo text-2xl md:text-3xl uppercase tracking-tighter text-neutral-50">{t("care.title")}</h2>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-logo text-4xl tracking-tighter text-neutral-50 tabular-nums">{formatUsd(GOOGLE_CARE)}</span>
                <span className="font-mono text-xs uppercase tracking-wider text-neutral-500">{t("care.perMonth")}</span>
              </div>
              <p className="mt-4 text-neutral-400 leading-relaxed">{t("care.text")}</p>
              <ul className="mt-6 space-y-2">
                {careItems.map((line) => (
                  <li key={line} className="flex items-start gap-3 text-sm text-neutral-300">
                    <Check className="mt-0.5 w-4 h-4 shrink-0 text-primary" aria-hidden="true" />
                    {line}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-xs text-neutral-500 leading-relaxed">{t("care.note")}</p>
              <Link
                href="/pricing#care"
                className="group/link mt-6 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-primary hover:text-white transition-colors"
              >
                {t("care.carePlus")}
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover/link:translate-x-0.5" aria-hidden="true" />
              </Link>
            </article>
          </Reveal>
        </div>
      </section>

      {/* Steps */}
      <section className="relative py-24 px-6 bg-surface border-t border-white/5">
        <div className="max-w-6xl mx-auto">
          <SectionHeader eyebrow={t("steps.eyebrow")} title1={t("steps.title1")} title2={t("steps.title2")} />
          <ol className="grid gap-px bg-white/10 border border-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} className="bg-surface p-6 md:p-8">
                <Reveal delay={i * 0.08}>
                  <div className="font-logo text-3xl tracking-tighter text-primary tabular-nums">{pad2(i + 1)}</div>
                  <h3 className="mt-4 font-heading text-lg font-semibold text-neutral-50">{s.title}</h3>
                  <p className="mt-2 text-sm text-neutral-400 leading-relaxed">{s.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Honest promise */}
      <section className="relative py-24 px-6 bg-background-deep border-t border-white/5">
        <div className="max-w-6xl mx-auto">
          <SectionHeader eyebrow={t("promise.eyebrow")} title1={t("promise.title1")} title2={t("promise.title2")} />
          <div className="grid gap-6 md:grid-cols-2">
            <Reveal className="h-full">
              <div className="h-full border border-primary/30 bg-primary/5 p-6 md:p-8">
                <h3 className="font-mono text-sm uppercase tracking-[0.2em] text-primary">{t("promise.do")}</h3>
                <ul className="mt-5 space-y-3">
                  {(t.raw("promise.doItems") as string[]).map((line) => (
                    <li key={line} className="flex items-start gap-3 text-neutral-300 leading-relaxed">
                      <Check className="mt-1 w-4 h-4 shrink-0 text-primary" aria-hidden="true" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
            <Reveal delay={0.08} className="h-full">
              <div className="h-full border border-white/10 bg-surface p-6 md:p-8">
                <h3 className="font-mono text-sm uppercase tracking-[0.2em] text-neutral-400">{t("promise.dont")}</h3>
                <ul className="mt-5 space-y-3">
                  {(t.raw("promise.dontItems") as string[]).map((line) => (
                    <li key={line} className="flex items-start gap-3 text-neutral-400 leading-relaxed">
                      <X className="mt-1 w-4 h-4 shrink-0 text-red-400" aria-hidden="true" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="relative py-24 px-6 bg-surface border-t border-white/5">
        <div className="max-w-4xl mx-auto">
          <SectionHeader eyebrow="FAQ" title1={t("faqTitle1")} title2={t("faqTitle2")} align="center" />
          <FaqList items={faqs} />
        </div>
      </section>

      {/* Free check form */}
      <div id="check" className="scroll-mt-16">
        <ContactProtocol source="google-listing" />
      </div>

      <Footer />
    </main>
  );
}
