// embed.js — one line a business pastes into its own site.
//
//   <script src="https://legitrank.brandfletch.com/embed.js"
//           data-business="their-slug"></script>
//
// It drops in an iframe rather than injecting markup, so the business's own CSS
// cannot break the widget and the widget cannot break their layout. The framed
// page reports its height back, so there are no scrollbars and nothing is cut off.
(function () {
  var self = document.currentScript;
  if (!self) return;
  var slug = self.getAttribute('data-business');
  if (!slug) return;

  var theme = self.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  var limit = parseInt(self.getAttribute('data-limit'), 10) || 5;
  if (limit < 1) limit = 1;
  if (limit > 10) limit = 10;
  var base = self.src.replace(/\/embed\.js(\?.*)?$/, '');

  var frame = document.createElement('iframe');
  frame.src = base + '/embed/' + encodeURIComponent(slug) +
    '?theme=' + theme + '&limit=' + limit;
  frame.title = 'Reviews from The Legit Rank';
  frame.loading = 'lazy';
  frame.setAttribute('scrolling', 'no');
  frame.style.cssText = 'width:100%;border:0;display:block;height:420px;';
  self.parentNode.insertBefore(frame, self.nextSibling);

  window.addEventListener('message', function (e) {
    if (e.source !== frame.contentWindow) return;
    var d = e.data || {};
    if (d.type !== 'legitrank:height' || !d.height) return;
    frame.style.height = Math.max(140, Math.min(1400, Math.round(d.height))) + 'px';
  });
})();
