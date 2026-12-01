// embed-client.js — keeps a framed widget honest and correctly sized.
// Runs inside /embed/<slug>, which is served with script-src 'self', so it has
// to live in a file rather than inline. It re-reads the public JSON every
// minute and only touches the DOM when the data actually changed.
(function () {
  var root = document.getElementById('lr-embed');
  if (!root) return;
  var api = root.getAttribute('data-api');
  var list = document.getElementById('lr-list');
  var last = '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function starRow(n) {
    var full = Math.max(0, Math.min(5, Math.round(Number(n) || 0)));
    return new Array(full + 1).join('★') + new Array(6 - full).join('☆');
  }

  function fmtDate(iso) {
    try {
      return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) { return ''; }
  }

  function row(r) {
    return '<li class="rev">' +
      '<div class="rh"><span class="st">' + starRow(r.rating) + '</span>' +
      '<span class="dt">' + esc(fmtDate(r.date)) + '</span></div>' +
      (r.title ? '<b class="rt">' + esc(r.title) + '</b>' : '') +
      '<p class="rb">' + esc(r.body) + '</p>' +
      '<span class="ra">' + esc(r.author) + '</span></li>';
  }

  function postHeight() {
    if (window.parent === window) return;
    window.parent.postMessage({ type: 'legitrank:height', height: document.documentElement.scrollHeight }, '*');
  }

  function apply(d) {
    if (!d || !d.business) return;
    var agg = root.querySelector('.agg');
    if (agg) {
      agg.innerHTML = '<b>' + (d.rating ? Number(d.rating).toFixed(1) : '—') + '</b> · ' +
        d.count + ' review' + (d.count === 1 ? '' : 's');
    }
    if (list) {
      list.innerHTML = d.reviews && d.reviews.length
        ? d.reviews.map(row).join('')
        : '<li class="empty">No reviews yet.</li>';
    }
  }

  function load() {
    fetch(api, { credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        var sig = JSON.stringify(d);
        if (sig !== last) { last = sig; apply(d); }
        postHeight();
      })
      .catch(function () {});
  }

  load();
  setInterval(load, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
  window.addEventListener('load', postHeight);
  if (window.ResizeObserver) new ResizeObserver(postHeight).observe(document.body);
})();
