// app.js — language toggle, star rating input
(function () {
  // ---------- language toggle with persistence ----------
  var NY = false;
  try { NY = localStorage.getItem('lr_lang') === 'ny'; } catch (e) {}

  function applyLang() {
    document.documentElement.lang = NY ? 'ny' : 'en';
    var btn = document.getElementById('langBtn');
    if (btn) btn.textContent = NY ? 'English' : 'Chichewa';
    document.querySelectorAll('[data-en]').forEach(function (el) {
      var t = NY ? el.getAttribute('data-ny') : el.getAttribute('data-en');
      if (t !== null) el.textContent = t;
    });
  }
  window.toggleLang = function () {
    NY = !NY;
    try { localStorage.setItem('lr_lang', NY ? 'ny' : 'en'); } catch (e) {}
    applyLang();
  };
  document.addEventListener('DOMContentLoaded', applyLang);
  var lb = document.getElementById('langBtn');
  if (lb) lb.addEventListener('click', window.toggleLang);

  // ---------- mobile menu ----------
  var mb = document.getElementById('menuBtn');
  var menu = document.getElementById('menu');
  if (mb && menu) {
    mb.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      mb.classList.toggle('open', open);
      mb.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) { menu.classList.remove('open'); mb.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); }
    });
    document.addEventListener('click', function (e) {
      if (!menu.contains(e.target) && !mb.contains(e.target)) { menu.classList.remove('open'); mb.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); }
    });
  }

  // ---------- star rating input ----------
  document.addEventListener('DOMContentLoaded', function () {
    var wrap = document.querySelector('.stars-input');
    if (!wrap) return;
    var hidden = document.getElementById('ratingVal');
    function paint(v) {
      wrap.querySelectorAll('.star-btn').forEach(function (b) {
        b.classList.toggle('on', Number(b.dataset.v) <= v);
      });
    }
    wrap.querySelectorAll('.star-btn').forEach(function (btn) {
      function go() { paint(Number(btn.dataset.v)); if (hidden) hidden.value = btn.dataset.v; }
      btn.addEventListener('mouseenter', function () { paint(Number(btn.dataset.v)); });
      btn.addEventListener('mouseleave', function () { paint(Number(hidden.value)); });
      btn.addEventListener('click', go);
      // keyboard: 1-5
      btn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  });
})();

  // ---------- feedback quick stars ----------
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.fb-stars').forEach(function (wrap) {
      var url = wrap.getAttribute('data-url') || '';
      var stars = Array.prototype.slice.call(wrap.querySelectorAll('.fstar'));
      function paint(v) {
        stars.forEach(function (b, i) { b.classList.toggle('on', i < v); });
      }
      stars.forEach(function (btn, i) {
        var v = i + 1;
        btn.addEventListener('mouseenter', function () { paint(v); });
        btn.addEventListener('mouseleave', function () { paint(0); });
        btn.addEventListener('click', function () { window.location.href = url + '?rating=' + v; });
      });
    });
  });


  // ---------- add-business stepper (progressive enhancement) ----------
  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('addBizForm');
    if (!form) return;
    var steps = Array.prototype.slice.call(form.querySelectorAll('.step'));
    var bar = Array.prototype.slice.call(document.querySelectorAll('#stepBar li'));
    var next = form.querySelector('[data-next]');
    var back = form.querySelector('[data-back]');
    var submit = form.querySelector('[data-submit]');
    var cur = Math.min(steps.length, Math.max(1, parseInt(form.getAttribute('data-start'), 10) || 1));
    form.classList.add('js-steps');

    function stepValid(n) {
      var els = steps[n - 1].querySelectorAll('input, select, textarea');
      for (var i = 0; i < els.length; i++) {
        if (!els[i].checkValidity()) { els[i].reportValidity(); return false; }
      }
      return true;
    }
    function summary() {
      var dl = document.getElementById('addSummary');
      if (!dl) return;
      while (dl.firstChild) dl.removeChild(dl.firstChild);
      [['bn', 'Name'], ['bc', 'Category'], ['bci', 'City'], ['bco', 'Country'], ['bd', 'Description'], ['bw', 'Website'], ['bp', 'Phone']].forEach(function (f) {
        var el = document.getElementById(f[0]);
        if (!el || !el.value) return;
        var dt = document.createElement('dt'); dt.textContent = f[1];
        var dd = document.createElement('dd'); dd.textContent = el.value;
        dl.appendChild(dt); dl.appendChild(dd);
      });
      var logo = document.getElementById('bl');
      if (logo && logo.files && logo.files[0]) {
        var dt2 = document.createElement('dt'); dt2.textContent = 'Logo';
        var dd2 = document.createElement('dd'); dd2.textContent = logo.files[0].name;
        dl.appendChild(dt2); dl.appendChild(dd2);
      }
    }
    function show(n) {
      cur = n;
      steps.forEach(function (s, i) { s.classList.toggle('on', i === n - 1); });
      bar.forEach(function (li, i) { li.classList.toggle('on', i === n - 1); li.classList.toggle('done', i < n - 1); });
      back.style.display = n > 1 ? '' : 'none';
      next.style.display = n < steps.length ? '' : 'none';
      submit.style.display = n === steps.length ? '' : 'none';
      if (n === steps.length) summary();
      window.scrollTo(0, 0);
    }
    next.addEventListener('click', function () { if (stepValid(cur)) show(cur + 1); });
    back.addEventListener('click', function () { show(cur - 1); });
    form.addEventListener('submit', function (e) {
      for (var i = 1; i <= steps.length; i++) {
        if (!stepValid(i)) { e.preventDefault(); show(i); return; }
      }
    });
    show(cur);
  });


  // ---------- live search suggestions (progressive enhancement) ----------
  document.addEventListener('DOMContentLoaded', function () {
    var input = document.querySelector('input[data-suggest]');
    var box = document.getElementById('suggest');
    if (!input || !box || !window.fetch) return;
    var timer = null, seq = 0, active = -1;

    function clear() {
      while (box.firstChild) box.removeChild(box.firstChild);
      box.hidden = true; active = -1;
      input.setAttribute('aria-expanded', 'false');
    }
    function mk(tag, cls, text) {
      var el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text != null) el.textContent = text;
      return el;
    }
    function row(b) {
      var a = mk('a', 'sg-row');
      a.href = '/business/' + encodeURIComponent(b.slug) + (input.getAttribute('data-to') === 'review' ? '/review' : '');
      a.setAttribute('role', 'option');
      a.appendChild(mk('span', 'sg-av', b.name.slice(0, 2).toUpperCase()));
      var tx = mk('span', 'sg-tx');
      tx.appendChild(mk('b', '', b.name));
      tx.appendChild(mk('small', '', b.category + ' · ' + b.city + ', ' + b.country));
      a.appendChild(tx);
      if (b.verified) a.appendChild(mk('span', 'v-chip', '✓ Verified'));
      a.appendChild(mk('span', 'sg-rt', b.review_count ? '★ ' + b.avg_rating + ' (' + b.review_count + ')' : 'No reviews yet'));
      return a;
    }
    function render(list, term) {
      clear();
      if (list.length) {
        list.forEach(function (b) { box.appendChild(row(b)); });
      } else {
        var none = mk('a', 'sg-none');
        none.href = '/businesses/new';
        none.appendChild(document.createTextNode('No match for “' + term + '”. '));
        none.appendChild(mk('b', '', 'Add it so buyers can review it →'));
        box.appendChild(none);
      }
      box.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }
    function lookup() {
      var term = input.value.trim();
      if (term.length < 2) { clear(); return; }
      var mine = ++seq;
      fetch('/api/suggest?q=' + encodeURIComponent(term), { headers: { Accept: 'application/json' } })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (list) { if (mine === seq) render(list, term); })
        .catch(function () {});
    }
    input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(lookup, 180); });
    input.addEventListener('keydown', function (e) {
      var rows = box.querySelectorAll('.sg-row');
      if (e.key === 'Escape') { clear(); return; }
      if (!rows.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        active = (active + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
        rows.forEach(function (r, i) { r.classList.toggle('on', i === active); });
      } else if (e.key === 'Enter' && active >= 0) {
        e.preventDefault();
        window.location.href = rows[active].href;
      }
    });
    document.addEventListener('click', function (e) { if (!box.contains(e.target) && e.target !== input) clear(); });
  });

// ---------- post engagement: like without a page reload, copy link ----------
(function () {
  document.querySelectorAll('form[data-like]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      if (!window.fetch) return; // let the form post normally
      e.preventDefault();
      var btn = form.querySelector('.like-btn');
      var out = form.querySelector('[data-like-count]');
      fetch(form.action, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        credentials: 'same-origin',
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (!res || !res.ok) return;
        if (btn) {
          btn.classList.toggle('is-on', !!res.liked);
          btn.setAttribute('aria-pressed', res.liked ? 'true' : 'false');
          btn.setAttribute('aria-label', res.liked ? 'Remove your like' : 'Like this article');
        }
        if (out) out.textContent = res.count;
      }).catch(function () { form.submit(); });
    });
  });

  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy') || location.href;
      var done = function () {
        btn.classList.add('is-copied');
        var was = btn.getAttribute('title');
        btn.setAttribute('title', 'Copied');
        setTimeout(function () { btn.classList.remove('is-copied'); btn.setAttribute('title', was || 'Copy link'); }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () { window.prompt('Copy this link', text); });
      } else {
        window.prompt('Copy this link', text);
      }
    });
  });
})();
