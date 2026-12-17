import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { tinyStory } from '../30-tell-the-story/05-a-tiny-story.fixture.js';
import { startSession, begin, chooseLead, finishEffort, nextRound, combine } from '../30-tell-the-story/30-play-the-session.js';
import { screens } from './50-draw-the-screens.js';
import { GAME_NAME } from './05-name-the-game.js';
import { LOCATION_WORDS } from './30-feel-the-pace.js';

const story = tinyStory();
const base = { story, settings: { pace: 2.2, stretch: 60, source: 'practice', dumbbells: 2, setupPlayers: ['Player 1'] }, tmp: {}, gps: { status: 'idle', speed: null, at: 0 }, saved: null, muted: false, stretchOptions: [20, 60] };
const two = () => {
  let s = begin(startSession(story, { mode: 'run' }), story);
  s = finishEffort(chooseLead(s, s.offer[0]), story, 'success');
  s = nextRound(s, story);
  s = finishEffort(chooseLead(s, s.offer[0]), story, 'slip');
  return s;
};
const count = (html, re) => (html.match(re) || []).length;

test('"What I have" shows every thing with its icon and its text label', () => {
  const html = screens.have({ ...base, session: two() });
  for (const c of story.clues) {
    assert.ok(html.includes(c.name), `label for ${c.id}`);
    assert.ok(html.includes(c.icon), `icon for ${c.id}`);
  }
});

test('"What I have" says found (with the level), missing, and which pairs are combined', () => {
  let s = two();
  const html0 = screens.have({ ...base, session: s });
  assert.equal(count(html0, /data-state="found"/g), 2);
  assert.equal(count(html0, /data-state="missing"/g), 2);
  assert.match(html0, /found at success/);
  assert.match(html0, /found at slip/);
  assert.match(html0, /not found yet/);
  assert.match(html0, /0 of 6 pairs combined/);
  const [x, y] = s.found.map((f) => f.clue);
  s = combine(s, story, x, y);
  const html1 = screens.have({ ...base, session: s });
  assert.match(html1, /1 of 6 pairs combined/);
  assert.equal(count(html1, /data-pair="combined"/g), 1);
  assert.match(html1, /with .*\bslip\b/);
});

test('"What I have" opens with no game started and shows everything missing', () => {
  const html = screens.have({ ...base, session: null });
  assert.equal(count(html, /data-state="missing"/g), 4);
  assert.match(html, /0 of 6 pairs combined/);
});

test('the landing screen is the name, a drawing of running, and one button', () => {
  const html = screens.landing(base);
  assert.equal(count(html, /<h1>/g), 1);
  assert.ok(html.includes(`<h1>${GAME_NAME}</h1>`));
  assert.match(html, /<svg[^>]*viewBox/);
  assert.equal(count(html, /<button/g), 1);
  assert.match(html, /data-act="enter"/);
  assert.doesNotMatch(html, /<p>/, 'only the name and the picture');
});

test('the page title and the header both come from the one name constant', () => {
  assert.ok(screens.home(base).includes(`<h1>${GAME_NAME}</h1>`));
  assert.ok(screens.home(base).includes(`<span>${GAME_NAME}</span>`));
  const root = fileURLToPath(new URL('..', import.meta.url));
  assert.match(readFileSync(join(root, '40-show-the-game/index.html'), 'utf8'), /<title>\{\{GAME_NAME\}\}<\/title>/);
});

test('the name is written in exactly one line of code in the whole project', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const hits = [];
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      if (f === 'node_modules' || f === 'dist' || f.startsWith('.')) continue;
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(js|html|css|json)$/.test(f) && !/\.test\.js$/.test(f)) {
        readFileSync(p, 'utf8').split('\n').forEach((l, i) => { if (l.includes('Long Tuesday')) hits.push(`${relative(root, p)}:${i + 1}`); });
      }
    }
  };
  walk(root);
  assert.deepEqual(hits, ['40-show-the-game/05-name-the-game.js:2']);
});

test('the run setup offers a "Use my location" button and says what happened in plain words', () => {
  const gpsSetup = { ...base, settings: { ...base.settings, source: 'gps' } };
  assert.match(screens.runSetup(gpsSetup), /data-act="useLocation"/);
  for (const status of ['asking', 'granted', 'declined', 'blocked', 'unavailable', 'timeout', 'insecure', 'unsupported']) {
    const html = screens.runSetup({ ...gpsSetup, gps: { status, speed: null, at: 0 }, browser: 'safari' });
    assert.ok(html.includes(LOCATION_WORDS[status].replace(/'/g, '&#39;')) || html.includes(LOCATION_WORDS[status]), status);
    assert.match(html, /data-act="usePractice"/, `${status}: practice is always offered`);
  }
  assert.doesNotMatch(screens.runSetup({ ...gpsSetup, gps: { status: 'blocked', speed: null, at: 0 } }), /refused/i);
});

// ---- walking screens ----
import { newNav, withOptions, withWhere, withHeading, withNowhere, step } from '../35-find-your-way/60-follow-the-walk.js';
const run = () => begin(startSession(story, { mode: 'run' }), story);
const here = { lat: 40.7308, lon: -73.9973 };
const opts = [
  { thing: 'a', kind: 'green', name: 'Union Square Park', lat: 40.7359, lon: -73.9911, fit: true },
  { thing: 'b', kind: 'transit', name: '8th Street–New York University', lat: 40.7305, lon: -73.9923, fit: true },
  { thing: 'c', kind: 'corner', name: '5th Avenue & East 9th Street', lat: 40.7335, lon: -73.9945, fit: false },
];
const walking = (extra = {}) => withWhere(withOptions(step(newNav(), { ...here, t: 0, accuracy: 5 }, { pace: 2 }).nav, opts), { label: 'Washington Square North' });

test('walking, the screen shows where you are, three ways with arrows and distances, and no choice buttons', () => {
  const html = screens.choose({ ...base, session: run(), nav: walking(), canCompass: true });
  assert.match(html, /<div class="where" id="where">Washington Square North<\/div>/);
  assert.equal(count(html, /data-way="/g), 3);
  assert.equal(count(html, /class="arrow"/g), 3);
  assert.match(html, /id="dist-0">\d+(\.\d)? (ft|mi)</);
  assert.ok(html.includes('Union Square Park') && html.includes('Subway') && html.includes('Park'));
  assert.doesNotMatch(html, /data-act="pick"/);
  assert.doesNotMatch(html, /Each way leads to something different|Round \d/);
});

test('the arrow points at the bearing, and turns with the compass', () => {
  const nav = walking();
  const b0 = Math.round(nav.options[0].bearing);
  assert.match(screens.choose({ ...base, session: run(), nav }), new RegExp(`--turn:${b0}deg`), 'no heading yet: north is up');
  const turned = withHeading(nav, 90, 'compass');
  const t = Math.round(((nav.options[0].bearing - 90 + 540) % 360) - 180);
  assert.match(screens.choose({ ...base, session: run(), nav: turned }), new RegExp(`--turn:${t}deg`));
});

test('the walking screen credits OpenStreetMap and says so before there is a compass', () => {
  const html = screens.choose({ ...base, session: run(), nav: walking(), canCompass: true });
  assert.match(html, /© <a href="https:\/\/www\.openstreetmap\.org\/copyright">OpenStreetMap contributors<\/a>, under the ODbL/);
  assert.match(html, /Arrows point north until you start walking/);
  assert.match(html, /data-act="compass"/);
});

test('before the first reading, outside the map, and with nothing near each say so plainly and offer practice', () => {
  assert.match(screens.choose({ ...base, session: run(), nav: newNav() }), /Finding you/);
  const out = screens.choose({ ...base, session: run(), nav: withNowhere(newNav(), 'outside') });
  assert.match(out, /Only New York City/);
  assert.match(out, /data-act="usePractice"/);
  const empty = screens.choose({ ...base, session: run(), nav: withNowhere(newNav(), 'empty') });
  assert.match(empty, /No places near/);
  assert.match(empty, /data-act="newPlaces"/);
});

test('practice mode keeps the buttons: without a walk the choose screen is the old one', () => {
  const html = screens.choose({ ...base, session: run(), nav: null });
  assert.equal(count(html, /data-act="pick"/g), 3);
});

test('the look is two tones: black and electric yellow, and nothing else, in the page and the pictures', () => {
  const dir = fileURLToPath(new URL('.', import.meta.url));
  const css = readFileSync(join(dir, '10-look-brutal.css'), 'utf8');
  const colors = new Set((css.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g) || []).map((c) => c.toLowerCase()));
  assert.deepEqual([...colors].sort(), ['#0a0a0a', '#ffe500']);
  assert.doesNotMatch(css, /box-shadow|text-shadow|gradient|opacity|border-radius:\s*[1-9]/);
  const art = readFileSync(join(dir, '45-draw-the-landing.js'), 'utf8');
  assert.doesNotMatch(art, /#[0-9a-f]{3,6}|opacity|rgb/i);
  for (const f of readdirSync(join(dir, '../10-write-the-story/20-find-things')).filter((x) => x.endsWith('.svg'))) {
    assert.doesNotMatch(readFileSync(join(dir, '../10-write-the-story/20-find-things', f), 'utf8'), /#[0-9a-f]{3,6}|opacity|rgb/i, f);
  }
});
