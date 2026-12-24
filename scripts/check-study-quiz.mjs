// Checks the Study quiz and the completion card on a desktop and a phone, in
// every palette: a line can be quizzed, each answer gets feedback, the score
// adds up, the card is painted at 1200×630 in the line's colour, it downloads
// as a PNG, "Share on X" is a compose link (nothing is posted), and finishing
// a line's flashcards shows the card too. Also opens the 2D map, the 3D
// constellation and a term page and fails on any console error or warning.
//
//   npm run build && node scripts/check-study-quiz.mjs [screenshot-dir]
//
// Serves the fresh `out/` build itself; set BASE to check a running copy.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SCREENS, launchBrowser, startServer } from "./constellation-harness.mjs";

const SCREEN_NAMES = ["desktop-1280", "iphone15"];
const PALETTES = ["paper", "kraft", "night"];
const LINE = { id: "rag", name: "RAG", colour: [0x27, 0x63, 0xb0], stops: 23 };
const INTENT = "https://x.com/intent/post";
const SITE = "https://ai-engineering-dictionary.vercel.app";
/** Vercel serves this script on the deployed site only; here it is answered with an empty one. */
const ANALYTICS_SCRIPT = "**/_vercel/insights/script.js";
const NOISE = [/GPU stall due to ReadPixels/, /GL_CLOSE_PATH_NV/];
const shotDir = process.argv[2];

const failures = [];
const check = (label, ok, detail = "") => {
  if (!ok) failures.push(`${label}${detail ? `: ${detail}` : ""}`);
};

async function openPage(browser, base, screenName, path, storage = {}) {
  const context = await browser.newContext({ ...SCREENS[screenName].context, acceptDownloads: true });
  await context.addInitScript((entries) => {
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
  }, storage);
  const page = await context.newPage();
  const problems = [];
  const analyticsRequests = [];
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (!["error", "warning"].includes(message.type()) || NOISE.some((pattern) => pattern.test(message.text()))) return;
    problems.push(`${message.type()}: ${message.text()}`);
  });
  await page.route(ANALYTICS_SCRIPT, (route) => {
    analyticsRequests.push(route.request().url());
    return route.fulfill({ contentType: "text/javascript", body: "" });
  });
  await page.goto(new URL(path, base).href);
  return { page, context, problems, analyticsRequests };
}

/** What the card's canvas holds: its size, how many pixels carry the line's colour, and how many distinct colours it has. */
function inspectCanvas(page, colour) {
  return page.evaluate(async ([r, g, b]) => {
    await document.fonts.ready;
    const canvas = document.querySelector(".completion-card__canvas");
    const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
    const seen = new Set();
    let linePixels = 0;
    for (let i = 0; i < data.length; i += 4) {
      seen.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
      if (data[i] === r && data[i + 1] === g && data[i + 2] === b) linePixels += 1;
    }
    const box = canvas.getBoundingClientRect();
    const page = getComputedStyle(document.documentElement).getPropertyValue("--page").trim();
    const corner = `#${[data[4 * (canvas.width * 30 + 6)], data[4 * (canvas.width * 30 + 6) + 1], data[4 * (canvas.width * 30 + 6) + 2]].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
    return {
      width: canvas.width, height: canvas.height, linePixels, colours: seen.size, corner, page,
      label: canvas.getAttribute("aria-label"), role: canvas.getAttribute("role"),
      shown: { width: box.width, right: box.right, viewport: innerWidth },
      fonts: ["650 104px Fraunces", "400 40px SourceSerif4"].map((font) => document.fonts.check(font)),
    };
  }, colour);
}

async function checkCard(page, where, expectedLabel) {
  await page.waitForSelector(".completion-card__canvas");
  await page.waitForTimeout(400);
  const card = await inspectCanvas(page, LINE.colour);
  check(`${where} card size`, card.width === 1200 && card.height === 630, `${card.width}x${card.height}`);
  check(`${where} card line colour`, card.linePixels > 20000, `${card.linePixels} px of the line colour`);
  check(`${where} card has text`, card.colours > 200, `${card.colours} colours`);
  check(`${where} card uses the palette's page colour`, card.corner === card.page.toLowerCase(), `${card.corner} vs ${card.page}`);
  check(`${where} card fonts loaded`, card.fonts.every(Boolean));
  check(`${where} card is labelled`, card.role === "img" && card.label === expectedLabel, card.label);
  check(`${where} card fits the screen`, card.shown.right <= card.shown.viewport && card.shown.width > 250, JSON.stringify(card.shown));

  const share = await page.locator(".completion-card__share").evaluate((link) => ({ href: link.href, target: link.target, rel: link.rel, tag: link.tagName }));
  const intent = new URL(share.href);
  check(`${where} share is a compose link`, share.tag === "A" && `${intent.origin}${intent.pathname}` === INTENT && share.target === "_blank" && share.rel.includes("noopener"), share.href);
  check(`${where} share carries the site link`, intent.searchParams.get("url") === SITE, intent.searchParams.get("url"));
  check(`${where} share text`, /^Completed the RAG line on The AI Engineering Dictionary by @fredoseiadu \(.+\)\.$/.test(intent.searchParams.get("text")), intent.searchParams.get("text"));

  const [download] = await Promise.all([page.waitForEvent("download"), page.click('button:has-text("Download card (PNG)")')]);
  const png = readFileSync(await download.path());
  const isPng = png.subarray(1, 4).toString() === "PNG";
  check(`${where} download`, download.suggestedFilename() === "ai-engineering-dictionary-rag-line.png" && isPng && png.readUInt32BE(16) === 1200 && png.readUInt32BE(20) === 630 && png.length > 15000,
    `${download.suggestedFilename()} ${png.length} bytes`);
  return png;
}

async function takeQuiz(page, where) {
  await page.selectOption(".deck-controls select >> nth=0", LINE.id);
  await page.click('button:has-text("Quiz this line")');
  let expected = 0;
  for (let number = 1; number <= 5; number++) {
    await page.waitForSelector(`.quiz-question .flashcard__eyebrow:has-text("Question ${number} of 5")`);
    const options = page.locator(".quiz-option");
    check(`${where} q${number} options`, (await options.count()) === 4);
    const taps = await options.evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().height));
    check(`${where} q${number} tap targets`, taps.every((height) => height >= 44), taps.join(","));
    check(`${where} q${number} no feedback before answering`, (await page.locator(".quiz-question__feedback").innerText()).trim() === "");
    // Alternate between the first and last option, so the run has both right and wrong answers with any luck.
    await options.nth(number % 2 === 0 ? 3 : 0).click();
    const feedback = await page.locator(".quiz-question__feedback").innerText();
    const right = feedback.startsWith("Correct.");
    check(`${where} q${number} feedback`, right || feedback.startsWith("Not quite."), feedback);
    expected += right ? 1 : 0;
    const states = await options.evaluateAll((buttons) => buttons.map((button) => `${button.dataset.state}${button.disabled ? "" : "!enabled"}`));
    check(`${where} q${number} marks one right option and locks`, states.filter((state) => state === "right").length === 1 && states.filter((state) => state === "wrong").length === (right ? 0 : 1) && !states.join().includes("!enabled"), states.join(","));
    check(`${where} q${number} focus moves to continue`, await page.evaluate(() => document.activeElement?.classList.contains("quiz-question__next")));
    if (number === 3 && shotDir) await page.waitForTimeout(500);
    if (number === 3 && shotDir) await page.screenshot({ path: join(shotDir, `quiz-question-${where.replace(/\W+/g, "-")}.png`) });
    await page.keyboard.press("Enter");
  }
  const score = await page.locator(".line-quiz__score").innerText();
  check(`${where} score`, score === `${expected} / 5 on the RAG line`, `${score} (answered ${expected} right)`);
  check(`${where} score heading takes focus`, await page.evaluate(() => document.activeElement?.classList.contains("line-quiz__score")));
  return expected;
}

async function checkQuiz(browser, base, screenName, palette) {
  const where = `${screenName} ${palette} quiz`;
  const { page, context, problems, analyticsRequests } = await openPage(browser, base, screenName, "/?view=study", { "aied:palette": palette });
  await page.waitForSelector(".study__sheet");
  check(`${where} needs a line first`, await page.locator('button:has-text("Quiz this line")').isDisabled());
  const correct = await takeQuiz(page, where);
  const png = await checkCard(page, where, `Completed the RAG line on The AI Engineering Dictionary. ${correct} / 5 on the line quiz. @fredoseiadu, ai-engineering-dictionary.vercel.app.`);
  if (shotDir) {
    await page.screenshot({ path: join(shotDir, `quiz-result-${screenName}-${palette}.png`) });
    writeFileSync(join(shotDir, `card-quiz-${screenName}-${palette}.png`), png);
  }
  check(`${where} no horizontal scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.click('button:has-text("Quiz this line again")');
  await page.waitForSelector('.quiz-question .flashcard__eyebrow:has-text("Question 1 of 5")');
  await page.click('button:has-text("Back to flashcards")');
  await page.waitForSelector(".flashcard__flip");
  check(`${where} analytics script requested once`, analyticsRequests.length === 1, analyticsRequests.join(" "));
  check(`${where} console`, problems.length === 0, problems.join(" | "));
  await context.close();
}

/** Every card of the line already graded: Study should show the "line complete" card. */
async function checkStudyCompletion(browser, base, screenName) {
  const where = `${screenName} study completion`;
  const first = await openPage(browser, base, screenName, "/?view=study");
  await first.page.waitForSelector(".study__sheet");
  await first.page.selectOption(".deck-controls select >> nth=0", LINE.id);
  check(`${where} no card before the line is studied`, (await first.page.locator(".line-complete").count()) === 0);
  // Grade one card for real, to learn the stored shape, then fill in the rest of the line.
  await first.page.click(".flashcard__flip");
  await first.page.click('.grade-button[data-grade="good"]');
  const stored = await first.page.evaluate(() => {
    const key = Object.keys(localStorage).find((name) => name.includes("study"));
    return { key, value: localStorage.getItem(key) };
  });
  await first.context.close();
  const [, schedule] = Object.entries(JSON.parse(stored.value))[0];
  const tracks = readFileSync(new URL("../internal/Tracks.md", import.meta.url), "utf8");
  const slugs = [...tracks.split("## RAG")[1].split("## ")[0].matchAll(/^\d+\. (\S+)/gm)].map((match) => match[1]);
  const all = Object.fromEntries(slugs.flatMap((slug) => [[`${slug}:definition`, schedule], [`${slug}:interview`, schedule]]));
  const { page, context, problems } = await openPage(browser, base, screenName, "/?view=study", { [stored.key]: JSON.stringify(all) });
  await page.waitForSelector(".study__sheet");
  check(`${where} no card with all tracks chosen`, (await page.locator(".line-complete").count()) === 0);
  await page.selectOption(".deck-controls select >> nth=0", LINE.id);
  check(`${where} heading`, (await page.locator(".line-complete__title").innerText()) === "You have studied every card on the RAG line.");
  const png = await checkCard(page, where, `Completed the RAG line on The AI Engineering Dictionary. ${slugs.length} stops studied. @fredoseiadu, ai-engineering-dictionary.vercel.app.`);
  check(`${where} stop count`, slugs.length === LINE.stops, String(slugs.length));
  if (shotDir) {
    writeFileSync(join(shotDir, `card-study-${screenName}.png`), png);
    await page.locator(".line-complete").scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(shotDir, `study-complete-${screenName}.png`) });
  }
  check(`${where} console`, problems.length === 0, problems.join(" | "));
  await context.close();
}

/** The rest of the app still loads clean with analytics in the layout. */
async function checkRegressions(browser, base, screenName) {
  const pages = [
    { path: "/", ready: ".station", name: "2D map" },
    { path: "/?view=3d", ready: ".map3d__canvas canvas", name: "3D constellation" },
    { path: "/term/rag/", ready: ".panel", name: "term page" },
    { path: "/?view=study", ready: ".flashcard", name: "study" },
  ];
  for (const { path, ready, name } of pages) {
    const { page, context, problems, analyticsRequests } = await openPage(browser, base, screenName, path, { "aied:3d-intro": "seen" });
    await page.waitForSelector(ready, { timeout: 30000 });
    await page.waitForTimeout(2500);
    check(`${screenName} ${name} console`, problems.length === 0, problems.join(" | "));
    check(`${screenName} ${name} analytics script`, analyticsRequests.length === 1, `${analyticsRequests.length} requests`);
    await context.close();
  }
}

const server = await startServer();
const browser = await launchBrowser();
try {
  for (const screenName of SCREEN_NAMES) {
    for (const palette of PALETTES) await checkQuiz(browser, server.base, screenName, palette);
    await checkStudyCompletion(browser, server.base, screenName);
    await checkRegressions(browser, server.base, screenName);
  }
} finally {
  await browser.close();
  await server.close();
}

if (failures.length > 0) {
  console.error(`✖ ${failures.length} problem(s):\n${failures.map((failure) => `  - ${failure}`).join("\n")}`);
  process.exit(1);
}
console.log(`✓ study quiz, completion card and regressions clean on ${SCREEN_NAMES.join(", ")} in ${PALETTES.join(", ")}`);
