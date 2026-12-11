/**
 * Scent medallions: a gold-engraved coin with a glow in the note colour and a motif inside.
 * Plain SVG strings, so both React and the share-card renderer (next/og) can use them.
 * Sweet, woody and amber have their own motifs; other notes show their line icon for now.
 */
import { SCENT_ICON_MARKUP, scentColor } from "./scentIconMarkup";

const GOLD = "#C9A96E";
const GOLD_SOFT = "#E3CFA3";

export const noteColor = (tag: string) => scentColor(tag);

const MOTIF: Record<string, (id: string) => string> = {
  // Bonbon with a twisted wrapper, plus a small sparkle.
  sweet: (id) => `
    <defs><radialGradient id="cs${id}" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#F6C4DC"/><stop offset=".6" stop-color="#E07AAE"/><stop offset="1" stop-color="#9C3F70"/></radialGradient></defs>
    <path d="M23.5 33 14.5 26.5l2.4 6.5-2.4 6.5z" fill="#D86FA4" stroke="${GOLD}" stroke-width=".7" stroke-linejoin="round"/>
    <path d="M40.5 33l9-6.5-2.4 6.5 2.4 6.5z" fill="#D86FA4" stroke="${GOLD}" stroke-width=".7" stroke-linejoin="round"/>
    <ellipse cx="32" cy="33" rx="9" ry="7.2" fill="url(#cs${id})" stroke="${GOLD}" stroke-width=".8"/>
    <path d="M26.5 30.5c3-2 8-2.6 11.5.5M26 35.5c3.5 2 8.5 2 12-1" fill="none" stroke="#FBE3EF" stroke-width=".7" opacity=".55"/>
    <ellipse cx="29" cy="30" rx="2.4" ry="1.3" fill="#fff" opacity=".6"/>
    <path d="M45 17.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z" fill="${GOLD_SOFT}"/>`,
  // Tree rings with a split.
  woody: (id) => `
    <defs><radialGradient id="cw${id}" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="#E0B47A"/><stop offset="1" stop-color="#8A5A2E"/></radialGradient></defs>
    <circle cx="32" cy="32" r="13" fill="url(#cw${id})" stroke="${GOLD}" stroke-width=".9"/>
    <g fill="none" stroke="#5A3618" stroke-width=".8" opacity=".75">
      <circle cx="31.5" cy="32.5" r="10"/><circle cx="31" cy="32.8" r="7"/><circle cx="31.2" cy="32.5" r="4.2"/><circle cx="31.4" cy="32.4" r="1.6"/>
    </g>
    <path d="M33 31.5 40.5 20.5l2.2 1.6z" fill="#2A1A0E" stroke="${GOLD}" stroke-width=".5" stroke-linejoin="round"/>`,
  // Cut amber stone with a bright facet.
  amber: (id) => {
    const pt = (r: number, i: number) => {
      const a = (Math.PI / 4) * i + Math.PI / 8;
      return `${(32 + Math.cos(a) * r).toFixed(2)} ${(32 + Math.sin(a) * r).toFixed(2)}`;
    };
    const outer = Array.from({ length: 8 }, (_, i) => pt(13, i));
    const inner = Array.from({ length: 8 }, (_, i) => pt(6.5, i));
    const facets = outer.map((o, i) => `M${o}L${inner[i]}`).join("");
    return `
    <defs><linearGradient id="ca${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFC76A"/><stop offset=".55" stop-color="#E08A26"/><stop offset="1" stop-color="#9A4E0C"/></linearGradient></defs>
    <path d="M${outer.join("L")}z" fill="url(#ca${id})" stroke="${GOLD}" stroke-width=".9" stroke-linejoin="round"/>
    <path d="M${inner.join("L")}z" fill="#F7B451" stroke="#FFE2A6" stroke-width=".5"/>
    <path d="${facets}" stroke="#FFE2A6" stroke-width=".45" opacity=".7"/>
    <path d="M${outer[4]}L${outer[5]}L${inner[5]}L${inner[4]}z" fill="#FFF3D6" opacity=".75"/>`;
  },
  floral: (id) => {
    const petals = [0, 72, 144, 216, 288]
      .map((a) => `<ellipse cx="32" cy="25" rx="4.8" ry="7" transform="rotate(${a} 32 32)" fill="url(#cf${id})" stroke="${GOLD}" stroke-width=".6"/>`)
      .join("");
    return `<defs><radialGradient id="cf${id}" cx=".5" cy=".9" r="1"><stop offset="0" stop-color="#7A3FB0"/><stop offset="1" stop-color="#D9B2F5"/></radialGradient></defs>
    ${petals}<circle cx="32" cy="32" r="2.8" fill="#F2D27A" stroke="${GOLD}" stroke-width=".5"/>`;
  },
  spicy: (id) => `<defs><linearGradient id="cp${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF7A5C"/><stop offset="1" stop-color="#A3191C"/></linearGradient></defs>
    <path d="M25 24c3-3 8-2 9 2 2 7 4 12 9 18-9-1-16-8-19-15-.6-1.7-.5-3.6 1-5z" fill="url(#cp${id})" stroke="${GOLD}" stroke-width=".7" stroke-linejoin="round"/>
    <path d="M28.5 27c1 5 3 9 7 13" fill="none" stroke="#FFC2B5" stroke-width=".9" stroke-linecap="round" opacity=".6"/>
    <path d="M24.5 24.5c1.5-2 5-2.3 7.5-.5M28 23.5c-1-3 0-5.5 3-6.5" fill="none" stroke="#6DBE6A" stroke-width="1.6" stroke-linecap="round"/>`,
  citrus: () => {
    const seg = Array.from({ length: 8 }, (_, i) => {
      const a = (Math.PI / 4) * i;
      return `M32 32L${(32 + Math.cos(a) * 9.6).toFixed(2)} ${(32 + Math.sin(a) * 9.6).toFixed(2)}`;
    }).join("");
    return `<circle cx="32" cy="32" r="12.5" fill="#F7DC6A" stroke="${GOLD}" stroke-width=".9"/>
    <circle cx="32" cy="32" r="10.2" fill="#EDB92A"/>
    <path d="${seg}" stroke="#FFF1B0" stroke-width="1.1"/>
    <circle cx="32" cy="32" r="11.3" fill="none" stroke="#FFF1B0" stroke-width=".5" opacity=".8"/>
    <circle cx="32" cy="32" r="1.3" fill="#FFF1B0"/>`;
  },
  fresh: () => `<g fill="none" stroke-linecap="round">
    <path d="M18 27h17a4.5 4.5 0 1 0-4.5-4.5" stroke="#8FEBD6" stroke-width="2.2"/>
    <path d="M18 33h23a4.5 4.5 0 1 1-4.5 4.5" stroke="#3FBFA6" stroke-width="2.2"/>
    <path d="M21 39h9" stroke="#8FEBD6" stroke-width="2.2"/></g>`,
  aromatic: () => {
    const buds = [20, 24, 28, 32, 36]
      .map((y, i) => {
        const fill = i % 2 ? "#A9A6F5" : "#7C7FE0";
        return `<ellipse cx="29" cy="${y + 1}" rx="2.3" ry="3.4" transform="rotate(-28 29 ${y + 1})" fill="${fill}" stroke="${GOLD}" stroke-width=".4"/><ellipse cx="35" cy="${y + 1}" rx="2.3" ry="3.4" transform="rotate(28 35 ${y + 1})" fill="${fill}" stroke="${GOLD}" stroke-width=".4"/>`;
      })
      .join("");
    return `<path d="M32 47V18" stroke="#7FA86A" stroke-width="1.4" stroke-linecap="round"/>${buds}<ellipse cx="32" cy="17.5" rx="2.2" ry="3.2" fill="#A9A6F5" stroke="${GOLD}" stroke-width=".4"/>`;
  },
  fruity: (id) => `<defs><radialGradient id="cr${id}" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#FF8A8A"/><stop offset="1" stop-color="#9A1428"/></radialGradient></defs>
    <path d="M26 33C27 26 31 21 36 19M38 33C37 27 36.5 23 36 19" fill="none" stroke="#7FA86A" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M36 19c2-3 6.5-3.2 8.5-1-3 2.2-6.5 2.2-8.5 1z" fill="#6DBE6A"/>
    <circle cx="26" cy="38" r="6.2" fill="url(#cr${id})" stroke="${GOLD}" stroke-width=".7"/>
    <circle cx="38.5" cy="38.5" r="6.2" fill="url(#cr${id})" stroke="${GOLD}" stroke-width=".7"/>
    <ellipse cx="24" cy="36" rx="1.6" ry="1" fill="#fff" opacity=".6"/><ellipse cx="36.5" cy="36.5" rx="1.6" ry="1" fill="#fff" opacity=".6"/>`,
  powdery: (id) => {
    const dots = [[28, 31], [36, 31], [32, 35], [27, 38], [37, 38], [32, 41]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#fff" opacity=".75"/>`)
      .join("");
    return `<defs><radialGradient id="cw${id}" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#EEDDFB"/><stop offset="1" stop-color="#9A72C8"/></radialGradient></defs>
    <path d="M28 24.5a4 3.2 0 0 1 8 0" fill="none" stroke="${GOLD}" stroke-width="1.3"/>
    <circle cx="32" cy="35" r="11" fill="url(#cw${id})" stroke="${GOLD}" stroke-width=".8"/>${dots}
    <circle cx="44" cy="22" r=".9" fill="${GOLD_SOFT}"/><circle cx="20" cy="24" r=".7" fill="${GOLD_SOFT}"/>`;
  },
  vanilla: (id) => {
    const pts = Array.from({ length: 8 }, (_, i) => {
      const a = (Math.PI / 4) * i - Math.PI / 4;
      const r = i % 2 ? 4 : 13.5;
      return `${(32 + Math.cos(a) * r).toFixed(2)} ${(32 + Math.sin(a) * r).toFixed(2)}`;
    });
    const tips = pts.filter((_, i) => i % 2 === 0).map((t) => `M32 32L${t}`).join("");
    return `<defs><linearGradient id="cv${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4DDA8"/><stop offset=".5" stop-color="#B98A4E"/><stop offset="1" stop-color="#4A2E16"/></linearGradient></defs>
    <path d="M${pts.join("L")}z" fill="url(#cv${id})" stroke="${GOLD}" stroke-width=".8" stroke-linejoin="round"/>
    <path d="${tips}" stroke="#F4DDA8" stroke-width=".6" opacity=".8"/><circle cx="32" cy="32" r="1.6" fill="#F4DDA8"/>`;
  },
  musky: () => `<g fill="none" stroke-linecap="round">${[12, 9, 6, 3]
    .map((r, i) => `<path d="M${32 - r} 43V35A${r} ${r} 0 0 1 ${32 + r} 35V43" stroke="${i % 2 ? "#C9B89A" : "#F1E6D2"}" stroke-width="1.5"/>`)
    .join("")}</g>`,
  green: (id) => `<defs><linearGradient id="cg${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#2F7A3A"/><stop offset="1" stop-color="#9CDB7E"/></linearGradient></defs>
    <path d="M19 45C19 31 29 20 45 19c-1 15-11 26-26 26z" fill="url(#cg${id})" stroke="${GOLD}" stroke-width=".8" stroke-linejoin="round"/>
    <path d="M19 45 39 25M26 38h6M30 34v-6M34 30h4" fill="none" stroke="#D8F5C4" stroke-width=".9" stroke-linecap="round" opacity=".85"/>`,
  gourmand: (id) => `<defs><radialGradient id="cc${id}" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#C98A58"/><stop offset="1" stop-color="#5A3016"/></radialGradient></defs>
    <path d="M25.5 32 32 48l6.5-16z" fill="#D9A35F" stroke="${GOLD}" stroke-width=".7" stroke-linejoin="round"/>
    <path d="M27.5 36l7-1M28.5 39.5l5.5-1M27 33.5l9 8M31 33l5 4" stroke="#A8743A" stroke-width=".6"/>
    <path d="M24 31a8 8 0 1 1 16 0c-1.5 1.2-2.6 0-4 1.3s-2.6 0-4 1.3-2.6 0-4-1.3-2.6 0-4-1.3z" fill="url(#cc${id})" stroke="${GOLD}" stroke-width=".7"/>
    <path d="M28 25l1.5-.8M33 23.5l1.6.4M35.5 27l.6 1.4M30 28.5l1.4.6" stroke="#F2B8CF" stroke-width="1.1" stroke-linecap="round"/>`,
  aquatic: (id) => `<defs><linearGradient id="cq${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9CCBFF"/><stop offset="1" stop-color="#1F55C0"/></linearGradient></defs>
    <path d="M32 17c5.5 7.5 10.5 13.5 10.5 19.5a10.5 10.5 0 0 1-21 0C21.5 30.5 26.5 24.5 32 17z" fill="url(#cq${id})" stroke="${GOLD}" stroke-width=".8"/>
    <path d="M26.5 37a5.5 5.5 0 0 0 4.5 5.5" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".7"/>`,
  leather: (id) => `<defs><linearGradient id="cl${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C98450"/><stop offset="1" stop-color="#6E3C1C"/></linearGradient></defs>
    <rect x="19.5" y="23.5" width="25" height="17" rx="3.5" fill="url(#cl${id})" stroke="${GOLD}" stroke-width=".8"/>
    <rect x="22.3" y="26.3" width="19.4" height="11.4" rx="2" fill="none" stroke="#F0D2A8" stroke-width=".8" stroke-dasharray="1.6 1.3"/>
    <circle cx="28.5" cy="32" r="1.1" fill="#3A1E0C"/><circle cx="35.5" cy="32" r="1.1" fill="#3A1E0C"/>`,
  smoky: () => `<g fill="none" stroke-linecap="round">
    <path d="M27 46c-3.5-4 3.5-6.5 0-11s3.5-7 0-11.5" stroke="#D4D4DA" stroke-width="1.7"/>
    <path d="M33 46c-3.5-4 3.5-6.5 0-11s3.5-7 0-11.5s2-4 1-6" stroke="#A8A8B0" stroke-width="1.7"/>
    <path d="M39 46c-3-3.5 3-5.5 0-9.5s3-6 0-9.5" stroke="#7E7E86" stroke-width="1.5"/></g>`,
  oud: (id) => `<defs><radialGradient id="co${id}" cx=".38" cy=".35" r=".8"><stop offset="0" stop-color="#FF9CBC"/><stop offset="1" stop-color="#9A1E46"/></radialGradient></defs>
    <rect x="29.6" y="22" width="4.8" height="8" fill="#3A1020" stroke="${GOLD}" stroke-width=".6"/>
    <path d="M28 22h8l-1.4-4.4h-5.2z" fill="${GOLD}" stroke="${GOLD_SOFT}" stroke-width=".4"/>
    <circle cx="32" cy="38" r="9" fill="url(#co${id})" stroke="${GOLD}" stroke-width=".8"/>
    <ellipse cx="29" cy="35" rx="2.2" ry="1.3" fill="#fff" opacity=".55"/>`,
};

/** The full medallion as an SVG string (64x64 viewBox). */
export function medallionSvg(tag: string, id = tag): string {
  const c = noteColor(tag);
  const motif = MOTIF[tag]?.(id) ?? (SCENT_ICON_MARKUP[tag]
    ? `<g transform="translate(19 19) scale(1.08)" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${SCENT_ICON_MARKUP[tag]}</g>`
    : "");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <radialGradient id="mb${id}" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#2B2419"/><stop offset="1" stop-color="#0D0B0A"/></radialGradient>
    <radialGradient id="mg${id}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>
  </defs>
  <circle cx="32" cy="32" r="30.5" fill="url(#mb${id})" stroke="${GOLD}" stroke-width="1.4"/>
  <circle cx="32" cy="32" r="27" fill="none" stroke="${GOLD}" stroke-width=".6" opacity=".55"/>
  <circle cx="32" cy="32" r="22" fill="url(#mg${id})"/>
  <g transform="translate(32 32) scale(1.15) translate(-32 -32)">${motif}</g>
</svg>`;
}

export function medallionDataUri(tag: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(medallionSvg(tag))}`;
}
