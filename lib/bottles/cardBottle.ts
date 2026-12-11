import { bodyPath } from "@/components/bottle/Bottle";
import type { BottleSpec } from "./spec";

const GOLD = "#C9A96E";
const SPEC: BottleSpec = { s: "drop", w: 58, h: 80, cap: "sphere", capW: 20, neck: 6 };

/** The Noir Gold drop bottle as a standalone SVG string, for the share card. */
export function cardBottleSvg(glow: string): string {
  const body = bodyPath(SPEC);
  const top = 113 - SPEC.h;
  const neck = SPEC.neck!;
  const r = SPEC.capW! / 2;
  const cy = top - neck - r + 0.4;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1d1b20"/><stop offset=".45" stop-color="#0d0c0f"/><stop offset="1" stop-color="#17151a"/></linearGradient>
    <linearGradient id="r" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${glow}" stop-opacity=".95"/><stop offset=".3" stop-color="${glow}" stop-opacity=".6"/><stop offset=".7" stop-color="${glow}" stop-opacity="0"/></linearGradient>
    <radialGradient id="c" cx=".5" cy="1" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
    <radialGradient id="cap" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#5a5560"/><stop offset=".5" stop-color="#1a181d"/><stop offset="1" stop-color="#08070a"/></radialGradient>
    <radialGradient id="f" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${glow}" stop-opacity=".5"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
    <clipPath id="k"><path d="${body}"/></clipPath>
  </defs>
  <ellipse cx="50" cy="114" rx="40" ry="4.5" fill="url(#f)"/>
  <g clip-path="url(#k)">
    <rect width="100" height="120" fill="url(#g)"/>
    <rect x="0" y="${top}" width="100" height="${SPEC.h}" fill="url(#r)"/>
    <ellipse cx="50" cy="113" rx="29" ry="36" fill="url(#c)"/>
  </g>
  <path d="${body}" fill="none" stroke="${GOLD}" stroke-width=".5" opacity=".45" transform="translate(50 73) scale(.88 .9) translate(-50 -73)"/>
  <path d="${body}" fill="none" stroke="${GOLD}" stroke-width="1"/>
  <rect x="44" y="${top - neck}" width="12" height="${neck + 0.5}" rx="1.5" fill="#121014" stroke="${GOLD}" stroke-width=".7"/>
  <circle cx="50" cy="${cy}" r="${r}" fill="url(#cap)" stroke="${GOLD}" stroke-width=".8"/>
  <ellipse cx="46.5" cy="${cy - 4}" rx="3" ry="1.8" fill="#fff" opacity=".35"/>
</svg>`;
}

export const cardBottleDataUri = (glow: string) => `data:image/svg+xml;utf8,${encodeURIComponent(cardBottleSvg(glow))}`;
