// blog.js — "Is it legit?" blog: public pages + admin editor (zero dependencies)
const fs = require('fs');
const path = require('path');
const dbm = require('./db');
const SEO = require('./seo');
const views = require('./views');
const engage = require('./engage');
const { esc } = require('./i18n');

const db = dbm.db;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');

db.exec(`CREATE TABLE IF NOT EXISTS posts(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'legit-check',
  verdict TEXT NOT NULL DEFAULT '',
  business_id INTEGER,
  excerpt TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  sources TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',
  author_id INTEGER,
  author_name TEXT NOT NULL DEFAULT '',
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`);
if (!db.prepare('PRAGMA table_info(posts)').all().some(c => c.name === 'cover_path')) db.exec('ALTER TABLE posts ADD COLUMN cover_path TEXT');
db.exec(`CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status, published_at)`);

const KINDS = {
  'legit-check': 'Legit or scam?',
  'review': 'Review',
  'biography': 'Business profile',
  'guide': 'Scam-awareness guide',
};
const VERDICTS = {
  legit: ['Looks legit', 'v-legit'],
  caution: ['Proceed with caution', 'v-caution'],
  scam: ['Scam alert', 'v-scam'],
};
const PER_PAGE = 9;

// ---------- helpers ----------
const now = () => new Date().toISOString();
const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const readMins = (text) => Math.max(1, Math.round(String(text || '').split(/\s+/).filter(Boolean).length / 200));

// Tiny, safe markdown: ## / ### headings, - lists, **bold**, [text](https://… or /path). Everything is escaped first.
function inline(s) {
  let o = esc(s);
  o = o.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  // Internal paths may carry a query string (?p=<slug>, used for affiliate
  // attribution) or a #fragment; without that, /go/ links rendered as text.
  o = o.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[a-z0-9\-\/]*(?:\?[^\s)]*)?(?:#[^\s)]*)?)\)/gi, (m, text, url) =>
    /^https?:/i.test(url)
      ? `<a href="${url}" rel="nofollow noopener ugc" target="_blank">${text}</a>`
      : `<a href="${url}">${text}</a>`);
  // Bare URLs (the sources list is written this way) become real links, but a URL
  // already sitting inside href="..." is left alone because it follows a quote.
  o = o.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g,
    (m, pre, url) => `${pre}<a href="${url}" rel="nofollow noopener ugc" target="_blank">${url}</a>`);
  return o;
}
function render(body) {
  const out = [];
  let para = [];
  let list = [];
  const flushPara = () => { if (para.length) { out.push(`<p>${para.map(inline).join('<br>')}</p>`); para = []; } };
  let ordered = false;
  const flushList = () => { if (list.length) { const tag = ordered ? 'ol' : 'ul'; out.push(`<${tag}>${list.map(l => `<li>${inline(l)}</li>`).join('')}</${tag}>`); list = []; } };
  const lines = String(body || '').replace(/\r/g, '').split('\n');
  const cells = (line) => line.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
  const isDivider = (line) => /^\|[\s:|-]+\|?$/.test(line) && line.includes('-');
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    // A table is a header row, a --- divider, then rows; anything else is prose.
    if (line.startsWith('|') && i + 1 < lines.length && isDivider(lines[i + 1].trim())) {
      flushPara(); flushList();
      const head = cells(line);
      const rows = [];
      let j = i + 2;
      for (; j < lines.length; j++) {
        const row = lines[j].trim();
        if (!row.startsWith('|')) break;
        rows.push(cells(row));
      }
      out.push(`<div class="post-table-wrap"><table class="post-table">
        <thead><tr>${head.map(h => `<th>${inline(h)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(r => `<tr>${head.map((_, ci) => `<td>${inline(r[ci] || '')}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>`);
      i = j - 1;
      continue;
    }
    if (!line) { flushPara(); flushList(); continue; }
    let m;
    if ((m = line.match(/^###\s+(.+)$/))) { flushPara(); flushList(); out.push(`<h3>${inline(m[1])}</h3>`); continue; }
    if ((m = line.match(/^##\s+(.+)$/))) { flushPara(); flushList(); out.push(`<h2>${inline(m[1])}</h2>`); continue; }
    if ((m = line.match(/^[-*]\s+(.+)$/))) { flushPara(); if (list.length && ordered) flushList(); ordered = false; list.push(m[1]); continue; }
    if ((m = line.match(/^\d+[.)]\s+(.+)$/))) { flushPara(); if (list.length && !ordered) flushList(); ordered = true; list.push(m[1]); continue; }
    flushList(); para.push(line);
  }
  flushPara(); flushList();
  return out.join('\n');
}
function uniqueSlug(title, exceptId) {
  const base = dbm.slugify(title).slice(0, 70) || 'post';
  let slug = base, i = 2;
  for (;;) {
    const hit = db.prepare('SELECT id FROM posts WHERE slug = ?').get(slug);
    if (!hit || hit.id === exceptId) return slug;
    slug = `${base}-${i++}`;
  }
}
const verdictChip = (v) => VERDICTS[v] ? `<span class="verdict ${VERDICTS[v][1]}">${VERDICTS[v][0]}</span>` : '';

// ---------- public views ----------
function coverBlock(p) {
  if (p.cover_path) return `<div class="pc-cover"><img class="pc-img" src="/blog/cover/${p.id}" alt="" loading="lazy"></div>`;
  const tone = p.verdict === 'scam' ? 'pc-scam' : p.verdict === 'caution' ? 'pc-caution' : 'pc-legit';
  return `<div class="pc-cover pc-fallback ${tone}" aria-hidden="true"><svg width="54" height="54" viewBox="0 0 24 24" fill="none"><path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z" fill="rgba(255,255,255,.2)"/><path d="${p.verdict === 'scam' ? 'M9 9l6 6M15 9l-6 6' : p.verdict === 'caution' ? 'M12 8v5M12 16v.5' : p.verdict === 'legit' ? 'M8.6 12.2l2.2 2.2 4.6-4.6' : 'M11 8.5a2.8 2.8 0 100 5.6 2.8 2.8 0 000-5.6zM13.2 14.2l2.3 2.3'}" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;
}
function postCard(p, engagement) {
  const c = engagement || { likes: 0, comments: 0 };
  return `
  <article class="card post-card">
    ${coverBlock(p)}
    <div class="pc-body">
      <p class="post-meta"><span class="post-kind">${esc(KINDS[p.kind] || 'Article')}</span> ${verdictChip(p.verdict)}</p>
      <h3><a href="/blog/${esc(p.slug)}">${esc(p.title)}</a></h3>
      <p>${esc(p.excerpt)}</p>
      <p class="post-meta muted small">${fmtDate(p.published_at)} · ${readMins(p.body)} min read${
        c.comments || c.likes ? ` · ${c.comments} ${c.comments === 1 ? 'comment' : 'comments'} · ${c.likes} ${c.likes === 1 ? 'like' : 'likes'}` : ''}</p>
    </div>
  </article>`;
}

function listPage({ user, posts, kind, page, pages, engagement = {} }) {
  const chips = [['', 'All']].concat(Object.entries(KINDS)).map(([k, label]) =>
    `<a class="chip ${k === (kind || '') ? 'chip-on' : ''}" href="/blog${k ? `?kind=${k}` : ''}">${label}</a>`).join('');
  const pager = pages > 1 ? `<div class="pager">
    ${page > 1 ? `<a class="btn-mini btn-mini-dark" href="/blog?${kind ? `kind=${kind}&` : ''}page=${page - 1}">← Newer</a>` : '<span></span>'}
    <span class="muted small">Page ${page} of ${pages}</span>
    ${page < pages ? `<a class="btn-mini btn-mini-dark" href="/blog?${kind ? `kind=${kind}&` : ''}page=${page + 1}">Older →</a>` : '<span></span>'}
  </div>` : '';
  return views.layout({ title: 'Is it legit? Scam checks, reviews and business profiles', user,
    seo: { desc: 'Independent scam checks, honest reviews and profiles of African businesses and brands — so you know who is legit before you pay.', path: '/blog' + (kind ? `?kind=${kind}` : '') },
    content: `
  <section class="page-head"><div class="wrap">
    <h1 class="sec">Is it legit? The Legit Rank blog</h1>
    <p class="sec-sub muted">Independent scam checks, honest product and brand reviews, and business profiles.</p>
    <nav class="adm-nav" aria-label="Post types">${chips}</nav>
  </div></section>
  <section class="pad"><div class="wrap">
    ${posts.length ? `<div class="blog-grid">${posts.map(p => postCard(p, engagement[p.id])).join('')}</div>${pager}`
      : `<div class="empty"><p class="muted">No articles here yet — check back soon.</p><a class="btn-mini btn-mini-g" href="/search">Browse businesses →</a></div>`}
  </div></section>` });
}

// Affiliate disclosure and FAQ structured data.
//
// Any article carrying a /go/ link gets a plain-language disclosure above the
// body: the site's whole value is that the verdict is not for sale, and saying
// so out loud is both an obligation and the reason readers come back.
const plainText = (s) => String(s || '')
  .replace(/\*\*(.+?)\*\*/g, '$1')
  .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
  .trim();

/** Stamp every /go/ link with the article's slug so the click is attributable. */
const withAttribution = (body, slug) => String(body || '')
  .replace(/\(\/go\/([a-z0-9_-]+)\)/gi, (m, key) => `(/go/${key}?p=${encodeURIComponent(slug)})`);

const hasAffiliateLink = (body) => /\]\(\/go\/[a-z0-9_-]+/i.test(String(body || ''));

/** Q/A pairs from a "## FAQ" section, so the page can emit FAQPage schema. */
function faqPairs(body) {
  const lines = String(body || '').split(/\r?\n/);
  const out = [];
  let inFaq = false, question = null, answer = [];
  const flush = () => {
    const a = plainText(answer.join(' '));
    if (question && a) out.push({ q: question, a });
    question = null; answer = [];
  };
  for (const line of lines) {
    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) { flush(); inFaq = /^faq\b/i.test(h2[1].trim()); continue; }
    if (!inFaq) continue;
    const h3 = line.match(/^###\s+(.+)$/);
    if (h3) { flush(); question = plainText(h3[1]); continue; }
    if (question && line.trim()) answer.push(line);
  }
  flush();
  return out;
}

function postPage({ user, p, biz, related, q, req }) {
  const url = `/blog/${p.slug}`;
  const ld = [{
    '@context': 'https://schema.org', '@type': 'Article',
    headline: p.title, description: p.excerpt,
    datePublished: p.published_at, dateModified: p.updated_at,
    author: { '@type': 'Person', name: p.author_name || 'The Legit Rank team' },
    publisher: { '@type': 'Organization', name: SEO.SITE_NAME, url: SEO.SITE },
    mainEntityOfPage: SEO.abs(url),
  }, {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SEO.abs('/') },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: SEO.abs('/blog') },
      { '@type': 'ListItem', position: 3, name: p.title, item: SEO.abs(url) },
    ],
  }];
  const faq = faqPairs(p.body);
  if (faq.length) {
    ld.push({
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: faq.map(({ q, a }) => ({
        '@type': 'Question', name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    });
  }
  const bizBox = biz ? `
    <aside class="card post-biz">
      <p class="muted small">Featured business</p>
      <h3><a href="/business/${esc(biz.slug)}">${esc(biz.name)}</a></h3>
      <p class="muted small">${esc(biz.category)} · ${esc(biz.city)}, ${esc(biz.country)}</p>
      <a class="btn-mini btn-mini-g" href="/business/${esc(biz.slug)}">Read buyer reviews →</a>
    </aside>` : '';
  const body = withAttribution(p.body, p.slug);
  const shareUrl = encodeURIComponent(SEO.abs(url));
  const counts = engage.countsFor(p.id)[p.id] || { likes: 0, comments: 0 };
  const liked = engage.hasLiked(p.id, engage.voterKey(req || { headers: {} }, user));
  const comments = engage.commentsFor(p.id);
  const replyTo = Number(q && q.get('reply')) || null;
  const NOTICES = {
    sent: 'Thanks — your comment is live.',
    review: 'Thanks — your comment is waiting for review because it contains a link.',
    short: 'That comment was too short to post.',
    noname: 'Add your name so people know who is writing.',
    slow: 'You are commenting very fast. Give it a minute.',
    badreply: 'That reply target no longer exists.',
  };
  const noticeKey = q && q.get('comment');
  const actionBar = engage.actionBar({ post: p, url: SEO.abs(url), liked, likeCount: counts.likes, commentCount: counts.comments });
  const commentsHtml = engage.commentsSection({
    post: p, user, comments, replyTo,
    notice: NOTICES[noticeKey] && !['short', 'noname', 'slow', 'badreply'].includes(noticeKey) ? NOTICES[noticeKey] : '',
    error: NOTICES[noticeKey] && ['short', 'noname', 'slow', 'badreply'].includes(noticeKey) ? NOTICES[noticeKey] : '',
  });
  const shareText = encodeURIComponent(p.title);
  return views.layout({ title: p.title, user,
    seo: { desc: p.excerpt, path: url, type: 'article', modified: p.updated_at, image: p.cover_path ? `/blog/cover/${p.id}` : null, jsonLd: ld }, content: `
  <section class="page-head"><div class="wrap narrow post-wrap">
    <p class="post-meta"><a href="/blog">← Blog</a> · <span class="post-kind">${esc(KINDS[p.kind] || 'Article')}</span></p>
    <h1 class="sec">${esc(p.title)}</h1>
    <p class="post-meta muted small">By ${esc(p.author_name || 'The Legit Rank team')} · Published ${fmtDate(p.published_at)}${p.updated_at.slice(0, 10) !== (p.published_at || '').slice(0, 10) ? ` · Updated ${fmtDate(p.updated_at)}` : ''} · ${readMins(p.body)} min read</p>
    ${p.verdict ? `<div class="post-verdict pv-${esc(p.verdict)}"><b>${p.verdict === 'scam' ? 'Verdict: Scam alert' : p.verdict === 'caution' ? 'Verdict: Proceed with caution' : 'Verdict: Looks legit'}</b><span>${p.verdict === 'scam' ? 'Reports are confirmed and backed by the evidence below.' : p.verdict === 'caution' ? 'Reviews are mixed or complaints are unanswered.' : 'Buyers agree and the details check out.'}</span></div>` : ''}
  </div></section>
  <section class="pad"><div class="wrap narrow post-wrap">
    ${p.cover_path ? `<img class="post-cover" src="/blog/cover/${p.id}" alt="">` : ''}
    ${hasAffiliateLink(body) ? `<p class="post-disclosure small"><b>Some links here pay us.</b> If you buy through one, The Legit Rank may earn a commission at no extra cost to you. It does not change the verdict: we say what the fees, the payout routes and the complaints actually are.</p>` : ''}
    <div class="post-body">${render(body)}</div>
    ${p.sources ? `<div class="post-sources"><h2>Evidence &amp; sources</h2>${render(p.sources)}</div>` : ''}
    ${bizBox}
    ${actionBar}
    ${commentsHtml}
    <p class="muted small">Verdicts reflect the evidence available when published. If you are the business and believe something is wrong, <a href="/report">contact us</a> and we will review it.</p>
    ${related.length ? `<h2 class="dash-h">More from the blog</h2><div class="blog-grid">${related.map(p => postCard(p, engage.countsFor(related.map(r => r.id))[p.id])).join('')}</div>` : ''}
  </div></section>` });
}

// ---------- admin views ----------
function adminList({ user, posts, msg }) {
  const rows = posts.map(p => `
    <tr><td><b>${esc(p.title)}</b></td>
    <td class="muted small">${esc(KINDS[p.kind] || p.kind)}</td>
    <td><span class="${p.status === 'published' ? 'v-chip' : 'p-chip'}">${esc(p.status)}</span></td>
    <td class="muted small">${esc(p.updated_at.slice(0, 10))}</td>
    <td><a class="btn-mini btn-mini-dark" href="/admin/blog/${p.id}/edit">Edit</a>
      ${p.status === 'published' ? `<a class="btn-mini btn-mini-dark" href="/blog/${esc(p.slug)}">View</a>` : ''}</td></tr>`).join('');
  return views.admPage(user, 'blog', 'Blog posts', `
    <p><a class="btn btn-green" href="/admin/blog/new">+ New post</a>
       <a class="btn-mini btn-mini-dark" href="/admin/comments">Comments${(() => {
         try {
           const n = require('./engage').pendingCount();
           return n ? ` (${n})` : '';
         } catch { return ''; }
       })()}</a></p>
    ${posts.length ? `<table class="adm-table stack"><thead><tr><th>Title</th><th>Type</th><th>Status</th><th>Updated</th><th></th></tr></thead><tbody>${rows}</tbody></table>`
      : '<div class="empty"><p class="muted">No posts yet. Write the first one.</p></div>'}`, msg);
}

function adminForm({ user, p, businesses, err }) {
  const v = p || { title: '', kind: 'legit-check', verdict: '', business_id: '', excerpt: '', body: '', sources: '', status: 'draft' };
  const opt = (val, label, cur) => `<option value="${esc(val)}" ${String(cur) === String(val) ? 'selected' : ''}>${esc(label)}</option>`;
  return views.admPage(user, 'blog', p && p.id ? 'Edit post' : 'New post', `
  <form class="form blog-form" method="post" action="/admin/blog/save" enctype="multipart/form-data">
    ${p && p.id ? `<input type="hidden" name="id" value="${p.id}">` : ''}
    ${err ? `<div class="form-err">${esc(err)}</div>` : ''}
    <div class="f-row"><label for="pt">Title</label><input id="pt" name="title" required maxlength="140" value="${esc(v.title)}" placeholder="Is Example Traders legit? What buyers say"></div>
    <div class="f2">
      <div class="f-row"><label for="pk">Type</label><select id="pk" name="kind">${Object.entries(KINDS).map(([k, l]) => opt(k, l, v.kind)).join('')}</select></div>
      <div class="f-row"><label for="pv">Verdict</label><select id="pv" name="verdict">${opt('', 'No verdict', v.verdict)}${Object.entries(VERDICTS).map(([k, l]) => opt(k, l[0], v.verdict)).join('')}</select></div>
    </div>
    <div class="f-row"><label for="pb">Featured business (optional)</label>
      <select id="pb" name="business_id">${opt('', 'None', v.business_id || '')}${businesses.map(b => opt(b.id, `${b.name} — ${b.city}`, v.business_id)).join('')}</select></div>
    <div class="f-row"><label for="pc">Cover image (optional)</label>
      ${p && p.cover_path ? `<img class="cover-prev" src="/blog/cover/${p.id}" alt="Current cover"><label class="confirm-row"><input type="checkbox" name="remove_cover"> Remove current cover</label>` : ''}
      <input id="pc" name="cover" type="file" accept="image/png,image/jpeg,image/webp">
      <p class="tiny muted">Wide photos work best (16:9). PNG, JPG or WebP, up to 2.5 MB. Without one, the post gets a colour card based on its verdict.</p></div>
    <div class="f-row"><label for="pe">Summary (shown on cards and in search results)</label><textarea id="pe" name="excerpt" rows="2" maxlength="300" required>${esc(v.excerpt)}</textarea></div>
    <div class="f-row"><label for="pbody">Article</label>
      <textarea id="pbody" name="body" rows="18" required maxlength="40000">${esc(v.body)}</textarea>
      <p class="tiny muted">Formatting: <code>## Heading</code>, <code>### Subheading</code>, <code>- list item</code>, <code>1. numbered</code>, <code>**bold**</code>, <code>[text](https://link)</code> or <code>[text](/blog/other-post)</code>. Blank line = new paragraph.<br>
        Tables: a header row, then a divider row, then the rows —<br>
        <code>| Plan | Price |</code><br><code>|---|---|</code><br><code>| Starter | MWK 50,000 |</code></p></div>
    <div class="f-row"><label for="ps">Evidence &amp; sources</label>
      <textarea id="ps" name="sources" rows="5" maxlength="6000" placeholder="- Buyer reviews on The Legit Rank (dates)&#10;- Registration check: …&#10;- [Link to evidence](https://…)">${esc(v.sources)}</textarea>
      <p class="tiny muted">Only publish a “Scam alert” verdict when you can back it with evidence listed here. Accusing a real business without proof can expose you to a defamation claim.</p></div>
    <div class="f-row"><label for="pst">Status</label><select id="pst" name="status">${opt('draft', 'Draft (hidden)', v.status)}${opt('published', 'Published', v.status)}</select></div>
    <button class="btn btn-green" type="submit">Save post</button>
  </form>
  ${p && p.id ? `<form class="form" method="post" action="/admin/blog/${p.id}/delete">
    <label class="confirm-row"><input type="checkbox" name="confirm"> Yes, permanently delete this post</label>
    <button class="btn-mini btn-mini-dark" type="submit">Delete post</button></form>` : ''}`);
}

// ---------- routing ----------
// Return true when the request was handled.
function get(ctx) {
  const { pathname, q, user, res, html, admAllow } = ctx;
  let m;
  if (pathname === '/blog') {
    const kind = KINDS[q.get('kind')] ? q.get('kind') : '';
    const where = `status='published'${kind ? ' AND kind = ?' : ''}`;
    const args = kind ? [kind] : [];
    const total = db.prepare(`SELECT COUNT(*) AS n FROM posts WHERE ${where}`).get(...args).n;
    const pages = Math.max(1, Math.ceil(total / PER_PAGE));
    const page = Math.min(pages, Math.max(1, parseInt(q.get('page'), 10) || 1));
    const posts = db.prepare(`SELECT * FROM posts WHERE ${where} ORDER BY published_at DESC LIMIT ? OFFSET ?`).all(...args, PER_PAGE, (page - 1) * PER_PAGE);
    html(res, 200, listPage({ user, posts, kind, page, pages, engagement: engage.countsFor(posts.map(p => p.id)) }));
    return true;
  }
  if ((m = pathname.match(/^\/blog\/([a-z0-9-]+)$/))) {
    const p = db.prepare(`SELECT * FROM posts WHERE slug = ? AND status='published'`).get(m[1]);
    if (!p) { html(res, 404, views.notFound({ user })); return true; }
    const biz = p.business_id ? db.prepare(`SELECT slug, name, category, city, country FROM businesses WHERE id = ? AND status='active'`).get(p.business_id) : null;
    const related = db.prepare(`SELECT * FROM posts WHERE status='published' AND id != ? ORDER BY (kind = ?) DESC, published_at DESC LIMIT 3`).all(p.id, p.kind);
    html(res, 200, postPage({ user, p, biz, related, q, req: ctx.req }));
    return true;
  }
  if ((m = pathname.match(/^\/blog\/cover\/(\d+)$/))) {
    const p = db.prepare('SELECT status, cover_path FROM posts WHERE id = ?').get(Number(m[1]));
    if (!p || !p.cover_path || (p.status !== 'published' && !admAllow(user, 'blog'))) { html(res, 404, views.notFound({ user })); return true; }
    try {
      const data = fs.readFileSync(path.join(DATA_DIR, p.cover_path));
      res.writeHead(200, { 'Content-Type': p.cover_path.endsWith('.png') ? 'image/png' : p.cover_path.endsWith('.webp') ? 'image/webp' : 'image/jpeg', 'Cache-Control': 'public, max-age=3600', 'X-Content-Type-Options': 'nosniff' });
      res.end(data);
    } catch { html(res, 404, views.notFound({ user })); }
    return true;
  }
  if (pathname === '/admin/blog') {
    if (!admAllow(user, 'blog')) { html(res, 404, views.notFound({ user })); return true; }
    html(res, 200, adminList({ user, posts: db.prepare('SELECT * FROM posts ORDER BY updated_at DESC').all(), msg: q.get('msg') }));
    return true;
  }
  const bizList = () => db.prepare(`SELECT id, name, city FROM businesses WHERE status='active' ORDER BY name LIMIT 1000`).all();
  if (pathname === '/admin/blog/new') {
    if (!admAllow(user, 'blog')) { html(res, 404, views.notFound({ user })); return true; }
    html(res, 200, adminForm({ user, p: null, businesses: bizList() }));
    return true;
  }
  if ((m = pathname.match(/^\/admin\/blog\/(\d+)\/edit$/))) {
    if (!admAllow(user, 'blog')) { html(res, 404, views.notFound({ user })); return true; }
    const p = db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(m[1]));
    if (!p) { html(res, 404, views.notFound({ user })); return true; }
    html(res, 200, adminForm({ user, p, businesses: bizList() }));
    return true;
  }
  return false;
}

function post(ctx) {
  const { pathname, body, user, res, html, redirect, admAllow } = ctx;
  let m;
  const saveCover = (postId) => {
    const old = db.prepare('SELECT cover_path FROM posts WHERE id = ?').get(postId);
    const drop = () => { if (old && old.cover_path) { try { fs.unlinkSync(path.join(DATA_DIR, old.cover_path)); } catch {} } };
    const f = body.cover;
    const ext = ctx.isImageFile && ctx.isImageFile(f, 2.5 * 1024 * 1024) && ctx.imageExt(f.data, f.mime);
    if (ext) {
      drop();
      fs.mkdirSync(path.join(DATA_DIR, 'uploads'), { recursive: true });
      const rel = 'uploads/postcover-' + postId + '-' + Date.now() + '.' + ext;
      fs.writeFileSync(path.join(DATA_DIR, rel), f.data);
      db.prepare('UPDATE posts SET cover_path = ? WHERE id = ?').run(rel, postId);
    } else if (body.remove_cover === 'on' && old && old.cover_path) {
      drop();
      db.prepare('UPDATE posts SET cover_path = NULL WHERE id = ?').run(postId);
    }
  };
  if (pathname === '/admin/blog/save') {
    if (!admAllow(user, 'blog')) { html(res, 404, views.notFound({ user })); return true; }
    const id = Number(body.id) || 0;
    const title = String(body.title || '').trim().slice(0, 140);
    const excerpt = String(body.excerpt || '').trim().slice(0, 300);
    const text = String(body.body || '').trim().slice(0, 40000);
    const kind = KINDS[body.kind] ? body.kind : 'legit-check';
    const verdict = VERDICTS[body.verdict] ? body.verdict : '';
    const sources = String(body.sources || '').trim().slice(0, 6000);
    const status = body.status === 'published' ? 'published' : 'draft';
    const businessId = Number(body.business_id) || null;
    const existing = id ? db.prepare('SELECT * FROM posts WHERE id = ?').get(id) : null;
    if (!title || !excerpt || !text) {
      const businesses = db.prepare(`SELECT id, name, city FROM businesses WHERE status='active' ORDER BY name LIMIT 1000`).all();
      html(res, 400, adminForm({ user, p: Object.assign({}, existing || {}, { id, title, excerpt, body: text, kind, verdict, sources, status, business_id: businessId }), businesses, err: 'Title, summary and article are required.' }));
      return true;
    }
    if (verdict === 'scam' && !sources) {
      const businesses = db.prepare(`SELECT id, name, city FROM businesses WHERE status='active' ORDER BY name LIMIT 1000`).all();
      html(res, 400, adminForm({ user, p: Object.assign({}, existing || {}, { id, title, excerpt, body: text, kind, verdict, sources, status, business_id: businessId }), businesses, err: 'A “Scam alert” verdict needs evidence listed under Evidence & sources.' }));
      return true;
    }
    const t = now();
    if (existing) {
      const publishedAt = status === 'published' ? (existing.published_at || t) : existing.published_at;
      db.prepare(`UPDATE posts SET title=?, kind=?, verdict=?, business_id=?, excerpt=?, body=?, sources=?, status=?, published_at=?, updated_at=? WHERE id=?`)
        .run(title, kind, verdict, businessId, excerpt, text, sources, status, publishedAt, t, id);
      saveCover(id);
      dbm.audit(user, 'post.updated', 'post', id, `${title} (${status})`);
      redirect(res, '/admin/blog?msg=Saved');
    } else {
      const slug = uniqueSlug(title);
      const newId = Number(db.prepare(`INSERT INTO posts (slug, title, kind, verdict, business_id, excerpt, body, sources, status, author_id, author_name, published_at, created_at, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(slug, title, kind, verdict, businessId, excerpt, text, sources, status, user.id, user.name || '', status === 'published' ? t : null, t, t).lastInsertRowid);
      saveCover(newId);
      dbm.audit(user, 'post.created', 'post', newId, `${title} (${status})`);
      redirect(res, '/admin/blog?msg=Saved');
    }
    return true;
  }
  if ((m = pathname.match(/^\/admin\/blog\/(\d+)\/delete$/))) {
    if (!admAllow(user, 'blog')) { html(res, 404, views.notFound({ user })); return true; }
    if (body.confirm !== 'on') { redirect(res, `/admin/blog/${m[1]}/edit`); return true; }
    const p = db.prepare('SELECT title FROM posts WHERE id = ?').get(Number(m[1]));
    if (p) {
      const oc = db.prepare('SELECT cover_path FROM posts WHERE id = ?').get(Number(m[1]));
      if (oc && oc.cover_path) { try { fs.unlinkSync(path.join(DATA_DIR, oc.cover_path)); } catch {} }
      db.prepare('DELETE FROM posts WHERE id = ?').run(Number(m[1]));
      dbm.audit(user, 'post.deleted', 'post', Number(m[1]), p.title);
    }
    redirect(res, '/admin/blog?msg=Deleted');
    return true;
  }
  return false;
}

function sitemapEntries() {
  return db.prepare(`SELECT slug, updated_at FROM posts WHERE status='published' ORDER BY published_at DESC LIMIT 2000`).all();
}
function latest(n = 3) {
  return db.prepare(`SELECT * FROM posts WHERE status='published' ORDER BY published_at DESC LIMIT ?`).all(n);
}

module.exports = { get, post, sitemapEntries, latest, postCard };
