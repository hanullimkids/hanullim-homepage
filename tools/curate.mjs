// Picks the good photos of a big album, so the gallery doesn't show 800 near-identical shots.
// It looks at a small copy of every photo and checks three things a computer can judge:
//   - sharpness (blurry and shaky shots drop out)
//   - light (photos that are almost black or washed out drop out)
//   - repeats (a burst of the same moment keeps only its sharpest shot)
// Then, if there are still more than `limit`, it keeps the best photo from each stretch of
// the event, so the morning, the games and the closing all stay in the album.
// It cannot tell a smile from a frown: for an album that matters a lot, list the photos
// by hand with "show" in gallery/albums.json instead.
//
// The look at each photo is kept in gallery/cache/<album id>.json, so the daily run
// doesn't download every photo again.

const SMALL = '=w256-h256'; // Google Photos sends a small copy when this is added to the address

let sharpLib = null;
// sharp reads the photos. The GitHub Action doesn't have it, so the first run installs it.
async function sharp() {
  if (sharpLib === null) {
    try { sharpLib = (await import('sharp')).default; } catch {
      try {
        const { execSync } = await import('node:child_process');
        execSync('npm install --no-save --no-package-lock sharp@0.34', { stdio: 'ignore' });
        const { createRequire } = await import('node:module');
        const require = createRequire(process.cwd() + '/');
        sharpLib = require('sharp');
      } catch { sharpLib = false; }
    }
  }
  return sharpLib;
}

// grey pixels of a 128-wide copy → sharpness, light and a fingerprint for spotting repeats
export async function look(buf) {
  const s = await sharp();
  const { data, info } = await s(buf).greyscale().resize({ width: 128, height: 128, fit: 'inside' }).raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  let sum = 0, dark = 0, bright = 0;
  for (const v of data) { sum += v; if (v < 16) dark++; if (v > 245) bright++; }
  const mean = sum / data.length;
  // Laplacian variance: high when edges are crisp
  let lsum = 0, lsq = 0, n = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    const l = 4 * data[i] - data[i - 1] - data[i + 1] - data[i - W] - data[i + W];
    lsum += l; lsq += l * l; n++;
  }
  const lap = n ? lsq / n - (lsum / n) ** 2 : 0;
  // difference hash, 9×8 → 64 bits as 16 hex digits
  const { data: h } = await s(buf).greyscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  let bits = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += h[y * 9 + x] > h[y * 9 + x + 1] ? '1' : '0';
  const hash = BigInt('0b' + bits).toString(16).padStart(16, '0');
  return { lap: Math.round(lap), mean: Math.round(mean), clip: +((dark + bright) / data.length).toFixed(3), hash };
}

const hamming = (a, b) => {
  let x = BigInt('0x' + a) ^ BigInt('0x' + b), c = 0;
  while (x) { c += Number(x & 1n); x >>= 1n; }
  return c;
};

// photos: [{u,w,h,t}] in time order. Returns the indexes to keep, in time order,
// or null when the photos couldn't be looked at (then the album is shown whole).
export async function curate(photos, { limit = 100, cache = {}, fetchSmall, small = false } = {}) {
  if (!(await sharp())) { console.warn('  (sharp is not installed: showing every photo)'); return { keep: null, cache }; }
  const get = fetchSmall || (async (u) => {
    const r = await fetch(u + SMALL);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
  });
  const next = {};
  const feats = [];
  let failed = 0;
  // a few at a time, so it's quick but gentle
  for (let i = 0; i < photos.length; i += 8) {
    await Promise.all(photos.slice(i, i + 8).map(async (p, k) => {
      const key = p.u.slice(-40);
      let f = cache[key];
      if (!f) {
        try { f = await look(await get(p.u)); } catch { failed++; f = null; }
      }
      if (f) next[key] = f;
      feats[i + k] = f;
    }));
  }
  if (failed > photos.length / 4) { console.warn(`  (${failed} photos couldn't be looked at: showing every photo)`); return { keep: null, cache: next }; }

  // sharpness is judged within the album: phones and lighting differ from event to event
  const laps = feats.filter(Boolean).map((f) => f.lap).sort((a, b) => a - b);
  const q = (p) => laps[Math.min(laps.length - 1, Math.floor(p * laps.length))] || 0;
  // a small album only drops shots that are clearly out of focus; a big one also drops its softest fifth
  const blurLine = small ? Math.min(q(0.1), 35) : Math.min(q(0.2), 60);
  const score = (f) => Math.log(1 + f.lap) - (f.mean < 45 || f.mean > 225 ? 1.5 : 0) - f.clip * 3;

  let cand = [];
  photos.forEach((p, i) => {
    const f = feats[i];
    if (!f) return cand.push({ i, s: -99 });          // couldn't look: keep it, but last in line
    if (f.lap < blurLine) return;                     // blurry
    if (f.mean < 30 || f.mean > 235 || f.clip > 0.5) return; // nearly black or washed out
    cand.push({ i, s: score(f), f });
  });

  // repeats: shots within 90 seconds of each other that look alike → keep the best one
  const groups = [];
  for (const c of cand) {
    const g = groups[groups.length - 1];
    const prev = g && g[g.length - 1];
    const close = prev && prev.f && c.f && photos[c.i].t && photos[prev.i].t && Math.abs(photos[c.i].t - photos[prev.i].t) < 90e3;
    if (close && g.some((o) => o.f && hamming(o.f.hash, c.f.hash) <= 10)) g.push(c); else groups.push([c]);
  }
  cand = groups.map((g) => g.reduce((a, b) => (b.s > a.s ? b : a)));

  // still too many: split the event into `limit` stretches and keep the best of each
  if (cand.length > limit) {
    const out = [];
    for (let k = 0; k < limit; k++) {
      const part = cand.slice(Math.floor((k * cand.length) / limit), Math.floor(((k + 1) * cand.length) / limit));
      if (part.length) out.push(part.reduce((a, b) => (b.s > a.s ? b : a)));
    }
    cand = out;
  }
  return { keep: cand.map((c) => c.i).sort((a, b) => a - b), cache: next };
}
