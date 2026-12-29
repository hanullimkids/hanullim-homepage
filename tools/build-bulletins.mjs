// Builds bulletins/index.json from the PDF files in bulletins/.
// The date comes from the file name: 2026-12-20.pdf, 20261220.pdf, 2026.12.20 주보.pdf, 주보_2026-12-20.pdf ...
// A file without a date in its name uses the date it was first added to git.
// An uploaded PDF replaces an archive entry of the same date.
// It also reads the newest bulletin's 교회소식 and 교회일정 pages, so the news page updates by itself,
// turns the pastor's columns into columns/all.json — from each bulletin PDF's 목회칼럼 panel by itself,
// or from a file in columns/ (2026-12-20.docx, or 2026-12-20 제목.txt), which wins when both exist,
// and reads the newest sermons from the church's YouTube 주일 설교 playlist.
// Run: node tools/build-bulletins.mjs   (the GitHub Action runs it on every upload)
import { readdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { readPanels, newsFromPanels, columnFromPanels, makeJoiner, hideMeetingCodes } from './bulletin-pdf.mjs';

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

// bulletins/archive.json: earlier bulletins kept elsewhere (date and address), shown in the same list
const archive = existsSync(`${dir}/archive.json`) ? JSON.parse(readFileSync(`${dir}/archive.json`, 'utf8')) : [];
const uploaded = files.map((f) => ({ date: dateOf(f), file: `${dir}/${encodeURIComponent(f)}`, name: f }));
const dates = new Set(uploaded.map((b) => b.date));
// bulletins/print/: the folded print copy (주보.인쇄용) of a Sunday, not listed on the page.
// Its panels hold the 목회칼럼, so it is read for text when the listed (online) copy lacks it.
const printDir = `${dir}/print`;
const printFiles = existsSync(printDir) ? readdirSync(printDir).filter((f) => f.toLowerCase().endsWith('.pdf')) : [];
const printOf = (date) => { const f = printFiles.find((x) => dateOf(x) === date); return f ? `${printDir}/${f}` : null; };

const byDate = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
const list = [...uploaded, ...archive.filter((b) => !dates.has(b.date))].sort(byDate);

// ---- news: the newest uploaded PDF's 교회소식 (numbered items) and 교회일정 (date rows) ----
async function loadPdfjs() {
  const local = '.tools/node_modules/pdfjs-dist/legacy/build/pdf.mjs';
  if (!existsSync(local)) {
    execFileSync('npm', ['install', '--no-save', '--no-audit', '--no-fund', '--prefix', '.tools', 'pdfjs-dist@4.10.38'], { stdio: 'inherit' });
  }
  return import(pathToFileURL(local).href);
}

async function pageLines(page) {
  const tc = await page.getTextContent();
  const rows = [];
  for (const it of tc.items) {
    if (!it.str) continue;
    const y = it.transform[5];
    let row = rows.find((r) => Math.abs(r.y - y) < 3);
    if (!row) rows.push((row = { y, items: [] }));
    row.items.push(it);
  }
  return rows
    .sort((a, b) => b.y - a.y)
    .map((r) => r.items.sort((a, b) => a.transform[4] - b.transform[4]).map((i) => i.str).join('').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

// The bulletin wraps Korean anywhere, so a line end may fall inside a word: rejoin it without a space
// before a verb ending (다, 니다, 하-) or after a lone cut syllable; elsewhere with a space.
const ALONE = new Set('이 그 저 잘 꼭 더 또 및 각 매 새 첫 전 후 등 곧 늘 안 못 왜 참 좀'.split(' '));
function joinLines(lines) {
  return lines.reduce((acc, line) => {
    if (!acc) return line;
    const last = acc.split(' ').pop();
    const glue =
      /^(다|니다|습니다)[.,)\s]/.test(line + ' ') || /^[하합했함]/.test(line) ||
      /\([가-힣]$/.test(last) ||
      (/^[가-힣]$/.test(last) && !ALONE.has(last));
    return acc + (glue ? '' : ' ') + line;
  }, '');
}

async function readNews(path, date) {
  const pdfjs = await loadPdfjs();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(readFileSync(path)), verbosity: 0 }).promise;
  const news = { date, items: [], schedule: [] };
  for (let n = 1; n <= doc.numPages; n++) {
    const lines = await pageLines(await doc.getPage(n));
    const head = (lines[0] || '').replace(/\s/g, '');
    if (head.startsWith('교회소식')) {
      let cur = null;
      for (const l of lines.slice(1)) {
        const m = l.match(/^(\d{1,2})\s*\.\s*(.*)$/);
        if (m) { cur = [m[2]]; news.items.push(cur); }
        else if (cur) cur.push(l);
      }
    }
    if (head.startsWith('교회일정')) {
      for (const l of lines.slice(1)) {
        if (/^예배\s*시간/.test(l)) break;
        const m = l.match(/^(\d{1,2}\/\d{1,2}(?:-\d{1,2})?\s*\([^)]*\))\s*(.+)$/);
        if (m) news.schedule.push({ when: m[1].replace(/\s+/g, ''), what: m[2] });
      }
    }
  }
  news.items = news.items.map(joinLines).map((t) => t.replace(/『\s+/g, '『').replace(/\s+』/g, '』')).filter(Boolean);
  return news;
}

let news = null;
const newest = uploaded.slice().sort(byDate)[0];
if (newest) {
  try {
    news = await readNews(`${dir}/${newest.name}`, newest.date);
    if (!news.items.length && !news.schedule.length) {
      // the folded print bulletin: notices and schedule sit in panels, not on pages of their own
      const pdfjs = await loadPdfjs();
      const pages = await readPanels(pdfjs, new Uint8Array(readFileSync(printOf(newest.date) || `${dir}/${newest.name}`)));
      news = { date: newest.date, ...newsFromPanels(pages, joinLines) };
      news.items = news.items.map((t) => t.replace(/『\s+/g, '『').replace(/\s+』/g, '』'));
    }
    if (!news.items.length && !news.schedule.length) news = null;
  } catch (e) {
    console.warn('news: could not read', newest.name, e.message);
  }
}
// keep the last good news when the newest PDF has none (a bulletin in another format)
if (!news && existsSync(`${dir}/index.json`)) {
  try { news = JSON.parse(readFileSync(`${dir}/index.json`, 'utf8')).news || null; } catch {}
}

// ---- columns: the pastor's columns in columns/, as text ----
// A column is a Word file (.docx) or a text file (.txt, .md) named by its Sunday: "2026-12-20.docx" or "2026-12-20 제목.docx".
// The title is the name after the date, else the first line. A line "글쓴이: 이름" (or "✎이름") sets the author.
// An image or PDF with no text file for that date is still listed and shown as it is.
const colDir = 'columns';
const titles = existsSync(`${colDir}/titles.json`) ? JSON.parse(readFileSync(`${colDir}/titles.json`, 'utf8')) : {};
const unent = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
function docxParagraphs(path) {
  const xml = execFileSync('unzip', ['-p', path, 'word/document.xml'], { encoding: 'utf8', maxBuffer: 64 << 20 });
  return [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)]
    .map((m) => unent([...m[0].replace(/<w:tab\/>/g, '<w:t> </w:t>').replace(/<w:br\/>/g, '<w:t>\n</w:t>').matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((t) => t[1]).join('')).replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean);
}
function textParagraphs(path) {
  // the first line is the title and an author line may follow; after that a blank line starts a new paragraph
  // (a file with no blank lines at all is read one paragraph per line)
  const lines = readFileSync(path, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim().split('\n');
  const head = [];
  while (lines.length && head.length < 2 && lines[0].trim() && (head.length === 0 || /^(?:글쓴이|글|저자)\s*[:：]|^[✎✍]/.test(lines[0].trim()))) head.push(lines.shift().trim());
  const rest = lines.join('\n').trim();
  const blocks = /\n\s*\n/.test(rest) ? rest.split(/\n\s*\n/).map((b) => b.split('\n').map((l) => l.trim()).join('\n')) : rest.split('\n');
  return [...head, ...blocks].map((x) => x.replace(/^#+\s*/, '').trim()).filter(Boolean);
}
const colFiles = existsSync(colDir) ? readdirSync(colDir) : [];
const colByDate = new Map();
for (const f of colFiles) {
  const ext = (f.match(/\.([a-z]+)$/i) || [])[1]?.toLowerCase();
  if (!/^(docx|txt|md|jpe?g|png|webp|gif|pdf)$/.test(ext || '') || !/20\d{2}[-._ ]?\d{1,2}[-._ ]?\d{1,2}/.test(f)) continue;
  const date = dateOf(f);
  const nameTitle = f.replace(/\.[a-z]+$/i, '').replace(/^.*?20\d{2}[-._ ]?\d{1,2}[-._ ]?\d{1,2}/, '').replace(/^[\s_\-–·.]+/, '').trim();
  const known = titles[date] || {};
  const c = { date, title: nameTitle || known.title || '', author: known.author || '김원재' };
  if (ext === 'docx' || ext === 'txt' || ext === 'md') {
    let paras;
    try { paras = ext === 'docx' ? docxParagraphs(`${colDir}/${f}`) : textParagraphs(`${colDir}/${f}`); } catch (e) { console.warn('columns: could not read', f, e.message); continue; }
    if (!nameTitle && paras.length) c.title = paras.shift();
    else if (paras[0] && paras[0].replace(/\s/g, '') === c.title.replace(/\s/g, '')) paras.shift();
    for (let i = 0; i < Math.min(3, paras.length); i++) {
      const m = paras[i].match(/^(?:글쓴이|글|저자)\s*[:：]\s*(.+)$|^[✎✍]\s*(.+)$/);
      if (m) { c.author = (m[1] || m[2]).trim(); paras.splice(i, 1); break; }
    }
    c.paragraphs = paras;
    colByDate.set(date, c); // text wins over an image of the same date
  } else if (!colByDate.has(date) || !colByDate.get(date).paragraphs) {
    c.file = `${colDir}/${encodeURIComponent(f)}`;
    colByDate.set(date, c);
  }
}
// columns/archive.json: the earlier columns, already as text (an uploaded file of the same date replaces one)
const colArchive = existsSync(`${colDir}/archive.json`) ? JSON.parse(readFileSync(`${colDir}/archive.json`, 'utf8')) : [];
for (const c of colArchive) if (!colByDate.has(c.date)) colByDate.set(c.date, c);

// a bulletin PDF with no column text for its date: read the 목회칼럼 panel of the bulletin itself
const needColumn = uploaded.filter((b) => !colByDate.get(b.date)?.paragraphs);
if (needColumn.length) {
  try {
    const pdfjs = await loadPdfjs();
    const corpus = [...colByDate.values()].filter((c) => c.paragraphs).map((c) => c.paragraphs.join('\n')).join('\n');
    const glue = makeJoiner(corpus);
    for (const b of needColumn) {
      try {
        const col = columnFromPanels(await readPanels(pdfjs, new Uint8Array(readFileSync(printOf(b.date) || `${dir}/${b.name}`))), glue);
        if (!col || !col.paragraphs.length) continue;
        colByDate.set(b.date, { date: b.date, title: col.title, author: col.author || (titles[b.date] || {}).author || '김원재', paragraphs: col.paragraphs, from: 'bulletin' });
        console.log(`column from ${b.name} (${col.at}): ${col.title}`);
      } catch (e) { console.warn('column: could not read', b.name, e.message); }
    }
  } catch (e) { console.warn('column: pdf reader unavailable,', e.message); }
}
const columnsFull = [...colByDate.values()].sort(byDate);
const excerpt = (c) => { const t = (c.paragraphs || []).join(' ').replace(/\s+/g, ' '); return t.length > 150 ? t.slice(0, 150).replace(/\s+\S*$/, '') + '…' : t; };
const columns = columnsFull.map((c) => ({ date: c.date, title: c.title, author: c.author, ...(c.paragraphs ? { excerpt: excerpt(c) } : { file: c.file }) }));
if (existsSync(colDir)) writeFileSync(`${colDir}/all.json`, JSON.stringify(columnsFull) + '\n');

// ---- sermons: the 주일 설교 playlist's newest videos (kept from last time when YouTube can't be reached) ----
const PLAYLIST = 'PLID55392BD6ZUKx0x7BR85nxr9TU7gjeY';
let previous = {};
try { previous = JSON.parse(readFileSync(`${dir}/index.json`, 'utf8')); } catch {}
let sermons = previous.sermons || [];
try {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${PLAYLIST}`);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const xml = await res.text();
  const unxml = (t) => t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const got = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => {
    const e = m[1];
    const id = (e.match(/<yt:videoId>([^<]+)</) || [])[1];
    const raw = unxml((e.match(/<title>([^<]*)</) || [])[1] || '');
    const parts = raw.split(/\s*[ㅣ|]\s*/).filter(Boolean);
    const date = /^20\d{2}-\d{2}-\d{2}$/.test(parts[0]) ? parts.shift() : ((e.match(/<published>(\d{4}-\d{2}-\d{2})/) || [])[1] || '');
    const scripture = parts.length > 1 ? parts[parts.length - 1] : '';
    const title = parts.filter((p) => p !== scripture && !/한울림교회\s*주일설교/.test(p))[0] || raw;
    return id ? { id, date, title, scripture } : null;
  }).filter(Boolean);
  if (got.length) sermons = got.sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 12);
} catch (e) {
  console.warn('sermons: kept the previous list,', e.message);
}

// ---- recaps: the year-end video playlist for 자료실 (paste the playlist id between the quotes) ----
const RECAP_PLAYLIST = '';
let recaps = previous.recaps || [];
if (RECAP_PLAYLIST) {
  try {
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${RECAP_PLAYLIST}`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const xml = await res.text();
    const un = (t) => t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    const got = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => ({
      id: (m[1].match(/<yt:videoId>([^<]+)</) || [])[1],
      title: un((m[1].match(/<title>([^<]*)</) || [])[1] || ''),
    })).filter((v) => v.id);
    if (got.length) recaps = got; // playlist order, as set in YouTube
  } catch (e) {
    console.warn('recaps: kept the previous list,', e.message);
  }
}

if (news) {
  news.items = news.items.map(hideMeetingCodes).filter(Boolean);
  for (const s of news.schedule || []) s.what = hideMeetingCodes(s.what);
}
const out = { news, sermons, recaps, columns, bulletins: list.map(({ date, file }) => ({ date, file })) };
writeFileSync(`${dir}/index.json`, JSON.stringify(out, null, 2) + '\n');
console.log(`bulletins/index.json: ${list.length} bulletins, latest ${list[0]?.date ?? 'none'}, news ${news ? news.items.length + ' items' : 'none'}, ${sermons.length} sermons, ${columns.length} columns`);
