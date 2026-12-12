import { cacheLife, cacheTag } from "next/cache";
import { ImageResponse } from "next/og";
import SiteOpenGraphImage from "@/app/opengraph-image";
import { emblemDots } from "@/components/paper/emblem-dots";
import { logoUrl } from "@/lib/logos";
import { PUBLIC_STARTUPS_TAG, getListedDossier, startupTag } from "@/lib/public-data";
import { OG_IMAGE_SIZE } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import { STAGES, isSector, isSlug, sectorLabel, stageLabel } from "@/lib/startups";

// A listed startup's share image: its folder lying on the night sky, filed
// under the site's name on the tab. The cover carries the logo (or the
// halftone emblem) in its white tile, the name, the
// one-liner, the stage track and, when raising, the gold Raising label (the
// only gold). Anything else (unknown, unlisted, a failed read) gets the site's
// own image. The PNG is cached per slug and dropped whenever the founder
// changes their startup (lib/public-data.ts). next/og's bundled Geist sets the
// text; only the logo is fetched, from this project's Storage.

export const alt = `A startup's folder on ${SITE_NAME}: its name, pitch and stage.`;
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

const W = OG_IMAGE_SIZE.width;
const H = OG_IMAGE_SIZE.height;

// Paper and ink (tailwind.config.ts, app/globals.css; the day stock).
const C = {
  board: "#F8F7F4",
  back: "#E7E4DD",
  sheet: "#FFFFFF",
  rule: "#CFCBC2",
  ruleStrong: "#B2ADA2",
  ink: "#1C1B19",
  ink2: "#48453F",
  ink3: "#605B53",
  gold: "#D6AF4D",
};

const FOLDER_X = 72;
const FOLDER_W = W - FOLDER_X * 2;
const TAB_TOP = 52;
const TAB_H = 50;
const COVER_TOP = TAB_TOP + TAB_H + 22;
const PAD = 60;
const MARK = 124;
const SHOULDER = 14;

type OgStartup = {
  id: string;
  name: string;
  one_liner: string;
  stage: string | null;
  sectors: string[];
  raising: boolean | null;
  logo_path: string | null;
};

/** A stable pseudo-random number in [0, 1) for a grid cell, so the stars never move. */
function hash(i: number, j: number): number {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Sparse stars on the sky above and beside the folder. */
function stars() {
  const out: { x: number; y: number; r: number; o: number }[] = [];
  for (let j = 0; j < 6; j++) {
    for (let i = 0; i < 100; i++) {
      if (hash(i, j) < 0.93) continue;
      out.push({ x: i * 12 + 6, y: j * 12 + 4, r: 0.7 + hash(j, i), o: 0.25 + 0.45 * hash(i + 3, j + 7) });
    }
  }
  return out;
}

/** The emblem as SVG circles (components/paper/mark.tsx draws the same dots). */
function Emblem({ id, px }: { id: string; px: number }) {
  return (
    <svg width={px} height={px} viewBox="-4 -4 118 118">
      {emblemDots(id).dots.map((d, k) => (
        <circle
          key={k}
          cx={d.x}
          cy={d.y}
          r={d.r}
          fill={d.accent ? C.gold : C.ink}
          fillOpacity={d.accent ? 1 : 0.88}
        />
      ))}
    </svg>
  );
}

function Shoulder({ side }: { side: "left" | "right" }) {
  const points = side === "left" ? `0,${TAB_H} ${SHOULDER},0 ${SHOULDER},${TAB_H}` : `0,0 ${SHOULDER},${TAB_H} 0,${TAB_H}`;
  const edge = side === "left" ? { x1: 0.5, y1: TAB_H, x2: SHOULDER, y2: 0 } : { x1: 0, y1: 0, x2: SHOULDER - 0.5, y2: TAB_H };
  return (
    <svg width={SHOULDER} height={TAB_H} viewBox={`0 0 ${SHOULDER} ${TAB_H}`}>
      <polygon points={points} fill={C.back} />
      <line {...edge} stroke={C.ruleStrong} strokeWidth={1.5} />
    </svg>
  );
}

function nameSize(name: string) {
  const n = [...name].length;
  return n <= 18 ? 72 : n <= 30 ? 58 : n <= 48 ? 46 : 38;
}

function Card({ startup, logo }: { startup: OgStartup; logo: string | null }) {
  const level = STAGES.findIndex((s) => s.value === startup.stage);
  const stage = stageLabel(startup.stage);
  const sectors = startup.sectors.filter(isSector).map(sectorLabel).join(", ");
  const raising = startup.raising === true;
  const name = startup.name.trim() || "Untitled startup";
  const fontSize = nameSize(name);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: "linear-gradient(180deg, #04060b 0%, #0a0e1b 50%, #121729 100%)",
        fontFamily: "Geist",
      }}
    >
      <svg width={W} height={TAB_TOP + 20} viewBox={`0 0 ${W} ${TAB_TOP + 20}`} style={{ position: "absolute", top: 0, left: 0 }}>
        {stars().map((s, k) => (
          <circle key={k} cx={s.x} cy={s.y} r={s.r} fill="#efe6d2" fillOpacity={s.o} />
        ))}
      </svg>

      {/* The cut tab, filed under the site's name. */}
      <div style={{ position: "absolute", top: TAB_TOP, left: FOLDER_X + 28, height: TAB_H, display: "flex" }}>
        <Shoulder side="left" />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "0 18px 0 8px",
            background: C.back,
            borderTop: `1.5px solid ${C.ruleStrong}`,
            fontSize: 22,
            color: C.ink2,
            letterSpacing: -0.2,
          }}
        >
          <div style={{ width: 9, height: 9, borderRadius: 9, background: C.ink, display: "flex" }} />
          {SITE_NAME}
        </div>
        <Shoulder side="right" />
      </div>

      {/* The back panel and the sheet peeking out above the cover. */}
      <div
        style={{
          position: "absolute",
          top: TAB_TOP + TAB_H - 1,
          left: FOLDER_X,
          width: FOLDER_W,
          height: H,
          background: C.back,
          border: `1.5px solid ${C.ruleStrong}`,
          borderRadius: 4,
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: TAB_TOP + TAB_H + 8,
          left: FOLDER_X + 22,
          width: FOLDER_W - 44,
          height: H,
          background: C.sheet,
          border: `1px solid ${C.rule}`,
          transform: "rotate(-0.35deg)",
          display: "flex",
        }}
      />

      {/* The cover. It runs off the bottom edge, like a folder lying on a desk. */}
      <div
        style={{
          position: "absolute",
          top: COVER_TOP,
          left: FOLDER_X,
          width: FOLDER_W,
          height: H - COVER_TOP + 8,
          background: C.board,
          border: `1.5px solid ${C.rule}`,
          borderRadius: 4,
          overflow: "hidden",
          display: "flex",
        }}
      >
        {/* No wash here: Satori can't blur, so an enlarged logo would ghost behind the text. */}
        {raising && (
          <div
            style={{
              position: "absolute",
              top: PAD - 4,
              right: PAD,
              display: "flex",
              padding: "6px 14px",
              borderRadius: 3,
              background: C.gold,
              color: C.ink,
              fontSize: 24,
              letterSpacing: 0.2,
            }}
          >
            Raising
          </div>
        )}

        <div style={{ position: "absolute", top: PAD, left: PAD, right: PAD, display: "flex", gap: 40 }}>
          <div
            style={{
              width: MARK,
              height: MARK,
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: C.sheet,
              border: `1.5px solid ${C.rule}`,
              borderRadius: 3,
              boxShadow: "0 1px 2px rgba(28,27,25,0.08)",
            }}
          >
            {logo ? (
              <img src={logo} alt="" width={MARK - 34} height={MARK - 34} style={{ objectFit: "contain" }} />
            ) : (
              <Emblem id={startup.id} px={MARK - 8} />
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingRight: raising ? 150 : 0 }}>
            <div style={{ fontSize, lineHeight: 1.08, letterSpacing: fontSize > 50 ? -1.6 : -1, color: C.ink, display: "flex" }}>
              {name}
            </div>
            {startup.one_liner && (
              <div style={{ marginTop: 18, fontSize: 32, lineHeight: 1.36, color: C.ink2, display: "flex" }}>
                {startup.one_liner}
              </div>
            )}
          </div>
        </div>

        {(stage || sectors) && (
          <div
            style={{
              position: "absolute",
              left: PAD,
              right: PAD,
              bottom: 56,
              display: "flex",
              alignItems: "center",
              gap: 28,
              paddingTop: 22,
              borderTop: `1.5px solid ${C.rule}`,
            }}
          >
            {stage && (
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ display: "flex", gap: 6 }}>
                  {STAGES.map((s, i) => (
                    <div
                      key={s.value}
                      style={{
                        width: 40,
                        height: 10,
                        borderRadius: 2,
                        background: i <= level ? C.ink : "rgba(178,173,162,0.6)",
                        display: "flex",
                      }}
                    />
                  ))}
                </div>
                <div style={{ fontSize: 26, color: C.ink, display: "flex" }}>{stage}</div>
              </div>
            )}
            {sectors && <div style={{ fontSize: 22, color: C.ink3, display: "flex" }}>{sectors}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

async function renderPng(startup: OgStartup, logo: string | null): Promise<Uint8Array> {
  const response = new ImageResponse(<Card startup={startup} logo={logo} />, { ...size });
  return new Uint8Array(await response.arrayBuffer());
}

/** The PNG for a listed startup, or null (not listed, or the read failed). Cached per slug. */
async function startupOgPng(slug: string): Promise<Uint8Array | null> {
  "use cache";
  cacheTag(PUBLIC_STARTUPS_TAG, startupTag(slug));
  const result = await getListedDossier(slug);
  if (result.kind !== "found") {
    if (result.kind === "missing") cacheLife("minutes");
    else cacheLife("seconds");
    return null;
  }
  const { id, name, one_liner, stage, sectors, raising, logo_path } = result.startup;
  const startup: OgStartup = { id, name, one_liner, stage, sectors, raising, logo_path };
  const logo = logoUrl(logo_path);
  try {
    const png = await renderPng(startup, logo);
    cacheLife("hours");
    return png;
  } catch (error) {
    // Most likely the logo couldn't be fetched or decoded: draw the emblem instead, and try again soon.
    console.error("Share image: drawing with the logo failed:", error instanceof Error ? error.message : error);
    try {
      const png = await renderPng(startup, null);
      cacheLife("minutes");
      return png;
    } catch (fallbackError) {
      console.error("Share image: drawing failed:", fallbackError instanceof Error ? fallbackError.message : fallbackError);
      cacheLife("seconds");
      return null;
    }
  }
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const png = isSlug(slug) ? await startupOgPng(slug) : null;
  if (!png) return SiteOpenGraphImage();
  return new Response(new Blob([png as Uint8Array<ArrayBuffer>], { type: contentType }), {
    headers: {
      "Content-Type": contentType,
      // Shared caches may keep it an hour; the server-side copy is refreshed on every edit.
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
