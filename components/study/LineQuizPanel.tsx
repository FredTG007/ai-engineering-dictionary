"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Track } from "@/lib/map/types";
import type { LineCompletion } from "@/lib/study/completionCard";
import { scoreQuiz, type LineQuiz, type QuizScore } from "@/lib/study/quiz";
import { CompletionCard } from "./CompletionCard";
import { QuizQuestionCard } from "./QuizQuestionCard";

interface LineQuizPanelProps {
  quiz: LineQuiz;
  track: Track;
  onRetake: () => void;
  onClose: () => void;
}

/** Runs a line quiz one question at a time, then shows the score and a card to share. */
export function LineQuizPanel({ quiz, track, onRetake, onClose }: LineQuizPanelProps) {
  const [chosenSlugs, setChosenSlugs] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const total = quiz.questions.length;

  if (index >= total) {
    return <QuizResult score={scoreQuiz(quiz, chosenSlugs)} track={track} onRetake={onRetake} onClose={onClose} />;
  }
  return (
    <div className="study-session line-quiz">
      <QuizQuestionCard
        key={index}
        question={quiz.questions[index]}
        number={index + 1}
        total={total}
        lineName={track.name}
        chosenSlug={chosenSlugs[index]}
        onChoose={(slug) => setChosenSlugs((current) => [...current.slice(0, index), slug])}
        onNext={() => setIndex(index + 1)}
      />
      <button type="button" className="read-more line-quiz__close" onClick={onClose}>
        Back to flashcards
      </button>
    </div>
  );
}

function QuizResult({ score, track, onRetake, onClose }: { score: QuizScore; track: Track; onRetake: () => void; onClose: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  const completion = useMemo<LineCompletion>(
    () => ({ lineName: track.name, lineColour: track.colour, result: { kind: "quiz", ...score } }),
    [track, score],
  );

  return (
    <div className="study-session line-quiz line-quiz--done">
      <h3 ref={headingRef} tabIndex={-1} className="line-quiz__score">
        {score.correct} / {score.total} on the {track.name} line
      </h3>
      <CompletionCard completion={completion} />
      <div className="line-quiz__again">
        <button type="button" className="chip" onClick={onRetake}>
          Quiz this line again
        </button>
        <button type="button" className="read-more" onClick={onClose}>
          Back to flashcards
        </button>
      </div>
    </div>
  );
}
