import { PRODUCTION_URL, SITE_NAME, X_HANDLE } from "../seo/siteMeta";

export const COMPLETION_CARD_SIZE = { width: 1200, height: 630 } as const;

/** What the reader finished: a five-question quiz on a line, or every flashcard of a line. */
export type CompletionResult = { kind: "quiz"; correct: number; total: number; marks: boolean[] } | { kind: "study"; stops: number };

export interface LineCompletion {
  lineName: string;
  /** The line's colour on the subway map, as #rrggbb. */
  lineColour: string;
  result: CompletionResult;
}

/** Everything the card says, so the canvas only has to place it. */
export interface CompletionCardText {
  eyebrow: string;
  lead: string;
  lineLabel: string;
  detail: string;
  /** One dot per quiz question (filled when right), or one filled dot per stop studied. */
  stations: boolean[];
  handle: string;
  site: string;
  /** The whole card as one sentence, for screen readers. */
  alt: string;
}

/** Pure: the words and station dots on a completion card. */
export function completionCardText({ lineName, result }: LineCompletion): CompletionCardText {
  const detail = completionDetail(result);
  const site = new URL(PRODUCTION_URL).host;
  return {
    eyebrow: SITE_NAME,
    lead: "Completed the",
    lineLabel: `${lineName} line`,
    detail,
    stations: result.kind === "quiz" ? result.marks : Array.from({ length: result.stops }, () => true),
    handle: X_HANDLE,
    site,
    alt: `Completed the ${lineName} line on ${SITE_NAME}. ${detail}. ${X_HANDLE}, ${site}.`,
  };
}

function completionDetail(result: CompletionResult): string {
  if (result.kind === "quiz") return `${result.correct} / ${result.total} on the line quiz`;
  return `${result.stops} ${result.stops === 1 ? "stop" : "stops"} studied`;
}

/** Pure: the short message prefilled in the X composer. The link travels separately, in the intent's `url`. */
export function completionShareText({ lineName, result }: LineCompletion): string {
  const outcome = result.kind === "quiz" ? `${result.correct}/${result.total} on the quiz` : `${result.stops} ${result.stops === 1 ? "stop" : "stops"}`;
  return `Completed the ${lineName} line on ${SITE_NAME} by ${X_HANDLE} (${outcome}).`;
}

/** Pure: an X compose link. It opens the composer for the reader to edit and send; nothing is posted for them. */
export function completionShareUrl(completion: LineCompletion): string {
  const params = new URLSearchParams({ text: completionShareText(completion), url: PRODUCTION_URL });
  return `https://x.com/intent/post?${params.toString()}`;
}

/** Pure: a file name for the downloaded card, e.g. "ai-engineering-dictionary-training-inference-line.png". */
export function completionFileName(lineName: string): string {
  const stem = lineName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `ai-engineering-dictionary-${stem}-line.png`;
}
