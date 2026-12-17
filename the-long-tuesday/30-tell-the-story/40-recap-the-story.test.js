import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tinyStory } from './05-a-tiny-story.fixture.js';
import { startSession, begin, chooseLead, finishEffort, combine, nextRound } from './30-play-the-session.js';
import { recap } from './40-recap-the-story.js';

const story = tinyStory();
const findAt = (s, id, lv) => {
  s = s.phase === 'found' ? nextRound(s, story) : s;
  return finishEffort(chooseLead(s, id), story, lv);
};

test('with nothing found, the recap says so', () => {
  const s = begin(startSession(story, { mode: 'run' }), story);
  const r = recap(s, story);
  assert.deepEqual(r.lines, []);
  assert.equal(r.intro, 'Nothing yet.');
});

test('the recap lists what you have found, in order, then what you have combined', () => {
  let s = begin(startSession(story, { mode: 'run' }), story);
  const [x, y] = s.offer;
  s = findAt(s, x, 'success');
  s = findAt(s, y, 'slip');
  s = combine(s, story, x, y);
  const r = recap(s, story);
  assert.equal(r.intro, 'So far:');
  assert.equal(r.lines.length, 3);
  assert.equal(r.lines[0], `recap of ${x}`);
  assert.equal(r.lines[1], `recap of ${y}`);
  assert.match(r.lines[2], /^recap of [a-d]\+[a-d]$/);
  assert.ok(r.spoken.startsWith('So far:'));
});

test('the spoken recap is capped so it stays short', () => {
  let s = begin(startSession(story, { mode: 'run' }), story);
  for (const id of story.order) s = findAt(s, id, 'success');
  for (const [p, q] of [['a', 'b'], ['a', 'c'], ['a', 'd'], ['b', 'c'], ['b', 'd'], ['c', 'd']]) s = combine(s, story, p, q);
  const r = recap(s, story);
  assert.equal(r.lines.length, 10);
  const spokenLines = r.spoken.split('\n').length - 1;
  assert.ok(spokenLines <= 6, `spoke ${spokenLines} lines`);
});
