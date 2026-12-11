import { useId } from "react";
import type { BottleSpec } from "@/lib/bottles/spec";
import { CLASSIC } from "@/lib/bottles/spec";

/** Tint per scent tag. The first matching tag wins; the second tints the liquid's lower half. */
const TINTS: Record<string, string> = {
  fresh: "#9fd3c7",
  aquatic: "#5fa8d3",
  citrus: "#e8c547",
  green: "#8fb573",
  floral: "#e3a0b8",
  powdery: "#d8c3d9",
  fruity: "#e07a6a",
  sweet: "#e6a57a",
  vanilla: "#ecd3a0",
  gourmand: "#b9825a",
  amber: "#d08a3c",
  spicy: "#c2553a",
  woody: "#8a6a4a",
  oud: "#5a3a2a",
  leather: "#6b4a3a",
  smoky: "#6f6a68",
  musky: "#c9bfb2",
  aromatic: "#8d8fc4",
};

export function tintFor(tags: string[]) {
  return TINTS[tags.find((t) => TINTS[t]) ?? ""] ?? "#c9a96e";
}

const CAP_FINISH: Record<string, [string, string, string]> = {
  gold: ["#f0dfb6", "#c9a96e", "#7d6438"],
  silver: ["#f4f5f7", "#b9bec6", "#6d727a"],
  black: ["#4a4a50", "#1c1c21", "#060608"],
  white: ["#ffffff", "#e9e6df", "#b9b4aa"],
  wood: ["#a57a52", "#7a5434", "#4a311d"],
  glass: ["rgba(255,255,255,0.55)", "rgba(255,255,255,0.22)", "rgba(255,255,255,0.08)"],
};

function capStops(c: string | undefined): [string, string, string] {
  if (!c) return CAP_FINISH.gold;
  return CAP_FINISH[c] ?? [c, c, c];
}

const BASE = 113;

/** The body outline for a spec, in a 100 × 120 drawing. */
export function bodyPath(b: BottleSpec): string {
  const W = b.w;
  const H = b.h;
  const x0 = 50 - W / 2;
  const x1 = 50 + W / 2;
  const y1 = BASE;
  const y0 = BASE - H;
  const r = Math.min(b.r ?? 4, W / 2, H / 2);
  switch (b.s) {
    case "round":
    case "oval":
      return `M50 ${y0}a${W / 2} ${H / 2} 0 1 1 -0.01 0z`;
    case "cylinder": {
      const e = Math.min(4, H / 10);
      return `M${x0} ${y0 + e}q0 ${-e} ${W / 2} ${-e}t${W / 2} ${e}V${y1 - e}q0 ${e} ${-W / 2} ${e}t${-W / 2} ${-e}z`;
    }
    case "flask": {
      const nw = Math.max(10, W * 0.28);
      const s = Math.min(H * 0.32, W * 0.45);
      const rb = Math.min(r + 4, W / 3);
      return `M${50 - nw / 2} ${y0}C${x0 + 2} ${y0} ${x0} ${y0 + s * 0.35} ${x0} ${y0 + s}V${y1 - rb}Q${x0} ${y1} ${x0 + rb} ${y1}H${x1 - rb}Q${x1} ${y1} ${x1} ${y1 - rb}V${y0 + s}C${x1} ${y0 + s * 0.35} ${x1 - 2} ${y0} ${50 + nw / 2} ${y0}z`;
    }
    case "taperUp":
    case "taperDown": {
      const k = 0.68;
      const top = b.s === "taperUp" ? W : W * k;
      const bot = b.s === "taperUp" ? W * k : W;
      const rr = Math.min(r, 6);
      return `M${50 - top / 2 + rr} ${y0}H${50 + top / 2 - rr}Q${50 + top / 2} ${y0} ${50 + top / 2} ${y0 + rr}L${50 + bot / 2} ${y1 - rr}Q${50 + bot / 2} ${y1} ${50 + bot / 2 - rr} ${y1}H${50 - bot / 2 + rr}Q${50 - bot / 2} ${y1} ${50 - bot / 2} ${y1 - rr}L${50 - top / 2} ${y0 + rr}Q${50 - top / 2} ${y0} ${50 - top / 2 + rr} ${y0}z`;
    }
    case "faceted": {
      const c = Math.min(W, H) * 0.24;
      return `M${x0 + c} ${y0}H${x1 - c}L${x1} ${y0 + c}V${y1 - c}L${x1 - c} ${y1}H${x0 + c}L${x0} ${y1 - c}V${y0 + c}z`;
    }
    case "star": {
      const cx = 50;
      const cy = BASE - H / 2;
      const R = Math.min(W, H) / 2;
      const pts = Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 ? R * 0.48 : R;
        return `${(cx + Math.cos(a) * rad).toFixed(1)} ${(cy + Math.sin(a) * rad).toFixed(1)}`;
      });
      return `M${pts.join("L")}z`;
    }
    case "amphora": {
      const nw = W * 0.26;
      const neckH = H * 0.34;
      const yb = y0 + neckH;
      return `M${50 - nw / 2} ${y0}V${yb}C${x0 - 2} ${yb + H * 0.08} ${x0} ${y1} ${50 - W * 0.22} ${y1}H${50 + W * 0.22}C${x1} ${y1} ${x1 + 2} ${yb + H * 0.08} ${50 + nw / 2} ${yb}V${y0}z`;
    }
    case "hourglass": {
      const waist = W * 0.32;
      const ym = y0 + H * 0.5;
      return `M${x0 + 6} ${y0}H${x1 - 6}C${x1 + 2} ${y0 + H * 0.15} ${50 + waist} ${ym - H * 0.12} ${50 + waist} ${ym}C${50 + waist} ${ym + H * 0.14} ${x1 + 2} ${y1 - H * 0.12} ${x1 - 6} ${y1}H${x0 + 6}C${x0 - 2} ${y1 - H * 0.12} ${50 - waist} ${ym + H * 0.14} ${50 - waist} ${ym}C${50 - waist} ${ym - H * 0.12} ${x0 - 2} ${y0 + H * 0.15} ${x0 + 6} ${y0}z`;
    }
    case "rect":
    case "wide":
    default:
      return `M${x0 + r} ${y0}H${x1 - r}Q${x1} ${y0} ${x1} ${y0 + r}V${y1 - r}Q${x1} ${y1} ${x1 - r} ${y1}H${x0 + r}Q${x0} ${y1} ${x0} ${y1 - r}V${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}z`;
  }
}

/** Top of the body where the neck sits (shapes like stars have their own top). */
function bodyTop(b: BottleSpec) {
  if (b.s === "star") return BASE - b.h / 2 - Math.min(b.w, b.h) / 2;
  if (b.s === "round" || b.s === "oval") return BASE - b.h;
  return BASE - b.h;
}

function Cap({ b, y, fill }: { b: BottleSpec; y: number; fill: string }) {
  const w = b.capW ?? 20;
  const h = b.capH ?? 14;
  const x = 50 - w / 2;
  const top = y - h;
  switch (b.cap) {
    case "sphere":
      return <circle cx="50" cy={y - w / 2} r={w / 2} fill={fill} />;
    case "dome":
      return <path d={`M${x} ${y}V${y - h * 0.35}A${w / 2} ${h * 0.65} 0 0 1 ${x + w} ${y - h * 0.35}V${y}z`} fill={fill} />;
    case "faceted": {
      const c = Math.min(w, h) * 0.28;
      return <path d={`M${x + c} ${top}H${x + w - c}L${x + w} ${top + c}V${y}H${x}V${top + c}z`} fill={fill} />;
    }
    case "flower": {
      const R = w / 2;
      const cy = y - R;
      return (
        <g fill={fill}>
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i * Math.PI) / 3;
            return <circle key={i} cx={50 + Math.cos(a) * R * 0.55} cy={cy + Math.sin(a) * R * 0.55} r={R * 0.45} />;
          })}
          <circle cx="50" cy={cy} r={R * 0.3} fill="#f2d27a" />
        </g>
      );
    }
    case "disc":
      return <rect x={x} y={y - h} width={w} height={h} rx={h / 2} fill={fill} />;
    case "low":
    case "tall":
    case "block":
    default:
      return <rect x={x} y={top} width={w} height={h} rx={Math.min(2.5, w / 6)} fill={fill} />;
  }
}

/**
 * A perfume bottle illustration. With a spec it follows that bottle's general outline;
 * without one it draws a neutral classic bottle. Never logos or text.
 */
export function Bottle({
  spec,
  tags,
  size = 96,
  className = "",
  label = "Perfume bottle illustration",
}: {
  spec?: BottleSpec | null;
  tags: string[];
  size?: number;
  className?: string;
  label?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const b = spec ?? CLASSIC;
  const glass = b.glass ?? "clear";
  const main = b.color ?? tintFor(tags);
  const second = b.color ?? (tags.length > 1 ? tintFor(tags.slice(1)) : main);
  const body = bodyPath(b);
  const topY = bodyTop(b);
  const neckH = b.neck ?? 4;
  const neckW = Math.max(8, Math.min((b.capW ?? 20) * 0.6, 14));
  const level = topY + (BASE - topY) * 0.2;
  const [c1, c2, c3] = capStops(b.capC);
  const showLiquid = glass === "clear" || glass === "frosted";

  return (
    <svg viewBox="0 0 100 120" width={size} height={size * 1.2} className={className} role="img" aria-label={label}>
      <defs>
        <linearGradient id={`liq${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={main} stopOpacity={glass === "opaque" ? 1 : 0.92} />
          <stop offset="1" stopColor={second} stopOpacity={glass === "opaque" ? 1 : 0.72} />
        </linearGradient>
        <linearGradient id={`shine${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity={glass === "opaque" ? 0.18 : 0.2} />
          <stop offset=".35" stopColor="#fff" stopOpacity=".02" />
          <stop offset=".8" stopColor="#fff" stopOpacity=".0" />
          <stop offset="1" stopColor="#fff" stopOpacity=".12" />
        </linearGradient>
        <linearGradient id={`cap${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c1} />
          <stop offset=".5" stopColor={c2} />
          <stop offset="1" stopColor={c3} />
        </linearGradient>
        <clipPath id={`clip${uid}`}>
          <path d={body} />
        </clipPath>
        <radialGradient id={`halo${uid}`} cx=".5" cy=".6" r=".5">
          <stop offset="0" stopColor={main} stopOpacity=".3" />
          <stop offset="1" stopColor={main} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="80" rx="48" ry="38" fill={`url(#halo${uid})`} />
      <g clipPath={`url(#clip${uid})`}>
        {glass === "clear" && <rect width="100" height="120" fill="rgba(255,255,255,0.05)" />}
        {glass === "frosted" && <rect width="100" height="120" fill="rgba(255,255,255,0.22)" />}
        {showLiquid && (
          <>
            <rect x="0" y={level} width="100" height={120 - level} fill={`url(#liq${uid})`} opacity={glass === "frosted" ? 0.7 : 1} />
            <rect x="0" y={level} width="100" height="1.1" fill="#fff" opacity=".35" />
          </>
        )}
        {!showLiquid && <rect width="100" height="120" fill={`url(#liq${uid})`} />}
        {b.label && (
          <rect x={50 - b.w * 0.3} y={BASE - b.h * 0.62} width={b.w * 0.6} height={b.h * 0.3} rx="1" fill="#f3eee4" opacity=".88" />
        )}
        <rect width="100" height="120" fill={`url(#shine${uid})`} />
      </g>
      <path d={body} fill="none" stroke="rgba(243,238,228,0.5)" strokeWidth="0.9" />
      <rect x={50 - neckW / 2} y={topY - neckH} width={neckW} height={neckH + 0.6} fill="rgba(243,238,228,0.3)" />
      <Cap b={b} y={topY - neckH + 0.4} fill={`url(#cap${uid})`} />
    </svg>
  );
}
