"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { Link } from "../../i18n/routing";
import { VERTICALS } from "../../data/verticals";

// Home hero visual (lg+): the blueprint grid lifts into an isometric city of
// eight businesses, one per industry page. A beam runs down the street and
// into every lot in turn; each building rises and lights up as the beam
// reaches it. After that, packets arc from roof to roof, one every 1.5s.
//
// Everything is laid out at render time and animated with plain CSS (see
// styles/iso-city.css), so it starts on first paint. JavaScript only adds the
// pointer tilt and the "/for/…" hint under the city. Each building links to
// its /for/[slug] page. Phones get HeroCircuitStrip instead.
//
// Plan coordinates: two rows of 80px lots (y 0–80 and 160–240) either side of
// a street (centre y 120), four columns 140px apart.

const LOT = 80;
const GAP = 60;
const STREET_Y = 120;
const X0 = -170; // beam enters here …
const X1 = 640; // … and leaves here
const HEIGHTS = [56, 92, 76, 52, 100, 70, 70, 58];
const T0 = 1.6; // s: beam starts, once the city has tilted into 3D
const SPEED = 330; // plan px per second
const HOP = 1.5; // s between packets
const HOP_ORDER = [0, 5, 2, 7, 1, 6, 3, 4]; // a loop through all eight

const TILES = VERTICALS.filter((v) => v.ready).slice(0, 8);

type P = readonly [number, number];
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const cx = (n: number) => (n >> 1) * (LOT + GAP) + LOT / 2;
const door = (n: number) => (n & 1 ? 2 * LOT : LOT); // where the lot meets the street
const toPath = (pts: readonly P[]) => "M" + pts.map((p) => p.join(" ")).join(" L");
const vars = (v: Record<string, string | number>) => v as CSSProperties;

// Intro route: along the street, then into every lot in turn. In each column
// the beam touches one building, crosses the street to the one opposite and
// comes back out (top→bottom, then bottom→top in the next column).
function route() {
  const pts: P[] = [[X0, STREET_Y]];
  const hit: number[] = [];
  let len = 0;
  const to = (x: number, y: number) => {
    const [px, py] = pts[pts.length - 1];
    len += Math.abs(x - px) + Math.abs(y - py);
    pts.push([x, y]);
  };
  for (let col = 0; col < 4; col++) {
    const order = col % 2 ? [1, 0] : [0, 1];
    to(cx(col * 2), STREET_Y);
    for (const b of order) {
      const n = col * 2 + b;
      to(cx(n), door(n));
      hit[n] = len;
    }
    to(cx(col * 2), STREET_Y);
  }
  to(X1, STREET_Y);
  return { pts, hit, len };
}

const ROUTE = route();
const at = (dist: number) => T0 + dist / SPEED;
const DUR = ROUTE.len / SPEED;
const LAST_HIT = at(Math.max(...ROUTE.hit));

/** When the intro has finished; the hero's main CTA pings at this point. */
export const ISO_PING = r3(LAST_HIT + 0.5);

// Packets: each flies the first 10% of the cycle, so the receiver's roof
// flashes at start + 10% of the cycle. Keyframes trace an arc from roof to
// roof (smoothstep along the ground, a parabola in height).
const CYCLE = HOP_ORDER.length * HOP;
const HOPS_AT = T0 + DUR + 0.6;
const roof = (n: number) => [cx(n), (n & 1 ? 2 * LOT : 0) + LOT / 2, HEIGHTS[n] + 3] as const;

const HOPS = HOP_ORDER.map((from, i) => {
  const to = HOP_ORDER[(i + 1) % HOP_ORDER.length];
  const start = HOPS_AT + i * HOP;
  const A = roof(from);
  const B = roof(to);
  const lift = 60 + Math.hypot(B[0] - A[0], B[1] - A[1]) * 0.25;
  let kf = `@keyframes iso-pk${i}{`;
  for (let s = 0; s <= 10; s++) {
    const t = s / 10;
    const e = t * t * (3 - 2 * t);
    const x = A[0] + (B[0] - A[0]) * e;
    const y = A[1] + (B[1] - A[1]) * e;
    const z = A[2] + (B[2] - A[2]) * e + 4 * lift * e * (1 - e);
    kf += `${s}%{opacity:${s ? 1 : 0};transform:translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px)}`;
  }
  kf += `10.5%,100%{opacity:0;transform:translate3d(${B[0]}px,${B[1]}px,${B[2]}px)}}`;
  return { from, to, start, kf };
});

const HOP_CSS = HOPS.map((h) => h.kf).join("");
const ARRIVE: number[] = [];
for (const h of HOPS) ARRIVE[h.to] = r3(h.start + 0.1 * CYCLE);

const TRAIL = [["iso-pk", 0], ["iso-pk iso-t1", 0.06], ["iso-pk iso-t2", 0.12], ["iso-pk iso-t3", 0.18]] as const;

export function IsoCity() {
  const t = useTranslations("Hero");
  const tv = useTranslations("Verticals");
  const stageRef = useRef<HTMLDivElement>(null);
  const cityRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<string | null>(null);

  // Pointer tilt: eases toward the pointer, and only runs while moving.
  useEffect(() => {
    const city = cityRef.current;
    const host = stageRef.current?.closest("section");
    if (!city || !host) return;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const s = { x: 0, z: 0, tx: 0, tz: 0 };
    let raf = 0;
    const tick = () => {
      s.x += (s.tx - s.x) * 0.06;
      s.z += (s.tz - s.z) * 0.06;
      city.style.setProperty("--px", `${s.x.toFixed(2)}deg`);
      city.style.setProperty("--pz", `${s.z.toFixed(2)}deg`);
      raf = Math.abs(s.tx - s.x) + Math.abs(s.tz - s.z) > 0.02 ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      const b = host.getBoundingClientRect();
      s.tx = ((e.clientY - b.top) / b.height - 0.5) * -10;
      s.tz = ((e.clientX - b.left) / b.width - 0.5) * 14;
      kick();
    };
    const leave = () => {
      s.tx = 0;
      s.tz = 0;
      kick();
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, []);

  const d = toPath(ROUTE.pts);
  const tail = 70 / ROUTE.len;
  const head = 12 / ROUTE.len;

  return (
    <div ref={stageRef} className="iso-stage">
      <style dangerouslySetInnerHTML={{ __html: HOP_CSS }} />
      <div ref={cityRef} className="iso-city" style={vars({ "--iso-cyc": `${CYCLE}s` })}>
        <div className="iso-floor" />
        <div className="iso-street" />
        <svg className="iso-plan" aria-hidden="true">
          <defs>
            <linearGradient id="iso-trace" gradientUnits="userSpaceOnUse" x1={X0} y1="0" x2={X1} y2="0">
              <stop offset="0" stopColor="#5c9cff" stopOpacity="0" />
              <stop offset="0.3" stopColor="#5c9cff" stopOpacity="0.6" />
              <stop offset="0.8" stopColor="#5c9cff" stopOpacity="0.6" />
              <stop offset="1" stopColor="#5c9cff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={d} pathLength={1} className="iso-trace" style={vars({ "--d": `${T0}s`, "--t": `${r3(DUR)}s` })} />
          <path d={d} pathLength={1} className="iso-comet" style={vars({ "--f": r3(tail), "--d": `${T0}s`, "--t": `${r3(DUR * (1 + tail))}s` })} />
          <path d={d} pathLength={1} className="iso-comet iso-head" style={vars({ "--f": r3(head), "--d": `${T0}s`, "--t": `${r3(DUR * (1 + head))}s` })} />
          {TILES.map((v, n) => (
            <path
              key={v.slug}
              d={`M${cx(n)} ${STREET_Y} L${cx(n)} ${door(n)}`}
              pathLength={1}
              className="iso-spur"
              style={vars({ "--c": v.accent, "--d": `${r3(at(ROUTE.hit[n]) - 0.05)}s` })}
            />
          ))}
        </svg>

        {TILES.map((v, n) => {
          const col = n >> 1;
          const bottom = n & 1;
          const full = tv(`${v.key}.name`);
          return (
            <Link
              key={v.slug}
              href={`/for/${v.slug}`}
              aria-label={full}
              title={full}
              className="iso-bld"
              onPointerEnter={() => setHover(v.slug)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(v.slug)}
              onBlur={() => setHover(null)}
              style={{
                left: col * (LOT + GAP),
                top: bottom ? 2 * LOT : 0,
                width: LOT,
                height: LOT,
                ...vars({
                  "--H": `${HEIGHTS[n]}px`,
                  "--c": v.accent,
                  "--d": `${r3(at(ROUTE.hit[n]))}s`,
                  "--bd": `${ARRIVE[n]}s`,
                  // neighbouring tags sit at two heights so they don't touch
                  "--tl": `${14 + ((col + bottom) % 2) * 26}px`,
                }),
              }}
            >
              <span className="iso-glow" />
              <span className="iso-shadow" />
              <span className="iso-foot" />
              <span className="iso-face iso-fx iso-f-back" />
              <span className="iso-face iso-fy iso-f-left" />
              <span className="iso-face iso-fy iso-f-right" />
              <span className="iso-face iso-fx iso-f-front" />
              <span className="iso-roof">
                <v.icon strokeWidth={1.6} aria-hidden="true" />
              </span>
              <span className="iso-beacon" />
              <span className="iso-tag" aria-hidden="true">
                <span>{t(`sectors.${v.key}`)}</span>
              </span>
            </Link>
          );
        })}

        {HOPS.map((h, i) =>
          TRAIL.map(([cls, lag]) => (
            <span
              key={`${i}-${cls}`}
              className={cls}
              style={vars({ "--c": TILES[h.from].accent, "--kf": `iso-pk${i}`, "--d": `${r3(h.start + lag)}s` })}
            />
          )),
        )}
      </div>

      <p className="iso-route" aria-hidden="true">
        {"› "}
        {hover ? <b>/for/{hover}</b> : t("circuitHint")}
      </p>
    </div>
  );
}
