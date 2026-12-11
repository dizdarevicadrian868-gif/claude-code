import { readFileSync } from "node:fs";
import { join } from "node:path";
import Papa from "papaparse";
import { LegalPage } from "@/components/ui/LegalPage";

export const metadata = { title: "Credits" };

type Row = { slug: string; Navn: string; Hus: string; Bildelisens: string; Bildekreditt: string; Kilde: string };

function images(): Row[] {
  try {
    const text = readFileSync(join(process.cwd(), "data/perfume-images.csv"), "utf8");
    return Papa.parse<Row>(text, { header: true, skipEmptyLines: true }).data;
  } catch {
    return [];
  }
}

export default function Credits() {
  const rows = images();
  return (
    <LegalPage title="Credits" updated="December 2026">
      <h2>Perfume photos</h2>
      <p>
        {rows.length} perfume photos come from{" "}
        <a className="underline decoration-gold/50" href="https://world.openbeautyfacts.org">Open Beauty Facts</a>, taken by its
        contributors and published under the{" "}
        <a className="underline decoration-gold/50" href="https://creativecommons.org/licenses/by-sa/3.0/">Creative Commons Attribution-ShareAlike 3.0</a>{" "}
        licence. We resized them; the resized versions are shared under the same licence. Photos may show brand names and
        packaging, which belong to their owners. All other perfumes are shown as original abstract illustrations.
      </p>
      <ul className="space-y-1.5 text-xs">
        {rows.map((r) => (
          <li key={r.slug}>
            <span className="text-ivory">{r.Hus} {r.Navn}</span> · {r.Bildekreditt} ·{" "}
            <a className="underline decoration-gold/40" href={r.Kilde} rel="nofollow noopener" target="_blank">source</a>
          </li>
        ))}
      </ul>
      <h2>Price data</h2>
      <p>Retail prices come from ScentPrice. Prices change; Scent Crown uses them only to set rarity.</p>
      <h2>Fonts and artwork</h2>
      <p>Cormorant Garamond and Inter (SIL Open Font License). Chest artwork supplied by the Scent Crown team. Icons and bottle illustrations are original.</p>
    </LegalPage>
  );
}
