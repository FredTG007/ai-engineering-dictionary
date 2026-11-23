// Local constellation-v3 screenshots from the fresh `out/` build: desktop with
// the move hint showing (the Lines/hint overlap fix), and phones upright and
// on their side with the bottom sheet peeking, expanded and touring.
//
//   npm run build && node scripts/shot-constellation-v3.mjs [shot ...]
//
// Serves `out/` itself; set BASE to shoot a running copy instead.

import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { PROGRESS, REPO, SEEN_INTRO, SOUND_ON, launchBrowser, openApp, startServer } from "./constellation-harness.mjs";

const OUT = join(REPO, "screenshots", "constellation-v3");
const SETTLE_MS = 6000;
const SHEET_MS = 600;

const expandSheet = async (page) => {
  await page.tap(".sheet-handle");
  await page.waitForTimeout(SHEET_MS);
};

/** Starts the named track's tour and waits until it has opened its first stop. */
const runTour = (name) => async (page) => {
  await page.click(".tour-bar__start");
  await page.locator(".tour-bar__option", { has: page.locator(".tour-bar__option-name", { hasText: new RegExp(`^${name}$`) }) }).click();
  await page.waitForFunction(() => new URL(location.href).searchParams.has("term"), null, { timeout: 60000 });
  await page.waitForTimeout(3000);
};

/** None dismiss the move hint, so every shot also shows where it sits. */
const SHOTS = {
  "overview-desktop": { screen: "desktop-1280", storage: PROGRESS },
  "term-desktop": { screen: "desktop-1280", query: "?term=rag", storage: PROGRESS },
  "overview-iphone15": { screen: "iphone15", storage: PROGRESS },
  "term-peek-iphone15": { screen: "iphone15", query: "?term=rag", storage: PROGRESS },
  "term-expanded-iphone15": { screen: "iphone15", query: "?term=rag", storage: PROGRESS, action: expandSheet },
  "tour-iphone15": { screen: "iphone15", storage: { ...SEEN_INTRO, ...SOUND_ON }, action: runTour("RAG") },
  "overview-se": { screen: "se", storage: PROGRESS },
  "term-peek-se": { screen: "se", query: "?term=rag", storage: PROGRESS },
  "overview-pixel7": { screen: "pixel7", storage: PROGRESS },
  "term-peek-pixel7": { screen: "pixel7", query: "?term=rag", storage: PROGRESS },
  "landscape-iphone15": { screen: "iphone15-landscape", query: "?term=rag", storage: PROGRESS },
  "landscape-pixel7": { screen: "pixel7-landscape", storage: PROGRESS },
};

async function shoot(browser, base, name) {
  const { screen, query, storage, action } = SHOTS[name];
  const { page, context, problems } = await openApp(browser, base, screen, { query, storage, deviceScaleFactor: 2 });
  await page.waitForTimeout(SETTLE_MS);
  if (action) await action(page);
  await page.screenshot({ path: join(OUT, `${name}.png`) });
  await context.close();
  return problems.map((problem) => `${name}: ${problem}`);
}

const wanted = process.argv.slice(2);
const names = wanted.length > 0 ? wanted : Object.keys(SHOTS);
await mkdir(OUT, { recursive: true });
const server = await startServer();
const browser = await launchBrowser();
const problems = [];
for (const name of names) {
  problems.push(...(await shoot(browser, server.base, name)));
  console.log(`✓ ${name}`);
}
await browser.close();
await server.close();
if (problems.length > 0) {
  console.error(`\n${problems.length} page problem(s):\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
