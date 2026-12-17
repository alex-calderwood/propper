// Every screen is a plain function from the game's current state to HTML text.
import { findTheGaps } from '../20-check-the-story/20-find-the-gaps.js';
import { PACES, perKm, LOCATION_WORDS, locationSteps } from './30-feel-the-pace.js';
import { GAME_NAME } from './05-name-the-game.js';
import { landingPicture } from './45-draw-the-landing.js';
import { listWhatIHave } from '../30-tell-the-story/70-list-what-i-have.js';
import { formatDistance, turnNeeded } from '../35-find-your-way/10-measure-the-ground.js';
import { KIND_LABEL } from '../35-find-your-way/30-pick-the-targets.js';
import { exerciseFor, canCombine, nothingLeftToFind, MAX_PLAYERS } from '../30-tell-the-story/30-play-the-session.js';
import { planTurns, GROUP_RULE } from '../30-tell-the-story/10-judge-the-group.js';
import { recap } from '../30-tell-the-story/40-recap-the-story.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const paras = (t) => String(t).split('\n\n').map((p) => `<p>${esc(p)}</p>`).join('');
const clueOf = (story, id) => story.clues.find((c) => c.id === id);
const icon = (c, cls = '') => `<span class="icon ${cls}" aria-hidden="true">${c.icon || ''}</span>`;
const mmss = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.ceil(Math.max(0, s)) % 60).padStart(2, '0')}`.replace(/^(\d+):60$/, (_, m) => `${+m + 1}:00`);
export const LEVEL_WORD = { success: 'success', slip: 'slip', fail: 'fail' };

const header = (v, { inGame }) => `
<header class="bar"><span>${esc(GAME_NAME)}</span><span>
${inGame ? '<button class="link" data-act="have">What I have</button> <button class="link" data-act="recap">Recap</button> ' : ''}<button class="link" data-act="mute">${v.muted ? 'Voice off' : 'Voice on'}</button></span></header>`;

function coverage(story) {
  const r = findTheGaps(story);
  const byPair = new Map();
  for (const it of r.items) { if (!byPair.has(it.pair)) byPair.set(it.pair, []); byPair.get(it.pair).push(it); }
  const rows = [...byPair].map(([pair, its]) => {
    const missing = its.filter((i) => !i.ok).map((i) => i.level);
    return `<li>${esc(pair.replace('+', ' + '))}: ${missing.length ? `missing ${missing.join(', ')}` : 'success, slip, fail'}</li>`;
  }).join('');
  const other = r.gaps.filter((g) => !/^pair /.test(g.what));
  return `
<details id="coverage">
<summary>Writing coverage: <span id="coverage-count">${r.pairDone} of ${r.pairTotal}</span> pair passages written</summary>
<p class="small">${r.clueCount} things to find, so ${r.pairTotal / 3} pairs, each written three ways (success, slip, fail). ${other.length ? `${other.length} other piece(s) of writing missing.` : 'Nothing else is missing: every find text, move, recap and ending is in place.'}</p>
<ul>${rows}</ul>
${other.length ? `<ul>${other.map((g) => `<li>${esc(g.what)}</li>`).join('')}</ul>` : ''}
</details>`;
}

const ARROW = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 3 L60 34 H41 V61 H23 V34 H4 Z"/></svg>';
export const CREDIT = '<p class="credit">Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, under the ODbL.</p>';
export const turnFor = (o, heading) => (typeof heading === 'number' ? turnNeeded(o.bearing, heading) : o.bearing);

function navScreen(v) {
  const n = v.nav;
  const top = `<header class="bar"><span>${esc(GAME_NAME)}</span><span><button class="link" data-act="have">What I have</button> <button class="link" data-act="mute">${v.muted ? 'Voice off' : 'Voice on'}</button></span></header>`;
  if (n.phase === 'finding') return `${top}<p class="you">Finding you</p><div class="where" id="where">...</div><p class="walk-note">Keep still a moment. Your ways appear here.</p>${CREDIT}`;
  if (n.phase === 'nowhere') {
    const title = { outside: 'Only New York City', nogps: 'No location' }[n.why] || 'No places near';
    const words = { outside: 'This map only covers New York City, and you are somewhere else.', nogps: LOCATION_WORDS[v.gps && v.gps.status] || 'Your phone has not given a location.' }[n.why] || 'Nothing with a name is close enough to walk to from here.';
    return `${top}<h1>${title}</h1>
<p>${esc(words)} Practice mode needs no map.</p>
<div class="row"><button class="primary" data-act="usePractice">Use practice mode</button>${n.why === 'empty' ? '<button data-act="newPlaces">Look again</button>' : ''}</div>${CREDIT}`;
  }
  const ways = n.options.map((o, i) => `<div class="way" data-way="${i}"><span class="arrow" style="--turn:${turnFor(o, n.heading).toFixed(0)}deg">${ARROW}</span><div class="num" id="dist-${i}">${formatDistance(o.dist)}</div><div class="what"><b>${esc(KIND_LABEL[o.kind] || 'Place')}</b> ${esc(o.name)}</div></div>`).join('');
  return `${top}
<p class="you">You are on</p>
<div class="where" id="where">${esc(n.where && n.where.label ? n.where.label : 'Off the named streets')}</div>
${ways}
<p class="north-up" id="north-up">${n.headingFrom ? '' : 'Arrows point north until you start walking.'}</p>
<p>${n.headingFrom === 'compass' || !v.canCompass ? '' : '<button class="link" data-act="compass">Turn on compass</button> '}<button class="link" data-act="newPlaces">Other places</button></p>
${CREDIT}`;
}

const LEVEL_NOTE = { success: 'found at success', slip: 'found at slip', fail: 'found at fail' };

function matrix(r) {
  const n = r.things.length;
  const head = r.things.map((t) => `<th scope="col">${icon(t, 'tiny')}</th>`).join('');
  const rows = r.things.map((row, i) => `<tr><th scope="row">${icon(row, 'tiny')}</th>${r.things.map((col, j) => {
    if (j <= i) return '<td class="none"></td>';
    const p = r.pairs.find((x) => x.a.id === row.id && x.b.id === col.id);
    return `<td class="cell ${p.state}">${p.state === 'combined' ? '●' : p.state === 'ready' ? '○' : ''}</td>`;
  }).join('')}</tr>`).join('');
  return `<table class="matrix" aria-hidden="true"><thead><tr><td></td>${head}</tr></thead><tbody>${rows}</tbody></table>`;
}

export const screens = {
  landing() {
    return `<div class="landing">
${landingPicture()}
<h1>${esc(GAME_NAME)}</h1>
<div class="row"><button class="primary big-button" data-act="enter">Start</button></div>
</div>`;
  },

  have(v) {
    const r = listWhatIHave(v.session, v.story);
    const done = r.pairs.filter((p) => p.state === 'combined');
    const ready = r.pairs.filter((p) => p.state === 'ready').length;
    return `${header(v, { inGame: false })}
<h1>What I have</h1>
<p>${r.foundCount} of ${r.things.length} things found.</p>
<ul class="things">
${r.things.map((t) => `<li class="thing ${t.state}" data-state="${t.state}">${icon(t)}<span class="label"><strong>${esc(t.name)}</strong><span class="small">${t.state === 'found' ? LEVEL_NOTE[t.level] : 'not found yet'}</span></span></li>`).join('')}
</ul>
<h2>Pairs</h2>
<p>${r.combinedCount} of ${r.pairTotal} pairs combined.${ready ? ` ${ready} more ${ready === 1 ? 'is' : 'are'} ready to try.` : ''}</p>
${matrix(r)}
<p class="small">A filled dot is a pair you combined. A ring is a pair you could combine now.</p>
${done.length ? `<ul class="lines pairs">${done.map((p) => `<li data-pair="combined">${icon(p.a, 'small')}${icon(p.b, 'small')}<span class="words">${esc(p.a.name)} with ${esc(p.b.name)}, <span class="small">${p.level}</span></span></li>`).join('')}</ul>` : '<p class="small">No pairs combined yet.</p>'}
<div class="row"><button class="primary" data-act="backFromHave">Back</button></div>`;
  },

  home(v) {
    const s = v.saved;
    return `${header(v, { inGame: false })}
<h1>${esc(GAME_NAME)}</h1>
<p>A surreal story you run through, or lift your way through. Everything in it was written in advance. Nothing is made up while you play.</p>
<p>You earn things by moving. Then you find out what they do when they meet each other.</p>
<div class="row"><button class="primary" data-act="runSetup">Run it</button><button data-act="workoutSetup">Lift it</button></div>
${s ? `<p><button class="link" data-act="resume">Continue your story (${s.mode === 'run' ? 'run' : 'workout'}, round ${s.session.round})</button></p>` : ''}
${coverage(v.story)}
<p class="small">No sign-in, no tracking, no network calls. Your game stays on this phone. Licence: GPL-3.0-only, built on ideas from propper and Clue Run. <a href="./ATTRIBUTION.txt">Attribution</a>, <a href="./LICENSE.txt">licence</a>.</p>`;
  },

  runSetup(v) {
    const st = v.settings;
    const gps = v.gps;
    return `${header(v, { inGame: false })}
<h1>Run it</h1>
<p>Each round you pick where to go, then hold a pace for a stretch. Hold it well and you find the thing cleanly. Ease off and the story slips.</p>
<h2>Pace to hold</h2>
${PACES.map((p) => `<label><input type="radio" name="pace" data-set="pace" value="${p.speed}" ${st.pace === p.speed ? 'checked' : ''}> ${p.label}, ${p.speed} m/s, about ${perKm(p.speed)} per km</label>`).join('')}
<h2>Length of each stretch</h2>
<select data-set="stretch" aria-label="Length of each stretch">${v.stretchOptions.map((o) => `<option value="${o}" ${st.stretch === o ? 'selected' : ''}>${o < 60 ? `${o} seconds` : `${o / 60} minute${o === 60 ? '' : 's'}`}</option>`).join('')}</select>
<h2>Where the speed comes from</h2>
<label><input type="radio" name="source" data-set="source" value="gps" ${st.source === 'gps' ? 'checked' : ''}> My phone's speed. It asks for location and keeps it on the phone.</label>
<label><input type="radio" name="source" data-set="source" value="practice" ${st.source === 'practice' ? 'checked' : ''}> Practice. A timer you can play standing still. Tap "Easing off" whenever you would slow down.</label>
${st.source === 'gps' ? locationBlock(v) : ''}
<div class="row"><button class="primary" data-act="beginRun" ${st.source === 'gps' && gps.status !== 'granted' ? 'disabled' : ''}>Begin</button><button data-act="home">Back</button></div>`;
  },

  workoutSetup(v) {
    const st = v.settings;
    return `${header(v, { inGame: false })}
<h1>Lift it</h1>
<p>Each round you pick a move. Everyone does the same move, then each player reports how it went: success, slip or fail. Between one and four players, and more can join any time.</p>
<h2>Players</h2>
<ul class="lines">${st.setupPlayers.map((n, i) => `<li>${esc(n)} <button class="link" data-act="removeSetupPlayer" data-i="${i}">remove</button></li>`).join('')}</ul>
${st.setupPlayers.length < MAX_PLAYERS ? `<div class="row"><input type="text" id="newname" placeholder="A name" aria-label="Player name" maxlength="20"><button data-act="addSetupPlayer">Add</button></div>` : ''}
<h2>Dumbbells between you</h2>
<select data-set="dumbbells" aria-label="Number of dumbbells">${[1, 2, 3, 4].map((n) => `<option value="${n}" ${st.dumbbells === n ? 'selected' : ''}>${n}</option>`).join('')}</select>
<p class="small">If there are more players than dumbbells, you take turns and the others copy the move without weight.</p>
<div class="row"><button class="primary" data-act="beginWorkout" ${st.setupPlayers.length ? '' : 'disabled'}>Begin</button><button data-act="home">Back</button></div>`;
  },

  opening(v) {
    return `${header(v, { inGame: true })}
<h1>${esc(GAME_NAME)}</h1>
${paras(v.story.opening.opening)}
<div class="row"><button class="primary" data-act="begin">Begin</button></div>`;
  },

  choose(v) {
    if (v.nav) return navScreen(v);
    const s = v.session;
    const run = s.mode === 'run';
    const canMix = s.found.length >= 2;
    return `${header(v, { inGame: true })}
<h1>Round ${s.round}</h1>
<p>${run ? 'Where to next? Each way leads to something different.' : 'Which move next? Each move leads to something different.'}</p>
<div class="stack">
${s.offer.map((id) => {
      const c = clueOf(v.story, id);
      if (run) return `<button class="choice" data-act="pick" data-clue="${id}">${icon(c)}<strong>${esc(c.name)}</strong><span>${esc(c.lead)}</span></button>`;
      const ex = exerciseFor(v.story, id);
      return `<button class="choice" data-act="pick" data-clue="${id}">${icon(c)}<strong>${esc(ex.name)}</strong><span>${esc(ex.reason)}</span><span>Leads to: ${esc(c.name)}. Knee-friendly swap: ${esc(ex.swap)}</span></button>`;
    }).join('')}
</div>
${s.mode === 'workout' ? `<p class="small">Players: ${s.players.map((p) => esc(p.name)).join(', ')}. ${s.players.length < MAX_PLAYERS ? '<button class="link" data-act="addPlayerPrompt">Add a player</button>' : ''}</p>${v.tmp.addingPlayer ? addPlayerForm() : ''}` : ''}
<hr>
<div class="row">
${canMix ? '<button data-act="openCombine">Combine two things</button>' : ''}
<button data-act="finish">End the story here</button>
</div>`;
  },

  effort(v) {
    const e = v.tmp.effort;
    const c = clueOf(v.story, v.session.current);
    return e.kind === 'run' ? runEffort(v, e, c) : workoutEffort(v, e, c);
  },

  report(v) {
    const s = v.session;
    const ex = exerciseFor(v.story, s.current);
    const reports = v.tmp.reports || {};
    const all = s.players.every((p) => reports[p.id]);
    return `${header(v, { inGame: true })}
<h1>How did it go?</h1>
<p>${esc(ex.name)}. Each player taps what happened.</p>
${s.players.map((p) => `<div class="who"><span class="name">${esc(p.name)}</span><span class="levels">${['success', 'slip', 'fail'].map((l) => `<button data-act="report" data-player="${p.id}" data-level="${l}" aria-pressed="${reports[p.id] === l}">${l}</button>`).join('')}</span></div>`).join('')}
<p class="small">${esc(GROUP_RULE)}</p>
${s.players.length < MAX_PLAYERS ? `<p><button class="link" data-act="addPlayerPrompt">Someone joined? Add a player</button></p>${v.tmp.addingPlayer ? addPlayerForm() : ''}` : ''}
<div class="row"><button class="primary" data-act="doneReport" ${all ? '' : 'disabled'}>Done</button></div>`;
  },

  found(v) {
    const s = v.session;
    const f = s.last;
    const r = recap(s, v.story);
    const left = !nothingLeftToFind(s, v.story);
    const canMix = s.found.some((a, i) => s.found.slice(i + 1).some((b) => canCombine(s, a.clue, b.clue)));
    return `${header(v, { inGame: true })}
<h1>${icon(clueOf(v.story, f.clue), 'inline')}${esc(f.name)}</h1>
<p class="meta">${LEVEL_WORD[f.level]}${v.tmp.note ? `. ${esc(v.tmp.note)}` : ''}</p>
${paras(f.text)}
<h2>What you know so far</h2>
${recapBlock(r)}
<div class="row">
${left ? '<button class="primary" data-act="next">Next round</button>' : '<button class="primary" data-act="finish">Finish the story</button>'}
${canMix ? '<button data-act="openCombine">Combine two things</button>' : ''}
${left ? '<button data-act="finish">End the story here</button>' : ''}
</div>`;
  },

  combine(v) {
    const s = v.session;
    const pick = v.tmp.pick || [];
    const ok = pick.length === 2 && canCombine(s, pick[0], pick[1]);
    const done = s.combined;
    const shown = v.tmp.shown;
    return `${header(v, { inGame: true })}
<h1>Combine two things</h1>
<p>Pick any two things you have found. Every pair does something. The result depends on how well you found them: it plays at the lower of the two levels.</p>
<div class="stack">
${s.found.map((f) => `<button class="choice" data-act="toggle" data-clue="${f.clue}" aria-pressed="${pick.includes(f.clue)}">${icon(clueOf(v.story, f.clue))}<strong>${esc(clueOf(v.story, f.clue).name)}</strong><span>found at: ${f.level}</span></button>`).join('')}
</div>
<div class="row"><button class="primary" data-act="doCombine" ${ok ? '' : 'disabled'}>${pick.length === 2 && !ok ? 'Already combined' : 'Combine'}</button><button data-act="backFromCombine">Back</button></div>
${shown ? `<hr><h2>${esc(shown.title)}</h2><p class="meta">${LEVEL_WORD[shown.level]}</p>${paras(shown.text)}` : ''}
${done.length ? `<hr><p class="small">Already combined (tap to read again):</p><ul class="lines">${done.map((c) => `<li><button class="link" data-act="replay" data-key="${c.key}">${esc(clueOf(v.story, c.a).name)} with ${esc(clueOf(v.story, c.b).name)}</button> <span class="small">${c.level}</span></li>`).join('')}</ul>` : ''}`;
  },

  recap(v) {
    const r = recap(v.session || { found: [], combined: [] }, v.story);
    return `${header(v, { inGame: false })}
<h1>What you know so far</h1>
${recapBlock(r)}
<div class="row"><button class="primary" data-act="backFromRecap">Back</button></div>`;
  },

  ended(v) {
    const s = v.session;
    const e = s.ending;
    return `${header(v, { inGame: false })}
<h1>${esc(e.name)}</h1>
${paras(e.text)}
<hr>
<p class="small">You found ${s.found.length} of ${v.story.clues.length} things and combined ${s.combined.length} pair${s.combined.length === 1 ? '' : 's'}.</p>
<div class="row"><button class="primary" data-act="again">Play again</button></div>`;
  },
};

function locationBlock(v) {
  const g = v.gps;
  const words = LOCATION_WORDS[g.status];
  const steps = locationSteps(g.status, v.browser);
  const speed = g.status === 'granted' && g.speed != null ? `Location is on. Speed now: ${g.speed.toFixed(1)} m/s.` : words;
  return `<div id="gps-status" class="location">
${words ? `<p>${esc(speed)}</p>` : '<p class="small">Your phone will ask once. Nothing leaves the phone.</p>'}
${steps.length ? `<ol>${steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
<div class="row">${g.status === 'asking' || g.status === 'granted' ? '' : `<button class="primary" data-act="useLocation">${g.status === 'idle' ? 'Use my location' : 'Try again'}</button>`}<button data-act="usePractice">Use practice mode instead</button></div>
</div>`;
}

const recapBlock = (r) => (r.lines.length ? `<p>${esc(r.intro)}</p><ul class="lines">${r.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul><p><button class="link" data-act="speakRecap">Read it aloud</button></p>` : `<p>${esc(r.intro)}</p>`);

const addPlayerForm = () => `<div class="row"><input type="text" id="newname" placeholder="A name" aria-label="Player name" maxlength="20"><button data-act="addPlayer">Add</button></div>`;

function runEffort(v, e, c) {
  const st = v.settings;
  return `${header(v, { inGame: false })}
<h1>${esc(c.name)}</h1>
<p>${esc(c.lead)}</p>
<p class="meta">Hold ${st.pace} m/s (about ${perKm(st.pace)} per km) for ${st.stretch < 60 ? `${st.stretch} seconds` : mmss(st.stretch)}. ${st.source === 'gps' ? 'Using your phone\'s speed.' : 'Practice mode: no movement needed.'}</p>
${e.started ? `
<div class="big" id="clock">${mmss(e.stretch - e.hold.elapsed)}</div>
<p class="meta" id="held">${heldText(e)}</p>
<p class="say" id="line">${esc(e.text || '')}</p>
${st.source === 'practice' ? `<div class="row"><button id="easing" data-act="easing" aria-pressed="${e.easing}">Easing off</button></div>` : '<p class="meta" id="speed"></p>'}
` : `
<div class="row"><button class="primary" data-act="startEffort">Start the stretch</button><button data-act="backToChoose">Choose again</button></div>`}`;
}

export const heldText = (e) => `Held the pace for ${Math.round(e.hold.held)} of ${Math.round(e.hold.elapsed)} seconds so far. ${e.inBand ? 'Holding.' : 'Not holding.'}`;

function workoutEffort(v, e, c) {
  const ex = e.ex;
  const s = v.session;
  const names = (ids) => ids.map((id) => esc(s.players.find((p) => p.id === id).name)).join(', ');
  const turn = e.turns[e.turn];
  const shared = e.turns.length > 1;
  return `${header(v, { inGame: false })}
<h1>${esc(ex.name)}</h1>
<p>${esc(ex.reason)}</p>
<p><strong>Do:</strong> ${esc(ex.doText)}</p>
<p><strong>Knee-friendly swap:</strong> ${esc(ex.swap)}</p>
<p class="meta">Everyone does this same move for ${ex.seconds} seconds.${shared ? ` Not enough dumbbells for everyone at once, so there are ${e.turns.length} turns.` : ''}</p>
${shared ? `<p class="meta" id="turn">Turn ${e.turn + 1} of ${e.turns.length}: ${names(turn.holders)} hold${turn.holders.length === 1 ? 's' : ''} the weights. ${turn.mirrors.length ? `${names(turn.mirrors)} copy the move with no weight.` : ''}</p>` : ''}
${e.started ? `
<div class="big" id="clock">${mmss(e.remaining)}</div>
<p class="say" id="line">${esc(e.text || '')}</p>
<div class="row"><button data-act="setDone">Set done</button></div>
` : e.between ? `
<p class="say">Pass the weights.</p>
<div class="row"><button class="primary" data-act="startEffort">Start turn ${e.turn + 1}</button></div>
` : `
<div class="row"><button class="primary" data-act="startEffort">Start the set</button><button data-act="backToChoose">Choose again</button></div>`}`;
}

export { planTurns };
