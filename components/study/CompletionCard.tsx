"use client";

import { useEffect, useMemo, useRef } from "react";
import { COMPLETION_CARD_SIZE, completionCardText, completionFileName, completionShareUrl, type LineCompletion } from "@/lib/study/completionCard";
import { CARD_FONTS, drawCompletionCard, readCardColours } from "./drawCompletionCard";

/**
 * A 1200×630 card saying which line the reader finished, drawn on a canvas in
 * the active palette and the line's colour. It can be saved as a PNG; "Share
 * on X" only opens the composer with a draft, the reader decides whether to post.
 */
export function CompletionCard({ completion }: { completion: LineCompletion }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const text = useMemo(() => completionCardText(completion), [completion]);

  useEffect(() => {
    let current = true;
    const paint = () => {
      const ctx = canvasRef.current?.getContext("2d");
      if (current && ctx) drawCompletionCard(ctx, text, readCardColours(completion.lineColour));
    };
    paint();
    void Promise.all(CARD_FONTS.map((font) => document.fonts.load(font))).then(paint, paint);
    const paletteWatch = new MutationObserver(paint);
    paletteWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-palette"] });
    return () => {
      current = false;
      paletteWatch.disconnect();
    };
  }, [text, completion.lineColour]);

  const download = () => {
    canvasRef.current?.toBlob((blob) => {
      if (blob) saveBlob(blob, completionFileName(completion.lineName));
    }, "image/png");
  };

  return (
    <figure className="completion-card">
      <canvas ref={canvasRef} className="completion-card__canvas" width={COMPLETION_CARD_SIZE.width} height={COMPLETION_CARD_SIZE.height} role="img" aria-label={text.alt} />
      <figcaption className="completion-card__actions">
        <button type="button" className="chip" onClick={download}>
          Download card (PNG)
        </button>
        <a className="chip completion-card__share" href={completionShareUrl(completion)} target="_blank" rel="noopener noreferrer">
          Share on X
        </a>
        <span className="completion-card__note">X opens with a draft you can edit. Attach the downloaded card to include the image.</span>
      </figcaption>
    </figure>
  );
}

function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
