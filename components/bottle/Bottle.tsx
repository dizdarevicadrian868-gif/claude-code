import { useId } from "react";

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

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Abstract bottle silhouettes (body path, cap). Original shapes, not modelled on any real bottle. */
const SHAPES = [
  { body: "M30 34h40c6 0 10 4 10 10v52c0 8-6 14-14 14H34c-8 0-14-6-14-14V44c0-6 4-10 10-10z", cap: [38, 14, 24, 16], neck: [44, 28, 12, 7] },
  { body: "M50 30c18 0 30 18 30 40s-12 40-30 40-30-18-30-40 12-40 30-40z", cap: [41, 10, 18, 14], neck: [45, 23, 10, 8] },
  { body: "M36 34h28l14 76H22z", cap: [40, 12, 20, 16], neck: [45, 27, 10, 8] },
  { body: "M28 40c0-6 4-8 10-8h24c6 0 10 2 10 8v62c0 5-3 8-8 8H36c-5 0-8-3-8-8z", cap: [36, 8, 28, 18], neck: [44, 25, 12, 8] },
  { body: "M50 32 80 62 50 110 20 62z", cap: [43, 10, 14, 16], neck: [46, 25, 8, 9] },
] as const;

export function tintFor(tags: string[]) {
  return TINTS[tags.find((t) => TINTS[t]) ?? ""] ?? "#c9a96e";
}

export function Bottle({
  seed,
  tags,
  size = 96,
  className = "",
}: {
  seed: string;
  tags: string[];
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const h = hash(seed);
  const shape = SHAPES[h % SHAPES.length];
  const main = tintFor(tags);
  const second = tags.length > 1 ? tintFor(tags.slice(1)) : main;
  const level = 48 + (h % 22); // liquid fill line
  const [cx, cy, cw, ch] = shape.cap;
  const [nx, ny, nw, nh] = shape.neck;

  return (
    <svg
      viewBox="0 0 100 120"
      width={size}
      height={size * 1.2}
      className={className}
      role="img"
      aria-label="Abstract perfume bottle"
    >
      <defs>
        <linearGradient id={`liq${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={main} stopOpacity=".95" />
          <stop offset="1" stopColor={second} stopOpacity=".75" />
        </linearGradient>
        <linearGradient id={`glass${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".45" stopColor="#fff" stopOpacity=".03" />
          <stop offset="1" stopColor="#fff" stopOpacity=".1" />
        </linearGradient>
        <linearGradient id={`cap${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9d7ae" />
          <stop offset=".5" stopColor="#c9a96e" />
          <stop offset="1" stopColor="#7d6438" />
        </linearGradient>
        <clipPath id={`clip${uid}`}>
          <path d={shape.body} />
        </clipPath>
        <radialGradient id={`halo${uid}`} cx=".5" cy=".6" r=".5">
          <stop offset="0" stopColor={main} stopOpacity=".35" />
          <stop offset="1" stopColor={main} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="78" rx="48" ry="40" fill={`url(#halo${uid})`} />
      <g clipPath={`url(#clip${uid})`}>
        <rect x="0" y="0" width="100" height="120" fill="rgba(255,255,255,0.035)" />
        <rect x="0" y={level} width="100" height={120 - level} fill={`url(#liq${uid})`} />
        <rect x="0" y={level} width="100" height="1.2" fill="#fff" opacity=".35" />
        <rect x="0" y="0" width="100" height="120" fill={`url(#glass${uid})`} />
      </g>
      <path d={shape.body} fill="none" stroke="rgba(243,238,228,0.45)" strokeWidth="1" />
      <rect x={nx} y={ny} width={nw} height={nh} fill="rgba(243,238,228,0.25)" />
      <rect x={cx} y={cy} width={cw} height={ch} rx="2" fill={`url(#cap${uid})`} />
    </svg>
  );
}
