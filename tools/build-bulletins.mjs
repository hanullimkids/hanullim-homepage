// Builds bulletins/index.json from the PDF files in bulletins/.
// The date comes from the file name: 2026-12-20.pdf, 20261220.pdf, 2026.12.20 주보.pdf, 주보_2026-12-20.pdf ...
// A file without a date in its name uses the date it was first added to git.
// An uploaded PDF replaces an archive entry of the same date.
// Run: node tools/build-bulletins.mjs   (the GitHub Action runs it on every upload)
import { readdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const dir = 'bulletins';
const files = readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.pdf'));

function dateOf(name) {
  const m = name.match(/(20\d{2})[-._ ]?(\d{1,2})[-._ ]?(\d{1,2})/);
  if (m) {
    const [, y, mo, d] = m;
    const iso = `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
    if (!Number.isNaN(Date.parse(iso))) return iso;
  }
  try {
    const out = execFileSync('git', ['log', '--diff-filter=A', '--format=%cs', '--', `${dir}/${name}`], { encoding: 'utf8' }).trim().split('\n').pop();
    if (out) return out;
  } catch {}
  return new Date().toISOString().slice(0, 10);
}

// bulletins/archive.json: earlier bulletins kept on the old site (date and address), shown in the same list
const archive = existsSync(`${dir}/archive.json`) ? JSON.parse(readFileSync(`${dir}/archive.json`, 'utf8')) : [];
const uploaded = files.map((f) => ({ date: dateOf(f), file: `${dir}/${encodeURIComponent(f)}` }));
const dates = new Set(uploaded.map((b) => b.date));
const list = [...uploaded, ...archive.filter((b) => !dates.has(b.date))]
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

writeFileSync(`${dir}/index.json`, JSON.stringify(list, null, 2) + '\n');
console.log(`bulletins/index.json: ${list.length} bulletins, latest ${list[0]?.date ?? 'none'}`);
