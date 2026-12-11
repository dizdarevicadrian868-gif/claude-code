import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { AXIS_LABEL, archetype, decodeScores, topAxes } from "@/lib/quiz/families";
import { medallionDataUri, noteColor } from "@/lib/quiz/medallion";
import { cardBottleDataUri } from "@/lib/bottles/cardBottle";
import { glowFor } from "@/components/bottle/Bottle";
import { getPerfumes } from "@/lib/perfumes/catalog";
import type { Rarity } from "@/config/game";

export const runtime = "nodejs";

const fontDir = join(process.cwd(), "assets/fonts");
let fontsPromise: Promise<{ name: string; data: Buffer; weight: 400 | 500; style: "normal" | "italic" }[]> | null = null;
function fonts() {
  fontsPromise ??= Promise.all([
    readFile(join(fontDir, "cormorant-garamond-latin-500-normal.woff")).then((data) => ({ name: "Cormorant", data, weight: 500 as const, style: "normal" as const })),
    readFile(join(fontDir, "cormorant-garamond-latin-500-italic.woff")).then((data) => ({ name: "Cormorant", data, weight: 500 as const, style: "italic" as const })),
    readFile(join(fontDir, "inter-latin-400-normal.woff")).then((data) => ({ name: "Inter", data, weight: 400 as const, style: "normal" as const })),
    readFile(join(fontDir, "inter-latin-500-normal.woff")).then((data) => ({ name: "Inter", data, weight: 500 as const, style: "normal" as const })),
  ]);
  return fontsPromise;
}

const GOLD = "#C9A96E";
const GOLD_SOFT = "#E3CFA3";
const IVORY = "#F3EEE4";
const MIST = "#A7A29A";
const RARITY: Record<Rarity, [string, string]> = {
  common: ["Common", "#C4C8CF"],
  rare: ["Rare", "#4F7FD9"],
  epic: ["Epic", "#9B6BD6"],
  legendary: ["Legendary", "#D9B45A"],
};

async function bestMatch(slug: string | null) {
  if (!slug) return null;
  try {
    const p = (await getPerfumes()).find((x) => x.slug === slug);
    return p ? { name: p.name, rarity: p.rarity as Rarity | null } : null;
  } catch {
    return null;
  }
}

/**
 * GET /api/scent-card?d=<ten scores>&f=square|story&m=<best match slug>&p=<match %>
 * The Scent Crown mark is always on the card.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const scores = decodeScores(searchParams.get("d"));
  if (!scores) return new Response("Invalid scores", { status: 400 });
  const story = searchParams.get("f") === "story";
  const match = await bestMatch(searchParams.get("m"));
  const pct = Math.max(0, Math.min(100, Math.round(Number(searchParams.get("p")) || 0)));

  const W = 1080;
  const H = story ? 1920 : 1080;
  const top = topAxes(scores, 3);
  const glow = glowFor(top.length ? [top[0]] : []);
  const k = story ? 1.15 : 1; // type scale

  const rows = (
    <div style={{ display: "flex", flexDirection: "column", gap: story ? 44 : 40, width: story ? "100%" : 500 }}>
      {top.map((a) => (
        <div key={a} style={{ display: "flex", alignItems: "center", gap: 28 }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img src={medallionDataUri(a)} width={story ? 108 : 96} height={story ? 108 : 96} />
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
              <div style={{ display: "flex", fontSize: 26 * k, letterSpacing: 6, color: IVORY, textTransform: "uppercase" }}>{AXIS_LABEL[a]}</div>
              <div style={{ display: "flex", fontFamily: "Cormorant", fontSize: 40 * k, color: IVORY }}>{String(scores[a])}</div>
            </div>
            <div style={{ display: "flex", marginTop: 10, height: 7, borderRadius: 4, background: "rgba(255,255,255,0.1)" }}>
              <div style={{ display: "flex", width: `${scores[a]}%`, height: 7, borderRadius: 4, background: noteColor(a) }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  const bottleW = story ? 470 : 330;
  const bottle = (
    <div style={{ display: "flex", position: "relative", alignItems: "center", justifyContent: "center", width: story ? 900 : 400, height: bottleW * 1.2 + 20 }}>
      <div
        style={{
          display: "flex",
          position: "absolute",
          width: bottleW * 1.3,
          height: bottleW * 1.3,
          borderRadius: 9999,
          background: `radial-gradient(circle, ${glow}55 0%, ${glow}00 65%)`,
        }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={cardBottleDataUri(glow)} width={bottleW} height={bottleW * 1.2} />
    </div>
  );

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", padding: 34, background: "#09090B", fontFamily: "Inter", color: IVORY }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            borderRadius: 48,
            border: "2px solid rgba(201,169,110,0.45)",
            padding: story ? "80px 70px 70px" : "56px 60px 50px",
            background: "radial-gradient(110% 60% at 30% 0%, #221b12 0%, #0F0E11 55%, #0B0B0E 100%)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", fontSize: 24 * k, letterSpacing: 8, color: GOLD, textTransform: "uppercase" }}>My scent DNA</div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <svg width={30 * k} height={30 * k} viewBox="0 0 24 24" fill="none" stroke={GOLD} strokeWidth="1.5">
                <path d="M3 17.5 4.5 7l4.6 4.2L12 4l2.9 7.2L19.5 7 21 17.5z" />
                <path d="M3.5 20h17" />
              </svg>
              <div style={{ display: "flex", fontFamily: "Cormorant", fontStyle: "italic", fontSize: 32 * k, color: GOLD }}>Scent Crown</div>
            </div>
          </div>
          <div style={{ display: "flex", fontFamily: "Cormorant", fontStyle: "italic", fontSize: story ? 108 : 88, color: IVORY, marginTop: story ? 26 : 14, lineHeight: 1.05 }}>
            {archetype(scores)}
          </div>

          {story ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1, justifyContent: "space-around" }}>
              {bottle}
              {rows}
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flex: 1 }}>
              {bottle}
              {rows}
            </div>
          )}

          {match && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                borderTop: "1.5px solid rgba(201,169,110,0.3)",
                paddingTop: story ? 40 : 30,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div style={{ display: "flex", fontSize: 22 * k, letterSpacing: 6, color: GOLD, textTransform: "uppercase" }}>Best match</div>
                  {match.rarity && (
                    <div
                      style={{
                        display: "flex",
                        fontSize: 18 * k,
                        letterSpacing: 4,
                        textTransform: "uppercase",
                        color: RARITY[match.rarity][1],
                        border: `2px solid ${RARITY[match.rarity][1]}`,
                        borderRadius: 999,
                        padding: "4px 16px",
                      }}
                    >
                      {RARITY[match.rarity][0]}
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", fontFamily: "Cormorant", fontStyle: "italic", fontSize: 54 * k, color: IVORY, marginTop: 8, maxWidth: 680 }}>
                  {match.name}
                </div>
              </div>
              {pct > 0 && (
                <div style={{ display: "flex", alignItems: "flex-start", color: GOLD_SOFT, fontFamily: "Cormorant" }}>
                  <div style={{ display: "flex", fontSize: 104 * k, lineHeight: 1 }}>{String(pct)}</div>
                  <div style={{ display: "flex", fontSize: 50 * k, marginTop: 8, color: MIST }}>%</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: await fonts(),
      headers: { "Cache-Control": "public, max-age=86400, immutable" },
    },
  );
}
