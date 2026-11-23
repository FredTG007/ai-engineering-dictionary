import type { ReactNode } from "react";
import type { SheetState } from "@/lib/layout/chromeLayout";
import { RoughUnderline } from "../sketch/RoughUnderline";
import { SheetHandle } from "./SheetHandle";

interface WelcomeCardProps {
  termCount: number;
  trackCount: number;
  learnedCount: number;
  firstSlug: string;
  firstTitle: string;
  onStart: (slug: string) => void;
  /** How far up the card is where it is a bottom sheet. */
  sheet: SheetState;
  onSheetChange: (sheet: SheetState) => void;
  /** The Lines list, shown under the introduction. */
  lines: ReactNode;
  /** Clear-progress control under the lines list. */
  progressActions?: ReactNode;
  /** Shown above the introduction, e.g. when a link named a term that doesn't exist. */
  notice?: ReactNode;
  footer: ReactNode;
}

export function WelcomeCard({
  termCount,
  trackCount,
  learnedCount,
  firstSlug,
  firstTitle,
  onStart,
  sheet,
  onSheetChange,
  lines,
  progressActions,
  notice,
  footer,
}: WelcomeCardProps) {
  return (
    <aside className="panel panel--welcome" aria-label="Welcome">
      <SheetHandle sheet={sheet} onChange={onSheetChange} />
      <div className="panel__scroll">
        {notice}
        <p className="panel__eyebrow">
          {termCount} stations · {trackCount} lines
        </p>
        <h2 className="panel__title">Learn the vocabulary of shipping LLM systems.</h2>
        <RoughUnderline seed="welcome" className="panel__underline" />
        <p className="panel__description">
          Each coloured line is a learning track and each station is a term. Ringed stations are interchanges, where one
          idea belongs to several tracks. Drag to pan, scroll or pinch to zoom, click a station to read it, or press{" "}
          <kbd>/</kbd> to search.
        </p>
        <button type="button" className="read-more" onClick={() => onStart(firstSlug)}>
          Start with {firstTitle} →
        </button>
        <section className="panel-section">
          <h3 className="panel-section__title">
            Your lines · {learnedCount} / {termCount} learned
          </h3>
          {lines}
          {progressActions}
        </section>
        {footer}
      </div>
    </aside>
  );
}
