// Builds the photo gallery from Google Photos shared albums.
// The album list lives in a Google Sheet ("홈페이지 갤러리 앨범", named in gallery/source.json):
// one row per album, with columns 앨범 링크 · 제목 · 날짜 · 장소 · 표지 사진 번호 · 보여줄 사진 · 뺄 사진 번호 · 메모.
// Each run copies the sheet into gallery/albums.json; if the sheet can't be read, the last copy is used.
//   보여줄 사진: empty = the good photos are picked automatically (up to 100)
//               "전체" = every photo · "60" or "60장" = pick up to 60 · "3, 8, 20-25" = exactly these photos
// Without a sheet, people edit gallery/albums.json directly: one entry per album, with the album's share link
// (Google Photos → album → Share → "Create link"; photos.app.goo.gl/... or photos.google.com/share/...).
//   { "link": "https://photos.app.goo.gl/...", "title": "성탄 축하 예배", "date": "2026-12-25", "place": "본당", "cover": 3 }
// Only "link" is required. Without title or date they come from the album's own name.
// Photo numbers count from 1, oldest photo first (the order the album shows before any are left out).
// "cover" is the photo number to use as the album cover.
// "hide": [5, 12] leaves those photo numbers out of the page.
// "show": [3, 8, 21] shows only those photo numbers (photos picked by hand).
// Albums with 6 photos or more are trimmed automatically to the good ones (tools/curate.mjs):
// blurry, dark and repeated shots drop out, and at most 100 stay.
// "pick": 60 changes that 100; "pick": "all" shows every photo.
//
// This script reads each shared album page, takes the photo addresses, sizes and dates from it,
// and writes gallery/index.json (the album list) and gallery/albums/<id>.json (the photos of one album).
// The photos themselves stay in Google Photos. If an album cannot be read, its last good data is kept.
// Run: node tools/build-gallery.mjs   (the GitHub Action runs it on every change and once a day)
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { curate } from './curate.mjs';

const DIR = 'gallery';
const OUT = `${DIR}/albums`;
mkdirSync(OUT, { recursive: true });
const CACHE = `${DIR}/cache`;
mkdirSync(CACHE, { recursive: true });
const AUTO_OVER = 5, AUTO_LIMIT = 100; // albums of 6 photos or more are checked; small ones (≤30) only lose clearly bad shots

// ---- the album list from the Google Sheet ----
function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
// "3, 8, 20-25" → [3, 8, 20, 21, 22, 23, 24, 25]
function numbers(v) {
  const out = [];
  for (const part of String(v).split(/[,\s]+/)) {
    const m = part.match(/^(\d+)(?:[-~](\d+))?$/);
    if (!m) continue;
    const a = +m[1], b = m[2] ? +m[2] : a;
    for (let n = Math.min(a, b); n <= Math.max(a, b) && out.length < 5000; n++) out.push(n);
  }
  return out;
}
// 2026-12-25 · 2026. 12. 25 · 2026.12.25 · 12/25/2026
function sheetDate(v) {
  v = String(v).trim();
  let m = v.match(/(20\d{2})\D+(\d{1,2})\D+(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = v.match(/^(\d{1,2})\/(\d{1,2})\/(20\d{2})$/);
  if (m) return `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  return '';
}
async function albumsFromSheet() {
  const src = `${DIR}/source.json`;
  if (!existsSync(src)) return null;
  const { sheet } = JSON.parse(readFileSync(src, 'utf8'));
  if (!sheet) return null;
  const r = await fetch(`https://docs.google.com/spreadsheets/d/${sheet}/export?format=csv`, { redirect: 'follow' });
  const text = await r.text();
  if (!r.ok || /^\s*</.test(text)) throw new Error(`HTTP ${r.status} (is the sheet shared as "anyone with the link"?)`);
  const [head, ...rows] = parseCsv(text.replace(/^\uFEFF/, ''));
  const col = (word) => head.findIndex((h) => h.includes(word));
  const c = { link: col('링크'), title: col('제목'), date: col('날짜'), place: col('장소'), cover: col('표지'), show: col('보여줄'), hide: col('뺄') };
  if (c.link < 0) throw new Error('no 앨범 링크 column');
  const list = [];
  for (const row of rows) {
    const get = (k) => (c[k] >= 0 ? String(row[c[k]] ?? '').trim() : '');
    const link = get('link');
    if (!/^https:\/\/(photos\.app\.goo\.gl|photos\.google\.com)\//.test(link)) continue;
    const a = { link };
    if (get('title')) a.title = get('title');
    if (sheetDate(get('date'))) a.date = sheetDate(get('date'));
    if (get('place')) a.place = get('place');
    if (numbers(get('cover'))[0]) a.cover = numbers(get('cover'))[0];
    const show = get('show');
    if (/^(전체|모두|all)$/i.test(show)) a.pick = 'all';
    else if (/^\d+\s*장?$/.test(show)) a.pick = parseInt(show, 10);
    else if (numbers(show).length) a.show = numbers(show);
    if (numbers(get('hide')).length) a.hide = numbers(get('hide'));
    list.push(a);
  }
  return list;
}

let albums;
try {
  albums = await albumsFromSheet();
  if (albums) {
    writeFileSync(`${DIR}/albums.json`, '[\n' + albums.map((a) => '  ' + JSON.stringify(a)).join(',\n') + '\n]\n');
    console.log(`sheet: ${albums.length} albums`);
  }
} catch (e) {
  console.warn(`! couldn't read the album sheet: ${e.message}. Using gallery/albums.json.`);
}
if (!albums) albums = JSON.parse(readFileSync(`${DIR}/albums.json`, 'utf8'));
const oldIndex = existsSync(`${DIR}/index.json`) ? JSON.parse(readFileSync(`${DIR}/index.json`, 'utf8')) : { albums: [] };
const oldById = Object.fromEntries((oldIndex.albums || []).map((a) => [a.id, a]));

const idOf = (link) => createHash('sha1').update(link.trim()).digest('hex').slice(0, 10);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

// lh3 addresses take a size suffix: =w800-h600-c crops, =w1600-h1600 keeps the shape
const base = (u) => u.replace(/=[^/]*$/, '');

// photo entries look like ["AF1Qip…",["https://lh3…",width,height,…],takenMs,"…",tzOffsetMs,…]
function photosIn(text, photos, seen) {
  const re = /\["(AF1Qip[\w-]+)",\["(https:\/\/lh3\.googleusercontent\.com\/pw\/[^"]+)",(\d+),(\d+)/g;
  let m;
  while ((m = re.exec(text))) {
    if (seen.has(m[1])) continue;
    seen.add(m[1]);
    const after = text.slice(re.lastIndex, re.lastIndex + 400);
    const t = after.match(/\],(1\d{12}),"[\w-]+",(-?\d+),/); // taken time (ms) and its time-zone offset
    photos.push({ u: base(m[2]), w: +m[3], h: +m[4], t: t ? Number(t[1]) + Number(t[2]) : null });
  }
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');

// "2026.11.30 ATS 정기 총회 @ 한울림 교회" or "112226 추수감사주일" (month day year) → date and the rest
function splitName(name) {
  let date = null, title = name.trim();
  let m = title.match(/(20\d{2})[-._ /]?(\d{1,2})[-._ /]?(\d{1,2})/);
  if (m) {
    date = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    title = title.replace(m[0], '').trim();
  } else if ((m = title.match(/^(\d{2})(\d{2})(\d{2})(?=\s|$)/)) && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31) {
    date = `20${m[3]}-${m[1]}-${m[2]}`;
    title = title.slice(6).trim();
  }
  let place = '';
  const at = title.split(/\s+@\s+/);
  if (at.length > 1) { title = at[0].trim(); place = at.slice(1).join(' @ ').trim(); }
  return { date, title, place };
}

// A shared album page holds the first 300 photos; the rest come 300 at a time from the
// same call the Google Photos page makes when you scroll (snAcKc).
async function load(link) {
  const r = await fetch(link, { headers: { 'user-agent': UA, 'accept-language': 'ko,en;q=0.8' }, redirect: 'follow' });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const html = await r.text();
  const photos = [], seen = new Set();
  photosIn(html, photos, seen);
  let name = decode((html.match(/<meta property="og:title" content="([^"]*)"/) || [])[1] || '').replace(/\s*·\s*[^·]*$/, '').trim();
  let token = null;
  try {
    const d = JSON.parse(html.match(/AF_initDataCallback\(\{key: 'ds:1',[^]*?data:([^]*?), sideChannel: \{\}\}\);<\/script>/)[1]);
    token = typeof d[2] === 'string' ? d[2] : null;
    if (d[3] && typeof d[3][1] === 'string' && d[3][1].trim()) name = d[3][1].trim();
  } catch {}
  const u = new URL(r.url);
  const id = u.pathname.split('/').pop(), key = u.searchParams.get('key');
  for (let page = 0; token && page < 40; page++) {
    try {
      const body = 'f.req=' + encodeURIComponent(JSON.stringify([[['snAcKc', JSON.stringify([id, token, null, key]), null, 'generic']]]));
      const res = await fetch('https://photos.google.com/_/PhotosUi/data/batchexecute?rpcids=snAcKc&rt=c', {
        method: 'POST', body,
        headers: { 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded;charset=UTF-8', origin: 'https://photos.google.com', referer: r.url },
      });
      const t = await res.text();
      const s = t.match(/\["wrb\.fr","snAcKc","((?:\\.|[^"\\])*)"/);
      if (!res.ok || !s) throw new Error(`HTTP ${res.status}`);
      const inner = JSON.parse(JSON.parse('"' + s[1] + '"'));
      photosIn(JSON.stringify(inner[1] || []), photos, seen);
      token = typeof inner[2] === 'string' ? inner[2] : null;
    } catch (e) {
      console.warn(`  (only the first ${photos.length} photos of ${name}: ${e.message})`);
      break;
    }
  }
  return { title: name, photos };
}

const out = [];
const keep = new Set();
for (const a of albums) {
  if (!a || !a.link) continue;
  const id = idOf(a.link);
  keep.add(id);
  let photos, name = '';
  try {
    ({ photos, title: name } = await load(a.link));
    if (!photos.length) throw new Error('no photos found (is the link shared?)');
  } catch (e) {
    console.warn(`! ${a.title || a.link}: ${e.message}. Keeping the last good data.`);
    if (oldById[id]) out.push({ ...oldById[id], title: a.title || oldById[id].title, date: a.date || oldById[id].date, place: a.place ?? oldById[id].place });
    continue;
  }
  const hide = new Set((a.hide || []).map((n) => n - 1));
  // oldest first, like walking through the event; photos without a time keep their album order
  photos = photos.map((p, i) => ({ ...p, i })).sort((x, y) => (x.t ?? Infinity) - (y.t ?? Infinity) || x.i - y.i);
  photos = photos.map(({ u, w, h, t }) => ({ u, w, h, ...(t ? { t } : {}) }));
  const all = photos; // every photo, numbered as people count them
  let chosen;
  if (Array.isArray(a.show) && a.show.length) {
    chosen = new Set(a.show.map((n) => n - 1));
  } else if (a.pick !== 'all' && photos.length > AUTO_OVER) {
    const cacheFile = `${CACHE}/${id}.json`;
    const cache = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {};
    const limit = Number.isInteger(a.pick) && a.pick > 0 ? a.pick : AUTO_LIMIT;
    const cand = photos.map((p, i) => ({ p, i })).filter(({ i }) => !hide.has(i));
    const r = await curate(cand.map((c) => c.p), { limit, cache, small: photos.length <= 30 });
    writeFileSync(cacheFile, JSON.stringify(r.cache) + '\n');
    if (r.keep) chosen = new Set(r.keep.map((k) => cand[k].i));
  }
  photos = photos.filter((_, i) => !hide.has(i) && (!chosen || chosen.has(i)));
  if (!photos.length) photos = all;
  const fromName = splitName(name);
  const date = a.date || fromName.date || (photos[0]?.t ? new Date(photos[0].t).toISOString().slice(0, 10) : '');
  const coverPhoto = a.cover ? all[Math.min(Math.max(a.cover - 1, 0), all.length - 1)] : photos[0];
  const album = {
    id,
    title: a.title || fromName.title || name || '사진',
    date,
    place: a.place ?? fromName.place,
    count: photos.length,
    cover: { u: coverPhoto.u, w: coverPhoto.w, h: coverPhoto.h },
    link: a.link,
  };
  writeFileSync(`${OUT}/${id}.json`, JSON.stringify({ ...album, photos }) + '\n');
  out.push(album);
  console.log(`✓ ${album.date} ${album.title}: ${photos.length}장`);
}

// albums removed from albums.json disappear from the site too
for (const f of readdirSync(OUT)) if (f.endsWith('.json') && !keep.has(f.slice(0, -5))) unlinkSync(`${OUT}/${f}`);
for (const f of readdirSync(CACHE)) if (f.endsWith('.json') && !keep.has(f.slice(0, -5))) unlinkSync(`${CACHE}/${f}`);

out.sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : 0));
const next = JSON.stringify({ albums: out }, null, 1) + '\n';
writeFileSync(`${DIR}/index.json`, next);
console.log(`${out.length} albums`);
