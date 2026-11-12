import type { ReactNode } from "react";

/** Folded-away legend shown while a term is open; expands to the full Lines list. */
interface LinesCardProps {
  learnedCount: number;
  total: number;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export function LinesCard({ learnedCount, total, open, onToggle, children }: LinesCardProps) {
  return (
    <section className="lines-card" data-open={open} aria-label="Lines and progress">
      <button type="button" className="lines-card__toggle" aria-expanded={open} onClick={onToggle}>
        <span className="lines-card__title">Lines</span>
        <span className="lines-card__summary">
          {learnedCount} / {total}
          <span className="lines-card__unit"> learned</span>
        </span>
        <span aria-hidden="true">{open ? "▾" : "▸"}</span>
      </button>
      {open && <div className="lines-card__body">{children}</div>}
    </section>
  );
}
