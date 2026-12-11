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
    case "gem": {
      const t = W * 0.24;
      const b2 = W * 0.26;
      return `M${x0 + t} ${y0}H${x1 - t}L${x1} ${y0 + H * 0.24}V${y1 - H * 0.3}L${x1 - b2} ${y1}H${x0 + b2}L${x0} ${y1 - H * 0.3}V${y0 + H * 0.24}z`;
    }
    case "deco": {
      const s1 = W * 0.14;
      const s2 = W * 0.28;
      const t1 = H * 0.3;
      const t2 = H * 0.15;
      return `M${x0} ${y1}V${y0 + t1}H${x0 + s1}V${y0 + t2}H${x0 + s2}V${y0}H${x1 - s2}V${y0 + t2}H${x1 - s1}V${y0 + t1}H${x1}V${y1}z`;
    }
    case "drop": {
      const R = W / 2;
      const cy = y1 - R;
      return `M50 ${y0}C${50 + W * 0.1} ${y0 + H * 0.22} ${x1} ${cy - R * 0.55} ${x1} ${cy}A${R} ${R} 0 0 1 ${x0} ${cy}C${x0} ${cy - R * 0.55} ${50 - W * 0.1} ${y0 + H * 0.22} 50 ${y0}z`;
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

type Paint = { fill: string; stroke: string; strokeWidth: number; strokeLinejoin: "round" };

function Cap({ b, y, paint }: { b: BottleSpec; y: number; paint: Paint }) {
  const w = b.capW ?? 20;
  const h = b.capH ?? 14;
  const x = 50 - w / 2;
  const top = y - h;
  switch (b.cap) {
    case "sphere":
      return <circle cx="50" cy={y - w / 2} r={w / 2} {...paint} />;
    case "dome":
      return <path d={`M${x} ${y}V${y - h * 0.35}A${w / 2} ${h * 0.65} 0 0 1 ${x + w} ${y - h * 0.35}V${y}z`} {...paint} />;
    case "faceted": {
      const c = Math.min(w, h) * 0.28;
      return <path d={`M${x + c} ${top}H${x + w - c}L${x + w} ${top + c}V${y}H${x}V${top + c}z`} {...paint} />;
    }
    case "flower": {
      const R = w / 2;
      const cy = y - R;
      return (
        <g {...paint}>
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i * Math.PI) / 3;
            return <circle key={i} cx={50 + Math.cos(a) * R * 0.55} cy={cy + Math.sin(a) * R * 0.55} r={R * 0.45} />;
          })}
          <circle cx="50" cy={cy} r={R * 0.3} fill="#f2d27a" />
        </g>
      );
    }
    case "jewel":
      return <path d={`M50 ${top}L${x + w} ${top + h * 0.45}L50 ${y}L${x} ${top + h * 0.45}z M${x} ${top + h * 0.45}H${x + w}`} {...paint} />;
    case "spire":
      return (
        <g {...paint}>
          <path d={`M${x} ${y}L${50 - w * 0.12} ${top + w * 0.6}H${50 + w * 0.12}L${x + w} ${y}z`} />
          <circle cx="50" cy={top + w * 0.3} r={w * 0.3} />
        </g>
      );
    case "disc":
      return <rect x={x} y={y - h} width={w} height={h} rx={h / 2} {...paint} />;
    case "low":
    case "tall":
    case "block":
    default:
      return <rect x={x} y={top} width={w} height={h} rx={Math.min(2.5, w / 6)} {...paint} />;
  }
}

/** Bright glow per scent family, for light rising from the base of black glass. */
const GLOW: Record<string, string> = {
  fresh: "#3fc9a8",
  citrus: "#f2c94c",
  aquatic: "#3d82f0",
  green: "#7bc47f",
  floral: "#e277b4",
  powdery: "#d79ad8",
  fruity: "#ef6f62",
  sweet: "#f0a060",
  vanilla: "#f0c27a",
  gourmand: "#e0904a",
  amber: "#f08a24",
  spicy: "#e2553a",
  woody: "#d9a441",
  oud: "#d23a52",
  leather: "#e0aa48",
  smoky: "#b89a7a",
  musky: "#c7b8f0",
  aromatic: "#8f96f0",
};

export function glowFor(tags: string[]) {
  return GLOW[tags.find((t) => GLOW[t]) ?? ""] ?? "#d9a441";
}

/** True when a colour is too dark to read as a glow on black glass. */
function tooDark(hex: string) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const lum = 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  return lum < 90;
}

const GOLD = "#c9a96e";

function Engraving({ b }: { b: BottleSpec }) {
  const cx = 50;
  const cy = BASE - b.h * 0.5;
  const line = { fill: "none", stroke: GOLD, strokeWidth: 0.6, opacity: 0.85 } as const;
  switch (b.orn) {
    case "diamond": {
      const d = Math.min(b.w, b.h) * 0.13;
      const y = BASE - b.h * 0.56;
      return (
        <g {...line}>
          <path d={`M${cx} ${y - d * 1.4}L${cx + d} ${y}L${cx} ${y + d * 1.4}L${cx - d} ${y}z`} />
          <path d={`M${cx - b.w * 0.32} ${y}H${cx - d * 1.5}M${cx + d * 1.5} ${y}H${cx + b.w * 0.32}`} />
        </g>
      );
    }
    case "facets": {
      const top = BASE - b.h;
      return (
        <g {...line}>
          <path d={`M${cx - b.w * 0.24} ${top}L${cx} ${top + b.h * 0.32}L${cx + b.w * 0.24} ${top}`} />
          <path d={`M${cx - b.w / 2} ${top + b.h * 0.24}L${cx} ${top + b.h * 0.32}L${cx + b.w / 2} ${top + b.h * 0.24}`} />
          <path d={`M${cx} ${top + b.h * 0.32}V${BASE}`} opacity=".5" />
        </g>
      );
    }
    case "chevron": {
      const y = BASE - b.h * 0.42;
      const w = b.w * 0.36;
      return (
        <g {...line}>
          <path d={`M${cx - w} ${y - 6}L${cx} ${y}L${cx + w} ${y - 6}`} />
          <path d={`M${cx - w} ${y - 1}L${cx} ${y + 5}L${cx + w} ${y - 1}`} />
        </g>
      );
    }
    case "rings":
      return (
        <g {...line}>
          <ellipse cx={cx} cy={cy} rx={b.w * 0.36} ry={b.h * 0.36} opacity=".55" />
          <ellipse cx={cx} cy={cy} rx={b.w * 0.24} ry={b.h * 0.24} opacity=".35" />
        </g>
      );
    case "band": {
      const y = BASE - b.h * 0.3;
      return <path d={`M0 ${y}H100M0 ${y + 2.2}H100`} {...line} />;
    }
    default:
      return null;
  }
}

/**
 * A perfume bottle illustration in the "Noir Gold" style: matte black glass with gold
 * hairlines, the scent glowing up from the base. With a spec it follows that bottle's
 * general outline. Never logos or text.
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
  const b0 = spec ?? CLASSIC;
  const glow = b0.color && !tooDark(b0.color) ? b0.color : glowFor(tags);
  const topY = bodyTop(b0);
  const neckH = b0.neck ?? 4;
  // Keep tall caps inside the drawing.
  const capTall = b0.cap === "sphere" ? (b0.capW ?? 20) : (b0.capH ?? 14);
  const room = topY - neckH - 3;
  const b = capTall > room ? { ...b0, capH: Math.max(6, room), capW: b0.cap === "sphere" ? Math.max(8, room) : b0.capW } : b0;
  const body = bodyPath(b);
  const neckW = Math.max(7, Math.min((b.capW ?? 20) * 0.55, 13));
  // Inset hairline: the outline scaled about its centre.
  const cy = BASE - b.h / 2;
  const kx = Math.max(0.6, 1 - 6 / b.w);
  const ky = Math.max(0.6, 1 - 6 / b.h);
  const paint: Paint = { fill: `url(#cap${uid})`, stroke: GOLD, strokeWidth: 0.8, strokeLinejoin: "round" };

  return (
    <svg viewBox="0 0 100 120" width={size} height={size * 1.2} className={className} role="img" aria-label={label}>
      <defs>
        <linearGradient id={`glass${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1d1b20" />
          <stop offset=".45" stopColor="#0d0c0f" />
          <stop offset="1" stopColor="#17151a" />
        </linearGradient>
        <linearGradient id={`rise${uid}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={glow} stopOpacity=".9" />
          <stop offset=".22" stopColor={glow} stopOpacity=".5" />
          <stop offset=".6" stopColor={glow} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`core${uid}`} cx=".5" cy="1" r=".7">
          <stop offset="0" stopColor="#fff" stopOpacity=".35" />
          <stop offset=".5" stopColor={glow} stopOpacity=".15" />
          <stop offset="1" stopColor={glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`cap${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a332a" />
          <stop offset=".5" stopColor="#151317" />
          <stop offset="1" stopColor="#0b0a0d" />
        </linearGradient>
        <linearGradient id={`shine${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity=".1" />
          <stop offset=".2" stopColor="#fff" stopOpacity="0" />
          <stop offset=".85" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity=".06" />
        </linearGradient>
        <radialGradient id={`floor${uid}`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor={glow} stopOpacity=".45" />
          <stop offset="1" stopColor={glow} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`clip${uid}`}>
          <path d={body} />
        </clipPath>
      </defs>
      <ellipse cx="50" cy={BASE + 1} rx={b.w * 0.75} ry="5" fill={`url(#floor${uid})`} />
      <g clipPath={`url(#clip${uid})`}>
        <rect width="100" height="120" fill={`url(#glass${uid})`} />
        <rect x="0" y={BASE - b.h} width="100" height={b.h} fill={`url(#rise${uid})`} />
        <ellipse cx="50" cy={BASE} rx={b.w * 0.5} ry={b.h * 0.45} fill={`url(#core${uid})`} />
        {b.label && (
          <rect x={50 - b.w * 0.28} y={BASE - b.h * 0.64} width={b.w * 0.56} height={b.h * 0.26} rx="1" fill="none" stroke={GOLD} strokeWidth=".6" />
        )}
        <Engraving b={b} />
        <rect width="100" height="120" fill={`url(#shine${uid})`} />
      </g>
      <path
        d={body}
        fill="none"
        stroke={GOLD}
        strokeWidth=".5"
        opacity=".45"
        transform={`translate(${50 * (1 - kx)} ${cy * (1 - ky)}) scale(${kx} ${ky})`}
        vectorEffect="non-scaling-stroke"
      />
      <path d={body} fill="none" stroke={GOLD} strokeWidth="1" strokeLinejoin="round" />
      <rect x={50 - neckW / 2} y={topY - neckH} width={neckW} height={neckH + 0.5} fill="#121014" stroke={GOLD} strokeWidth=".7" />
      <Cap b={b} y={topY - neckH + 0.3} paint={paint} />
    </svg>
  );
}
