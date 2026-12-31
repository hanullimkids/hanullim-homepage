// 한울림교회 시안 2 — fills pages from the same data the current site uses
// (bulletins/index.json and columns/all.json), so uploading a bulletin
// or a column updates these pages too.
(function () {
  var ROOT = '';
  function abs(p) { return /^https?:/.test(p) ? p : ROOT + p; }

  // main menu: mark where we are, and open the full menu on phones
  (function () {
    var here = location.pathname.split('/').pop() || 'index.html';
    var all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
    all('.nav__item').forEach(function (it) {
      var top = it.querySelector('.nav__top').getAttribute('href'); var hit = top === here || (here === 'videos.html' && top === 'sermons.html') || all('.nav__sub a', it).some(function (a) { return a.getAttribute('href').split('#')[0] === here; });
      if (hit) it.querySelector('.nav__top').setAttribute('aria-current', 'page');
    });
    all('.menu__group a').forEach(function (a) { var h = a.getAttribute('href'); if (h === here || (here === 'videos.html' && h === 'sermons.html')) a.setAttribute('aria-current', 'page'); });
    var menu = q('[data-menu]'), btn = q('[data-menu-open]');
    if (!menu || !btn) return;
    function open() { menu.hidden = false; menu.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; var c = q('[data-menu-close]'); if (c) c.focus(); }
    function close() { menu.hidden = true; menu.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; btn.focus(); }
    btn.addEventListener('click', open);
    q('[data-menu-close]').addEventListener('click', close);
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) { menu.hidden = true; document.body.style.overflow = ''; } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) close(); });
  })();
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function dot(iso) { var p = (iso || '').split('-'); return p.length === 3 ? p[0] + '.' + Number(p[1]) + '.' + Number(p[2]) : ''; }
  function kdate(iso) { var p = iso.split('-'); return Number(p[1]) + '월 ' + Number(p[2]) + '일'; }
  function q(s) { return document.querySelector(s); }
  function qa(s) { return document.querySelectorAll(s); }
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 오늘 요일 칸 강조 (New York time)
  function today() {
    var d = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })).getDay();
    var cell = q('.day[data-day="' + d + '"]');
    if (!cell) return;
    cell.classList.add('is-today');
    var pill = cell.querySelector('.today-pill'); if (pill) pill.hidden = false;
  }

  // 한 주의 리듬: 울림 bars that swell from Monday to Sunday, taller on days with more gatherings.
  // Only today (or the day pointed at / picked) shows them, so they do not compete with the hero bars.
  // On phones the bars are day buttons and one day shows at a time, today first.
  function beats() {
    var week = q('.week'); if (!week) return;
    var days = Array.prototype.slice.call(week.querySelectorAll('.day')), bar = el('div', 'week-pick');
    bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '요일 고르기');
    function beat(day, n, tall) {
      var box = el('span', 'beat'); box.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < n; i++) {
        var b = el('i'), at = (i + .5) / n;
        b.style.height = Math.round(tall * (.4 + .6 * Math.sin(Math.PI * at)) * (i % 2 ? .78 : 1)) + 'px';
        b.style.animationDelay = ((day + at) * .32 - 3).toFixed(2) + 's';
        box.appendChild(b);
      }
      return box;
    }
    function pick(d) { days.forEach(function (x, i) { x.classList.toggle('is-picked', x === d); bar.children[i].setAttribute('aria-pressed', x === d); }); }
    days.forEach(function (d, k) {
      var tall = [8, 26, 38, 48][Math.min(d.querySelectorAll('strong').length, 3)];
      var b = el('button', d.classList.contains('is-today') ? 'is-now' : null); b.type = 'button';
      b.appendChild(beat(k, 6, tall)); b.appendChild(el('b', null, d.querySelector('b').textContent));
      b.addEventListener('click', function () { pick(d); });
      bar.appendChild(b);
      d.insertBefore(beat(k, 14, tall), d.firstChild);
    });
    week.parentNode.insertBefore(bar, week); week.classList.add('week--pick');
    pick(week.querySelector('.is-today') || days[0]);
  }

  // 교회 일정: events.json (the year plan, edited by hand) + the schedule printed in the latest bulletin.
  // events.json: { date, end?, title, time?, place?, instead? } — "instead" replaces that day's regular gatherings.
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function plus(s, n) { var p = s.split('-'); return iso(new Date(p[0], p[1] - 1, +p[2] + n)); }
  function weekday(s) { var p = s.split('-'); return new Date(p[0], p[1] - 1, p[2]).getDay(); }
  function nyToday() { return iso(new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }))); }
  function lastWednesday(s) { return weekday(s) === 3 && plus(s, 7).slice(0, 7) !== s.slice(0, 7); }
  function mergeEvents(plan, news) {
    var days = {};
    function add(s, ev) { (days[s] = days[s] || []).push(ev); }
    plan.forEach(function (e) { for (var s = e.date, n = 0; s <= (e.end || e.date) && n < 60; s = plus(s, 1), n++) add(s, e); });
    var printed = (news && news.date || '').split('-');
    (news && news.schedule || []).forEach(function (r) {
      var m = /^(\d+)\/(\d+)/.exec(r.when); if (!m) return;
      var year = +printed[0] + (m[1] - printed[1] < -6 ? 1 : 0); // a December bulletin lists January
      var s = iso(new Date(year, m[1] - 1, m[2]));
      r.what.split('/').forEach(function (w) {
        w = w.trim();
        var known = (days[s] || []).some(function (e) { return e.title.indexOf(w) >= 0 || w.indexOf(e.title) >= 0; });
        if (w && !known) add(s, { date: s, title: w });
      });
    });
    return days;
  }
  function eventsOn(days, s) {
    var evs = days[s] || [];
    return lastWednesday(s) && !evs.some(function (e) { return e.instead; }) ? evs.concat({ title: '수요찬양예배', time: '오후 8:00' }) : evs;
  }
  function loadEvents() {
    function get(u, empty) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : empty; }).catch(function () { return empty; }); }
    return Promise.all([get('events.json', []), get('bulletins/index.json', {})]).then(function (d) { return mergeEvents(d[0], d[1].news); });
  }
  function when(s) { return Number(s.slice(5, 7)) + '월 ' + Number(s.slice(8)) + '일 ' + ['주일', '월', '화', '수', '목', '금', '토'][weekday(s)]; }

  // 메인 한 주의 리듬: this week's dates, and what is special about each day
  function weekEvents() {
    var week = q('.week[data-dated]'); if (!week) return;
    var now = nyToday(), monday = plus(now, -((weekday(now) + 6) % 7));
    var cells = Array.prototype.slice.call(week.querySelectorAll('.day'));
    cells.forEach(function (cell, i) {
      var s = plus(monday, i), a = el('a', 'day__date', Number(s.slice(5, 7)) + '/' + Number(s.slice(8)));
      a.href = 'calendar.html#' + s; a.setAttribute('aria-label', when(s) + ' 일정 보기');
      cell.querySelector('.day__name b').insertAdjacentElement('afterend', a);
      var last = cell.querySelector('[data-last-week]'); if (last) last.remove(); // comes back as an event in the last week
    });
    loadEvents().then(function (days) {
      cells.forEach(function (cell, i) {
        var s = plus(monday, i), evs = eventsOn(days, s), first = cell.querySelector('.day__name').nextSibling;
        if (!evs.length) return;
        if (evs.some(function (e) { return e.instead; })) while (first) { var gone = first; first = first.nextSibling; gone.remove(); }
        evs.forEach(function (e) {
          var a = el('a', 'day__event'); a.href = 'calendar.html#' + s;
          a.appendChild(el('strong', null, e.title)); if (e.time) a.appendChild(document.createTextNode(e.time));
          cell.insertBefore(a, first);
        });
      });
    });
  }

  // calendar.html: one month at a time; #2027-01-10 opens that month and marks the day
  function calendar() {
    var table = q('[data-cal]'); if (!table) return;
    var body = table.querySelector('tbody'), list = q('[data-cal-list]'), now = nyToday(), month, picked, days = {};
    function draw() {
      var first = month + '-01', s = plus(first, -weekday(first));
      q('[data-cal-title]').textContent = Number(month.slice(0, 4)) + '년 ' + Number(month.slice(5)) + '월';
      body.textContent = ''; list.textContent = '';
      do {
        var tr = el('tr');
        for (var i = 0; i < 7; i++, s = plus(s, 1)) {
          var td = el('td'); tr.appendChild(td);
          if (s.slice(0, 7) !== month) continue;
          td.appendChild(el('span', 'cal__n', Number(s.slice(8))));
          if (s === now) { td.className = 'is-now'; td.setAttribute('aria-current', 'date'); }
          if (s === picked) td.classList.add('is-picked');
          eventsOn(days, s).forEach(function (e) {
            td.appendChild(el('span', 'cal__e', e.title));
            var li = el('li', s === picked ? 'is-picked' : null), r = el('div', 'row');
            r.appendChild(el('span', 'row__t', e.title)); r.appendChild(el('span', 'row__v', [when(s), e.time, e.place].filter(Boolean).join(', ')));
            li.appendChild(r); list.appendChild(li);
          });
        }
        body.appendChild(tr);
      } while (s.slice(0, 7) === month);
      if (!list.children.length) list.appendChild(el('li', 'cal-empty', '이 달에 등록된 일정이 아직 없습니다.'));
    }
    function fromHash() {
      var m = /^#(\d{4}-(?:0[1-9]|1[0-2])-\d\d)$/.exec(location.hash);
      picked = m ? m[1] : null; month = (picked || now).slice(0, 7); draw();
    }
    Array.prototype.forEach.call(qa('[data-cal-go]'), function (b) {
      b.addEventListener('click', function () {
        var n = +b.getAttribute('data-cal-go');
        month = n ? plus(month + '-15', n * 30).slice(0, 7) : now.slice(0, 7); draw();
      });
    });
    addEventListener('hashchange', fromHash); fromHash();
    loadEvents().then(function (d) { days = d; draw(); });
  }

  // 다음세대 탭
  function tabs() {
    var btns = qa('[role="tab"]'); if (!btns.length) return;
    function pick(id) {
      btns.forEach(function (b) {
        var on = b.getAttribute('aria-controls') === id;
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
      });
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { pick(b.getAttribute('aria-controls')); }); });
    // open the tab, then show the page from the tab buttons,
    // not from the panel the address points at
    function toHead(smooth) {
      var head = q('.subtabs'); if (!head) return;
      var bar = q('.mbar'), y = head.getBoundingClientRect().top + window.pageYOffset - (bar ? bar.offsetHeight : 0); // the bar slides in over the top
      window.scrollTo({ top: Math.max(0, y), behavior: smooth ? 'smooth' : 'auto' });
    }
    function isTab() { var h = location.hash.slice(1); return h === 'kids' || h === 'yg' || h === 'yam' ? h : ''; }
    function fromHash(e) {
      var h = isTab(); if (!h) return;
      pick(h); toHead(!!e && !reduceMotion());
    }
    function reduceMotion() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
    fromHash();
    if (isTab()) {
      // the browser jumps to #kids on its own after the page loads; move back to the buttons after that jump
      addEventListener('load', function () { setTimeout(function () { toHead(false); }, 60); });
    }
    addEventListener('hashchange', fromHash);
    // menu links on this page
    qa('a[href$="#kids"], a[href$="#yg"], a[href$="#yam"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (a.pathname !== location.pathname) return;
        e.preventDefault(); // the browser would scroll past the buttons to the panel
        if (location.hash !== a.hash) history.pushState(null, '', a.hash);
        fromHash(true);
      });
    });
  }

  // 다음세대: 부서 앨범 미리보기 (갤러리 데이터에서 앨범마다 사진 3장)

  // 찬양 오디오 목록: praise/*.json  {"tracks":[{"date":"2026-12-20","title":"곡 제목","note":"주일 2부","src":"...mp3"}]}
  function vals() {
    var list = document.querySelector('[data-vals]');
    if (!list || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    list.classList.add('is-live');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) e.target.classList.add('is-on');
        else if (e.boundingClientRect.top > 0) e.target.classList.remove('is-on');
      });
    }, { rootMargin: '0px 0px -35% 0px' });
    list.querySelectorAll('.vals__row').forEach(function (r) { io.observe(r); });
  }
  function tracks() {
    qa('[data-tracks]').forEach(function (box) {
      fetch(box.getAttribute('data-tracks'), { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (d) {
        var list = (d && d.tracks) || []; if (!list.length) return;
        list.sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
        var monthly = box.hasAttribute('data-monthly'), groups = {};
        list.forEach(function (t) { var k = (t.date || '').slice(0, monthly ? 7 : 4) || '기타'; (groups[k] = groups[k] || []).push(t); });
        box.textContent = '';
        Object.keys(groups).sort().reverse().forEach(function (k, i) {
          var det = document.createElement('details'); det.className = 'tracks__year'; if (i === 0) det.open = true;
          var sum = document.createElement('summary'); sum.textContent = (/^\d{4}-/.test(k) ? k.slice(0, 4) + '년 ' + (+k.slice(5)) + '월 찬양곡 다시듣기' : /^\d/.test(k) ? k + '년' : k) + ' · ' + groups[k].length + '곡'; det.appendChild(sum);
          var ol = document.createElement('ol'); ol.className = 'tracks__list';
          groups[k].forEach(function (t) {
            var li = document.createElement('li');
            var meta = document.createElement('div'); meta.className = 'tracks__meta';
            var tt = document.createElement('b'); tt.textContent = t.title || '찬양';
            var dd = document.createElement('span'); dd.textContent = (t.date || '').replace(/-/g, '.') + (t.note ? ' · ' + t.note : '');
            meta.appendChild(tt); meta.appendChild(dd);
            var au = document.createElement('audio'); au.controls = true; au.preload = 'none'; au.src = t.src;
            au.addEventListener('play', function () { qa('.tracks audio').forEach(function (o) { if (o !== au) o.pause(); }); });
            // 같은 달 다음 곡 이어 듣기. 아이폰은 누르지 않은 재생기의 자동 재생을 막으므로, 재생하던 재생기를 다음 곡과 맞바꾼다
            if (monthly) au.addEventListener('ended', function () {
              var here = au.parentNode, next = here.nextElementSibling; if (!next) return;
              var other = next.querySelector('audio'), src = other.src;
              other.src = au.src; au.src = src;
              here.appendChild(other); next.appendChild(au); au.play().catch(function () {});
            });
            li.appendChild(meta); li.appendChild(au); ol.appendChild(li);
          });
          det.appendChild(ol); box.appendChild(det);
        });
      });
    });
  }
  function albumPreviews() {
    var boxes = qa('[data-albums]'); if (!boxes.length) return;
    // fixed albums (data-albums) + any album whose title matches data-album-match, newest first
    fetch('gallery/index.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (idx) {
      var all = (idx && idx.albums) || [];
      boxes.forEach(function (box) { fill(box, all); });
    });
  }
  function fill(box, all) {
      var fixed = box.getAttribute('data-albums').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var m = box.getAttribute('data-album-match'), re = m ? new RegExp(m, 'i') : null;
      var max = +box.getAttribute('data-album-max') || 4;
      var pool = all.filter(function (a) { return fixed.indexOf(a.id) >= 0 || (re && re.test(a.title || '')); });
      fixed.forEach(function (id) { if (!pool.some(function (a) { return a.id === id; })) pool.push({ id: id, date: '' }); });
      pool.sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
      var ids = pool.slice(0, max).map(function (a) { return a.id; });
      Promise.all(ids.map(function (id) {
        return fetch('gallery/albums/' + id.trim() + '.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
      })).then(function (list) {
        list.forEach(function (a) {
          if (!a || !a.photos || !a.photos.length) return;
          var ph = a.photos, n = ph.length, picks = [];
          var ci = a.cover ? ph.findIndex(function (p) { return p.u === a.cover.u; }) : 0;
          [ci < 0 ? 0 : ci, Math.floor(n / 3), Math.floor(2 * n / 3)].forEach(function (i) { if (picks.indexOf(i) < 0 && i < n) picks.push(i); });
          for (var k = 1; picks.length < Math.min(3, n) && k < n; k++) if (picks.indexOf(k) < 0) picks.push(k);
          var url = 'gallery.html?album=' + encodeURIComponent(a.id);
          var card = document.createElement('article'); card.className = 'kid-album';
          var thumbs = document.createElement('div'); thumbs.className = 'kid-album__thumbs';
          picks.forEach(function (i, idx) {
            var l = document.createElement('a'); l.href = url + '#' + (i + 1);
            var img = document.createElement('img'); img.loading = 'lazy'; img.alt = a.title + ' 사진 ' + (idx + 1);
            img.src = ph[i].u + (idx === 0 ? '=w900-h600-c' : '=w440-h330-c');
            l.appendChild(img); thumbs.appendChild(l);
          });
          var meta = document.createElement('a'); meta.className = 'kid-album__meta'; meta.href = url;
          var d = (a.date || '').replace(/-/g, '.');
          meta.innerHTML = '<b></b><span></span><i aria-hidden="true">앨범 보기 →</i>';
          meta.querySelector('b').textContent = a.title === 'Vbs' ? 'VBS 여름성경학교' : a.title;
          meta.querySelector('span').textContent = d + ' · 사진 ' + (a.count || n) + '장';
          card.appendChild(thumbs); card.appendChild(meta); box.appendChild(card);
        });
        if (!box.children.length) box.parentNode.hidden = true;
      });
  }

  function sermons(list) {
    var box = q('[data-player]'); if (!box || !list || !list.length) return;
    var cur = list[0], ul = q('[data-sermons]');
    var lim = ul && +ul.dataset.limit; if (lim) list = list.slice(0, lim);
    function show(s, play) {
      cur = s;
      var t = q('[data-now-title]'); if (t) t.textContent = s.title;
      var m = q('[data-now-meta]'); if (m) m.textContent = dot(s.date) + ' 주일 · ' + (s.scripture || '한울림교회 주일설교');
      if (play) {
        var f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + s.id + '?autoplay=1&rel=0';
        f.title = s.title + ' 설교 영상';
        f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        f.allowFullscreen = true;
        box.replaceChildren(f);
      } else {
        var img = box.querySelector('img');
        if (img) { img.src = 'https://i.ytimg.com/vi/' + s.id + '/hqdefault.jpg'; img.alt = s.title + ' 설교 영상 미리보기'; }
      }
      if (ul) ul.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-current', b.dataset.id === s.id ? 'true' : 'false'); });
    }
    var play = box.querySelector('[data-play]');
    if (play) play.addEventListener('click', function () { show(cur, true); });
    if (ul) {
      ul.replaceChildren();
      list.forEach(function (s) {
        var li = el('li'), b = el('button');
        b.type = 'button'; b.dataset.id = s.id;
        var t = el('span', 'sl__main'); var tt = el('span', 'row__t sl__t', s.title); tt.title = s.title; t.appendChild(tt);
        if (s.scripture) t.appendChild(el('span', 'sl__s', s.scripture));
        b.appendChild(t); b.appendChild(el('span', 'row__v sl__d', dot(s.date)));
        b.addEventListener('click', function () { show(s, true); box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); });
        li.appendChild(b); ul.appendChild(li);
      });
    }
    show(cur, false);
  }

  // "월간한울림 1월호가 나왔습니다" opens that issue, once it has been uploaded to its year's book
  function linkMonthly(li, text, date) {
    var m = text.match(/월간\s*한울림\s*(\d{1,2})\s*월호/); if (!m) return;
    var y = +date.slice(0, 4), mon = +m[1], now = +date.slice(5, 7);
    if (mon - now > 6) y--; else if (now - mon > 6) y++; // a December bulletin talks about January's issue
    var id = y + '-' + (mon < 10 ? '0' : '') + mon, page = 'monthly-' + y + '.html';
    fetch(abs(page)).then(function (r) { return r.ok ? r.text() : ''; }).then(function (h) {
      if (((h.match(/data-issues="([^"]*)"/) || [])[1] || '').split(' ').every(function (s) { return s.split(':')[0] !== id; })) return;
      var a = el('a', null, m[0]); a.href = abs(page) + '#' + id;
      li.replaceChildren(text.slice(0, m.index), a, text.slice(m.index + m[0].length));
    }).catch(function () {});
  }

  function news(n, bulletins) {
    var items = q('[data-news-list]'), sched = q('[data-news-schedule]');
    if (!n) return;
    qa('[data-news-date]').forEach(function (d) { d.textContent = kdate(n.date); });
    var pdf = (bulletins || []).filter(function (b) { return b.date === n.date; })[0];
    qa('[data-news-pdf]').forEach(function (a) { if (pdf) a.href = abs(pdf.file); });
    if (items) {
      items.replaceChildren();
      var lim = Number(items.dataset.limit) || n.items.length;
      n.items.slice(0, lim).forEach(function (t) { var li = el('li', null, t); items.appendChild(li); linkMonthly(li, t, n.date); });
    }
    if (sched) {
      sched.replaceChildren();
      n.schedule.forEach(function (r) {
        var li = el('li'), row = el('div', 'row');
        row.appendChild(el('span', 'row__t', r.what)); row.appendChild(el('span', 'row__v', r.when));
        li.appendChild(row); sched.appendChild(li);
      });
    }
  }

  function bulletinArchive(list) {
    qa('[data-bulletin-latest]').forEach(function (a) {
      if (!list.length) return;
      a.href = abs(list[0].file);
      var d = a.querySelector('[data-bulletin-date]'); if (d) d.textContent = kdate(list[0].date) + ' 주보';
    });
    var box = q('[data-bulletin-list]'); if (!box || !list.length) return;
    // one year at a time, picked with the year buttons (there are bulletins from 2014 on)
    var years = [];
    list.forEach(function (b) { var y = b.date.slice(0, 4); if (years.indexOf(y) < 0) years.push(y); });
    var chips = el('div', 'chips'), ul = el('ul', 'rows');
    chips.style.margin = '8px 0 28px';
    function show(y) {
      ul.replaceChildren();
      list.filter(function (b) { return b.date.slice(0, 4) === y; }).forEach(function (b) {
        var li = el('li'), a = el('a');
        a.href = abs(b.file);
        a.appendChild(el('span', 'row__t', kdate(b.date) + ' 주보'));
        a.appendChild(el('span', 'row__v', 'PDF 열기'));
        li.appendChild(a); ul.appendChild(li);
      });
      chips.querySelectorAll('button').forEach(function (c) { c.setAttribute('aria-pressed', c.textContent === y + '년' ? 'true' : 'false'); });
    }
    years.forEach(function (y) { var c = el('button', null, y + '년'); c.type = 'button'; c.addEventListener('click', function () { show(y); }); chips.appendChild(c); });
    box.replaceChildren(chips, ul);
    show(years[0]);
  }

  function columnTeaser(cols) {
    if (!cols || !cols.length) return;
    var c = cols[0];
    qa('[data-column-card]').forEach(function (a) { a.href = 'columns.html?d=' + c.date; });
    var t = q('[data-column-title]'); if (t) t.textContent = c.title || dot(c.date) + ' 칼럼';
    var m = q('[data-column-meta]'); if (m) m.textContent = dot(c.date) + ' 주일 · ' + (c.author || '김원재') + ' 목사';
    var x = q('[data-column-excerpt]'); if (x) x.textContent = c.excerpt || '';
  }

  function columnReader() {
    var body = q('[data-col-body]'); if (!body) return;
    fetch(ROOT + 'columns/all.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (cols) {
      if (!cols || !cols.length) return;
      var want = new URLSearchParams(location.search).get('d');
      var i = Math.max(0, cols.findIndex(function (c) { return c.date === want; }));
      var c = cols[i], name = c.title || dot(c.date) + ' 칼럼', who = c.author || '김원재';
      document.title = name + ' | 목회칼럼 | 한울림교회 Hanullim Church';
      q('[data-col-title]').textContent = name;
      var sign = q('[data-col-sign]');
      var role = { '김원재': ' 목사', '차유미': ' 목사', 'Nathan Gasaway': ' 목사', '박언약': ' 전도사' }[who] || '';
      q('[data-col-meta]').textContent = sign ? dot(c.date) + ' 주일' : dot(c.date) + ' 주일 · ' + who + role;
      if (sign) sign.textContent = who + role;
      body.replaceChildren();
      if (c.paragraphs) c.paragraphs.forEach(function (p) { body.appendChild(el('p', null, p)); });
      else if (c.file) { var img = el('img'); img.src = abs(c.file); img.alt = '목회칼럼 「' + name + '」 전문'; body.appendChild(img); }
      var pager = q('[data-col-pager]'); pager.replaceChildren();
      [[cols[i + 1], '이전 칼럼', 'prev'], [cols[i - 1], '다음 칼럼', 'next']].forEach(function (p) {
        if (!p[0]) return;
        var a = el('a', p[2]); a.href = 'columns.html?d=' + p[0].date;
        a.appendChild(el('small', null, p[1] + ' · ' + dot(p[0].date)));
        a.appendChild(el('b', null, p[0].title || dot(p[0].date)));
        pager.appendChild(a);
      });
      var years = [], ul = q('[data-col-list]'), chips = q('[data-col-years]');
      cols.forEach(function (x) { var y = x.date.slice(0, 4); if (years.indexOf(y) < 0) years.push(y); });
      function show(y) {
        ul.replaceChildren();
        cols.filter(function (x) { return x.date.slice(0, 4) === y; }).forEach(function (x) {
          var li = el('li'), a = el('a');
          a.href = 'columns.html?d=' + x.date;
          if (x === c) a.setAttribute('aria-current', 'page');
          var tt = el('span', 'row__t', (x.title || '칼럼') + (x.author && x.author !== '김원재' ? ' · ' + x.author : '')); tt.title = tt.textContent; a.appendChild(tt);
          a.appendChild(el('span', 'row__v', dot(x.date)));
          li.appendChild(a); ul.appendChild(li);
        });
        chips.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.textContent === y + '년' ? 'true' : 'false'); });
      }
      chips.replaceChildren();
      years.forEach(function (y) { var b = el('button', null, y + '년'); b.type = 'button'; b.addEventListener('click', function () { show(y); }); chips.appendChild(b); });
      show(c.date.slice(0, 4));
    }).catch(function () {});
  }

  // 스크롤하면 아래에서 떠오르기: blocks rise into place as they come into view,
  // and the 울림 bars start growing from the bottom only once they are on screen.
  // The page head adds html.rv before anything is drawn; without this script it is removed again.
  var io = null;
  function gridLike(e) {
    if (e.children.length < 2) return false;
    if (e.tagName === 'SECTION') return true;
    var s = getComputedStyle(e);
    return s.display.indexOf('grid') >= 0 || (s.display.indexOf('flex') >= 0 && s.flexWrap === 'wrap' && s.flexDirection.indexOf('row') === 0) || /^(UL|OL)$/.test(e.tagName);
  }
  function mark(e, i, depth) {
    if (e.hasAttribute('data-rv') || (e.parentElement && e.parentElement.closest('[data-rv]')) || /^(SCRIPT|STYLE|DIALOG|TEMPLATE)$/.test(e.tagName) || e.hidden || /__bg\b|hero-slides|hero-tint/.test(e.className)) return;
    if (depth < 3 && (gridLike(e) || /\b(wrap|band__in|qtiles|qics)\b/.test(e.className))) { Array.prototype.forEach.call(e.children, function (c, j) { mark(c, j, depth + 1); }); return; }
    e.setAttribute('data-rv', '');
    e.style.setProperty('--rv-d', Math.min(i, 6) * 70 + 'ms');
    io.observe(e);
  }
  function reveal(scope) {
    if (!document.documentElement.classList.contains('rv')) return;
    if (!io) {
      if (!('IntersectionObserver' in window)) { document.documentElement.classList.remove('rv'); return; }
      io = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    }
    var first = q('section');
    var sections = scope ? [scope] : qa('main section, body > section');
    Array.prototype.forEach.call(sections, function (s) {
      if (!scope && (s === first || s.classList.contains('page-hero'))) return;
      Array.prototype.forEach.call(s.children, function (c, i) { mark(c, i, 0); });
    });
    qa('.bars').forEach(function (b) { if (!b.classList.contains('is-in')) io.observe(b); });
    // anything near the very bottom can't scroll far enough to be seen: show it when the page bottom is reached
    if (!window.__rvEnd) { window.__rvEnd = true; addEventListener('scroll', function () {
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) qa('[data-rv]:not(.is-in)').forEach(function (e) { e.classList.add('is-in'); });
    }, { passive: true }); }
  }
  window.hanullimReveal = function (scope) {
    if (scope) Array.prototype.forEach.call(scope.querySelectorAll('[data-rv]'), function (e) { e.removeAttribute('data-rv'); });
    reveal(scope);
  };
  window.rvReady = true;

  document.addEventListener('DOMContentLoaded', function () {
    reveal();
    today(); weekEvents(); beats(); calendar(); tabs(); columnReader(); albumPreviews(); tracks(); vals();
    if (!q('[data-player],[data-news-list],[data-news-schedule],[data-bulletin-list],[data-bulletin-latest],[data-column-card]')) return;
    fetch(ROOT + 'bulletins/index.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (d) {
        var list = Array.isArray(d) ? d : (d.bulletins || []);
        sermons(d.sermons); news(d.news, list); bulletinArchive(list); columnTeaser(d.columns);
      }).catch(function () {});
  });
})();

/* home hero: photo slides with indicator bars, swipe, and autoplay */
(function () {
  var box = document.querySelector('[data-slides]'), dots = document.querySelector('[data-dots]');
  if (!box || !dots) return;
  var imgs = Array.prototype.slice.call(box.querySelectorAll('img')), cur = 0, timer = null;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  box.classList.add('js');
  imgs.forEach(function (im, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', (i + 1) + '번째 사진 보기');
    b.addEventListener('click', function () { go(i); restart(); });
    dots.appendChild(b);
  });
  function go(n) {
    cur = (n + imgs.length) % imgs.length;
    imgs.forEach(function (im, i) { im.classList.toggle('is-on', i === cur); });
    Array.prototype.forEach.call(dots.children, function (b, i) { if (i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }
  function restart() { if (still) return; clearInterval(timer); timer = setInterval(function () { go(cur + 1); }, 6000); }
  go(0); restart();
  var hero = box.closest('section'), x0 = null, y0 = null;
  hero.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  hero.addEventListener('touchend', function (e) {
    if (x0 == null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { go(cur + (dx < 0 ? 1 : -1)); restart(); }
    x0 = null;
  }, { passive: true });
  document.addEventListener('visibilitychange', function () { if (document.hidden) clearInterval(timer); else restart(); });
})();

/* back to top: shows when scrolling back up after reading down the page */
(function () {
  var btn = document.querySelector('[data-top]'); if (!btn) return;
  // on phones a slim bar with the church name and the menu button slides down from the top while scrolling up
  var opener = document.querySelector('[data-menu-open]'), brand = document.querySelector('.site-head .brand'), fab = null;
  if (opener && brand) {
    fab = document.createElement('div');
    fab.className = 'mbar'; fab.hidden = true;
    var b2 = brand.cloneNode(true); b2.removeAttribute('id');
    var m2 = document.createElement('button');
    m2.type = 'button'; m2.className = 'menu-btn'; m2.setAttribute('aria-label', '메뉴 열기');
    m2.innerHTML = '<span></span><span></span><span></span>';
    m2.addEventListener('click', function () { fab.classList.remove('is-on'); btn.classList.remove('is-on'); opener.click(); });
    fab.appendChild(b2); fab.appendChild(m2);
    document.body.appendChild(fab);
  }
  var last = scrollY, hideT;
  addEventListener('scroll', function () {
    var y = scrollY, up = y < last - 4, down = y > last + 4;
    if (y > 700 && up) { btn.hidden = false; requestAnimationFrame(function () { btn.classList.add('is-on'); }); clearTimeout(hideT); hideT = setTimeout(function () { btn.classList.remove('is-on'); }, 3000); }
    else if (y < 300 || down) { btn.classList.remove('is-on'); }
    if (fab) {
      // the bar stays while reading back up, and leaves when reading on or when the real header is in view
      if (y > 160 && up) { fab.hidden = false; requestAnimationFrame(function () { fab.classList.add('is-on'); }); }
      else if (y < 90 || down) { fab.classList.remove('is-on'); }
    }
    last = y;
  }, { passive: true });
  btn.addEventListener('click', function () {
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); btn.classList.remove('is-on');
    var skip = document.querySelector('.skip'); setTimeout(function () { (document.querySelector('.brand') || document.body).focus({ preventScroll: true }); }, 600);
  });
})();

/* 첫 화면 영상: 핸드폰은 세로, 컴퓨터는 가로 영상. 움직임 줄이기를 켠 경우엔 사진 그대로 */
(function(){
  var v = document.querySelector('[data-hero-video]');
  if (!v) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var tall = window.matchMedia('(max-width:700px)').matches;
  v.src = tall ? v.getAttribute('data-tall') : v.getAttribute('data-wide');
  v.muted = true;
  v.addEventListener('playing', function(){ v.closest('.hero').classList.add('has-video'); }, { once: true });
  var p = v.play(); if (p && p.catch) p.catch(function(){});
})();
