// publish.js — the token-guarded publishing API, plus IndexNow.
//
// The blog has a human editor at /admin/blog, which is fine for one post and
// useless for thirty. This is the same write path, behind a token, so drafts can
// be created by a script and still land in the normal admin queue for approval.
//
//   POST /api/posts            create or update one post (JSON)
//   GET  /api/posts            list posts by status
//   POST /api/indexnow         ask search engines to re-crawl given URLs
//
// Auth: header `x-api-key: <POSTS_API_TOKEN>`. With the variable unset the whole
// API is closed, so a missing secret fails closed rather than open.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const dbm = require('./db');

const db = dbm.db;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const now = () => new Date().toISOString();

const KINDS = ['legit-check', 'review', 'biography', 'guide'];
const VERDICTS = ['', 'legit', 'caution', 'scam'];

const SITE = (process.env.SITE_URL || 'https://legitrank.brandfletch.com').replace(/\/+$/, '');

function token() { return process.env.POSTS_API_TOKEN || ''; }

function authorized(req, q) {
  const expected = token();
  if (!expected) return false;
  const given = String(req.headers['x-api-key'] || q.get('key') || '');
  if (given.length !== expected.length) return false;
  try { return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected)); } catch { return false; }
}

function authorizedQuery(q) {
  const expected = token();
  if (!expected) return false;
  const given = String(q.get('key') || '');
  if (given.length !== expected.length) return false;
  try { return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected)); } catch { return false; }
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 1024 * 1024) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) return resolve({});
      try { resolve(JSON.parse(raw)); } catch { reject(new Error('invalid JSON')); }
    });
    req.on('error', reject);
  });
}

function json(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

const slugify = (s) => String(s || '').toLowerCase()
  .replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 80);

function uniqueSlug(wanted, ignoreId) {
  const base = slugify(wanted) || 'post';
  let slug = base, n = 2;
  for (;;) {
    const hit = db.prepare('SELECT id FROM posts WHERE slug = ?').get(slug);
    if (!hit || hit.id === ignoreId) return slug;
    slug = `${base}-${n++}`;
  }
}

// ---------- IndexNow ----------
// One key file at the site root proves we own the host; pings then tell Bing and
// friends to re-crawl immediately instead of waiting to be discovered.
function indexNowKey() {
  const fromEnv = (process.env.INDEXNOW_KEY || '').trim();
  if (fromEnv) return fromEnv;
  const file = path.join(DATA_DIR, 'indexnow-key.txt');
  try {
    const saved = fs.readFileSync(file, 'utf8').trim();
    if (saved) return saved;
  } catch { /* first run */ }
  const key = crypto.randomBytes(16).toString('hex');
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(file, key);
  } catch { /* read-only disk: the env var is then the only way */ }
  return key;
}

async function pingIndexNow(urls) {
  const key = indexNowKey();
  if (!key || !urls.length) return { ok: false, reason: 'no key or no urls' };
  const host = new URL(SITE).host;
  const body = JSON.stringify({ host, key, keyLocation: `${SITE}/${key}.txt`, urlList: urls.slice(0, 100) });
  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body,
      signal: AbortSignal.timeout(8000),
    });
    return { ok: res.ok, status: res.status };
  } catch (e) { return { ok: false, reason: String(e.message || e) }; }
}

function postUrl(slug) { return `${SITE}/blog/${slug}`; }

// ---------- routes ----------
function get({ pathname, q, user, res, html, admAllow }) {
  const keyFile = indexNowKey();
  if (keyFile && pathname === `/${keyFile}.txt`) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(keyFile);
    return true;
  }

  if (pathname === '/api/posts') {
    // A GET cannot carry a header from a browser, so the key may come in the query.
    if (!authorizedQuery(q)) { json(res, 401, { ok: false, error: 'Unauthorized' }); return true; }
    const status = q.get('status');
    const limit = Math.min(200, Math.max(1, Number(q.get('limit')) || 50));
    const rows = status
      ? db.prepare(`SELECT id, slug, title, kind, verdict, status, published_at, updated_at FROM posts WHERE status = ? ORDER BY id DESC LIMIT ?`).all(status, limit)
      : db.prepare(`SELECT id, slug, title, kind, verdict, status, published_at, updated_at FROM posts ORDER BY id DESC LIMIT ?`).all(limit);
    json(res, 200, { ok: true, count: rows.length, posts: rows.map(r => ({ ...r, url: postUrl(r.slug) })) });
    return true;
  }
  return false;
}

async function post_({ pathname, q, req, res }) {
  if (!pathname.startsWith('/api/')) return false;

  if (pathname !== '/api/posts' && pathname !== '/api/indexnow' && pathname !== '/api/maintenance') {
    json(res, 404, { ok: false, error: 'Unknown endpoint' });
    return true;
  }
  if (!authorized(req, q)) { json(res, 401, { ok: false, error: 'Unauthorized' }); return true; }

  if (pathname === '/api/indexnow') {
    let body = {};
    try { body = await readJson(req); } catch { /* empty is fine */ }
    const urls = Array.isArray(body.urls) && body.urls.length ? body.urls.filter(u => /^https?:\/\//i.test(u)) : [`${SITE}/blog`];
    const out = await pingIndexNow(urls);
    json(res, 200, { ok: out.ok, ...out, urls });
    return true;
  }

  if (pathname === '/api/maintenance') {
    // Narrow, token-only fixes for things the admin UI has no button for.
    let body = {};
    try { body = await readJson(req); } catch { /* ignore */ }
    const action = String(body.action || '');
    if (action === 'reset_likes') {
      const post = db.prepare('SELECT id, slug FROM posts WHERE slug = ?').get(String(body.slug || ''));
      if (!post) { json(res, 404, { ok: false, error: 'No such post' }); return true; }
      const before = db.prepare('SELECT COUNT(*) AS n FROM post_likes WHERE post_id = ?').get(post.id).n;
      db.prepare('DELETE FROM post_likes WHERE post_id = ?').run(post.id);
      dbm.audit(null, 'post.likes_reset', 'post', post.id, `${before} likes cleared`);
      json(res, 200, { ok: true, slug: post.slug, cleared: before });
      return true;
    }
    if (action === 'delete_post') {
      // Drafts only: this exists so a throwaway test post can be removed, and
      // refusing published rows keeps it from becoming an unpublish-by-API.
      const post = db.prepare('SELECT id, status, slug FROM posts WHERE slug = ?').get(String(body.slug || ''));
      if (!post) { json(res, 404, { ok: false, error: 'No such post' }); return true; }
      if (post.status === 'published') { json(res, 400, { ok: false, error: 'Unpublish it first' }); return true; }
      db.prepare('DELETE FROM posts WHERE id = ?').run(post.id);
      dbm.audit(null, 'post.api_deleted', 'post', post.id, post.slug);
      json(res, 200, { ok: true, deleted: post.slug });
      return true;
    }
    json(res, 400, { ok: false, error: 'Unknown action' });
    return true;
  }

  let input;
  try { input = await readJson(req); } catch (e) { json(res, 400, { ok: false, error: String(e.message || e) }); return true; }

  const title = String(input.title || '').trim().slice(0, 140);
  const excerpt = String(input.excerpt || '').trim().slice(0, 300);
  const text = String(input.body || '').trim().slice(0, 40000);
  const sources = String(input.sources || '').trim().slice(0, 6000);
  const kind = KINDS.includes(input.kind) ? input.kind : 'legit-check';
  const verdict = VERDICTS.includes(input.verdict) ? input.verdict : '';
  const status = input.status === 'published' ? 'published' : 'draft';
  const authorName = String(input.author_name || 'The Legit Rank team').slice(0, 80);

  if (!title || !excerpt || !text) {
    json(res, 400, { ok: false, error: 'title, excerpt and body are required' });
    return true;
  }
  if (verdict === 'scam' && !sources) {
    json(res, 400, { ok: false, error: 'A scam verdict needs evidence under sources' });
    return true;
  }

  const existing = input.slug
    ? db.prepare('SELECT * FROM posts WHERE slug = ?').get(slugify(input.slug))
    : (input.id ? db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(input.id)) : null);

  const t = now();
  let saved;
  if (existing) {
    const publishedAt = status === 'published' ? (existing.published_at || t) : existing.published_at;
    db.prepare(`UPDATE posts SET title=?, kind=?, verdict=?, excerpt=?, body=?, sources=?, status=?, author_name=?, published_at=?, updated_at=? WHERE id=?`)
      .run(title, kind, verdict, excerpt, text, sources, status, authorName, publishedAt, t, existing.id);
    dbm.audit(null, 'post.api_updated', 'post', existing.id, `${title} (${status})`);
    saved = db.prepare('SELECT * FROM posts WHERE id = ?').get(existing.id);
  } else {
    const slug = uniqueSlug(input.slug || title);
    const id = Number(db.prepare(`INSERT INTO posts (slug, title, kind, verdict, business_id, excerpt, body, sources, status, author_id, author_name, published_at, created_at, updated_at)
      VALUES (?,?,?,?,NULL,?,?,?,?,NULL,?,?,?,?)`)
      .run(slug, title, kind, verdict, excerpt, text, sources, status, authorName, status === 'published' ? t : null, t, t).lastInsertRowid);
    dbm.audit(null, 'post.api_created', 'post', id, `${title} (${status})`);
    saved = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
  }

  let indexnow = null;
  if (saved.status === 'published') indexnow = await pingIndexNow([postUrl(saved.slug), `${SITE}/blog`]);

  json(res, 200, { ok: true, post: { id: saved.id, slug: saved.slug, status: saved.status, url: postUrl(saved.slug), admin: `${SITE}/admin/blog/${saved.id}/edit` }, indexnow });
  return true;
}

module.exports = { get, post: post_, indexNowKey, pingIndexNow };
