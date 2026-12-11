/** Inner SVG markup per icon (24x24 viewBox). Plain strings so both React and the share-card renderer can use them. */
export const SCENT_ICON_MARKUP: Record<string, string> = {
  fresh: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7" />',
  citrus: '<circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="5.5" /><path d="M12 6.5v11M6.5 12h11M8.1 8.1l7.8 7.8M15.9 8.1l-7.8 7.8" />',
  aquatic: '<path d="M3 9c2 0 2-2 4.5-2S10 9 12 9s2-2 4.5-2S19 9 21 9M3 14c2 0 2-2 4.5-2S10 14 12 14s2-2 4.5-2 2.5 2 4.5 2M3 19c2 0 2-2 4.5-2S10 19 12 19s2-2 4.5-2 2.5 2 4.5 2" />',
  green: '<path d="M5 19C5 10 10 5 20 4c-1 10-6 15-15 15z" /><path d="M5 19 13 11" />',
  floral: '<circle cx="12" cy="12" r="2.2" /><path d="M12 9.8C10 7.5 10.5 4 12 4s2 3.5 0 5.8M14.1 11.3c1.7-2.5 5-3 5.4-1.6s-2.4 3.4-5.4 3.3M13.3 14c2.9.9 4.4 3.9 3.2 4.8s-3.9-1.1-4.5-4M10.7 14c-.6 2.9-3.3 4.9-4.5 4s.3-3.9 3.2-4.8M9.9 13c-3 .1-5.8-1.9-5.4-3.3s3.7-.9 5.4 1.6" />',
  fruity: '<circle cx="7.5" cy="16" r="3.5" /><circle cx="16.5" cy="17" r="3.5" /><path d="M7.5 12.5C8 8 11 5 15 4M16.5 13.5C15.5 9 15 6 15 4M15 4l3-1" />',
  sweet: '<ellipse cx="12" cy="12" rx="5" ry="3.8" /><path d="M7 12 3 9v6zM17 12l4-3v6z" />',
  vanilla: '<path d="M6 20C9 14 12 9 18 4" /><path d="M8.5 19.5c2.5-5 5.5-9 10.5-14" /><circle cx="16.5" cy="7.5" r="1.4" />',
  gourmand: '<path d="M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" /><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16M9 4c-1 1.5 1 2 0 3.5M12.5 4c-1 1.5 1 2 0 3.5" />',
  woody: '<path d="M12 3 6 11h3l-4 6h14l-4-6h3z" /><path d="M12 17v4" />',
  oud: '<ellipse cx="17" cy="12" rx="3" ry="5" /><path d="M17 7H7a3 5 0 0 0 0 10h10" /><ellipse cx="17" cy="12" rx="1.2" ry="2" />',
  spicy: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.4-5.3 3.6-8.3.6 1.8 1.6 2.8 2.7 3.3.3-2.6 1.4-4.8 3.4-6.8.3 3.3 3.3 5.7 3.3 10.2 0 4.2-2.7 7.8-6.5 7.8z" />',
  amber: '<path d="M12 3c3.5 4.5 6 7.8 6 11a6 6 0 0 1-12 0c0-3.2 2.5-6.5 6-11z" /><path d="M9 14.5a3 3 0 0 0 3 3" />',
  smoky: '<path d="M8 21c0-3 3-3 3-6s-3-3-3-6 3-3 3-6M14 21c0-3 3-3 3-6s-3-3-3-6" />',
  leather: '<path d="M5 6c2 1 3 1 4 0s4-1 6 0 3 1 4 0v12c-1 1-2 1-4 0s-4-1-6 0-2 1-4 0z" /><path d="M8 9v6M16 9v6" stroke-dasharray="1.5 1.8" />',
  musky: '<path d="M7 18a4 4 0 0 1-.6-8 5.5 5.5 0 0 1 10.7-1A4.5 4.5 0 0 1 17 18z" />',
  powdery: '<circle cx="12" cy="13" r="5.5" /><path d="M9 4.5v.01M13 3.5v.01M16.5 5v.01M5.5 7v.01M19 8.5v.01" stroke-width="2.2" />',
  aromatic: '<path d="M12 21V5" /><path d="M12 9c-2-.5-3.5-2-4-4 2 .5 3.5 2 4 4zM12 9c2-.5 3.5-2 4-4-2 .5-3.5 2-4 4zM12 14c-2.5-.5-4-2-4.5-4.5 2.5.5 4 2 4.5 4.5zM12 14c2.5-.5 4-2 4.5-4.5-2.5.5-4 2-4.5 4.5z" />',
};

import { AXIS_COLOR, type Axis } from "./families";

/** Tag colors for tags that are not one of the ten axes. */
const EXTRA_COLOR: Record<string, string> = {
  vanilla: "#ecd3a0", gourmand: "#b9825a", oud: "#7a5236", smoky: "#8a8480",
  leather: "#8b6248", musky: "#c9bfb2", powdery: "#d8c3d9", aromatic: "#8d8fc4",
};

export function scentColor(tag: string): string {
  return AXIS_COLOR[tag as Axis] ?? EXTRA_COLOR[tag] ?? "#C9A96E";
}

/** Standalone SVG as a data URI (used by the share-card image renderer). */
export function scentIconDataUri(tag: string, color = scentColor(tag)): string | null {
  const inner = SCENT_ICON_MARKUP[tag];
  if (!inner) return null;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
