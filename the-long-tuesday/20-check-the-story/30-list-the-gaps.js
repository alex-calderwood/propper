// npm run check — lists every missing piece of writing. Exits 1 if any.
import { fileURLToPath } from 'node:url';
import { readStory } from './10-read-the-writing.js';
import { findTheGaps } from './20-find-the-gaps.js';

const dir = fileURLToPath(new URL('../10-write-the-story', import.meta.url));
const story = readStory(dir);
const r = findTheGaps(story);

console.log(`${story.clues.length} things to find, ${story.endings.length} endings, ${story.exercises.length} moves.`);
console.log(`Pair writing: ${r.pairDone} of ${r.pairTotal} passages written.`);
if (r.gaps.length === 0) {
  console.log('Nothing is missing.');
} else {
  console.log(`\n${r.gaps.length} gap(s):`);
  for (const g of r.gaps) console.log(`  - ${g.what}${g.where ? `   [${g.where}]` : ''}`);
  process.exit(1);
}
