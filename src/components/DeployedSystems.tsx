"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, ArrowDown, Lock } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { PROJECTS, type ProjectKey } from "../data/verticals";

// Home portfolio: the project list on the left, and on the right a 3D deck
// of browser windows (one per project) with a phone in front showing the
// active site's mobile version. Styles and the motion itself are in
// styles/works-deck.css.
//
// Screens tall enough (see PIN_QUERY): the section is pinned while the page
// scrolls through a tall track, and the scroll position picks the front
// project. The deck steps toward it one window at a time. On phones the
// pinned view is compact: the heading scrolls by first, and the list gives
// way to progress bars plus the active project. Elsewhere (short screens)
// it advances every 3s (paused on hover, focus or touch) and can be swiped.
//
// The deck is driven imperatively (classes and --slot on the windows) so a
// step never waits on a React render; React state only follows the front
// project for the list, the link and the phone.

const KEYS = Object.keys(PROJECTS) as ProjectKey[];
const N = KEYS.length;
const AUTO_MS = 3000; // auto mode: time per project
const STEP_MS = 520; // fly-out duration (matches .wd-win.is-out)
const PHONE_SWAP_MS = 380; // phone drop-away (matches .wd-phone.is-swap)
// Pinned on desktops at least 760px tall, and on phones/tablets at least
// 600px tall (compact layout, see works-deck.css). Keep in sync with the CSS.
const PIN_QUERY =
  "(min-width: 1024px) and (min-height: 760px) and (prefers-reduced-motion: no-preference), " +
  "(max-width: 1023.98px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)";

const pad = (n: number) => String(n).padStart(2, "0");
const mod = (a: number, n: number) => ((a % n) + n) % n;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const vars = (v: Record<string, string | number>) => v as CSSProperties;

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

type Engine = {
  step: (i: number) => void;
  go: (i: number) => void;
  onScroll: (p: number) => void;
  hold: (on: boolean) => void;
};

export function DeployedSystems() {
  const t = useTranslations("DeployedSystems");
  const reduce = useReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null); // the tall scroll track while pinned
  const stageRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const engine = useRef<Engine | null>(null);

  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(0); // project on the phone screen

  // Pinned mode: progress through the tall track picks the project.
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => engine.current?.onScroll(p));

  // The deck unfolds from a flat stack as it comes into view. (Reduced
  // motion pins these to the unfolded values in CSS, so the server and
  // client render the same thing.)
  const { scrollYProgress: enter } = useScroll({ target: stageRef, offset: ["start end", "start 0.25"] });
  // The angles themselves are in CSS (.wd-deck --tx0/--tx1 …).
  const sp = useTransform(enter, (p) => 1 - Math.pow(1 - p, 3));

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    const stage = stageRef.current;
    const cards = cardRefs.current;
    if (!section || !track || !stage || cards.some((c) => !c)) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mqPin = matchMedia(PIN_QUERY);
    let pin = mqPin.matches;
    let cur = 0;
    let want = 0;
    let busy = false;
    let held = false;
    let inView = false;
    let timer = 0;
    const timeouts = new Set<number>();
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timeouts.delete(id);
        fn();
      }, ms);
      timeouts.add(id);
    };

    const place = (c: HTMLElement, slot: number) => {
      c.style.setProperty("--slot", String(slot));
      c.toggleAttribute("data-front", slot === 0);
    };
    const deal = () => cards.forEach((c, i) => place(c!, mod(i - cur, N)));

    const schedule = () => {
      clearTimeout(timer);
      if (!pin && !reduced && !held && inView) timer = window.setTimeout(() => step(cur + 1), AUTO_MS);
    };

    const settle = () => {
      busy = false;
      if (pin && want !== cur) step(cur + Math.sign(want - cur));
      else schedule();
    };

    // One step forward: the front window flies out toward the viewer, then
    // rejoins at the back. One step back: the back window flies in from that
    // spot. Anything else just re-deals the deck.
    function step(target: number) {
      const i = mod(target, N);
      if (busy || i === cur) return;
      const d = mod(i - cur, N);
      if (reduced || (d !== 1 && d !== N - 1)) {
        cur = i;
        deal();
        setActive(i);
        schedule();
        return;
      }
      busy = true;
      if (d === 1) {
        const out = cards[cur]!;
        out.classList.add("is-out");
        cur = i;
        cards.forEach((c, j) => c !== out && place(c!, mod(j - cur, N)));
        setActive(i);
        later(() => {
          out.classList.add("is-snap");
          out.classList.remove("is-out");
          place(out, N - 1);
          void out.offsetWidth;
          out.classList.remove("is-snap");
          settle();
        }, STEP_MS);
      } else {
        const back = cards[i]!;
        back.classList.add("is-snap", "is-out");
        void back.offsetWidth;
        back.classList.remove("is-snap", "is-out");
        cur = i;
        deal();
        setActive(i);
        later(settle, STEP_MS);
      }
    }

    const bars = (raw: number) =>
      barRefs.current.forEach((b, i) => {
        if (b) b.style.transform = i === cur ? `scaleY(${clamp01(raw - cur + 0.5).toFixed(3)})` : "scaleY(0)";
      });

    const onScroll = (p: number) => {
      if (!pin) return;
      const raw = p * (N - 1);
      want = Math.round(raw);
      if (!busy && want !== cur) step(cur + Math.sign(want - cur));
      bars(raw);
    };

    // A tab or a back window was chosen. Pinned: scroll to that project's
    // spot (the scroll handler then steps the deck). Otherwise step there.
    const go = (i: number) => {
      if (i === cur) return;
      if (pin) {
        const top = track.getBoundingClientRect().top + window.scrollY;
        const span = track.offsetHeight - window.innerHeight;
        window.scrollTo({ top: top + (i / (N - 1)) * span + 1, behavior: reduced ? "auto" : "smooth" });
      } else step(i);
    };

    const hold = (on: boolean) => {
      held = on;
      section.classList.toggle("wd-hold", on);
      schedule();
    };

    const onMode = () => {
      pin = mqPin.matches;
      barRefs.current.forEach((b) => b && (b.style.transform = ""));
      if (pin) {
        // Landing mid-section (reload, anchor): jump straight to its project.
        const raw = scrollYProgress.get() * (N - 1);
        want = Math.round(raw);
        if (want !== cur) {
          cur = want;
          deal();
          setActive(cur);
        }
        bars(raw);
      }
      schedule();
    };

    engine.current = { step, go, onScroll, hold };
    mqPin.addEventListener("change", onMode);
    onMode();

    // Auto mode only runs while the section is on screen.
    const io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      schedule();
    });
    io.observe(section);

    // Mouse: hovering pauses. Touch: a tap pauses briefly; a swipe steps.
    const enterH = (e: PointerEvent) => e.pointerType === "mouse" && hold(true);
    const leaveH = (e: PointerEvent) => e.pointerType === "mouse" && hold(false);
    const focusIn = () => hold(true);
    const focusOut = (e: FocusEvent) => !section.contains(e.relatedTarget as Node) && hold(false);
    let sx: number | null = null;
    const down = (e: PointerEvent) => {
      sx = e.clientX;
      if (e.pointerType !== "mouse") hold(true);
    };
    const up = (e: PointerEvent) => {
      if (sx === null) return;
      const dx = e.clientX - sx;
      sx = null;
      if (Math.abs(dx) > 40) {
        const next = cur + (dx < 0 ? 1 : -1);
        if (!pin) step(next);
        else if (next >= 0 && next < N) go(next);
      }
      if (e.pointerType !== "mouse") later(() => hold(false), 1500);
    };
    section.addEventListener("pointerenter", enterH);
    section.addEventListener("pointerleave", leaveH);
    section.addEventListener("focusin", focusIn);
    section.addEventListener("focusout", focusOut);
    stage.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);

    return () => {
      engine.current = null;
      mqPin.removeEventListener("change", onMode);
      io.disconnect();
      clearTimeout(timer);
      timeouts.forEach(clearTimeout);
      section.removeEventListener("pointerenter", enterH);
      section.removeEventListener("pointerleave", leaveH);
      section.removeEventListener("focusin", focusIn);
      section.removeEventListener("focusout", focusOut);
      stage.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
    };
  }, [scrollYProgress]);

  // Pointer tilt and glare on the deck (mouse only), eased per frame while moving.
  useEffect(() => {
    const stage = stageRef.current;
    const deck = deckRef.current;
    if (!stage || !deck) return;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const s = { x: 0, y: 0, tx: 0, ty: 0, gx: 45 };
    let raf = 0;
    const tick = () => {
      s.x += (s.tx - s.x) * 0.08;
      s.y += (s.ty - s.y) * 0.08;
      deck.style.setProperty("--px", `${s.x.toFixed(2)}deg`);
      deck.style.setProperty("--py", `${s.y.toFixed(2)}deg`);
      deck.style.setProperty("--gx", `${s.gx.toFixed(1)}%`);
      raf = Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) > 0.02 ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      const b = stage.getBoundingClientRect();
      const u = (e.clientX - b.left) / b.width;
      const v = (e.clientY - b.top) / b.height;
      s.tx = (v - 0.5) * -8;
      s.ty = (u - 0.5) * 12;
      s.gx = 20 + u * 60;
      kick();
    };
    const leave = () => {
      s.tx = 0;
      s.ty = 0;
      kick();
    };
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", leave);
    return () => {
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, []);

  // The phone drops away, then comes back up showing the new project.
  useEffect(() => {
    if (active === shown) return;
    const id = window.setTimeout(() => setShown(active), reduce ? 0 : PHONE_SWAP_MS);
    return () => clearTimeout(id);
  }, [active, shown, reduce]);

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const dir = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const i = mod(active + dir, N);
    tabRefs.current[i]?.focus();
    engine.current?.go(i);
  };

  const current = PROJECTS[KEYS[active]];

  const heading = (
    <>
      <div className="flex items-center gap-3 mb-4">
        <div className="w-1.5 h-1.5 bg-primary" aria-hidden="true" />
        <div className="font-mono text-xs tracking-[0.2em] text-primary uppercase">{t("eyebrow")}</div>
      </div>
      <h2 className="font-logo text-4xl md:text-5xl text-primary uppercase tracking-tighter">{t("title2")}</h2>
      <p className="mt-4 max-w-xl text-neutral-400 leading-relaxed">{t("subtitle")}</p>
    </>
  );

  return (
    <section
      ref={sectionRef}
      className="wd-section relative bg-background border-t border-white/5 lucien-blueprint overflow-x-clip"
      style={vars({ "--wd-n": N, "--wd-dur": `${AUTO_MS / 1000}s` })}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px]"
        style={{ background: "radial-gradient(40% 60% at 15% 0%, rgba(92,156,255,0.12), transparent)" }}
      />
      {/* Phones while pinned: the heading scrolls by before the pinned part */}
      <div className="wd-head-out relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-24 pb-2">{heading}</div>

      <div ref={trackRef} className="wd-track">
      <div className="wd-pin">
        <div className="wd-grid relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-24 md:py-32 lg:py-16 grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:items-center">
          {/* Left: heading and the project list */}
          <div className="flex flex-col">
            <div className="wd-head-in">{heading}</div>

            {/* Phones while pinned: progress bars and the active project only */}
            <div className="wd-active">
              <div className="flex items-center justify-between gap-4">
                <div className="flex gap-1" role="group" aria-label={t("eyebrow")}>
                  {KEYS.map((key, i) => (
                    <button
                      key={key}
                      type="button"
                      className="wd-dot"
                      aria-label={PROJECTS[key].name}
                      aria-current={i === active ? "true" : undefined}
                      onClick={() => engine.current?.go(i)}
                      style={vars({ "--c": PROJECTS[key].accent })}
                    />
                  ))}
                </div>
                <span className="font-mono text-[11px] text-neutral-500" aria-hidden="true">
                  {pad(active + 1)} / {pad(N)}
                </span>
              </div>
              <div key={active} className="wd-active-body" aria-live="polite">
                <div className="mt-3 flex items-baseline justify-between gap-3">
                  <span className="font-heading font-bold text-lg text-neutral-50">{current.name}</span>
                  <span className="font-mono text-[11px] text-right" style={{ color: current.accent }}>
                    {t(`h${current.msg}`)}
                  </span>
                </div>
                <div className="mt-0.5 font-mono text-[11px] tracking-[0.08em] text-neutral-400">{t(`c${current.msg}`)}</div>
                <p className="mt-2 text-sm leading-relaxed text-neutral-400 line-clamp-2">{t(`m${current.desc ?? current.msg}`)}</p>
              </div>
            </div>

            <div role="tablist" aria-label={t("eyebrow")} aria-orientation="vertical" className="wd-list mt-6 flex flex-col gap-1" onKeyDown={onTabKey}>
              {KEYS.map((key, i) => {
                const p = PROJECTS[key];
                const selected = i === active;
                return (
                  <button
                    key={key}
                    ref={(el) => {
                      tabRefs.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`wd-tab-${key}`}
                    aria-selected={selected}
                    aria-controls="wd-panel"
                    tabIndex={selected ? 0 : -1}
                    onClick={() => engine.current?.go(i)}
                    className="wd-tab"
                    style={vars({ "--c": p.accent })}
                  >
                    <span className="wd-tab-sq" aria-hidden="true" />
                    <span className="font-heading font-bold text-base text-neutral-50">{p.name}</span>
                    <span className="wd-tab-hl hidden sm:block">{t(`h${p.msg}`)}</span>
                    <span className="col-start-2 col-end-4 truncate font-mono text-[11px] tracking-[0.08em] text-neutral-400">{t(`c${p.msg}`)}</span>
                    <span className="wd-tab-desc">
                      <span className="mt-2 text-sm leading-relaxed text-neutral-400">{t(`m${p.desc ?? p.msg}`)}</span>
                    </span>
                    {/* key restarts the auto-mode countdown on every change */}
                    <span
                      key={selected ? `on-${active}` : "off"}
                      ref={(el) => {
                        barRefs.current[i] = el;
                      }}
                      className="wd-tab-bar"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>

            <a
              href={current.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t("visit")}: ${current.name}`}
              className="wd-visit group/link mt-6 inline-flex w-fit items-center gap-2 border-b pb-1 font-mono text-xs uppercase tracking-[0.12em] transition-colors"
              style={{ color: current.accent, borderColor: `color-mix(in srgb, ${current.accent} 45%, transparent)` }}
            >
              {t("visit")}
              <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" aria-hidden="true" />
            </a>
            <p className="wd-scrollcue hidden mt-5 font-mono text-[11px] tracking-[0.1em] text-neutral-600">
              <ArrowDown className="inline w-3 h-3 mr-1.5 -mt-0.5" aria-hidden="true" />
              {t("scrollHint")}
            </p>
          </div>

          {/* Right (above on phones): the deck */}
          <div
            ref={stageRef}
            id="wd-panel"
            role="tabpanel"
            aria-labelledby={`wd-tab-${KEYS[active]}`}
            className="wd-stage order-first lg:order-none"
          >
            <div className="wd-floor" aria-hidden="true" />
            <motion.div
              ref={deckRef}
              className="wd-deck"
              style={{ ["--sp" as string]: sp }}
            >
              {KEYS.map((key, i) => {
                const p = PROJECTS[key];
                return (
                  <figure
                    key={key}
                    ref={(el) => {
                      cardRefs.current[i] = el;
                    }}
                    className="wd-win"
                    // Initial deal; after mount the deck is moved imperatively.
                    style={vars({ "--slot": i, "--c": p.accent })}
                    data-front={i === 0 ? "" : undefined}
                    onClick={() => engine.current?.go(i)}
                  >
                    <div className="wd-win-bar">
                      <span className="wd-win-dots" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>
                      <span className="wd-win-url">
                        <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{hostOf(p.url)}</span>
                      </span>
                    </div>
                    <div className="wd-shot">
                      <Image
                        src={p.image}
                        alt={`${p.name} website preview`}
                        fill
                        sizes="(min-width: 1024px) 560px, 80vw"
                        className="object-cover object-top"
                        draggable={false}
                      />
                      <span className="wd-glare" aria-hidden="true" />
                    </div>
                    <span className="wd-edge" aria-hidden="true" />
                  </figure>
                );
              })}

              <div className={`wd-phone${active !== shown ? " is-swap" : ""}`} style={vars({ "--c": PROJECTS[KEYS[shown]].accent })} aria-hidden="true">
                <div className="wd-phone-body">
                  <div className="wd-phone-scr">
                    {KEYS.map((key, i) => {
                      const p = PROJECTS[key];
                      return (
                        // Already small, pre-sized webp (360px wide): served as is
                        <Image
                          key={key}
                          src={p.mobile}
                          alt=""
                          width={360}
                          height={p.mobileScroll ? 2400 : 784}
                          unoptimized
                          draggable={false}
                          className={`${i === shown ? "is-on" : ""}${p.mobileScroll ? " is-scroll" : ""}`}
                        />
                      );
                    })}
                  </div>
                </div>
                <span className="wd-phone-notch" />
                <span className="wd-phone-gl" />
              </div>
            </motion.div>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
