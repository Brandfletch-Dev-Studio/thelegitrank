// views.js — server-rendered HTML templates
const { t, tRaw, esc } = require('./i18n');
const SEO = require('./seo');
// A raw URL as link text overflows narrow screens, so show the domain instead.
const siteLabel = (u) => {
  try {
    const x = new URL(u);
    const path = x.pathname.replace(/\/+$/, '');
    return x.hostname.replace(/^www\./i, '') + (path && path !== '/' && path.length <= 18 ? path : '');
  } catch {
    return String(u).replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '').slice(0, 40);
  }
};
const revWord = n => (Number(n) === 1 ? 'review' : t('biz.reviews'));

const CATEGORIES = ['Fashion','Electronics','Home & Living','Food & Restaurant','Beauty','Services','Education','Retail','Travel','Transport','Health','Other'];
// Roadmap #25 — milestone badges at 10 / 50 / 100 visible reviews.
const MILESTONES = [
  { n: 10, key: 'ms.rising' },
  { n: 50, key: 'ms.established' },
  { n: 100, key: 'ms.trusted', gold: true },
];

const COUNTRIES = ['Malawi','Zambia','Zimbabwe','Tanzania','Kenya','Nigeria','Ghana','Rwanda','Uganda','South Africa','Mozambique','Botswana','Namibia','Cameroon','Ivory Coast','Senegal','Ethiopia','Other'];

function stars(rating) {
  const r = Math.round(Number(rating) || 0);
  return '★★★★★'.slice(0, r) + '<span class="dim">' + '★★★★★'.slice(0, 5 - r) + '</span>';
}

function bizCard(b) {
  const avg = b.avg_rating || null;
  return `
  <a class="biz-card reveal" href="/business/${esc(b.slug)}">
    <div class="biz-head">
      <div class="biz-avatar">${b.logo_path ? `<img src="/logo/${b.id}" alt="${esc(b.name)}">` : esc(b.name.slice(0, 2).toUpperCase())}</div>
      <div class="biz-tt">
        <b>${esc(b.name)}${b.verified ? '<span class="v-chip" title="' + esc(tRaw('biz.verified')) + '">✓ ' + t('biz.verified') + '</span>' : ''}</b>
        <span class="biz-loc">${esc(b.category)} · ${esc(b.city)}, ${esc(b.country)}</span>
      </div>
    </div>
    <div class="biz-rating">
      ${avg
        ? `<span class="stars-a">${stars(avg)}</span> <b>${avg}</b> <span class="muted">· ${b.review_count} ${revWord(b.review_count)}</span>`
        : `<span class="muted">${t('biz.noReviews')}</span>`}
    </div>
  </a>`;
}

function layout({ title, content, user, hero = false, seo }) {
  const nav = `
  <nav aria-label="Main">
    <div class="wrap nav-inner">
      <a class="logo" href="/">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z" fill="#0B7A4B"/><path d="M8.6 12.2l2.2 2.2 4.6-4.6" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <span>The Legit Rank</span>
      </a>
      <div class="nav-links">
        <a href="/search">${t('nav.browse')}</a>
        <a href="/blog">${t('nav.blog')}</a>
        <a href="/businesses/new">${t('nav.add')}</a>
        <a class="nav-write" href="/write-review">${t('nav.write')}</a>
      </div>
      <div class="nav-cta">
        ${user ? `<a class="nav-user" href="/dashboard" title="${esc(user.name)}">${esc(user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase())}</a>` : `<a class="nav-login" href="/login">${t('nav.login')}</a><a class="btn-nav" href="/signup">${t('nav.signup')}</a>`}
        ${user && user.role === 'admin' ? `<a class="nav-admin" href="/admin">Admin</a>` : ''}
        <button class="burger" id="menuBtn" type="button" aria-label="Menu" aria-expanded="false" aria-controls="menu"><span></span><span></span><span></span></button>
      </div>
    </div>
  </nav>
  <div class="menu" id="menu">
    <a href="/search">${t('nav.check')}</a>
    <a class="menu-hl" href="/write-review">${t('nav.write')}</a>
    <a href="/blog">${t('nav.blog')}</a>
    <a href="/businesses/new">${t('nav.add')}</a>
    <a href="/dashboard">${t('nav.account')}</a>
    ${user && user.role === 'admin' ? `<a href="/admin">${t('nav.admin')}</a>` : ''}
    ${user
      ? `<form method="post" action="/logout"><button type="submit">${t('nav.logout')}</button></form>`
      : `<a class="menu-hl" href="/signup">${t('nav.signup')}</a>
         <a href="/login">${t('nav.login')}</a>`}
  </div>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
${SEO.head(Object.assign({ title }, seo || {}))}
<meta name="theme-color" content="#0B192C">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z' fill='%2300A86B'/%3E%3Cpath d='M8.6 12.2l2.2 2.2 4.6-4.6' stroke='%23fff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round' fill='none'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Public+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css">
</head>
<body class="${hero ? 'has-hero' : ''}">
${nav}
${content}
<footer>
  <div class="wrap">
    <span class="tag">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z" fill="#00A86B"/><path d="M8.6 12.2l2.2 2.2 4.6-4.6" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      The Legit Rank
    </span><br>
    <span>${t('nav.tagline')} — ${tRaw('home.ctaSub')}</span>
    <div class="foot-cats">
      <span class="foot-cats-l">${t('nav.byCategory')}</span>
      ${CATEGORIES.map(c => `<a href="/category/${c.toLowerCase().replace(/[^a-z0-9]+/g, '-')}">${esc(c)}</a>`).join('')}
    </div>
    © ${new Date().getFullYear()} The Legit Rank ·
    <a class="foot-link" href="/blog">Blog</a> ·
    <a class="foot-link" href="/terms">Terms</a> ·
    <a class="foot-link" href="/privacy">Privacy</a> ·
    <a class="foot-link" href="/cookies">Cookies</a>
  </div>
</footer>
<script src="/app.js"></script>
</body>
</html>`;
}

const FLASH_ERR = ['error', 'passWrong', 'nameMissing', 'revRate', 'restricted', 'ownBiz', 'noPerm'];
function flash(msg) {
  if (!msg) return '';
  const m = FLASH_ERR.includes(msg) ? 'fl-err' : 'fl-ok';
  const text = {
    reviewPosted: tRaw('rev.posted'), reviewUpdated: tRaw('rev.updated'),
    reviewDeleted: tRaw('rev.deleted'), acctCreated: tRaw('auth.acctCreated'),
    bizAdded: tRaw('add.added'), claimSent: tRaw('claim.sent'),
    verSent: tRaw('ver.sent'), respPosted: tRaw('resp.posted'),
    approved: tRaw('adm.approved'), rejected: tRaw('adm.rejected'),
    'rep.done': tRaw('rep.done'), restricted: tRaw('rev.restricted'), revRate: tRaw('rev.rate'), ownBiz: tRaw('msg.ownBiz'), deleted: 'Listing permanently deleted.',
    nameUpdated: tRaw('dash.nameUpdated'), nameMissing: tRaw('dash.nameMissing'),
    passUpdated: tRaw('dash.passUpdated'), passWrong: tRaw('dash.passWrong'),
    noPerm: tRaw('msg.noPerm'), respRemoved: tRaw('mg.respRemoved'),
    profileSaved: tRaw('msg.profileSaved'),
    invited: tRaw('msg.invited'),
    following: tRaw('msg.following'), unfollowed: tRaw('msg.unfollowed'),
  }[msg];
  if (!text) return '';
  return `<div class="wrap"><div class="flash ${m}">${esc(text)}</div></div>`;
}

// ---------- HOME ----------
function home({ user, stats, top, trending = [], postsHtml = '', catCounts = {}, msg }) {
  const topIds = new Set(top.map(b => b.id));
  const trendOnly = trending.filter(b => !topIds.has(b.id));
  const showStats = stats.businesses >= 10 && stats.reviews >= 10;
  const seo = {
    title: 'The Legit Rank — Real reviews of African businesses',
    desc: `Check a business before you pay. ${stats.businesses} African business${stats.businesses === 1 ? '' : 'es'}, ${stats.reviews} buyer review${stats.reviews === 1 ? '' : 's'} and ${stats.verified} verified seller${stats.verified === 1 ? '' : 's'}, with honest ratings you can trust.`,
    path: '/',
    jsonLd: [SEO.websiteLd(), SEO.orgLd()],
  };
  return layout({ title: 'The Legit Rank — The truth before you buy', user, hero: true, seo, content: `
  ${flash(msg || '')}
  <header class="hero-wrap">
    <div class="wrap hero">
      <div class="hero-main">
        <h1>${t('home.h1a')}<span class="hl">${t('home.h1b')}</span></h1>
        <div class="search-wrap">
          <form class="search-hero" action="/search" method="get" role="search">
            <input type="search" name="q" placeholder="${esc(tRaw('home.searchLabel'))}…" aria-label="Search business" autocomplete="off" data-suggest role="combobox" aria-expanded="false" aria-controls="suggest">
            <button class="btn btn-green" type="submit">${t('common.search')}</button>
          </form>
          <div class="suggest" id="suggest" role="listbox" hidden></div>
        </div>
        <p class="hero-note"><span class="dot"></span>${t('home.freeNote')} <a class="hero-write" href="/write-review">${t('home.writeLink')}</a></p>
      </div>
      <div class="tickets-wrap">
        <div class="tickets" role="list" aria-label="The three verdicts we give">
          <div class="ticket t-legit" role="listitem"><div class="stub"><span class="stamp">LEGIT</span></div><div class="tk-body"><b>Looks legit</b><p>Buyers agree, the seller replies, and the details check out.</p></div></div>
          <div class="ticket t-caution" role="listitem"><div class="stub"><span class="stamp">CAUTION</span></div><div class="tk-body"><b>Proceed with caution</b><p>Reviews are mixed, or complaints go unanswered.</p></div></div>
          <div class="ticket t-scam" role="listitem"><div class="stub"><span class="stamp">SCAM</span></div><div class="tk-body"><b>Scam alert</b><p>Reports are confirmed and backed by evidence.</p></div></div>
        </div>
        <a class="tickets-link" href="/blog">Read the latest scam checks →</a>
      </div>
    </div>
  </header>

  <section class="cats-sec">
    <div class="wrap">
      <h2 class="sec">${t('nav.byCategory')}</h2>
      <div class="cat-grid">${CATEGORIES.slice().sort((x, y) => (catCounts[y] || 0) - (catCounts[x] || 0)).map(c => {
        const n = catCounts[c] || 0;
        return `<a class="cat-tile" href="/category/${c.toLowerCase().replace(/[^a-z0-9]+/g, '-')}"><b>${esc(c)}</b>${n ? `<span>${n}</span>` : ''}</a>`;
      }).join('')}</div>
    </div>
  </section>

  ${showStats ? `<div class="stats">
    <div class="wrap stat-grid">
      <div class="stat"><b>${stats.businesses}</b><span>${t('home.statBusinesses')}</span></div>
      <div class="stat"><b>${stats.reviews}</b><span>${t('home.statReviews')}</span></div>
      <div class="stat"><b>${stats.verified}</b><span>${t('home.statVerified')}</span></div>
    </div>
  </div>` : ''}

  <section class="steps">
    <div class="wrap">
      <span class="kicker">${t('home.topRated')}</span>
      <h2 class="sec">${t('home.topRated')}</h2>
      <p class="sec-sub">${t('home.topRatedSub')}</p>
      ${top.length ? `<div class="grid3">${top.map(bizCard).join('')}</div>
      <p><a class="btn btn-outline" href="/search">${t('nav.browse')} →</a></p>`
        : `<div class="empty"><p class="muted">No businesses are listed yet. Add the first one so buyers can review it.</p><a class="btn btn-green" href="/businesses/new">${t('nav.add')} →</a></div>`}
    </div>
  </section>

  ${trendOnly.length ? `<section class="steps"><div class="wrap">
    <span class="kicker">Popular this week</span>
    <h2 class="sec">Trending this week</h2>
    <p class="sec-sub">Businesses getting the most new reviews in the last 7 days.</p>
    <div class="grid3">${trendOnly.map(bizCard).join('')}</div>
  </div></section>` : ''}

  ${postsHtml ? `<section class="steps"><div class="wrap">
    <span class="kicker">Blog</span>
    <h2 class="sec">Is it legit? Latest checks</h2>
    <p class="sec-sub">Scam checks, honest reviews and business profiles.</p>
    <div class="blog-grid">${postsHtml}</div>
    <p class="center"><a class="btn btn-outline" href="/blog">All articles →</a></p>
  </div></section>` : ''}

  <section class="badge-strip">
    <div class="wrap">
      <span class="kicker">${t('home.howKicker')}</span>
      <h2 class="sec">${t('home.howTitle')}</h2>
      <p class="sec-sub">${t('home.howSub')}</p>
      <div class="grid3">
        <div class="b-item"><span class="num">1</span><h3>${t('home.step1t')}</h3><p>${t('home.step1b')}</p></div>
        <div class="b-item"><span class="num">2</span><h3>${t('home.step2t')}</h3><p>${t('home.step2b')}</p></div>
        <div class="b-item"><span class="num">3</span><h3>${t('home.step3t')}</h3><p>${t('home.step3b')}</p></div>
      </div>
    </div>
  </section>

  <section class="steps">
    <div class="wrap pitch">
      <div class="pitch-head">
        <h2 class="sec">${t('home.bizTitle')}</h2>
        <p class="sec-sub">${t('home.bizSub')}</p>
        <a class="btn btn-green" href="/for-businesses">Why list your business →</a>
        <p class="muted small" style="margin-top:10px"><a href="/businesses/new">${t('nav.add')} →</a></p>
      </div>
      <ul class="pitch-list">
        <li><h3>${t('home.biz1t')}</h3><p>${t('home.biz1b')}</p></li>
        <li><h3>${t('home.biz2t')}</h3><p>${t('home.biz2b')}</p></li>
        <li><h3>${t('home.biz3t')}</h3><p>${t('home.biz3b')}</p></li>
      </ul>
    </div>
  </section>

  <div class="band">
    <div class="wrap">
      <h2>${t('home.ctaTitle')}</h2>
      <p>${t('home.ctaSub')}</p>
      <a class="btn btn-white" href="/signup">${t('nav.signup')} →</a>
    </div>
  </div>` });
}

// ---------- CATEGORY LANDING PAGES ----------
function categoryPage({ user, category, results }) {
  const title = `${category} businesses in Africa — reviews and ratings`;
  const description = `Explore ${category.toLowerCase()} businesses across Africa. Compare real customer reviews, ratings and verified sellers before you choose.`;
  return layout({ title: `${title} — The Legit Rank`, user, seo: {
    title: `${title} — The Legit Rank`, desc: description,
    path: `/category/${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    jsonLd: [SEO.breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Browse', path: '/search' }, { name: category, path: `/category/${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` }])],
  }, content: `
  <section class="page-head"><div class="wrap">
    <p class="tiny"><a href="/search">Browse all businesses</a> / ${esc(category)}</p>
    <h1 class="sec">${esc(category)} businesses in Africa</h1>
    <p class="sec-sub">${esc(description)}</p>
    <p class="muted">${results.length} ${results.length === 1 ? 'business' : 'businesses'} listed in this category.</p>
  </div></section>
  <section class="pad-sm"><div class="wrap">
    ${results.length ? `<div class="biz-list">${results.map(bizCard).join('')}</div>` : `<div class="empty"><p><b>No ${esc(category.toLowerCase())} businesses listed yet.</b></p><p class="muted">Be the first to add one and help customers find trusted businesses.</p><a class="btn btn-green" href="/businesses/new">Add a business →</a></div>`}
    <p class="center" style="margin-top:24px"><a class="btn btn-outline" href="/search?category=${encodeURIComponent(category)}">Search ${esc(category.toLowerCase())} businesses →</a></p>
  </div></section>` });
}

// Roadmap #30 — city/country landing pages: "Best businesses in Blantyre" /
// "Best businesses in Malawi". Same card list as the category page, plus
// chips linking the other top locations so every place page is discoverable.
function placeChips(places, activeKind, activePlace) {
  if (!places) return '';
  const link = (kind, name) => `<a class="chip ${(kind === activeKind && name === activePlace) ? 'chip-on' : ''}" href="/${kind}/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}">${esc(name)}</a>`;
  const chips = (places.cities || []).slice(0, 8).map(p => link('city', p.name))
    .concat((places.countries || []).slice(0, 6).map(p => link('country', p.name))).join('');
  return chips ? `<div class="chips" style="margin-top:24px">${chips}</div>` : '';
}

function placePage({ user, kind, place, results, places }) {
  const path = `/${kind}/${place.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const where = kind === 'country' ? `across ${place}` : `in ${place}`;
  const title = `Best businesses in ${place} — reviews and ratings`;
  const description = `The best-rated businesses ${where}: real customer reviews, star ratings and verified sellers before you pay.`;
  return layout({ title: `${title} — The Legit Rank`, user, seo: {
    title: `${title} — The Legit Rank`, desc: description, path,
    jsonLd: [SEO.breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Browse', path: '/search' }, { name: place, path }])],
  }, content: `
  <section class="page-head"><div class="wrap">
    <p class="tiny"><a href="/search">Browse all businesses</a> / ${esc(place)}</p>
    <h1 class="sec">Best businesses in ${esc(place)}</h1>
    <p class="sec-sub">${esc(description)}</p>
    <p class="muted">${results.length} ${results.length === 1 ? 'business' : 'businesses'} listed ${esc(where)}.</p>
  </div></section>
  <section class="pad-sm"><div class="wrap">
    ${results.length ? `<div class="biz-list">${results.map(bizCard).join('')}</div>` : `<div class="empty"><p><b>No businesses listed ${esc(where)} yet.</b></p><p class="muted">Be the first to add one and help customers find trusted businesses.</p><a class="btn btn-green" href="/businesses/new">Add a business →</a></div>`}
    ${placeChips(places, kind, place)}
    <p class="center" style="margin-top:24px"><a class="btn btn-outline" href="/search?q=${encodeURIComponent(place)}">Search businesses in ${esc(place)} →</a></p>
  </div></section>` });
}

// ---------- SEARCH ----------
function searchPage({ user, q, category, results, totalResults = results.length, page = 1, pages = 1, mode, msg, places, minRating = 0, verifiedOnly = false, minReviews = 0, sort = 'default' }) {
  const chips = [''].concat(CATEGORIES).map(c =>
    `<a class="chip ${c === category ? 'chip-on' : ''}" href="/search?q=${encodeURIComponent(q || '')}${c ? '&category=' + encodeURIComponent(c) : ''}${minRating ? '&min_rating=' + minRating : ''}${verifiedOnly ? '&verified=1' : ''}${minReviews ? '&min_reviews=' + minReviews : ''}">${esc(c || 'All')}</a>`).join('');
  const catPart = category ? `${category} businesses` : 'African businesses';
  const seo = q ? {
    title: `Search results for “${q}” — The Legit Rank`,
    desc: `Businesses matching “${q}” on The Legit Rank. Read buyer reviews and ratings before you pay.`,
    path: `/search?q=${encodeURIComponent(q)}${category ? '&category=' + encodeURIComponent(category) : ''}`,
    noindex: true,
  } : {
    title: `${catPart[0].toUpperCase() + catPart.slice(1)} — reviews and ratings — The Legit Rank`,
    desc: `Browse ${category ? category.toLowerCase() + ' businesses' : 'businesses'} reviewed by real buyers across Africa. ${results.length} listings with ratings, reviews and verified seller badges.`,
    path: category ? `/search?category=${encodeURIComponent(category)}` : '/search',
    jsonLd: [SEO.breadcrumbLd(category
      ? [{ name: 'Home', path: '/' }, { name: 'Browse', path: '/search' }, { name: category, path: `/search?category=${encodeURIComponent(category)}` }]
      : [{ name: 'Home', path: '/' }, { name: 'Browse', path: '/search' }])],
  };
  return layout({ title: (q ? `${q} — ` : '') + 'Search — The Legit Rank', user, seo, content: `
  <section class="page-head">
    <div class="wrap">
      <h1 class="sec">${q ? `${t('search.results')}: “${esc(q)}”` : t('nav.browse')}</h1>
      <form class="search-inline" action="/search" method="get">
        <input type="search" name="q" value="${esc(q)}" placeholder="${esc(tRaw('home.searchLabel'))}…" aria-label="Search business">
        <input type="hidden" name="category" value="${esc(category || '')}">
        <button class="btn btn-green" type="submit">${t('common.search')}</button>
      </form>
      <form class="search-filters" action="/search" method="get" aria-label="Filter businesses">
        <input type="hidden" name="q" value="${esc(q)}"><input type="hidden" name="category" value="${esc(category || '')}">
        <label>Minimum rating <select name="min_rating"><option value="0">Any rating</option>${[3,4,4.5,5].map(n => `<option value="${n}" ${Number(minRating) === n ? 'selected' : ''}>${n}+ stars</option>`).join('')}</select></label>
        <label>Minimum reviews <select name="min_reviews"><option value="0">Any count</option>${[1,5,10,25,50].map(n => `<option value="${n}" ${Number(minReviews) === n ? 'selected' : ''}>${n}+ reviews</option>`).join('')}</select></label>
        <label class="filter-check"><input type="checkbox" name="verified" value="1" ${verifiedOnly ? 'checked' : ''}> Verified businesses</label>
        <label>Sort by <select name="sort"><option value="default" ${sort === 'default' ? 'selected' : ''}>Recommended</option><option value="reviewed" ${sort === 'reviewed' ? 'selected' : ''}>Most reviewed</option><option value="rated" ${sort === 'rated' ? 'selected' : ''}>Top rated</option><option value="newest" ${sort === 'newest' ? 'selected' : ''}>Newest</option></select></label>
        <button class="btn btn-outline" type="submit">Apply filters</button>
        <a class="filter-clear" href="/search${q ? '?q=' + encodeURIComponent(q) : ''}${category ? (q ? '&' : '?') + 'category=' + encodeURIComponent(category) : ''}">Clear</a>
      </form>
      <div class="chips">${chips}</div>
      ${placeChips(places)}
    </div>
  </section>
  ${flash(msg || '')}
  <section class="pad-sm">
    <div class="wrap">
      ${mode === 'fuzzy' && results.length
        ? `<p class="muted small">${t('search.fuzzyNote')}</p>`
        : ''}
      ${totalResults ? `<p class="muted small">Showing ${((page - 1) * 12) + 1}–${Math.min(page * 12, totalResults)} of ${totalResults} businesses</p>` : ''}
      ${results.length
        ? `<div class="biz-list">${results.map(bizCard).join('')}</div>
           ${pages > 1 ? `<nav class="pagination" aria-label="Search result pages">${page > 1 ? `<a class="btn btn-outline" href="${'/search?' + new URLSearchParams({ q: q || '', category: category || '', min_rating: String(minRating || 0), min_reviews: String(minReviews || 0), verified: verifiedOnly ? '1' : '', sort, page: String(page - 1) }).toString()}">← Previous</a>` : ''}<span class="muted">Page ${page} of ${pages}</span>${page < pages ? `<a class="btn btn-outline" href="${'/search?' + new URLSearchParams({ q: q || '', category: category || '', min_rating: String(minRating || 0), min_reviews: String(minReviews || 0), verified: verifiedOnly ? '1' : '', sort, page: String(page + 1) }).toString()}">Next →</a>` : ''}</nav>` : ''}`
        : `<div class="empty">
             <p><b>${t('search.none')}</b></p>
             <p class="muted">${t('search.noneHint')}</p>
             <p><a class="btn btn-green" href="/businesses/new?name=${encodeURIComponent(q || '')}">${t('search.addPrompt')} →</a></p>
           </div>`}
    </div>
  </section>` });
}

// ---------- BUSINESS PROFILE ----------
function reviewItem(r, isOwner, user) {
  return `
  <article class="review-card">
    <div class="review-head">
      <div class="avatar">${esc((r.author_name || 'A').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase())}</div>
      <div class="who"><b>${esc(r.author_name)}</b><span><a class="rev-link" href="/review/${r.id}" title="Permalink to this review">${new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</a>${r.updated_at ? ' · ' + t('biz.updated') : ''}</span></div>
      ${r.verified_purchase ? `<span class="vp-chip">✓ ${t('biz.vp')}</span>` : ''}
      ${r.author_review_count >= 5 ? `<span class="ach-chip ach-top" title="${t('ach.topHint')}">★ ${t('ach.top')}</span>` : ''}
      ${r.author_vp_count > 0 && !r.verified_purchase ? `<span class="ach-chip ach-vb">✓ ${t('ach.vb')}</span>` : ''}
      <span class="stars-a push">${stars(r.rating)}</span>
    </div>
    ${r.title ? `<h4>${esc(r.title)}</h4>` : ''}
    ${r.photo_path ? `<a href="/photo/${r.id}" target="_blank"><img class="rev-photo" src="/photo/${r.id}" alt="review photo" loading="lazy"></a>` : ''}
    <p>${esc(r.body)}</p>
    ${r.edit_count ? `
    <details class="edit-history">
      <summary>${t('biz.editHistory')} · ${r.edit_count}</summary>
      ${(r.history || []).map(h => `
      <div class="history-entry">
        <div class="history-meta muted">${t('biz.prevVersion')} — ${new Date(h.edited_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} ${stars(h.rating)}</div>
        ${h.title ? `<div><b>${esc(h.title)}</b></div>` : ''}
        <p>${esc(h.body)}</p>
      </div>`).join('')}
    </details>` : ''}
    <form class="helpful-form" method="post" action="/review/${r.id}/helpful"><button class="btn btn-small" type="submit" ${user && user.id === r.user_id ? 'disabled title="You cannot vote on your own review"' : ''}>${r.helpful_by_me ? '✓ Helpful' : '👍 Helpful'} · ${r.helpful_count || 0}</button></form>
    ${r.response_text ? `
      <div class="resp-block">
        <b>↩ ${t('biz.response')}</b>
        <p>${esc(r.response_text)}</p>
      </div>` : ''}
  </article>`;
}

// Roadmap #21 — chip size scales from the top keyword down, 0.78rem to 1.25rem.
function kwChipSize(count, max) {
  const scale = max > 1 ? (count - 1) / (max - 1) : 0;
  return (0.78 + Math.max(0, Math.min(1, scale)) * 0.47).toFixed(2);
}

function businessPage({ user, b, reviews, dist, page, pages, myRev, alreadyReviewed, msg, canEdit, tags, kw, invites, following }) {
  const total = b.review_count;
  const bars = [5,4,3,2,1].map(n => `
    <div class="dist-row">
      <span class="dist-l">${n} ★</span>
      <div class="dist-bar"><span style="width:${total ? Math.round(dist[n] / total * 100) : 0}%"></span></div>
      <span class="dist-n">${dist[n]}</span>
    </div>`).join('');

  const cta = user
    ? (alreadyReviewed
        ? `<a class="btn btn-green" href="/business/${esc(b.slug)}/review">${t('biz.editReview')} →</a>`
        : `<a class="btn btn-green" href="/business/${esc(b.slug)}/review">${t('biz.writeReview')} →</a>`)
    : `<a class="btn btn-green" href="/business/${esc(b.slug)}/review">${t('biz.writeReview')} →</a>`;

  // Roadmap #24 — follow a business: plain form POST, toggles follow state.
  const followCta = user
    ? `<form class="follow-form" method="post" action="/business/${esc(b.slug)}/follow"><button class="btn-mini ${following ? '' : 'btn-mini-g'}" type="submit">${following ? t('biz.following') : '+ ' + t('biz.follow')}</button></form>`
    : `<a class="btn-mini" href="/login?next=${encodeURIComponent('/business/' + b.slug)}">${t('biz.follow')}</a>`;

  const ownerBar = b.owner_user_id
    ? ''
    : `<a class="claim-link" href="/claim/${esc(b.slug)}">${t('biz.claim')}</a> <a class="claim-link" href="/report?type=scam&biz=${esc(b.slug)}">${t('biz.report')}</a>`;

  // Roadmap #22 — share buttons. Plain <a> links only: no JS, so the page's
  // strict CSP is untouched; the prefilled message carries the canonical URL.
  const shareUrl = SEO.abs(`/business/${b.slug}`);
  const shareMsg = `${b.name} — real buyer reviews on The Legit Rank`;
  const shareRow = `
      <div class="share-row">
        <span class="sent-head muted">${t('biz.share')}:</span>
        <a class="share-btn wa" href="https://wa.me/?text=${encodeURIComponent(shareMsg + ' ' + shareUrl)}" target="_blank" rel="noopener">WhatsApp</a>
        <a class="share-btn x" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(shareMsg)}&amp;url=${encodeURIComponent(shareUrl)}" target="_blank" rel="noopener">X</a>
        <a class="share-btn fb" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}" target="_blank" rel="noopener">Facebook</a>
      </div>`;

  // Roadmap #23 — invite friends to review this business. The /invite/<slug>
  // link logs the visit and lands the friend on the review CTA. Plain <a>
  // links only, so the strict CSP stays untouched; the bare URL is shown
  // too so it can be copied into any chat.
  const inviteUrl = SEO.abs(`/invite/${b.slug}`);
  const inviteMsg = `Help buyers shop safe — review ${b.name} on The Legit Rank`;
  const inviteRow = `
      <div class="invite-row">
        <span class="sent-head muted">${t('biz.invite')}:</span>
        <a class="share-btn wa" href="https://wa.me/?text=${encodeURIComponent(inviteMsg + ' ' + inviteUrl)}" target="_blank" rel="noopener">WhatsApp</a>
        <a class="share-btn x" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(inviteMsg)}&amp;url=${encodeURIComponent(inviteUrl)}" target="_blank" rel="noopener">X</a>
        <span class="invite-link">${inviteUrl}</span>
        ${invites ? `<span class="invite-n muted">${t('biz.inviteOpened')}: ${invites}</span>` : ''}
      </div>`;

  // Roadmap #25 — earned milestone chips plus a nudge toward the next one.
  const msEarned = MILESTONES.filter(ms => total >= ms.n);
  const msNext = MILESTONES.find(ms => total < ms.n);
  const milestoneRow = (msEarned.length || msNext) ? `
      <div class="milestone-row">
        ${msEarned.map(ms => `<span class="ms-chip${ms.gold ? ' gold' : ''}">${t(ms.key)}</span>`).join('')}
        ${msNext ? `<span class="ms-next muted">${msNext.n - total} ${t('ms.toNext')}</span>` : ''}
      </div>` : '';

  const seo = {
    title: `${b.name} reviews — ${b.city}, ${b.country}`,
    desc: b.review_count
      ? `${b.name} in ${b.city}, ${b.country} is rated ${b.avg_rating} out of 5 from ${b.review_count} buyer review${b.review_count === 1 ? '' : 's'}. Read real experiences before you pay.`
      : (b.description || `${b.name} — ${b.category} in ${b.city}, ${b.country}. Be the first to review them on The Legit Rank.`),
    path: `/business/${b.slug}`,
    image: b.logo_path ? `/logo/${b.id}` : null,
    type: 'business.business',
    modified: (b.updated_at || b.created_at || '').slice(0, 10) || undefined,
    jsonLd: [
      SEO.businessLd(b, reviews),
      SEO.breadcrumbLd([
        { name: 'Home', path: '/' },
        { name: 'Browse', path: '/search' },
        { name: b.category || 'Business', path: `/search?category=${encodeURIComponent(b.category || '')}` },
        { name: b.name, path: `/business/${b.slug}` },
      ]),
    ],
  };
  return layout({ title: `${b.name} — Reviews — The Legit Rank`, user, seo, content: `
  ${flash(msg || '')}
  <section class="biz-hero">
    <div class="wrap bh-grid">
      <div class="bh-id">
        <div class="biz-avatar big">${b.logo_path ? `<img src="/logo/${b.id}" alt="${esc(b.name)}">` : esc(b.name.slice(0, 2).toUpperCase())}</div>
        <div class="bh-text">
          <h1>${esc(b.name)}</h1>
          <p class="muted bh-meta">${esc(b.category)} · ${esc(b.city)}, ${esc(b.country)}</p>
          <p class="bh-badges">${b.verified
            ? `<span class="v-chip big" title="${esc(tRaw('biz.verifiedNote'))}">✓ ${t('biz.verified')}</span>`
            : `<span class="nv-chip">${t('biz.notVerified')}</span>`}</p>
          ${b.description ? `<p class="biz-desc">${esc(b.description)}</p>` : ''}
          ${(b.website || b.phone) ? `
            <p class="biz-meta muted">
              ${b.website ? `<a href="${esc(b.website)}" rel="nofollow noopener" target="_blank" title="${esc(b.website)}">${esc(siteLabel(b.website))}</a>` : ''}
              ${b.website && b.phone ? ' · ' : ''}
              ${b.phone ? esc(b.phone) : ''}
            </p>` : ''}
        </div>
      </div>
      <aside class="bh-card">
        ${b.avg_rating
          ? `<div class="bh-score"><b>${b.avg_rating}</b><div><span class="stars-a big">${stars(b.avg_rating)}</span><small>${total} ${revWord(total)}</small></div></div>`
          : `<div class="bh-score none"><div><b class="bh-first">${t('biz.noReviews')}</b></div></div>`}
        <div class="bh-actions">
          ${cta}
          ${followCta}
          ${canEdit ? `<a class="btn-mini" href="/business/${esc(b.slug)}/manage">${t('mg.manage')}</a>` : ''}
          <a class="btn-mini" href="/compare?a=${esc(b.slug)}">⇄ ${t('cmp.link')}</a>
          <details class="pop"><summary class="btn-mini">${t('biz.share')}</summary><div class="pop-body">${shareRow}${inviteRow}</div></details>
          ${ownerBar ? `<details class="pop"><summary class="btn-mini" aria-label="More">⋯</summary><div class="pop-body pop-links">${ownerBar}</div></details>` : ''}
        </div>
      </aside>
    </div>
    ${((tags && tags.length) || (kw && kw.length) || milestoneRow) ? `
    <div class="wrap bh-facts">
      ${(tags && tags.length) ? `<div class="sent-tags">${tags.map(tg => `<span class="sent-tag${tg.key === 'scam' ? ' warn' : ''}">${tg.key === 'scam' ? '⚠' : '✓'} ${t('tag.' + tg.key)} · ${tg.count}</span>`).join('')}</div>` : ''}
      ${(kw && kw.length) ? `<div class="kw-cloud"><span class="sent-head muted">${t('biz.kwHead')}:</span>${kw.map(k => `<a class="kw-chip" href="/search?q=${encodeURIComponent(k.word)}" style="font-size:${kwChipSize(k.count, kw[0].count)}rem">${esc(k.word)} <b>${k.count}</b></a>`).join('')}</div>` : ''}
      ${milestoneRow}
    </div>` : ''}
  </section>

  <section class="feedback-band">
    <div class="wrap fb-grid">
      <div class="fb-prompt">
        <h3>${t('fb.title')}</h3>
        <p>${t('fb.sub')}</p>
        <div class="fb-stars" data-url="/business/${esc(b.slug)}/review" role="group" aria-label="${esc(tRaw('fb.tap'))}">
          <button class="fstar" type="button" aria-label="1 star">★</button>
          <button class="fstar" type="button" aria-label="2 stars">★</button>
          <button class="fstar" type="button" aria-label="3 stars">★</button>
          <button class="fstar" type="button" aria-label="4 stars">★</button>
          <button class="fstar" type="button" aria-label="5 stars">★</button>
        </div>
        <a class="btn btn-green" href="${user ? `/business/${esc(b.slug)}/review` : `/business/${esc(b.slug)}/review`}">${t('biz.writeReview')} →</a>
      </div>
      <div class="fb-stat">
        ${total
          ? `<b>${Math.round((dist[4] + dist[5]) / total * 100)}%</b><span>${t('fb.recommend')}</span>`
          : `<b>–</b><span>${t('fb.noFeedback')}</span>`}
      </div>
    </div>
  </section>

  ${flash(msg || '')}
  <section class="pad-sm">
    <div class="wrap biz-cols">
      <aside class="biz-side">
        <h3>${t('biz.distribution')}</h3>
        ${bars}
      </aside>
      <div class="biz-main">
        <h3>${t('biz.reviews')}</h3>
        ${reviews.length ? reviews.map(r => reviewItem(r, false, user)).join('')
          : `<div class="empty"><p class="muted">${t('biz.beFirst')}</p></div>`}
        ${pages > 1 ? `
          <div class="pager">
            ${page > 1 ? `<a href="/business/${esc(b.slug)}?page=${page - 1}">← ${t('common.back')}</a>` : ''}
            <span class="muted">${page} / ${pages}</span>
            ${page < pages ? `<a href="/business/${esc(b.slug)}?page=${page + 1}">${t('common.continue')} →</a>` : ''}
          </div>` : ''}
      </div>
    </div>
  </section>` });
}

// ---------- COMPARE (roadmap #35) ----------
// Two listings side by side. Server-rendered only: the pickers are a plain GET
// form, so the strict CSP and the no-JS fallback both stay intact.
function comparePage({ user, a, b, distA, distB, options = [], missing = [], same = false }) {
  const opt = sel => `<option value="">${esc(tRaw('cmp.choose'))}</option>` + options.map(o =>
    `<option value="${esc(o.slug)}"${sel === o.slug ? ' selected' : ''}>${esc(o.name)} · ${esc(o.city)}${o.avg_rating ? ` — ${o.avg_rating}★ (${o.review_count})` : ''}</option>`).join('');

  const spread = d => `<span class="cmp-spread">${[5, 4, 3, 2, 1].map(n => `${n}★ ${d ? d[n] : 0}`).join('<br>')}</span>`;

  const headCell = (x, fallback) => x
    ? `<th scope="col" class="cmp-biz">
        <a class="biz-avatar cmp-av" href="/business/${esc(x.slug)}" aria-hidden="true" tabindex="-1">${x.logo_path ? `<img src="/logo/${x.id}" alt="">` : esc(x.name.slice(0, 2).toUpperCase())}</a>
        <a class="cmp-name" href="/business/${esc(x.slug)}">${esc(x.name)}</a>
        ${x.verified ? `<span class="v-chip">✓ ${t('biz.verified')}</span>` : `<span class="nv-chip">${t('biz.notVerified')}</span>`}
      </th>`
    : `<th scope="col" class="cmp-biz"><span class="muted small">${esc(fallback)}</span></th>`;

  const num = v => (v == null || v === '' ? null : Number(v));
  const better = (va, vb) => {
    const x = num(va), y = num(vb);
    if (x == null || y == null || x === y) return [false, false];
    return [x > y, y > x];
  };
  const cell = (inner, win) => `<td${win ? ' class="cmp-win"' : ''}>${inner}${win ? ` <span class="cmp-better">${t('cmp.better')}</span>` : ''}</td>`;
  const row = (label, fa, fb, wins = [false, false]) =>
    `<tr><th scope="row">${t(label)}</th>${cell(fa, wins[0])}${cell(fb, wins[1])}</tr>`;

  const ratingRow = (() => {
    const [wa, wb] = better(a && a.avg_rating, b && b.avg_rating);
    const fa = a ? (a.avg_rating ? `${stars(a.avg_rating)} <b>${a.avg_rating}</b> <span class="muted small">/ 5</span>` : t('cmp.none')) : '—';
    const fb = b ? (b.avg_rating ? `${stars(b.avg_rating)} <b>${b.avg_rating}</b> <span class="muted small">/ 5</span>` : t('cmp.none')) : '—';
    return row('cmp.rating', fa, fb, [wa, wb]);
  })();

  const reviewRow = (() => {
    const [wa, wb] = better(a && a.review_count, b && b.review_count);
    return row('cmp.reviews', a ? String(a.review_count) : '—', b ? String(b.review_count) : '—', [wa, wb]);
  })();

  const link = x => x ? `<a href="/business/${esc(x.slug)}">${t('cmp.profile')} →</a>` : '—';

  const seo = (a && b)
    ? {
        title: `${a.name} vs ${b.name} — side-by-side comparison — The Legit Rank`,
        desc: `${a.name} (${a.avg_rating || 'no rating'}★, ${a.review_count} reviews) compared with ${b.name} (${b.avg_rating || 'no rating'}★, ${b.review_count} reviews). Ratings, review counts, verification and contact details side by side.`,
        path: `/compare?a=${encodeURIComponent(a.slug)}&b=${encodeURIComponent(b.slug)}`,
        jsonLd: [SEO.breadcrumbLd([
          { name: 'Home', path: '/' },
          { name: 'Compare', path: '/compare' },
          { name: `${a.name} vs ${b.name}`, path: `/compare?a=${a.slug}&b=${b.slug}` },
        ])],
      }
    : { title: 'Compare businesses — The Legit Rank', desc: 'Put two businesses side by side: ratings, review counts, verification and contact details.', path: '/compare', noindex: true };

  return layout({ title: 'Compare businesses — The Legit Rank', user, seo, content: `
  <section class="page-head">
    <div class="wrap">
      <h1 class="sec">${t('cmp.h1')}</h1>
      <p class="muted">${t('cmp.sub')}</p>
      <form class="cmp-pick" method="get" action="/compare">
        <label>${t('cmp.pickA')}<select name="a">${opt(a ? a.slug : '')}</select></label>
        <label>${t('cmp.pickB')}<select name="b">${opt(b ? b.slug : '')}</select></label>
        <button class="btn btn-green" type="submit">${t('cmp.go')}</button>
        ${(a && b) ? `<a class="btn btn-outline" href="/compare?a=${encodeURIComponent(b.slug)}&amp;b=${encodeURIComponent(a.slug)}">⇄ ${t('cmp.swap')}</a>` : ''}
      </form>
      ${missing.length ? `<p class="flash">${t('cmp.missing')}</p>` : ''}
      ${same ? `<p class="flash">${t('cmp.same')}</p>` : ''}
      ${(!a || !b) && !missing.length && !same ? `<div class="empty cmp-empty"><p class="muted">${t(a || b ? 'cmp.oneMore' : 'cmp.empty')}</p></div>` : ''}
    </div>
  </section>
  ${(a && b) ? `
  <section class="pad-sm">
    <div class="wrap">
      <div class="cmp-scroll">
        <table class="cmp-table">
          <thead><tr><th scope="col"><span class="muted small">${t('cmp.criteria')}</span></th>${headCell(a, '—')}${headCell(b, '—')}</tr></thead>
          <tbody>
            ${ratingRow}
            ${reviewRow}
            ${row('cmp.verified', a.verified ? `✓ ${t('biz.verified')}` : t('biz.notVerified'), b.verified ? `✓ ${t('biz.verified')}` : t('biz.notVerified'))}
            ${row('cmp.category', esc(a.category), esc(b.category))}
            ${row('cmp.location', `${esc(a.city)}, ${esc(a.country)}`, `${esc(b.city)}, ${esc(b.country)}`)}
            ${row('cmp.spread', spread(distA), spread(distB))}
            ${row('cmp.website', a.website ? `<a href="${esc(a.website)}" rel="nofollow noopener" target="_blank" title="${esc(a.website)}">${esc(siteLabel(a.website))}</a>` : '—', b.website ? `<a href="${esc(b.website)}" rel="nofollow noopener" target="_blank" title="${esc(b.website)}">${esc(siteLabel(b.website))}</a>` : '—')}
            ${row('cmp.phone', a.phone ? esc(a.phone) : '—', b.phone ? esc(b.phone) : '—')}
            ${row('cmp.since', a.created_at ? esc(String(a.created_at).slice(0, 4)) : '—', b.created_at ? esc(String(b.created_at).slice(0, 4)) : '—')}
            <tr><th scope="row"></th><td>${link(a)}</td><td>${link(b)}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>` : ''}
  ` });
}

// ---------- REVIEW FORM ----------
function writeReviewPage({ user, popular = [] }) {
  const rows = popular.map(b => `<a class="wr-row" href="/business/${esc(b.slug)}/review">
      <span class="sg-av">${esc(b.name.slice(0, 2).toUpperCase())}</span>
      <span class="sg-tx"><b>${esc(b.name)}</b><small>${esc(b.category)} · ${esc(b.city)}, ${esc(b.country)}</small></span>
      <span class="sg-rt">${b.review_count ? '★ ' + b.avg_rating + ' (' + b.review_count + ')' : 'Be the first'}</span>
    </a>`).join('');
  return layout({
    user,
    seo: { title: 'Write a review — The Legit Rank', desc: 'Find a business and share your experience so other buyers can pay with confidence.', path: '/write-review', noindex: true },
    content: `<section class="wr-hero"><div class="wrap wr-wrap">
      <h1>${t('wr.h1')}</h1>
      <p class="wr-sub">${t('wr.sub')}</p>
      <div class="search-wrap">
        <form class="search-hero wr-search" action="/search" method="get" role="search">
          <input type="search" name="q" placeholder="${esc(tRaw('wr.placeholder'))}" aria-label="Business name" autocomplete="off" data-suggest data-to="review" role="combobox" aria-expanded="false" aria-controls="suggest" autofocus>
          <button class="btn btn-green" type="submit">${t('common.search')}</button>
        </form>
        <div class="suggest" id="suggest" role="listbox" hidden></div>
      </div>
      <p class="wr-add">${t('wr.cant')} <a href="/businesses/new">${t('wr.addIt')}</a></p>
    </div></section>
    ${rows ? `<section class="wrap wr-list"><h2>${t('wr.popular')}</h2><div class="wr-rows">${rows}</div></section>` : ''}`,
  });
}

function reviewForm({ user, b, existing, guest, err }) {
  const r = existing || { rating: 5, title: '', body: '' };
  const isEdit = !!(existing && existing.id);
  const cur = ['', '', '', '', ''].map((_, i) => `<button type="button" class="star-btn ${i + 1 <= r.rating ? 'on' : ''}" data-v="${i + 1}" aria-label="${i + 1} star">★</button>`).join('');
  const seo = {
    title: `${isEdit ? 'Update your review of' : 'Write a review for'} ${b.name} — ${b.city}`,
    desc: `Share your experience with ${b.name} in ${b.city}, ${b.country}. Real buyer reviews help people across Africa buy with confidence.`,
    path: `/business/${b.slug}/review`,
    noindex: true,
    jsonLd: [SEO.breadcrumbLd([
      { name: 'Home', path: '/' },
      { name: b.name, path: `/business/${b.slug}` },
      { name: isEdit ? 'Update review' : 'Write review', path: `/business/${b.slug}/review` },
    ])],
  };
  return layout({ title: `${isEdit ? 'Update' : 'Write'} review — ${b.name}`, user, seo, content: `
  <section class="rv-hero">
    <div class="wrap narrow">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a href="/">Home</a><span>/</span>
        <a href="/search?category=${encodeURIComponent(b.category || '')}">${esc(b.category || 'Browse')}</a><span>/</span>
        <a href="/business/${esc(b.slug)}">${esc(b.name)}</a><span>/</span>
        <b>${isEdit ? 'Update review' : 'Write review'}</b>
      </nav>
      <div class="rv-hero-top">
        <div class="biz-avatar big">${b.logo_path ? `<img src="/logo/${b.id}" alt="${esc(b.name)} logo">` : esc(b.name.slice(0, 2).toUpperCase())}</div>
        <div class="rv-hero-copy">
          <h1>${t(isEdit ? 'rev.heroEdit' : 'rev.hero')} <span class="rv-hero-name">${esc(b.name)}</span></h1>
          <p class="rv-hero-meta">${esc(b.category)} · ${esc(b.city)}, ${esc(b.country)}</p>
          ${b.review_count
            ? `<p class="rv-hero-score"><span class="stars-a">${stars(b.avg_rating)}</span> <b>${b.avg_rating}</b><span class="rv-of">/5</span> · ${b.review_count} ${t(b.review_count === 1 ? 'rev.reviewOne' : 'rev.reviewsWord')}</p>`
            : `<p class="rv-hero-score muted">${t('rev.firstReview')}</p>`}
        </div>
      </div>
    </div>
  </section>
  <section class="page-head rv-head">
    <div class="wrap narrow">
      <p class="sec-sub muted">${t('rev.rules')}</p>
      ${err ? `<div class="form-err">${err === 'taken' ? `${t('auth.emailTaken')} <a href="/login?next=${encodeURIComponent('/business/' + b.slug + '/review')}">${t('rev.acctLogin')}</a>` : err === 'short' ? t('rev.errShort') : err === 'rate' ? t('rev.errRate') : t('rev.errInvalid')}</div>` : ''}
      <form class="form" method="post" action="/business/${esc(b.slug)}/review" enctype="multipart/form-data">
        <input type="hidden" name="rating" id="ratingVal" value="${r.rating}">
        <div class="f-row"><label>${t('rev.rating')}</label><div class="stars-input">${cur}</div></div>
        <div class="f-row"><label for="rt">${t('rev.name')}</label><input id="rt" name="title" maxlength="100" value="${esc(r.title)}" placeholder="${esc(tRaw('rev.namePh'))}"></div>
        <div class="f-row"><label for="rb">${t('rev.body')}</label><textarea id="rb" name="body" rows="5" maxlength="2000" required placeholder="${esc(tRaw('rev.bodyPh'))}">${esc(r.body)}</textarea></div>
        <div class="f-row"><label for="ph">${t('rev.photo')}</label><input id="ph" name="photo" type="file" accept="image/png,image/jpeg,image/webp">
        <p class="tiny muted">${t('rev.photoHelp')}</p></div>
        <div class="f-row"><label for="rc">${t('rev.receipt')}</label><input id="rc" name="receipt" type="file" accept="image/png,image/jpeg,image/webp">
        <p class="tiny muted">${t('rev.receiptHelp')}</p></div>
${!user ? `
        <div class="rv-account">
          <h3>${t('rev.acctTitle')}</h3>
          <p class="tiny muted">${t('rev.acctSub')} <a href="/login?next=${encodeURIComponent('/business/' + b.slug + '/review')}">${t('rev.acctLogin')}</a></p>
          <div class="f-row"><label for="gn">${t('auth.name')}</label><input id="gn" name="name" required maxlength="80" autocomplete="name" value="${esc((guest || {}).name || '')}"></div>
          <div class="f-row"><label for="ge">${t('auth.email')}</label><input id="ge" name="email" type="email" required maxlength="120" autocomplete="email" value="${esc((guest || {}).email || '')}"></div>
          <div class="f-row"><label for="gp">${t('auth.password')}</label><input id="gp" name="password" type="password" required minlength="8" autocomplete="new-password"><p class="tiny muted">${t('rev.acctPw')}</p></div>
        </div>` : ''}
        <div class="f-actions"><button class="btn btn-green" type="submit">${t('rev.submit')} →</button>
        <a class="btn btn-ghost" href="/business/${esc(b.slug)}">${t('common.cancel')}</a></div>
      </form>
    </div>
  </section>` });
}

// ---------- AUTH ----------
function loginPage({ next, err, google, msg }) {
  const googleMsg = msg === 'googleFail' ? '<div class="form-err">Google sign-in could not be completed. Please try again.</div>'
    : msg === 'googleOff' ? '<div class="form-err">Google sign-in is not configured yet.</div>'
    : msg === 'googleSuspended' ? '<div class="form-err">This account is suspended.</div>' : '';
  return layout({ title: 'Log in — The Legit Rank', user: null, seo: { desc: 'Log in to The Legit Rank to write reviews, manage your business and track replies.', path: '/login', noindex: true }, content: `
  <section class="auth-hero">
    <div class="wrap narrow">
      <span class="badge-lg"><svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z" fill="#00c07a"/><path d="M8.6 12.2l2.2 2.2 4.6-4.6" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      <h1>${t('auth.loginTitle')}</h1>
      <p class="sub">${t('auth.loginSub')}</p>
      <ul class="trust"><li>✓ ${t('auth.trust1')}</li><li>✓ ${t('auth.trust2')}</li><li>✓ ${t('auth.trust3')}</li></ul>
    </div>
  </section>
  <section class="auth-body">
    <div class="wrap narrow">
      <form class="form auth-card" method="post" action="/login">
        <input type="hidden" name="next" value="${esc(next || '')}">
        ${googleMsg}
        ${err === 'suspended' ? `<div class="form-err">${t('auth.suspended')}</div>` : err ? `<div class="form-err">${t('auth.badlogin')}</div>` : ''}
        ${google ? `<a class="btn-google" href="/auth/google${next ? `?next=${encodeURIComponent(next)}` : ''}">
          <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.2 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9.1h12.4c-.5 2.9-2.1 5.3-4.6 7l7.1 5.5c4.1-3.8 6.5-9.4 6.5-16z"/><path fill="#FBBC05" d="M10.4 28.7A14.5 14.5 0 0 1 9.6 24c0-1.6.3-3.2.8-4.7l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.5l-7.1-5.5c-2 1.3-4.5 2.1-8.1 2.1-6.3 0-11.7-3.7-13.6-8.8l-7.8 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
          Continue with Google
        </a>
        <div class="auth-or"><span>${t('auth.or')}</span></div>` : ''}
        <div class="f-row"><label for="em">${t('auth.email')}</label><div class="f-ico"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/></svg><input id="em" name="email" type="email" required autocomplete="email" placeholder="you@example.com"></div></div>
        <div class="f-row"><label for="pw">${t('auth.password')}</label><div class="f-ico"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><input id="pw" name="password" type="password" required autocomplete="current-password" placeholder="••••••••"></div></div>
        <button class="btn btn-green w100" type="submit">${t('auth.enter')} →</button>
      </form>
      <p class="center muted small auth-alt"><a href="/signup${next ? `?next=${encodeURIComponent(next)}` : ''}">${t('auth.noAccount')}</a></p>
    </div>
  </section>` });
}

function signupPage({ err, values, next, google }) {
  const v = values || {};
  const nx = next && next.startsWith('/') && !next.startsWith('//') ? next : '';
  const errBox = err === 'taken' ? `<div class="form-err">${t('auth.emailTaken')}</div>` :
                 err ? '<div class="form-err">Please fill in all fields. Password must be at least 8 characters.</div>' : '';
  return layout({ title: 'Sign up — The Legit Rank', user: null, seo: { desc: 'Create a free account on The Legit Rank to review businesses and build trust across Africa.', path: '/signup', noindex: true }, content: `
  <section class="auth-hero">
    <div class="wrap narrow">
      <span class="badge-lg"><svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z" fill="#00c07a"/><path d="M8.6 12.2l2.2 2.2 4.6-4.6" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      <h1>${t('auth.signupTitle')}</h1>
      <p class="sub">${t('auth.signupSub')}</p>
      <ul class="trust"><li>✓ ${t('auth.trust1')}</li><li>✓ ${t('auth.trust2')}</li><li>✓ ${t('auth.trust3')}</li></ul>
    </div>
  </section>
  <section class="auth-body">
    <div class="wrap narrow">
      <form class="form auth-card" method="post" action="/signup">
        <input type="hidden" name="next" value="${esc(nx)}">
        ${errBox}
        ${google ? `<a class="btn-google" href="/auth/google${nx ? `?next=${encodeURIComponent(next)}` : ''}">
          <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.2 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9.1h12.4c-.5 2.9-2.1 5.3-4.6 7l7.1 5.5c4.1-3.8 6.5-9.4 6.5-16z"/><path fill="#FBBC05" d="M10.4 28.7A14.5 14.5 0 0 1 9.6 24c0-1.6.3-3.2.8-4.7l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.5l-7.1-5.5c-2 1.3-4.5 2.1-8.1 2.1-6.3 0-11.7-3.7-13.6-8.8l-7.8 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
          Continue with Google
        </a>
        <div class="auth-or"><span>${t('auth.or')}</span></div>` : ''}
        <div class="f-row"><label for="nm">${t('auth.name')}</label><div class="f-ico"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/></svg><input id="nm" name="name" required maxlength="80" value="${esc(v.name || '')}" placeholder="Your full name"></div></div>
        <div class="f-row"><label for="em">${t('auth.email')}</label><div class="f-ico"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/></svg><input id="em" name="email" type="email" required maxlength="120" value="${esc(v.email || '')}" placeholder="you@example.com"></div></div>
        <div class="f-row"><label for="pw">${t('auth.password')}</label><div class="f-ico"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><input id="pw" name="password" type="password" required minlength="8" autocomplete="new-password" placeholder="At least 8 characters"></div></div>
        <button class="btn btn-green w100 auth-submit" type="submit">${t('auth.create')} →</button>
      </form>
      <p class="center muted small auth-alt"><a href="/login${nx ? `?next=${encodeURIComponent(nx)}` : ''}">${t('auth.haveAccount')}</a></p>
    </div>
  </section>` });
}

// ---------- ADD BUSINESS ----------
function addBizPage({ user, err, values, added, dups }) {
  const v = values || {};
  const dupBox = (err === 'dup' && (dups || []).length) ? `
    <div class="dup-box">
      <b>${t('add.dupTitle')}</b>
      <ul>${dups.map(d => `<li><a href="/business/${esc(d.slug)}">${esc(d.name)}</a> — ${esc(d.city)}</li>`).join('')}</ul>
      <label class="confirm-row"><input type="checkbox" name="confirm_dup"> ${t('add.dupConfirm')}</label>
    </div>` : '';
  const errBox = err === 'exists' ? `<div class="form-err">${t('add.exists')}</div>` :
                 err === 'invalid' ? `<div class="form-err">Please fill in all required fields.</div>` :
                 err === 'dup' ? `<div class="form-err">${t('add.dupWarn')}</div>` : '';
  const catOpts = CATEGORIES.map(c => `<option ${v.category === c ? 'selected' : ''}>${c}</option>`).join('');
  const ctyOpts = COUNTRIES.map(c => `<option ${v.country === c ? 'selected' : ''}>${c}</option>`).join('');
  return layout({ title: 'Add a business — The Legit Rank', user, seo: { desc: 'Add an African business to The Legit Rank so buyers can review and rate it.', path: '/businesses/new', noindex: true }, content: `
  <section class="page-head"><div class="wrap narrow">
    <h1 class="sec">${t('add.title')}</h1>
    <p class="sec-sub muted">${t('add.sub')}</p>
    <ol class="stepper" id="stepBar" aria-label="Progress">
      <li class="on">1. ${t('add.step1')}</li><li>2. ${t('add.step2')}</li><li>3. ${t('add.step3')}</li>
    </ol>
    <form class="form step-form" id="addBizForm" method="post" action="/businesses/new" enctype="multipart/form-data" data-start="${err === 'dup' ? 3 : 1}">
      ${errBox}
      <fieldset class="step" data-step="1">
        <div class="f-row"><label for="bn">${t('add.name')}</label><input id="bn" name="name" required maxlength="100" value="${esc(v.name || added || '')}"></div>
        <div class="f-row"><label for="bc">${t('add.category')}</label><select id="bc" name="category">${catOpts}</select></div>
        <div class="f2">
          <div class="f-row"><label for="bci">${t('add.city')}</label><input id="bci" name="city" required maxlength="60" value="${esc(v.city || '')}"></div>
          <div class="f-row"><label for="bco">${t('add.country')}</label><select id="bco" name="country">${ctyOpts}</select></div>
        </div>
      </fieldset>
      <fieldset class="step" data-step="2">
        <div class="f-row"><label for="bd">${t('add.desc')}</label><textarea id="bd" name="description" rows="3" maxlength="500" placeholder="${esc(tRaw('add.descPh'))}">${esc(v.description || '')}</textarea></div>
        <div class="f2">
          <div class="f-row"><label for="bw">${t('add.website')}</label><input id="bw" name="website" maxlength="200" value="${esc(v.website || '')}" placeholder="https://…"></div>
          <div class="f-row"><label for="bp">${t('add.phone')}</label><input id="bp" name="phone" maxlength="30" value="${esc(v.phone || '')}"></div>
        </div>
        <div class="f-row"><label for="bl">${t('add.logo')}</label><input id="bl" name="logo" type="file" accept="image/png,image/jpeg,image/webp">
        <p class="tiny muted">${t('add.logoHelp')}</p></div>
      </fieldset>
      <fieldset class="step" data-step="3">
        <h2 class="dash-h">${t('add.summary')}</h2>
        <dl class="summary" id="addSummary"></dl>
        ${dupBox}
        <label class="confirm-row"><input type="checkbox" name="is_owner" ${v.is_owner === 'on' ? 'checked' : ''}> ${t('add.isOwner')}</label>
        <p class="tiny muted">${t('add.isOwnerHelp')}</p>
      </fieldset>
      <div class="step-nav">
        <button type="button" class="btn btn-ghost js-only" data-back>← ${t('add.back')}</button>
        <button type="button" class="btn btn-green js-only" data-next>${t('add.next')} →</button>
        <button class="btn btn-green" type="submit" data-submit>${t('add.submit')} →</button>
      </div>
    </form>
  </div></section>` });
}

// ---------- CLAIM ----------
function claimPage({ user, b, err }) {
  return layout({ title: `Claim ${b.name} — The Legit Rank`, user, seo: { desc: `Claim ${b.name} on The Legit Rank to reply to reviews and manage your listing.`, path: `/claim/${b.slug}`, noindex: true }, content: `
  <section class="page-head"><div class="wrap narrow">
    <h1 class="sec">${t('claim.title')}</h1>
    <p class="sec-sub muted">${esc(b.name)} — ${esc(b.city)}, ${esc(b.country)}</p>
    <p class="sec-sub muted">${t('claim.sub')}</p>
    <form class="form" method="post" action="/claim/${esc(b.slug)}" enctype="multipart/form-data">
      ${err === 'invalid' ? `<div class="form-err">Please fill in all required fields, including the registration number.</div>` : ''}
      <div class="f-row"><label for="cd">${t('claim.details')}</label><textarea id="cd" name="details" rows="4" required maxlength="1000" placeholder="${esc(tRaw('claim.detailsPh'))}"></textarea></div>
      <div class="f-row"><label for="cr">Registration number</label><input id="cr" name="registration_number" required minlength="3" maxlength="60" placeholder="e.g. TRL/2021/04567"></div>
      <div class="f-row"><label for="cc">${t('claim.contact')}</label><input id="cc" name="contact" required maxlength="120" placeholder="${esc(tRaw('claim.contactPh'))}"></div>
      <div class="f-row"><label for="cp">Photo of the registration certificate (optional)</label><input id="cp" name="proof" type="file" accept="image/png,image/jpeg,image/webp">
        <p class="tiny muted">Seen only by our reviewers, never shown on your public page. PNG, JPG or WebP up to 2.5 MB.</p></div>
      <button class="btn btn-green w100" type="submit">${t('claim.submit')} →</button>
    </form>
  </div></section>` });
}

// ---------- DASHBOARD ----------
function dashboard({ user, reviews, owned, pendingV, hidden, appeals, responseNeeded = [], ach = { reviewCount: 0, vpCount: 0, topReviewer: false, verifiedBuyer: false }, followAlerts = [], tab = 'overview', msg }) {
  const initials = esc((user.name || 'A').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase());
  const since = new Date(user.created_at).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  const verifiedCount = owned.filter(b => b.verified).length;

  const bizRows = owned.map(b => {
    const pv = pendingV[b.id];
    return `
    <div class="card row-card">
      <div>
        <b><a href="/business/${esc(b.slug)}">${esc(b.name)}</a></b>
        <p class="muted small">${esc(b.category)} · ${esc(b.city)} ·
          ${b.verified ? `<span class="v-chip">✓ ${t('dash.verified')}</span>`
            : pv ? `<span class="p-chip">${t('dash.pendingVerify')}</span>`
            : `<span class="nv-chip">${t('biz.notVerified')}</span>`}
          ${!b.owner_user_id ? `<span class="p-chip">${t('dash.unclaimed')}</span>` : ''}
        </p>
      </div>
      <div class="row-actions">
        ${!b.verified && !pv ? `<a class="btn-mini btn-mini-g" href="/business/${esc(b.slug)}/verify">${t('dash.applyVerify')}</a>` : ''}
        ${(b.owner_user_id === user.id || b.created_by === user.id || user.role === 'admin')
          ? `<a class="btn-mini" href="/business/${esc(b.slug)}/manage">${t('dash.manage')}</a>`
          : ''}
        ${!b.owner_user_id
          ? `<a class="btn-mini btn-mini-g" href="/claim/${esc(b.slug)}">${t('dash.claim')}</a>`
          : ''}
      </div>
    </div>`;
  }).join('');

  const revRows = reviews.map(r => `
    <div class="card row-card col">
      <div class="rev-me-top">
        <b><a href="/business/${esc(r.biz_slug)}">${esc(r.biz_name)}</a></b>
        <span class="stars-a">${stars(r.rating)}</span>
        <span class="muted small">${new Date(r.created_at).toLocaleDateString('en-GB')}</span>
      </div>
      ${r.title ? `<h4 class="rev-me-title">${esc(r.title)}</h4>` : ''}
      <p class="small muted">${esc((r.body || '').slice(0, 140))}</p>
      <div class="row-actions self-start">
        <a class="btn-mini" href="/business/${esc(r.biz_slug)}/review">${t('dash.edit')} →</a>
        <a class="btn-mini" href="/review/${r.id}/delete">${t('dash.delete')}</a>
      </div>
    </div>`).join('');

  const tabs = [
    ['overview', t('dash.tabOverview'), responseNeeded.length + followAlerts.length],
    ['reviews', t('dash.tabReviews'), reviews.length],
    ['businesses', t('dash.tabBiz'), owned.length],
    ['settings', t('dash.tabSettings'), 0],
  ];
  const cur = tabs.some(x => x[0] === tab) ? tab : 'overview';
  const tabNav = `<nav class="dash-tabs" aria-label="Account sections">${tabs.map(([id, label, n]) =>
    `<a class="dash-tab ${id === cur ? 'on' : ''}" ${id === cur ? 'aria-current="page"' : ''} href="/dashboard?tab=${id}">${label}${n ? ` <span class="dash-badge">${n}</span>` : ''}</a>`).join('')}</nav>`;

  const hiddenHtml = hidden.length ? `
    <h2 class="dash-h">${t('dash.hiddenTitle')}</h2>
    ${hidden.map(r => {
      const ap = appeals[r.id];
      return `
      <div class="card row-card col">
        <div class="rev-me-top">
          <b><a href="/business/${esc(r.biz_slug)}">${esc(r.biz_name)}</a></b>
          <span class="stars-a">${stars(r.rating)}</span>
          <span class="p-chip">${t('dash.hiddenChip')}</span>
        </div>
        <p class="small muted">${esc((r.body || '').slice(0, 140))}</p>
        ${r.hidden_reason ? `<p class="small muted">${t('dash.hiddenReason')}: ${esc(r.hidden_reason)}</p>` : ''}
        ${ap ? `<span class="nv-chip">${t('dash.appealState')}: ${esc(ap.status)}</span>`
             : `<form method="post" action="/appeal/${r.id}" class="form resp-form">
                  <textarea name="reason" rows="2" required maxlength="500" placeholder="${esc(tRaw('dash.appealPh'))}"></textarea>
                  <button class="btn-mini btn-mini-g" type="submit">${t('dash.appeal')} →</button>
                </form>`}
      </div>`;
    }).join('')}` : '';

  const needsHtml = responseNeeded.length ? `
    <section class="card col" role="status" aria-live="polite">
      <h2 class="dash-h">${t('dash.needsResponse')} (${responseNeeded.length})</h2>
      ${responseNeeded.map(r => `<div class="row-card">
        <div><b>${esc(r.biz_name)}</b> · <span class="stars-a">${stars(r.rating)}</span>
          <p class="small muted">${esc(r.title || (r.body || '').slice(0, 120))}</p></div>
        <a class="btn-mini btn-mini-g" href="/business/${esc(r.biz_slug)}/manage">${t('dash.respondNow')} →</a>
      </div>`).join('')}
    </section>` : '';
  const followHtml = followAlerts.length ? `
    <section class="card col" role="status" aria-live="polite">
      <h2 class="dash-h">${t('dash.followAlerts')}</h2>
      ${followAlerts.map(f => `
      <div class="row-card">
        <div><b><a href="/business/${esc(f.slug)}">${esc(f.name)}</a></b> · ${esc(f.city)}
          <p class="small muted">${f.new_count} ${t('dash.newReviews')}</p></div>
        <a class="btn-mini btn-mini-g" href="/business/${esc(f.slug)}">${t('dash.readNow')} →</a>
      </div>`).join('')}
    </section>` : '';

  const panes = {
    overview: `
    <div class="dash-quick">
      <a class="card quick-card" href="/search"><b>${t('dash.qFind')}</b><span class="muted small">${t('dash.qFindSub')}</span></a>
      <a class="card quick-card" href="/businesses/new"><b>${t('dash.addBiz')}</b><span class="muted small">${t('dash.qAddSub')}</span></a>
      <a class="card quick-card" href="/blog"><b>${t('dash.qBlog')}</b><span class="muted small">${t('dash.qBlogSub')}</span></a>
    </div>
    ${needsHtml}${followHtml}
    ${(!needsHtml && !followHtml) ? `<div class="empty"><p class="muted">${t('dash.caughtUp')}</p></div>` : ''}`,
    reviews: `
    <h2 class="dash-h">${t('dash.myReviews')}</h2>
    ${reviews.length ? revRows : `<div class="empty"><p class="muted">${t('dash.noReviews')}</p><a class="btn-mini btn-mini-g" href="/search">${t('nav.browse')} →</a></div>`}
    ${hiddenHtml}`,
    businesses: `
    <h2 class="dash-h">${t('dash.myBusinesses')}</h2>
    ${owned.length ? bizRows : `<div class="empty"><p class="muted">${t('dash.noBusinesses')}</p></div>`}
    <p><a class="btn-mini btn-mini-g" href="/businesses/new">${t('dash.addBiz')} →</a></p>`,
    settings: `
    <h2 class="dash-h">${t('dash.settings')}</h2>
    <div class="settings-grid">
      <form method="post" action="/settings/profile" class="card form form-compact">
        <div class="f-row"><label for="dn">${t('dash.displayName')}</label><input id="dn" name="name" required maxlength="80" value="${esc(user.name)}"></div>
        <button class="btn btn-green" type="submit">${t('dash.save')}</button>
      </form>
      <form method="post" action="/settings/password" class="card form form-compact">
        <div class="f-row"><label for="cp">${t('dash.currentPass')}</label><input id="cp" name="current" type="password" required autocomplete="current-password"></div>
        <div class="f-row"><label for="np">${t('dash.newPass')}</label><input id="np" name="next" type="password" required minlength="8" autocomplete="new-password"></div>
        <button class="btn btn-green" type="submit">${t('dash.updatePass')}</button>
      </form>
    </div>
    <form method="post" action="/logout" class="dash-logout"><button class="btn-mini btn-mini-dark" type="submit">${t('nav.logout')}</button></form>`,
  };

  return layout({ title: 'My account — The Legit Rank', user, seo: { desc: 'Your The Legit Rank account: reviews, businesses and settings.', path: '/dashboard', noindex: true }, content: `
  <section class="dash-hero">
    <div class="wrap dash-top">
      <div class="dash-av">${initials}</div>
      <div>
        <h1>${esc(user.name)}</h1>
        <p class="sub">${esc(user.email)} · ${t('dash.memberSince')} ${since}</p>
        ${(ach.topReviewer || ach.verifiedBuyer) ? `<p class="ach-row">
          ${ach.topReviewer ? `<span class="ach-chip ach-top">★ ${t('ach.top')}</span>` : ''}
          ${ach.verifiedBuyer ? `<span class="ach-chip ach-vb">✓ ${t('ach.vb')}</span>` : ''}
        </p>` : ''}
      </div>
    </div>
    <div class="wrap dash-stats">
      <div class="chip-stat"><b>${reviews.length}</b><span>${t('dash.statReviews')}</span></div>
      <div class="chip-stat"><b>${owned.length}</b><span>${t('dash.statBiz')}</span></div>
      <div class="chip-stat"><b>${verifiedCount}</b><span>${t('dash.statVerified')}</span></div>
    </div>
  </section>
  <section class="pad"><div class="wrap">
    ${tabNav}
    ${flash(msg || '')}
    ${panes[cur]}
  </div></section>` });
}

// owner's business management: respond to reviews
function bizManagePage({ user, b, reviews, verif, msg, base }) {
  const responded = reviews.filter(r => r.response_text).length;
  const rate = reviews.length ? Math.round(responded / reviews.length * 100) : 0;
  const statusChip = b.verified
    ? `<span class="v-chip">✓ ${t('dash.verified')}</span>`
    : verif && verif.status === 'pending'
      ? `<span class="p-chip">${t('dash.pendingVerify')}</span>`
      : verif && verif.status === 'docs_requested'
        ? `<span class="p-chip">${t('mg.moreInfo')}</span>`
        : `<span class="nv-chip">${t('biz.notVerified')}</span>`;
  const ownerChip = b.owner_user_id ? '' : `<span class="p-chip">${t('dash.unclaimed')}</span>`;
  const embedBase = base || 'https://legitrank.brandfletch.com';
  const embedSnippet = `<script src="${embedBase}/embed.js" data-business="${b.slug}" data-theme="light" data-limit="5"></scr` + `ipt>`;

  const items = reviews.map(r => `
    <div class="card row-card col">
      <div class="review-head">
        <div class="avatar">${esc((r.author_name || 'A').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase())}</div>
        <div class="who"><b>${esc(r.author_name)}</b><span>${new Date(r.created_at).toLocaleDateString('en-GB')}</span></div>
        <a class="muted small" href="/report?type=review&review=${r.id}">${t('biz.report')}</a>
        <span class="stars-a push">${stars(r.rating)}</span>
      </div>
      ${r.title ? `<h4>${esc(r.title)}</h4>` : ''}
      <p>${esc(r.body)}</p>
      ${r.hidden ? `<span class="p-chip">${t('dash.hiddenChip')}</span>` : ''}
      ${r.response_text
        ? `<div class="resp-block"><b>↩ ${t('biz.response')}</b><p>${esc(r.response_text)}</p></div>
           <form method="post" action="/business/${esc(b.slug)}/respond/${r.id}" class="form resp-form">
             <textarea name="response" rows="3" maxlength="1000" placeholder="${esc(tRaw('resp.title'))}…">${esc(r.response_text)}</textarea>
             <div class="row-actions">
               <button class="btn-mini btn-mini-g" type="submit">${t('mg.updateResponse')}</button>
               <button class="btn-mini" type="submit" name="remove" value="1">${t('mg.removeResponse')}</button>
             </div>
           </form>`
        : `<form method="post" action="/business/${esc(b.slug)}/respond/${r.id}" class="form resp-form">
             <textarea name="response" rows="3" required maxlength="1000" placeholder="${esc(tRaw('resp.title'))}…"></textarea>
             <button class="btn-mini btn-mini-g" type="submit">${t('resp.submit')}</button>
           </form>`}
    </div>`).join('');

  const catOpts = CATEGORIES.map(c => `<option ${b.category === c ? 'selected' : ''}>${c}</option>`).join('');
  const ctyOpts = COUNTRIES.map(c => `<option ${b.country === c ? 'selected' : ''}>${c}</option>`).join('');
  return layout({ title: `Manage ${b.name} — The Legit Rank`, user, seo: { desc: `Manage the ${b.name} listing on The Legit Rank.`, path: `/business/${b.slug}/manage`, noindex: true }, content: `
  <section class="page-head"><div class="wrap">
    <h1 class="sec">${esc(b.name)}</h1>
    <p class="sec-sub muted">${statusChip} ${ownerChip}</p>
    <div class="mg-stats">
      <div class="mg-stat"><b>${b.avg_rating || '—'}</b><span>${t('mg.avgRating')}</span></div>
      <div class="mg-stat"><b>${reviews.length}</b><span>${t('mg.totalReviews')}</span></div>
      <div class="mg-stat"><b>${rate}%</b><span>${t('mg.responseRate')}</span></div>
      <div class="mg-stat"><b>${responded}</b><span>${t('mg.responded')}</span></div>
    </div>
    <div class="row-actions mg-actions">
      <a class="btn-mini" href="/business/${esc(b.slug)}">${t('mg.viewPublic')} →</a>
      ${!b.verified && !(verif && verif.status === 'pending')
        ? `<a class="btn-mini btn-mini-g" href="/business/${esc(b.slug)}/verify">${t('dash.applyVerify')}</a>` : ''}
      ${!b.owner_user_id ? `<a class="btn-mini btn-mini-g" href="/claim/${esc(b.slug)}">${t('dash.claim')}</a>` : ''}
    </div>
    ${flash(msg || '')}
    <h2 class="dash-h">${t('mg.details')}</h2>
    <form class="form" method="post" action="/business/${esc(b.slug)}/profile" enctype="multipart/form-data">
      <div class="f2">
        <div class="f-row"><label for="pl">${t('mg.logo')}</label><input id="pl" name="logo" type="file" accept="image/png,image/jpeg,image/webp">
        <p class="tiny muted">${t('add.logoHelp')}</p></div>
        <div class="f-row"><label>${t('mg.current')}</label>
        <div class="biz-avatar big">${b.logo_path ? `<img src="/logo/${b.id}" alt="${esc(b.name)}">` : esc(b.name.slice(0, 2).toUpperCase())}</div></div>
      </div>
      <div class="f-row"><label for="pn2">${t('add.name')}</label><input id="pn2" name="name" required maxlength="120" value="${esc(b.name)}"></div>
      <div class="f2">
        <div class="f-row"><label for="pc">${t('add.category')}</label><select id="pc" name="category">${catOpts}</select></div>
        <div class="f-row"><label for="pco">${t('add.country')}</label><select id="pco" name="country">${ctyOpts}</select></div>
      </div>
      <div class="f2">
        <div class="f-row"><label for="pci">${t('add.city')}</label><input id="pci" name="city" maxlength="80" value="${esc(b.city)}"></div>
        <div class="f-row"><label for="pp">${t('add.phone')}</label><input id="pp" name="phone" maxlength="40" value="${esc(b.phone || '')}"></div>
      </div>
      <div class="f-row"><label for="pw2">${t('add.website')}</label><input id="pw2" name="website" maxlength="200" value="${esc(b.website || '')}" placeholder="https://…"></div>
      <div class="f-row"><label for="pd2">${t('add.desc')}</label><textarea id="pd2" name="description" rows="3" maxlength="600">${esc(b.description || '')}</textarea></div>
      <button class="btn btn-green" type="submit">${t('mg.save')} →</button>
    </form>
    <h2 class="dash-h">Embed your reviews on your website</h2>
    <p class="small muted">Paste this one line anywhere in your site. It shows your latest reviews and keeps itself up to date, with no build step.</p>
    <div class="card row-card col">
      <pre class="tiny" style="white-space:pre-wrap;word-break:break-all;margin:0 0 10px">${esc(embedSnippet)}</pre>
      <div class="row-actions">
        <button class="btn-mini" type="button" data-copy="${esc(embedSnippet)}">Copy code</button>
        <a class="btn-mini" href="/embed/${esc(b.slug)}" target="_blank" rel="noopener">Preview widget</a>
      </div>
      <p class="tiny muted">Works in WordPress, Wix, Squarespace and Shopify HTML blocks. Add data-theme="dark" if your site is dark, or data-limit="3" to show fewer reviews.</p>
    </div>
    <h2 class="dash-h">${t('mg.reviewsHeading')}</h2>
    <p class="small muted">${t('mg.reviewsHelp')}</p>
    ${reviews.length ? items : `<div class="empty"><p class="muted">${t('biz.noReviews')}</p></div>`}
  </div></section>` });
}

// ---------- DELETE OWN REVIEW ----------
function deleteReviewPage({ user, r }) {
  return layout({ title: 'Delete review — The Legit Rank', user, seo: { desc: 'Delete your review on The Legit Rank.', path: '/review/delete', noindex: true }, content: `
  <section class="pad"><div class="wrap narrow">
    <h1 class="sec">${t('rev.deleteTitle')}</h1>
    <div class="card row-card col">
      <div class="rev-me-top">
        <b><a href="/business/${esc(r.biz_slug)}">${esc(r.biz_name)}</a></b>
        <span class="stars-a">${stars(r.rating)}</span>
        <span class="muted small">${new Date(r.created_at).toLocaleDateString('en-GB')}</span>
      </div>
      ${r.title ? `<h4>${esc(r.title)}</h4>` : ''}
      <p class="small muted">${esc((r.body || '').slice(0, 240))}</p>
    </div>
    <p class="small muted">${t('rev.deleteWarn')}</p>
    <form method="post" action="/review/${r.id}/delete" class="form">
      <div class="row-actions">
        <button class="btn btn-red" type="submit">${t('rev.deleteYes')}</button>
        <a class="btn-mini" href="/dashboard">${t('common.cancel')}</a>
      </div>
    </form>
  </div></section>` });
}

// ---------- REVIEW PERMALINK (roadmap #26) ----------
// One review on its own permanent URL, /review/<id>: shareable in WhatsApp
// and social previews, indexable, and linked from every review card's date.
function reviewPage({ user, b, r }) {
  const reviewUrl = SEO.abs(`/review/${r.id}`);
  const shareMsg = `${b.name} — ${r.rating}★ ${r.title || tRaw('rev.reviewOne')} on The Legit Rank`;
  const seo = {
    title: `${b.name} — review by ${r.author_name}`,
    desc: `${r.title ? r.title + '. ' : ''}${r.body}`,
    path: `/review/${r.id}`,
    type: 'article',
    modified: r.updated_at || undefined,
    jsonLd: [SEO.breadcrumbLd([
      { name: 'Home', path: '/' },
      { name: b.name, path: `/business/${b.slug}` },
      { name: `Review by ${r.author_name}`, path: `/review/${r.id}` },
    ])],
  };
  return layout({ title: `${b.name} — review by ${r.author_name}`, user, seo, content: `
  <section class="page-head"><div class="wrap narrow">
    <nav class="crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span>/</span>
      <a href="/business/${esc(b.slug)}">${esc(b.name)}</a><span>/</span>
      <b>${tRaw('rev.reviewOne')}</b>
    </nav>
    <h1 class="sec"><span class="stars-a">${stars(r.rating)}</span> ${esc(b.name)}</h1>
    <p class="muted">${esc(b.category)} · ${esc(b.city)}, ${esc(b.country)} · <a href="/business/${esc(b.slug)}">${t('rev.all')}</a></p>
  </div></section>
  <section class="pad"><div class="wrap">
    <div class="rev-perma">
      ${reviewItem(r, false, user)}
      <div class="share-row">
        <span class="sent-head muted">${t('biz.share')}:</span>
        <a class="share-btn wa" href="https://wa.me/?text=${encodeURIComponent(shareMsg + ' ' + reviewUrl)}" target="_blank" rel="noopener">WhatsApp</a>
        <a class="share-btn x" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(shareMsg)}&amp;url=${encodeURIComponent(reviewUrl)}" target="_blank" rel="noopener">X</a>
        <a class="share-btn fb" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(reviewUrl)}" target="_blank" rel="noopener">Facebook</a>
      </div>
    </div>
  </div></section>` });
}

// ---------- VERIFICATION APPLY ----------
function verifyPage({ user, b, err, pending }) {
  if (pending) {
    return layout({ title: 'Verification — The Legit Rank', user, seo: { desc: 'Apply for a verified badge on The Legit Rank.', path: '/verify', noindex: true }, content: `
    <section class="page-head"><div class="wrap narrow">
      <h1 class="sec">${t('ver.title')}</h1>
      <div class="empty"><p class="p-chip">${t('dash.pendingVerify')}</p></div>
    </div></section>` });
  }
  return layout({ title: 'Verification — The Legit Rank', user, seo: { desc: 'Apply for a verified badge on The Legit Rank.', path: '/verify', noindex: true }, content: `
  <section class="page-head"><div class="wrap narrow">
    <h1 class="sec">${t('ver.title')}</h1>
    <p class="sec-sub muted">${esc(b.name)} — ${t('ver.sub')}</p>
    <form class="form" method="post" action="/business/${esc(b.slug)}/verify">
      ${err === 'invalid' ? '<div class="form-err">Please fill in all required fields.</div>' : ''}
      <div class="f-row"><label for="it">${t('ver.idType')}</label>
        <select id="it" name="id_type"><option>National ID</option><option>Passport</option><option>Drivers Licence</option><option>Business Registration</option></select></div>
      <div class="f-row"><label for="in2">${t('ver.idNumber')}</label><input id="in2" name="id_number" required maxlength="60"></div>
      <div class="f-row"><label for="pm">${t('ver.payMethod')}</label>
        <select id="pm" name="pay_method"><option>Mobile Money</option><option>Bank Account</option><option>Other</option></select></div>
      <div class="f-row"><label for="pn">${t('ver.payName')}</label><input id="pn" name="pay_name" required maxlength="80"></div>
      <div class="f-row"><label for="nt">${t('ver.notes')}</label><textarea id="nt" name="notes" rows="3" maxlength="500"></textarea></div>
      <button class="btn btn-green w100" type="submit">${t('ver.submit')} →</button>
    </form>
  </div></section>` });
}

// ---------- ADMIN ----------

function cookiesPage() {
  return layout({ title: 'Cookie Policy — The Legit Rank', seo: { desc: 'How The Legit Rank uses cookies and how you can control them.', path: '/cookies' }, content: `
  <section class="page-head"><div class="wrap narrow legal">
    <h1 class="sec">Cookie Policy</h1>
    <p class="sec-sub muted">Last updated: 28 October 2026</p>
    <h2>What cookies are</h2><p>Cookies are small pieces of text stored by your browser. They let a site remember things between page loads.</p><h2>The one cookie we use</h2><p>The Legit Rank uses a single essential session cookie (lr_sess) that keeps you signed in. It contains a signed session identifier, is limited to our site, and cannot be used to track you elsewhere on the internet.</p><h2>No tracking</h2><p>We do not use advertising cookies, analytics trackers, or third-party pixels.</p><h2>Managing cookies</h2><p>You can delete or block cookies in your browser settings. Blocking our session cookie means you will need to sign in again for each page, but the site remains usable for browsing.</p>
  </div></section>` });
}

function privacyPage() {
  return layout({ title: 'Privacy Policy — The Legit Rank', seo: { desc: 'What personal data The Legit Rank collects, why we collect it and the rights you have over it.', path: '/privacy' }, content: `
  <section class="page-head"><div class="wrap narrow legal">
    <h1 class="sec">Privacy Policy</h1>
    <p class="sec-sub muted">Last updated: 28 October 2026</p>
    <h2>1. What we collect</h2><p>Account details you give us (name, email, password hash), the reviews, photos and receipts you post, business information you submit, and technical records such as your session token. We do not sell your personal data.</p><h2>2. Receipts and identity documents</h2><p>Receipts and verification documents you upload are stored privately. They are visible only to our moderation staff and are never shown publicly or shared with businesses.</p><h2>3. How we use it</h2><p>To run your account, show your reviews, verify businesses, fight spam and fraud, and improve the platform. We use aggregate, non-identifying statistics to understand how the site is used.</p><h2>4. Cookies</h2><p>We use one essential cookie to keep you signed in. We do not use advertising or tracking cookies. See our Cookie Policy.</p><h2>5. Sharing</h2><p>We only disclose personal data when legally required, or to protect the rights and safety of our users. Business contact details you choose to publish on a listing are public.</p><h2>6. Your rights</h2><p>You can request a copy of your data, ask us to correct it, or ask us to delete your account by contacting us. Some records may be retained where the law requires.</p><h2>7. Security</h2><p>Passwords are stored as salted hashes, sessions are signed, and access to private evidence is restricted to authorised staff and recorded in an audit log.</p>
  </div></section>` });
}

function termsPage() {
  return layout({ title: 'Terms of Service — The Legit Rank', seo: { desc: 'The rules for using The Legit Rank, for buyers, reviewers and business owners.', path: '/terms' }, content: `
  <section class="page-head"><div class="wrap narrow legal">
    <h1 class="sec">Terms of Service</h1>
    <p class="sec-sub muted">Last updated: 28 October 2026</p>
    <h2>1. About The Legit Rank</h2><p>The Legit Rank is a review platform that helps buyers across Africa share and read honest experiences with businesses. Reviews reflect the personal opinions of the users who write them, not the views of The Legit Rank.</p><h2>2. Your account</h2><p>You must provide accurate information when creating an account, keep your password secure, and be at least 16 years old. One account per person. You are responsible for activity carried out under your account.</p><h2>3. Reviews</h2><p>Reviews must be based on your own genuine experience with the business. You may not post fake reviews, reviews in exchange for payment, or reviews written for someone else. Businesses may not review their own business or ask others to remove or change honest reviews. We may hide or remove reviews that break these rules.</p><h2>4. Prohibited conduct</h2><p>Do not use The Legit Rank to harass, defame, threaten, or deceive anyone; to post illegal, hateful, or sexually explicit content; or to attempt to manipulate ratings or rankings. Accounts that abuse the platform may be restricted or suspended.</p><h2>5. Business verification</h2><p>A verification badge means we have checked the documents and details a business submitted. It does not guarantee that every transaction with that business will go well. Always use your own judgement when buying.</p><h2>6. Reports and moderation</h2><p>Anyone can report a review, business, or user. We investigate reports and may remove content, suspend accounts, or dismiss reports. If your content was removed you can appeal from your account page.</p><h2>7. Liability</h2><p>The Legit Rank is provided as-is. We are not a party to any transaction between buyers and businesses and we are not liable for losses arising from such transactions, to the extent permitted by law.</p><h2>8. Changes</h2><p>We may update these terms and will post the new version on this page. Continuing to use The Legit Rank after a change means you accept the updated terms.</p><h2>9. Contact</h2><p>Questions about these terms can be sent through the contact links on this site.</p>
  </div></section>` });
}

// ---------- ADMIN CONTROL CENTRE ----------
const ADM_SECTIONS = [
  ['overview', 'Overview', '/admin'],
  ['businesses', 'Businesses', '/admin/businesses'],
  ['verifications', 'Verification', '/admin/verifications'],
  ['moderation', 'Moderation', '/admin/moderation'],
  ['reports', 'Reports', '/admin/reports'],
  ['users', 'Users', '/admin/users'],
  ['blog', 'Blog', '/admin/blog'],
  ['settings', 'Settings', '/admin/settings'],
  ['analytics', 'Analytics', '/admin/analytics'],
  ['audit', 'Audit log', '/admin/audit'],
];
const ADM_ICONS = {
  overview: 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-4H4zM14 8h6V4h-6z',
  businesses: 'M4 21V7l8-4 8 4v14M9 21v-6h6v6M9 10h.01M15 10h.01',
  verifications: 'M12 3l8 3v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6zM8.8 12l2.2 2.2L15.4 10',
  moderation: 'M5 21V4M5 4h11l-2 4 2 4H5',
  reports: 'M12 4l9 16H3zM12 10v4M12 17.5v.5',
  users: 'M16 20v-1.5a4 4 0 00-4-4H8a4 4 0 00-4 4V20M10 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM20 20v-1.5a3.5 3.5 0 00-2.5-3.3',
  blog: 'M5 4h10l4 4v12H5zM8 12h8M8 16h6',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 104 0 2 2 0 00-4 0zM6 17a2 2 0 104 0 2 2 0 00-4 0z',
  analytics: 'M5 20V10M12 20V4M19 20v-7',
  audit: 'M9 5h10M9 12h10M9 19h10M5 5h.01M5 12h.01M5 19h.01',
};
const admIcon = (id, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ADM_ICONS[id] || ''}"/></svg>`;
function admNav(active) {
  return `<nav class="adm-menu" aria-label="Admin sections">${ADM_SECTIONS.map(([id, label, href]) =>
    `<a class="adm-link${id === active ? ' on' : ''}" href="${href}"${id === active ? ' aria-current="page"' : ''}>${admIcon(id)}<span>${label}</span></a>`).join('')}</nav>`;
}
function admPage(user, active, heading, inner, msg) {
  return layout({ title: heading + ' — Control Centre — The Legit Rank', user, seo: { desc: 'The Legit Rank admin control centre.', path: '/admin', noindex: true }, content: `
  <div class="adm-shell">
    <aside class="adm-side">
      <div class="adm-brand"><b>Control Centre</b><small>Staff area</small></div>
      ${admNav(active)}
      <p class="adm-foot">Every action is recorded in the audit log.</p>
    </aside>
    <main class="adm-main">
      <header class="adm-top"><h1>${heading}</h1></header>
      ${msg ? `<div class="adm-msg">${esc(msg)}</div>` : ''}
      ${inner}
    </main>
  </div>` });
}
function statusChip(st) {
  const map = { active: 'v-chip', verified: 'v-chip', approved: 'v-chip', resolved: 'v-chip', published: 'v-chip',
    pending: 'p-chip', investigating: 'p-chip', docs_requested: 'p-chip', open: 'p-chip', urgent: 'p-chip',
    suspended: 'nv-chip', removed: 'nv-chip', rejected: 'nv-chip', hidden: 'nv-chip', dismissed: 'nv-chip', restricted: 'nv-chip' };
  return `<span class="${map[st] || 'nv-chip'}">${esc(st.replace('_', ' '))}</span>`;
}
function confirmBox(name, label) {
  return `<label class="confirm-row"><input type="checkbox" name="${name}" required> ${label}</label>`;
}

function adminOverview({ user, stats, activity, msg }) {
  const first = esc(((user && user.name) || 'there').split(' ')[0]);
  const todo = [
    ['Pending verifications', stats.pendingVerifications, '/admin/verifications', 'Businesses waiting for a decision'],
    ['Documents requested', stats.docsRequested, '/admin/verifications', 'Waiting on owners to upload proof'],
    ['Ownership claims', stats.pendingClaims, '/admin/verifications', 'People claiming a business'],
    ['Urgent reports', stats.urgentReports, '/admin/reports', 'Handle these first', 'urgent'],
    ['Open reports', stats.openReports, '/admin/reports', 'Scam and abuse reports to review'],
    ['Review appeals', stats.pendingAppeals, '/admin/moderation', 'Reviewers asking to restore a review'],
  ];
  const open = todo.filter(t => t[1] > 0);
  const total = open.reduce((s, t) => s + t[1], 0);
  const headline = total ? `${total} ${total === 1 ? 'item needs' : 'items need'} your attention` : 'Everything is up to date';
  const sub = total ? 'Start with the items below — urgent ones come first.' : 'No reports, claims or appeals are waiting. Nice work.';
  const kpis = [
    ['users', 'Users', stats.users, '/admin/users'],
    ['businesses', 'Businesses', stats.businesses, '/admin/businesses'],
    ['moderation', 'Live reviews', stats.reviews, '/admin/moderation'],
    ['reports', 'Hidden reviews', stats.hiddenReviews, '/admin/moderation'],
  ].map(([ic, label, n, href]) => `<a class="adm-kpi" href="${href}"><span class="adm-kpi-ic">${admIcon(ic, 20)}</span><b>${n}</b><span>${label}</span></a>`).join('');
  const sorted = open.slice().sort((a, b) => (b[4] === 'urgent') - (a[4] === 'urgent'));
  const todoHtml = sorted.map(([label, n, href, hint, kind]) =>
    `<li><a class="adm-todo ${kind === 'urgent' ? 'is-urgent' : 'is-open'}" href="${href}"><span class="t-main"><b>${label}</b><small>${hint}</small></span><span class="t-n">${n}</span></a></li>`).join('');
  const verbs = { signup: ['joined', 'users'], review: ['wrote a review', 'moderation'], business: ['was added', 'businesses'], report: ['was reported', 'reports'] };
  const act = activity.map(a => {
    const v = verbs[a.kind] || [a.kind, 'overview'];
    const who = a.kind === 'report' ? 'A ' + esc(a.label || 'report') : esc(a.label || 'Someone');
    return `<li><span class="adm-act-ic k-${esc(a.kind)}">${admIcon(v[1], 16)}</span><span class="adm-act-text"><b>${who}</b> ${v[0]}</span><span class="adm-act-date">${a.created_at.slice(0, 10)}</span></li>`;
  }).join('');
  return admPage(user, 'overview', 'Overview', `
  <section class="adm-hero ${total ? 'has-open' : 'all-clear'}">
    <div>
      <p class="adm-hero-hi">Welcome back, ${first}</p>
      <h2>${headline}</h2>
      <p>${sub}</p>
    </div>
    <div class="adm-hero-acts">
      <a class="btn-mini btn-mini-g" href="/admin/blog/new">Write a blog post</a>
      <a class="btn-mini" href="/admin/reports">Open reports</a>
    </div>
  </section>
  <div class="adm-kpis">${kpis}</div>
  <div class="adm-cols">
    <section class="adm-card">
      <h2>Needs your attention</h2>
      ${todoHtml ? `<ul class="adm-todos">${todoHtml}</ul>` : '<div class="adm-clear"><span>✓</span><p>Nothing is waiting for you right now.</p></div>'}
    </section>
    <section class="adm-card">
      <h2>Recent activity</h2>
      <ul class="adm-acts">${act || '<li class="muted">Nothing yet.</li>'}</ul>
    </section>
  </div>`, msg);
}

function adminBusinesses({ user, businesses, qq, msg }) {
  const cards = businesses.map(b => `
    <a class="adm-biz" href="/admin/business/${b.id}">
      <div class="biz-avatar">${b.logo_path ? `<img src="/logo/${b.id}" alt="">` : esc(b.name.slice(0, 2).toUpperCase())}</div>
      <div class="adm-biz-main">
        <b>${esc(b.name)}</b>
        <span class="muted small">${esc(b.category)} · ${esc(b.city)}, ${esc(b.country)}</span>
        <span class="adm-biz-meta"><span class="adm-biz-rate">${b.avg_rating ? b.avg_rating + ' ★' : 'No ratings'}</span> <span class="muted small">${b.review_count} ${b.review_count === 1 ? 'review' : 'reviews'}</span></span>
      </div>
      <div class="adm-biz-chips">${b.verified ? '<span class="v-chip">verified</span>' : '<span class="nv-chip">unverified</span>'}${statusChip(b.status)}</div>
    </a>`).join('');
  return admPage(user, 'businesses', 'Business management', `
  <form method="get" action="/admin/businesses" class="adm-search">
    <input name="q" value="${esc(qq || '')}" placeholder="Search by name, city or category">
    <button class="btn-mini btn-mini-g" type="submit">Search</button>
  </form>
  <p class="muted small adm-count">${businesses.length} ${businesses.length === 1 ? 'business' : 'businesses'}${qq ? ' matching “' + esc(qq) + '”' : ''}</p>
  ${businesses.length ? `<div class="adm-biz-list">${cards}</div>` : '<div class="empty"><p class="muted">No businesses found.</p></div>'}`, msg);
}

function adminBusinessDetail({ user, b, reviews, others, owner, msg }) {
  const revRows = reviews.map(r => `
    <tr>
      <td><b>${esc(r.author_name)}</b><br><span class="muted small">${esc(r.created_at.slice(0, 10))}</span></td>
      <td>${stars(r.rating)}<br><span class="small">${esc((r.title || '').slice(0, 60))}</span></td>
      <td>${r.hidden ? `<span class="nv-chip">hidden</span><br><span class="muted small">${esc(r.hidden_reason || '')}</span>` : '<span class="v-chip">published</span>'}</td>
      <td>
        ${r.verified_purchase ? '<span class="v-chip">verified purchase</span>' : `<form method="post" action="/admin/review/${r.id}/purchase" class="inline"><button class="btn-mini">Mark verified purchase</button></form>`}
        ${r.receipt_path ? `<a class="btn-mini" href="/admin/review/${r.id}/receipt" target="_blank">Receipt</a>` : ''}
        <form method="post" action="/admin/review/${r.id}/${r.hidden ? 'restore' : 'hide'}" class="inline">
          ${r.hidden ? '' : '<input name="reason" class="mini-input" placeholder="reason" required maxlength="200">'}
          <button class="btn-mini ${r.hidden ? 'btn-mini-g' : ''}">${r.hidden ? 'Restore' : 'Hide'}</button>
        </form>
      </td>
    </tr>`).join('');
  const otherOpts = others.map(o => `<option value="${o.id}">${esc(o.name)} (${esc(o.city)})</option>`).join('');
  return admPage(user, 'businesses', b.name, `
  <p><a href="/business/${esc(b.slug)}">View public profile →</a> · ${statusChip(b.status)} ·
    ${b.verified ? `<span class="v-chip">verified ${esc((b.verified_at || '').slice(0, 10))}</span>` : '<span class="nv-chip">unverified</span>'}</p>
  <div class="adm-cols">
    <form method="post" action="/admin/business/${b.id}/edit" class="card form adm-block" enctype="multipart/form-data">
      <h3>Edit listing</h3>
      <div class="f-row"><label>Name</label><input name="name" value="${esc(b.name)}" required maxlength="120"></div>
      <div class="f-row"><label>Category</label><input name="category" value="${esc(b.category)}" required maxlength="60"></div>
      <div class="f-row"><label>City</label><input name="city" value="${esc(b.city)}" required maxlength="80"></div>
      <div class="f-row"><label>Country</label><input name="country" value="${esc(b.country)}" required maxlength="60"></div>
      <div class="f-row"><label>Description</label><textarea name="description" rows="3" maxlength="600">${esc(b.description || '')}</textarea></div>
      <div class="f-row"><label>Website</label><input name="website" value="${esc(b.website || '')}" maxlength="200"></div>
      <div class="f-row"><label>Phone</label><input name="phone" value="${esc(b.phone || '')}" maxlength="40"></div>
      <div class="f-row"><label>Business logo</label><input name="logo" type="file" accept="image/png,image/jpeg,image/webp">
      ${b.logo_path ? `<img class="adm-logo-prev" src="/logo/${b.id}" alt="current logo">` : ''}</div>
      <button class="btn-mini btn-mini-g" type="submit">Save changes</button>
    </form>
    <div>
      <div class="card form adm-block">
        <h3>Ownership</h3>
        ${owner
          ? `<p class="small">Claimed by <b>${esc(owner.name || 'Unnamed')}</b> <span class="muted">(${esc(owner.email || '')})</span></p>
             <p class="small muted">Releasing clears the owner and reopens the listing for claiming. Their account and reviews are untouched.</p>
             <form method="post" action="/admin/business/${b.id}/release-owner">${confirmBox('confirm', 'I confirm releasing this owner')}<button class="btn-mini">Release owner</button></form>`
          : '<p class="small muted">No owner. The listing can be claimed by anyone who can show they own it.</p>'}
      </div>
      <div class="card form adm-block">
        <h3>Suspend / restore</h3>
        <p class="small muted">Suspended businesses disappear from search and public pages but keep all data.</p>
        ${b.status === 'active'
          ? `<form method="post" action="/admin/business/${b.id}/status">${confirmBox('confirm', 'I confirm suspending this listing')}<input type="hidden" name="status" value="suspended"><button class="btn-mini">Suspend listing</button></form>`
          : `<form method="post" action="/admin/business/${b.id}/status"><input type="hidden" name="status" value="active"><button class="btn-mini btn-mini-g">Restore to active</button></form>`}
      </div>
      <div class="card form adm-block">
        <h3>Delete listing permanently</h3>
        <p class="small muted">Hard delete: removes the listing with all its reviews, claims, verifications, reports and appeals. Type DELETE to confirm.</p>
        <form method="post" action="/admin/business/${b.id}/delete" class="adm-decision">
          <input type="text" name="confirm" placeholder="Type DELETE" required>
          <button class="btn-mini">Delete forever</button>
        </form>
      </div>
      <div class="card form adm-block">
        <h3>Merge duplicate</h3>
        <p class="small muted">Moves all reviews, claims and reports into the surviving listing, then deletes this one. Nothing is lost.</p>
        <form method="post" action="/admin/businesses/merge">
          <input type="hidden" name="from" value="${b.id}">
          <div class="f-row"><label>Surviving business</label><select name="into" required>${otherOpts}</select></div>
          ${confirmBox('confirm', 'I checked both profiles — merge them')}
          <button class="btn-mini" type="submit">Merge</button>
        </form>
      </div>
    </div>
  </div>
  <h3>Review history (${reviews.length})</h3>
  ${reviews.length ? `<table class="adm-table"><thead><tr><th>Author</th><th>Review</th><th>Status</th><th>Action</th></tr></thead><tbody>${revRows}</tbody></table>`
    : '<div class="empty"><p class="muted">No reviews yet.</p></div>'}`, msg);
}

function adminVerifications({ user, pending, decided, claims, msg }) {
  const pend = pending.map(v => `
    <div class="card row-card col">
      <div class="rev-me-top"><b><a href="/admin/business/${v.business_id}">${esc(v.biz_name)}</a></b>
        <span class="muted small">${esc(v.user_name)} · ${esc(v.created_at.slice(0, 10))}</span></div>
      <p class="small">ID: <b>${esc(v.id_type)}</b> ····${esc(String(v.id_number).slice(-3))} · Payment: ${esc(v.pay_method)} (${esc(v.pay_name)})</p>
      ${v.notes ? `<p class="small muted">${esc(v.notes)}</p>` : ''}
      <p class="tiny muted">Evidence is private. Never share identity documents publicly. A verification badge confirms owner identity and transaction records only — it does not guarantee every transaction is safe.</p>
      <div class="adm-actions">
        <form method="post" action="/admin/verification/${v.id}/decision" class="adm-decision">
          <input type="hidden" name="decision" value="approve">
          <input name="admin_note" class="mini-input" placeholder="What was verified" maxlength="200">
          <input name="expires_at" class="mini-input" type="date" title="Re-verify after this date (optional)">
          <button class="btn-mini btn-mini-g">Approve</button>
        </form>
        <form method="post" action="/admin/verification/${v.id}/decision" class="adm-decision">
          <input type="hidden" name="decision" value="request_docs">
          <input name="admin_note" class="mini-input" placeholder="What extra evidence is needed" required maxlength="200">
          <button class="btn-mini">Request more evidence</button>
        </form>
        <form method="post" action="/admin/verification/${v.id}/decision" class="adm-decision">
          <input type="hidden" name="decision" value="reject">
          <input name="admin_note" class="mini-input" placeholder="Rejection reason" required maxlength="200">
          <button class="btn-mini">Reject</button>
        </form>
      </div>
    </div>`).join('');
  const done = decided.map(v => `
    <tr>
      <td><a href="/admin/business/${v.business_id}">${esc(v.biz_name)}</a></td>
      <td>${statusChip(v.status)}</td>
      <td class="muted small">${esc((v.admin_note || '').slice(0, 60))}</td>
      <td class="muted small">${esc((v.decided_at || '').slice(0, 10))}</td>
      <td class="muted small">${v.expires_at ? esc(v.expires_at) : '—'}</td>
    </tr>`).join('');
  const claimRows = (claims || []).map(c => `
    <div class="card row-card col">
      <div class="rev-me-top"><b><a href="/admin/business/${c.business_id}">${esc(c.biz_name)}</a></b>
        <span class="muted small">claimed by ${esc(c.user_name)} (${esc(c.contact || 'no contact')}) · ${esc(c.created_at.slice(0, 10))}</span></div>
      <p class="small">${esc(c.details)}</p>
      <p class="small">Reg no: <b>${esc(c.registration_number || 'not given')}</b>
        ${c.proof_path ? `· <a href="/admin/claim/${c.id}/proof" target="_blank" rel="noopener">View certificate</a>` : '· no certificate uploaded'}</p>
      <div class="adm-actions">
        <form method="post" action="/admin/claim/${c.id}"><input type="hidden" name="decision" value="approve"><button class="btn-mini btn-mini-g">Approve claim</button></form>
        <form method="post" action="/admin/claim/${c.id}"><input type="hidden" name="decision" value="reject"><button class="btn-mini">Reject</button></form>
      </div>
    </div>`).join('');
  return admPage(user, 'verifications', 'Verification centre', `
  ${(claims || []).length ? `<div class="card adm-block"><h3>Business claims (${claims.length})</h3>${claimRows}</div>` : ''}
  <div class="card adm-block"><h3>Pending (${pending.length})</h3>${pend || '<p class="muted">Queue is clear.</p>'}</div>
  <h3>Decision history</h3>
  ${decided.length ? `<table class="adm-table"><thead><tr><th>Business</th><th>Outcome</th><th>Note</th><th>Decided</th><th>Re-verify by</th></tr></thead><tbody>${done}</tbody></table>`
    : '<div class="empty"><p class="muted">No decisions yet.</p></div>'}`, msg);
}

function adminModeration({ user, reports, hiddenReviews, appeals, recent = [], msg }) {
  const reps = reports.map(r => `
    <div class="card row-card col">
      <div class="rev-me-top"><b><a href="/business/${esc(r.biz_slug || '')}">${esc(r.biz_name || 'Unknown')}</a></b>
        <span class="muted small">reported by ${esc(r.reporter_name || 'guest')} · ${esc(r.created_at.slice(0, 10))}</span></div>
      <p class="small">${esc(r.details)}</p>
      <div class="adm-actions">
        <form method="post" action="/admin/review/${r.review_id}/hide" class="adm-decision">
          <input name="reason" class="mini-input" placeholder="Why it violates policy" required maxlength="200">
          <button class="btn-mini">Hide review</button>
        </form>
        <form method="post" action="/admin/report/${r.id}/dismiss" class="inline"><button class="btn-mini btn-mini-g">Dismiss report</button></form>
      </div>
    </div>`).join('');
  const hid = hiddenReviews.map(r => `
    <div class="card row-card col">
      <div class="rev-me-top"><b><a href="/business/${esc(r.biz_slug)}">${esc(r.biz_name)}</a></b>
        <span class="muted small">hidden ${esc((r.hidden_at || '').slice(0, 10))}</span></div>
      <p class="small">${esc((r.title ? r.title + ' — ' : '') + (r.body || '').slice(0, 120))}</p>
      <p class="small muted">Reason: ${esc(r.hidden_reason || '—')}</p>
      <form method="post" action="/admin/review/${r.id}/restore">${confirmBox('confirm', 'I reviewed it — restore publicly')}<button class="btn-mini btn-mini-g">Restore</button></form>
    </div>`).join('');
  const aps = appeals.map(a => `
    <div class="card row-card col">
      <div class="rev-me-top"><b>${esc(a.user_name)}</b> appeals a hidden review on <a href="/business/${esc(a.biz_slug)}">${esc(a.biz_name)}</a>
        <span class="muted small">${esc(a.created_at.slice(0, 10))}</span></div>
      <p class="small muted">Review: ${esc((a.review_body || '').slice(0, 120))}</p>
      <p class="small">Appeal: ${esc(a.reason)}</p>
      <div class="adm-actions">
        <form method="post" action="/admin/appeal/${a.id}/accept">${confirmBox('confirm', 'Appeal is valid — unhide the review')}<button class="btn-mini btn-mini-g">Uphold appeal</button></form>
        <form method="post" action="/admin/appeal/${a.id}/reject" class="adm-decision"><input name="note" class="mini-input" placeholder="Reason to reviewer" required maxlength="200"><button class="btn-mini">Reject appeal</button></form>
      </div>
    </div>`).join('');
  const live = recent.map(r => `
    <div class="card row-card col adm-rev">
      <div class="rev-me-top"><b><a href="/business/${esc(r.biz_slug)}">${esc(r.biz_name)}</a></b>
        <span class="muted small">${esc(r.author_name)} · ${esc(r.created_at.slice(0, 10))}</span></div>
      <p class="small"><span class="adm-stars">${'★'.repeat(r.rating)}<i>${'★'.repeat(5 - r.rating)}</i></span> ${esc((r.title ? r.title + ' — ' : '') + (r.body || '').slice(0, 160))}</p>
      <details class="adm-more"><summary>Hide this review</summary>
        <form method="post" action="/admin/review/${r.id}/hide" class="adm-decision">
          <input name="reason" class="mini-input" placeholder="Why it breaks the rules" required maxlength="200">
          <button class="btn-mini">Hide review</button>
        </form></details>
    </div>`).join('');
  return admPage(user, 'moderation', 'Reviews & moderation', `
  <div class="adm-mod-tiles">
    <a href="#m-reports" class="${reports.length ? 'is-open' : ''}"><b>${reports.length}</b><span>Reported</span></a>
    <a href="#m-appeals" class="${appeals.length ? 'is-open' : ''}"><b>${appeals.length}</b><span>Appeals</span></a>
    <a href="#m-hidden"><b>${hiddenReviews.length}</b><span>Hidden</span></a>
    <a href="#m-live"><b>${recent.length}</b><span>Latest live</span></a>
  </div>
  <p class="muted small">Reviews are published instantly. Use this page to act on reports and appeals, or to hide a review that breaks the rules.</p>
  <h3 id="m-live">Latest live reviews (${recent.length})</h3>
  ${recent.length ? live : '<div class="empty"><p class="muted">No reviews have been written yet.</p></div>'}
  <h3 id="m-reports">Reported reviews (${reports.length})</h3>
  ${reports.length ? reps : '<div class="empty"><p class="muted">No review reports.</p></div>'}
  <h3 id="m-appeals">Appeals (${appeals.length})</h3>
  ${appeals.length ? aps : '<div class="empty"><p class="muted">No open appeals.</p></div>'}
  <h3 id="m-hidden">Hidden reviews (${hiddenReviews.length})</h3>
  ${hiddenReviews.length ? hid : '<div class="empty"><p class="muted">Nothing hidden.</p></div>'}
  <p class="tiny muted">Policy: businesses can never pay to remove a negative review or improve their rating. Every hide/restore is audited, and reviewers can appeal from their account page.</p>`, msg);
}

function adminReports({ user, reports, status, msg }) {
  const filters = ['open', 'investigating', 'resolved', 'dismissed', 'all'].map(st =>
    `<a class="chip ${st === status ? 'chip-on' : ''}" href="/admin/reports?status=${st}">${st}</a>`).join('');
  const rows = reports.map(r => `
    <tr class="${r.priority === 'urgent' ? 'row-urgent' : ''}">
      <td><a href="/admin/report/${r.id}"><b>#${r.id} ${esc(r.type)}</b></a>${r.priority === 'urgent' ? ' <span class="p-chip">urgent</span>' : ''}</td>
      <td>${r.biz_name ? `<a href="/business/${esc(r.biz_slug)}">${esc(r.biz_name)}</a>` : '—'}</td>
      <td>${esc(r.reporter_name || 'guest')}</td>
      <td>${statusChip(r.status)}</td>
      <td class="muted small">${esc(r.created_at.slice(0, 10))}</td>
    </tr>`).join('');
  return admPage(user, 'reports', 'Scam reports & disputes', `
  <div class="chips">${filters}</div>
  ${reports.length ? `<table class="adm-table"><thead><tr><th>Case</th><th>Business</th><th>Reporter</th><th>Status</th><th>Opened</th></tr></thead><tbody>${rows}</tbody></table>`
    : '<div class="empty"><p class="muted">No reports in this view.</p></div>'}`, msg);
}

function adminReportCase({ user, report, related, msg }) {
  const rel = related.map(r => `
    <li><a href="/admin/report/${r.id}">#${r.id}</a> ${esc(r.type)} · ${statusChip(r.status)}
      <span class="muted small">${esc((r.details || '').slice(0, 100))}</span></li>`).join('');
  return admPage(user, 'reports', 'Case #' + report.id, `
  <div class="adm-cols">
    <div class="card adm-block">
      <h3>${esc(report.type)} report</h3>
      <p class="small muted">Opened ${esc(report.created_at.slice(0, 10))} · status ${statusChip(report.status)} · priority ${report.priority === 'urgent' ? '<span class="p-chip">urgent</span>' : 'normal'}</p>
      ${report.biz_name ? `<p>Business: <a href="/admin/business/${report.business_id}"><b>${esc(report.biz_name)}</b></a> (<a href="/business/${esc(report.biz_slug)}">public profile</a>)</p>` : ''}
      ${report.review_id ? `<p>Review: <a href="/admin/moderation">#${report.review_id}</a></p>` : ''}
      <p class="small muted">Reporter: ${esc(report.reporter_name || 'guest')}${report.reporter_contact ? ' · ' + esc(report.reporter_contact) : ''}</p>
      <p class="small">${esc(report.details)}</p>
      ${report.outcome ? `<p class="small"><b>Outcome:</b> ${esc(report.outcome)}</p>` : ''}
    </div>
    <div class="card adm-block">
      <h3>Case actions</h3>
      <form method="post" action="/admin/report/${report.id}/update" class="form">
        <div class="f-row"><label>Priority</label>
          <select name="priority"><option value="normal" ${report.priority !== 'urgent' ? 'selected' : ''}>Normal</option><option value="urgent" ${report.priority === 'urgent' ? 'selected' : ''}>Urgent</option></select>
        </div>
        <div class="f-row"><label>Status</label>
          <select name="status"><option value="open" ${report.status === 'open' ? 'selected' : ''}>Open</option><option value="investigating" ${report.status === 'investigating' ? 'selected' : ''}>Investigating</option><option value="resolved" ${report.status === 'resolved' ? 'selected' : ''}>Resolved</option><option value="dismissed" ${report.status === 'dismissed' ? 'selected' : ''}>Dismissed</option></select>
        </div>
        <div class="f-row"><label>Investigation outcome (recorded)</label><textarea name="outcome" rows="3" maxlength="600">${esc(report.outcome || '')}</textarea></div>
        <button class="btn-mini btn-mini-g" type="submit">Save case</button>
      </form>
    </div>
  </div>
  <h3>Linked complaints about the same business (${related.length})</h3>
  ${rel ? `<ul class="act-list">${rel}</ul>` : '<p class="muted small">No other reports for this business.</p>'}`, msg);
}

function adminUsers({ user, users, qq, msg }) {
  const rows = users.map(u => `
    <tr>
      <td><b>${esc(u.name)}</b><br><span class="muted small">${esc(u.email)}</span></td>
      <td>${u.review_count}</td>
      <td>${statusChip(u.status)}<br>${esc(u.role)}</td>
      <td class="muted small">${esc(u.created_at.slice(0, 10))}</td>
      <td>
        ${u.id === user.id ? '<span class="muted small">you</span>' : `
        <form method="post" action="/admin/user/${u.id}/update" class="adm-decision">
          <select name="status"><option value="active" ${u.status === 'active' ? 'selected' : ''}>Active</option><option value="restricted" ${u.status === 'restricted' ? 'selected' : ''}>Restricted (no reviews)</option><option value="suspended" ${u.status === 'suspended' ? 'selected' : ''}>Suspended (no login)</option></select>
          <select name="role"><option value="user" ${u.role === 'user' ? 'selected' : ''}>user</option><option value="moderator" ${u.role === 'moderator' ? 'selected' : ''}>moderator</option><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>admin</option></select>
          <button class="btn-mini">Apply</button>
        </form>
        ${u.role !== 'admin' ? `
        <form method="post" action="/admin/user/${u.id}/delete" class="adm-decision" style="margin-top:6px">
          <input type="text" name="confirm" placeholder="Type DELETE" required style="width:90px">
          <button class="btn-mini">Delete user</button>
        </form>` : ''}`}
      </td>
    </tr>`).join('');
  return admPage(user, 'users', 'User management', `
  <form method="get" action="/admin/users" class="adm-search">
    <input name="q" value="${esc(qq || '')}" placeholder="Search users…"><button class="btn-mini btn-mini-g">Search</button>
  </form>
  ${users.length ? `<table class="adm-table stack users"><thead><tr><th>User</th><th>Reviews</th><th>Status</th><th>Joined</th><th>Manage</th></tr></thead><tbody>${rows}</tbody></table>`
    : '<div class="empty"><p class="muted">No users found.</p></div>'}
  <p class="tiny muted">Moderators can access moderation, reports and verification only. Only admins reach businesses, users, settings, analytics and the audit log. Permissions are enforced on the server.</p>`, msg);
}

function adminSettings({ user, categories, reviewMin, msg }) {
  const cats = categories.map(c => `
    <tr><td>${esc(c.name)}</td><td class="cat-act"><form method="post" action="/admin/category/${c.id}/delete" class="cat-del">${confirmBox('confirm', 'delete')}<button class="btn-mini">Delete</button></form></td></tr>`).join('');
  return admPage(user, 'settings', 'Platform settings', `
  <div class="adm-cols">
    <div class="card adm-block">
      <h3>Categories</h3>
      <table class="adm-table"><tbody>${cats}</tbody></table>
      <form method="post" action="/admin/category" class="adm-decision">
        <input name="name" class="mini-input" placeholder="New category" required maxlength="60">
        <button class="btn-mini btn-mini-g">Add</button>
      </form>
    </div>
    <div class="card adm-block">
      <h3>Review rules</h3>
      <form method="post" action="/admin/setting/review_min" class="form">
        <div class="f-row"><label>Minimum review length (characters)</label><input type="number" name="value" min="0" max="1000" value="${esc(reviewMin)}"></div>
        <button class="btn-mini btn-mini-g" type="submit">Save rule</button>
      </form>
      <p class="tiny muted">Never allow businesses to pay to remove negative reviews or raise ratings — this is a fixed platform rule.</p>
    </div>
  </div>`, msg);
}

function adminAnalytics({ user, stats, daily, verTotals, msg }) {
  const max = Math.max(1, ...daily.map(d => Math.max(d.signups, d.reviews, d.businesses)));
  const bars = (field) => daily.map(d =>
    `<div class="bar" title="${d.day}: ${d[field]}"><span style="height:${Math.round(d[field] / max * 100)}%"></span><i>${d[field]}</i></div>`).join('');
  const conv = verTotals.total ? Math.round(verTotals.approved / verTotals.total * 100) : 0;
  return admPage(user, 'analytics', 'Analytics & growth', `
  <div class="stat-tiles">
    <a class="stat-tile" href="/admin/users"><b>${stats.users}</b><span>Total users</span></a>
    <a class="stat-tile" href="/admin/businesses"><b>${stats.businesses}</b><span>Active businesses</span></a>
    <a class="stat-tile" href="/admin/moderation"><b>${stats.reviews}</b><span>Published reviews</span></a>
    <a class="stat-tile" href="/admin/verifications"><b>${conv}%</b><span>Verification conversion</span></a>
    <a class="stat-tile" href="/admin/reports"><b>${stats.openReports}</b><span>Open reports</span></a>
  </div>
  <div class="adm-cols">
    <div class="card adm-block"><h3>New signups (14 days)</h3><div class="bar-chart">${bars('signups')}</div></div>
    <div class="card adm-block"><h3>Reviews published (14 days)</h3><div class="bar-chart">${bars('reviews')}</div></div>
  </div>
  <p class="tiny muted">Search demand and premium plan tracking arrive with monetisation (roadmap P3).</p>`, msg);
}

function adminAudit({ user, entries, msg }) {
  const rows = entries.map(a => `
    <tr><td class="muted small">${esc(a.created_at.replace('T', ' ').slice(0, 19))}</td>
    <td>${esc(a.actor_email)} <span class="muted small">(${esc(a.actor_role || '')})</span></td>
    <td><b>${esc(a.action)}</b></td>
    <td>${esc(a.entity_type)} #${a.entity_id || '—'}</td>
    <td class="muted small">${esc((a.details || '').slice(0, 80))}</td></tr>`).join('');
  return admPage(user, 'audit', 'Audit log', `
  ${entries.length ? `<table class="adm-table"><thead><tr><th>When</th><th>Staff</th><th>Action</th><th>Entity</th><th>Details</th></tr></thead><tbody>${rows}</tbody></table>`
    : '<div class="empty"><p class="muted">No staff actions recorded yet.</p></div>'}`, msg);
}

// ---------- PUBLIC: report a scam / review ----------
function reportPage({ user, type, biz, reviewId, err }) {
  const isReview = type === 'review' && reviewId;
  return layout({ title: 'Report — The Legit Rank', user, seo: { desc: 'Report a scam, a suspicious business or a review on The Legit Rank.', path: '/report', noindex: true }, content: `
  <section class="page-head"><div class="wrap narrow">
    <h1 class="sec">${isReview ? 'Report a review' : 'Report a scam or problem'}</h1>
    <p class="sec-sub muted">${t('rep.sub')}</p>
    ${err ? `<div class="form-err">${t('rep.err')}</div>` : ''}
    <form method="post" action="/report" class="form auth-card">
      <input type="hidden" name="type" value="${esc(type)}">
      <input type="hidden" name="biz" value="${esc(biz || '')}">
      <input type="hidden" name="review_id" value="${esc(reviewId || '')}">
      ${biz ? `<div class="f-row"><label>${t('rep.biz')}</label><input value="${esc(biz)}" disabled></div>` : ''}
      <div class="f-row"><label for="det">${t('rep.details')}</label><textarea id="det" name="details" rows="5" required maxlength="2000" placeholder="${esc(tRaw('rep.detailsPh'))}"></textarea></div>
      <div class="f-row"><label for="ct">${t('rep.contact')}</label><input id="ct" name="contact" maxlength="120" placeholder="${esc(tRaw('rep.contactPh'))}"></div>
      <button class="btn btn-green w100" type="submit">${t('rep.submit')} →</button>
    </form>
    <p class="tiny muted center" style="margin-top:14px">${t('rep.note')}</p>
  </div></section>` });
}

// ---------- 404 ----------
function notFound({ user }) {
  return layout({ title: 'Not found — The Legit Rank', user, seo: { desc: 'This page could not be found on The Legit Rank.', path: '/404', noindex: true }, content: `
  <section class="page-head"><div class="wrap narrow center">
    <h1 class="sec">404</h1>
    <p class="muted">The page you're looking for doesn't exist.</p>
    <p><a class="btn btn-green" href="/">The Legit Rank →</a></p>
  </div></section>` });
}

// ---------- SELLER ONBOARDING LANDING PAGE ----------
// The homepage is written for buyers. This is the seller side of the same
// story: what a business gets, how verification works, what the rules are.
function sellerPage({ user, stats = {} }) {
  const n = (v) => Number(v || 0).toLocaleString('en-US');
  return layout({ title: 'List your business — The Legit Rank',
    seo: { desc: 'Put your business in front of buyers who check before they pay. A free public profile, a verified badge, and a right of reply on every review.', path: '/for-businesses' },
    content: `
  <section class="page-head"><div class="wrap">
    <p class="kicker">For businesses</p>
    <h1 class="sec">Your next customer is checking you out right now.</h1>
    <p class="sec-sub">Buyers here look a business up before they pay. A free profile puts your side of the story next to your reviews, so what people find is the whole record, not one bad afternoon.</p>
    <p class="seller-cta"><a class="btn btn-green" href="/businesses/new">Add your business, free →</a> <a class="btn btn-white" href="/search">Already listed? Find and claim it</a></p>
    <p class="muted small">${n(stats.businesses)} businesses listed</p>
  </div></section>

  <section class="steps"><div class="wrap pitch">
    <div class="pitch-head">
      <h2 class="sec">Three steps, about ten minutes.</h2>
      <p class="sec-sub">No website, no marketing budget, nobody's permission needed. You need your business details and something that proves the business is yours.</p>
      ${user ? '' : '<p><a class="btn btn-green" href="/signup">Create a free account →</a></p>'}
    </div>
    <ul class="pitch-list">
      <li><h3>1. Create or claim your profile</h3><p>Add the business in a couple of minutes: name, category, city, phone, website. Already on the site? Search for it and claim it as the owner instead of creating a duplicate.</p></li>
      <li><h3>2. Prove it is yours</h3><p>Send your business registration number and an ID. A person checks them, then your profile carries the Verified badge buyers look for before sending money.</p></li>
      <li><h3>3. Answer your reviews</h3><p>Every review has a reply box for the owner. Answer publicly and calmly, and the next buyer reads a business that shows up.</p></li>
    </ul>
  </div></section>

  <section class="steps"><div class="wrap">
    <h2 class="sec">What the free profile gives you</h2>
    <p class="sec-sub">All of it, with no paid tier that changes your rating.</p>
    <ul class="pitch-list">
      <li><h3>A public page buyers can find</h3><p>Your ratings, every review, your photos, phone, website and your replies on one page that search engines index.</p></li>
      <li><h3>Presence where buyers search</h3><p>Your listing appears in its category and city pages, which is where most buying decisions start.</p></li>
      <li><h3>The Verified badge</h3><p>Shown once your registration and ID check out. It is the difference between a listing and a business someone trusts with money.</p></li>
      <li><h3>A right of reply</h3><p>You can answer any review, publicly, forever. You cannot delete it, which is exactly why buyers believe what they read here.</p></li>
    </ul>
  </div></section>

  <section class="steps"><div class="wrap narrow">
    <h2 class="sec">The rules we keep</h2>
    <p class="sec-sub">Worth knowing before you join, because they protect you too.</p>
    <ul class="pitch-list">
      <li><h3>Reviews are never for sale</h3><p>Nobody can buy, edit or delete a review. Not you, not a competitor, not us.</p></li>
      <li><h3>You always get to answer</h3><p>One reply per review, shown under it, signed as the owner.</p></li>
      <li><h3>Rule-breaking reviews can be appealed</h3><p>Abuse, spam, or a review from someone who never bought can be reported and taken down after a check.</p></li>
      <li><h3>Your data stays yours</h3><p>You can ask us to remove your profile at any time.</p></li>
    </ul>
  </div></section>

  <section class="steps"><div class="wrap narrow">
    <h2 class="sec">Questions sellers ask</h2>
    <ul class="pitch-list">
      <li><h3>Is it really free?</h3><p>Yes. Listing, the profile page, replies and verification cost nothing.</p></li>
      <li><h3>My business is already listed. Can I take it over?</h3><p>Yes. Search for it, open the page and choose to claim it. Once your documents check out, the listing moves under your account and you control the details.</p></li>
      <li><h3>Can I remove a bad review?</h3><p>No. You can reply to it, and appeal it if it breaks the rules. Buyers stay because the scores are not for sale.</p></li>
      <li><h3>How long does verification take?</h3><p>Usually a day or two after your documents arrive, done by a person, not a script.</p></li>
      <li><h3>Do I need a website?</h3><p>No. A phone number and a city are enough to start.</p></li>
    </ul>
  </div></section>

  <div class="band"><div class="wrap">
    <h2>Put your reputation to work.</h2>
    <p>${n(stats.businesses)} businesses already have a page here. Yours takes ten minutes.</p>
    <a class="btn btn-white" href="/businesses/new">Add your business, free →</a>
  </div></div>` });
}

module.exports = { layout, home, sellerPage, searchPage, categoryPage, placePage, businessPage, reviewForm, writeReviewPage, loginPage, signupPage,
  addBizPage, claimPage, dashboard, bizManagePage, verifyPage, deleteReviewPage, reviewPage, notFound, stars, bizCard, termsPage, privacyPage, cookiesPage,
  adminOverview, adminBusinesses, adminBusinessDetail, adminVerifications, adminModeration,
  adminReports, adminReportCase, adminUsers, adminSettings, adminAnalytics, adminAudit, reportPage, admPage, comparePage };

// ---------- EMBEDDABLE REVIEWS WIDGET ----------
// A standalone page, meant to be framed by somebody else's website. It is the
// only page in the app that opts out of the frame-ancestors ban (sendEmbed in
// server.js), so it must never contain anything private: name, rating, public
// reviews, and a link back to the profile.
function embedPage({ data, theme, base }) {
  const dark = theme === 'dark';
  const b = data.business;
  const row = r => `
      <li class="rev">
        <div class="rh"><span class="st">${stars(r.rating)}</span><span class="dt">${new Date(r.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
        ${r.title ? `<b class="rt">${esc(r.title)}</b>` : ''}
        <p class="rb">${esc(r.body)}</p>
        <span class="ra">${esc(r.author)}</span>
      </li>`;
  return `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(b.name)} reviews — The Legit Rank</title>
<style>
  :root{--bg:#fff;--fg:#12161a;--mut:#5b6672;--line:#e6eaee;--star:#e8a400;--brand:#0f7a4a}
  body.dark{--bg:#12161a;--fg:#f2f5f7;--mut:#9aa7b2;--line:#242c33;--star:#ffc53d;--brand:#4ade80}
  *{box-sizing:border-box}
  html,body{margin:0;background:var(--bg);color:var(--fg);
    font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
  #lr-embed{padding:14px 16px}
  .hd{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap;
    padding-bottom:10px;border-bottom:1px solid var(--line)}
  .nm{font-size:15px;font-weight:700;margin:0;line-height:1.25}
  .agg{font-size:13px;color:var(--mut);white-space:nowrap}
  .agg b{color:var(--fg);font-size:15px}
  .vf{display:inline-block;margin-left:6px;font-size:11px;font-weight:700;color:var(--brand)}
  ul{list-style:none;margin:0;padding:0}
  .rev{padding:12px 0;border-bottom:1px solid var(--line)}
  .rev:last-child{border-bottom:0}
  .rh{display:flex;justify-content:space-between;gap:8px;font-size:12px}
  .st{color:var(--star);letter-spacing:1px;font-size:13px}
  .dt{color:var(--mut)}
  .rt{display:block;margin:4px 0 2px;font-size:13.5px}
  .rb{margin:4px 0 4px;font-size:13px;line-height:1.5;color:var(--fg);opacity:.92}
  .ra{font-size:12px;color:var(--mut)}
  .ft{padding-top:10px;font-size:12px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
  .ft a{color:var(--brand);text-decoration:none;font-weight:600}
  .empty{padding:18px 0;color:var(--mut);font-size:13px}
</style></head>
<body class="${dark ? 'dark' : ''}">
<div id="lr-embed" data-api="${esc(base)}/api/embed/${esc(b.slug)}">
  <div class="hd">
    <h2 class="nm">${esc(b.name)}${b.verified ? '<span class="vf">✓ Verified</span>' : ''}</h2>
    <div class="agg"><b>${data.rating ? data.rating.toFixed(1) : '—'}</b> · ${data.count} review${data.count === 1 ? '' : 's'}</div>
  </div>
  <ul id="lr-list">${data.reviews.length ? data.reviews.map(row).join('') : '<li class="empty">No reviews yet.</li>'}</ul>
  <div class="ft">
    <a href="${esc(base)}/business/${esc(b.slug)}" target="_blank" rel="noopener">Read all reviews</a>
    <a href="${esc(base)}/" target="_blank" rel="noopener">Powered by The Legit Rank</a>
  </div>
</div>
<script src="/embed-client.js" defer></script>
</body></html>`;
}

module.exports.embedPage = embedPage;
