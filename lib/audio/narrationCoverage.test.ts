import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { AUDIO_DIR, loadAudioManifest } from "./loadAudio";

const DICTIONARY_DIR = path.join(process.cwd(), "dictionary");

function termSlugs(): string[] {
  return fs
    .readdirSync(DICTIONARY_DIR)
    .filter((file) => file.endsWith(".md"))
    .map((file) => path.basename(file, ".md"))
    .sort();
}

test("every term is narrated: the manifest lists exactly the dictionary's slugs", () => {
  assert.deepEqual(loadAudioManifest().slugs, termSlugs());
});

test("every narration listed in the manifest has its file, and no other audio is shipped", () => {
  const shipped = fs
    .readdirSync(AUDIO_DIR)
    .filter((file) => file.endsWith(".mp3"))
    .map((file) => path.basename(file, ".mp3"))
    .sort();
  assert.deepEqual(shipped, loadAudioManifest().slugs);
});
