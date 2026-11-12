// Checks the constellation's chrome on every promised screen: nothing fixed
// overlaps anything else, nothing is off-screen, thumbs get 44px targets, a
// peeking sheet leaves most of a phone to the map, and narration is wired
// for every term.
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
const SHEET = { peekHeight: 176, expandedTop: 272, bandBottom: 158, buttonRow: 58 };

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
    return { boxes, view: { width: innerWidth, height: innerHeight } };
  }, CHROME);
}

function checkNoOverlap(screen, state, { boxes, view }) {
  const names = Object.keys(boxes);
  for (const [index, first] of names.entries()) {
    const a = boxes[first];
    if (a.left < 0 || a.top < 0 || a.right > view.width || a.bottom > view.height) fail(screen, state, `${first} runs off the screen ${describe(a)}`);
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

async function checkState(page, screen, state) {
  const measured = await measureChrome(page);
  checkNoOverlap(screen, state, measured);
  if (SCREENS[screen].kind !== "desktop") await checkTapTargets(page, screen, state);
  return measured;
}

function expectVisible(screen, state, boxes, names) {
  for (const name of names) if (!boxes[name]) fail(screen, state, `${name} is not showing`);
}

/** A peeking sheet leaves the map clearly more than half the screen, and the chrome sits where the camera's framing expects it. */
function checkPeek(screen, state, { boxes, view }) {
  const headerBottom = Math.max(boxes.brand.bottom, boxes.search.bottom);
  const map = boxes.panel.top - headerBottom;
  if (map <= view.height * 0.55) fail(screen, state, `only ${Math.round(map)}px of map (${Math.round((100 * map) / view.height)}% of the screen) above the peeking sheet`);
  if (Math.abs(view.height - boxes.panel.top - SHEET.peekHeight) > 1) fail(screen, state, `peek is ${view.height - boxes.panel.top}px tall, the framing expects ${SHEET.peekHeight}`);
  checkBandAndRow(screen, state, { boxes, view });
}

/** On a phone the band under the header and the row over the sheet hold all the map's buttons, which keeps them off the framed map. */
function checkBandAndRow(screen, state, { boxes }) {
  for (const name of ["Lines tab", "zoom", "tilt"]) {
    if (boxes[name] && boxes[name].bottom > SHEET.bandBottom) fail(screen, state, `${name} reaches below the band (${Math.round(boxes[name].bottom)} > ${SHEET.bandBottom}), over the framed map`);
  }
  for (const name of ["tour", "layouts"]) {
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
  await page.tap(".map3d__tilt");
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
  expectVisible(screen, "term", open.boxes, ["hint", "Lines tab", "tour", "layouts", "zoom", "panel"]);
  if (kind === "portrait") {
    checkPeek(screen, "term peek", open);
    await checkSheet(page, screen);
  }
  await checkLines(page, screen);
  for (const problem of problems) fail(screen, "term", problem);
  await context.close();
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
  if (SCREENS[screen].kind === "portrait") checkPeek(screen, "tour", touring);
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
  for (const check of [checkOverview, checkTerm, checkTour, checkSearch]) {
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
console.log(`\nNo overlapping chrome, nothing off-screen, tap targets ≥ ${MIN_TAP}px, and narration requested, on ${screens.length} screen(s).`);
