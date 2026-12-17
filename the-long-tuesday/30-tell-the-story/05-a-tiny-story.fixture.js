// A four-clue story, just big enough to test the engine. Not real writing.
const L = (t) => ({ success: `${t} success`, slip: `${t} slip`, fail: `${t} fail` });
export const ids = ['a', 'b', 'c', 'd'];
const leans = { 'a+b': 'tender', 'a+c': 'strange', 'a+d': 'silly', 'b+c': 'silly', 'b+d': 'silly', 'c+d': 'tender' };

export function tinyStory() {
  const pairs = Object.entries(leans).map(([key, lean]) => {
    const [x, y] = key.split('+');
    return { clues: [x, y], lean, levels: L(`pair ${key}`), recap: `recap of ${key}` };
  });
  return {
    opening: { title: 'Tiny', opening: 'It begins.', recapIntro: 'So far:', recapEmpty: 'Nothing yet.' },
    order: ids,
    clues: ids.map((id) => ({ id, name: `Thing ${id}`, livesAt: ['green', 'corner'], icon: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="${10 + ids.indexOf(id)}"/></svg>`, lead: `lead ${id}`, lines: ['1', '2', '3'], levels: L(`find ${id}`), recap: `recap of ${id}` })),
    pairs,
    exercises: ids.map((id) => ({ id: `ex-${id}`, name: `Move ${id}`, finds: id, seconds: 30, doText: 'do', reason: 'because', swap: 'swap', lines: ['1', '2', '3'] })),
    endings: [
      { id: 'special', name: 'Special', pairs: ['a+b'], minPairs: 0, minAvg: 0, lean: null, text: 'special ending' },
      { id: 'great', name: 'Great', pairs: [], minPairs: 3, minAvg: 1.5, lean: null, text: 'great ending' },
      { id: 'silly-end', name: 'Silly', pairs: [], minPairs: 2, minAvg: 0, lean: 'silly', text: 'silly ending' },
      { id: 'tender-end', name: 'Tender', pairs: [], minPairs: 2, minAvg: 0, lean: 'tender', text: 'tender ending' },
      { id: 'fallback', name: 'Fallback', pairs: [], minPairs: 0, minAvg: 0, lean: null, text: 'fallback ending' },
    ],
  };
}
