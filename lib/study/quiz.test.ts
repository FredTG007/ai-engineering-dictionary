import assert from "node:assert/strict";
import { test } from "node:test";
import type { Track } from "../map/types";
import { createSeededRandom } from "../sketch/seededRandom";
import { OPTION_COUNT, QUIZ_LENGTH, buildLineQuiz, isCorrectAnswer, scoreQuiz } from "./quiz";

const term = (slug: string) => ({ slug, title: `Title ${slug}`, description: `Description of ${slug}.` });
const lineSlugs = ["a", "b", "c", "d", "e", "f", "g", "h"];
const otherSlugs = ["x", "y", "z"];
const terms = [...lineSlugs, ...otherSlugs].map(term);
const track: Track = { id: "rag", name: "RAG", colour: "#2763b0", slugs: lineSlugs };
const SEEDS = Array.from({ length: 50 }, (_, seed) => seed + 1);

test("a quiz asks five different terms, all from the chosen line", () => {
  for (const seed of SEEDS) {
    const quiz = buildLineQuiz(track, terms, createSeededRandom(seed));
    const asked = quiz.questions.map((question) => question.slug);
    assert.equal(quiz.trackId, "rag");
    assert.equal(asked.length, QUIZ_LENGTH);
    assert.equal(new Set(asked).size, QUIZ_LENGTH);
    assert.ok(asked.every((slug) => lineSlugs.includes(slug)));
  }
});

test("every question has four distinct options, exactly one of them right", () => {
  for (const seed of SEEDS) {
    for (const question of buildLineQuiz(track, terms, createSeededRandom(seed)).questions) {
      const slugs = question.options.map((option) => option.slug);
      assert.equal(slugs.length, OPTION_COUNT);
      assert.equal(new Set(slugs).size, OPTION_COUNT);
      assert.equal(slugs.filter((slug) => slug === question.slug).length, 1);
    }
  }
});

test("a long line supplies its own wrong options", () => {
  for (const question of buildLineQuiz(track, terms, createSeededRandom(7)).questions) {
    assert.ok(question.options.every((option) => lineSlugs.includes(option.slug)));
  }
});

test("questions alternate between picking a definition and naming a term", () => {
  const { questions } = buildLineQuiz(track, terms, createSeededRandom(3));
  assert.deepEqual(questions.map((question) => question.direction), ["define", "name", "define", "name", "define"]);
  const [define, name] = questions;
  assert.equal(define.prompt, `Title ${define.slug}`);
  assert.ok(define.options.every((option) => option.text === `Description of ${option.slug}.`));
  assert.equal(name.prompt, `Description of ${name.slug}.`);
  assert.ok(name.options.every((option) => option.text === `Title ${option.slug}`));
});

test("the right option does not always sit in the same place", () => {
  const places = new Set<number>();
  for (const seed of SEEDS) {
    for (const question of buildLineQuiz(track, terms, createSeededRandom(seed)).questions) {
      places.add(question.options.findIndex((option) => option.slug === question.slug));
    }
  }
  assert.equal(places.size, OPTION_COUNT);
});

test("the same random source builds the same quiz", () => {
  assert.deepEqual(buildLineQuiz(track, terms, createSeededRandom(11)), buildLineQuiz(track, terms, createSeededRandom(11)));
  assert.notDeepEqual(buildLineQuiz(track, terms, createSeededRandom(11)), buildLineQuiz(track, terms, createSeededRandom(12)));
});

test("a short line asks each of its terms once and borrows wrong options from elsewhere", () => {
  const shortTrack: Track = { ...track, slugs: ["a", "b"] };
  const quiz = buildLineQuiz(shortTrack, terms, createSeededRandom(5));
  assert.deepEqual(quiz.questions.map((question) => question.slug).sort(), ["a", "b"]);
  for (const question of quiz.questions) {
    const slugs = question.options.map((option) => option.slug);
    assert.equal(new Set(slugs).size, OPTION_COUNT);
    assert.ok(slugs.includes("a") && slugs.includes("b"));
  }
});

test("slugs on the line that have no term are skipped, and an empty line gives an empty quiz", () => {
  const quiz = buildLineQuiz({ ...track, slugs: ["a", "missing", "b", "c", "d"] }, terms, createSeededRandom(2));
  assert.equal(quiz.questions.length, 4);
  assert.ok(quiz.questions.every((question) => question.options.every((option) => option.slug !== "missing")));
  assert.deepEqual(buildLineQuiz({ ...track, slugs: [] }, terms, createSeededRandom(2)).questions, []);
});

test("scoreQuiz counts right answers and marks each question", () => {
  const quiz = buildLineQuiz(track, terms, createSeededRandom(9));
  const right = quiz.questions.map((question) => question.slug);
  const wrongOption = (index: number) => quiz.questions[index].options.find((option) => option.slug !== quiz.questions[index].slug)!.slug;
  assert.deepEqual(scoreQuiz(quiz, right), { correct: 5, total: 5, marks: [true, true, true, true, true] });
  const mixed = [right[0], wrongOption(1), right[2], wrongOption(3), right[4]];
  assert.deepEqual(scoreQuiz(quiz, mixed), { correct: 3, total: 5, marks: [true, false, true, false, true] });
});

test("unanswered questions count as wrong", () => {
  const quiz = buildLineQuiz(track, terms, createSeededRandom(9));
  assert.deepEqual(scoreQuiz(quiz, [quiz.questions[0].slug]), { correct: 1, total: 5, marks: [true, false, false, false, false] });
  assert.equal(isCorrectAnswer(quiz.questions[0], undefined), false);
});
