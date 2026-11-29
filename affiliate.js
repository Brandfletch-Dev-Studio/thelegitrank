// affiliate.js — tracked outbound links and the offer book they point at.
//
// Every affiliate link in an article is written as /go/<offer>, never the raw
// partner URL. That buys three things:
//   1. the destination can change (or stay empty) without touching a published
//      article, so drafts can be written before the programmes are approved;
//   2. every click is logged, which is the only way to know which article earns;
//   3. links stay inside the site's own markup rules (nofollow on the hop).
//
// The offer row holds both a plain site_url (where the link goes until an
// affiliate URL exists) and the affiliate_url to use once there is one.
const crypto = require('crypto');
const dbm = require('./db');
const SEO = require('./seo');
const views = require('./views');
const { esc } = require('./i18n');

const db = dbm.db;
const now = () => new Date().toISOString();

db.exec(`CREATE TABLE IF NOT EXISTS affiliate_offers(
  key TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  site_url TEXT NOT NULL DEFAULT '',
  affiliate_url TEXT NOT NULL DEFAULT '',
  subid_param TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
)`);

db.exec(`CREATE TABLE IF NOT EXISTS affiliate_clicks(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  offer_key TEXT NOT NULL,
  post_slug TEXT NOT NULL DEFAULT '',
  target TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT '',
  referer TEXT NOT NULL DEFAULT '',
  ua TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_clicks_offer ON affiliate_clicks(offer_key, created_at)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_clicks_slug ON affiliate_clicks(post_slug, created_at)`);

// The Wave 1 book. site_url is the honest public page, so a link never dead-ends
// while we wait for approval; affiliate_url is filled in from /admin/offers.
// [key, label, site_url, note, affiliate_url?]
// Nyasadesk is the owner's own product, so its referral link is known up front;
// it reports ?ref= plus utm_* fields, which is why utm_source carries the article.
const DEFAULTS = [
  ['nyasadesk', 'Nyasadesk', 'https://nyasadesk.com/', 'Own product — referral, 20% for 12 months', 'https://nyasadesk.com/?ref=ARTHURCHIB00'],
  ['hostinger', 'Hostinger', 'https://www.hostinger.com/web-hosting', 'Hosting — 40%+ per sale'],
  ['fiverr', 'Fiverr', 'https://www.fiverr.com/', 'Freelance marketplace — 25% first order'],
  ['payoneer', 'Payoneer', 'https://www.payoneer.com/', 'Cross-border payouts — per funded account'],
  ['selar', 'Selar', 'https://selar.com/', 'African creator commerce — 10–70%'],
  ['semrush', 'Semrush', 'https://www.semrush.com/', 'SEO suite — $10/trial, up to $450/sale'],
  ['systeme', 'Systeme.io', 'https://systeme.io/', 'Funnels and email — recurring'],
  ['paystack', 'Paystack', 'https://paystack.com/', 'Card payments — 5–20% per merchant'],
  ['namecheap', 'Namecheap', 'https://www.namecheap.com/', 'Domains — per sale'],
  ['shopify', 'Shopify', 'https://www.shopify.com/', 'Stores — recurring'],
];
const seed = db.prepare(`INSERT OR IGNORE INTO affiliate_offers (key, label, site_url, affiliate_url, subid_param, note, updated_at)
  VALUES (?,?,?,?,?,?,?)`);
const SUBID = { nyasadesk: 'utm_source' };
for (const [key, label, site, note, affiliate = ''] of DEFAULTS) {
  seed.run(key, label, site, affiliate, SUBID[key] || '', note, now());
}

const offerRow = (key) => db.prepare(`SELECT * FROM affiliate_offers WHERE key = ?`).get(String(key || '').toLowerCase());

/** Where /go/<key> should actually send this reader. */
function destination(offer, slug) {
  const base = (offer.affiliate_url || '').trim() || (offer.site_url || '').trim();
  if (!base) return null;
  const param = (offer.subid_param || '').trim();
  if (!param || !slug) return base;
  try {
    const u = new URL(base);
    u.searchParams.set(param, String(slug).slice(0, 64));
    return u.toString();
  } catch { return base; }
}

function hashIp(ip) {
  const salt = process.env.CLICK_SALT || 'legitrank-clicks';
  return crypto.createHash('sha256').update(salt + '|' + String(ip || '')).digest('hex').slice(0, 16);
}

function track({ key, slug, target, ip, referer, ua }) {
  try {
    db.prepare(`INSERT INTO affiliate_clicks (offer_key, post_slug, target, ip_hash, referer, ua, created_at)
      VALUES (?,?,?,?,?,?,?)`).run(
      key, slug || '', target || '', hashIp(ip),
      String(referer || '').slice(0, 300), String(ua || '').slice(0, 200), now());
  } catch (e) { /* a lost click must never break the redirect */ }
}

function goPage({ user, key, offers }) {
  return views.layout({ title: 'Link not found', user, seo: { desc: 'Unknown link.', path: '/go', noindex: true }, content: `
  <section class="pad"><div class="wrap narrow">
    <h1 class="sec">That link does not exist</h1>
    <p class="muted">There is no offer called “${esc(key)}”.</p>
    <p><a class="btn btn-green" href="/blog">Back to the blog</a></p>
    ${offers.length ? `<p class="muted small">Known offers: ${offers.map(o => esc(o.key)).join(', ')}</p>` : ''}
  </div></section>` });
}

// ---------- admin: the offer book ----------
function offersPage({ user, msg }) {
  const offers = db.prepare(`SELECT * FROM affiliate_offers ORDER BY key`).all();
  const counts = Object.fromEntries(db.prepare(`SELECT offer_key, COUNT(*) AS n FROM affiliate_clicks
    WHERE created_at > datetime('now','-30 days') GROUP BY offer_key`).all().map(r => [r.offer_key, r.n]));
  return views.layout({ title: 'Affiliate offers', user, seo: { desc: 'Admin', path: '/admin/offers', noindex: true }, content: `
  <section class="pad"><div class="wrap">
    <h1 class="sec">Affiliate offers</h1>
    <p class="muted small">Paste the affiliate URL once a programme approves you. Until then every link falls back to the plain site URL, so nothing is broken. Use a subid parameter (often <code>subid</code>, <code>aff_sub</code> or <code>utm_source</code>) to see which article earned the click.</p>
    ${msg ? `<p class="muted small">${esc(msg)}</p>` : ''}
    <form class="form" method="post" action="/admin/offers/save">
      <table class="adm-table">
        <tr><th>Offer</th><th>Site URL (fallback)</th><th>Affiliate URL</th><th>Subid param</th><th>Clicks 30d</th></tr>
        ${offers.map(o => `<tr>
          <td><b>${esc(o.label)}</b><br><span class="muted small">/go/${esc(o.key)} · ${esc(o.note || '')}</span></td>
          <td><input class="mini-input" name="site:${esc(o.key)}" value="${esc(o.site_url)}"></td>
          <td><input class="mini-input" name="aff:${esc(o.key)}" value="${esc(o.affiliate_url)}" placeholder="https://…"></td>
          <td><input class="mini-input" name="sub:${esc(o.key)}" value="${esc(o.subid_param)}" placeholder="subid"></td>
          <td>${counts[o.key] || 0}</td>
        </tr>`).join('')}
      </table>
      <button class="btn btn-green" type="submit">Save offers</button>
    </form>
    <p class="small"><a href="/admin/clicks">See clicks →</a></p>
  </div></section>` });
}

function clicksPage({ user }) {
  const perOffer = db.prepare(`SELECT offer_key, COUNT(*) AS n FROM affiliate_clicks
    WHERE created_at > datetime('now','-30 days') GROUP BY offer_key ORDER BY n DESC`).all();
  const perPost = db.prepare(`SELECT post_slug, COUNT(*) AS n FROM affiliate_clicks
    WHERE created_at > datetime('now','-30 days') AND post_slug <> '' GROUP BY post_slug ORDER BY n DESC LIMIT 20`).all();
  const recent = db.prepare(`SELECT * FROM affiliate_clicks ORDER BY id DESC LIMIT 50`).all();
  const rows = (list, head) => `<table class="adm-table"><tr><th>${head}</th><th>Clicks 30d</th></tr>
    ${list.length ? list.map(r => `<tr><td>${esc(r.offer_key || r.post_slug)}</td><td>${r.n}</td></tr>`).join('') : '<tr><td class="muted">Nothing yet</td><td>0</td></tr>'}</table>`;
  return views.layout({ title: 'Affiliate clicks', user, seo: { desc: 'Admin', path: '/admin/clicks', noindex: true }, content: `
  <section class="pad"><div class="wrap">
    <h1 class="sec">Affiliate clicks</h1>
    <h2 class="dash-h">By offer</h2>${rows(perOffer, 'Offer')}
    <h2 class="dash-h">By article</h2>${rows(perPost, 'Article')}
    <h2 class="dash-h">Latest</h2>
    <table class="adm-table"><tr><th>When</th><th>Offer</th><th>Article</th><th>Referer</th></tr>
      ${recent.length ? recent.map(c => `<tr><td class="small">${esc(c.created_at.slice(0, 16).replace('T', ' '))}</td><td>${esc(c.offer_key)}</td><td class="small">${esc(c.post_slug || '—')}</td><td class="small">${esc((c.referer || '').slice(0, 60) || '—')}</td></tr>`).join('') : '<tr><td colspan="4" class="muted">No clicks yet.</td></tr>'}
    </table>
    <p class="small"><a href="/admin/offers">← Offers</a></p>
  </div></section>` });
}

// ---------- routes ----------
function get({ pathname, q, user, res, html, admAllow, ip, referer, ua }) {
  const goM = pathname.match(/^\/go\/([a-z0-9_\-]{1,40})$/i);
  if (goM) {
    const key = goM[1].toLowerCase();
    const offer = offerRow(key);
    if (!offer) {
      html(res, 404, goPage({ user, key, offers: db.prepare('SELECT key FROM affiliate_offers').all() }));
      return true;
    }
    const slug = String(q.get('p') || q.get('post') || '').slice(0, 80);
    const target = destination(offer, slug);
    if (!target) { html(res, 404, goPage({ user, key, offers: [] })); return true; }
    track({ key, slug, target, ip, referer, ua });
    res.writeHead(302, {
      Location: target,
      'X-Robots-Tag': 'noindex, nofollow',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer-when-downgrade',
    });
    res.end();
    return true;
  }

  if (pathname === '/admin/offers') {
    if (!admAllow(user, 'blog')) { html(res, 404, views.notFound({ user })); return true; }
    html(res, 200, offersPage({ user, msg: q.get('msg') }));
    return true;
  }
  if (pathname === '/admin/clicks') {
    if (!admAllow(user, 'blog')) { html(res, 404, views.notFound({ user })); return true; }
    html(res, 200, clicksPage({ user }));
    return true;
  }
  return false;
}

function post({ pathname, body, user, res, html, redirect, admAllow }) {
  if (pathname !== '/admin/offers/save') return false;
  if (!admAllow(user, 'blog')) { html(res, 404, views.notFound({ user })); return false; }
  const offers = db.prepare('SELECT key FROM affiliate_offers').all();
  const upd = db.prepare(`UPDATE affiliate_offers SET site_url=?, affiliate_url=?, subid_param=?, updated_at=? WHERE key=?`);
  const clean = (v) => String(v == null ? '' : v).trim().slice(0, 400);
  let changed = 0;
  for (const { key } of offers) {
    const site = clean(body['site:' + key]);
    const aff = clean(body['aff:' + key]);
    const sub = clean(body['sub:' + key]).slice(0, 40);
    if (aff && !/^https?:\/\//i.test(aff)) continue; // refuse anything that is not a URL
    if (site && !/^https?:\/\//i.test(site)) continue;
    upd.run(site, aff, sub, now(), key);
    changed += 1;
  }
  dbm.audit(user, 'affiliate.offers_saved', 'settings', 0, `${changed} offers`);
  redirect(res, '/admin/offers?msg=' + encodeURIComponent('Saved ' + changed + ' offers'));
  return true;
}

module.exports = { get, post, offerRow, destination, track };
