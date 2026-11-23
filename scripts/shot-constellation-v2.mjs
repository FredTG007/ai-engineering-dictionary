// Official constellation-v2 screenshots, console log and a rough frame-rate sample.
//
//   npm run build && npx serve out -l 4180
//   BASE=http://localhost:4180 node scripts/shot-constellation-v2.mjs [overview selected tour trail fps]
//
// Playwright is not a dependency of this repo: set PLAYWRIGHT to a playwright(-core)
// entry point if `import("playwright")` cannot find one.

import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "screenshots", "constellation-v2");
const FALLBACK_PLAYWRIGHT = "/home/box/.bun/install/cache/playwright-core@1.64.1@@@1/index.mjs";
const { chromium } = await import("playwright").catch(() => import(process.env.PLAYWRIGHT ?? FALLBACK_PLAYWRIGHT));

const SIZES = {
  desktop: { viewport: { width: 1280, height: 800 } },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
};
const INTRO_SEEN = { "aied:3d-hint": "dismissed", "aied:3d-intro": "seen" };
const PROGRESS = {
  ...INTRO_SEEN,
  "aied:visited": JSON.stringify(["llm", "token", "tokenizer", "context-window", "embeddings", "rag", "chunking", "vector-database", "evals"]),
  "aied:learned": JSON.stringify(["llm", "token", "embeddings", "rag"]),
};
/** Headless Chromium draws WebGL in software; these are its performance notes, not faults. */
const EXPECTED_NOISE = [/GPU stall due to ReadPixels/, /GL_CLOSE_PATH_NV/];
const SETTLE_MS = 7000;

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const problems = [];

async function open(sizeName, { query = "", storage = INTRO_SEEN } = {}) {
  const context = await browser.newContext({ deviceScaleFactor: 1, ...SIZES[sizeName] });
  await context.addInitScript(
    (entries) => {
      for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
      // three.js clears once per render, so counting clears counts the frames the scene actually drew.
      window.__renders = 0;
      for (const gl of [WebGLRenderingContext, WebGL2RenderingContext]) {
        const clear = gl.prototype.clear;
        gl.prototype.clear = function (...args) {
          window.__renders++;
          return clear.apply(this, args);
        };
      }
    },
    storage,
  );
  const page = await context.newPage();
  const label = `${sizeName}${query}`;
  page.on("pageerror", (error) => problems.push(`${label} pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error" && message.type() !== "warning") return;
    if (EXPECTED_NOISE.some((pattern) => pattern.test(message.text()))) return;
    problems.push(`${label} ${message.type()}: ${message.text()}`);
  });
  await page.goto(`${BASE}/${query}`);
  await page.waitForSelector(".map3d__canvas canvas", { timeout: 30000 });
  return { page, context };
}

async function shoot(page, name) {
  const path = join(OUT, `${name}.png`);
  await page.screenshot({ path });
  console.log("saved", path);
}

const shots = {
  async overview(size) {
    const { page, context } = await open(size, { storage: PROGRESS });
    await page.waitForTimeout(SETTLE_MS);
    await shoot(page, `overview-${size}`);
    await checkTiltPrompt(page, size);
    await context.close();
  },

  async selected(size) {
    const { page, context } = await open(size, { query: "?term=rag", storage: PROGRESS });
    await page.waitForTimeout(SETTLE_MS);
    await shoot(page, `selected-${size}`);
    await context.close();
  },

  /** A fresh reader on the RAG tour, caught resting on Embeddings with its card open. */
  async tour(size) {
    const { page, context } = await open(size, { storage: { ...INTRO_SEEN, "aied:sound": "on" } });
    await page.waitForTimeout(3000);
    await page.click(".tour-bar__start");
    await page.click(".tour-bar__option:has-text('RAG')");
    await page.waitForFunction(() => new URL(location.href).searchParams.get("term") === "embeddings", null, { timeout: 60000 });
    await page.waitForTimeout(2500);
    await shoot(page, `tour-${size}`);
    await checkTourControls(page, size);
    await context.close();
  },

  /** The overview again, two steps closer, so the walked edges and glows read at a glance. */
  async trail(size) {
    const { page, context } = await open(size, { storage: PROGRESS });
    await page.waitForTimeout(4000);
    await zoomIn(page);
    await page.waitForTimeout(1500);
    await zoomIn(page);
    await page.waitForTimeout(4000);
    await shoot(page, `trail-${size}`);
    await context.close();
  },

  async fps(size) {
    const { page, context } = await open(size, { storage: PROGRESS });
    await page.waitForTimeout(5000);
    const living = await sampleFrames(page, 3000);
    await zoomIn(page);
    const flight = await sampleFrames(page, 2500);
    console.log(`fps ${size}: living overview ${living}, zoom flight ${flight}`);
    await context.close();
  },
};

/** Touch Chromium, like iOS, asks before handing out tilt, so phones are offered "Enable tilt"; any answer takes the button away. */
async function checkTiltPrompt(page, size) {
  const offer = await page.$(".map3d__tilt");
  if (!offer) return;
  await offer.click();
  await page.waitForTimeout(300);
  const gone = (await page.$(".map3d__tilt")) === null;
  console.log(`tilt ${size}: offered, gone after answering=${gone}`);
  if (!gone) problems.push(`${size} tilt button stayed after an answer`);
}

/** Clicked from script, so no hover or touch highlight is left on the button in the shot. */
function zoomIn(page) {
  return page.$eval("[aria-label='Zoom in']", (button) => button.click());
}

/** Pause, skip, leave: the tour must hand back the picker and leave the current term open. */
async function checkTourControls(page, size) {
  await page.click("[aria-label='Pause the tour']");
  await page.click("[aria-label='Next stop']");
  await page.waitForTimeout(3000);
  const paused = await page.$("[aria-label='Play the tour'], [aria-label='Play the tour again']");
  await page.click("[aria-label='Leave the tour']");
  await page.waitForTimeout(500);
  const term = new URL(page.url()).searchParams.get("term");
  const picker = await page.$(".tour-bar__start");
  const progress = await page.evaluate(() => ({ visited: localStorage.getItem("aied:visited"), learned: localStorage.getItem("aied:learned") }));
  console.log(`tour ${size}: paused=${paused !== null} term after exit=${term} picker back=${picker !== null}`, progress);
  if (!paused || !term || !picker) problems.push(`${size} tour controls did not behave`);
}

/** Over `ms`: animation frames the browser offered and frames the scene drew, per second. The canvas draws on demand, so the second is the one that matters. */
function sampleFrames(page, ms) {
  return page.evaluate(
    (duration) =>
      new Promise((resolve) => {
        let offered = 0;
        const drawnBefore = window.__renders;
        const start = performance.now();
        const perSecond = (count, now) => ((count * 1000) / (now - start)).toFixed(1);
        const tick = (now) => {
          offered++;
          if (now - start < duration) requestAnimationFrame(tick);
          else resolve(`raf ${perSecond(offered, now)}/s, drawn ${perSecond(window.__renders - drawnBefore, now)}/s`);
        };
        requestAnimationFrame(tick);
      }),
    ms,
  );
}

await mkdir(OUT, { recursive: true });
const wanted = process.argv.slice(2);
for (const name of wanted.length > 0 ? wanted : Object.keys(shots)) {
  for (const size of Object.keys(SIZES)) await shots[name](size);
}
await browser.close();
console.log(problems.length === 0 ? "console: nothing beyond SwiftShader performance notes" : `console:\n  ${problems.join("\n  ")}`);
