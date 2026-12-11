import type { BottleSpec } from "./spec";

/**
 * Simplified bottle outlines for well-known perfumes and houses, from general knowledge of
 * what the bottles look like: shape, proportions, cap and glass colour. Never logos, text
 * or decorative details. Anything not listed gets the house's typical form, or a neutral
 * classic bottle. Matching is accent- and case-insensitive.
 */

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

type Rule = { house: string; name?: RegExp; spec: BottleSpec };

// Shorthands
const rect = (w: number, h: number, more: Partial<BottleSpec> = {}): BottleSpec => ({ s: "rect", w, h, r: 4, cap: "block", capW: 22, capH: 14, capC: "gold", ...more });
const cyl = (w: number, h: number, more: Partial<BottleSpec> = {}): BottleSpec => ({ s: "cylinder", w, h, cap: "block", capW: w * 0.7, capH: 16, capC: "silver", ...more });

const PERFUMES: Rule[] = [
  // Mugler
  { house: "mugler", name: /^alien/, spec: { s: "faceted", w: 46, h: 62, cap: "faceted", capW: 22, capH: 16, capC: "#8a5bd0", glass: "tint", color: "#6b3fb0" } },
  { house: "mugler", name: /^angel/, spec: { s: "star", w: 76, h: 76, cap: "block", capW: 12, capH: 12, capC: "silver", glass: "tint", color: "#5b6fd6" } },
  { house: "mugler", name: /^a men/, spec: { s: "taperDown", w: 46, h: 70, r: 3, cap: "block", capW: 18, capH: 14, capC: "black", glass: "opaque", color: "#2c2a33" } },
  { house: "mugler", name: /^aura/, spec: { s: "oval", w: 50, h: 66, cap: "sphere", capW: 16, capC: "#2f8a5a", glass: "tint", color: "#2f8a5a" } },
  // Dolce & Gabbana
  { house: "dolce gabbana", name: /^light blue/, spec: rect(46, 70, { r: 3, glass: "frosted", color: "#9cc8e6", capC: "#2c6fb8", capW: 24, capH: 14 }) },
  { house: "dolce gabbana", name: /^the one/, spec: rect(54, 58, { r: 2, capC: "gold", capW: 30, capH: 18, color: "#c9873a" }) },
  // Tom Ford
  { house: "tom ford", name: /^black orchid|^velvet orchid|^noir de noir/, spec: { s: "rect", w: 48, h: 70, r: 2, cap: "block", capW: 22, capH: 16, capC: "gold", glass: "opaque", color: "#1a1a1f" } },
  { house: "tom ford", name: /^noir extreme|^noir\b/, spec: rect(50, 66, { r: 2, capC: "black", glass: "tint", color: "#3a2a20" }) },
  { house: "tom ford", name: /^ombre leather/, spec: rect(52, 66, { r: 2, capC: "black", glass: "opaque", color: "#2b2b2e" }) },
  // Private Blend: square-shouldered with a cap in the glass colour
  { house: "tom ford", name: /tobacco vanille|tuscan leather|oud wood|lost cherry|bitter peach|fucking fabulous|neroli portofino|soleil|vanille|rose prick|cafe rose|tobacco oud|santal blush|jasmin rouge|electric cherry/, spec: rect(56, 62, { r: 2, capW: 26, capH: 20, capC: "#6a4a32", glass: "tint", color: "#8a5a32" }) },
  // YSL
  { house: "yves saint laurent", name: /^black opium/, spec: { s: "cylinder", w: 40, h: 70, cap: "block", capW: 26, capH: 14, capC: "black", glass: "opaque", color: "#141418" } },
  { house: "yves saint laurent", name: /^libre/, spec: rect(46, 66, { r: 2, capC: "gold", capW: 26, capH: 18, glass: "frosted", color: "#f0e6cf" }) },
  { house: "yves saint laurent", name: /^y\b/, spec: rect(48, 72, { r: 2, capC: "silver", capW: 26, capH: 14, glass: "tint", color: "#3d5e8f" }) },
  { house: "yves saint laurent", name: /^l homme|^la nuit de l homme/, spec: rect(46, 72, { r: 3, capC: "silver", capW: 26, capH: 12, glass: "tint", color: "#4b4f57" }) },
  { house: "yves saint laurent", name: /^opium/, spec: rect(52, 60, { r: 6, capC: "#7a1a1a", capW: 22, capH: 12, glass: "tint", color: "#8b2a1a" }) },
  { house: "yves saint laurent", name: /^cinema/, spec: { s: "round", w: 56, h: 56, cap: "dome", capW: 26, capH: 14, capC: "gold", color: "#e0b27a" } },
  // Dior
  { house: "dior", name: /^sauvage/, spec: rect(56, 66, { r: 3, capC: "black", capW: 28, capH: 16, glass: "tint", color: "#3b4f6b" }) },
  { house: "dior", name: /poison/, spec: { s: "round", w: 64, h: 64, cap: "sphere", capW: 22, capC: "glass", glass: "tint", color: "#7a1f2e" } },
  { house: "dior", name: /^fahrenheit/, spec: { s: "taperUp", w: 54, h: 72, r: 3, cap: "block", capW: 22, capH: 12, capC: "black", glass: "tint", color: "#c46a2a" } },
  { house: "dior", name: /^dior homme|^homme/, spec: rect(46, 74, { r: 2, capC: "silver", capW: 24, capH: 12, color: "#cfc3b4" }) },
  { house: "dior", name: /^j adore/, spec: { s: "amphora", w: 54, h: 82, cap: "sphere", capW: 14, capC: "gold", color: "#f0c86a" } },
  { house: "dior", name: /^miss dior/, spec: rect(56, 56, { r: 3, capC: "silver", capW: 22, capH: 12, color: "#f2b3c4" }) },
  { house: "dior", name: /^addict/, spec: rect(46, 68, { r: 6, capC: "silver", capW: 22, capH: 16, color: "#b33a4a" }) },
  { house: "dior", name: /^dune/, spec: { s: "flask", w: 54, h: 64, r: 6, cap: "low", capW: 26, capH: 10, capC: "gold", color: "#e3b37a" } },
  { house: "dior", name: /^dolce vita/, spec: { s: "round", w: 62, h: 62, cap: "block", capW: 14, capH: 14, capC: "gold", color: "#e89a6a" } },
  // Chanel
  { house: "chanel", name: /^bleu de chanel/, spec: rect(52, 68, { r: 2, capC: "black", capW: 30, capH: 10, glass: "tint", color: "#1f3557" }) },
  { house: "chanel", name: /^no 5|^n 5/, spec: rect(52, 56, { r: 3, cap: "faceted", capW: 28, capH: 16, capC: "glass", color: "#efcf8a" }) },
  { house: "chanel", name: /^chance/, spec: { s: "round", w: 62, h: 62, cap: "block", capW: 24, capH: 14, capC: "glass", color: "#f0b9c4" } },
  { house: "chanel", name: /^coco/, spec: rect(48, 64, { r: 3, capC: "black", capW: 28, capH: 14, color: "#d49a4a" }) },
  { house: "chanel", name: /^allure homme sport/, spec: rect(46, 74, { r: 6, capC: "silver", capW: 18, capH: 14, glass: "frosted", color: "#dfe5ea" }) },
  { house: "chanel", name: /^egoiste/, spec: rect(48, 68, { r: 3, capC: "silver", capW: 28, capH: 12, color: "#d7d0c0" }) },
  // Versace
  { house: "versace", name: /^crystal noir/, spec: { s: "faceted", w: 50, h: 58, cap: "faceted", capW: 26, capH: 16, capC: "black", glass: "opaque", color: "#1a1a1f" } },
  { house: "versace", name: /crystal|^versense/, spec: { s: "faceted", w: 50, h: 58, cap: "faceted", capW: 26, capH: 16, capC: "glass", color: "#f4b6c2" } },
  { house: "versace", name: /^eros/, spec: rect(50, 66, { r: 3, capC: "gold", capW: 26, capH: 16, glass: "tint", color: "#2aa39b" }) },
  { house: "versace", name: /dylan blue/, spec: rect(50, 66, { r: 3, capC: "gold", capW: 26, capH: 16, glass: "tint", color: "#1e3b7a" }) },
  { house: "versace", name: /pour homme$|^versace pour homme/, spec: rect(48, 70, { r: 3, capC: "silver", capW: 24, capH: 16, glass: "tint", color: "#3a6fb0" }) },
  { house: "versace", name: /^blue jeans/, spec: cyl(40, 70, { capC: "silver", glass: "tint", color: "#3d6db8" }) },
  // Calvin Klein
  { house: "calvin klein", name: /^ck one|^one\b/, spec: { s: "flask", w: 50, h: 70, r: 6, cap: "block", capW: 18, capH: 12, capC: "silver", glass: "frosted", color: "#dfe3e6" } },
  { house: "calvin klein", name: /^euphoria/, spec: { s: "oval", w: 50, h: 70, cap: "dome", capW: 22, capH: 14, capC: "silver", glass: "tint", color: "#6b2a6b" } },
  { house: "calvin klein", name: /^eternity/, spec: rect(48, 68, { r: 3, capC: "silver", capW: 18, capH: 14, color: "#e8dcc0" }) },
  { house: "calvin klein", name: /^obsession/, spec: { s: "oval", w: 46, h: 70, cap: "dome", capW: 22, capH: 12, capC: "wood", color: "#c47a2a" } },
  // Creed
  { house: "creed", name: /^aventus/, spec: cyl(42, 76, { capC: "silver", capW: 26, capH: 18, glass: "tint", color: "#26262b" }) },
  { house: "creed", name: /green irish tweed/, spec: cyl(42, 76, { capC: "gold", capW: 26, capH: 18, glass: "tint", color: "#3f6a4a" }) },
  { house: "creed", name: /silver mountain water/, spec: cyl(42, 76, { capC: "silver", capW: 26, capH: 18, glass: "frosted", color: "#cfd8e0" }) },
  // Lalique
  { house: "lalique", name: /^encre noire/, spec: { s: "wide", w: 58, h: 48, r: 4, cap: "block", capW: 22, capH: 22, capC: "wood", glass: "tint", color: "#1c1c1f" } },
  // Armani
  { house: "giorgio armani", name: /^acqua di gio(?! profumo)/, spec: rect(48, 72, { r: 10, capC: "silver", capW: 22, capH: 14, glass: "frosted", color: "#d7dde2" }) },
  { house: "giorgio armani", name: /^acqua di gio profumo|^acqua di gio profondo/, spec: rect(48, 72, { r: 10, capC: "black", capW: 22, capH: 14, glass: "tint", color: "#2b3a52" }) },
  { house: "giorgio armani", name: /^acqua di gioia/, spec: rect(48, 70, { r: 10, capC: "#3d8f6a", capW: 22, capH: 14, glass: "frosted", color: "#cfe6d4" }) },
  { house: "giorgio armani", name: /^si\b|^si passione/, spec: rect(56, 52, { r: 3, capC: "black", capW: 24, capH: 22, color: "#e6b98a" }) },
  { house: "giorgio armani", name: /code/, spec: { s: "oval", w: 46, h: 72, cap: "block", capW: 18, capH: 10, capC: "black", glass: "opaque", color: "#1b1b20" } },
  { house: "giorgio armani", name: /^my way/, spec: { s: "round", w: 58, h: 60, cap: "dome", capW: 24, capH: 14, capC: "white", glass: "frosted", color: "#f2e4d2" } },
  // Jean Paul Gaultier: a curved torso form, simplified
  { house: "jean paul gaultier", name: /^le male|^ultra male|^le beau/, spec: { s: "hourglass", w: 52, h: 80, cap: "low", capW: 18, capH: 8, capC: "silver", glass: "tint", color: "#5a8fc8" } },
  { house: "jean paul gaultier", name: /^classique|^la belle/, spec: { s: "hourglass", w: 54, h: 78, cap: "low", capW: 18, capH: 8, capC: "gold", glass: "tint", color: "#f0b6a6" } },
  // Viktor & Rolf
  { house: "viktor rolf", name: /^flowerbomb/, spec: { s: "faceted", w: 56, h: 64, cap: "faceted", capW: 22, capH: 14, capC: "glass", color: "#f0a6c2" } },
  { house: "viktor rolf", name: /^spicebomb/, spec: { s: "oval", w: 54, h: 68, cap: "block", capW: 16, capH: 12, capC: "black", glass: "opaque", color: "#2a2a2e" } },
  // Carolina Herrera
  { house: "carolina herrera", name: /^good girl/, spec: { s: "taperUp", w: 46, h: 78, r: 2, cap: "tall", capW: 10, capH: 16, capC: "gold", glass: "opaque", color: "#1c2a55" } },
  { house: "carolina herrera", name: /^212/, spec: cyl(36, 74, { capC: "silver", capW: 26, capH: 12, glass: "frosted", color: "#dfe3e6" }) },
  { house: "carolina herrera", name: /bad boy/, spec: { s: "taperDown", w: 54, h: 70, r: 3, cap: "block", capW: 18, capH: 12, capC: "black", glass: "opaque", color: "#1c1c22" } },
  // Armaf, Lattafa
  { house: "armaf", name: /club de nuit/, spec: cyl(40, 74, { capC: "silver", capW: 26, capH: 18, glass: "tint", color: "#2a2a30" }) },
  { house: "lattafa perfumes", name: /^khamrah/, spec: { s: "faceted", w: 52, h: 62, cap: "dome", capW: 28, capH: 22, capC: "gold", glass: "tint", color: "#7a3a1a" } },
  // Guerlain
  { house: "guerlain", name: /^shalimar/, spec: { s: "round", w: 66, h: 56, cap: "disc", capW: 30, capH: 10, capC: "#4a6fb0", color: "#e0a85a" } },
  { house: "guerlain", name: /^l homme ideal/, spec: rect(46, 72, { r: 3, capC: "silver", capW: 20, capH: 14, color: "#b9732a" }) },
  { house: "guerlain", name: /^aqua allegoria/, spec: rect(46, 66, { r: 3, capC: "gold", capW: 18, capH: 12, color: "#e8d06a" }) },
  { house: "guerlain", name: /^samsara/, spec: { s: "taperDown", w: 58, h: 56, r: 4, cap: "block", capW: 18, capH: 14, capC: "#a12a2a", color: "#c9873a" } },
  { house: "guerlain", name: /^mon guerlain|^la petite robe noire/, spec: rect(50, 62, { r: 3, capC: "gold", capW: 18, capH: 16, color: "#e7b7a8" }) },
  { house: "guerlain", name: /^insolence/, spec: { s: "round", w: 56, h: 56, cap: "block", capW: 10, capH: 14, capC: "glass", color: "#b780c8" } },
  // Others in the most-known list
  { house: "lolita lempicka", spec: { s: "round", w: 62, h: 62, cap: "dome", capW: 18, capH: 12, capC: "#7a5aa8", glass: "tint", color: "#7a5aa8" } },
  { house: "davidoff", name: /^cool water(?! for women)/, spec: rect(46, 72, { r: 6, capC: "#1f4f8f", capW: 20, capH: 14, glass: "tint", color: "#3a7fc6" }) },
  { house: "davidoff", name: /cool water for women/, spec: { s: "taperUp", w: 48, h: 72, r: 4, cap: "block", capW: 14, capH: 14, capC: "#1f4f8f", glass: "tint", color: "#7fb7e0" } },
  { house: "prada", name: /^candy/, spec: rect(48, 64, { r: 3, capC: "gold", capW: 28, capH: 10, color: "#d8746a" }) },
  { house: "prada", name: /^l homme|^prada l homme|^luna rossa/, spec: rect(46, 72, { r: 3, capC: "black", capW: 18, capH: 14, glass: "frosted", color: "#dfe3e6" }) },
  { house: "prada", name: /infusion d iris/, spec: rect(44, 70, { r: 3, capC: "silver", capW: 18, capH: 12, color: "#d9d2c4" }) },
  { house: "donna karan", name: /be delicious/, spec: { s: "round", w: 60, h: 64, cap: "block", capW: 10, capH: 10, capC: "silver", glass: "tint", color: "#6fbf4a" } },
  { house: "lancome", name: /^la vie est belle/, spec: { s: "taperUp", w: 56, h: 60, r: 4, cap: "block", capW: 14, capH: 14, capC: "glass", color: "#e8b3b8" } },
  { house: "lancome", name: /^idole/, spec: rect(40, 74, { r: 2, capC: "glass", capW: 30, capH: 8, color: "#f0c6c8" }) },
  { house: "lancome", name: /^tresor/, spec: { s: "taperDown", w: 58, h: 60, r: 3, cap: "faceted", capW: 22, capH: 14, capC: "glass", color: "#f0b0a8" } },
  { house: "lancome", name: /^hypnose/, spec: { s: "oval", w: 46, h: 70, cap: "sphere", capW: 16, capC: "#3a1f4a", glass: "tint", color: "#4a2a5a" } },
  { house: "lancome", name: /^miracle/, spec: { s: "taperUp", w: 52, h: 66, r: 6, cap: "block", capW: 18, capH: 14, capC: "#d65a8a", color: "#f2a6be" } },
  { house: "lancome", name: /^poeme/, spec: { s: "oval", w: 50, h: 66, cap: "dome", capW: 18, capH: 14, capC: "gold", color: "#e8b04a" } },
  { house: "nina ricci", name: /^nina|^luna/, spec: { s: "round", w: 64, h: 62, cap: "flower", capW: 18, capC: "#4a9a5a", glass: "tint", color: "#c8303a" } },
  { house: "britney spears", name: /fantasy/, spec: { s: "round", w: 60, h: 60, cap: "block", capW: 10, capH: 10, capC: "gold", glass: "tint", color: "#d84a8a" } },
  { house: "paco rabanne", name: /^1 million|^one million/, spec: { s: "taperDown", w: 60, h: 46, r: 2, cap: "low", capW: 28, capH: 8, capC: "gold", glass: "tint", color: "#d6a83a" } },
  { house: "paco rabanne", name: /^lady million/, spec: { s: "faceted", w: 56, h: 60, cap: "block", capW: 16, capH: 12, capC: "gold", color: "#f0c06a" } },
  { house: "paco rabanne", name: /^invictus/, spec: { s: "taperUp", w: 56, h: 66, r: 4, cap: "dome", capW: 26, capH: 14, capC: "silver", glass: "frosted", color: "#cfd6dc" } },
  { house: "paco rabanne", name: /^olympea/, spec: { s: "taperUp", w: 54, h: 66, r: 4, cap: "dome", capW: 26, capH: 14, capC: "gold", glass: "frosted", color: "#f0e6d0" } },
  { house: "paco rabanne", name: /^black xs/, spec: rect(46, 70, { r: 3, capC: "black", capW: 18, capH: 14, glass: "opaque", color: "#16161a" }) },
  { house: "elizabeth arden", name: /^green tea/, spec: cyl(42, 72, { capC: "#4f8a3a", glass: "tint", color: "#8fbf5a" }) },
  { house: "elizabeth arden", name: /^5th avenue/, spec: { s: "taperUp", w: 50, h: 70, r: 3, cap: "block", capW: 16, capH: 12, capC: "silver", color: "#e6c6a8" } },
  { house: "ariana grande", name: /^cloud/, spec: { s: "oval", w: 62, h: 58, cap: "dome", capW: 28, capH: 16, capC: "white", glass: "tint", color: "#a8c8e8" } },
  { house: "kenzo", name: /jungle/, spec: { s: "oval", w: 50, h: 66, cap: "dome", capW: 16, capH: 12, capC: "gold", glass: "tint", color: "#a03a2a" } },
  { house: "kenzo", name: /^flower/, spec: { s: "taperUp", w: 40, h: 76, r: 2, cap: "flower", capW: 14, capC: "#d43a3a", color: "#f0d0d8" } },
  { house: "kenzo", name: /^l eau par kenzo|^l eau kenzo/, spec: { s: "taperUp", w: 38, h: 78, r: 2, cap: "block", capW: 12, capH: 12, capC: "white", glass: "frosted", color: "#d6eef4" } },
  { house: "nautica", name: /^voyage/, spec: { s: "flask", w: 56, h: 64, r: 8, cap: "block", capW: 16, capH: 12, capC: "silver", color: "#7fb08a" } },
  { house: "by kilian", spec: rect(46, 72, { r: 2, capC: "black", capW: 26, capH: 18, glass: "opaque", color: "#141418" }) },
  { house: "byredo", spec: cyl(44, 64, { capC: "black", capW: 30, capH: 22, color: "#e8dcc0" }) },
  { house: "givenchy", name: /^ange ou demon/, spec: { s: "faceted", w: 56, h: 60, cap: "faceted", capW: 20, capH: 16, capC: "glass", glass: "tint", color: "#4a1f3a" } },
  { house: "givenchy", name: /^l interdit/, spec: rect(46, 70, { r: 3, capC: "black", capW: 20, capH: 16, color: "#efd6c8" }) },
  { house: "givenchy", name: /^gentleman/, spec: rect(50, 66, { r: 3, capC: "black", capW: 24, capH: 16, glass: "tint", color: "#8a5a2a" }) },
  { house: "givenchy", name: /^pi\b/, spec: { s: "taperDown", w: 36, h: 80, r: 2, cap: "sphere", capW: 18, capC: "silver", glass: "tint", color: "#3a6fb0" } },
  { house: "givenchy", name: /^organza/, spec: { s: "hourglass", w: 48, h: 80, cap: "low", capW: 14, capH: 8, capC: "gold", glass: "frosted", color: "#f0e6d0" } },
  { house: "moschino", name: /cheap chic|i love love/, spec: { s: "round", w: 58, h: 66, cap: "block", capW: 12, capH: 14, capC: "#d03a4a", color: "#f2a6b6" } },
  { house: "narciso rodriguez", name: /^for her/, spec: { s: "wide", w: 58, h: 52, r: 4, cap: "block", capW: 18, capH: 18, capC: "black", glass: "opaque", color: "#e7a6b6" } },
  { house: "maison martin margiela", spec: rect(46, 64, { r: 4, capC: "white", capW: 22, capH: 16, label: true, color: "#e6c8a0" }) },
  { house: "parfums de marly", spec: rect(48, 72, { r: 3, capC: "gold", capW: 22, capH: 16, color: "#d6b07a" }) },
  { house: "juicy couture", name: /viva la juicy/, spec: rect(50, 62, { r: 6, cap: "flower", capW: 22, capC: "gold", color: "#e86a8a" }) },
  { house: "montblanc", spec: rect(46, 72, { r: 3, capC: "black", capW: 22, capH: 14, glass: "tint", color: "#6a4a32" }) },
  { house: "montblanc", name: /^individuel/, spec: { s: "oval", w: 56, h: 66, cap: "block", capW: 16, capH: 14, capC: "black", glass: "tint", color: "#3a3a42" } },
  { house: "hugo boss", name: /^boss bottled|^bottled/, spec: rect(42, 76, { r: 3, capC: "silver", capW: 22, capH: 16, color: "#d6a35a" }) },
  { house: "burberry", name: /^london/, spec: rect(48, 64, { r: 3, capC: "#8a5a3a", capW: 24, capH: 16, color: "#c08a5a" }) },
  { house: "burberry", name: /^her/, spec: rect(50, 62, { r: 3, capC: "#d6b48a", capW: 24, capH: 16, color: "#f0b6c6" }) },
  { house: "burberry", name: /^brit/, spec: rect(46, 64, { r: 3, capC: "#c8a37a", capW: 24, capH: 16, glass: "frosted", color: "#f0d6c8" }) },
  { house: "bvlgari", name: /man in black/, spec: { s: "round", w: 62, h: 62, cap: "block", capW: 18, capH: 12, capC: "black", glass: "opaque", color: "#1b1b1f" } },
  { house: "bvlgari", name: /^omnia/, spec: { s: "oval", w: 62, h: 54, cap: "block", capW: 12, capH: 10, capC: "silver", color: "#e8d6f0" } },
  { house: "xerjoff", spec: rect(50, 66, { r: 3, cap: "dome", capW: 28, capH: 20, capC: "gold", color: "#c99a5a" }) },
  { house: "mancera", spec: rect(52, 62, { r: 3, capC: "gold", capW: 32, capH: 18, color: "#d6b07a" }) },
  { house: "nasomatto", spec: { s: "taperUp", w: 44, h: 58, r: 3, cap: "block", capW: 24, capH: 24, capC: "wood", glass: "tint", color: "#2a2018" } },
  { house: "elie saab", name: /^le parfum/, spec: rect(50, 64, { r: 3, capC: "gold", capW: 22, capH: 18, color: "#f0c88a" }) },
  { house: "cacharel", name: /^anais anais/, spec: rect(44, 70, { r: 3, capC: "white", capW: 18, capH: 14, glass: "opaque", color: "#f3eee4" }) },
  { house: "cacharel", name: /^loulou/, spec: { s: "taperUp", w: 50, h: 66, r: 3, cap: "block", capW: 14, capH: 14, capC: "#c8303a", glass: "tint", color: "#2a4a9a" } },
  { house: "cacharel", name: /^amor amor/, spec: { s: "oval", w: 50, h: 66, cap: "block", capW: 14, capH: 12, capC: "#d03a4a", glass: "tint", color: "#d84a5a" } },
  { house: "jimmy choo", spec: { s: "faceted", w: 50, h: 64, cap: "faceted", capW: 22, capH: 14, capC: "glass", color: "#f0b6c6" } },
  { house: "estee lauder", name: /^pleasures/, spec: { s: "taperUp", w: 44, h: 72, r: 4, cap: "block", capW: 16, capH: 14, capC: "silver", color: "#f0e6d0" } },
  { house: "frederic malle", spec: rect(42, 74, { r: 2, capC: "black", capW: 24, capH: 10, label: true, color: "#e6c8a0" }) },
  { house: "maison francis kurkdjian", spec: rect(46, 72, { r: 2, capC: "gold", capW: 28, capH: 10, color: "#e8b08a" }) },
  { house: "maison francis kurkdjian", name: /^baccarat rouge/, spec: rect(46, 72, { r: 2, capC: "gold", capW: 28, capH: 10, glass: "tint", color: "#c8483a" }) },
  { house: "diptyque", spec: { s: "oval", w: 54, h: 66, cap: "block", capW: 18, capH: 14, capC: "black", label: true, color: "#e6dcc8" } },
  { house: "zadig voltaire", name: /^this is/, spec: rect(48, 66, { r: 3, capC: "black", capW: 18, capH: 14, label: true, color: "#e6b9a6" }) },
  { house: "sarah jessica parker", name: /^lovely/, spec: { s: "taperUp", w: 46, h: 70, r: 3, cap: "block", capW: 12, capH: 16, capC: "glass", color: "#f0d0c0" } },
  { house: "gucci", name: /^bloom/, spec: rect(48, 64, { r: 3, capC: "#e8a6b6", capW: 22, capH: 16, glass: "opaque", color: "#f0b9c8" }) },
  { house: "gucci", name: /^rush/, spec: { s: "wide", w: 56, h: 44, r: 3, cap: "low", capW: 14, capH: 8, capC: "silver", glass: "opaque", color: "#c8303a" } },
  { house: "gucci", name: /^guilty/, spec: rect(46, 70, { r: 3, capC: "gold", capW: 24, capH: 14, color: "#e6b98a" }) },
  { house: "montale", spec: cyl(40, 72, { capC: "silver", capW: 30, capH: 14, glass: "opaque", color: "#9aa0a8" }) },
  { house: "bentley", spec: rect(52, 66, { r: 3, capC: "silver", capW: 24, capH: 14, glass: "tint", color: "#4a2a1a" }) },
  { house: "aquolina", name: /pink sugar/, spec: rect(44, 70, { r: 6, capC: "#e86aa6", capW: 18, capH: 14, color: "#f4a6c6" }) },
  { house: "marc jacobs", name: /^daisy/, spec: rect(48, 64, { r: 6, cap: "flower", capW: 26, capC: "white", color: "#f0dc8a" }) },
  { house: "marc jacobs", name: /^perfect/, spec: rect(48, 62, { r: 6, cap: "flower", capW: 22, capC: "#e8c86a", color: "#f0c6c0" }) },
  { house: "issey miyake", spec: { s: "taperDown", w: 38, h: 82, r: 2, cap: "sphere", capW: 14, capC: "silver", glass: "frosted", color: "#d8e8f0" } },
  { house: "issey miyake", name: /pour homme/, spec: { s: "taperDown", w: 36, h: 82, r: 2, cap: "tall", capW: 12, capH: 16, capC: "silver", glass: "frosted", color: "#d8e8f0" } },
  { house: "jo malone london", spec: { s: "wide", w: 56, h: 50, r: 3, cap: "low", capW: 22, capH: 10, capC: "black", label: true, color: "#efe4cf" } },
  { house: "le labo", spec: rect(42, 68, { r: 3, capC: "black", capW: 18, capH: 14, label: true, color: "#efe4cf" }) },
  { house: "penhaligon s", spec: { s: "flask", w: 52, h: 66, r: 6, cap: "dome", capW: 22, capH: 14, capC: "silver", color: "#e6d0a0" } },
  { house: "amouage", spec: { s: "flask", w: 50, h: 70, r: 6, cap: "dome", capW: 26, capH: 20, capC: "gold", color: "#d6a85a" } },
  { house: "acqua di parma", spec: rect(50, 64, { r: 4, capC: "black", capW: 24, capH: 14, color: "#f0d080" }) },
  { house: "atelier cologne", spec: cyl(46, 58, { capC: "black", capW: 30, capH: 14, color: "#f0e0b0" }) },
  { house: "nishane", spec: rect(46, 70, { r: 3, capC: "black", capW: 24, capH: 18, color: "#d6b07a" }) },
  { house: "roja dove", spec: { s: "faceted", w: 50, h: 66, cap: "faceted", capW: 22, capH: 20, capC: "gold", color: "#e6c07a" } },
  { house: "initio parfums prives", spec: cyl(42, 74, { capC: "black", capW: 28, capH: 20, glass: "opaque", color: "#141418" }) },
  { house: "zoologist perfumes", spec: rect(46, 66, { r: 3, capC: "wood", capW: 22, capH: 18, label: true, color: "#e6c8a0" }) },
  { house: "juliette has a gun", spec: rect(44, 68, { r: 3, capC: "black", capW: 18, capH: 18, color: "#f0d6c8" }) },
  { house: "zara", spec: rect(44, 68, { r: 3, capC: "black", capW: 20, capH: 14, color: "#e6c8a0" }) },
  { house: "lattafa perfumes", spec: rect(50, 62, { r: 3, cap: "dome", capW: 26, capH: 18, capC: "gold", color: "#b97a3a" }) },
  { house: "armaf", spec: rect(48, 68, { r: 3, capC: "black", capW: 22, capH: 16, color: "#d6b07a" }) },
  { house: "creed", spec: cyl(42, 76, { capC: "silver", capW: 26, capH: 18, color: "#e6d6b0" }) },
  { house: "tom ford", spec: rect(56, 62, { r: 2, capW: 26, capH: 20, capC: "#6a4a32", glass: "tint", color: "#8a5a32" }) },
  { house: "chanel", spec: rect(50, 62, { r: 3, cap: "faceted", capW: 26, capH: 14, capC: "glass", color: "#efcf8a" }) },
  { house: "dior", spec: rect(48, 70, { r: 3, capC: "silver", capW: 22, capH: 14 }) },
  { house: "giorgio armani", spec: rect(48, 70, { r: 6, capC: "black", capW: 22, capH: 14 }) },
  { house: "yves saint laurent", spec: rect(46, 70, { r: 3, capC: "gold", capW: 24, capH: 16 }) },
  { house: "guerlain", spec: rect(48, 64, { r: 4, capC: "gold", capW: 22, capH: 14 }) },
  { house: "givenchy", spec: rect(46, 70, { r: 3, capC: "black", capW: 20, capH: 16 }) },
  { house: "versace", spec: rect(48, 66, { r: 3, capC: "gold", capW: 24, capH: 16 }) },
  { house: "dolce gabbana", spec: rect(48, 68, { r: 3, capC: "black", capW: 24, capH: 14 }) },
  { house: "hugo boss", spec: rect(44, 74, { r: 3, capC: "silver", capW: 22, capH: 14 }) },
  { house: "paco rabanne", spec: rect(48, 66, { r: 3, capC: "silver", capW: 22, capH: 14 }) },
  { house: "calvin klein", spec: { s: "flask", w: 50, h: 70, r: 6, cap: "block", capW: 18, capH: 12, capC: "silver" } },
  { house: "mugler", spec: { s: "faceted", w: 48, h: 64, cap: "faceted", capW: 20, capH: 14, capC: "silver" } },
  { house: "lancome", spec: { s: "taperUp", w: 50, h: 66, r: 4, cap: "block", capW: 16, capH: 14, capC: "glass" } },
  { house: "kenzo", spec: { s: "oval", w: 50, h: 66, cap: "dome", capW: 18, capH: 12, capC: "silver" } },
  { house: "burberry", spec: rect(48, 64, { r: 3, capC: "#8a5a3a", capW: 24, capH: 16 }) },
  { house: "prada", spec: rect(46, 70, { r: 3, capC: "black", capW: 18, capH: 14 }) },
  { house: "hermes", spec: rect(54, 64, { r: 4, capC: "silver", capW: 24, capH: 16 }) },
  { house: "valentino", spec: rect(48, 66, { r: 3, capC: "gold", capW: 22, capH: 16 }) },
  { house: "carolina herrera", spec: { s: "flask", w: 50, h: 70, r: 6, cap: "block", capW: 18, capH: 14, capC: "gold" } },
  { house: "bvlgari", spec: { s: "oval", w: 56, h: 62, cap: "block", capW: 14, capH: 12, capC: "silver" } },
  { house: "cartier", spec: rect(50, 62, { r: 6, capC: "gold", capW: 20, capH: 14 }) },
  { house: "chloe", spec: rect(50, 62, { r: 3, capC: "glass", capW: 22, capH: 16, color: "#f2d2c4" }) },
  { house: "narciso rodriguez", spec: { s: "wide", w: 58, h: 52, r: 4, cap: "block", capW: 18, capH: 18, capC: "black" } },
  { house: "jean paul gaultier", spec: { s: "hourglass", w: 52, h: 78, cap: "low", capW: 18, capH: 8, capC: "silver" } },
  { house: "viktor rolf", spec: { s: "faceted", w: 54, h: 64, cap: "faceted", capW: 22, capH: 14, capC: "glass" } },
  { house: "nina ricci", spec: { s: "round", w: 62, h: 62, cap: "dome", capW: 18, capH: 12, capC: "silver" } },
  { house: "lalique", spec: { s: "wide", w: 58, h: 50, r: 4, cap: "block", capW: 22, capH: 20, capC: "glass" } },
  { house: "estee lauder", spec: rect(46, 66, { r: 4, capC: "gold", capW: 18, capH: 14 }) },
  { house: "moschino", spec: rect(48, 66, { r: 6, capC: "black", capW: 18, capH: 14 }) },
  { house: "azzaro", spec: rect(48, 70, { r: 4, capC: "silver", capW: 22, capH: 14, glass: "tint", color: "#8a9ab0" }) },
  { house: "lacoste fragrances", spec: rect(46, 70, { r: 6, capC: "white", capW: 20, capH: 14 }) },
  { house: "ralph lauren", spec: rect(48, 68, { r: 4, capC: "silver", capW: 22, capH: 14 }) },
  { house: "salvatore ferragamo", spec: rect(48, 66, { r: 4, capC: "gold", capW: 22, capH: 14 }) },
  { house: "escada", spec: { s: "oval", w: 50, h: 66, cap: "dome", capW: 20, capH: 14, capC: "gold" } },
  { house: "tiziana terenzi", spec: rect(50, 62, { r: 4, cap: "dome", capW: 26, capH: 18, capC: "gold" } ) },
];

const index = new Map<string, Rule[]>();
for (const r of PERFUMES) {
  const list = index.get(r.house) ?? [];
  list.push(r);
  index.set(r.house, list);
}

/** House names in the data vary ("Dolce & Gabbana" / "Dolce Gabbana"); fold them the same way. */
const houseKey = (h: string) => fold(h).replace(/\band\b/g, " ").replace(/\s+/g, " ").trim();

/** The bottle outline for a perfume: a perfume rule, else its house's form, else null (neutral classic). */
export function bottleFor(p: { house: string; name: string }): BottleSpec | null {
  const rules = index.get(houseKey(p.house));
  if (!rules) return null;
  const name = fold(p.name);
  return (rules.find((r) => r.name && r.name.test(name)) ?? rules.find((r) => !r.name))?.spec ?? null;
}

export const KNOWN_HOUSES = [...index.keys()];
