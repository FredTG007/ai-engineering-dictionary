import { COMPLETION_CARD_SIZE, type CompletionCardText } from "@/lib/study/completionCard";

/** Colours of the active palette, read from the page so the card matches Paper, Kraft or Night. */
export interface CardColours {
  page: string;
  ink: string;
  inkSoft: string;
  line: string;
}

const DISPLAY = '"Fraunces", "Iowan Old Style", Georgia, serif';
const BODY = '"SourceSerif4", "Iowan Old Style", Georgia, serif';
const { width: WIDTH, height: HEIGHT } = COMPLETION_CARD_SIZE;
const MARGIN = 84;
const TRACK_Y = 452;
const LINE_LABEL_SIZES = { largest: 104, smallest: 56 };
/** The faces the card uses; loaded before drawing so the canvas never falls back to Georgia. */
export const CARD_FONTS = [`650 104px ${DISPLAY}`, `italic 400 44px ${DISPLAY}`, `400 40px ${BODY}`, `600 30px ${BODY}`];

/** Reads the palette's colours from the document's CSS variables. */
export function readCardColours(lineColour: string): CardColours {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return { page: read("--page", "#f4eedf"), ink: read("--ink", "#2a2620"), inkSoft: read("--ink-soft", "#6c6457"), line: lineColour };
}

/** Paints the 1200×630 completion card. */
export function drawCompletionCard(ctx: CanvasRenderingContext2D, text: CompletionCardText, colours: CardColours): void {
  ctx.fillStyle = colours.page;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawFrame(ctx, colours);
  drawHeading(ctx, text, colours);
  drawTrack(ctx, text.stations, colours);
  drawFooter(ctx, text, colours);
}

function drawFrame(ctx: CanvasRenderingContext2D, colours: CardColours): void {
  ctx.fillStyle = colours.line;
  ctx.fillRect(0, 0, WIDTH, 18);
  ctx.globalAlpha = 0.28;
  ctx.strokeStyle = colours.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 50, WIDTH - 72, HEIGHT - 86);
  ctx.globalAlpha = 1;
}

function drawHeading(ctx: CanvasRenderingContext2D, text: CompletionCardText, colours: CardColours): void {
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = colours.inkSoft;
  ctx.font = `600 30px ${BODY}`;
  ctx.letterSpacing = "3px";
  ctx.fillText(text.eyebrow.toUpperCase(), MARGIN, 128);
  ctx.letterSpacing = "0px";

  ctx.font = `italic 400 44px ${DISPLAY}`;
  ctx.fillText(text.lead, MARGIN, 204);

  ctx.fillStyle = colours.ink;
  const size = fitFontSize(ctx, text.lineLabel, WIDTH - 2 * MARGIN);
  ctx.font = `650 ${size}px ${DISPLAY}`;
  ctx.fillText(text.lineLabel, MARGIN, 318);

  ctx.fillStyle = colours.inkSoft;
  ctx.font = `400 40px ${BODY}`;
  ctx.fillText(text.detail, MARGIN, 388);
}

/** The largest size at which the line's name fits on one row. */
function fitFontSize(ctx: CanvasRenderingContext2D, label: string, maxWidth: number): number {
  for (let size = LINE_LABEL_SIZES.largest; size > LINE_LABEL_SIZES.smallest; size -= 4) {
    ctx.font = `650 ${size}px ${DISPLAY}`;
    if (ctx.measureText(label).width <= maxWidth) return size;
  }
  return LINE_LABEL_SIZES.smallest;
}

/** The line itself, with one station per quiz question or stop: filled when passed, hollow when missed. */
function drawTrack(ctx: CanvasRenderingContext2D, stations: boolean[], colours: CardColours): void {
  const left = MARGIN + 14;
  const right = WIDTH - MARGIN - 14;
  ctx.strokeStyle = colours.line;
  ctx.lineCap = "round";
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(left, TRACK_Y);
  ctx.lineTo(right, TRACK_Y);
  ctx.stroke();

  const radius = stations.length > 12 ? 11 : 17;
  const gap = stations.length > 1 ? (right - left) / (stations.length - 1) : 0;
  stations.forEach((passed, index) => {
    ctx.beginPath();
    ctx.arc(stations.length > 1 ? left + index * gap : (left + right) / 2, TRACK_Y, radius, 0, Math.PI * 2);
    ctx.fillStyle = passed ? colours.ink : colours.page;
    ctx.fill();
    ctx.lineWidth = radius > 12 ? 6 : 4;
    ctx.strokeStyle = passed ? colours.page : colours.ink;
    ctx.stroke();
  });
}

function drawFooter(ctx: CanvasRenderingContext2D, text: CompletionCardText, colours: CardColours): void {
  ctx.font = `600 30px ${BODY}`;
  ctx.fillStyle = colours.ink;
  ctx.textAlign = "left";
  ctx.fillText(text.handle, MARGIN, 548);
  ctx.textAlign = "right";
  ctx.fillStyle = colours.inkSoft;
  ctx.fillText(text.site, WIDTH - MARGIN, 548);
  ctx.textAlign = "left";
}
