"use client";

import { useCallback, useMemo, useState } from "react";
import { useStudySchedules } from "@/hooks/useStudySchedules";
import type { PublishedTerm } from "@/lib/content/types";
import type { Track } from "@/lib/map/types";
import { buildStudyCards, filterCards, type DeckFilter } from "@/lib/study/cards";
import type { LineCompletion } from "@/lib/study/completionCard";
import { buildLineQuiz, type LineQuiz } from "@/lib/study/quiz";
import type { Grade } from "@/lib/study/sm2";
import { deckStats, nextDueAt, studyQueue, type DeckStats } from "@/lib/study/studyQueue";
import { DeckControls } from "./DeckControls";
import { DeckStatsBar } from "./DeckStatsBar";
import { CompletionCard } from "./CompletionCard";
import { ExportButtons } from "./ExportButtons";
import { LineQuizPanel } from "./LineQuizPanel";
import { StudySession } from "./StudySession";

interface StudyViewProps {
  terms: PublishedTerm[];
  tracks: Track[];
  onOpenTerm: (slug: string) => void;
}

/** Flashcards for every term and interview question, scheduled with SM-2. */
export function StudyView({ terms, tracks, onOpenTerm }: StudyViewProps) {
  const allCards = useMemo(() => buildStudyCards(terms), [terms]);
  const cardIds = useMemo(() => new Set(allCards.map((card) => card.id)), [allCards]);
  const isKnownCard = useCallback((id: string) => cardIds.has(id), [cardIds]);
  const trackNameOf = useCallback((id: string) => tracks.find((track) => track.id === id)?.name ?? id, [tracks]);

  const { schedules, grade } = useStudySchedules(isKnownCard);
  const [filter, setFilter] = useState<DeckFilter>({ trackId: null, kind: "all" });
  const [now, setNow] = useState(() => Date.now());
  /** The quiz being taken, if any. `round` remounts the panel when the reader asks for another five. */
  const [quiz, setQuiz] = useState<{ questions: LineQuiz; round: number } | null>(null);
  const track = useMemo(() => tracks.find((candidate) => candidate.id === filter.trackId) ?? null, [tracks, filter.trackId]);

  const cards = useMemo(() => filterCards(allCards, filter), [allCards, filter]);
  const queue = useMemo(() => studyQueue(cards, schedules, now), [cards, schedules, now]);
  const stats = useMemo(() => deckStats(cards, schedules, now), [cards, schedules, now]);

  const gradeCard = useCallback(
    (cardId: string, answer: Grade) => {
      grade(cardId, answer);
      setNow(Date.now());
    },
    [grade],
  );
  const changeFilter = useCallback((next: DeckFilter) => {
    setFilter(next);
    setQuiz(null);
    setNow(Date.now());
  }, []);
  const startQuiz = useCallback(() => {
    if (track) setQuiz((current) => ({ questions: buildLineQuiz(track, terms, Math.random), round: (current?.round ?? 0) + 1 }));
  }, [track, terms]);
  const closeQuiz = useCallback(() => setQuiz(null), []);
  const studied = useMemo(() => (track ? lineStudied(track, stats) : null), [track, stats]);

  return (
    <section className="study" aria-label="Study flashcards">
      <div className="study__sheet">
        <header className="study__header">
          <h2 className="study__title">Study</h2>
          <DeckControls tracks={tracks} filter={filter} onChange={changeFilter} />
        </header>
        {quiz && track ? (
          <LineQuizPanel key={quiz.round} quiz={quiz.questions} track={track} onRetake={startQuiz} onClose={closeQuiz} />
        ) : (
          <>
            <DeckStatsBar stats={stats} seed={`study-${filter.trackId ?? "all"}-${filter.kind}`} />
            <QuizLauncher track={track} onStart={startQuiz} />
            <StudySession
              key={`${filter.trackId}-${filter.kind}`}
              card={queue[0]}
              schedules={schedules}
              now={now}
              nextDue={nextDueAt(cards, schedules)}
              onGrade={gradeCard}
              onOpenTerm={onOpenTerm}
            />
            {studied && (
              <section className="line-complete" aria-label={`${studied.lineName} line complete`}>
                <h3 className="line-complete__title">You have studied every card on the {studied.lineName} line.</h3>
                <CompletionCard completion={studied} />
              </section>
            )}
          </>
        )}
        <ExportButtons cards={cards} trackNameOf={trackNameOf} fileStem={exportFileStem(filter, trackNameOf)} />
      </div>
    </section>
  );
}

/** Offers the five-question quiz once a single line is chosen. */
function QuizLauncher({ track, onStart }: { track: Track | null; onStart: () => void }) {
  return (
    <div className="quiz-launch">
      <button type="button" className="chip" disabled={!track} aria-describedby="quiz-launch-note" onClick={onStart}>
        Quiz this line
      </button>
      <span id="quiz-launch-note" className="quiz-launch__note">
        {track ? `Five multiple-choice questions on the ${track.name} line.` : "Pick a track above to take its five-question quiz."}
      </span>
    </div>
  );
}

/** The completion to celebrate once every card of the chosen line has been seen, or null before then. */
function lineStudied(track: Track, stats: DeckStats): LineCompletion | null {
  if (stats.total === 0 || stats.seen < stats.total) return null;
  return { lineName: track.name, lineColour: track.colour, result: { kind: "study", stops: track.slugs.length } };
}

function exportFileStem({ trackId, kind }: DeckFilter, trackNameOf: (id: string) => string): string {
  const parts = ["ai-engineering-dictionary", trackId ? trackNameOf(trackId) : null, kind === "all" ? null : kind];
  return parts
    .filter((part): part is string => part !== null)
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
}
