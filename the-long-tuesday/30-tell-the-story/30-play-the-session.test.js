import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tinyStory } from './05-a-tiny-story.fixture.js';
import {
  startSession, begin, chooseLead, finishEffort, combine, canCombine, nextRound, finishStory,
  addPlayer, exerciseFor, lowerLevel, chooseAgain, MAX_PLAYERS,
} from './30-play-the-session.js';

const deepFreeze = (o) => { Object.values(o).forEach((v) => typeof v === 'object' && v && deepFreeze(v)); return Object.freeze(o); };

function play(story, levels) {
  let s = begin(startSession(story, { mode: 'run' }), story);
  const ids = [];
  for (const lv of levels) {
    const lead = s.offer[0];
    ids.push(lead);
    s = finishEffort(chooseLead(s, lead), story, lv);
    if (s.found.length < levels.length) s = nextRound(s, story);
  }
  return { s, ids };
}

test('a new session opens on the opening, then offers up to 3 things to go after', () => {
  const story = tinyStory();
  let s = startSession(story, { mode: 'run' });
  assert.equal(s.phase, 'opening');
  assert.equal(s.mode, 'run');
  s = begin(s, story);
  assert.equal(s.phase, 'choose');
  assert.equal(s.round, 1);
  assert.equal(s.offer.length, 3);
  assert.equal(new Set(s.offer).size, 3);
});

test('you can only choose a thing that is on offer', () => {
  const story = tinyStory();
  const s = begin(startSession(story, { mode: 'run' }), story);
  const notOffered = story.order.find((id) => !s.offer.includes(id));
  assert.throws(() => chooseLead(s, notOffered), /offer/);
  assert.equal(chooseLead(s, s.offer[1]).current, s.offer[1]);
  assert.equal(chooseLead(s, s.offer[1]).phase, 'effort');
});

test('finishing an effort finds that thing, with the text for the level', () => {
  const story = tinyStory();
  for (const lv of ['success', 'slip', 'fail']) {
    let s = begin(startSession(story, { mode: 'run' }), story);
    const lead = s.offer[0];
    s = finishEffort(chooseLead(s, lead), story, lv);
    assert.equal(s.phase, 'found');
    assert.deepEqual(s.found, [{ clue: lead, level: lv, round: 1 }]);
    assert.equal(s.last.kind, 'find');
    assert.equal(s.last.text, `find ${lead} ${lv}`);
  }
});

test('the story changes with the level: the three find texts are different', () => {
  const story = tinyStory();
  const texts = ['success', 'slip', 'fail'].map((lv) => {
    const s = begin(startSession(story, { mode: 'run' }), story);
    return finishEffort(chooseLead(s, s.offer[0]), story, lv).last.text;
  });
  assert.equal(new Set(texts).size, 3);
});

test('the next round never offers something already found', () => {
  const story = tinyStory();
  let s = begin(startSession(story, { mode: 'run' }), story);
  const first = s.offer[0];
  s = nextRound(finishEffort(chooseLead(s, first), story, 'success'), story);
  assert.equal(s.round, 2);
  assert.equal(s.phase, 'choose');
  assert.ok(!s.offer.includes(first));
  assert.equal(s.offer.length, 3);
});

test('every pair of found things combines, either way round', () => {
  const story = tinyStory();
  const { s } = play(story, ['success', 'success', 'success', 'success']);
  let n = 0;
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const x = story.order[i]; const y = story.order[j];
    assert.equal(canCombine(s, x, y), true);
    const r = combine(s, story, i % 2 ? y : x, i % 2 ? x : y);
    assert.equal(r.lastPair.text, `pair ${x}+${y} success`);
    n++;
  }
  assert.equal(n, 6);
});

test('a pair plays at the lower of the two levels', () => {
  const story = tinyStory();
  const { s, ids } = play(story, ['success', 'slip', 'fail']);
  const [x, y, z] = ids;
  const key = (p, q) => story.order.indexOf(p) < story.order.indexOf(q) ? `${p}+${q}` : `${q}+${p}`;
  assert.equal(combine(s, story, x, y).lastPair.text, `pair ${key(x, y)} slip`);
  assert.equal(combine(s, story, x, z).lastPair.text, `pair ${key(x, z)} fail`);
  assert.equal(combine(s, story, y, z).lastPair.text, `pair ${key(y, z)} fail`);
});

test('you cannot combine a thing you have not found, itself, or the same pair twice', () => {
  const story = tinyStory();
  const { s, ids } = play(story, ['success', 'success']);
  const missing = story.order.find((id) => !ids.includes(id));
  assert.equal(canCombine(s, ids[0], missing), false);
  assert.throws(() => combine(s, story, ids[0], missing));
  assert.throws(() => combine(s, story, ids[0], ids[0]));
  const once = combine(s, story, ids[0], ids[1]);
  assert.equal(once.combined.length, 1);
  assert.equal(canCombine(once, ids[1], ids[0]), false);
  assert.throws(() => combine(once, story, ids[1], ids[0]));
});

test('when everything is found there is no next round, only the ending', () => {
  const story = tinyStory();
  const { s } = play(story, ['success', 'success', 'success', 'success']);
  assert.equal(s.found.length, 4);
  assert.throws(() => nextRound(s, story), /nothing left/);
  const end = finishStory(s, story);
  assert.equal(end.phase, 'ended');
  assert.ok(end.ending);
});

test('you can end the story early, even before combining anything', () => {
  const story = tinyStory();
  const s = begin(startSession(story, { mode: 'run' }), story);
  const end = finishStory(s, story);
  assert.equal(end.phase, 'ended');
  assert.equal(end.ending.id, 'fallback');
});

test('state is never changed in place', () => {
  const story = tinyStory();
  let s = deepFreeze(begin(startSession(story, { mode: 'workout', players: ['Ana'] }), story));
  s = deepFreeze(finishEffort(chooseLead(s, s.offer[0]), story, 'slip'));
  s = deepFreeze(addPlayer(s, 'Ben'));
  s = deepFreeze(nextRound(s, story));
  assert.equal(s.players.length, 2);
});

test('workout: players can be added mid-game and keep their place for later rounds', () => {
  const story = tinyStory();
  let s = begin(startSession(story, { mode: 'workout', players: ['Ana', 'Ben'] }), story);
  s = finishEffort(chooseLead(s, s.offer[0]), story, 'slip');
  s = addPlayer(s, 'Cass');
  s = nextRound(s, story);
  assert.deepEqual(s.players.map((p) => p.name), ['Ana', 'Ben', 'Cass']);
  assert.equal(MAX_PLAYERS, 4);
});

test('each thing has the move that finds it, so choosing a move steers the clue', () => {
  const story = tinyStory();
  assert.equal(exerciseFor(story, 'c').id, 'ex-c');
});

test('lowerLevel', () => {
  assert.equal(lowerLevel('success', 'slip'), 'slip');
  assert.equal(lowerLevel('fail', 'success'), 'fail');
  assert.equal(lowerLevel('slip', 'slip'), 'slip');
});

test('changing your mind before the effort starts goes back to the same offer', () => {
  const story = tinyStory();
  const s = begin(startSession(story, { mode: 'run' }), story);
  const e = chooseLead(s, s.offer[0]);
  const back = chooseAgain(e);
  assert.equal(back.phase, 'choose');
  assert.equal(back.current, null);
  assert.deepEqual(back.offer, s.offer);
  assert.throws(() => chooseAgain(s), /choose/);
});

test('combining after a find does not replace what you just found', () => {
  const story = tinyStory();
  const { s } = play(story, ['success', 'slip']);
  const before = s.last;
  assert.equal(before.kind, 'find');
  const after = combine(s, story, s.found[0].clue, s.found[1].clue);
  assert.deepEqual(after.last, before);
  assert.equal(after.lastPair.kind, 'pair');
});

import { setOffer } from './30-play-the-session.js';
test('the places you were shown set what is on offer, and only unfound things can be', () => {
  const story = tinyStory();
  let s = begin(startSession(story, { mode: 'run' }), story);
  s = setOffer(s, story, ['d', 'b']);
  assert.deepEqual(s.offer, ['d', 'b']);
  s = chooseLead(s, 'd');
  assert.equal(s.current, 'd');
  s = finishEffort(s, story, 'slip');
  s = nextRound(s, story);
  assert.throws(() => setOffer(s, story, ['d']), /not left to find/);
  assert.throws(() => setOffer(startSession(story, { mode: 'run' }), story, ['a']), /cannot set the offer/);
});
