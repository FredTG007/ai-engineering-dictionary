// Shared by the constellation layout check and screenshot scripts: a static
// server for the fresh `out/` build, software-WebGL Chromium, and the screens
// the layout is promised to work on.
//
// Playwright is not a dependency of this repo: set PLAYWRIGHT to a
// playwright(-core) entry point if `import("playwright")` cannot find one.

import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

export const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(REPO, "out");
const FALLBACK_PLAYWRIGHT = "/home/box/.bun/install/cache/playwright-core@1.64.1@@@1/index.mjs";
const { chromium, devices } = await import("playwright").catch(() => import(process.env.PLAYWRIGHT ?? FALLBACK_PLAYWRIGHT));

const SOFTWARE_WEBGL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
/** Headless Chromium draws WebGL in software; these are its performance notes, not faults. */
const EXPECTED_NOISE = [/GPU stall due to ReadPixels/, /GL_CLOSE_PATH_NV/];
/** Vercel serves the Web Analytics script itself on the deployed site; a local copy of `out/` answers with an empty one so it is not a missing file. */
const VERCEL_ANALYTICS_SCRIPT = "/_vercel/insights/script.js";
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".mp3": "audio/mpeg", ".svg": "image/svg+xml", ".woff": "font/woff", ".woff2": "font/woff2", ".png": "image/png", ".txt": "text/plain" };

const phone = (descriptor, width, height) => ({ viewport: { width, height }, userAgent: devices[descriptor].userAgent, isMobile: true, hasTouch: true });

/** Every screen the layout is checked on. `kind` says which promises apply. */
export const SCREENS = {
  "desktop-1280": { kind: "desktop", context: { viewport: { width: 1280, height: 800 } } },
  "desktop-1440": { kind: "desktop", context: { viewport: { width: 1440, height: 900 } } },
  "desktop-1024": { kind: "desktop", context: { viewport: { width: 1024, height: 768 } } },
  iphone15: { kind: "portrait", context: phone("iPhone 15", 393, 852) },
  se: { kind: "portrait", context: phone("iPhone SE", 375, 667) },
  pixel7: { kind: "portrait", context: phone("Pixel 7", 412, 915) },
  "iphone15-landscape": { kind: "landscape", context: phone("iPhone 15", 852, 393) },
  "pixel7-landscape": { kind: "landscape", context: phone("Pixel 7", 915, 412) },
};

export const SEEN_INTRO = { "aied:3d-intro": "seen" };
/** A reader part-way through: enough visited and learned terms for a visible trail. */
export const PROGRESS = {
  ...SEEN_INTRO,
  "aied:visited": JSON.stringify(["llm", "token", "tokenizer", "context-window", "embeddings", "rag", "chunking", "vector-database", "evals"]),
  "aied:learned": JSON.stringify(["llm", "token", "embeddings", "rag"]),
};
export const SOUND_ON = { "aied:sound": "on" };

/** Serves `out/` on a free port, unless BASE already points at a running copy. */
export async function startServer() {
  if (process.env.BASE) return { base: process.env.BASE, close: async () => {} };
  if (!existsSync(join(OUT_DIR, "index.html"))) throw new Error("out/index.html is missing: run `npm run build` first");
  const server = createServer((request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url, "http://localhost").pathname));
    if (path === VERCEL_ANALYTICS_SCRIPT) {
      response.writeHead(200, { "content-type": "text/javascript", "content-length": 0 }).end();
      return;
    }
    const file = join(OUT_DIR, path.endsWith("/") ? join(path, "index.html") : path);
    if (!file.startsWith(OUT_DIR) || !existsSync(file) || !statSync(file).isFile()) {
      response.writeHead(404).end("not found");
      return;
    }
    response.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream", "content-length": statSync(file).size });
    createReadStream(file).pipe(response);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((resolve) => server.close(resolve)) };
}

export function launchBrowser() {
  return chromium.launch({ executablePath: process.env.CHROME_PATH, args: SOFTWARE_WEBGL });
}

/**
 * Makes the page report safe-area insets, as an iPhone's notch, Dynamic
 * Island and home indicator do, through `env(safe-area-inset-*)`. Uses
 * Chromium's own override where it has one; otherwise sets the custom
 * properties the stylesheet reads env() into.
 */
async function simulateSafeArea(context, page, insets) {
  const session = await context.newCDPSession(page);
  const supported = await session.send("Emulation.setSafeAreaInsetsOverride", { insets }).then(() => true, () => false);
  if (supported) return;
  await context.addInitScript(({ top, right, bottom, left }) => {
    const style = document.createElement("style");
    style.textContent = `:root { --safe-top: ${top}px !important; --safe-right: ${right}px !important; --safe-bottom: ${bottom}px !important; --safe-left: ${left}px !important; }`;
    document.addEventListener("DOMContentLoaded", () => document.head.append(style));
  }, insets);
}

/**
 * Opens the app on one screen with `storage` already in localStorage, and
 * waits for the 3D canvas. `safeArea` simulates an iPhone's insets.
 * `problems` collects page errors and console errors or warnings;
 * `requests` every URL path the page asked for.
 */
export async function openApp(browser, base, screenName, { query = "", storage = {}, deviceScaleFactor = 1, safeArea = null } = {}) {
  const context = await browser.newContext({ deviceScaleFactor, ...SCREENS[screenName].context });
  await context.addInitScript((entries) => {
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
  }, storage);
  const page = await context.newPage();
  if (safeArea) await simulateSafeArea(context, page, safeArea);
  const problems = [];
  const requests = [];
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error" && message.type() !== "warning") return;
    if (EXPECTED_NOISE.some((pattern) => pattern.test(message.text()))) return;
    problems.push(`${message.type()}: ${message.text()}`);
  });
  page.on("request", (request) => requests.push(new URL(request.url()).pathname));
  const url = new URL(query || "/", base);
  url.searchParams.set("view", "3d");
  await page.goto(url.href);
  await page.waitForSelector(".map3d__canvas canvas", { timeout: 30000 });
  return { page, context, problems, requests };
}

/** Starts a fly-through tour by its name in the picker. */
export async function startTour(page, name) {
  await page.click(".tour-bar__start");
  await page.click(`.tour-bar__option:has-text("${name}")`);
}

export function termInAddress(page) {
  const url = new URL(page.url());
  return /^\/term\/([^/]+)/.exec(url.pathname)?.[1] ?? url.searchParams.get("term");
}

export function waitForTerm(page, slug, timeout = 60000) {
  return page.waitForFunction((wanted) => (location.pathname === `/term/${wanted}/` || new URL(location.href).searchParams.get("term") === wanted), slug, { timeout });
}
