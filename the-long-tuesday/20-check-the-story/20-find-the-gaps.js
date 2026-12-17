// Finds every piece of writing that is missing. Pure: works in Node and in the browser.
export const LEVELS = ['success', 'slip', 'fail'];
export const LEANS = ['tender', 'strange', 'silly'];
// The kinds of real place a thing can live at. The map tiles use the same words (60-map-the-city).
export const PLACE_KINDS = ['green', 'water', 'transit', 'faith', 'books', 'civic', 'food', 'square', 'art', 'corner'];

// A pair is named by its two clue ids, in the order the clues are listed.
export function pairKey(a, b, order) {
  const ia = order.indexOf(a);
  const ib = order.indexOf(b);
  return ia <= ib ? `${a}+${b}` : `${b}+${a}`;
}

// An icon is a plain SVG drawing: it has a viewBox and nothing that runs or loads from outside.
export function iconProblem(icon) {
  if (typeof icon !== 'string' || icon.trim() === '') return 'none';
  if (!/^<svg[\s>]/.test(icon.trim()) || !/<\/svg>\s*$/.test(icon)) return 'is not an <svg> drawing';
  if (!/^<svg[^>]*\sviewBox="/.test(icon.trim())) return 'has no viewBox';
  if (/<script|<foreignObject|<image|<style|\son[a-z]+\s*=/i.test(icon)) return 'must be a plain drawing: no scripts, handlers, pictures or styles';
  if (/(href|src)\s*=\s*"(?!#)/i.test(icon)) return 'must not load anything from outside';
  return null;
}

const blank = (s) => typeof s !== 'string' || s.trim() === '';

export function findTheGaps(story) {
  const gaps = [];
  const gap = (where, what) => gaps.push({ where, what });
  const clues = story.clues || [];
  const order = clues.map((c) => c.id);

  const o = story.opening || {};
  for (const [k, label] of [['opening', 'the opening text'], ['recapIntro', 'the "recap-intro" line'], ['recapEmpty', 'the "recap-empty" line']]) {
    if (blank(o[k])) gap(o.file || 'opening', `${label} is missing`);
  }

  const seen = new Set();
  for (const c of clues) {
    const w = c.file;
    if (blank(c.id)) { gap(w, 'a clue has no id'); continue; }
    if (seen.has(c.id)) gap(w, `clue ${c.id}: id used twice`);
    seen.add(c.id);
    if (blank(c.name)) gap(w, `clue ${c.id}: no name`);
    const ip = iconProblem(c.icon);
    if (ip === 'none') gap(w, `clue ${c.id}: no icon — draw it as ${String(w || `${c.id}.md`).replace(/\.md$/, '.svg')}`);
    else if (ip) gap(w, `clue ${c.id}: icon ${ip}`);
    const lives = c.livesAt || [];
    if (!lives.length) gap(w, `clue ${c.id}: no "lives_at" (the kinds of real place it waits at, from: ${PLACE_KINDS.join(', ')})`);
    for (const k of lives) if (!PLACE_KINDS.includes(k)) gap(w, `clue ${c.id}: "lives_at: ${k}" is not a kind of place (use: ${PLACE_KINDS.join(', ')})`);
    if (blank(c.lead)) gap(w, `clue ${c.id}: no "lead" (why you run toward it)`);
    if ((c.lines || []).length < 3) gap(w, `clue ${c.id}: needs at least 3 "lines" to speak during the run`);
    for (const lv of LEVELS) if (blank(c.levels && c.levels[lv])) gap(w, `clue ${c.id}: no "${lv}" find text`);
    if (blank(c.recap)) gap(w, `clue ${c.id}: no "recap" line`);
  }

  const total = [];
  const written = new Map();
  for (const p of story.pairs || []) {
    const [a, b] = p.clues || [];
    const w = p.file;
    if (!a || !b || (p.clues || []).length !== 2) { gap(w, 'a pair file must name exactly two clues in "clues: [a, b]"'); continue; }
    let bad = false;
    for (const id of [a, b]) if (!seen.has(id)) { gap(w, `pair ${a}+${b}: "${id}" is not a clue`); bad = true; }
    if (a === b) { gap(w, `pair ${a}+${b}: a clue cannot pair with itself`); bad = true; }
    if (bad) continue;
    const key = pairKey(a, b, order);
    if (written.has(key)) { gap(w, `pair ${key}: written twice (also in ${written.get(key).file})`); continue; }
    written.set(key, p);
  }

  const items = [];
  for (let i = 0; i < clues.length; i++) {
    for (let j = i + 1; j < clues.length; j++) {
      const key = `${clues[i].id}+${clues[j].id}`;
      const p = written.get(key);
      if (!p) {
        gap(`30-combine-things/${key}.md`, `pair ${key}: no file — write 30-combine-things/${key}.md`);
        for (const lv of LEVELS) items.push({ pair: key, level: lv, ok: false });
        continue;
      }
      if (!LEANS.includes(p.lean)) gap(p.file, `pair ${key}: lean must be one of ${LEANS.join(', ')}`);
      if (blank(p.recap)) gap(p.file, `pair ${key}: no "recap" line`);
      for (const lv of LEVELS) {
        const ok = !blank(p.levels && p.levels[lv]);
        items.push({ pair: key, level: lv, ok });
        if (!ok) gap(p.file, `pair ${key}: no "${lv}" writing`);
      }
    }
  }

  const exIds = new Set();
  const finds = new Set();
  for (const e of story.exercises || []) {
    const w = e.file;
    if (blank(e.id)) { gap(w, 'an exercise has no id'); continue; }
    if (exIds.has(e.id)) gap(w, `exercise ${e.id}: id used twice`);
    exIds.add(e.id);
    if (!seen.has(e.finds)) gap(w, `exercise ${e.id}: "finds: ${e.finds}" is not a clue`);
    else finds.add(e.finds);
    if (blank(e.name)) gap(w, `exercise ${e.id}: no name`);
    if (!(e.seconds > 0)) gap(w, `exercise ${e.id}: "seconds" must be a number above 0`);
    if (blank(e.doText)) gap(w, `exercise ${e.id}: no "do" line saying what to do`);
    if (blank(e.reason)) gap(w, `exercise ${e.id}: no "reason" (why the story needs this move)`);
    if (blank(e.swap)) gap(w, `exercise ${e.id}: no knee-friendly "swap"`);
    if ((e.lines || []).length < 3) gap(w, `exercise ${e.id}: needs at least 3 narration "lines"`);
  }
  for (const c of clues) if (c.id && !finds.has(c.id)) gap(`40-choose-moves/`, `clue ${c.id}: no exercise finds it — add a file in 40-choose-moves`);

  const endings = story.endings || [];
  if (endings.length < 3) gap('50-end-the-story/', 'at least 3 endings are needed');
  endings.forEach((e, i) => {
    if (blank(e.id)) gap(e.file, 'an ending has no id');
    if (blank(e.name)) gap(e.file, `ending ${e.id}: no name`);
    if (blank(e.text)) gap(e.file, `ending ${e.id}: no "ending" text`);
    if (typeof e.minPairs !== 'number') gap(e.file, `ending ${e.id}: min_pairs must be a number, not "${e.minPairs}"`);
    if (typeof e.minAvg !== 'number') gap(e.file, `ending ${e.id}: min_avg must be a number, not "${e.minAvg}"`);
    for (const k of e.unknownKeys || []) gap(e.file, `ending ${e.id}: unknown setting "${k}" (check the spelling)`);
    if (e.lean && !LEANS.includes(e.lean)) gap(e.file, `ending ${e.id}: lean must be one of ${LEANS.join(', ')}`);
    for (const pr of e.pairs || []) {
      const [a, b] = String(pr).split('+');
      if (!seen.has(a) || !seen.has(b)) gap(e.file, `ending ${e.id}: pair "${pr}" names an unknown clue`);
    }
  });
  const last = endings[endings.length - 1];
  if (last && ((last.pairs || []).length || !(last.minPairs === 0) || !(last.minAvg === 0) || last.lean)) {
    gap(last.file, `the last ending (${last.id}) must be the fallback: no pairs, min_pairs, min_avg or lean`);
  }
  if (endings.length === 0) gap('50-end-the-story/', 'no fallback ending');

  const pairTotal = items.length;
  const pairDone = items.filter((i) => i.ok).length;
  return { clueCount: clues.length, pairTotal, pairDone, items, gaps };
}
