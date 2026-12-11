// Generates the PWA icons from an original crown drawing. Run: node scripts/make-icons.mjs
import sharp from "sharp";
import { writeFileSync } from "node:fs";

const svg = (pad, rounded) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="40%" r="70%">
      <stop offset="0" stop-color="#1d1a16"/><stop offset="1" stop-color="#0B0B0E"/>
    </radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#E3CFA3"/><stop offset=".55" stop-color="#C9A96E"/><stop offset="1" stop-color="#8F7442"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="url(#bg)"/>
  <g transform="translate(${pad} ${pad}) scale(${(512 - 2 * pad) / 24})" fill="none" stroke="url(#gold)" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round">
    <path d="M3 17.5 4.5 7l4.6 4.2L12 4l2.9 7.2L19.5 7 21 17.5z" fill="rgba(201,169,110,0.14)"/>
    <path d="M3.5 20h17"/>
    <circle cx="12" cy="4" r=".7" fill="url(#gold)" stroke="none"/>
  </g>
</svg>`;

const out = [
  ["public/icons/icon-192.png", 192, svg(96, true)],
  ["public/icons/icon-512.png", 512, svg(96, true)],
  // Maskable: full-bleed background, crown inside the safe zone.
  ["public/icons/maskable-512.png", 512, svg(130, false)],
  ["app/apple-icon.png", 180, svg(90, false)],
  ["app/icon.png", 64, svg(60, true)],
];
for (const [file, size, s] of out) {
  writeFileSync(file, await sharp(Buffer.from(s)).resize(size, size).png().toBuffer());
  console.log("wrote", file);
}
