// 한울림교회 시안 2 — 사진 갤러리
// Reads gallery/index.json (album list) and gallery/albums/<id>.json (photos),
// which tools/build-gallery.mjs makes from Google Photos shared albums.
// gallery.html            → albums by year
// gallery.html?album=<id> → one album; #12 opens photo 12 in the viewer
(function () {
  var ROOT = 'gallery/';
  var root, hero = {}, photos = [], album = null, cur = 0;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function q(s, r) { return (r || document).querySelector(s); }
  function dot(iso) { var p = (iso || '').split('-'); return p.length === 3 ? p[0] + '.' + p[1] + '.' + p[2] : ''; }
  function meta(a) { return [dot(a.date), a.place].filter(Boolean).join(' · '); }
  // lh3 size suffixes: =w800-h600-c crops to the box, =w1600-h1600 fits inside it
  function crop(u, w, h) { return u + '=w' + w + '-h' + h + '-c'; }
  function fit(u, w, h) { return u + '=w' + w + '-h' + h; }
  function load(path) { return fetch(ROOT + path, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); }
  function msg(t) { root.replaceChildren(el('p', 'small', t)); }

  // ---------- album list ----------
  function list(albums) {
    if (!albums.length) { msg('아직 올린 앨범이 없습니다.'); return; }
    root.replaceChildren();
    var year = null, grid = null;
    albums.forEach(function (a, n) {
      var y = (a.date || '').slice(0, 4) || '그 밖의';
      if (y !== year) {
        year = y;
        var sec = el('section', 'g-year');
        var h = el('h2', 'g-year__y', y);
        var c = albums.filter(function (x) { return (x.date || '').slice(0, 4) === y; }).length;
        var head = el('div', 'g-year__head'); head.appendChild(h); head.appendChild(el('span', 'small', '앨범 ' + c + '개'));
        sec.appendChild(head);
        grid = el('div', 'g-albums'); sec.appendChild(grid);
        root.appendChild(sec);
      }
      var card = el('a', 'g-album');
      card.href = 'gallery.html?album=' + encodeURIComponent(a.id);
      var cover = el('span', 'g-album__cover'), img = el('img');
      img.src = crop(a.cover.u, 800, 600);
      img.srcset = crop(a.cover.u, 480, 360) + ' 480w, ' + crop(a.cover.u, 800, 600) + ' 800w, ' + crop(a.cover.u, 1200, 900) + ' 1200w';
      img.sizes = '(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 420px';
      img.alt = ''; img.decoding = 'async'; if (n > 5) img.loading = 'lazy';
      cover.appendChild(img);
      cover.appendChild(el('span', 'g-album__count', a.count + '장'));
      card.appendChild(cover);
      card.appendChild(el('span', 'g-album__meta', meta(a)));
      card.appendChild(el('span', 'g-album__title', a.title));
      grid.appendChild(card);
    });
    if (window.hanullimReveal) window.hanullimReveal(root);
  }

  // ---------- one album ----------
  function show(a) {
    album = a; photos = a.photos || [];
    document.title = a.title + ' | 사진 | 한울림교회 Hanullim Church';
    hero.title.textContent = a.title;
    hero.lead.replaceChildren();
    hero.lead.appendChild(document.createTextNode([meta(a), photos.length + '장'].filter(Boolean).join(' · ') + ' · '));
    var g = el('a', null, 'Google 포토에서 보기 ↗'); g.href = a.link; g.target = '_blank'; g.rel = 'noopener'; g.className = 'g-ext';
    hero.lead.appendChild(g);
    hero.back.hidden = false;
    if (a.cover) { hero.photo.src = fit(a.cover.u, 1920, 1080); }

    root.replaceChildren();
    var grid = el('div', 'g-photos');
    photos.forEach(function (p, i) {
      var r = p.w / p.h;
      var b = el('a', 'g-photo');
      b.href = '#' + (i + 1);
      b.style.setProperty('--r', r);
      var pad = el('i'); pad.style.paddingBottom = (100 / r) + '%'; b.appendChild(pad);
      var img = el('img');
      img.src = fit(p.u, Math.round(r * 440), 440);
      img.alt = a.title + ' 사진 ' + (i + 1); img.loading = i < 12 ? 'eager' : 'lazy'; img.decoding = 'async';
      b.appendChild(img);
      b.addEventListener('click', function (e) { e.preventDefault(); open(i); });
      grid.appendChild(b);
    });
    root.appendChild(grid);
    var more = el('div', 'btn-row'); more.style.marginTop = '48px';
    var back = el('a', 'btn btn--line', '← 전체 앨범'); back.href = 'gallery.html'; more.appendChild(back);
    var gp = el('a', 'btn btn--blue', 'Google 포토에서 보기'); gp.href = a.link; gp.target = '_blank'; gp.rel = 'noopener'; more.appendChild(gp);
    root.appendChild(more);
    if (window.hanullimReveal) window.hanullimReveal(root);

    var h = parseInt(location.hash.slice(1), 10);
    if (h >= 1 && h <= photos.length) open(h - 1);
  }

  // ---------- viewer ----------
  var lb, lbImg, lbCount, lbOrig;
  function big(p) {
    var s = Math.min(2400, Math.round(Math.max(innerWidth, innerHeight) * (devicePixelRatio || 1)));
    return fit(p.u, s, s);
  }
  function paint() {
    var p = photos[cur]; if (!p) return;
    lbImg.classList.remove('is-in');
    lbImg.onload = function () { lbImg.classList.add('is-in'); };
    lbImg.src = big(p);
    lbImg.alt = album.title + ' 사진 ' + (cur + 1);
    lbImg.style.aspectRatio = p.w + ' / ' + p.h;
    lbCount.textContent = (cur + 1) + ' / ' + photos.length;
    lbOrig.href = p.u + '=s0';
    [cur - 1, cur + 1].forEach(function (i) { if (photos[i]) { var im = new Image(); im.src = big(photos[i]); } });
    history.replaceState(null, '', '#' + (cur + 1));
  }
  function open(i) { cur = i; paint(); if (!lb.open) lb.showModal(); document.documentElement.classList.add('lb-open'); }
  function close() { if (lb.open) lb.close(); }
  function step(d) { cur = (cur + d + photos.length) % photos.length; paint(); }

  function viewer() {
    lb = q('[data-lb]'); lbImg = q('[data-lb-img]'); lbCount = q('[data-lb-count]'); lbOrig = q('[data-lb-orig]');
    q('[data-lb-close]').addEventListener('click', close);
    q('[data-lb-prev]').addEventListener('click', function () { step(-1); });
    q('[data-lb-next]').addEventListener('click', function () { step(1); });
    lb.addEventListener('close', function () {
      document.documentElement.classList.remove('lb-open');
      history.replaceState(null, '', location.pathname + location.search);
      var t = root.querySelectorAll('.g-photo')[cur]; if (t) t.focus({ preventScroll: true });
    });
    // click on the dark area (not the photo or a button) closes
    q('[data-lb-stage]').addEventListener('click', function (e) { if (e.target === e.currentTarget) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.open) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    });
    // swipe left/right on phones, swipe down to close
    var x0 = null, y0 = 0;
    lb.addEventListener('touchstart', function (e) { if (e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (x0 == null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    root = q('[data-g-root]'); if (!root) return;
    hero = { title: q('[data-g-title]'), lead: q('[data-g-lead]'), back: q('[data-g-back]'), photo: q('[data-g-hero-photo]') };
    viewer();
    var id = new URLSearchParams(location.search).get('album');
    if (id) {
      load('albums/' + encodeURIComponent(id) + '.json').then(show).catch(function () {
        msg('앨범을 찾을 수 없습니다.'); hero.back.hidden = false;
      });
    } else {
      load('index.json').then(function (d) { list(d.albums || []); }).catch(function () { msg('아직 올린 앨범이 없습니다.'); });
    }
  });
})();
