// Fills the homepage's "이번 주 주보" link and the archive list from bulletins/index.json.
(function () {
  function label(iso) {
    var p = iso.split('-');
    return p[0] + '년 ' + Number(p[1]) + '월 ' + Number(p[2]) + '일 주보';
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  // 교회 소식: the newest bulletin's numbered news and its 교회일정 rows
  function fillNews(news, list) {
    var items = document.querySelector('[data-news-list]');
    var sched = document.querySelector('[data-news-schedule]');
    if (!items && !sched) return;
    if (!news) {
      if (items) items.replaceChildren(el('p', 'muted', '이번 주 소식은 주보에서 확인해 주세요.'));
      return;
    }
    document.querySelectorAll('[data-news-date]').forEach(function (d) {
      d.textContent = label(news.date).replace(' 주보', '') + ' 주보에서';
    });
    var pdf = list.filter(function (b) { return b.date === news.date; })[0];
    document.querySelectorAll('[data-news-pdf]').forEach(function (a) { if (pdf) a.href = pdf.file; });
    if (items) {
      items.replaceChildren();
      var lim = Number(items.dataset.limit) || news.items.length;
      news.items.slice(0, lim).forEach(function (t) { items.appendChild(el('li', null, t)); });
    }
    if (sched) {
      sched.replaceChildren();
      news.schedule.forEach(function (r) {
        var li = el('li');
        li.appendChild(el('span', 'rows__name', r.what));
        li.appendChild(el('span', 'rows__value', r.when));
        sched.appendChild(li);
      });
    }
  }
  function dot(iso) { var p = (iso || '').split('-'); return p.length === 3 ? p[0] + '.' + Number(p[1]) + '.' + Number(p[2]) : ''; }
  // 주일 설교: the newest sermon in the player, the rest as a list that plays in the same player
  function fillSermons(sermons) {
    var box = document.querySelector('[data-player]');
    if (!box || !sermons || !sermons.length) return;
    var list = document.querySelector('[data-sermons]');
    var current = sermons[0];
    function show(s, play) {
      current = s;
      var t = document.querySelector('[data-now-title]'); if (t) t.textContent = s.title;
      var d = document.querySelector('[data-now-date]'); if (d) d.textContent = dot(s.date) + ' 주일';
      var x = document.querySelector('[data-now-text]'); if (x) x.textContent = s.scripture || '한울림교회 주일설교';
      if (play) {
        var f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + s.id + '?autoplay=1&rel=0';
        f.title = s.title + ' 설교 영상';
        f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        f.allowFullscreen = true;
        box.replaceChildren(f);
      } else {
        var img = box.querySelector('[data-poster]');
        if (img) {
          var tries = ['https://i.ytimg.com/vi/' + s.id + '/hqdefault.jpg', '../photos/worship-2.jpg'];
          img.onerror = function () { var next = tries.shift(); if (next) img.src = next; else img.onerror = null; };
          img.src = 'https://i.ytimg.com/vi/' + s.id + '/maxresdefault.jpg';
          img.alt = s.title + ' 설교 영상 미리보기';
        }
        var b = box.querySelector('[data-play]'); if (b) b.setAttribute('aria-label', s.title + ' 설교 영상 재생');
      }
      if (list) list.querySelectorAll('button').forEach(function (btn) { btn.setAttribute('aria-current', btn.dataset.id === s.id ? 'true' : 'false'); });
    }
    var play = box.querySelector('[data-play]');
    if (play) play.addEventListener('click', function () { show(current, true); });
    if (list) {
      list.replaceChildren();
      var count = list.dataset.count === 'all' ? sermons.length : Number(list.dataset.count) || 6;
      sermons.slice(0, count).forEach(function (s) {
        var li = el('li'), b = el('button');
        b.type = 'button'; b.dataset.id = s.id;
        var t = el('span', 't', s.title); t.appendChild(el('small', null, s.scripture || ''));
        b.appendChild(t); b.appendChild(el('span', 'd', dot(s.date)));
        b.addEventListener('click', function () { show(s, true); box.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); });
        li.appendChild(b); list.appendChild(li);
      });
    }
    show(current, false);
  }
  // 목회칼럼: the newest column's title and opening lines on the home page
  function fillColumns(columns) {
    if (!columns || !columns.length) return;
    var c = columns[0];
    document.querySelectorAll('[data-column-card]').forEach(function (a) { a.href = 'columns.html?d=' + c.date; });
    var t = document.querySelector('[data-column-title]'); if (t) t.textContent = c.title || dot(c.date) + ' 칼럼';
    var m = document.querySelector('[data-column-meta]'); if (m) m.textContent = dot(c.date) + ' 주일 · ' + (c.author || '김원재');
    var x = document.querySelector('[data-column-excerpt]'); if (x) x.textContent = c.excerpt || '';
  }
  fetch('../bulletins/index.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (data) {
      var list = Array.isArray(data) ? data : (data.bulletins || []);
      /* design B lives in v4/: shared files sit one folder up */
      list.forEach(function (b) { if (b.file && !/^(https?:|\/)/.test(b.file)) b.file = '../' + b.file; });
      fillNews(data && data.news, list);
      fillSermons(data && data.sermons);
      fillColumns(data && data.columns);
      if (!list.length) {
        var empty = document.querySelector('[data-bulletin-list]');
        if (empty) empty.innerHTML = '<p class="muted">아직 올린 주보가 없습니다.</p>';
        return;
      }
      var latest = document.querySelector('[data-bulletin-latest]');
      if (latest) {
        latest.href = list[0].file;
        var d = latest.querySelector('[data-bulletin-date]');
        if (d) d.textContent = label(list[0].date);
      }
      var archive = document.querySelector('[data-bulletin-list]');
      if (!archive) return;
      archive.innerHTML = '';
      var year = null, ul = null;
      list.forEach(function (b) {
        var y = b.date.slice(0, 4);
        if (y !== year) {
          year = y;
          var h = document.createElement('h2');
          h.textContent = y + '년';
          archive.appendChild(h);
          ul = document.createElement('ul');
          ul.className = 'rows linkrows';
          archive.appendChild(ul);
        }
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = b.file;
        a.innerHTML = '<span class="rows__name"></span><span class="rows__value">PDF <span aria-hidden="true">↗</span></span>';
        a.firstChild.textContent = label(b.date);
        li.appendChild(a);
        ul.appendChild(li);
      });
    })
    .catch(function () {});
})();
