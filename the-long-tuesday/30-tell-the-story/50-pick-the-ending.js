// Which ending? A rule the writers can read.
import { LEVELS, LEANS } from '../20-check-the-story/20-find-the-gaps.js';

export const ENDING_RULE =
  'Endings are tried in file order and the first ending whose conditions all hold is told. The last ending is the fallback and has no conditions.';

const POINTS = { success: 2, slip: 1, fail: 0 };

export function summarise(state) {
  const n = state.combined.length;
  const avg = n ? state.combined.reduce((t, c) => t + POINTS[c.level], 0) / n : 0;
  const counts = Object.fromEntries(LEANS.map((l) => [l, 0]));
  for (const c of state.combined) if (c.lean in counts) counts[c.lean] += 1;
  const top = Math.max(0, ...Object.values(counts));
  // a tie goes to whichever lean comes first in LEANS
  const lean = n && top ? LEANS.find((l) => counts[l] === top) : null;
  return { n, avg, lean, keys: state.combined.map((c) => c.key) };
}

export function pickEnding(state, story) {
  const { n, avg, lean, keys } = summarise(state);
  const order = story.order || story.clues.map((c) => c.id);
  const norm = (k) => k.split('+').sort((a, b) => order.indexOf(a) - order.indexOf(b)).join('+');
  const matches = (e) =>
    (e.pairs || []).every((p) => keys.includes(norm(p))) &&
    n >= (e.minPairs || 0) &&
    avg >= (e.minAvg || 0) &&
    (!e.lean || e.lean === lean);
  return story.endings.find(matches) || story.endings[story.endings.length - 1];
}

export { LEVELS };
