import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readStory } from './10-read-the-writing.js';
import { findTheGaps } from './20-find-the-gaps.js';

const dir = fileURLToPath(new URL('../10-write-the-story', import.meta.url));

test('the real story has at least 8 things to find', () => {
  const story = readStory(dir);
  assert.ok(story.clues.length >= 8, `found ${story.clues.length} clues`);
});

test('the real story has every pair at every level, plus every other piece of writing', () => {
  const story = readStory(dir);
  const r = findTheGaps(story);
  const n = story.clues.length;
  assert.equal(r.pairTotal, (n * (n - 1) / 2) * 3);
  assert.deepEqual(r.gaps.map((g) => g.what), []);
  assert.equal(r.pairDone, r.pairTotal);
});

test('at least 3 endings, 8 clues, 84 passages as the brief says', () => {
  const story = readStory(dir);
  assert.ok(story.endings.length >= 3);
  assert.equal(findTheGaps(story).pairTotal >= 84, true);
});

test('every real thing has its own icon, and no two icons are the same drawing', () => {
  const story = readStory(dir);
  assert.deepEqual(story.clues.filter((c) => !c.icon).map((c) => c.id), []);
  assert.equal(new Set(story.clues.map((c) => c.icon)).size, story.clues.length);
});

test('every real thing says which kinds of real place it waits at', () => {
  const story = readStory(dir);
  assert.deepEqual(story.clues.filter((c) => !c.livesAt.length).map((c) => c.id), []);
  assert.ok(new Set(story.clues.flatMap((c) => c.livesAt)).size >= 6, 'the things should cover many kinds of place');
});
