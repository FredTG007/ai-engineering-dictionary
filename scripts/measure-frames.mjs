// Counts the frames the constellation draws, and the draw calls in each, while
// the living sky idles and during a camera flight, on a desktop and on phone
// profiles. Under headless SwiftShader these are software-rendering numbers:
// they compare settings with each other and say nothing about real devices.
//
//   npm run build && node scripts/measure-frames.mjs
//
// Serves `out/` itself; set BASE to measure a running copy instead.

import { SCREENS, launchBrowser, startServer } from "./constellation-harness.mjs";

const IDLE_MS = 5000;
const FLIGHT_MS = 1600;
/** Reported to the page as a low-end phone's navigator. */
const LOW_END = { deviceMemory: 2, hardwareConcurrency: 2 };

const PROFILES = [
  { name: "desktop 1280×800, DPR 2", screen: "desktop-1280", deviceScaleFactor: 2 },
  { name: "iPhone 15, DPR 3", screen: "iphone15", deviceScaleFactor: 3 },
  { name: "iPhone SE, DPR 2", screen: "se", deviceScaleFactor: 2 },
  { name: "low-end phone (2 GB, 2 cores), Pixel 7 screen, DPR 2.6", screen: "pixel7", deviceScaleFactor: 2.625, navigator: LOW_END },
];

/** Counts frames (one clear per frame) and draw calls, with timestamps, by wrapping WebGL. */
function countFrames(navigatorOverrides) {
  for (const [key, value] of Object.entries(navigatorOverrides ?? {})) Object.defineProperty(Navigator.prototype, key, { get: () => value });
  const stats = { frames: [], draws: 0 };
  window.__frameStats = stats;
  for (const prototype of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
    const clear = prototype.clear;
    prototype.clear = function (mask) {
      if (mask & this.COLOR_BUFFER_BIT) stats.frames.push({ at: performance.now(), draws: stats.draws });
      return clear.call(this, mask);
    };
    for (const method of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) {
      const original = prototype[method];
      if (!original) continue;
      prototype[method] = function (...args) {
        stats.draws++;
        return original.apply(this, args);
      };
    }
  }
}

async function sample(page, milliseconds) {
  const start = await page.evaluate(() => ({ frames: window.__frameStats.frames.length, draws: window.__frameStats.draws }));
  await page.waitForTimeout(milliseconds);
  return page.evaluate(({ start, milliseconds }) => {
    const frames = window.__frameStats.frames.slice(start.frames);
    const gaps = frames.slice(1).map((frame, index) => frame.at - frames[index].at).sort((a, b) => a - b);
    const canvas = document.querySelector(".map3d__canvas canvas");
    return {
      fps: +((frames.length * 1000) / milliseconds).toFixed(1),
      medianGapMs: gaps.length ? +gaps[Math.floor(gaps.length / 2)].toFixed(1) : null,
      drawsPerFrame: frames.length ? Math.round((window.__frameStats.draws - start.draws) / frames.length) : 0,
      pixelRatio: +(canvas.width / canvas.clientWidth).toFixed(2),
    };
  }, { start, milliseconds });
}

/** Opens a fresh first-visit-done page on the profile's screen and samples the idle sky, a flight (zoom in, then Reset view) and the settle after it. */
async function measure(browser, base, profile) {
  const context = await browser.newContext({ deviceScaleFactor: profile.deviceScaleFactor, ...SCREENS[profile.screen].context });
  await context.addInitScript(countFrames, profile.navigator ?? null);
  await context.addInitScript(() => localStorage.setItem("aied:3d-intro", "seen"));
  const page = await context.newPage();
  await page.goto(`${base}/`);
  await page.waitForSelector(".map3d__canvas canvas", { timeout: 30000 });
  await page.waitForTimeout(4000);
  const idle = await sample(page, IDLE_MS);
  await page.locator("[aria-label='Zoom in']").click();
  await page.locator("[aria-label='Reset view']").click();
  const flight = await sample(page, FLIGHT_MS);
  const settled = await sample(page, 3000);
  await context.close();
  return { idle, flight, settled };
}

const server = await startServer();
const browser = await launchBrowser();
console.log("SwiftShader (software WebGL), headless Chromium: not real-device frame rates.\n");
for (const profile of PROFILES) {
  const measured = await measure(browser, server.base, profile);
  console.log(profile.name);
  for (const [phase, numbers] of Object.entries(measured)) console.log(`  ${phase.padEnd(8)} ${JSON.stringify(numbers)}`);
}
await browser.close();
await server.close();
