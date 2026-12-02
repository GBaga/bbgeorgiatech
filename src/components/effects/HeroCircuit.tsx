import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { Link } from "../../i18n/routing";
import { VERTICALS, type Vertical } from "../../data/verticals";

// Home hero, phones and tablets (below lg): a 4 x 2 strip of the eight
// businesses under the CTAs. A beam runs along the top row and back along
// the gap between the rows, switching each tile on as it passes. Plain CSS
// (see .hc-* in globals.css); HeroSection sets data-run on the strip once it
// scrolls into view. Each tile links to its /for/[slug] page.
// Desktop gets the isometric city instead (IsoCity.tsx).

type P = readonly [number, number];

const TILES = VERTICALS.filter((v) => v.ready).slice(0, 8);

const vars = (v: Record<string, string | number>) => v as CSSProperties;
const r = (n: number) => Math.round(n * 1000) / 1000;
const toPath = (pts: readonly P[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x + 0.5} ${y + 0.5}`).join(" ");
const dist = (pts: readonly P[]) =>
  pts.reduce((sum, p, i) => (i ? sum + Math.abs(p[0] - pts[i - 1][0]) + Math.abs(p[1] - pts[i - 1][1]) : 0), 0);

// One stretch of beam: a trace that stays behind plus a comet (tail + head).
function Beam({ points, start, dur }: { points: readonly P[]; start: number; dur: number }) {
  const L = dist(points);
  const d = toPath(points);
  const tail = Math.min(0.5, 110 / L);
  const head = Math.min(0.2, 16 / L);
  return (
    <>
      <path d={d} pathLength={1} className="hc-trace" style={vars({ "--d": `${r(start)}s`, "--t": `${r(dur)}s` })} />
      <path d={d} pathLength={1} className="hc-comet" style={vars({ "--f": r(tail), "--d": `${r(start)}s`, "--t": `${r(dur * (1 + tail))}s` })} />
      <path d={d} pathLength={1} className="hc-comet hc-head" style={vars({ "--f": r(head), "--d": `${r(start)}s`, "--t": `${r(dur * (1 + head))}s` })} />
    </>
  );
}

// A faint pulse that repeats the route once the intro has played.
function Ambient({ points, start }: { points: readonly P[]; start: number }) {
  return <path d={toPath(points)} pathLength={1} className="hc-ambient" style={vars({ "--f": r(140 / dist(points)), "--d": `${start}s` })} />;
}

function useLabels() {
  const t = useTranslations("Hero");
  const tv = useTranslations("Verticals");
  return (v: Vertical) => ({ short: t(`sectors.${v.key}`), full: tv(`${v.key}.name`) });
}

// The SVG is stretched to the strip's width (viewBox 400 wide, height in real
// pixels), so the timings below are in viewBox units.
const STRIP_T0 = 0.9;
const STRIP_DUR = 2.6;
const STRIP_H = 137; // 1px top + two 64px rows + 8px gap
const STRIP_MID = 69; // centre of the gap between the rows
const STRIP_ROUTE: P[] = [[0, 0], [399, 0], [399, STRIP_MID - 0.5], [0, STRIP_MID - 0.5]];

export function HeroCircuitStrip() {
  const labels = useLabels();
  const total = dist(STRIP_ROUTE);

  return (
    <div className="hc-strip">
      {TILES.map((v, n) => {
        const centre = (n % 4) * 100 + 50;
        // Top row lights left to right, bottom row right to left.
        const at = n < 4 ? centre : 400 + STRIP_MID + (400 - centre);
        const { short, full } = labels(v);
        return (
          <Link
            key={v.slug}
            href={`/for/${v.slug}`}
            aria-label={full}
            className="hc-stile"
            style={vars({ "--c": v.accent, "--d": `${r(STRIP_T0 + (STRIP_DUR * at) / total)}s`, "--a": `${r(0.5 + n * 0.04)}s` })}
          >
            <span className="hc-wash" />
            <v.icon className="hc-ico" strokeWidth={1.6} aria-hidden="true" />
            <b aria-hidden="true">{short}</b>
          </Link>
        );
      })}
      <svg className="hc-strip-wires" viewBox={`0 0 400 ${STRIP_H}`} preserveAspectRatio="none" aria-hidden="true">
        <Beam points={STRIP_ROUTE} start={STRIP_T0} dur={STRIP_DUR} />
        <Ambient points={STRIP_ROUTE} start={STRIP_T0 + STRIP_DUR + 2.8} />
      </svg>
    </div>
  );
}
