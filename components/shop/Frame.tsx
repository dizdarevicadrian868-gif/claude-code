import { useId, type ReactNode } from "react";
import s from "./shop.module.css";

/**
 * A player's avatar (the first letter of their name) inside the profile frame they wear.
 * One SVG on a 100×100 grid, so it scales from the 160 px shop preview down to ~32 px in lists.
 * Below 48 px the frame drops its finest details (sparkles, extra pearls and rays) to stay clean.
 * Glows and sparkles stop under prefers-reduced-motion (see shop.module.css).
 */

const GOLD_STOPS: [string, string][] = [
  ["0", "#F6E4B0"],
  [".45", "#D9B877"],
  [".75", "#C9A96E"],
  ["1", "#8F7442"],
];

/** A point on a circle around the centre; 0° is straight up, angles go clockwise. */
function polar(r: number, deg: number): [number, number] {
  const a = ((deg - 90) * Math.PI) / 180;
  return [+(50 + r * Math.cos(a)).toFixed(2), +(50 + r * Math.sin(a)).toFixed(2)];
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

function Spark({ at, size, delay = 0, fill = "#FFF7E2" }: { at: [number, number]; size: number; delay?: number; fill?: string }) {
  const [x, y] = at;
  const k = size;
  return (
    <path
      className={s.twinkle}
      style={{ animationDelay: `${delay}s`, transformOrigin: `${x}px ${y}px` }}
      d={`M${x} ${y - k}Q${x + k * 0.18} ${y - k * 0.18} ${x + k} ${y}Q${x + k * 0.18} ${y + k * 0.18} ${x} ${y + k}Q${x - k * 0.18} ${y + k * 0.18} ${x - k} ${y}Q${x - k * 0.18} ${y - k * 0.18} ${x} ${y - k}Z`}
      fill={fill}
    />
  );
}

function Diamond({ at, w, h, fill, stroke }: { at: [number, number]; w: number; h: number; fill: string; stroke: string }) {
  const [x, y] = at;
  return <path d={`M${x} ${y - h / 2}L${x + w / 2} ${y}L${x} ${y + h / 2}L${x - w / 2} ${y}Z`} fill={fill} stroke={stroke} strokeWidth=".5" strokeLinejoin="round" />;
}

type Art = (id: string, small: boolean) => ReactNode;

const FRAMES: Record<string, Art> = {
  "gold-classic": (id, small) => (
    <>
      <circle cx="50" cy="50" r="40.5" fill="none" stroke={`url(#g${id})`} strokeWidth={small ? 2 : 1.3} />
      <circle cx="50" cy="50" r="45" fill="none" stroke={`url(#g${id})`} strokeWidth={small ? 1.6 : 0.9} />
      {[0, 90, 180, 270].map((a) => (
        <Diamond key={a} at={polar(42.75, a)} w={small ? 6.5 : 4.4} h={small ? 8.5 : 6.4} fill={`url(#g${id})`} stroke="#6E5631" />
      ))}
    </>
  ),

  "rose-pearl": (id, small) => (
    <>
      <defs>
        <linearGradient id={`rg${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F6D2C2" />
          <stop offset=".5" stopColor="#D09482" />
          <stop offset="1" stopColor="#8E5A55" />
        </linearGradient>
        <radialGradient id={`pe${id}`} cx=".35" cy=".3" r=".75">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".45" stopColor="#F8E6DF" />
          <stop offset="1" stopColor="#C79C92" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="42.5" fill="none" stroke={`url(#rg${id})`} strokeWidth={small ? 3 : 2.2} />
      <circle cx="50" cy="50" r="38.6" fill="none" stroke={`url(#rg${id})`} strokeWidth=".6" opacity=".7" />
      {range(small ? 12 : 24).map((i, _, all) => {
        const [x, y] = polar(42.5, (360 / all.length) * i);
        return <circle key={i} cx={x} cy={y} r={small ? 3.6 : 2.5} fill={`url(#pe${id})`} stroke="#B88579" strokeWidth=".3" />;
      })}
    </>
  ),

  obsidian: (id, small) => {
    const [hx1, hy1] = polar(42, -62);
    const [hx2, hy2] = polar(42, -14);
    return (
      <>
        <defs>
          <linearGradient id={`ob${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4A4A52" />
            <stop offset=".35" stopColor="#141417" />
            <stop offset=".7" stopColor="#060607" />
            <stop offset="1" stopColor="#26262B" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="42" fill="none" stroke={`url(#ob${id})`} strokeWidth="7.5" />
        <path d={`M${hx1} ${hy1}A42 42 0 0 1 ${hx2} ${hy2}`} fill="none" stroke="#FFFFFF" strokeOpacity=".32" strokeWidth={small ? 2 : 1.6} strokeLinecap="round" />
        <circle cx="50" cy="50" r="37.9" fill="none" stroke={`url(#g${id})`} strokeWidth={small ? 1 : 0.6} />
        <circle cx="50" cy="50" r="46.1" fill="none" stroke={`url(#g${id})`} strokeWidth={small ? 1 : 0.6} />
        <Diamond at={[50, 8]} w={small ? 9 : 6.5} h={small ? 11 : 9} fill={`url(#g${id})`} stroke="#6E5631" />
      </>
    );
  },

  "laurel-wreath": (id, small) => {
    const step = small ? 22 : 13;
    const leaves: ReactNode[] = [];
    for (const side of [1, -1] as const) {
      for (let a = 168, i = 0; a >= 22; a -= step, i++) {
        const deg = side * a;
        const out = i % 2 === 0 ? 3.2 : -3.2;
        const [x, y] = polar(42 + out, deg);
        // Leaves lean along the branch, toward the top.
        const rot = deg + (side === 1 ? -1 : 1) * (out > 0 ? 35 : 145) * -1;
        leaves.push(
          <ellipse key={`${side}${a}`} cx={x} cy={y} rx={small ? 2.6 : 1.9} ry={small ? 5.6 : 4.6} transform={`rotate(${rot} ${x} ${y})`} fill={`url(#g${id})`} stroke="#6E5631" strokeWidth=".35" />,
        );
      }
    }
    const [lx, ly] = polar(42, -170);
    const [rx, ry] = polar(42, 170);
    const [tlx, tly] = polar(42, -18);
    const [trx, try_] = polar(42, 18);
    return (
      <>
        <path d={`M${lx} ${ly}A42 42 0 0 1 ${tlx} ${tly}M${rx} ${ry}A42 42 0 0 0 ${trx} ${try_}`} fill="none" stroke={`url(#g${id})`} strokeWidth={small ? 1.4 : 0.9} />
        {leaves}
        <circle cx="50" cy="92" r={small ? 3 : 2.2} fill={`url(#g${id})`} stroke="#6E5631" strokeWidth=".35" />
      </>
    );
  },

  "sapphire-halo": (id, small) => (
    <>
      <defs>
        <linearGradient id={`sa${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#B8D0FF" />
          <stop offset=".5" stopColor="#4F7FD9" />
          <stop offset="1" stopColor="#24438F" />
        </linearGradient>
        <radialGradient id={`gem${id}`} cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#EEF4FF" />
          <stop offset=".4" stopColor="#6E9AF0" />
          <stop offset="1" stopColor="#1B3478" />
        </radialGradient>
        <filter id={`bl${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>
      <circle className={s.glow} cx="50" cy="50" r="42.5" fill="none" stroke="#5D8EF0" strokeWidth="6" opacity=".55" filter={`url(#bl${id})`} />
      <circle cx="50" cy="50" r="42.5" fill="none" stroke={`url(#sa${id})`} strokeWidth={small ? 2.8 : 2} />
      {!small && <circle cx="50" cy="50" r="38.7" fill="none" stroke="#A9C4FF" strokeWidth=".5" opacity=".6" />}
      {range(8).map((i) => {
        const [x, y] = polar(42.5, i * 45);
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={small ? 4.2 : 3.1} fill={`url(#gem${id})`} stroke="#D6E3FF" strokeWidth=".45" />
            {!small && <circle cx={x - 0.9} cy={y - 1} r=".8" fill="#FFFFFF" opacity=".85" />}
          </g>
        );
      })}
      {!small &&
        [
          [polar(48.5, 22), 2.4, 0],
          [polar(48, 160), 2, 0.9],
          [polar(48.5, 250), 2.6, 1.6],
          [polar(31, 300), 1.6, 0.5],
          [polar(48, 330), 1.8, 2.2],
        ].map(([at, k, d], i) => <Spark key={i} at={at as [number, number]} size={k as number} delay={d as number} fill="#E4EDFF" />)}
    </>
  ),

  "crown-halo": (id, small) => {
    const rays = range(small ? 20 : 40)
      .map((i, _, all) => (360 / all.length) * i)
      .filter((a) => a > 26 && a < 334);
    return (
      <>
        <defs>
          <radialGradient id={`wa${id}`} cx=".5" cy=".5" r=".5">
            <stop offset=".62" stopColor="#E8C98A" stopOpacity="0" />
            <stop offset=".82" stopColor="#E8C98A" stopOpacity=".38" />
            <stop offset="1" stopColor="#E8C98A" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle className={s.glow} cx="50" cy="50" r="50" fill={`url(#wa${id})`} />
        {rays.map((a, i) => {
          const long = i % 2 === 0;
          const [x1, y1] = polar(45, a);
          const [x2, y2] = polar(long ? 49.2 : 47.6, a);
          return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} stroke={`url(#g${id})`} strokeWidth={small ? 1.6 : 0.9} strokeLinecap="round" />;
        })}
        <circle cx="50" cy="50" r="41.8" fill="none" stroke={`url(#g${id})`} strokeWidth={small ? 2.8 : 2.2} />
        {!small && <circle cx="50" cy="50" r="38.6" fill="none" stroke={`url(#g${id})`} strokeWidth=".5" opacity=".8" />}
        <g transform={small ? "translate(50 9) scale(1.25) translate(-50 -9)" : undefined}>
          <path d="M39.5 13.2 38.2 3.6l5.6 4.6L50 1.2l6.2 7 5.6-4.6-1.3 9.6z" fill={`url(#g${id})`} stroke="#6E5631" strokeWidth=".45" strokeLinejoin="round" />
          <rect x="39.4" y="13" width="21.2" height="2.6" rx=".8" fill={`url(#g${id})`} stroke="#6E5631" strokeWidth=".45" />
          <circle cx="50" cy="9.6" r="1.25" fill="#C2413A" />
          <circle cx="38.2" cy="3.6" r=".9" fill={`url(#g${id})`} />
          <circle cx="50" cy="1.2" r=".9" fill={`url(#g${id})`} />
          <circle cx="61.8" cy="3.6" r=".9" fill={`url(#g${id})`} />
        </g>
      </>
    );
  },

  "aurora-gold": (id, small) => (
    <>
      <defs>
        <linearGradient id={`au${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F3D79A" />
          <stop offset=".35" stopColor="#E9A3BF" />
          <stop offset=".68" stopColor="#A88BE6" />
          <stop offset="1" stopColor="#E8C98A" />
        </linearGradient>
        <filter id={`ab${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
      </defs>
      <circle className={s.glow} cx="50" cy="50" r="43" fill="none" stroke={`url(#au${id})`} strokeWidth="5" opacity=".45" filter={`url(#ab${id})`} />
      <circle cx="50" cy="50" r="43" fill="none" stroke={`url(#au${id})`} strokeWidth={small ? 3.6 : 2.8} />
      <circle cx="50" cy="50" r="38.4" fill="none" stroke="#E8C98A" strokeWidth={small ? 1.2 : 0.8} strokeDasharray={small ? "2.4 3" : "1.4 2.4"} strokeLinecap="round" opacity=".85" />
      {!small &&
        [
          [polar(48.4, 40), 2.6, 0],
          [polar(48, 140), 1.9, 1.1],
          [polar(48.5, 215), 2.4, 0.6],
          [polar(48.2, 318), 2, 1.8],
          [polar(30.5, 70), 1.4, 2.4],
        ].map(([at, k, d], i) => <Spark key={i} at={at as [number, number]} size={k as number} delay={d as number} fill="#FFF1F6" />)}
    </>
  ),
};

export const FRAME_IDS = Object.keys(FRAMES);

export function FramedAvatar({
  name,
  frame,
  size = 72,
  className = "",
  label,
}: {
  name: string;
  frame: string | null | undefined;
  size?: number;
  className?: string;
  /** Accessible name; defaults to hidden (decorative next to a visible name). */
  label?: string;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const art = frame ? FRAMES[frame] : undefined;
  const small = size < 48;
  const r = art ? 35.5 : 47;
  const letter = (name.trim()[0] ?? "?").toUpperCase();
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={`shrink-0 overflow-visible ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          {GOLD_STOPS.map(([o, c]) => (
            <stop key={o} offset={o} stopColor={c} />
          ))}
        </linearGradient>
        <radialGradient id={`d${id}`} cx=".5" cy=".3" r=".8">
          <stop offset="0" stopColor="#25222A" />
          <stop offset="1" stopColor="#0B0B0E" />
        </radialGradient>
      </defs>
      {art?.(id, small)}
      <circle cx="50" cy="50" r={r} fill={`url(#d${id})`} stroke="#C9A96E" strokeOpacity={art ? 0.35 : 0.55} strokeWidth={small ? 1.6 : 1} />
      <text
        x="50"
        y="50"
        dy=".02em"
        textAnchor="middle"
        dominantBaseline="central"
        fill={`url(#g${id})`}
        style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontWeight: 500, fontSize: art ? 40 : 52 }}
      >
        {letter}
      </text>
    </svg>
  );
}
