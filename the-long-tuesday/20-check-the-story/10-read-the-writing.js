// Reads the plain-text writing in 10-write-the-story/ into one story object.
// Files are Markdown with a small front matter block (key: value) and
// "## section" headings. No dependencies.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const scalar = (v) => {
  v = v.trim();
  if (/^-?(\d+\.?\d*|\.\d+)$/.test(v)) return Number(v);
  if (v === 'null' || v === '~' || v === '') return v === '' ? '' : null;
  return v;
};

const inlineList = (v) =>
  v.slice(1, -1).split(',').map((s) => s.trim()).filter((s) => s !== '');

export function parseWritingFile(raw) {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  let meta = {};
  let body = text;
  const m = text.match(/^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)([\s\S]*)$/);
  if (m) {
    body = m[2];
    let listKey = null;
    for (const line of m[1].split('\n')) {
      if (/^\s*#/.test(line) || line.trim() === '') continue;
      const dash = line.match(/^\s*-\s+(.*)$/);
      if (dash && listKey) { meta[listKey].push(scalar(dash[1])); continue; }
      const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
      if (!kv) continue;
      const [, key, value] = kv;
      if (value.trim() === '') { meta[key] = []; listKey = key; continue; }
      listKey = null;
      meta[key] = value.trim().startsWith('[') && value.trim().endsWith(']') ? inlineList(value.trim()) : scalar(value);
    }
  }
  const sections = {};
  let name = null;
  let buf = [];
  const flush = () => {
    if (name === null) return;
    const lines = buf.join('\n').trim().split('\n');
    const nonBlank = lines.filter((l) => l.trim() !== '');
    if (nonBlank.length && nonBlank.every((l) => /^\s*-\s+/.test(l))) {
      sections[name] = nonBlank.map((l) => l.replace(/^\s*-\s+/, '').trim());
    } else {
      sections[name] = buf.join('\n').trim()
        .split(/\n\s*\n/).map((p) => p.split('\n').map((l) => l.trim()).filter(Boolean).join(' '))
        .filter(Boolean).join('\n\n');
    }
  };
  for (const line of body.split('\n')) {
    const h = line.match(/^##\s+(.+?)\s*$/);
    if (h) { flush(); name = h[1].toLowerCase(); buf = []; } else buf.push(line);
  }
  flush();
  return { meta, sections };
}

const FOLDERS = {
  opening: '10-open-the-story',
  clues: '20-find-things',
  pairs: '30-combine-things',
  exercises: '40-choose-moves',
  endings: '50-end-the-story',
};

const textFiles = (dir) =>
  existsSync(dir)
    ? readdirSync(dir).filter((f) => f.endsWith('.md') && !/^(README|_)/i.test(f)).sort()
    : [];

const ENDING_KEYS = ['id', 'name', 'pairs', 'min_pairs', 'min_avg', 'lean'];
const str = (v) => (typeof v === 'string' ? v : '');
const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()) : []);
const levelsOf = (s) => ({ success: str(s.success), slip: str(s.slip), fail: str(s.fail) });

export function readStory(root) {
  const readAll = (folder) =>
    textFiles(join(root, FOLDERS[folder])).map((f) => ({
      file: `${FOLDERS[folder]}/${f}`,
      ...parseWritingFile(readFileSync(join(root, FOLDERS[folder], f), 'utf8')),
    }));

  const openFile = readAll('opening')[0];
  const o = openFile ? openFile.sections : {};
  const opening = {
    opening: str(o.opening),
    recapIntro: str(o['recap-intro']),
    recapEmpty: str(o['recap-empty']),
    file: openFile ? openFile.file : `${FOLDERS.opening}/opening.md`,
  };

  // A thing's icon is the .svg drawing with the same file name, beside its .md file.
  const iconOf = (file) => {
    const p = join(root, file.replace(/\.md$/, '.svg'));
    return existsSync(p) ? readFileSync(p, 'utf8').trim() : '';
  };

  const clues = readAll('clues').map((f) => ({
    id: str(f.meta.id),
    name: str(f.meta.name),
    icon: iconOf(f.file),
    livesAt: list(f.meta.lives_at),
    lead: str(f.sections.lead),
    lines: list(f.sections.lines),
    levels: levelsOf(f.sections),
    recap: str(f.sections.recap),
    file: f.file,
  }));
  const order = clues.map((c) => c.id);

  const pairs = readAll('pairs').map((f) => ({
    clues: list(f.meta.clues),
    lean: str(f.meta.lean),
    levels: levelsOf(f.sections),
    recap: str(f.sections.recap),
    file: f.file,
  }));

  const exercises = readAll('exercises').map((f) => ({
    id: str(f.meta.id),
    name: str(f.meta.name),
    finds: str(f.meta.finds),
    seconds: typeof f.meta.seconds === 'number' ? f.meta.seconds : 0,
    doText: str(f.meta.do),
    reason: str(f.sections.reason),
    swap: str(f.sections.swap),
    lines: list(f.sections.lines),
    file: f.file,
  }));

  const endings = readAll('endings').map((f) => ({
    id: str(f.meta.id),
    name: str(f.meta.name),
    pairs: list(f.meta.pairs),
    minPairs: f.meta.min_pairs === undefined ? 0 : f.meta.min_pairs,
    minAvg: f.meta.min_avg === undefined ? 0 : f.meta.min_avg,
    unknownKeys: Object.keys(f.meta).filter((k) => !ENDING_KEYS.includes(k)),
    lean: str(f.meta.lean) || null,
    text: str(f.sections.ending),
    file: f.file,
  }));

  return { opening, clues, order, pairs, exercises, endings };
}
