// 자료실: 영상 재생 창, 안내문 크게 보기, 움직이는 식단, 성경 퀴즈
(function () {
  var q = function (s, r) { return (r || document).querySelector(s); };
  var qa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // a window over the page for a video or a picture
  var viewer = q('[data-viewer]'), body = q('[data-viewer-body]');
  function open(node) {
    body.replaceChildren(node);
    if (viewer.showModal) viewer.showModal(); else viewer.setAttribute('open', '');
  }
  function close() { body.replaceChildren(); viewer.close ? viewer.close() : viewer.removeAttribute('open'); }
  q('[data-viewer-close]').addEventListener('click', close);
  viewer.addEventListener('click', function (e) { if (e.target === viewer) close(); });
  viewer.addEventListener('close', function () { body.replaceChildren(); });

  function playVideo(id, title) {
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.title = title || '영상';
    open(f);
  }
  document.addEventListener('click', function (e) {
    var v = e.target.closest('[data-yt]');
    if (v) { playVideo(v.getAttribute('data-yt'), v.textContent.trim()); return; }
    var z = e.target.closest('[data-zoom]');
    if (z) { e.preventDefault(); var img = new Image(); img.src = z.href; img.alt = z.querySelector('img').alt; open(img); }
  });

  // year-end videos from the YouTube playlist, when the site build has them: links that open YouTube
  var list = q('[data-recaps]');
  if (list) fetch('../bulletins/index.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
    if (!d.recaps || !d.recaps.length) return;
    list.replaceChildren();
    d.recaps.forEach(function (v) {
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = 'https://www.youtube.com/watch?v=' + v.id; a.textContent = v.title; a.target = '_blank'; a.rel = 'noopener';
      li.append(a); list.append(li);
    });
    var cover = q('[data-recap-cover]');
    if (cover) { cover.href = 'https://www.youtube.com/watch?v=' + d.recaps[0].id; cover.querySelector('img').src = 'https://i.ytimg.com/vi/' + d.recaps[0].id + '/hqdefault.jpg'; }
  }).catch(function () {});

  // the quiz opens in its own window
  var win = q('[data-quiz-win]');
  qa('[data-quiz-open]').forEach(function (b) { b.addEventListener('click', function () { win.showModal ? win.showModal() : win.setAttribute('open', ''); }); });
  q('[data-quiz-close]').addEventListener('click', function () { win.close ? win.close() : win.removeAttribute('open'); });
  win.addEventListener('click', function (e) { if (e.target === win) win.close(); });

  // the menu rail moves on by itself, and stops while someone is using it
  var rail = q('[data-rail-track]');
  if (rail) {
    var step = function () { var c = rail.querySelector('.menu-card'); return c ? c.getBoundingClientRect().width + 20 : 300; };
    var go = function (dir) {
      var end = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
      if (dir > 0 && end) rail.scrollTo({ left: 0, behavior: calm ? 'auto' : 'smooth' });
      else rail.scrollBy({ left: dir * step(), behavior: calm ? 'auto' : 'smooth' });
    };
    q('[data-rail-prev]').addEventListener('click', function () { stop(); go(-1); });
    q('[data-rail-next]').addEventListener('click', function () { stop(); go(1); });
    var timer = null, held = false;
    function start() { if (!calm && !timer && !held) timer = setInterval(function () { go(1); }, 3200); }
    function stop() { clearInterval(timer); timer = null; }
    ['pointerenter', 'focusin', 'touchstart'].forEach(function (ev) { rail.addEventListener(ev, function () { held = true; stop(); }, { passive: true }); });
    ['pointerleave', 'focusout'].forEach(function (ev) { rail.addEventListener(ev, function () { held = false; start(); }); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }).observe(rail);
    else start();
  }

  // Bible quiz: tabs by level, a card shows its answer when pressed
  qa('[data-quiz-tab]').forEach(function (t) {
    t.addEventListener('click', function () {
      qa('[data-quiz-tab]').forEach(function (x) { x.setAttribute('aria-selected', x === t ? 'true' : 'false'); });
      qa('[data-quiz]').forEach(function (p) { p.hidden = p.getAttribute('data-quiz') !== t.getAttribute('data-quiz-tab'); });
    });
  });
  qa('.qcard').forEach(function (c) {
    c.addEventListener('click', function () { c.setAttribute('aria-expanded', c.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); });
  });
})();
