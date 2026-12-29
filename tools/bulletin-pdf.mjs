// Reads the church's folded bulletin (주보.인쇄용: two wide pages, three panels each).
//   page 1, middle panel: 교회소식, numbered "1. …"
//   page 1, right panel:  목회칼럼 — title on the first line, then the text
//   page 2, middle panel: 교회일정, rows "11/22(주일) …"
// The layout is found from where the text sits, so small design changes still work.

// Every text line of every panel: [page][panel] → [{ y, x0, x1, text }], top to bottom
export async function readPanels(pdfjs, data) {
  const doc = await pdfjs.getDocument({ data, verbosity: 0 }).promise;
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const W = page.getViewport({ scale: 1 }).width;
    const cols = W > 700 ? 3 : 1; // a folded bulletin page is wide; a plain page is one panel
    const tc = await page.getTextContent();
    const ps = Array.from({ length: cols }, () => []);
    for (const it of tc.items) {
      if (!it.str) continue;
      const x = it.transform[4], y = it.transform[5];
      const p = ps[Math.min(cols - 1, Math.floor(x / (W / cols)))];
      let r = p.find((r) => Math.abs(r.y - y) < 2.5);
      if (!r) p.push((r = { y, items: [] }));
      r.items.push({ x, w: it.width, str: it.str });
    }
    pages.push(ps.map((p) => p.sort((a, b) => b.y - a.y).map((r) => {
      r.items.sort((a, b) => a.x - b.x);
      // pieces far apart on one line (a title and its writer's name) stay apart in `parts`
      const parts = [];
      for (const i of r.items) {
        const last = parts[parts.length - 1];
        if (last && i.x - last.end < 18) { last.text += i.str; last.end = Math.max(last.end, i.x + i.w); }
        else if (i.str.trim()) parts.push({ text: i.str, end: i.x + i.w });
      }
      return { y: r.y, x0: r.items[0].x, x1: Math.max(...r.items.map((i) => i.x + i.w)), text: r.items.map((i) => i.str).join('').replace(/\s+/g, ' ').trim(), parts: parts.map((q) => q.text.replace(/\s+/g, ' ').trim()).filter(Boolean) };
    }).filter((l) => l.text)));
  }
  return pages;
}

// 교회소식 and 교회일정 from any panel
export function newsFromPanels(pages, joinLines) {
  const items = [], schedule = [];
  for (const page of pages) for (const lines of page) {
    let cur = null, numbered = 0;
    for (const l of lines) if (/^\d{1,2}\s*\.\s*\S/.test(l.text)) numbered++;
    for (const l of lines) {
      const s = l.text.match(/^(\d{1,2}\/\d{1,2}(?:\s*[-~]\s*\d{1,2})?\s*\([^)]*\)(?:\s*[-~]\s*(?:\d{1,2}\/)?\d{1,2}\s*\([^)]*\))?)\s*(.+)$/);
      if (s) { schedule.push({ when: s[1].replace(/\s+/g, ''), what: s[2].trim() }); continue; }
      if (numbered < 3) continue; // a panel of numbered notices
      const m = l.text.match(/^(\d{1,2})\s*\.\s*(.*)$/);
      if (m) { cur = [m[2]]; items.push(cur); } else if (cur) cur.push(l.text);
    }
  }
  return { items: items.map(joinLines).filter(Boolean), schedule };
}

// Where a line wraps inside a word, the two halves are joined; elsewhere with a space.
// The choice comes from the pastor's own earlier columns: how often these syllables
// stand together inside a word versus with a space between them.
export function makeJoiner(corpusText) {
  const memo = new Map();
  const count = (s) => {
    if (memo.has(s)) return memo.get(s);
    let n = 0, i = -1;
    while ((i = corpusText.indexOf(s, i + 1)) >= 0) n++;
    memo.set(s, n);
    return n;
  };
  const ALONE = new Set('이 그 저 잘 꼭 더 또 및 각 매 새 첫 전 후 등 곧 늘 안 못 왜 참 좀 한 두 세 네 수 것 때 줄 뿐'.split(' '));
  const W = { 22: 3, 21: 2, 12: 2, 11: 1 };
  return function glue(a, b) {
    if (/[.,!?:;"'”’)\]…]$/.test(a) || /^[("'“‘\[]/.test(b)) return false;
    if (/[A-Za-z0-9]$/.test(a) && /^[A-Za-z0-9]/.test(b)) return false;
    const A = [...a], B = [...b];
    let score = -0.5, seen = 0;
    for (const k of [22, 21, 12, 11]) {
      const L = A.slice(-Math.floor(k / 10)).join(''), R = B.slice(0, k % 10).join('');
      const g = count(L + R), s = count(L + ' ' + R);
      if (g + s) { score += W[k] * Math.log((g + 0.5) / (s + 0.5)); seen += g + s; }
    }
    if (seen) return score > 0;
    return (A.length === 1 && !ALONE.has(a)) || /^[도를을은는이가의에야요]/.test(b);
  };
}

// 목회칼럼: the panel that reads like one long letter — many lines, one left edge, no numbered notices
export function columnFromPanels(pages, glue) {
  let best = null;
  pages.forEach((page, pi) => page.forEach((lines, ci) => {
    if (lines.length < 12) return;
    const body = lines.slice(1);
    const left = body.map((l) => Math.round(l.x0));
    const common = left.sort((a, b) => left.filter((v) => v === a).length - left.filter((v) => v === b).length).pop();
    const same = body.filter((l) => Math.abs(l.x0 - common) < 4).length / body.length;
    const notices = lines.filter((l) => /^\d{1,2}\s*\.|^\d{1,2}\/\d{1,2}|\||\$\d/.test(l.text)).length;
    const chars = body.reduce((n, l) => n + l.text.length, 0);
    if (same < 0.8 || notices > 2 || chars < 600) return;
    if (!best || chars > best.chars) best = { lines, chars, at: `page ${pi + 1}, panel ${ci + 1}` };
  }));
  if (!best) return null;
  const [head, ...body] = best.lines;
  const gaps = body.slice(1).map((l, i) => body[i].y - l.y).sort((a, b) => a - b);
  const gap = gaps[Math.floor(gaps.length / 2)] || 14;
  const xs = body.map((l) => Math.round(l.x0)).sort((a, b) => a - b);
  const margin = xs[Math.floor(xs.length / 2)];
  const paragraphs = [];
  let cur = '';
  body.forEach((l, i) => {
    // a new paragraph: a wider gap above it, or its first line set in
    const newPara = i > 0 && (body[i - 1].y - l.y > gap * 1.5 || l.x0 - margin > 8);
    if (newPara) { paragraphs.push(cur); cur = ''; }
    if (!cur) { cur = l.text; return; }
    const a = cur.split(' ').pop(), b = l.text.split(' ')[0];
    cur += (glue(a, b) ? '' : ' ') + l.text;
  });
  if (cur) paragraphs.push(cur);
  // "Reset to Restore      차유미": a short name set apart on the title line is the writer
  let title = head.text, author = null;
  if (head.parts.length === 2 && /^[가-힣]{2,4}$/.test(head.parts[1].replace(/\s*(목사|전도사)$/, ''))) {
    title = head.parts[0];
    author = head.parts[1].replace(/\s*(목사|전도사)$/, '');
  }
  return { title, author, paragraphs, at: best.at };
}

// The bulletin prints the Zoom meeting number and password; the public news page must not.
const CODE = String.raw`(?:\b(?:P\/?W|passcode|password)\b|비밀\s*번호|비번|패스워드)`;
const MEETING = String.raw`(?:\bID\b|아이디|회의\s*번호)\s*[:：]?\s*\d[\d\s-]{7,}\d`;
export function hideMeetingCodes(text) {
  return text
    .replace(new RegExp(String.raw`\s*[(\[][^()\[\]]*(?:${CODE}|${MEETING})[^()\[\]]*[)\]]`, 'gi'), '')
    .replace(new RegExp(String.raw`[\s,/]*${MEETING}`, 'gi'), '')
    .replace(new RegExp(String.raw`[\s,/]*${CODE}\s*(?:는|은)?\s*[:：]?\s*[A-Za-z0-9]+`, 'gi'), '')
    .replace(/\s*https?:\/\/\S*zoom\.us\S*/gi, '')
    .trim();
}
