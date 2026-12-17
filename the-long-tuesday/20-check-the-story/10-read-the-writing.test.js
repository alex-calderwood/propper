import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseWritingFile, readStory } from './10-read-the-writing.js';

test('reads front matter values, inline lists and dash lists', () => {
  const f = parseWritingFile(`---
id: umbrella
clues: [umbrella, door]
seconds: 40
tags:
- one
- two
---
## success
First line
continues here.

Second paragraph.

## lines
- a line
- another line
`);
  assert.equal(f.meta.id, 'umbrella');
  assert.deepEqual(f.meta.clues, ['umbrella', 'door']);
  assert.equal(f.meta.seconds, 40);
  assert.deepEqual(f.meta.tags, ['one', 'two']);
  assert.equal(f.sections.success, 'First line continues here.\n\nSecond paragraph.');
  assert.deepEqual(f.sections.lines, ['a line', 'another line']);
});

test('a value may contain a colon', () => {
  const f = parseWritingFile('---\ndo: 6 slow reps: stop at the top\n---\n');
  assert.equal(f.meta.do, '6 slow reps: stop at the top');
});

test('a file with no front matter is still read, with no meta', () => {
  const f = parseWritingFile('## success\nHello.\n');
  assert.deepEqual(f.meta, {});
  assert.equal(f.sections.success, 'Hello.');
});

test('a byte order mark at the start of a file does not hide the front matter', () => {
  const f = parseWritingFile('\uFEFF---\nid: x\n---\n## success\nHi.\n');
  assert.equal(f.meta.id, 'x');
});
test('a number-like id stays text; a leading-dot number is a number', () => {
  const f = parseWritingFile('---\nmin_avg: .5\n---\n');
  assert.equal(f.meta.min_avg, 0.5);
});

test('a thing\'s icon is the .svg file with the same name beside its .md file; a thing with none gets an empty icon', () => {
  const root = mkdtempSync(join(tmpdir(), 'read-icons-'));
  const dir = join(root, '20-find-things');
  mkdirSync(dir);
  writeFileSync(join(dir, '10-one.md'), '---\nid: one\nname: One\n---\n## lead\nx\n');
  writeFileSync(join(dir, '10-one.svg'), '<svg viewBox="0 0 64 64"><path d="M1 1"/></svg>\n');
  writeFileSync(join(dir, '20-two.md'), '---\nid: two\nname: Two\n---\n## lead\ny\n');
  const story = readStory(root);
  assert.equal(story.clues[0].icon, '<svg viewBox="0 0 64 64"><path d="M1 1"/></svg>');
  assert.equal(story.clues[1].icon, '');
});
