// What the player has at a glance: each thing found or missing, and each pair combined, ready or locked.
// Pure: it only reads the session and the story.
const orderOf = (story) => story.order || story.clues.map((c) => c.id);

export function listWhatIHave(session, story) {
  const found = (session && session.found) || [];
  const combined = (session && session.combined) || [];
  const order = orderOf(story);
  const things = order.map((id) => {
    const c = story.clues.find((x) => x.id === id);
    const f = found.find((x) => x.clue === id);
    return { id, name: c.name, icon: c.icon || '', state: f ? 'found' : 'missing', level: f ? f.level : null };
  });
  const pairs = [];
  for (let i = 0; i < things.length; i++) {
    for (let j = i + 1; j < things.length; j++) {
      const a = things[i];
      const b = things[j];
      const done = combined.find((c) => (c.a === a.id && c.b === b.id) || (c.a === b.id && c.b === a.id));
      const state = done ? 'combined' : a.state === 'found' && b.state === 'found' ? 'ready' : 'locked';
      pairs.push({ a, b, state, level: done ? done.level : null });
    }
  }
  return {
    things,
    pairs,
    foundCount: things.filter((t) => t.state === 'found').length,
    combinedCount: pairs.filter((p) => p.state === 'combined').length,
    pairTotal: pairs.length,
  };
}
