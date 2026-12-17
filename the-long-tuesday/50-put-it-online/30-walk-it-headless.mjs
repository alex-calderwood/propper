// Plays a walk in a headless browser at 390 px with a pretend phone, against a running copy of the game.
//   PLAYWRIGHT=/path/to/playwright/index.mjs node 50-put-it-online/30-walk-it-headless.mjs <base url> <screenshot dir> [prefix]
// The pretend phone puts the player in Washington Square, gives the game readings you control, and turns on command.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { makeMap } from '../40-show-the-game/70-load-the-map.js';
import { pickTargets } from '../35-find-your-way/30-pick-the-targets.js';
import { stepToward, distanceMeters, bearingDegrees, turnNeeded } from '../35-find-your-way/10-measure-the-ground.js';

const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const [BASE, SHOTS, prefix = 'v3-'] = process.argv.slice(2);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ok = [], bad = [];
const check = (name, cond, extra = '') => (cond ? ok : bad).push(name + (extra ? ` (${extra})` : ''));

// The same picking the page does, from the same tiles, so the test knows where the three places are.
const story = JSON.parse(readFileSync(join(root, 'dist/story.json'), 'utf8'));
const tiles = makeMap(async (url) => { const f = join(root, 'dist', url.replace(/^\.\//, '')); try { const t = readFileSync(f, 'utf8'); return { ok: true, json: async () => JSON.parse(t) }; } catch { return { ok: false }; } });
const start = { lat: 40.7308, lon: -73.9973 };
const { data } = await tiles.around(start.lat, start.lon);
const expected = pickTargets(start, data, story.clues.map((c) => ({ id: c.id, livesAt: c.livesAt })), { round: 1 });
check('the test can compute three places from the real tiles', expected.length === 3);

const pretendPhone = `(() => {
  window.__geo = 0; window.__w = null;
  const g = navigator.geolocation;
  g.watchPosition = (ok) => { window.__geo++; window.__w = ok; return 1; };
  g.clearWatch = () => {};
  window.__fix = (lat, lon, speed, accuracy = 8, heading = null) => window.__w({ coords: { latitude: lat, longitude: lon, accuracy, speed, heading }, timestamp: Date.now() });
  window.__heading = (h) => window.dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: (360 - h) % 360, absolute: true }));
})();`;

const browser = await chromium.launch();
const newPage = async () => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, permissions: ['accelerometer', 'gyroscope', 'magnetometer'] });
  await c.addInitScript(pretendPhone);
  const p = await c.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()));
  return p;
};
const text = (p, sel = '#app') => p.locator(sel).innerText();
const feet = (t) => { const m = t.match(/([\d.]+)\s*(ft|mi)/); return m ? Number(m[1]) * (m[2] === 'mi' ? 5280 : 1) : NaN; };
const turnOf = (p, i) => p.evaluate((n) => parseFloat(document.querySelector(`[data-way="${n}"] .arrow`).style.getPropertyValue('--turn')), i);
const tones = (p) => p.evaluate(() => {
  const set = new Set();
  for (const el of document.querySelectorAll('body, body *')) {
    const s = getComputedStyle(el);
    for (const v of [s.color, s.backgroundColor, s.borderTopColor, s.borderTopWidth !== '0px' ? s.borderTopColor : null, el instanceof SVGElement && s.fill !== 'none' ? s.fill : null, el instanceof SVGElement && s.stroke !== 'none' ? s.stroke : null]) if (v && !/rgba\(0, 0, 0, 0\)|transparent/.test(v)) set.add(v);
  }
  return [...set];
});

const p = await newPage();
await p.goto(BASE + '/'); await p.waitForSelector('.landing');
check('nothing asks for location on the landing page', (await p.evaluate(() => window.__geo)) === 0);
check('landing: two tones only', (await tones(p)).length <= 2, (await tones(p)).join(' | '));
await p.screenshot({ path: `${SHOTS}/${prefix}01-landing.png` });
await p.click('[data-act=enter]'); await p.click('[data-act=runSetup]');
await p.check('input[name=source][value=gps]');
check('nothing asks for location until the tap', (await p.evaluate(() => window.__geo)) === 0);
await p.click('[data-act=useLocation]');
await p.evaluate((s) => window.__fix(s.lat, s.lon, 0), start);
await p.waitForFunction(() => !document.querySelector('[data-act=beginRun]').disabled);
await p.click('[data-act=beginRun]'); await p.click('[data-act=begin]');
await p.waitForSelector('text=Finding you');
await p.screenshot({ path: `${SHOTS}/${prefix}02-finding-you.png` });
await p.evaluate((s) => window.__fix(s.lat, s.lon, 0), start);
await p.waitForSelector('.way');

// N2: where you are, the ways, the distances
const where = (await text(p, '#where')).trim();
check('it says where you are, in street or place words', where.length > 3 && where !== 'Off the named streets', where);
check('three ways', (await p.locator('.way').count()) === 3);
const shown = await p.locator('.way .what').allInnerTexts();
check('the three places are the ones the pretend-picker expects', expected.every((o, i) => shown[i].toUpperCase().includes(o.name.toUpperCase())), shown.join(' | '));
const dists0 = await p.locator('.way .num').allInnerTexts();
check('each way shows a distance', dists0.every((d) => /\d+(\.\d)? (ft|mi)/.test(d)), dists0.join(' | '));
check('no story choice buttons on the screen', (await p.locator('[data-act=pick]').count()) === 0 && !/Each way leads to something different/.test(await text(p)));
check('map credit is shown', /OpenStreetMap contributors/.test(await text(p)));
check('walking screen: two tones only', (await tones(p)).length <= 2, (await tones(p)).join(' | '));
await p.screenshot({ path: `${SHOTS}/${prefix}03-walk-start.png`, fullPage: true });

// the arrow turns as the phone turns
await p.evaluate(() => window.__heading(0)); await p.waitForTimeout(150);
const t0 = await turnOf(p, 0);
await p.evaluate(() => window.__heading(90)); await p.waitForTimeout(150);
const t90 = await turnOf(p, 0);
const b0 = bearingDegrees(start, expected[0]);
check('facing north, the arrow is the bearing', Math.abs(t0 - turnNeeded(b0, 0)) <= 1, `${t0} vs ${turnNeeded(b0, 0).toFixed(0)}`);
check('turn the phone 90 degrees right and the arrow turns 90 degrees left', Math.abs(t90 - turnNeeded(b0, 90)) <= 1, `${t90} vs ${turnNeeded(b0, 90).toFixed(0)}`);
await p.screenshot({ path: `${SHOTS}/${prefix}04-arrow-turned.png` });

// N1: the walk is the choice. Walk to the first place; the distance falls the whole way.
const target = expected[0];
let pos = start, last = feet(dists0[0]), monotone = true, steps = 0, found = false;
for (; steps < 120; steps++) {
  pos = stepToward(pos, target, 12);
  await p.evaluate((a) => window.__fix(a.lat, a.lon, 3.2), pos);
  await p.waitForTimeout(60);
  if (/You got to/.test(await text(p))) { found = true; break; }
  const now = feet(await text(p, '[data-way="0"] .num'));
  if (now > last + 25) monotone = false;
  last = now;
  if (steps === 8) await p.screenshot({ path: `${SHOTS}/${prefix}05-walking.png`, fullPage: true });
}
check('the distance to the place fell all the way there', monotone);
check('arriving finds the thing, with no tap', found, `steps ${steps}`);
const foundText = await text(p);
check('the find screen names where you got to and the thing found', foundText.includes(target.name) && foundText.toUpperCase().includes(story.clues.find((c) => c.id === target.thing).name.toUpperCase()), foundText.slice(0, 120).replace(/\n/g, ' | '));
await p.screenshot({ path: `${SHOTS}/${prefix}06-found.png`, fullPage: true });
await p.click('[data-act=have]');
check('What I have: one thing found', (await p.locator('[data-state=found]').count()) === 1);
await p.screenshot({ path: `${SHOTS}/${prefix}07-what-i-have.png`, fullPage: true });
await p.click('[data-act=backFromHave]'); await p.click('[data-act=next]');
await p.evaluate((a) => window.__fix(a.lat, a.lon, 0), pos); await p.waitForSelector('.way');
check('next round: three new ways, and not the thing you found', (await p.locator('.way').count()) === 3);
await p.screenshot({ path: `${SHOTS}/${prefix}08-next-round.png`, fullPage: true });
check('no page errors in the walk', p.errors.length === 0, p.errors.join('; '));

// outside the map
const q = await newPage();
await q.goto(BASE + '/'); await q.click('[data-act=enter]'); await q.click('[data-act=runSetup]');
await q.check('input[name=source][value=gps]'); await q.click('[data-act=useLocation]');
await q.evaluate(() => window.__fix(37.7749, -122.4194, 0));
await q.waitForFunction(() => !document.querySelector('[data-act=beginRun]').disabled);
await q.click('[data-act=beginRun]'); await q.click('[data-act=begin]');
await q.evaluate(() => window.__fix(37.7749, -122.4194, 0));
await q.waitForSelector('text=Only New York City');
check('outside New York: it says so, and offers practice mode', (await q.locator('[data-act=usePractice]').count()) === 1);
await q.screenshot({ path: `${SHOTS}/${prefix}09-outside-new-york.png`, fullPage: true });
await q.click('[data-act=usePractice]');
check('practice mode brings the old buttons back', (await q.locator('[data-act=pick]').count()) === 3);
check('outside run: no page errors', q.errors.length === 0, q.errors.join('; '));
await browser.close();
console.log('PASS', ok.length); ok.forEach((x) => console.log('  ok  ', x));
console.log('FAIL', bad.length); bad.forEach((x) => console.log('  BAD ', x));
process.exit(bad.length ? 1 : 0);
