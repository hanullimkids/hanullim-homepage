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

  // year-end videos from the YouTube playlist, when the site build has them
  var list = q('[data-recaps]');
  if (list) fetch('../bulletins/index.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
    if (!d.recaps || !d.recaps.length) return;
    list.replaceChildren();
    d.recaps.forEach(function (v) {
      var li = document.createElement('li');
      var b = document.createElement('button'); b.type = 'button'; b.className = 'vid'; b.setAttribute('data-yt', v.id);
      var th = document.createElement('span'); th.className = 'vid__thumb';
      var im = new Image(); im.src = 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg'; im.alt = ''; im.loading = 'lazy';
      var pl = document.createElement('span'); pl.className = 'vid__play';
      th.append(im, pl);
      var t = document.createElement('span'); t.className = 'vid__t'; t.textContent = v.title;
      b.append(th, t); li.append(b); list.append(li);
    });
  }).catch(function () {});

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
