import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tinyStory } from './05-a-tiny-story.fixture.js';
import { startSession, begin, chooseLead, finishEffort, nextRound, combine } from './30-play-the-session.js';
import { listWhatIHave } from './70-list-what-i-have.js';

const story = tinyStory();
const withTwoFound = () => {
  let s = begin(startSession(story, { mode: 'run' }), story);
  s = finishEffort(chooseLead(s, 'a'), story, 'success');
  s = finishEffort(chooseLead(nextRound(s, story), s.offer[0] || 'b'), story, 'slip');
  return s;
};

test('at the start every thing is missing and no pair can be combined', () => {
  const s = begin(startSession(story, { mode: 'run' }), story);
  const r = listWhatIHave(s, story);
  assert.equal(r.things.length, 4);
  assert.ok(r.things.every((t) => t.state === 'missing' && t.level === null));
  assert.equal(r.pairs.length, 6);
  assert.ok(r.pairs.every((p) => p.state === 'locked'));
  assert.deepEqual([r.foundCount, r.combinedCount, r.pairTotal], [0, 0, 6]);
});

test('a found thing shows the level it was found at, with its name and icon; the rest stay missing', () => {
  let s = begin(startSession(story, { mode: 'run' }), story);
  s = finishEffort(chooseLead(s, 'a'), story, 'slip');
  const r = listWhatIHave(s, story);
  const a = r.things.find((t) => t.id === 'a');
  assert.deepEqual([a.state, a.level, a.name], ['found', 'slip', 'Thing a']);
  assert.match(a.icon, /^<svg/);
  assert.deepEqual(r.things.filter((t) => t.state === 'missing').map((t) => t.id), ['b', 'c', 'd']);
  assert.equal(r.foundCount, 1);
  assert.ok(r.pairs.every((p) => p.state === 'locked'), 'one thing found is not enough for any pair');
});

test('two found things make their pair ready; combining it marks it combined at the lower level', () => {
  let s = withTwoFound();
  const [x, y] = s.found.map((f) => f.clue);
  let r = listWhatIHave(s, story);
  assert.equal(r.pairs.filter((p) => p.state === 'ready').length, 1);
  s = combine(s, story, x, y);
  r = listWhatIHave(s, story);
  const done = r.pairs.filter((p) => p.state === 'combined');
  assert.equal(done.length, 1);
  assert.equal(done[0].level, 'slip');
  assert.deepEqual([done[0].a.id, done[0].b.id].sort(), [x, y].sort());
  assert.equal(r.combinedCount, 1);
  assert.equal(r.pairs.filter((p) => p.state === 'ready').length, 0);
});

test('pairs are listed in the story order, once each, a before b', () => {
  const r = listWhatIHave(begin(startSession(story, { mode: 'run' }), story), story);
  assert.deepEqual(r.pairs.map((p) => `${p.a.id}+${p.b.id}`), ['a+b', 'a+c', 'a+d', 'b+c', 'b+d', 'c+d']);
});
