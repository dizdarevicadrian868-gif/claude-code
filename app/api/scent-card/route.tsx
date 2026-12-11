import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { AXIS_LABEL, archetype, decodeScores, topAxes } from "@/lib/quiz/families";
import { flowerPetals } from "@/lib/quiz/flower";
import { scentIconDataUri } from "@/lib/quiz/scentIconMarkup";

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
const IVORY = "#F3EEE4";
const MIST = "#A7A29A";

/**
 * GET /api/scent-card?d=<ten scores>&f=square|story&u=<username>
 * The watermark is always on here; watermark-free styles come with Premium.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const scores = decodeScores(searchParams.get("d"));
  if (!scores) return new Response("Invalid scores", { status: 400 });
  const story = searchParams.get("f") === "story";
  const username = (searchParams.get("u") ?? "").replace(/[^a-zA-Z0-9_.]/g, "").slice(0, 20);

  const W = 1080;
  const H = story ? 1920 : 1080;
  const flowerSize = story ? 900 : 520;
  const petals = flowerPetals(scores, flowerSize);
  const top = topAxes(scores, 3);

  return new ImageResponse(
    (
      <div
        style={{
          width: W,
          height: H,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          padding: story ? "180px 80px 160px" : "70px 80px 60px",
          background: "radial-gradient(120% 70% at 50% 0%, #241d12 0%, #0B0B0E 60%)",
          color: IVORY,
          fontFamily: "Inter",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: story ? 26 : 20, letterSpacing: 8, color: GOLD, textTransform: "uppercase" }}>
            {username ? `${username} · Scent DNA` : "My Scent DNA"}
          </div>
          <div style={{ display: "flex", fontFamily: "Cormorant", fontStyle: "italic", fontSize: story ? 96 : 68, color: GOLD, marginTop: story ? 28 : 14 }}>
            {archetype(scores)}
          </div>
        </div>

        <svg width={flowerSize} height={flowerSize} viewBox={`0 0 ${flowerSize} ${flowerSize}`}>
          <circle cx={flowerSize / 2} cy={flowerSize / 2} r={flowerSize * 0.46} fill="none" stroke="rgba(201,169,110,0.25)" strokeWidth="2" />
          <circle cx={flowerSize / 2} cy={flowerSize / 2} r={flowerSize * 0.27} fill="none" stroke="rgba(201,169,110,0.14)" strokeWidth="2" />
          {petals.map((p) => (
            <path key={p.axis} d={p.d} fill={p.color} fillOpacity={0.6} stroke={p.color} strokeWidth={2} />
          ))}
          <circle cx={flowerSize / 2} cy={flowerSize / 2} r={6} fill={GOLD} />
        </svg>

        <div style={{ display: "flex", gap: story ? 28 : 22 }}>
          {top.map((a) => (
            <div
              key={a}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                border: "1.5px solid rgba(201,169,110,0.35)",
                borderRadius: 999,
                padding: story ? "14px 28px" : "10px 22px",
                fontSize: story ? 30 : 24,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
              <img src={scentIconDataUri(a)!} width={story ? 32 : 26} height={story ? 32 : 26} />
              <div style={{ display: "flex" }}>{`${AXIS_LABEL[a]} ${scores[a]}`}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14, color: MIST, fontSize: story ? 26 : 20, letterSpacing: 6, textTransform: "uppercase" }}>
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke={GOLD} strokeWidth="1.4">
            <path d="M3 17.5 4.5 7l4.6 4.2L12 4l2.9 7.2L19.5 7 21 17.5z" />
            <path d="M3.5 20h17" />
          </svg>
          <div style={{ display: "flex", fontFamily: "Cormorant", fontSize: story ? 40 : 32, letterSpacing: 2, textTransform: "none", color: IVORY }}>
            Scent Crown
          </div>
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
