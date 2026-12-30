// 자료실: 영상 재생 창, 안내문 크게 보기, 다니엘 식단 창, 성경 퀴즈
(function () {
  var q = function (s, r) { return (r || document).querySelector(s); };
  var qa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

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

  // the monthly cover opens the newest year's book (the admin upload adds that button first)
  q('#monthly .res__pic').href = q('#monthly .res__btns a').href;

  // the Daniel fast menu and the quiz each open in their own window
  qa('[data-open]').forEach(function (b) { b.addEventListener('click', function () { document.getElementById(b.getAttribute('data-open')).showModal(); }); });
  qa('.quiz-win').forEach(function (w) {
    w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('[data-close]')) w.close(); });
  });

  // Bible quiz: a card shows its answer when pressed (the level tabs are handled in v2.js)
  qa('.qcard').forEach(function (c) {
    c.addEventListener('click', function () { c.setAttribute('aria-expanded', c.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); });
  });
})();
