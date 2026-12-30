(function () {
  // the page says which book it is: <div class="book" data-dir data-pages data-width data-height data-name>; pages are 01.jpg, 02.jpg … ; data-issues="2026-01:1 2026-02:4" (month:first page) shows the newest issue first, the admin upload adds to it
  var stage = document.querySelector('.stage'), book = document.querySelector('.book');
  var PAGES = +book.dataset.pages, RATIO = book.dataset.width / book.dataset.height;
  var range = document.querySelector('input'), out = document.querySelector('output');
  var prev = document.querySelector('[data-prev]'), next = document.querySelector('[data-next]');
  var starts = (book.dataset.issues || ':1').split(' ').map(function (s) { return +s.split(':')[1]; }), files = [];
  // monthly-2026.html#2026-11 opens at that issue
  var hash = location.hash.slice(1), want = hash && (((book.dataset.issues || '').split(' ').filter(function (s) { return s.split(':')[0] === hash; })[0] || '').split(':')[1]);
  starts.forEach(function (s, i) { var one = []; for (var n = s; n < (starts[i + 1] || PAGES + 1); n++) one.push(n); files = one.concat(files); });
  var two, leaves, max, cur = 0; // cur = how many leaves are turned

  function face(n, back) {
    var f = document.createElement('div');
    f.className = 'face' + (back ? ' face--back' : '');
    if (n) {
      var i = new Image();
      i.alt = n === 1 ? '앞표지' : n === PAGES ? '뒤표지' : book.dataset.name + ' ' + n + '번째 쪽';
      i.dataset.src = book.dataset.dir + (files[n - 1] < 10 ? '0' : '') + files[n - 1] + '.jpg';
      i.draggable = false;
      f.appendChild(i);
    }
    return f;
  }
  function build(page) {
    book.textContent = '';
    leaves = [];
    for (var n = 1; n <= PAGES; n += two ? 2 : 1) {
      var l = document.createElement('div');
      l.className = 'leaf';
      l.appendChild(face(n));
      l.appendChild(face(two && n < PAGES ? n + 1 : 0, true));
      l.addEventListener('transitionend', settle);
      leaves.push(l); book.appendChild(l);
    }
    max = two ? leaves.length : leaves.length - 1;
    range.max = max;
    cur = two ? Math.floor(page / 2) : page - 1;
    leaves.forEach(function (l, i) { l.classList.toggle('is-turned', i < cur); });
    settle(); show();
  }
  function settle() { leaves.forEach(function (l, i) { l.style.zIndex = i < cur ? i : PAGES - i; }); }
  function page() { return two ? Math.min(PAGES, Math.max(1, cur * 2)) : cur + 1; }
  function show() {
    leaves.forEach(function (l, i) {
      l.setAttribute('aria-hidden', two ? i !== cur && i !== cur - 1 : i !== cur);
      if (Math.abs(i - cur) <= 3) l.querySelectorAll('img[data-src]').forEach(function (m) { m.src = m.dataset.src; m.removeAttribute('data-src'); });
    });
    // a closed book sits in the middle
    book.style.transform = two && cur === 0 ? 'translateX(-25%)' : two && cur === max ? 'translateX(25%)' : '';
    var p = page();
    range.value = cur;
    out.textContent = (two && cur > 0 && cur < max ? p + '–' + (p + 1) : p) + ' / ' + PAGES;
    range.setAttribute('aria-valuetext', out.textContent);
    prev.disabled = cur === 0; next.disabled = cur === max;
  }
  function go(to) {
    to = Math.max(0, Math.min(max, to));
    if (to === cur) return;
    var from = cur; cur = to;
    book.classList.add('is-live'); // no slide-in when the page first opens
    leaves.forEach(function (l, i) {
      var turned = i < cur;
      if (turned !== l.classList.contains('is-turned')) l.style.zIndex = PAGES * 2 + (to > from ? -i : i);
      l.classList.toggle('is-turned', turned);
    });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) settle();
    show();
  }
  function size() {
    var w = stage.clientWidth - 24, h = stage.clientHeight - 16, was = two;
    two = w > h * RATIO * 1.5 && w > 640;
    var pw = Math.floor(Math.min(w / (two ? 2 : 1), h * RATIO));
    book.style.setProperty('--w', pw + 'px');
    book.style.setProperty('--h', Math.round(pw / RATIO) + 'px');
    book.style.setProperty('--n', two ? 2 : 1);
    if (was !== two) build(leaves ? (was ? Math.max(1, cur * 2) : cur + 1) : Math.max(1, files.indexOf(+want) + 1));
  }

  prev.onclick = function () { go(cur - 1); };
  next.onclick = function () { go(cur + 1); };
  range.oninput = function () { go(+range.value); };
  addEventListener('keydown', function (e) {
    if (e.target === range) return;
    if (e.key === 'ArrowRight') go(cur + 1); else if (e.key === 'ArrowLeft') go(cur - 1);
  });
  // pointer: a swipe turns that way, a tap turns towards the side tapped; not while pinch-zoomed
  var x0 = null;
  stage.addEventListener('pointerdown', function (e) { x0 = e.isPrimary ? e.clientX : null; });
  stage.addEventListener('pointercancel', function () { x0 = null; });
  stage.addEventListener('pointerup', function (e) {
    if (x0 === null || e.button || (window.visualViewport && visualViewport.scale > 1.05)) return;
    var d = e.clientX - x0; x0 = null;
    if (Math.abs(d) > 40) go(cur + (d < 0 ? 1 : -1));
    else if (Math.abs(d) < 8) go(cur + (e.clientX > innerWidth / 2 ? 1 : -1));
  });
  addEventListener('resize', size);
  size();
})();
