// engage.js — likes, comments and the share row for blog posts.
//
// The site is server-rendered with no client framework, so everything here works
// as a plain form POST first: no JavaScript, no lost comments, no "loading…"
// state that never finishes. app.js upgrades the like button and the reply box
// when JS is available.
//
// Comments are open to guests (a name and a body) because a review site that
// demands an account before anyone can say "this worked for me" stays silent.
// What keeps it clean: a honeypot field, a per-IP rate limit, and any comment
// containing a link goes to 'pending' for the admin instead of straight live.
const crypto = require('crypto');
const dbm = require('./db');
const views = require('./views');
const { esc } = require('./i18n');

const db = dbm.db;
const now = () => new Date().toISOString();

db.exec(`CREATE TABLE IF NOT EXISTS post_likes(
  post_id INTEGER NOT NULL,
  voter_key TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (post_id, voter_key)
)`);
db.exec(`CREATE TABLE IF NOT EXISTS post_comments(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,
  parent_id INTEGER,
  user_id INTEGER,
  author_name TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'visible',
  ip_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_pc_post ON post_comments(post_id, status, created_at)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_pl_post ON post_likes(post_id)`);

const hash = (v) => crypto.createHash('sha256')
  .update((process.env.CLICK_SALT || 'legitrank') + '|' + String(v || '')).digest('hex').slice(0, 16);

function cookieValue(req, name) {
  const raw = String(req.headers.cookie || '');
  for (const part of raw.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('=') || '');
  }
  return '';
}

/** Who is liking: the signed-in user, else a durable cookie, else nothing yet. */
function voterKey(req, user) {
  if (user) return 'u' + user.id;
  const existing = cookieValue(req, 'lr_v');
  return existing ? 'v' + existing : '';
}

function ensureVoter(req, res) {
  const existing = cookieValue(req, 'lr_v');
  if (existing) return 'v' + existing;
  const fresh = crypto.randomBytes(12).toString('hex');
  res._setCookie = `lr_v=${fresh}; Max-Age=${365 * 24 * 3600}; Path=/; HttpOnly; SameSite=Lax; Secure`;
  return 'v' + fresh;
}

// ---------- counts ----------
function countsFor(postIds) {
  const ids = (Array.isArray(postIds) ? postIds : [postIds]).filter(Boolean);
  if (!ids.length) return {};
  const marks = ids.map(() => '?').join(',');
  const out = {};
  for (const id of ids) out[id] = { likes: 0, comments: 0 };
  for (const r of db.prepare(`SELECT post_id, COUNT(*) AS n FROM post_likes WHERE post_id IN (${marks}) GROUP BY post_id`).all(...ids)) {
    if (out[r.post_id]) out[r.post_id].likes = r.n;
  }
  for (const r of db.prepare(`SELECT post_id, COUNT(*) AS n FROM post_comments WHERE status='visible' AND post_id IN (${marks}) GROUP BY post_id`).all(...ids)) {
    if (out[r.post_id]) out[r.post_id].comments = r.n;
  }
  return out;
}

function hasLiked(postId, key) {
  if (!key) return false;
  return !!db.prepare('SELECT 1 AS x FROM post_likes WHERE post_id = ? AND voter_key = ?').get(postId, key);
}

/** How many comments are waiting for review (badge on the admin list). */
function pendingCount() {
  return db.prepare(`SELECT COUNT(*) AS n FROM post_comments WHERE status='pending'`).get().n;
}

function commentsFor(postId) {
  return db.prepare(`SELECT * FROM post_comments WHERE post_id = ? AND status = 'visible' ORDER BY created_at ASC, id ASC`).all(postId);
}

// ---------- markup ----------
const ICON = {
  heart: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 20.3l-1.1-1C6 14.8 3 12.1 3 8.8 3 6.1 5.1 4 7.7 4c1.5 0 3 .7 3.9 1.9l.4.5.4-.5C13.3 4.7 14.8 4 16.3 4 18.9 4 21 6.1 21 8.8c0 3.3-3 6-7.9 10.5z" fill="currentColor"/></svg>',
  comment: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 4h16a1 1 0 011 1v11a1 1 0 01-1 1H9l-5 4V5a1 1 0 011-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M12 2a10 10 0 00-8.5 15.2L2 22l4.9-1.4A10 10 0 1012 2zm0 18a8 8 0 01-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1112 20zm4.5-5.9c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.6 6.6 0 01-3.2-2.8c-.1-.2 0-.4.1-.5l.6-.7c.1-.2.1-.3 0-.5l-.7-1.7c-.1-.3-.3-.3-.5-.3h-.5c-.2 0-.5.1-.7.4-.2.3-.8 1-.8 2.1s.7 2.2.8 2.4c.1.2 1.4 2.3 3.5 3.2 1.7.7 2.1.6 2.5.5.4-.1 1.3-.5 1.5-1 .2-.5.2-.9.1-1z" fill="currentColor"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M17.5 3h3.2l-7 8 8.2 10h-6.4l-5-6.1L4.7 21H1.5l7.5-8.6L1.2 3h6.6l4.5 5.6L17.5 3zm-1.1 16h1.8L7.7 4.8H5.8L16.4 19z" fill="currentColor"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M22 12a10 10 0 10-11.6 9.9v-7h-2.5V12h2.5V9.8c0-2.5 1.5-3.9 3.7-3.9 1.1 0 2.2.2 2.2.2v2.4h-1.2c-1.2 0-1.6.8-1.6 1.6V12h2.7l-.4 2.9h-2.3v7A10 10 0 0022 12z" fill="currentColor"/></svg>',
  telegram: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M21.9 4.3l-3 14.2c-.2 1-.8 1.3-1.7.8l-4.6-3.4-2.2 2.1c-.2.2-.4.4-.9.4l.3-4.7 8.6-7.8c.4-.3-.1-.5-.6-.2L7.2 12.4 2.6 11c-1-.3-1-1 .2-1.5L20.6 3c.8-.3 1.5.2 1.3 1.3z" fill="currentColor"/></svg>',
  link: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M10.6 13.4a1 1 0 010-1.4l1.4-1.4a1 1 0 011.4 1.4l-1.4 1.4a1 1 0 01-1.4 0zM8.5 15.5a4 4 0 010-5.7l2.1-2.1a4 4 0 015.7 5.7l-1 1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M15.5 8.5a4 4 0 010 5.7l-2.1 2.1a4 4 0 01-5.7-5.7l1-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
};

const fmtWhen = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

/** The like button, the comment count and real share buttons. */
function actionBar({ post, url, liked, likeCount, commentCount }) {
  const shareUrl = encodeURIComponent(url);
  const text = encodeURIComponent(post.title);
  return `
  <div class="post-actions" id="likes">
    <form class="like-form" method="post" action="/blog/${esc(post.slug)}/like" data-like>
      <button type="submit" class="like-btn ${liked ? 'is-on' : ''}" aria-pressed="${liked ? 'true' : 'false'}" aria-label="${liked ? 'Remove your like' : 'Like this article'}">
        ${ICON.heart}<span class="like-n" data-like-count>${likeCount}</span>
      </button>
    </form>
    <a class="act-link" href="#comments">${ICON.comment}<span>${commentCount} ${commentCount === 1 ? 'comment' : 'comments'}</span></a>
    <div class="share-row">
      <span class="share-label">Share</span>
      <a class="share-btn wa" href="https://wa.me/?text=${text}%20${shareUrl}" target="_blank" rel="noopener" aria-label="Share on WhatsApp" title="WhatsApp">${ICON.whatsapp}</a>
      <a class="share-btn xx" href="https://twitter.com/intent/tweet?text=${text}&url=${shareUrl}" target="_blank" rel="noopener" aria-label="Share on X" title="X">${ICON.x}</a>
      <a class="share-btn fb" href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" rel="noopener" aria-label="Share on Facebook" title="Facebook">${ICON.facebook}</a>
      <a class="share-btn tg" href="https://t.me/share/url?url=${shareUrl}&text=${text}" target="_blank" rel="noopener" aria-label="Share on Telegram" title="Telegram">${ICON.telegram}</a>
      <button type="button" class="share-btn copy" data-copy="${esc(url)}" aria-label="Copy link" title="Copy link">${ICON.link}</button>
    </div>
  </div>`;
}

function commentItem(c, replies, { depth = 0 } = {}) {
  return `
  <li class="comment" id="c${c.id}">
    <div class="comment-head">
      <span class="comment-avatar" aria-hidden="true">${esc((c.author_name || '?').trim().charAt(0).toUpperCase())}</span>
      <span class="comment-who">${esc(c.author_name || 'Reader')}</span>
      <span class="comment-when">${esc(fmtWhen(c.created_at))}</span>
    </div>
    <div class="comment-body">${esc(c.body).replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>')}</div>
    <a class="comment-reply" href="?reply=${c.id}#comment-form">Reply</a>
    ${replies.length ? `<ul class="comment-replies">${replies.map(r => commentItem(r, [], { depth: depth + 1 })).join('')}</ul>` : ''}
  </li>`;
}

function commentsSection({ post, user, comments, replyTo, notice, error }) {
  const roots = comments.filter(c => !c.parent_id);
  const byParent = new Map();
  for (const c of comments) {
    if (!c.parent_id) continue;
    if (!byParent.has(c.parent_id)) byParent.set(c.parent_id, []);
    byParent.get(c.parent_id).push(c);
  }
  // A reply to a reply hangs off the root, so the thread never runs off the page.
  const rootOf = (c) => {
    let cur = c, guard = 0;
    while (cur && cur.parent_id && guard < 6) {
      const parent = comments.find(x => x.id === cur.parent_id);
      if (!parent) break;
      cur = parent; guard += 1;
    }
    return cur ? cur.id : c.id;
  };
  const nested = new Map();
  for (const c of comments) {
    if (!c.parent_id) continue;
    const root = rootOf(c);
    if (root === c.id) continue;
    if (!nested.has(root)) nested.set(root, []);
    nested.get(root).push(c);
  }

  const replyingTo = replyTo ? comments.find(c => c.id === Number(replyTo)) : null;

  return `
  <section class="comments" id="comments">
    <h2 class="dash-h">Comments <span class="muted small">(${comments.length})</span></h2>
    ${notice ? `<p class="notice ok">${esc(notice)}</p>` : ''}
    ${error ? `<p class="notice bad">${esc(error)}</p>` : ''}
    <form class="comment-form" id="comment-form" method="post" action="/blog/${esc(post.slug)}/comment">
      ${replyingTo ? `<p class="small replying">Replying to <b>${esc(replyingTo.author_name || 'Reader')}</b> · <a href="#comment-form">cancel</a></p>` : ''}
      <input type="hidden" name="parent_id" value="${replyingTo ? replyingTo.id : ''}">
      ${user ? '' : `<label class="f-row"><span class="small muted">Your name</span>
        <input class="mini-input" name="author_name" maxlength="60" required placeholder="e.g. Thoko Banda"></label>`}
      <label class="f-row"><span class="small muted">Your comment</span>
        <textarea class="mini-input" name="body" rows="4" maxlength="2000" required
          placeholder="Did this work for you? Say what happened, and what it cost."></textarea></label>
      <input class="hp-field" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div class="comment-submit">
        <button class="btn btn-green" type="submit">Post comment</button>
        <span class="small muted">Links are fine, but a comment with a link is reviewed before it appears.</span>
      </div>
    </form>
    ${comments.length ? `<ul class="comment-list">${roots.map(c => commentItem(c, nested.get(c.id) || [])).join('')}</ul>`
      : '<p class="muted small">No comments yet. Be the first to say whether this worked.</p>'}
  </section>`;
}

// ---------- admin: comment moderation ----------
function adminPage({ user, msg }) {
  const rows = db.prepare(`SELECT c.*, p.title AS post_title, p.slug AS post_slug
      FROM post_comments c JOIN posts p ON p.id = c.post_id
     ORDER BY (c.status = 'pending') DESC, c.created_at DESC LIMIT 200`).all();
  const pending = rows.filter(r => r.status === 'pending').length;
  return views.layout({ title: 'Comments', user, seo: { desc: 'Admin', path: '/admin/comments', noindex: true }, content: `
  <section class="pad"><div class="wrap">
    <h1 class="sec">Comments</h1>
    <p class="muted small">${pending} waiting for review. A comment that contains a link lands here first; everything else goes live immediately.</p>
    ${msg ? `<p class="muted small">${esc(msg)}</p>` : ''}
    ${rows.length ? `<table class="adm-table">
      <tr><th>Article</th><th>Who</th><th>Comment</th><th>Status</th><th></th></tr>
      ${rows.map(c => `<tr>
        <td class="small"><a href="/blog/${esc(c.post_slug)}" target="_blank">${esc((c.post_title || '').slice(0, 46))}</a></td>
        <td class="small">${esc(c.author_name || 'Reader')}<br><span class="muted">${esc(c.created_at.slice(0, 16).replace('T', ' '))}</span></td>
        <td class="small">${esc((c.body || '').slice(0, 160))}</td>
        <td class="small">${esc(c.status)}</td>
        <td>
          <form method="post" action="/admin/comments/act" style="display:inline">
            <input type="hidden" name="id" value="${c.id}">
            <button class="btn-mini btn-mini-g" name="do" value="approve" type="submit">Approve</button>
            <button class="btn-mini btn-mini-dark" name="do" value="hide" type="submit">Hide</button>
            <button class="btn-mini btn-mini-dark" name="do" value="delete" type="submit">Delete</button>
          </form>
        </td>
      </tr>`).join('')}
    </table>` : '<p class="muted">No comments yet.</p>'}
    <p class="small"><a href="/admin/blog">← Blog</a></p>
  </div></section>` });
}

// ---------- routes ----------
function get({ pathname, q, user, res, html, admAllow }) {
  if (pathname !== '/admin/comments') return false;
  if (!admAllow(user, 'blog')) { html(res, 404, views.notFound({ user })); return true; }
  html(res, 200, adminPage({ user, msg: q.get('msg') }));
  return true;
}

function post(ctx) {
  const { pathname, body, user, req, res, redirect, html, views, rateLimited, ip } = ctx;
  if (pathname === '/admin/comments/act') {
    if (!admAllow(user, 'blog')) { html(res, 404, views.notFound({ user })); return true; }
    const id = Number(body.id) || 0;
    const action = String(body.do || '');
    const row = db.prepare('SELECT id, post_id FROM post_comments WHERE id = ?').get(id);
    if (!row) { redirect(res, '/admin/comments?msg=That comment no longer exists'); return true; }
    if (action === 'approve') db.prepare(`UPDATE post_comments SET status='visible' WHERE id=?`).run(id);
    else if (action === 'hide') db.prepare(`UPDATE post_comments SET status='hidden' WHERE id=?`).run(id);
    else if (action === 'delete') db.prepare('DELETE FROM post_comments WHERE id=? OR parent_id=?').run(id, id);
    else { redirect(res, '/admin/comments?msg=Unknown action'); return true; }
    dbm.audit(user, 'comment.' + action, 'post', row.post_id, 'comment ' + id);
    redirect(res, '/admin/comments?msg=' + encodeURIComponent('Comment ' + action + 'd'));
    return true;
  }

  let m = pathname.match(/^\/blog\/([a-z0-9-]+)\/like$/);
  if (m) {
    const p = db.prepare(`SELECT id, slug FROM posts WHERE slug = ? AND status='published'`).get(m[1]);
    if (!p) { redirect(res, '/blog'); return true; }
    const key = ensureVoter(req, res);
    const already = db.prepare('SELECT 1 AS x FROM post_likes WHERE post_id = ? AND voter_key = ?').get(p.id, key);
    if (already) db.prepare('DELETE FROM post_likes WHERE post_id = ? AND voter_key = ?').run(p.id, key);
    else {
      if (rateLimited('like:' + ip, 40)) { redirect(res, `/blog/${p.slug}#likes`); return true; }
      db.prepare('INSERT INTO post_likes (post_id, voter_key, created_at) VALUES (?,?,?)').run(p.id, key, now());
    }
    const count = db.prepare('SELECT COUNT(*) AS n FROM post_likes WHERE post_id = ?').get(p.id).n;
    // A fetch() caller wants JSON; a plain form wants to land back on the article.
    if (String(req.headers.accept || '').includes('application/json')) {
      const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
      // The guest cookie is minted here; without it every tap would look like a
      // new reader and the count would only ever go up.
      if (res._setCookie) headers['Set-Cookie'] = res._setCookie;
      res.writeHead(200, headers);
      res.end(JSON.stringify({ ok: true, liked: !already, count }));
      return true;
    }
    redirect(res, `/blog/${p.slug}#likes`);
    return true;
  }

  m = pathname.match(/^\/blog\/([a-z0-9-]+)\/comment$/);
  if (m) {
    const p = db.prepare(`SELECT id, slug FROM posts WHERE slug = ? AND status='published'`).get(m[1]);
    if (!p) { redirect(res, '/blog'); return true; }
    const back = (msg) => redirect(res, `/blog/${p.slug}?comment=${msg}#comments`);

    // Honeypot: a bot fills every field it can see. Pretend it worked.
    if (String(body.website || '').trim()) return back('sent');

    const text = String(body.body || '').trim().slice(0, 2000);
    const name = String(body.author_name || '').trim().slice(0, 60) || (user ? (user.name || 'Reader') : '');
    if (text.length < 3) return back('short');
    if (!user && name.length < 2) return back('noname');
    if (rateLimited('comment:' + ip, 6)) return back('slow');

    const parentId = Number(body.parent_id) || null;
    let parent = null;
    if (parentId) {
      parent = db.prepare('SELECT id, post_id FROM post_comments WHERE id = ? AND post_id = ?').get(parentId, p.id);
      if (!parent) return back('badreply');
    }
    // Anything carrying a URL waits for a human; that is what stops the spam.
    const pending = /https?:\/\/|www\./i.test(text);
    db.prepare(`INSERT INTO post_comments (post_id, parent_id, user_id, author_name, body, status, ip_hash, created_at)
      VALUES (?,?,?,?,?,?,?,?)`).run(
      p.id, parent ? parent.id : null, user ? user.id : null,
      name, text, pending ? 'pending' : 'visible', hash(ip), now());
    return back(pending ? 'review' : 'sent');
  }
  return false;
}

module.exports = { get, post, pendingCount, countsFor, hasLiked, voterKey, commentsFor, actionBar, commentsSection };
