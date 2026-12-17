import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tinyStory } from './05-a-tiny-story.fixture.js';
import { startSession, begin, chooseLead, finishEffort, combine, nextRound } from './30-play-the-session.js';
import { pickEnding, ENDING_RULE } from './50-pick-the-ending.js';

const story = tinyStory();

// Offers are limited to 3, so find things in whatever order the offer allows.
function reachAny(levelFor, pairs) {
  let s = begin(startSession(story, { mode: 'run' }), story);
  while (s.found.length < 4) {
    if (s.phase === 'found') s = nextRound(s, story);
    const id = s.offer[0];
    s = finishEffort(chooseLead(s, id), story, levelFor(id));
  }
  for (const [p, q] of pairs) s = combine(s, story, p, q);
  return s;
}

test('no pairs combined: the fallback ending', () => {
  assert.equal(pickEnding(reachAny(() => 'success', []), story).id, 'fallback');
});

test('a special pair ending wins first when that pair was combined, whatever else happened', () => {
  const s = reachAny(() => 'success', [['a', 'b'], ['a', 'c'], ['a', 'd']]);
  assert.equal(pickEnding(s, story).id, 'special');
});

test('three or more pairs, mostly success: the great ending', () => {
  const s = reachAny(() => 'success', [['a', 'c'], ['b', 'c'], ['c', 'd']]);
  assert.equal(pickEnding(s, story).id, 'great');
});

test('many silly pairs done only so-so: the silly ending', () => {
  const s = reachAny(() => 'slip', [['a', 'd'], ['b', 'c'], ['b', 'd']]);
  assert.equal(pickEnding(s, story).id, 'silly-end');
});

test('tender pairs done only so-so: the tender ending', () => {
  const s = reachAny(() => 'slip', [['c', 'd'], ['b', 'd']]);
  // c+d is tender, b+d is silly: a tie goes to the first lean in the list (tender)
  assert.equal(pickEnding(s, story).id, 'tender-end');
});

test('one pair is not enough for a lean ending', () => {
  const s = reachAny(() => 'slip', [['a', 'd']]);
  assert.equal(pickEnding(s, story).id, 'fallback');
});

test('how well you did matters: the same pairs at fail miss the great ending', () => {
  const s = reachAny(() => 'fail', [['a', 'c'], ['b', 'c'], ['c', 'd']]);
  assert.notEqual(pickEnding(s, story).id, 'great');
});

test('the rule is written in words for the writers', () => {
  assert.match(ENDING_RULE, /first ending/i);
  assert.match(ENDING_RULE, /fallback/i);
});
