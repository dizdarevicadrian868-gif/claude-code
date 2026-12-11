/**
 * A bottle described by its outline, cap and glass. Drawn as a simplified, original
 * illustration: overall shape, proportions and colours only, never logos, text or
 * decorative details from a real design.
 */
export type BodyShape =
  | "rect" // rounded rectangle
  | "cylinder"
  | "round" // ball / apple
  | "oval"
  | "flask" // rounded shoulders into the neck
  | "wide" // wider than tall
  | "taperUp" // wider at the top
  | "taperDown" // wider at the base
  | "faceted" // cut corners
  | "star"
  | "amphora" // long neck, round belly
  | "hourglass"
  | "gem" // tall octagon, like a cut stone
  | "deco" // stepped art-deco shoulders
  | "drop"; // teardrop

export type CapShape = "block" | "low" | "tall" | "sphere" | "dome" | "faceted" | "flower" | "disc" | "jewel" | "spire";

/** Gold hairline engraving on the glass. */
export type Ornament = "diamond" | "facets" | "chevron" | "rings" | "band" | "none";

export type Glass = "clear" | "tint" | "opaque" | "frosted";

export type BottleSpec = {
  s: BodyShape;
  /** Body width and height in drawing units (max 76 × 84). */
  w: number;
  h: number;
  /** Corner radius for rect-like bodies. */
  r?: number;
  cap: CapShape;
  capW?: number;
  capH?: number;
  /** Cap colour: a named finish or a hex colour. */
  capC?: "gold" | "silver" | "black" | "white" | "wood" | "glass" | string;
  glass?: Glass;
  /** Glass or liquid colour; defaults to a tint from the scent family. */
  color?: string;
  /** A plain paper label (never text). */
  label?: boolean;
  /** Neck/collar height. */
  neck?: number;
  /** Engraving on the glass. */
  orn?: Ornament;
};

export const CLASSIC: BottleSpec = { s: "rect", w: 52, h: 66, r: 6, cap: "block", capW: 24, capH: 16, capC: "gold" };
