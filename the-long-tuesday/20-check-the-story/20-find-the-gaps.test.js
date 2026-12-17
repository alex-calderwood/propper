import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findTheGaps, pairKey, LEVELS } from './20-find-the-gaps.js';

const L = (t) => ({ success: t + ' s', slip: t + ' p', fail: t + ' f' });
const ICON = '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="20"/></svg>';
const clue = (id) => ({
  id, name: id, icon: ICON, livesAt: ['green'], lead: 'lead', lines: ['a', 'b', 'c'], levels: L(id), recap: 'r', file: id + '.md',
});
const pair = (a, b, extra = {}) => ({
  clues: [a, b], lean: 'silly', levels: L(a + b), recap: 'r', file: a + '+' + b + '.md', ...extra,
});
const exercise = (id, finds) => ({
  id, name: id, finds, seconds: 40, doText: 'do', reason: 'because', swap: 'swap', lines: ['a', 'b', 'c'], file: id + '.md',
});
const ending = (id, extra = {}) => ({ id, name: id, text: 'The end.', pairs: [], minPairs: 0, minAvg: 0, lean: null, file: id + '.md', ...extra });
const endings = () => [ending('e1', { minPairs: 3 }), ending('e2', { minPairs: 2 }), ending('e3')];

function fullStory(ids) {
  const pairs = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) pairs.push(pair(ids[i], ids[j]));
  return {
    opening: { opening: 'o', recapIntro: 'r', recapEmpty: 'e' },
    clues: ids.map(clue),
    pairs,
    exercises: ids.map((id) => exercise('ex-' + id, id)),
    endings: endings(),
  };
}

test('pairKey is the same whichever way round the clues are named', () => {
  const order = ['a', 'b', 'c'];
  assert.equal(pairKey('c', 'a', order), 'a+c');
  assert.equal(pairKey('a', 'c', order), 'a+c');
});

test('a complete story has no gaps and counts every pair at every level', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const r = findTheGaps(fullStory(ids));
  assert.deepEqual(r.gaps, []);
  assert.equal(r.clueCount, 4);
  assert.equal(r.pairTotal, 6 * 3);
  assert.equal(r.pairDone, 6 * 3);
});

test('eight clues need 28 pairs x 3 levels = 84 passages', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const r = findTheGaps(fullStory(ids));
  assert.equal(r.pairTotal, 84);
  assert.equal(r.pairDone, 84);
  assert.deepEqual(r.gaps, []);
});

test('a missing pair file flags all three levels of that pair', () => {
  const s = fullStory(['a', 'b', 'c']);
  s.pairs = s.pairs.filter((p) => !(p.clues[0] === 'a' && p.clues[1] === 'c'));
  const r = findTheGaps(s);
  assert.equal(r.pairDone, 6);
  assert.equal(r.pairTotal, 9);
  assert.ok(r.gaps.some((g) => /a\+c/.test(g.what) && /no file/.test(g.what)));
  assert.equal(r.items.filter((i) => i.pair === 'a+c' && !i.ok).length, 3);
});

test('a pair with one empty level flags just that level', () => {
  const s = fullStory(['a', 'b']);
  s.pairs[0].levels.slip = '';
  const r = findTheGaps(s);
  assert.equal(r.pairDone, 2);
  assert.ok(r.gaps.some((g) => /a\+b/.test(g.what) && /slip/.test(g.what)));
});

test('adding a 9th clue without its 8 new pairs flags 8 pairs x 3 levels', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const s = fullStory(ids);
  s.clues.push(clue('i'));
  s.exercises.push(exercise('ex-i', 'i'));
  const r = findTheGaps(s);
  assert.equal(r.clueCount, 9);
  assert.equal(r.pairTotal, 36 * 3);
  assert.equal(r.pairDone, 28 * 3);
  const missing = r.gaps.filter((g) => /no file/.test(g.what));
  assert.equal(missing.length, 8);
  assert.ok(missing.every((g) => /\+i\b|\bi\+/.test(g.what)));
});

test('a pair that names an unknown clue is flagged', () => {
  const s = fullStory(['a', 'b']);
  s.pairs.push(pair('a', 'zebra'));
  const r = findTheGaps(s);
  assert.ok(r.gaps.some((g) => /zebra/.test(g.what)));
});

test('the same pair written twice is flagged', () => {
  const s = fullStory(['a', 'b']);
  s.pairs.push(pair('b', 'a'));
  assert.ok(findTheGaps(s).gaps.some((g) => /twice|duplicate/i.test(g.what)));
});

test('a clue missing its find text at one level is flagged', () => {
  const s = fullStory(['a', 'b']);
  s.clues[0].levels.fail = '';
  assert.ok(findTheGaps(s).gaps.some((g) => /clue a/.test(g.what) && /fail/.test(g.what)));
});

test('a clue with no exercise is flagged; an exercise with no reason is flagged', () => {
  const s = fullStory(['a', 'b']);
  s.exercises = [exercise('ex-a', 'a')];
  s.exercises[0].reason = '';
  const gaps = findTheGaps(s).gaps;
  assert.ok(gaps.some((g) => /clue b/.test(g.what) && /exercise/.test(g.what)));
  assert.ok(gaps.some((g) => /ex-a/.test(g.what) && /reason/.test(g.what)));
});

test('fewer than 3 endings, or no fallback ending, is flagged', () => {
  const s = fullStory(['a', 'b']);
  s.endings = [ending('e1', { minPairs: 1 }), ending('e2', { minPairs: 1 })];
  const gaps = findTheGaps(s).gaps;
  assert.ok(gaps.some((g) => /at least 3 endings/.test(g.what)));
  assert.ok(gaps.some((g) => /fallback/.test(g.what)));
});

test('an unknown lean is flagged', () => {
  const s = fullStory(['a', 'b']);
  s.pairs[0].lean = 'sideways';
  assert.ok(findTheGaps(s).gaps.some((g) => /lean/.test(g.what)));
});

test('LEVELS are success, slip, fail in that order', () => {
  assert.deepEqual(LEVELS, ['success', 'slip', 'fail']);
});

test('an ending whose min_pairs or min_avg is not a number is flagged, not silently unconditional', () => {
  const s = fullStory(['a', 'b']);
  s.endings = [ending('e1', { minPairs: 'three' }), ending('e2', { minAvg: '.5x' }), ending('e3')];
  const gaps = findTheGaps(s).gaps;
  assert.ok(gaps.some((g) => /e1/.test(g.what) && /min_pairs/.test(g.what)));
  assert.ok(gaps.some((g) => /e2/.test(g.what) && /min_avg/.test(g.what)));
});

test('an ending with an unknown front matter key (a typo) is flagged', () => {
  const s = fullStory(['a', 'b']);
  s.endings = [ending('e1', { unknownKeys: ['min_pair'] }), ending('e2', { minPairs: 1 }), ending('e3')];
  assert.ok(findTheGaps(s).gaps.some((g) => /e1/.test(g.what) && /min_pair\b/.test(g.what)));
});

test('a thing with no icon is flagged by name, with the file to add', () => {
  const story = fullStory(['a', 'b', 'c']);
  story.clues[1].icon = '';
  const r = findTheGaps(story);
  assert.equal(r.gaps.length, 1);
  assert.match(r.gaps[0].what, /clue b: no icon/);
  assert.match(r.gaps[0].what, /\.svg/);
});

test('an icon that is not a plain drawing is flagged: no scripts, handlers, outside links or pictures', () => {
  for (const bad of [
    '<p>not a drawing</p>',
    '<svg viewBox="0 0 64 64"><script>1</script></svg>',
    '<svg viewBox="0 0 64 64" onload="x()"><path d="M0 0"/></svg>',
    '<svg viewBox="0 0 64 64"><image href="http://x/y.png"/></svg>',
    '<svg viewBox="0 0 64 64"><use href="http://x/y.svg#a"/></svg>',
    '<svg><path d="M0 0"/></svg>',
  ]) {
    const story = fullStory(['a', 'b']);
    story.clues[0].icon = bad;
    const r = findTheGaps(story);
    assert.equal(r.gaps.length, 1, bad);
    assert.match(r.gaps[0].what, /clue a: icon/, bad);
  }
});

test('a thing that says where it lives must use real kinds of place, and must say at least one', () => {
  const none = fullStory(['a', 'b']); none.clues[0].livesAt = [];
  assert.match(findTheGaps(none).gaps[0].what, /clue a: no "lives_at"/);
  const bad = fullStory(['a', 'b']); bad.clues[1].livesAt = ['green', 'moonbase'];
  const r = findTheGaps(bad);
  assert.equal(r.gaps.length, 1);
  assert.match(r.gaps[0].what, /"lives_at: moonbase" is not a kind of place/);
});
