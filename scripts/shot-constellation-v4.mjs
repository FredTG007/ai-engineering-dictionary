// Local constellation-v4 screenshots from the fresh `out/` build: long titles
// whole in a phone's peek, the hint clear of the map on a 1024-wide desktop, a
// phone's tour stop filling the map, and the layout inside an iPhone's
// simulated safe area.
//
//   npm run build && node scripts/shot-constellation-v4.mjs [shot ...]
//
// Serves `out/` itself; set BASE to shoot a running copy (a preview URL) instead.

import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { PROGRESS, REPO, SEEN_INTRO, SOUND_ON, launchBrowser, openApp, startServer, startTour, waitForTerm } from "./constellation-harness.mjs";

const OUT = join(REPO, "screenshots", "constellation-v4");
const SETTLE_MS = 6000;
const IPHONE_PORTRAIT_INSETS = { top: 47, right: 0, bottom: 34, left: 0 };
const IPHONE_LANDSCAPE_INSETS = { top: 0, right: 47, bottom: 21, left: 47 };

/** Starts a track's tour and waits until it has landed on its first stop. */
const runTour = (name, firstStop) => async (page) => {
  await startTour(page, name);
  await waitForTerm(page, firstStop);
  await page.waitForTimeout(3000);
};

/** None dismiss the move hint, so every shot also shows where it sits. */
const SHOTS = {
  "overview-desktop": { screen: "desktop-1280", storage: PROGRESS },
  "desktop-1024": { screen: "desktop-1024", query: "?term=rag", storage: PROGRESS },
  "overview-iphone15": { screen: "iphone15", storage: PROGRESS },
  "term-peek-rag-iphone15": { screen: "iphone15", query: "?term=rag", storage: PROGRESS },
  "term-peek-rlhf-iphone15": { screen: "iphone15", query: "?term=rlhf", storage: PROGRESS },
  "tour-iphone15": { screen: "iphone15", storage: { ...SEEN_INTRO, ...SOUND_ON }, action: runTour("Foundations", "llm") },
  "tour-rag-iphone15": { screen: "iphone15", storage: { ...SEEN_INTRO, ...SOUND_ON }, action: runTour("RAG", "context-window") },
  "overview-se": { screen: "se", storage: PROGRESS },
  "term-peek-se": { screen: "se", query: "?term=rlhf", storage: PROGRESS },
  "safe-area-iphone15": { screen: "iphone15", query: "?term=dpo", storage: PROGRESS, safeArea: IPHONE_PORTRAIT_INSETS },
  "safe-area-landscape-iphone15": { screen: "iphone15-landscape", query: "?term=rag", storage: PROGRESS, safeArea: IPHONE_LANDSCAPE_INSETS },
};

async function shoot(browser, base, name) {
  const { screen, query, storage, safeArea, action } = SHOTS[name];
  const { page, context, problems } = await openApp(browser, base, screen, { query, storage, safeArea, deviceScaleFactor: 2 });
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
