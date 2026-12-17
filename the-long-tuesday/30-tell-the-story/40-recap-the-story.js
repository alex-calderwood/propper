// "What you know so far": the pre-written recap line of each thing found, then of each pair combined.
export const SPOKEN_LINES = 6;

export function recap(state, story) {
  const byId = Object.fromEntries(story.clues.map((c) => [c.id, c]));
  const lines = state.found.map((f) => byId[f.clue].recap);
  for (const c of state.combined) {
    const p = story.pairs.find((q) => [q.clues[0], q.clues[1]].sort().join('+') === [c.a, c.b].sort().join('+'));
    if (p) lines.push(p.recap);
  }
  if (!lines.length) return { intro: story.opening.recapEmpty, lines, spoken: story.opening.recapEmpty };
  // Spoken: the intro and the most recent few lines, so it stays short. The page shows all of them.
  const spoken = [story.opening.recapIntro, ...lines.slice(-SPOKEN_LINES)].join('\n');
  return { intro: story.opening.recapIntro, lines, spoken };
}
