"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTermBody } from "@/hooks/useTermBody";
import { curriculumPosition } from "@/lib/content/curriculumNavigation";
import type { PublishedTerm } from "@/lib/content/types";
import type { SheetState } from "@/lib/layout/chromeLayout";
import type { Track } from "@/lib/map/types";
import type { TrackProgress } from "@/lib/progress/trackProgress";
import { RoughUnderline } from "../sketch/RoughUnderline";
import { BuildThisCard } from "./BuildThisCard";
import { ConnectionChips } from "./ConnectionChips";
import { CurriculumNav } from "./CurriculumNav";
import { DefinitionBody } from "./DefinitionBody";
import { DifficultyBadge } from "./DifficultyBadge";
import { HeardInTheWild } from "./HeardInTheWild";
import { InterviewCard } from "./InterviewCard";
import { LearnedToggle } from "./LearnedToggle";
import { ListenButton } from "./ListenButton";
import { ShareActions } from "./ShareActions";
import { SheetHandle } from "./SheetHandle";
import { TrackBadges } from "./TrackBadges";

interface TermPanelProps {
  term: PublishedTerm;
  tracks: Track[];
  progressOf: (trackId: string) => TrackProgress | undefined;
  orderedSlugs: string[];
  learned: boolean;
  /** Narration URL, or null while the term has no recorded audio. */
  audioSrc: string | null;
  titleOf: (slug: string) => string;
  /** How far up the panel is where it is a bottom sheet. */
  sheet: SheetState;
  onSheetChange: (sheet: SheetState) => void;
  onToggleLearned: () => void;
  onSelect: (slug: string) => void;
  onClose: () => void;
  onExpand: () => void;
}

export function TermPanel(props: TermPanelProps) {
  const { term, tracks, progressOf, orderedSlugs, learned, audioSrc, titleOf, sheet, onSheetChange, onToggleLearned, onSelect, onClose, onExpand } = props;
  const [expanded, setExpanded] = useState(false);
  const position = curriculumPosition(orderedSlugs, term.slug);
  const body = useTermBody(term.slug, term.definitionHtml);
  const bodyId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);

  /** Opening a term (from search, a station or a link) moves focus to its title, so keyboard and screen-reader users land on what they chose. */
  useEffect(() => {
    if (document.activeElement === document.body || document.activeElement?.closest(".search, .panel, .station, .station-list")) {
      headingRef.current?.focus({ preventScroll: true });
    }
  }, []);

  const toggleExpanded = () => {
    if (!expanded) {
      onExpand();
      onSheetChange("expanded");
    }
    setExpanded(!expanded);
  };

  return (
    <aside className="panel" aria-labelledby={`${bodyId}-title`}>
      <SheetHandle sheet={sheet} onChange={onSheetChange} />
      <div className="panel__topline">
        <span className="panel__counter">
          {position.index + 1} / {position.total}
        </span>
        <DifficultyBadge difficulty={term.difficulty} />
        <button type="button" className="ink-button panel__close" onClick={onClose} aria-label="Close panel">
          ×
        </button>
      </div>
      <div className="panel__scroll">
        <h2 className="panel__title" id={`${bodyId}-title`} ref={headingRef} tabIndex={-1}>
          {term.title}
        </h2>
        <RoughUnderline seed={term.slug} className="panel__underline" />
        <TrackBadges tracks={tracks} progressOf={progressOf} />
        <p className="panel__description">{term.description}</p>
        <div className="panel__actions">
          <button type="button" className="read-more" aria-expanded={expanded} aria-controls={bodyId} onClick={toggleExpanded}>
            {expanded ? "Show less" : "Read more"}
          </button>
          <LearnedToggle learned={learned} onToggle={onToggleLearned} />
          <ListenButton src={audioSrc} />
        </div>
        <div id={bodyId} hidden={!expanded}>
          {expanded && body.kind === "ready" && <DefinitionBody html={body.html} onTermLink={onSelect} />}
          {expanded && body.kind === "loading" && <p className="definition definition--loading">Loading the full entry…</p>}
          {expanded && body.kind === "failed" && <p className="definition definition--loading">The full entry didn’t load. Check your connection and try again.</p>}
        </div>
        <ShareActions slug={term.slug} title={term.title} />
        <InterviewCard question={term.interview} answer={term.interviewAnswer} onReveal={onExpand} />
        {term.buildThis && <BuildThisCard card={term.buildThis} onOpen={onExpand} />}
        <HeardInTheWild quotes={term.quotes} />
        <ConnectionChips term={term} titleOf={titleOf} onSelect={onSelect} />
      </div>
      <CurriculumNav position={position} titleOf={titleOf} onSelect={onSelect} />
    </aside>
  );
}
