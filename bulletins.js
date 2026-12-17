// Fills the homepage's "이번 주 주보" link and the archive list from bulletins/index.json.
(function () {
  function label(iso) {
    var p = iso.split('-');
    return p[0] + '년 ' + Number(p[1]) + '월 ' + Number(p[2]) + '일 주보';
  }
  fetch('bulletins/index.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (list) {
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
