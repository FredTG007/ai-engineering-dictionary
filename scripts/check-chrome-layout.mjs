// Checks the constellation's chrome on every promised screen: nothing fixed
// overlaps anything else, nothing is off-screen, thumbs get 44px targets, a
// peeking sheet leaves most of a phone to the map and shows a term's full
// name, the move hint never covers the framed map, a phone's tour stop fills
// the map rather than leaving empty sky, chrome keeps inside an iPhone's
// safe area, Reset view leaves progress alone, and narration is wired for
// every term.
//
//   npm run build && node scripts/check-chrome-layout.mjs [screen ...]
//
// Serves the fresh `out/` build itself; set BASE to check a running copy.

import { PROGRESS, SCREENS, SEEN_INTRO, SOUND_ON, launchBrowser, openApp, startServer, startTour, termInAddress, waitForTerm } from "./constellation-harness.mjs";

/** Each is one piece of chrome; no two may touch. The header is listed by its parts, since the map shows between them. */
const CHROME = {
  brand: ".brand",
  search: ".search",
  "view toggles": ".view-toggles",
  palette: ".palette-switcher, .palette-cycle",
  sound: ".sound-toggle",
  "Lines tab": ".lines-card",
  "Lines list": ".lines-card__body",
  hint: ".move-hint",
  tour: ".tour-bar",
  layouts: ".format-switch",
  zoom: ".zoom-controls",
  tilt: ".map3d__tilt",
  panel: ".panel",
};
/** The Lines list is part of its tab; on a phone it hangs below it. */
const SAME_PIECE = [["Lines tab", "Lines list"]];
const MIN_GAP = 2;
const MIN_TAP = 44;
const SETTLE_MS = 2500;
const SHEET_MS = 500;
/** Mirrors lib/layout/chromeLayout.ts, so a stylesheet that drifts from it fails here. */
const SHEET = { peekHeight: 192, expandedTop: 158, bandBottom: 158, buttonRow: 58 };
/** The longest names in the dictionary, which a peek must show whole. */
const LONG_TITLES = {
  rag: "RAG (Retrieval-Augmented Generation)",
  dpo: "DPO (Direct Preference Optimization)",
  rlhf: "RLHF (Reinforcement Learning from Human Feedback)",
};
/** Safe-area insets of an iPhone 15 (status bar and Dynamic Island, home indicator), upright and on its side: the screens they are simulated on. */
const IPHONE_SAFE_AREA = {
  iphone15: { top: 47, right: 0, bottom: 34, left: 0 },
  "iphone15-landscape": { top: 0, right: 47, bottom: 21, left: 47 },
};
const NO_SAFE_AREA = { top: 0, right: 0, bottom: 0, left: 0 };
/** A third of the map under the band may not be (almost) empty sky: it must hold at least this share of the ink the map as a whole holds per pixel. */
const MIN_TOP_THIRD_INK = 0.35;

const failures = [];
const fail = (screen, state, message) => failures.push(`${screen} · ${state}: ${message}`);

/** The on-screen box of every visible piece of chrome. */
function measureChrome(page) {
  return page.evaluate((chrome) => {
    const boxes = {};
    for (const [name, selector] of Object.entries(chrome)) {
      for (const element of document.querySelectorAll(selector)) {
        const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
        if (width > 0 && height > 0) boxes[name] = { left, top, right, bottom };
      }
    }
    const canvas = document.querySelector(".map3d__canvas canvas");
    const origin = canvas?.getBoundingClientRect();
    const data = canvas?.dataset ?? {};
    const free = data.freeBottom ? { left: origin.left + +data.freeLeft, top: origin.top + +data.freeTop, right: origin.left + +data.freeRight, bottom: origin.top + +data.freeBottom } : null;
    return { boxes, free, view: { width: innerWidth, height: innerHeight } };
  }, CHROME);
}

function checkNoOverlap(screen, state, { boxes, view }, safe = NO_SAFE_AREA) {
  const names = Object.keys(boxes);
  for (const [index, first] of names.entries()) {
    const a = boxes[first];
    // A bottom sheet runs on under the home indicator; its words are checked separately.
    const bottomEdge = first === "panel" ? view.height : view.height - safe.bottom;
    if (a.left < safe.left - 0.5 || a.top < safe.top - 0.5 || a.right > view.width - safe.right + 0.5 || a.bottom > bottomEdge + 0.5) {
      fail(screen, state, `${first} ${describe(a)} runs off the screen or into the safe-area insets ${JSON.stringify(safe)}`);
    }
    for (const second of names.slice(index + 1)) {
      if (SAME_PIECE.some((pair) => pair.includes(first) && pair.includes(second))) continue;
      const b = boxes[second];
      const apart = a.right + MIN_GAP <= b.left || b.right + MIN_GAP <= a.left || a.bottom + MIN_GAP <= b.top || b.bottom + MIN_GAP <= a.top;
      if (!apart) fail(screen, state, `${first} ${describe(a)} overlaps ${second} ${describe(b)}`);
    }
  }
}

function describe({ left, top, right, bottom }) {
  return `[${Math.round(left)},${Math.round(top)} → ${Math.round(right)},${Math.round(bottom)}]`;
}

/** Every control a thumb might want, bar the screen-reader station list and links inside prose. */
async function checkTapTargets(page, screen, state) {
  const small = await page.evaluate((minimum) => {
    const controls = [...document.querySelectorAll(".app button, .app input, .app [role=option]")].filter((element) => !element.closest(".station-list"));
    return controls
      .map((element) => ({ element, box: element.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0 && box.height > 0 && (box.width < minimum - 0.5 || box.height < minimum - 0.5))
      .map(({ element, box }) => `${element.className || element.tagName} "${(element.getAttribute("aria-label") ?? element.textContent ?? "").trim().slice(0, 30)}" ${Math.round(box.width)}×${Math.round(box.height)}`);
  }, MIN_TAP);
  for (const control of small) fail(screen, state, `tap target under ${MIN_TAP}px: ${control}`);
}

async function checkState(page, screen, state, safe = NO_SAFE_AREA) {
  const measured = await measureChrome(page);
  checkNoOverlap(screen, state, measured, safe);
  checkHintClearOfMap(screen, state, measured);
  if (SCREENS[screen].kind !== "desktop") await checkTapTargets(page, screen, state);
  return measured;
}

/** The move hint may sit over the map only below the part the camera frames, wherever its words wrap to (a 1024-wide desktop puts it on a row of its own). */
function checkHintClearOfMap(screen, state, { boxes, free }) {
  if (!boxes.hint) return;
  if (!free) return fail(screen, state, "the canvas does not say what it frames");
  if (boxes.hint.top < free.bottom - 0.5) fail(screen, state, `the hint ${describe(boxes.hint)} covers the framed map, whose foot is at ${Math.round(free.bottom)}`);
}

function expectVisible(screen, state, boxes, names) {
  for (const name of names) if (!boxes[name]) fail(screen, state, `${name} is not showing`);
}

/** A peeking sheet leaves the map clearly more than half the screen, and the chrome sits where the camera's framing expects it. */
function checkPeek(screen, state, { boxes, view }, safe = NO_SAFE_AREA) {
  const headerBottom = Math.max(boxes.brand.bottom, boxes.search.bottom);
  const map = boxes.panel.top - headerBottom;
  if (map <= view.height * 0.55) fail(screen, state, `only ${Math.round(map)}px of map (${Math.round((100 * map) / view.height)}% of the screen) above the peeking sheet`);
  const peek = view.height - safe.bottom - boxes.panel.top;
  if (Math.abs(peek - SHEET.peekHeight) > 1) fail(screen, state, `peek is ${peek}px tall above the home indicator, the framing expects ${SHEET.peekHeight}`);
  checkBandAndRow(screen, state, { boxes, view }, safe);
}

/** On a phone the band under the header and the row over the sheet hold all the map's buttons, which keeps them off the framed map. */
function checkBandAndRow(screen, state, { boxes }, safe = NO_SAFE_AREA) {
  const bandBottom = SHEET.bandBottom + safe.top;
  for (const name of ["Lines tab", "zoom"]) {
    if (boxes[name] && boxes[name].bottom > bandBottom) fail(screen, state, `${name} reaches below the band (${Math.round(boxes[name].bottom)} > ${bandBottom}), over the framed map`);
  }
  for (const name of ["tour", "layouts", "tilt"]) {
    if (boxes[name] && boxes[name].top < boxes.panel.top - SHEET.buttonRow) fail(screen, state, `${name} reaches above the button row, over the framed map`);
  }
}

const settle = (page, ms = SETTLE_MS) => page.waitForTimeout(ms);

/** 1 and 6 and 7: a first visit. Hint showing, tilt offered then answered, zoom buttons working. */
async function checkOverview(browser, base, screen) {
  const { kind } = SCREENS[screen];
  const { page, context, problems } = await openApp(browser, base, screen);
  await settle(page, 4000);
  const first = await checkState(page, screen, "overview");
  expectVisible(screen, "overview", first.boxes, ["brand", "search", "view toggles", "palette", "sound", "hint", "tour", "layouts", "zoom", "panel"]);
  if (kind === "portrait") checkPeek(screen, "overview", first);
  if (kind !== "desktop") await checkTilt(page, screen, first);
  await checkZoom(page, screen);
  await checkState(page, screen, "overview, zoomed");
  for (const problem of problems) fail(screen, "overview", problem);
  await context.close();
}

/** Touch Chromium, like iOS, asks before handing out tilt. The offer keeps clear of the map and goes once answered. */
async function checkTilt(page, screen, { boxes }) {
  if (!boxes.tilt) return fail(screen, "tilt", "no tilt offer on a touch screen that asks permission");
  const offer = page.locator(".map3d__tilt:visible");
  const label = (await offer.textContent()).trim();
  if (label !== "Enable tilt") fail(screen, "tilt", `the offer reads “${label}”, not “Enable tilt”`);
  await offer.tap();
  await page.waitForTimeout(400);
  if (await page.$(".map3d__tilt")) fail(screen, "tilt", "the offer stayed after it was answered");
}

/** The camera draws on demand, so a zoom that works shows up as a change in the picture. */
async function checkZoom(page, screen) {
  const before = await page.locator(".map3d__canvas canvas").screenshot();
  await page.locator("[aria-label='Zoom in']").click();
  await page.locator("[aria-label='Zoom in']").click();
  await page.waitForTimeout(1500);
  const after = await page.locator(".map3d__canvas canvas").screenshot();
  if (before.equals(after)) fail(screen, "zoom", "zooming in did not change the picture");
  await page.locator("[aria-label='Reset view']").click();
  await page.waitForTimeout(1200);
}

/** 2 and 5: a term open with the hint still showing; the sheet in both states; the Lines list open and shut. */
async function checkTerm(browser, base, screen) {
  const { kind } = SCREENS[screen];
  const { page, context, problems } = await openApp(browser, base, screen, { query: "?term=rag", storage: PROGRESS });
  await settle(page);
  const open = await checkState(page, screen, "term");
  expectVisible(screen, "term", open.boxes, ["Lines tab", "tour", "layouts", "zoom", "panel"]);
  if (open.boxes.hint) fail(screen, "term", "the hint covers an open station");
  if (kind === "portrait") {
    checkPeek(screen, "term peek", open);
    await checkSheet(page, screen);
  }
  await checkLines(page, screen);
  await checkResetKeepsProgress(page, screen);
  for (const problem of problems) fail(screen, "term", problem);
  await context.close();
}

/** "Reset view" only moves the camera: the reader's visited and learned terms are exactly as they were. */
async function checkResetKeepsProgress(page, screen) {
  const progress = () => page.evaluate(() => ({ visited: localStorage.getItem("aied:visited"), learned: localStorage.getItem("aied:learned") }));
  const before = await progress();
  for (const [key, seeded] of [["visited", PROGRESS["aied:visited"]], ["learned", PROGRESS["aied:learned"]]]) {
    const missing = JSON.parse(seeded).filter((slug) => !JSON.parse(before[key] ?? "[]").includes(slug));
    if (missing.length > 0) fail(screen, "reset view", `seeded ${key} terms missing before the reset: ${missing.join(", ")}`);
  }
  await page.locator("[aria-label='Reset view']").click();
  await page.waitForTimeout(1500);
  const after = await progress();
  if (after.visited !== before.visited || after.learned !== before.learned) fail(screen, "reset view", `progress changed: ${JSON.stringify(before)} → ${JSON.stringify(after)}`);
}

/** Upright phones: the longest names show whole in a peek, on at most two lines, with Read more and Listen still in it. */
async function checkLongTitles(browser, base, screen) {
  if (SCREENS[screen].kind !== "portrait") return;
  for (const [slug, title] of Object.entries(LONG_TITLES)) {
    const state = `peek ${slug}`;
    const { page, context, problems } = await openApp(browser, base, screen, { query: `?term=${slug}`, storage: PROGRESS });
    await settle(page, 1500);
    const peek = await checkState(page, screen, state);
    checkPeek(screen, state, peek);
    const shown = await page.evaluate(() => {
      const title = document.querySelector(".panel__title");
      const style = getComputedStyle(title);
      const box = (selector) => document.querySelector(selector).getBoundingClientRect();
      return {
        text: title.textContent.trim(),
        lines: Math.round(title.getBoundingClientRect().height / parseFloat(style.lineHeight)),
        clipped: title.scrollWidth > title.clientWidth + 1 || title.scrollHeight > title.clientHeight + 1 || style.textOverflow === "ellipsis",
        title: box(".panel__title"),
        blurb: box(".panel__description"),
        actions: box(".panel__actions"),
        scroll: box(".panel__scroll"),
      };
    });
    if (shown.text !== title) fail(screen, state, `the title reads “${shown.text}”, not “${title}”`);
    if (shown.clipped) fail(screen, state, "the title is cut off");
    if (shown.lines > 2) fail(screen, state, `the title takes ${shown.lines} lines; a peek has room for two`);
    if (shown.title.bottom > shown.blurb.top + 1) fail(screen, state, "the title runs into the blurb");
    if (shown.actions.bottom > shown.scroll.bottom + 1) fail(screen, state, "Read more and Listen are pushed out of the peek");
    for (const problem of problems) fail(screen, state, problem);
    await context.close();
  }
}

async function checkSheet(page, screen) {
  await page.tap(".sheet-handle");
  await page.waitForTimeout(SHEET_MS);
  const expanded = await checkState(page, screen, "term expanded");
  if (Math.abs(expanded.boxes.panel.top - SHEET.expandedTop) > 1) fail(screen, "term expanded", `sheet top at ${expanded.boxes.panel.top}, the framing expects ${SHEET.expandedTop}`);
  checkBandAndRow(screen, "term expanded", expanded);
  await dragHandle(page, 200);
  await page.waitForTimeout(SHEET_MS);
  const folded = await checkState(page, screen, "term dragged back to peek");
  checkPeek(screen, "term dragged back to peek", folded);
  await dragHandle(page, -200);
  await page.waitForTimeout(SHEET_MS);
  const dragged = await measureChrome(page);
  if (Math.abs(dragged.boxes.panel.top - SHEET.expandedTop) > 1) fail(screen, "term dragged up", "dragging the handle up did not expand the sheet");
  await page.tap(".sheet-handle");
  await page.waitForTimeout(SHEET_MS);
}

/**
 * The framed map's top third is not left as empty sky: it holds a fair share
 * of the ink (lines, stations, names) that the framed map holds as a whole.
 * Ink is any pixel well away from the paper colour sampled at the top.
 */
async function checkSkyFilled(page, screen, state, free) {
  if (!free) return fail(screen, state, "the canvas does not say what it frames");
  const height = free.bottom - free.top;
  const whole = await inkShare(page, { x: free.left, y: free.top, width: free.right - free.left, height });
  const topThird = await inkShare(page, { x: free.left, y: free.top, width: free.right - free.left, height: height / 3 });
  if (topThird < whole * MIN_TOP_THIRD_INK) {
    fail(screen, state, `the top third of the framed map is mostly empty sky (${(100 * topThird).toFixed(1)}% ink against ${(100 * whole).toFixed(1)}% over the whole map)`);
  }
}

/** The share of pixels in a region of the page that differ clearly from the paper. */
async function inkShare(page, clip) {
  const png = await page.screenshot({ clip });
  return page.evaluate(async (data) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext("2d");
    context.drawImage(bitmap, 0, 0);
    const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
    const paper = getComputedStyle(document.body).backgroundColor.match(/\d+/g).map(Number);
    let ink = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      const distance = Math.abs(pixels[index] - paper[0]) + Math.abs(pixels[index + 1] - paper[1]) + Math.abs(pixels[index + 2] - paper[2]);
      if (distance > 60) ink++;
    }
    return ink / (pixels.length / 4);
  }, png.toString("base64"));
}

/** iPhone safe-area insets, simulated: every piece of chrome keeps clear of the notch, Dynamic Island and home indicator, at the overview, a term's peek and a tour. */
async function checkSafeArea(browser, base, screen) {
  const { kind } = SCREENS[screen];
  const safe = IPHONE_SAFE_AREA[screen];
  if (!safe) return;
  const { page, context, problems } = await openApp(browser, base, screen, { storage: { ...SEEN_INTRO, ...SOUND_ON }, safeArea: safe });
  await settle(page);
  const overview = await checkState(page, screen, "safe area, overview", safe);
  if (kind === "portrait") checkPeek(screen, "safe area, overview", overview, safe);
  await page.locator(".search__input").click();
  await page.keyboard.type("rag");
  await page.waitForSelector(".search__hit");
  await page.locator(".search__hit").first().click();
  await waitForTerm(page, "rag", 5000);
  await settle(page, 1500);
  const peek = await checkState(page, screen, "safe area, term", safe);
  if (kind === "portrait") {
    checkPeek(screen, "safe area, term", peek, safe);
    await checkWordsAboveHomeIndicator(page, screen, safe);
  }
  await page.locator("[aria-label='Close panel']").click();
  await startTour(page, "Foundations");
  await waitForTerm(page, "llm");
  await page.waitForTimeout(1500);
  const touring = await checkState(page, screen, "safe area, tour", safe);
  if (kind === "portrait") checkPeek(screen, "safe area, tour", touring, safe);
  for (const problem of problems) fail(screen, "safe area", problem);
  await context.close();
}

/** The sheet may run on under the home indicator, but its title, blurb and buttons keep above it. */
async function checkWordsAboveHomeIndicator(page, screen, safe) {
  const lowest = await page.evaluate(() => Math.max(...[".panel__title", ".panel__description", ".panel__actions"].map((selector) => document.querySelector(selector).getBoundingClientRect().bottom)));
  const limit = (await page.evaluate(() => innerHeight)) - safe.bottom;
  if (lowest > limit + 0.5) fail(screen, "safe area, term", `the peek's words reach ${Math.round(lowest)}, under the home indicator (from ${limit})`);
}

/** Drags the sheet's handle down (positive) or up with a real touch sequence. */
async function dragHandle(page, downPixels) {
  const box = await page.locator(".sheet-handle").boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const session = await page.context().newCDPSession(page);
  const touch = (type, atY) => session.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: atY }] });
  await touch("touchStart", y);
  for (let step = 1; step <= 8; step++) await touch("touchMove", y + (downPixels * step) / 8);
  await touch("touchEnd");
  await session.detach();
}

async function checkLines(page, screen) {
  await page.locator(".lines-card__toggle").click();
  await page.waitForTimeout(SHEET_MS);
  const unfolded = await checkState(page, screen, "Lines open");
  expectVisible(screen, "Lines open", unfolded.boxes, ["Lines list", "tour", "zoom", "panel"]);
  await page.locator(".track-list__name").first().click();
  await page.waitForTimeout(800);
  await page.locator(".track-list__name").first().click();
  await page.locator(".lines-card__toggle").click();
  await page.waitForTimeout(SHEET_MS);
  const folded = await checkState(page, screen, "Lines closed");
  if (folded.boxes["Lines list"]) fail(screen, "Lines closed", "the list is still showing");
}

/** 3: a tour of a line whose first stops used to be silent. It asks for their narration, keeps its controls clear, and hands back the picker. */
async function checkTour(browser, base, screen) {
  const { page, context, problems, requests } = await openApp(browser, base, screen, { storage: { ...SEEN_INTRO, ...SOUND_ON } });
  await settle(page);
  await startTour(page, "Foundations");
  await waitForTerm(page, "llm");
  await page.waitForTimeout(1500);
  const touring = await checkState(page, screen, "tour");
  expectVisible(screen, "tour", touring.boxes, ["tour", "zoom", "panel", "Lines tab"]);
  if (SCREENS[screen].kind === "portrait") {
    checkPeek(screen, "tour", touring);
    await checkSkyFilled(page, screen, "tour on llm", touring.free);
  }
  if (!requests.includes("/audio/llm.mp3")) fail(screen, "tour", "arriving at llm did not ask for /audio/llm.mp3");
  await page.locator("[aria-label='Pause the tour']").click();
  await page.locator("[aria-label='Next stop']").click();
  await page.waitForTimeout(3000);
  if (!(await page.$("[aria-label='Play the tour']"))) fail(screen, "tour", "the tour did not stay paused after a skip");
  await page.locator("[aria-label='Leave the tour']").click();
  await page.waitForTimeout(500);
  if (!termInAddress(page) || !(await page.$(".tour-bar__start"))) fail(screen, "tour", "leaving the tour did not keep the term open and bring the picker back");
  const learned = await page.evaluate(() => localStorage.getItem("aied:learned"));
  if (learned !== null) fail(screen, "tour", `a tour marked terms as learned: ${learned}`);
  for (const problem of problems) fail(screen, "tour", problem);
  await context.close();
}

/** 4: the search field shows its whole placeholder, takes a query, and its results open a term. Listen is live on a term that used to be silent. */
async function checkSearch(browser, base, screen) {
  const { page, context, problems, requests } = await openApp(browser, base, screen, { storage: SEEN_INTRO });
  await settle(page, 1500);
  const clipped = await page.evaluate(() => {
    const input = document.querySelector(".search__input");
    const style = getComputedStyle(input);
    const ruler = document.createElement("canvas").getContext("2d");
    ruler.font = `italic ${style.fontSize} ${style.fontFamily}`;
    const room = input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const needed = ruler.measureText(input.placeholder.trimEnd()).width;
    return needed > room ? `placeholder needs ${Math.round(needed)}px, the field has ${Math.round(room)}px` : null;
  });
  if (clipped) fail(screen, "search", clipped);
  await page.locator(".search__input").click();
  await page.keyboard.type("chunk");
  await page.waitForSelector(".search__hit");
  const results = await page.evaluate(() => {
    const { left, right, bottom, width } = document.querySelector(".search__results").getBoundingClientRect();
    return { left, right, bottom, width, view: { width: innerWidth, height: innerHeight } };
  });
  if (results.left < 0 || results.right > results.view.width || results.bottom > results.view.height) fail(screen, "search", "the results run off the screen");
  if (results.width < 260) fail(screen, "search", `the results are only ${Math.round(results.width)}px wide`);
  if (SCREENS[screen].kind !== "desktop") await checkTapTargets(page, screen, "search results");
  await page.locator(".search__hit").first().click();
  await waitForTerm(page, "chunking", 5000).catch(() => fail(screen, "search", "picking the first result for “chunk” did not open Chunking"));
  await page.waitForTimeout(600);
  const listen = page.locator(".listen-button");
  if (await listen.isDisabled()) fail(screen, "listen", "Listen is disabled on chunking");
  await listen.click();
  await page.waitForTimeout(1200);
  if (!requests.includes("/audio/chunking.mp3")) fail(screen, "listen", "Listen did not ask for /audio/chunking.mp3");
  const label = (await listen.textContent()).trim();
  if (label !== "Pause") fail(screen, "listen", `after pressing Listen the button reads “${label}”, not “Pause”`);
  await listen.click();
  for (const problem of problems) fail(screen, "search", problem);
  await context.close();
}

const wanted = process.argv.slice(2);
const screens = wanted.length > 0 ? wanted : Object.keys(SCREENS);
const server = await startServer();
const browser = await launchBrowser();
for (const screen of screens) {
  const before = failures.length;
  for (const check of [checkOverview, checkTerm, checkLongTitles, checkTour, checkSearch, checkSafeArea]) {
    await check(browser, server.base, screen).catch((error) => fail(screen, check.name, `threw ${error.message.split("\n")[0]}`));
  }
  console.log(`${failures.length === before ? "✓" : "✗"} ${screen}`);
}
await browser.close();
await server.close();
if (failures.length > 0) {
  console.error(`\n${failures.length} problem(s):\n  ${failures.join("\n  ")}`);
  process.exit(1);
}
console.log(`\nNo overlapping chrome, nothing off-screen or in the safe-area insets, tap targets ≥ ${MIN_TAP}px, full titles in peek, the hint clear of the framed map, a filled sky on tour, progress kept by Reset view, and narration requested, on ${screens.length} screen(s).`);
