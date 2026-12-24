import assert from "node:assert/strict";
import { test } from "node:test";
import { completionCardText, completionFileName, completionShareText, completionShareUrl, type LineCompletion } from "./completionCard";

const quizDone: LineCompletion = { lineName: "RAG", lineColour: "#2763b0", result: { kind: "quiz", correct: 4, total: 5, marks: [true, true, false, true, true] } };
const studyDone: LineCompletion = { lineName: "Training & Inference", lineColour: "#8b5a2b", result: { kind: "study", stops: 17 } };

test("a quiz card names the line, the score, the author and the site", () => {
  const text = completionCardText(quizDone);
  assert.equal(`${text.lead} ${text.lineLabel}`, "Completed the RAG line");
  assert.equal(text.eyebrow, "The AI Engineering Dictionary");
  assert.equal(text.detail, "4 / 5 on the line quiz");
  assert.deepEqual(text.stations, [true, true, false, true, true]);
  assert.equal(text.handle, "@fredoseiadu");
  assert.equal(text.site, "ai-engineering-dictionary.vercel.app");
  assert.equal(text.alt, "Completed the RAG line on The AI Engineering Dictionary. 4 / 5 on the line quiz. @fredoseiadu, ai-engineering-dictionary.vercel.app.");
});

test("a study card counts the line's stops, one filled dot each", () => {
  const text = completionCardText(studyDone);
  assert.equal(text.lineLabel, "Training & Inference line");
  assert.equal(text.detail, "17 stops studied");
  assert.equal(text.stations.length, 17);
  assert.ok(text.stations.every(Boolean));
  assert.equal(completionCardText({ ...studyDone, result: { kind: "study", stops: 1 } }).detail, "1 stop studied");
});

test("the share link opens the X composer with a short message and the site link", () => {
  const url = new URL(completionShareUrl(quizDone));
  assert.equal(`${url.origin}${url.pathname}`, "https://x.com/intent/post");
  assert.equal(url.searchParams.get("url"), "https://ai-engineering-dictionary.vercel.app");
  assert.equal(url.searchParams.get("text"), "Completed the RAG line on The AI Engineering Dictionary by @fredoseiadu (4/5 on the quiz).");
});

test("the share message fits a post with room for the link, even for the longest line name", () => {
  const X_POST_LIMIT = 280;
  const X_LINK_LENGTH = 23;
  for (const completion of [quizDone, studyDone]) {
    assert.ok(completionShareText(completion).length + 1 + X_LINK_LENGTH <= X_POST_LIMIT);
  }
  assert.equal(completionShareText(studyDone), "Completed the Training & Inference line on The AI Engineering Dictionary by @fredoseiadu (17 stops).");
  assert.equal(new URL(completionShareUrl(studyDone)).searchParams.get("text"), completionShareText(studyDone));
});

test("the download is named after the line", () => {
  assert.equal(completionFileName("RAG"), "ai-engineering-dictionary-rag-line.png");
  assert.equal(completionFileName("Training & Inference"), "ai-engineering-dictionary-training-inference-line.png");
});
