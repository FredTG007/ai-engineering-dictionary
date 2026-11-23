import type { ReactNode } from "react";

interface LinesCardProps {
  learnedCount: number;
  total: number;
  open: boolean;
  onToggle: () => void;
  /** Clear-progress control under the lines list. */
  progressActions?: ReactNode;
  children: ReactNode;
}

/** Folded-away legend shown while a term is open; expands to the full Lines list. */
export function LinesCard({ learnedCount, total, open, onToggle, progressActions, children }: LinesCardProps) {
  return (
    <section className="lines-card" data-open={open} aria-label="Lines and progress">
      <button type="button" className="lines-card__toggle" aria-expanded={open} aria-controls="lines-card-body" onClick={onToggle}>
        <span className="lines-card__title">Lines</span>
        <span className="lines-card__summary">
          {learnedCount} / {total}
          <span className="lines-card__unit"> learned</span>
        </span>
        <span aria-hidden="true">{open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <div className="lines-card__body" id="lines-card-body">
          {children}
          {progressActions}
        </div>
      )}
    </section>
  );
}
