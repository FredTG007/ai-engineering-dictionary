/**
 * Renders the share cards (1200×630 PNG: one for the home page, one per term)
 * and the app icons with headless Chromium. Output is committed under public/.
 * Re-run after changing a term's title or description:
 *   npx tsx scripts/build-share-images.ts            # everything
 *   npx tsx scripts/build-share-images.ts rag evals  # just these terms
 * Set CHROME_PATH to use an installed Chrome instead of Playwright's own.
 * Fonts come from Google Fonts at render time (the site self-hosts the same faces).
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { SITE_AUTHOR, SITE_NAME, termImagePath } from "../lib/seo/siteMeta";
import { loadSiteData } from "../lib/siteData";

const PUBLIC_DIR = path.join(process.cwd(), "public");
const ICON_SVG = fs.readFileSync(path.join(process.cwd(), "app", "icon.svg"), "utf8");
const FONTS =
  "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400&family=Source+Serif+4:wght@400;600&display=block";

const esc = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The decorative subway lines across the card, in the tracks' colours. */
function linesSvg(colours: string[]): string {
  const paths = colours
    .slice(0, 5)
    .map((colour, i) => {
      const y = 70 + i * 26;
      return `<path d="M 760 ${y} H ${900 + i * 30} L ${980 + i * 30} ${y + 80} V 640" stroke="${colour}" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>`;
    })
    .join("");
  const stops = colours
    .slice(0, 5)
    .map((_, i) => `<circle cx="${980 + i * 30}" cy="${330 + i * 22}" r="11" fill="#fbf7ec" stroke="#2a2620" stroke-width="4"/>`)
    .join("");
  return `<svg class="lines" width="1200" height="630" viewBox="0 0 1200 630">${paths}${stops}</svg>`;
}

function page(body: string, lineColours: string[]): string {
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${FONTS}"><style>
  html,body{margin:0;width:1200px;height:630px;overflow:hidden}
  body{background:#f4eedf;color:#2a2620;font-family:"Source Serif 4",Georgia,serif;position:relative;
    background-image:linear-gradient(rgba(64,108,170,.13) 1px,transparent 1px);background-size:100% 34px}
  .margin{position:absolute;left:92px;top:0;bottom:0;width:2px;background:rgba(200,64,42,.38)}
  .lines{position:absolute;inset:0}
  .card{position:absolute;left:130px;top:72px;right:470px;bottom:70px;display:flex;flex-direction:column}
  .eyebrow{font-size:26px;font-style:italic;color:#6c6457;margin:0 0 18px}
  h1{font-family:Fraunces,Georgia,serif;font-weight:650;font-size:var(--size,84px);line-height:1.02;margin:0 0 22px;letter-spacing:-.01em}
  .desc{font-size:34px;line-height:1.3;margin:0;color:#2a2620}
  .foot{margin-top:auto;font-size:26px;color:#2a2620;display:flex;gap:14px;align-items:center}
  .foot b{font-family:Fraunces,Georgia,serif;font-weight:600}
  .badge{display:inline-block;padding:4px 14px;border-radius:999px;color:#fff;font-size:22px;margin-right:8px}
  .badges{margin:0 0 22px}
  </style></head><body><div class="margin"></div>${linesSvg(lineColours)}<div class="card">${body}</div></body></html>`;
}

function titleSize(title: string): number {
  if (title.length <= 12) return 88;
  if (title.length <= 18) return 70;
  if (title.length <= 28) return 58;
  return 50;
}

async function main(): Promise<void> {
  const only = new Set(process.argv.slice(2));
  const { terms, tracks } = loadSiteData();
  const colourOf = new Map(tracks.map((track) => [track.id, track.colour]));
  const nameOf = new Map(tracks.map((track) => [track.id, track.name]));
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const tab = await context.newPage();

  const shoot = async (html: string, target: string) => {
    await tab.setContent(html, { waitUntil: "networkidle" });
    await tab.evaluate(() => document.fonts.ready);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    await tab.screenshot({ path: target, type: "png" });
  };

  const allColours = tracks.map((track) => track.colour);
  if (only.size === 0) {
    await shoot(
      page(
        `<p class="eyebrow">${terms.length} terms · ${tracks.length} learning tracks</p>
         <h1 style="--size:74px">The AI Engineering<br>Dictionary</h1>
         <p class="desc">RAG, evals, agents, guardrails and serving in plain English, drawn as a subway map.</p>
         <p class="foot"><b>${esc(SITE_AUTHOR)}</b></p>`,
        allColours,
      ),
      path.join(PUBLIC_DIR, "og", "home.png"),
    );
    await renderIcons(context);
  }

  let count = 0;
  for (const term of terms) {
    if (only.size && !only.has(term.slug)) continue;
    const colours = term.trackIds.map((id) => colourOf.get(id) ?? "#2a2620");
    const badges = term.trackIds.map((id) => `<span class="badge" style="background:${colourOf.get(id)}">${esc(nameOf.get(id) ?? id)}</span>`).join("");
    await shoot(
      page(
        `<p class="eyebrow">${esc(SITE_NAME)}</p>
         <h1 style="--size:${titleSize(term.title)}px">${esc(term.title)}</h1>
         <p class="badges">${badges}</p>
         <p class="desc">${esc(term.description)}</p>
         <p class="foot"><b>${esc(SITE_AUTHOR)}</b></p>`,
        [...colours, ...allColours.filter((colour) => !colours.includes(colour))],
      ),
      path.join(PUBLIC_DIR, termImagePath(term.slug)),
    );
    count += 1;
  }
  await browser.close();
  console.log(`✓ wrote ${count} term cards${only.size ? "" : ", the home card and the icons"}`);
}

/** PNG icons from app/icon.svg: the iOS home-screen icon and the manifest's two sizes, plus 32 and 16 for favicon.ico. */
async function renderIcons(context: import("playwright").BrowserContext): Promise<void> {
  const tab = await context.newPage();
  for (const [name, size] of [["apple-touch-icon.png", 180], ["icon-192.png", 192], ["icon-512.png", 512], ["favicon-32.png", 32], ["favicon-16.png", 16]] as const) {
    await tab.setViewportSize({ width: size, height: size });
    // The home-screen icon is square and unrounded: iOS rounds it itself.
    const svg = name === "apple-touch-icon.png" ? ICON_SVG.replace('rx="10"', 'rx="0"') : ICON_SVG;
    await tab.setContent(`<html><body style="margin:0">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
    await tab.screenshot({ path: path.join(PUBLIC_DIR, name), omitBackground: true });
  }
  await tab.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
