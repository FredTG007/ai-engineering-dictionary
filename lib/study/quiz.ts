import type { PublishedTerm } from "../content/types";
import type { Track } from "../map/types";

export const QUIZ_LENGTH = 5;
export const OPTION_COUNT = 4;

/** "define": shown a term, pick its definition. "name": shown a definition, pick its term. */
export type QuizDirection = "define" | "name";

export interface QuizOption {
  slug: string;
  text: string;
}

export interface QuizQuestion {
  /** The term being asked about; also the slug of the right option. */
  slug: string;
  title: string;
  description: string;
  direction: QuizDirection;
  prompt: string;
  options: QuizOption[];
}

export interface LineQuiz {
  trackId: string;
  questions: QuizQuestion[];
}

export interface QuizScore {
  correct: number;
  total: number;
  /** One entry per question, in order: was it answered correctly? */
  marks: boolean[];
}

type QuizTerm = Pick<PublishedTerm, "slug" | "title" | "description">;

/**
 * Pure: up to five multiple-choice questions on one line. Each asks about a
 * different term of the line and alternates between matching a term to its
 * definition and a definition to its term. Wrong options come from the same
 * line, where they are hardest to tell apart; a line too short to supply them
 * borrows from the rest of the dictionary.
 */
export function buildLineQuiz(track: Track, terms: readonly QuizTerm[], random: () => number): LineQuiz {
  const bySlug = new Map(terms.map((term) => [term.slug, term]));
  const lineTerms = track.slugs.flatMap((slug) => bySlug.get(slug) ?? []);
  const onLine = new Set(lineTerms.map((term) => term.slug));
  const otherTerms = terms.filter((term) => !onLine.has(term.slug));
  const asked = shuffle(lineTerms, random).slice(0, QUIZ_LENGTH);
  const questions = asked.map((term, index) => {
    const direction: QuizDirection = index % 2 === 0 ? "define" : "name";
    const sameLine = shuffle(lineTerms.filter((other) => other.slug !== term.slug), random);
    const distractors = [...sameLine, ...shuffle(otherTerms, random)].slice(0, OPTION_COUNT - 1);
    return buildQuestion(term, direction, shuffle([term, ...distractors], random));
  });
  return { trackId: track.id, questions };
}

function buildQuestion(term: QuizTerm, direction: QuizDirection, choices: QuizTerm[]): QuizQuestion {
  return {
    slug: term.slug,
    title: term.title,
    description: term.description,
    direction,
    prompt: direction === "define" ? term.title : term.description,
    options: choices.map((choice) => ({ slug: choice.slug, text: direction === "define" ? choice.description : choice.title })),
  };
}

/** Pure: is `chosenSlug` the right option for this question? */
export function isCorrectAnswer(question: QuizQuestion, chosenSlug: string | undefined): boolean {
  return chosenSlug === question.slug;
}

/** Pure: marks a quiz given the option chosen for each question, in order. Unanswered questions count as wrong. */
export function scoreQuiz(quiz: LineQuiz, chosenSlugs: readonly (string | undefined)[]): QuizScore {
  const marks = quiz.questions.map((question, index) => isCorrectAnswer(question, chosenSlugs[index]));
  return { correct: marks.filter(Boolean).length, total: marks.length, marks };
}

/** Fisher–Yates on a copy, driven by the given random source so tests can seed it. */
function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
