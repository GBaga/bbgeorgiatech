"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Terminal, Lock, ArrowRight, ShieldCheck, CheckCircle2, AlertCircle } from "lucide-react";
import { transmitPayloadAction } from "../actions/transmit-payload";
import { useTranslations } from "next-intl";
import { Link } from "../i18n/routing";
import type { FormSource } from "@/lib/contact-form";

const ERROR_MESSAGE_KEYS: Record<string, string> = {
  ERR_MISSING_PARAMETERS: "errValidation",
  ERR_VALIDATION: "errValidation",
  ERR_RATE_LIMITED: "errRateLimited",
  ERR_SMTP_OFFLINE: "errSmtpOffline",
  ERR_TRANSMISSION_FAILED: "errTransmissionFailed",
  ERR_MAPS_URL: "errMapsUrl",
  ERR_LISTING_NAME: "errListingName",
};

const INPUT_CLASS =
  "w-full bg-transparent border border-white/10 px-5 py-5 text-neutral-50 focus:outline-none focus:border-primary transition-colors font-mono text-sm placeholder:text-neutral-600 disabled:cursor-not-allowed aria-[invalid=true]:border-red-500/60";
const LABEL_CLASS =
  "absolute -top-3 left-4 bg-background-deep px-2 text-[10px] font-mono text-neutral-400 group-focus-within:text-primary transition-colors tracking-widest z-10";

type Props = {
  // "google-listing" shows the listing fields up front and tags the email
  // "[Google Listing Check]"; the default contact form tucks them away.
  source?: FormSource;
};

export function ContactProtocol({ source = "contact" }: Props) {
  const t = useTranslations("ContactProtocol");
  const tg = useTranslations("GoogleBusiness.form");
  const [status, setStatus] = useState<"idle" | "transmitting" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [mapsInvalid, setMapsInvalid] = useState(false);
  const listingRef = useRef<HTMLDetailsElement>(null);
  const mapsRef = useRef<HTMLInputElement>(null);
  const isListing = source === "google-listing";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("transmitting");
    setErrorMessage("");
    setMapsInvalid(false);

    const form = e.currentTarget;
    const formData = new FormData(form);
    const result = await transmitPayloadAction(formData);

    if (result.error) {
      setStatus("error");
      setErrorMessage(t(ERROR_MESSAGE_KEYS[result.error] ?? "errTransmissionFailed"));
      if (result.error === "ERR_MAPS_URL") {
        setMapsInvalid(true);
        if (listingRef.current) listingRef.current.open = true;
        // Wait for the fieldset to re-enable before moving focus.
        requestAnimationFrame(() => mapsRef.current?.focus());
      }
    } else {
      setStatus("success");
      form.reset();
    }
  }
  const listingFields = (
    <>
      <div className="group relative">
        <label htmlFor="businessName" className={LABEL_CLASS}>
          {isListing ? "[03] BUSINESS_NAME" : <>BUSINESS_NAME <span className="normal-case tracking-normal text-neutral-500">({t("optional")})</span></>}
        </label>
        <input
          type="text"
          id="businessName"
          name="businessName"
          required={isListing}
          maxLength={150}
          autoComplete="organization"
          className={INPUT_CLASS}
          placeholder={t("placeholderBusiness")}
        />
        <div className="absolute top-0 left-0 w-[2px] h-0 bg-primary transition-all duration-300 group-focus-within:h-full" />
      </div>

      <div className="group relative">
        <label htmlFor="mapsUrl" className={LABEL_CLASS}>
          {isListing && "[04] "}GOOGLE_MAPS_LINK <span className="normal-case tracking-normal text-neutral-500">({t("optional")})</span>
        </label>
        <input
          ref={mapsRef}
          type="text"
          inputMode="url"
          id="mapsUrl"
          name="mapsUrl"
          maxLength={500}
          autoComplete="url"
          spellCheck={false}
          aria-invalid={mapsInvalid}
          aria-describedby="mapsUrl-hint"
          className={INPUT_CLASS}
          placeholder="https://maps.app.goo.gl/..."
        />
        <div className="absolute top-0 left-0 w-[2px] h-0 bg-primary transition-all duration-300 group-focus-within:h-full" />
        <p id="mapsUrl-hint" className={`mt-2 font-mono text-[11px] leading-relaxed ${mapsInvalid ? "text-red-400" : "text-neutral-500"}`}>
          {mapsInvalid ? t("errMapsUrl") : t("mapsHint")}
        </p>
      </div>
    </>
  );

  return (
    <section className="relative py-32 px-6 bg-background-deep overflow-hidden border-t border-white/5">
      {/* Background elements */}
      <div className="absolute inset-0 z-0 pointer-events-none lucien-blueprint opacity-30" />
      
      <div className="relative z-10 max-w-6xl mx-auto flex flex-col lg:flex-row gap-12 lg:gap-24">
        
        {/* Left side: Context & Status */}
        <div className="flex-1 space-y-12 flex flex-col justify-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-2 h-2 bg-primary animate-pulse" />
              <h3 className="font-mono text-sm tracking-widest text-primary uppercase">{isListing ? tg("eyebrow") : "Sys_Protocol 04"}</h3>
            </div>
            <h2 className="font-logo text-5xl md:text-7xl lg:text-[80px] text-neutral-50 mb-8 tracking-tighter uppercase leading-[0.9]">
              {isListing ? tg("title1") : t("title1")} <br />
              <span className="text-primary">{isListing ? tg("title2") : t("title2")}</span>
            </h2>
            <div className="border-l-2 border-primary/50 pl-6 py-2 bg-gradient-to-r from-primary/5 to-transparent">
              <p className="font-mono text-neutral-400 text-sm md:text-base leading-relaxed">
                {isListing ? tg("desc") : t("desc")}
              </p>
              <p className="font-mono text-neutral-500 text-xs md:text-sm leading-relaxed mt-2">
                {isListing ? tg("desc2") : t("desc2")}
              </p>
            </div>
            
            <a href={`mailto:${t("emailValue")}`} className="inline-block font-mono text-sm text-primary hover:underline mt-8 mb-4">
              {t("emailLabel")} {t("emailValue")}
            </a>
          </motion.div>

          {/* Guarantees, right where the visitor decides to write */}
          <motion.ul
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } } }}
            className="flex flex-wrap gap-2"
          >
            {(t.raw("guarantees") as string[]).map((g) => (
              <motion.li
                key={g}
                variants={{ hidden: { opacity: 0, y: 8 }, visible: { opacity: 1, y: 0 } }}
              >
                <Link
                  href="/pricing#guarantee"
                  className="flex items-center gap-2 border border-primary/30 bg-primary/5 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-neutral-300 transition-colors hover:border-primary hover:text-white"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                  {g}
                </Link>
              </motion.li>
            ))}
          </motion.ul>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="grid grid-cols-2 gap-6 font-mono text-[10px] sm:text-xs text-neutral-500 tracking-widest uppercase"
          >
            <div className="p-4 sm:p-6 border border-white/5 bg-white/[0.01] hover:bg-white/[0.03] transition-colors">
              <ShieldCheck className="w-5 h-5 text-primary mb-4" />
              <div className="text-white mb-2">{t("encryptTitle")}</div>
              <div className="text-neutral-600">{t("encryptVal")}</div>
            </div>
            <div className="p-4 sm:p-6 border border-white/5 bg-white/[0.01] hover:bg-white/[0.03] transition-colors">
              <Lock className="w-5 h-5 text-primary mb-4" />
              <div className="text-white mb-2">{t("privacyTitle")}</div>
              <div className="text-neutral-600">{t("privacyVal")}</div>
            </div>
          </motion.div>
        </div>

        {/* Right side: The Brutalist Form */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex-1 w-full flex items-center"
        >
          <div className="w-full border border-white/10 bg-background-deep relative shadow-[0_0_50px_rgba(0,0,0,0.5)]">
            {/* Terminal Top Bar */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-white/[0.02]">
              <div className="flex gap-2">
                <div className="w-3 h-3 bg-red-500/20 border border-red-500/50" />
                <div className="w-3 h-3 bg-yellow-500/20 border border-yellow-500/50" />
                <div className="w-3 h-3 bg-primary/20 border border-primary/50" />
              </div>
              <div className="font-mono text-[10px] text-primary tracking-[0.2em]">
                SECURE_TERMINAL_V1.0
              </div>
            </div>

            <form
              className="p-6 sm:p-10 space-y-8"
              onSubmit={handleSubmit}
            >
              <fieldset disabled={status === "transmitting"} className="space-y-8 disabled:opacity-70">
                {/* Honeypot: hidden from sighted users and keyboard tab order, but present
                    in the DOM so naive bots fill it. Real visitors never touch this. */}
                <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: "1px", height: "1px", overflow: "hidden" }}>
                  <label htmlFor="website">Leave this field empty</label>
                  <input type="text" id="website" name="website" tabIndex={-1} autoComplete="off" />
                </div>
                <input type="hidden" name="source" value={source} />

                <div className="group relative">
                  <label htmlFor="identifier" className="absolute -top-3 left-4 bg-background-deep px-2 text-[10px] font-mono text-neutral-400 group-focus-within:text-primary transition-colors tracking-widest z-10">
                    [01] YOUR_NAME
                  </label>
                  <input
                    type="text"
                    id="identifier"
                    name="identifier"
                    required
                    maxLength={100}
                    className="w-full bg-transparent border border-white/10 px-5 py-5 text-neutral-50 focus:outline-none focus:border-primary transition-colors font-mono text-sm placeholder:text-neutral-600 disabled:cursor-not-allowed"
                    placeholder={t("placeholder1")}
                  />
                  <div className="absolute top-0 left-0 w-[2px] h-0 bg-primary transition-all duration-300 group-focus-within:h-full" />
                </div>

                <div className="group relative">
                  <label htmlFor="transmission" className="absolute -top-3 left-4 bg-background-deep px-2 text-[10px] font-mono text-neutral-400 group-focus-within:text-primary transition-colors tracking-widest z-10">
                    [02] YOUR_EMAIL
                  </label>
                  <input
                    type="email"
                    id="transmission"
                    name="transmission"
                    required
                    maxLength={255}
                    className="w-full bg-transparent border border-white/10 px-5 py-5 text-neutral-50 focus:outline-none focus:border-primary transition-colors font-mono text-sm placeholder:text-neutral-600 disabled:cursor-not-allowed"
                    placeholder={t("placeholder2")}
                  />
                  <div className="absolute top-0 left-0 w-[2px] h-0 bg-primary transition-all duration-300 group-focus-within:h-full" />
                </div>

                {isListing ? (
                  listingFields
                ) : (
                  <details ref={listingRef} className="group/listing border border-white/10 open:pb-6">
                    <summary className="cursor-pointer list-none px-5 py-4 font-mono text-xs text-neutral-400 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary flex items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                      <span>{t("mapsToggle")}</span>
                      <span aria-hidden="true" className="text-primary transition-transform group-open/listing:rotate-45">+</span>
                    </summary>
                    <div className="px-5 pt-6 space-y-8">{listingFields}</div>
                  </details>
                )}

                <div className="group relative">
                  <label htmlFor="payload" className="absolute -top-3 left-4 bg-background-deep px-2 text-[10px] font-mono text-neutral-400 group-focus-within:text-primary transition-colors tracking-widest z-10">
                    {isListing ? <>[05] ANYTHING_ELSE <span className="normal-case tracking-normal text-neutral-500">({t("optional")})</span></> : "[03] YOUR_PROJECT"}
                  </label>
                  <textarea
                    id="payload"
                    name="payload"
                    required={!isListing}
                    maxLength={5000}
                    rows={5}
                    className="w-full bg-transparent border border-white/10 px-5 py-5 text-neutral-50 focus:outline-none focus:border-primary transition-colors font-mono text-sm resize-none placeholder:text-neutral-600 leading-relaxed disabled:cursor-not-allowed"
                    placeholder={t(isListing ? "placeholderListing" : "placeholder3")}
                  ></textarea>
                  <div className="absolute top-0 left-0 w-[2px] h-0 bg-primary transition-all duration-300 group-focus-within:h-full" />
                </div>
              </fieldset>

              {status === "error" && errorMessage && (
                <div role="alert" className="p-4 border border-red-500/20 bg-red-500/5 text-red-400 font-mono text-xs flex items-start gap-3">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>{t("errorPrefix")} {errorMessage}</p>
                </div>
              )}

              {status === "success" && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 border border-primary/20 bg-primary/5 text-primary font-mono text-xs flex items-start gap-3"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-2">
                    <p>{isListing ? t("successListing") : t("success1")}</p>
                    <div className="mt-2 p-3 bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 font-bold tracking-wider uppercase text-[10px] flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{t("success2")}</span>
                    </div>
                  </div>
                </motion.div>
              )}

              <button
                type="submit"
                disabled={status === "transmitting" || status === "success"}
                className="group relative w-full flex items-center justify-between px-8 py-5 bg-white/[0.02] border border-white/10 hover:border-primary transition-all duration-500 overflow-hidden cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-white/10"
              >
                <div className="absolute inset-0 w-0 bg-primary transition-all duration-500 ease-out group-hover:w-full z-0 group-disabled:w-0" />
                <span className="relative z-10 font-mono text-sm text-neutral-400 group-hover:text-background-deep group-disabled:group-hover:text-neutral-400 font-bold tracking-[0.2em] transition-colors duration-500">
                  {status === "idle" && (isListing ? t("btnListing") : t("btnIdle"))}
                  {status === "transmitting" && t("btnTx")}
                  {status === "success" && t("btnSuccess")}
                  {status === "error" && t("btnError")}
                </span>
                
                {status === "idle" && <ArrowRight className="relative z-10 w-5 h-5 text-primary group-hover:text-background-deep group-disabled:group-hover:text-primary group-hover:translate-x-2 transition-all duration-500" />}
                {status === "transmitting" && <div className="relative z-10 w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin group-hover:border-background-deep group-hover:border-t-transparent" />}
                {status === "success" && <CheckCircle2 className="relative z-10 w-5 h-5 text-green-500" />}
                {status === "error" && <AlertCircle className="relative z-10 w-5 h-5 text-red-500" />}
              </button>

              <p className="font-mono text-[11px] leading-relaxed text-neutral-500">
                {t("gdpr")}{" "}
                <Link href="/privacy-policy" className="text-neutral-400 underline underline-offset-2 hover:text-primary">
                  {t("gdprLink")}
                </Link>
              </p>
            </form>
          </div>
        </motion.div>

      </div>
    </section>
  );
}
