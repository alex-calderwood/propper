import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saveGame, loadGame, forgetGame } from './40-keep-the-session.js';

const fakeStorage = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test('a saved game comes back as it was', () => {
  const st = fakeStorage();
  saveGame({ mode: 'run', session: { round: 3 } }, st);
  assert.deepEqual(loadGame(st), { mode: 'run', session: { round: 3 } });
  forgetGame(st);
  assert.equal(loadGame(st), null);
});
test('broken saved text is ignored, not a crash', () => {
  const st = fakeStorage();
  st.setItem('running-story-game', '{nope');
  assert.equal(loadGame(st), null);
});
test('no storage at all is fine', () => {
  assert.doesNotThrow(() => saveGame({ a: 1 }, null));
  assert.equal(loadGame(null), null);
});
