// The session: opening, rounds that earn things, combining, recap, ending.
// Every function returns a new state; nothing is changed in place. Nothing is generated:
// every text comes from the writing in 10-write-the-story.
import { LEVELS, pairKey } from '../20-check-the-story/20-find-the-gaps.js';
import { pickEnding } from './50-pick-the-ending.js';

export const MAX_PLAYERS = 4;
export const OFFER_SIZE = 3;

export const lowerLevel = (a, b) => LEVELS[Math.max(LEVELS.indexOf(a), LEVELS.indexOf(b))];

const orderOf = (story) => story.order || story.clues.map((c) => c.id);
const clueOf = (story, id) => {
  const c = story.clues.find((x) => x.id === id);
  if (!c) throw new Error(`no clue "${id}"`);
  return c;
};
export const exerciseFor = (story, clueId) => story.exercises.find((e) => e.finds === clueId);
export const pairFor = (story, a, b) => {
  const key = pairKey(a, b, orderOf(story));
  return story.pairs.find((p) => pairKey(p.clues[0], p.clues[1], orderOf(story)) === key);
};

function need(state, phases, what) {
  if (!phases.includes(state.phase)) throw new Error(`cannot ${what} while ${state.phase}`);
}

function addNamedPlayer(state, name) {
  if (state.players.length >= MAX_PLAYERS) throw new Error(`at most ${MAX_PLAYERS} players`);
  const n = state.nextPlayer;
  const clean = String(name || '').trim() || `Player ${n}`;
  return { ...state, nextPlayer: n + 1, players: [...state.players, { id: `p${n}`, name: clean }] };
}

export function addPlayer(state, name) {
  need(state, ['opening', 'choose', 'effort', 'found'], 'add a player');
  return addNamedPlayer(state, name);
}

export function startSession(story, { mode, players = [] }) {
  if (!['run', 'workout'].includes(mode)) throw new Error(`unknown mode "${mode}"`);
  let s = { mode, phase: 'opening', round: 0, players: [], nextPlayer: 1, found: [], combined: [], offer: [], current: null, last: null, lastPair: null, ending: null };
  for (const name of players) s = addNamedPlayer(s, name);
  return s;
}

const unfound = (state, story) => orderOf(story).filter((id) => !state.found.some((f) => f.clue === id));

// Up to 3 things you could go after. Deterministic: the start point moves along each round.
function makeOffer(state, story) {
  const left = unfound(state, story);
  const start = ((state.round - 1) * 2) % Math.max(1, left.length);
  return [...left.slice(start), ...left.slice(0, start)].slice(0, OFFER_SIZE);
}

export function begin(state, story) {
  need(state, ['opening'], 'begin');
  const s = { ...state, round: 1, phase: 'choose' };
  return { ...s, offer: makeOffer(s, story) };
}

// Walking decides what is on offer: the things waiting at the places the player was shown.
export function setOffer(state, story, clueIds) {
  need(state, ['choose'], 'set the offer');
  const left = unfound(state, story);
  for (const id of clueIds) if (!left.includes(id)) throw new Error(`"${id}" is not left to find`);
  return { ...state, offer: [...clueIds] };
}

export function chooseLead(state, clueId) {
  need(state, ['choose'], 'choose');
  if (!state.offer.includes(clueId)) throw new Error(`"${clueId}" is not on offer this round`);
  return { ...state, phase: 'effort', current: clueId };
}

export function chooseAgain(state) {
  need(state, ['effort'], 'choose again');
  return { ...state, phase: 'choose', current: null };
}

export function finishEffort(state, story, level) {
  need(state, ['effort'], 'finish the effort');
  if (!LEVELS.includes(level)) throw new Error(`"${level}" is not a level`);
  const clue = clueOf(story, state.current);
  return {
    ...state,
    phase: 'found',
    current: null,
    offer: [],
    found: [...state.found, { clue: clue.id, level, round: state.round }],
    last: { kind: 'find', clue: clue.id, name: clue.name, level, text: clue.levels[level] },
  };
}

const isFound = (state, id) => state.found.some((f) => f.clue === id);
const keyOf = (state, story, a, b) => pairKey(a, b, orderOf(story));

export function canCombine(state, a, b) {
  if (a === b || !isFound(state, a) || !isFound(state, b)) return false;
  const k = [a, b].sort().join('+');
  return !state.combined.some((c) => [c.a, c.b].sort().join('+') === k);
}

// The pair plays at the lower of the two levels the things were found at.
export function combine(state, story, a, b) {
  need(state, ['choose', 'found'], 'combine');
  if (a === b) throw new Error('a thing cannot combine with itself');
  if (!isFound(state, a) || !isFound(state, b)) throw new Error('you can only combine things you have found');
  if (!canCombine(state, a, b)) throw new Error('that pair has already been combined');
  const pair = pairFor(story, a, b);
  if (!pair) throw new Error(`no writing for ${a}+${b}`);
  const level = lowerLevel(state.found.find((f) => f.clue === a).level, state.found.find((f) => f.clue === b).level);
  const key = keyOf(state, story, a, b);
  const [x, y] = orderOf(story).indexOf(a) <= orderOf(story).indexOf(b) ? [a, b] : [b, a];
  return {
    ...state,
    combined: [...state.combined, { key, a: x, b: y, level, lean: pair.lean, round: state.round }],
    lastPair: { kind: 'pair', key, clues: [x, y], level, lean: pair.lean, text: pair.levels[level] },
  };
}

export function nextRound(state, story) {
  need(state, ['found'], 'start the next round');
  if (!unfound(state, story).length) throw new Error('nothing left to find');
  const s = { ...state, round: state.round + 1, phase: 'choose', last: null };
  return { ...s, offer: makeOffer(s, story) };
}

export const nothingLeftToFind = (state, story) => unfound(state, story).length === 0;

export function finishStory(state, story) {
  if (state.phase === 'ended') throw new Error('the story has already ended');
  return { ...state, phase: 'ended', current: null, offer: [], ending: pickEnding(state, story) };
}
