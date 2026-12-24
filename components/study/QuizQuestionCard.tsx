"use client";

import { useEffect, useRef } from "react";
import { isCorrectAnswer, type QuizQuestion } from "@/lib/study/quiz";

const ASKS = { define: "Which definition fits this term?", name: "Which term does this describe?" } as const;

interface QuizQuestionCardProps {
  question: QuizQuestion;
  /** Position in the quiz, from 1. */
  number: number;
  total: number;
  lineName: string;
  /** The option picked, once answered. */
  chosenSlug: string | undefined;
  onChoose: (slug: string) => void;
  onNext: () => void;
}

/** One multiple-choice question; once answered it shows which option was right and why. */
export function QuizQuestionCard({ question, number, total, lineName, chosenSlug, onChoose, onNext }: QuizQuestionCardProps) {
  const answered = chosenSlug !== undefined;
  const nextRef = useRef<HTMLButtonElement>(null);
  // The options lock once one is picked, so move focus on to the button that continues.
  useEffect(() => {
    if (answered) nextRef.current?.focus();
  }, [answered]);

  return (
    <article className="flashcard quiz-question">
      <p className="flashcard__eyebrow">
        Question {number} of {total} · {lineName} line
      </p>
      <fieldset className="quiz-question__fieldset">
        <legend className="quiz-question__legend">
          <span className="quiz-question__ask">{ASKS[question.direction]}</span>
          <span className={question.direction === "define" ? "flashcard__term" : "flashcard__question"}>{question.prompt}</span>
        </legend>
        <ol className="quiz-options" data-direction={question.direction}>
          {question.options.map((option) => (
            <li key={option.slug}>
              <button
                type="button"
                className="quiz-option"
                data-state={optionState(question, option.slug, chosenSlug)}
                disabled={answered}
                onClick={() => onChoose(option.slug)}
              >
                <OptionMark state={optionState(question, option.slug, chosenSlug)} />
                {option.text}
              </button>
            </li>
          ))}
        </ol>
      </fieldset>
      <div className="quiz-question__feedback" role="status">
        {answered && <Feedback question={question} correct={isCorrectAnswer(question, chosenSlug)} />}
      </div>
      {answered && (
        <button ref={nextRef} type="button" className="chip quiz-question__next" onClick={onNext}>
          {number === total ? "See your score" : "Next question"}
        </button>
      )}
    </article>
  );
}

type OptionState = "open" | "right" | "wrong" | "other";

function optionState(question: QuizQuestion, optionSlug: string, chosenSlug: string | undefined): OptionState {
  if (chosenSlug === undefined) return "open";
  if (optionSlug === question.slug) return "right";
  return optionSlug === chosenSlug ? "wrong" : "other";
}

/** A tick or a cross, so right and wrong never rest on colour alone. */
function OptionMark({ state }: { state: OptionState }) {
  if (state !== "right" && state !== "wrong") return null;
  return (
    <span className="quiz-option__mark">
      <span aria-hidden="true">{state === "right" ? "✓" : "✗"}</span>
      <span className="visually-hidden">{state === "right" ? "Right answer: " : "Your answer, not right: "}</span>
    </span>
  );
}

function Feedback({ question, correct }: { question: QuizQuestion; correct: boolean }) {
  return (
    <p>
      <strong>{correct ? "Correct." : "Not quite."}</strong> {question.title}: {question.description}
    </p>
  );
}
