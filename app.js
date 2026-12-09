/* ───────────── reading nook ─────────────
   a cosy little book organizer: reading now, up next, finished,
   recommendations, passing books between readers, and honest takes. */

'use strict';

const STORAGE_KEY = 'reading-nook.v1';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const todayISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const fmtDate = iso => iso ? new Date(iso + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
const thisYear = () => new Date().getFullYear();
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

const SWATCHES = ['#b8a6e0', '#f2a488', '#a8c3a0', '#9cc3dc', '#eea3b5', '#f1d48a', '#9fd3c1', '#c9a27e', '#8fa3c9', '#d7a6c9'];
const READER_EMOJI = ['🐻', '🦊', '🐰', '🐱', '🦉', '🐸', '🐼', '🦔', '🐌', '🌷', '🍄', '🌙'];
const GENRES = ['Fiction', 'Fantasy', 'Romance', 'Mystery', 'Sci-fi', 'Classic', 'Literary', 'Horror', 'Non-fiction', 'Memoir', 'Poetry', 'Young adult', 'Graphic novel', 'Other'];

const STATUS = {
  reading: { label: 'reading now', ico: '❧' },
  next: { label: 'up next', ico: '☰' },
  finished: { label: 'finished', ico: '✓' },
  dnf: { label: "didn't finish", ico: '⤫' },
  saved: { label: 'saved for later', ico: '✿' },
  wish: { label: 'wishlist', ico: '♡' },
};

// palettes: each one is a light ("day") or dark ("night") base with its own colours
const THEMES = {
  day: { label: 'paper', mode: 'day', note: 'warm paper, the classic', sw: ['#f6efe6', '#f2a488', '#b8a6e0', '#a8c3a0'] },
  night: { label: 'lamplight', mode: 'night', note: 'dusky indigo, the classic', sw: ['#1c1a29', '#eb9d84', '#a996dc', '#e2c475'] },
  autumn: { label: 'autumn', mode: 'day', note: 'pumpkin, cinnamon, crunchy leaves', sw: ['#f6ead9', '#d9824f', '#b9603a', '#e0b25c'] },
  sakura: { label: 'sakura', mode: 'day', note: 'blossom pink and soft green tea', sw: ['#fcf1f3', '#e88fa6', '#c7a0d6', '#9cc59a'] },
  meadow: { label: 'meadow', mode: 'day', note: 'sunlit grass and wildflowers', sw: ['#eef3e4', '#86ad73', '#f0c96a', '#e79aa5'] },
  forest: { label: 'forest cabin', mode: 'night', note: 'pine, moss and firelight', sw: ['#16201b', '#7fae8a', '#e2b86a', '#c97c5d'] },
  library: { label: 'old library', mode: 'night', note: 'mahogany shelves and candle glow', sw: ['#1f1715', '#c98a5e', '#b5485d', '#e2c475'] },
  harbour: { label: 'rainy harbour', mode: 'night', note: 'slate blue, sea glass and fog', sw: ['#141c26', '#86b3d1', '#8fd0c0', '#e091a6'] },
};

// ── the honest take: a word-based "cup of tea" verdict, plus the questions people actually want answered
const VERDICTS = [
  { k: 'favourite', label: 'new favourite', short: 'new favourite', fill: 100, c: 'var(--rose)', w: 3, cup: '♥' },
  { k: 'loved', label: 'my cup of tea', short: 'my cup of tea', fill: 80, c: 'var(--peach)', w: 2, cup: '☕︎' },
  { k: 'liked', label: 'nice & warm', short: 'nice & warm', fill: 60, c: 'var(--butter)', w: 1, cup: '☕︎' },
  { k: 'meh', label: 'lukewarm', short: 'lukewarm', fill: 38, c: 'var(--sky)', w: 0, cup: '☕︎' },
  { k: 'notforme', label: 'not my cup of tea', short: 'not for me', fill: 18, c: 'var(--lavender)', w: -1, cup: '☕︎' },
  { k: 'cold', label: 'gone cold', short: 'gone cold', fill: 4, c: 'var(--muted)', w: -2, cup: '❄︎' },
];
const V = Object.fromEntries(VERDICTS.map(v => [v.k, v]));
const VALUE = { buy: { label: 'worth buying', c: 'var(--sage)', good: true }, borrow: { label: 'borrow it / library', c: 'var(--butter)' }, skip: { label: 'skip it', c: 'var(--danger)', bad: true } };
const HYPE = { under: { label: 'underrated', good: true }, lived: { label: 'lives up to it' }, over: { label: 'overhyped', bad: true }, none: { label: 'no hype to judge' } };
const REREAD = { yes: { label: 'would reread', good: true }, maybe: { label: 'maybe someday' }, no: { label: 'once was enough', bad: true } };
const PACE = { slow: 'slow burn', steady: 'steady', fast: 'page-turner' };
const FINISHED = { all: 'read it all', skimmed: 'skimmed parts', dnf: "didn't finish" };
const MOODS = ['cozy', 'funny', 'heartwarming', 'hopeful', 'romantic', 'thoughtful', 'adventurous', 'tense', 'dark', 'sad', 'spooky', 'slow', 'confusing'];
const MOOD_C = { cozy: '#f2a488', funny: '#f1d48a', heartwarming: '#eea3b5', hopeful: '#9fd3c1', romantic: '#eea3b5', thoughtful: '#b8a6e0', adventurous: '#a8c3a0', tense: '#9cc3dc', dark: '#8f87a8', sad: '#9cc3dc', spooky: '#8fa3c9', slow: '#c9a27e', confusing: '#d7a6c9' };

// ───────────── native bridge / storage ─────────────
const native = window.webkit?.messageHandlers?.bridge;
const send = msg => { try { native && native.postMessage(msg); } catch (e) { /* ignore */ } };

const ui = { view: 'home', search: '', reviewFilter: 'all', modalRefresh: null };

function blankState() {
  const first = { id: uid(), name: 'reader', emoji: '🐻', color: '#f2a488' };
  return { version: 2, settings: { theme: 'auto', ambient: true }, me: first.id, readers: [first], books: [], shelf: [], takes: [], passes: [], quotes: [], welcomed: false };
}

function blankTake(readerId, bookId) {
  return { id: uid(), readerId, bookId, verdict: '', value: '', hype: '', reread: '', pace: '', finished: 'all', dnfAt: '', moods: [], truth: '', forWho: '', headsUp: '', createdAt: todayISO(), updatedAt: todayISO() };
}

function normalize(s) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.books) || !Array.isArray(s.readers) || !s.readers.length) return null;
  s.settings = Object.assign({ theme: 'auto', ambient: true }, s.settings || {});
  s.readers = s.readers.filter(r => r && r.id).map(r => Object.assign({ name: 'reader', emoji: '🐻', color: SWATCHES[0] }, r));
  if (!s.readers.some(r => r.id === s.me && !r.guest)) s.me = (s.readers.find(r => !r.guest) || s.readers[0]).id;
  s.books = s.books.filter(b => b && b.id).map(b => {
    const x = Object.assign({ title: 'untitled', author: '', genre: 'Other', pages: 0, color: SWATCHES[0], year: '', blurb: '', coverUrl: '', series: '', seriesNum: '', tags: [] }, b);
    x.tags = Array.isArray(x.tags) ? x.tags.map(String).filter(Boolean) : [];
    return x;
  });
  s.shelf = (Array.isArray(s.shelf) ? s.shelf : []).filter(e => e && STATUS[e.status]).map(e => Object.assign({ wishNote: '' }, e));
  s.quotes = (Array.isArray(s.quotes) ? s.quotes : []).filter(q => q && q.id && q.bookId && q.text);
  if (s.welcomed === undefined) s.welcomed = true;
  if (!THEMES[s.settings.theme] && s.settings.theme !== 'auto') s.settings.theme = 'auto';
  s.takes = (Array.isArray(s.takes) ? s.takes : []).filter(t => t && t.bookId).map(t => Object.assign(blankTake(t.readerId, t.bookId), t, { moods: Array.isArray(t.moods) ? t.moods : [] }));
  s.passes = Array.isArray(s.passes) ? s.passes : [];
  return s;
}

function loadState() {
  let raw = null;
  if (native) raw = window.__INITIAL_DATA__;
  else { try { raw = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch (e) { /* ignore */ } }
  return normalize(raw) || blankState();
}

let state = loadState();
let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const json = JSON.stringify(state);
    if (native) send({ type: 'save', data: json });
    else { try { localStorage.setItem(STORAGE_KEY, json); } catch (e) { /* ignore */ } }
  }, 200);
}
const commit = () => { save(); render(); };

// ───────────── derived data ─────────────
const book = id => state.books.find(b => b.id === id);
const reader = id => state.readers.find(r => r.id === id);
const me = () => reader(state.me);
const realReaders = () => state.readers.filter(r => !r.guest);
const entry = (bookId, rid = state.me) => state.shelf.find(e => e.bookId === bookId && e.readerId === rid);
const takeOf = (bookId, rid = state.me) => state.takes.find(t => t.bookId === bookId && t.readerId === rid && t.verdict);
const takesFor = bookId => state.takes.filter(t => t.bookId === bookId && t.verdict && reader(t.readerId));
const myQuotes = () => state.quotes.filter(q => q.readerId === state.me);
const quotesFor = bookId => state.quotes.filter(q => q.bookId === bookId && reader(q.readerId));
const allTags = () => Object.entries(state.books.flatMap(b => b.tags || []).reduce((m, t) => (m[t] = (m[t] || 0) + 1, m), {})).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
const seriesLabel = b => b.series ? `${b.series}${b.seriesNum ? ` #${b.seriesNum}` : ''}` : '';
const parseTags = str => [...new Set(String(str).split(',').map(t => t.trim().toLowerCase()).filter(Boolean))].slice(0, 20);
const inbox = () => state.passes.filter(p => p.to === state.me && !p.dismissed && book(p.bookId));

function matches(b) {
  const q = ui.search.trim().toLowerCase(); if (!q) return true;
  return [b.title, b.author, b.genre, b.year, b.series, ...(b.tags || [])].join(' ').toLowerCase().includes(q);
}
function mine(status) {
  const list = state.shelf.filter(e => e.readerId === state.me && (Array.isArray(status) ? status.includes(e.status) : e.status === status))
    .map(e => ({ e, b: book(e.bookId) })).filter(x => x.b && matches(x.b));
  if (status === 'next' || status === 'wish') list.sort((a, b) => a.e.order - b.e.order);
  else if (status === 'reading') list.sort((a, b) => (b.e.startedAt || '').localeCompare(a.e.startedAt || ''));
  else list.sort((a, b) => (b.e.finishedAt || '').localeCompare(a.e.finishedAt || ''));
  return list;
}
const pct = (e, b) => b.pages ? clamp(Math.round((e.page || 0) / b.pages * 100), 0, 100) : 0;

function setStatus(bookId, status, extra = {}) {
  let e = entry(bookId);
  if (!e) { e = { readerId: state.me, bookId, status, page: 0, startedAt: '', finishedAt: '', order: 0, why: '', wishNote: '' }; state.shelf.push(e); }
  const b = book(bookId);
  e.status = status;
  if (status === 'reading' && !e.startedAt) e.startedAt = todayISO();
  if (status === 'next' || status === 'wish') e.order = Math.max(0, ...state.shelf.filter(x => x.readerId === state.me && x.status === status && x !== e).map(x => x.order || 0)) + 1;
  if (status === 'finished') { e.finishedAt = todayISO(); if (b?.pages) e.page = b.pages; }
  if (status === 'dnf') e.finishedAt = todayISO();
  Object.assign(e, extra);
  return e;
}
function removeFromShelf(bookId) { state.shelf = state.shelf.filter(e => !(e.bookId === bookId && e.readerId === state.me)); }

function consensus(bookId) {
  const ts = takesFor(bookId);
  const count = (k, v) => ts.filter(t => t[k] === v).length;
  return {
    n: ts.length,
    value: { buy: count('value', 'buy'), borrow: count('value', 'borrow'), skip: count('value', 'skip') },
    reread: count('reread', 'yes'),
    over: count('hype', 'over'), under: count('hype', 'under'),
    dnf: count('finished', 'dnf'),
    score: ts.reduce((s, t) => s + (V[t.verdict]?.w || 0), 0),
    moods: Object.entries(ts.flatMap(t => t.moods).reduce((m, x) => (m[x] = (m[x] || 0) + 1, m), {})).sort((a, b) => b[1] - a[1]).map(x => x[0]),
  };
}

function recommendations() {
  const lovedMoods = new Set(state.takes.filter(t => t.readerId === state.me && ['favourite', 'loved'].includes(t.verdict)).flatMap(t => t.moods));
  const out = [];
  for (const b of state.books) {
    if (entry(b.id) || !matches(b)) continue;
    const others = takesFor(b.id).filter(t => t.readerId !== state.me);
    if (!others.length) continue;
    let score = 0; const shared = new Set();
    for (const t of others) {
      score += (V[t.verdict]?.w || 0) + (t.value === 'buy' ? 1 : t.value === 'borrow' ? .5 : t.value === 'skip' ? -1 : 0);
      t.moods.forEach(m => lovedMoods.has(m) && shared.add(m));
    }
    score += shared.size * .5;
    if (score <= .5) continue;
    const best = others.slice().sort((a, b) => (V[b.verdict]?.w || 0) - (V[a.verdict]?.w || 0))[0];
    out.push({ b, score, best, shared: [...shared] });
  }
  return out.sort((a, b) => b.score - a.score);
}

// ───────────── small renderers ─────────────
function coverHTML(b, size = '', action = 'open') {
  if (!b) return '';
  const img = b.coverUrl ? `<img src="${esc(b.coverUrl)}" alt="" loading="lazy" onerror="this.remove()">` : '';
  return `<div class="cover ${size}" style="--c:${esc(b.color)}" data-action="${action}" data-id="${b.id}" title="${esc(b.title)}">
    <span class="orn">❦</span>${size === 'sm' ? '' : `<span class="ct">${esc(b.title)}</span><span class="ca">${esc(b.author)}</span>`}${img}</div>`;
}
const avatar = (r, size = '') => r ? `<span class="avatar ${size}" style="--c:${esc(r.color)}" title="${esc(r.name)}">${esc(r.emoji)}</span>` : '';
const mugMeter = v => `<span class="mug-wrap"><span class="mug-meter"><i style="height:${v.fill}%; --c:${v.c}; background:${v.c}"></i></span></span>`;
const verdictHTML = k => { const v = V[k]; return v ? `<span class="verdict">${mugMeter(v)}${esc(v.label)}</span>` : ''; };
const moodChips = moods => `<div class="moods">${moods.map(m => `<span class="chip" style="--c:${MOOD_C[m] || 'var(--line)'}">${esc(m)}</span>`).join('')}</div>`;
const progressBar = p => `<div class="progress"><span style="width:${p}%"></span></div>`;
const emptyHTML = (art, h, p, cls = '') => `<div class="empty ${cls}"><div class="art">${art}</div><h4>${h}</h4><p>${p}</p></div>`;

function takeHTML(t, { showBook = false, compact = false } = {}) {
  const r = reader(t.readerId), b = book(t.bookId);
  const cell = (k, label, val, meta) => val ? `<div class="take-cell ${meta?.good ? 'good' : meta?.bad ? 'bad' : ''}"><div class="k">${k}</div><div class="v">${esc(label)}</div></div>` : '';
  const finishedLabel = t.finished === 'dnf' ? `didn't finish${t.dnfAt ? ` (p. ${esc(t.dnfAt)})` : ''}` : FINISHED[t.finished];
  return `<div class="take" style="--c:${V[t.verdict]?.c}">
    <div class="take-head">
      ${avatar(r, 'sm')}<span class="muted" style="font-size:12px">${esc(r?.name)}${r?.guest ? ' · via share code' : ''}${showBook ? '' : ` · ${fmtDate(t.updatedAt)}`}</span>
      <span class="grow"></span>${verdictHTML(t.verdict)}
    </div>
    ${t.truth ? `<p class="take-quote">${esc(t.truth)}</p>` : ''}
    ${compact ? '' : `<div class="take-grid">
      ${cell('money', VALUE[t.value]?.label, t.value, VALUE[t.value])}
      ${cell('hype', HYPE[t.hype]?.label, t.hype, HYPE[t.hype])}
      ${cell('reread', REREAD[t.reread]?.label, t.reread, REREAD[t.reread])}
      ${cell('pace', PACE[t.pace], t.pace)}
      ${cell('finished?', finishedLabel, t.finished, t.finished === 'dnf' ? { bad: true } : null)}
    </div>
    ${t.forWho ? `<div style="font-size:13px"><span class="muted">perfect for</span> ${esc(t.forWho)}</div>` : ''}
    ${t.headsUp ? `<div class="heads-up"><b>heads up:</b> ${esc(t.headsUp)}</div>` : ''}`}
    ${t.moods.length ? moodChips(t.moods) : ''}
  </div>`;
}

function consensusHTML(bookId) {
  const c = consensus(bookId);
  if (!c.n) return '';
  const pc = x => Math.round(x / c.n * 100);
  const verdictCounts = VERDICTS.map(v => ({ v, n: takesFor(bookId).filter(t => t.verdict === v.k).length })).filter(x => x.n);
  return `<div class="panel" style="padding:14px 16px">
    <h3>what ${c.n} reader${c.n > 1 ? 's' : ''} honestly thought</h3>
    <div class="consensus">
      <div><div class="muted" style="font-size:12px">buy, borrow or skip?</div>
        <div class="bar3"><span style="width:${pc(c.value.buy)}%;background:var(--sage)"></span><span style="width:${pc(c.value.borrow)}%;background:var(--butter)"></span><span style="width:${pc(c.value.skip)}%;background:var(--danger)"></span></div>
        <div class="legend"><span><b style="--c:var(--sage)"></b>${c.value.buy} buy</span><span><b style="--c:var(--butter)"></b>${c.value.borrow} borrow</span><span><b style="--c:var(--danger)"></b>${c.value.skip} skip</span></div></div>
      <div><div class="muted" style="font-size:12px">the cup of tea</div>
        <div style="display:flex;flex-direction:column;gap:2px;margin-top:6px;font-size:12.5px">${verdictCounts.map(x => `<span>${x.n} × ${verdictHTML(x.v.k)}</span>`).join('')}</div></div>
      <div><div class="muted" style="font-size:12px">the quick truths</div>
        <div style="display:flex;flex-direction:column;gap:3px;margin-top:6px;font-size:12.5px">
          <span>${c.reread} of ${c.n} would reread</span>
          ${c.over ? `<span>${c.over} found it overhyped</span>` : ''}${c.under ? `<span>${c.under} think it's underrated</span>` : ''}
          ${c.dnf ? `<span style="color:var(--danger)">${c.dnf} didn't finish</span>` : ''}
        </div></div>
    </div>
    ${c.moods.length ? `<div style="margin-top:10px">${moodChips(c.moods.slice(0, 6))}</div>` : ''}
  </div>`;
}

// ───────────── chrome: nav, deck, reader pill ─────────────
function renderChrome() {
  const r = me();
  $('#readerPill').innerHTML = `${avatar(r)}<div><div class="who">${esc(r.name)}</div><div class="sw">switch reader</div></div><span class="chev">⌄</span>`;
  $$('#nav button').forEach(b => b.classList.toggle('active', b.dataset.view === ui.view));
  const n = { reading: mine('reading').length, next: mine('next').length, finished: mine(['finished', 'dnf']).length, wish: mine('wish').length, quotes: state.quotes.filter(q => q.readerId === state.me).length };
  const unseen = inbox().filter(p => !p.seen).length;
  $$('#nav .count').forEach(c => {
    const k = c.dataset.count;
    if (k === 'recs') { c.textContent = unseen || ''; c.classList.toggle('hot', !!unseen); }
    else c.textContent = n[k] || '';
  });

  const cur = mine('reading')[0];
  const stack = mine(['finished']).slice(0, 5).map(x => `<i style="--c:${esc(x.b.color)};width:${44 + (x.b.title.length % 5) * 7}px"></i>`).join('');
  $('#deck').innerHTML = `
    <div class="corner">
      <div class="lamp"><div class="glow"></div><div class="shade"></div></div>
      <div class="stack">${stack || '<i style="--c:var(--line);width:50px"></i>'}</div>
      <span class="steam s1"></span><span class="steam s2"></span><span class="steam s3"></span>
      <div class="mug"></div>
      <div class="shelf-board"></div>
    </div>
    ${cur ? `<div class="now">open on the armchair</div>
      <div class="t" data-action="open" data-id="${cur.b.id}">${esc(cur.b.title)}</div>
      ${progressBar(pct(cur.e, cur.b))}
      <div class="pg">${cur.b.pages ? `page ${cur.e.page || 0} of ${cur.b.pages}` : 'no page count'}</div>`
    : `<div class="now">nothing open</div><div class="t" style="font-size:13px" data-action="view" data-view="next">pick something from up next ›</div>`}`;

  const th = state.settings.theme;
  $$('.seg [data-theme-set]').forEach(b => b.classList.toggle('on', b.dataset.themeSet === th));
  const tl = th === 'auto' ? (native ? 'match my Mac' : 'match my device') : THEMES[th]?.label;
  $('#themeBtn').textContent = `theme: ${tl} ✿`;
  $('#ambientBtn').textContent = `ambience: ${state.settings.ambient ? 'on' : 'off'}`;
}

// ───────────── views ─────────────
const VIEWS = {
  home: {
    title: () => `hello, ${me().name}`,
    sub: () => { const h = new Date().getHours(); return h < 12 ? 'a fresh pot and a quiet morning' : h < 18 ? 'an afternoon for a chapter or two' : 'lamp on, blanket out, one more chapter'; },
    render() {
      const reading = mine('reading'), next = mine('next'), y = String(thisYear());
      const doneYear = mine('finished').filter(x => (x.e.finishedAt || '').startsWith(y));
      const pages = doneYear.reduce((s, x) => s + (+x.b.pages || 0), 0) + reading.reduce((s, x) => s + (+x.e.page || 0), 0);
      const notes = inbox();
      const recent = state.takes.filter(t => t.verdict && reader(t.readerId) && book(t.bookId) && matches(book(t.bookId))).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 4);
      const cur = reading[0];
      return `
        ${!state.books.length ? `<div class="panel getting-started">
          <div class="gs-art">🕯️📖🍂</div>
          <div class="grow"><h2>your nook is ready</h2><p class="muted">It's empty for now: a fresh shelf, a full teapot. Here's how to start:</p>
            <div class="gs-steps">
              <button class="gs-step" data-action="new"><b>1</b><span><strong>add a book</strong><br>what you're reading now, next, or once loved</span></button>
              <button class="gs-step" data-action="new-wish"><b>2</b><span><strong>start a wishlist</strong><br>books you'd love to own one day</span></button>
              <button class="gs-step" data-action="paste-share"><b>3</b><span><strong>paste a share code</strong><br>if a friend sent you a book</span></button>
              <button class="gs-step" data-action="themes"><b>4</b><span><strong>pick a theme</strong><br>autumn, sakura, old library…</span></button>
            </div></div></div>` : ''}
        ${state.samples ? `<div class="banner panel" style="display:flex;gap:12px;align-items:center;padding:10px 14px;margin-bottom:16px;background:color-mix(in srgb,var(--butter) 24%,var(--surface));border-style:dashed">
          <span>✿</span><span class="grow">These are sample books, readers and takes so you can see how it all works.</span>
          <button class="btn small" data-action="clear-samples">clear samples</button></div>` : ''}
        <div class="stats">
          ${[['reading now', reading.length, 'var(--sage)', '❧', 'reading'], ['up next', next.length, 'var(--lavender)', '☰', 'next'], [`finished in ${y}`, doneYear.length, 'var(--peach)', '✓', 'finished'], [`pages in ${y}`, pages.toLocaleString(), 'var(--butter)', '✎', '']]
            .map(([l, n, c, i, v]) => `<div class="panel stat" style="--c:${c}" ${v ? `data-action="view" data-view="${v}"` : ''}><div class="blob"></div><span class="ico">${i}</span><div class="num">${n}</div><div class="lbl">${l}</div></div>`).join('')}
        </div>
        <div class="home-grid">
          ${cur ? `<div class="panel hero span" style="--c:${esc(cur.b.color)}">
              ${coverHTML(cur.b, 'lg')}
              <div class="grow">
                <div class="kicker">currently reading${reading.length > 1 ? ` · +${reading.length - 1} more` : ''}</div>
                <h2 data-action="open" data-id="${cur.b.id}">${esc(cur.b.title)}</h2>
                <div class="muted">${esc(cur.b.author)}</div>
                <div class="meta"><span class="chip" style="--c:${esc(cur.b.color)}">${esc(cur.b.genre)}</span>${cur.e.startedAt ? `<span class="chip outline">since ${fmtDate(cur.e.startedAt)}</span>` : ''}</div>
                ${pageBox(cur)}
              </div>
              <div class="pct"><div class="big">${pct(cur.e, cur.b)}<span style="font-size:24px">%</span></div><div class="muted" style="font-size:12px">${cur.b.pages ? `${Math.max(0, cur.b.pages - (cur.e.page || 0))} pages to go` : ''}</div></div>
            </div>`
          : `<div class="panel span">${emptyHTML('🛋️', 'the armchair is empty', next[0] ? `Up next is <b>${esc(next[0].b.title)}</b>. <button class="btn small primary" data-action="start" data-id="${next[0].b.id}">start reading</button>` : 'Add a book to get cosy.')}</div>`}
          <div class="panel">
            <h3>✉ passed to you<span class="spacer"></span><button class="link-btn" data-action="view" data-view="recs">all recs ›</button></h3>
            ${notes.length ? `<div class="notes">${notes.slice(0, 3).map(passHTML).join('')}</div>` : emptyHTML('✉', 'no notes yet', 'When another reader passes you a book, it lands here.', 'small')}
          </div>
          <div class="panel">
            <h3>☰ up next<span class="spacer"></span><button class="link-btn" data-action="view" data-view="next">the queue ›</button></h3>
            ${next.length ? `<div class="rows">${next.slice(0, 4).map((x, i) => `<div class="row">${coverHTML(x.b, 'sm')}<div class="grow"><div class="t">${i + 1}. ${esc(x.b.title)}</div><div class="s">${esc(x.e.why || x.b.author)}</div></div><div class="right"><button class="btn small" data-action="start" data-id="${x.b.id}">start</button></div></div>`).join('')}</div>`
            : emptyHTML('☰', 'queue is empty', 'Line up what you want to read next.', 'small')}
          </div>
          <div class="panel span">
            <h3>✎ fresh honest takes<span class="spacer"></span><button class="link-btn" data-action="view" data-view="reviews">all takes ›</button></h3>
            ${recent.length ? `<div class="review-list">${recent.map(t => `<div class="review-card">${coverHTML(book(t.bookId), 'md')}<div class="body"><h4 data-action="open" data-id="${t.bookId}">${esc(book(t.bookId).title)}</h4>${takeHTML(t, { showBook: true, compact: true })}</div></div>`).join('')}</div>`
            : emptyHTML('✎', 'no takes yet', 'Finish a book and tell the truth about it.', 'small')}
          </div>
        </div>`;
    },
  },

  reading: {
    title: () => 'reading now',
    sub: () => 'bookmarks in, pages turning',
    render() {
      const list = mine('reading');
      if (!list.length) return `<div class="panel">${emptyHTML('📖', 'nothing on the go', 'Start something from your up next queue, or add a new book.')}</div>`;
      return `<div class="read-grid">${list.map(x => `
        <div class="panel read-card" style="--c:${esc(x.b.color)}">
          ${coverHTML(x.b, 'md')}
          <div class="info">
            <h4 data-action="open" data-id="${x.b.id}">${esc(x.b.title)}</h4>
            <div class="by">${esc(x.b.author)}${x.e.startedAt ? ` · since ${fmtDate(x.e.startedAt)}` : ''}</div>
            ${x.b.series ? `<div class="series-line">❖ ${esc(seriesLabel(x.b))}</div>` : ''}
            ${progressBar(pct(x.e, x.b))}
            ${pageBox(x)}
            <div class="acts">
              <button class="btn small sage" data-action="finish" data-id="${x.b.id}">✓ finished it</button>
              <button class="btn small" data-action="dnf" data-id="${x.b.id}">didn't finish</button>
              <button class="btn small" data-action="add-quote" data-id="${x.b.id}">❝ save a quote</button>
              <button class="btn small ghost" data-action="pause" data-id="${x.b.id}">back to up next</button>
            </div>
          </div>
        </div>`).join('')}</div>`;
    },
  },

  next: {
    title: () => 'up next',
    sub: () => 'drag to reorder · the top one is calling your name',
    render() {
      const list = mine('next');
      if (!list.length) return `<div class="panel">${emptyHTML('☰', 'the queue is empty', 'Add a book, or save some from recommended.')}</div>`;
      return `<div class="queue">${list.map((x, i) => `
        <div class="panel q-item" draggable="true" data-drag="${x.b.id}">
          <span class="grip" title="drag">⋮⋮</span>
          <span class="q-num">${i + 1}</span>
          ${coverHTML(x.b, 'sm')}
          <div class="grow">
            <div class="t" data-action="open" data-id="${x.b.id}">${esc(x.b.title)}</div>
            <div class="muted" style="font-size:12.5px">${esc(x.b.author)}${x.b.pages ? ` · ${x.b.pages} pages` : ''}${x.b.series ? ` · ❖ ${esc(seriesLabel(x.b))}` : ''}</div>
            ${x.e.why ? `<div class="why">“${esc(x.e.why)}”</div>` : ''}
          </div>
          ${takesFor(x.b.id).length ? `<span class="chip outline" data-action="open" data-id="${x.b.id}" style="cursor:pointer">${takesFor(x.b.id).length} take${takesFor(x.b.id).length > 1 ? 's' : ''}</span>` : ''}
          <button class="icon-btn" data-action="move" data-id="${x.b.id}" data-dir="-1" title="move up">↑</button>
          <button class="icon-btn" data-action="move" data-id="${x.b.id}" data-dir="1" title="move down">↓</button>
          <button class="btn small primary" data-action="start" data-id="${x.b.id}">start reading</button>
        </div>`).join('')}</div>`;
    },
  },

  finished: {
    title: () => 'finished',
    sub: () => 'the shelf of done (and honestly not done)',
    render() {
      const done = mine('finished'), dnf = mine('dnf');
      if (!done.length && !dnf.length) return `<div class="panel">${emptyHTML('📚', 'an empty shelf, for now', 'Books you finish will line up here, with your honest take underneath.')}</div>`;
      const byYear = {};
      done.forEach(x => (byYear[(x.e.finishedAt || '').slice(0, 4) || 'someday'] ||= []).push(x));
      const spine = x => { const t = takeOf(x.b.id); return `<div class="shelf-book">${coverHTML(x.b, 'md')}<div class="verdict-badge">${t ? verdictHTML(t.verdict) : `<button class="link-btn" data-action="take" data-id="${x.b.id}">add your take</button>`}</div></div>`; };
      return `<div class="shelf-wrap">
        ${Object.keys(byYear).sort().reverse().map(y => `<div><div class="shelf-label">${y} · ${byYear[y].length} book${byYear[y].length > 1 ? 's' : ''}</div><div class="shelf">${byYear[y].map(spine).join('')}</div></div>`).join('')}
        ${dnf.length ? `<div><div class="shelf-label">didn't finish · and that's okay</div><div class="shelf">${dnf.map(spine).join('')}</div></div>` : ''}
      </div>`;
    },
  },

  recs: {
    title: () => 'recommended',
    sub: () => 'passed along by friends, and picks from other readers’ honest takes',
    render() {
      const notes = inbox(), saved = mine('saved'), recs = recommendations();
      inbox().forEach(p => { if (!p.seen) { p.seen = true; save(); } });
      return `
        <h2 class="section-h">passed to you <small>${notes.length || ''}</small></h2>
        ${notes.length ? `<div class="rec-grid">${notes.map(passHTML).join('')}</div>` : `<div class="panel">${emptyHTML('✉', 'no notes yet', 'When someone passes you a book (or you paste a share code), it shows up here.', 'small')}</div>`}
        <h2 class="section-h">saved for later <small>${saved.length || ''}</small></h2>
        ${saved.length ? `<div class="rec-grid">${saved.map(x => recCard(x.b, x.e.why ? `“${esc(x.e.why)}”` : 'saved for someday', true)).join('')}</div>` : `<div class="panel">${emptyHTML('✿', 'nothing saved', 'Hit “save for later” on any recommendation.', 'small')}</div>`}
        <h2 class="section-h">other readers loved these <small>based on honest takes &amp; the moods you love</small></h2>
        ${recs.length ? `<div class="rec-grid">${recs.map(r => {
          const who = reader(r.best.readerId);
          const why = `${esc(who.name)} says ${verdictHTML(r.best.verdict)}${r.best.value ? ` · ${esc(VALUE[r.best.value]?.label)}` : ''}${r.shared.length ? `<br><span class="muted">you tend to love ${r.shared.map(esc).join(', ')} books</span>` : ''}`;
          return recCard(r.b, why, false);
        }).join('')}</div>` : `<div class="panel">${emptyHTML('✿', 'nothing to suggest yet', 'Once other readers share honest takes on books you haven’t shelved, picks show up here.', 'small')}</div>`}`;
    },
  },

  wish: {
    title: () => 'wishlist',
    sub: () => 'books you’d love to own, with honest takes to check before you buy',
    render() {
      const list = mine('wish');
      if (!list.length) return `<div class="panel">${emptyHTML('♡', 'your wishlist is empty', 'Add books you’d love to buy someday. When you get one, it hops straight onto your up next pile.')}<div style="text-align:center;margin-top:-16px;padding-bottom:20px"><button class="btn primary" data-action="new-wish">＋ wish for a book</button></div></div>`;
      return `<div style="margin-bottom:14px"><button class="btn primary" data-action="new-wish">＋ wish for a book</button></div>
        <div class="rec-grid">${list.map(x => {
          const c = consensus(x.b.id);
          return `<div class="panel rec-card wish-card" style="--c:${esc(x.b.color)}">
            ${coverHTML(x.b, 'md')}
            <div class="info">
              <h4 data-action="open" data-id="${x.b.id}">${esc(x.b.title)}</h4>
              <div class="muted" style="font-size:12.5px">${esc(x.b.author)}${x.b.series ? ` · ❖ ${esc(seriesLabel(x.b))}` : ''}</div>
              <div class="why">${c.n ? `<b>readers say:</b> ${c.value.buy} buy · ${c.value.borrow} borrow · ${c.value.skip} skip${c.over ? ` · ${c.over} overhyped` : ''}` : '<span class="muted">no honest takes yet</span>'}</div>
              <label class="wish-note"><span>♡</span><input data-wishnote="${x.b.id}" value="${esc(x.e.wishNote)}" placeholder="where to buy, price, edition…"></label>
              <div class="acts">
                <button class="btn small sage" data-action="got-it" data-id="${x.b.id}">got it! → up next</button>
                <button class="btn small ghost" data-action="unshelve" data-id="${x.b.id}">remove</button>
              </div>
            </div>
          </div>`;
        }).join('')}</div>`;
    },
  },

  collections: {
    title: () => 'series & tags',
    sub: () => 'keep series in order and group books your own way',
    render() {
      const tags = allTags(); const sel = ui.tag && tags.some(([t]) => t === ui.tag) ? ui.tag : null;
      const series = {};
      state.books.filter(matches).forEach(b => { if (b.series) (series[b.series] ||= []).push(b); });
      const names = Object.keys(series).sort((a, b) => a.localeCompare(b));
      const statusChip = b => { const e = entry(b.id); return e ? `<span class="chip outline mini">${STATUS[e.status].label}</span>` : `<span class="chip outline mini muted">not on shelf</span>`; };
      if (!tags.length && !names.length) return `<div class="panel">${emptyHTML('❖', 'no series or tags yet', 'Open any book → “edit book” to give it a series (and its number) or tags like “book club” or “comfort reads”.')}</div>`;
      return `
        <h2 class="section-h">tags <small>${tags.length}</small></h2>
        ${tags.length ? `<div class="board-filters">${tags.map(([t, n]) => `<button class="pill ${sel === t ? 'on' : ''}" data-action="pick-tag" data-k="${esc(t)}"># ${esc(t)} <span class="muted">${n}</span></button>`).join('')}</div>
          ${sel ? `<div class="tag-books">${state.books.filter(b => b.tags.includes(sel) && matches(b)).map(b => `<div class="shelf-book">${coverHTML(b, 'md')}${statusChip(b)}</div>`).join('')}</div>` : '<p class="muted" style="margin-top:-4px">pick a tag to see its books</p>'}`
          : '<p class="muted">No tags yet. Add some when you add or edit a book.</p>'}
        <h2 class="section-h">series <small>${names.length}</small></h2>
        ${names.length ? `<div class="series-list">${names.map(nm => {
          const bs = series[nm].sort((a, b) => (parseFloat(a.seriesNum) || 999) - (parseFloat(b.seriesNum) || 999));
          const done = bs.filter(b => ['finished'].includes(entry(b.id)?.status)).length;
          const nextB = bs.find(b => !['finished', 'dnf', 'reading'].includes(entry(b.id)?.status));
          return `<div class="panel series-panel">
            <h3>❖ ${esc(nm)}<span class="spacer"></span><span style="text-transform:none;letter-spacing:0">${done} of ${bs.length} finished</span></h3>
            ${progressBar(Math.round(done / bs.length * 100))}
            <div class="series-books">${bs.map(b => `<div class="shelf-book"><span class="num">${b.seriesNum ? '#' + esc(b.seriesNum) : '·'}</span>${coverHTML(b, 'md')}${statusChip(b)}</div>`).join('')}</div>
            ${nextB ? `<div class="series-next">next in the series: <b data-action="open" data-id="${nextB.id}" style="cursor:pointer">${esc(nextB.title)}</b>
              ${entry(nextB.id)?.status === 'next' ? '<span class="chip outline mini">already up next</span>' : `<button class="btn small primary" data-action="queue" data-id="${nextB.id}">＋ up next</button>`}</div>` : `<div class="series-next">✨ series complete!</div>`}
          </div>`;
        }).join('')}</div>` : '<p class="muted">No series yet. Give a book a series name (and number) when you edit it.</p>'}`;
    },
  },

  quotes: {
    title: () => 'favourite quotes',
    sub: () => 'little lines worth keeping',
    render() {
      const f = ui.quoteFilter || 'mine';
      const q = ui.search.trim().toLowerCase();
      let qs = state.quotes.filter(x => reader(x.readerId) && book(x.bookId) && (f === 'everyone' || x.readerId === state.me) && (f !== 'fav' || x.fav) && (f === 'fav' ? x.readerId === state.me : true))
        .filter(x => !q || [x.text, x.note, book(x.bookId).title, book(x.bookId).author].join(' ').toLowerCase().includes(q))
        .sort((a, b) => (b.fav - a.fav) || (b.createdAt || '').localeCompare(a.createdAt || ''));
      return `<div style="display:flex;gap:10px;align-items:center;margin-bottom:16px;flex-wrap:wrap">
          <button class="btn primary" data-action="add-quote">❝ save a quote</button>
          <div class="board-filters" style="margin:0">${[['mine', 'my quotes'], ['fav', '♥ favourites'], ['everyone', 'everyone in the nook']].map(([k, l]) => `<button class="pill ${f === k ? 'on' : ''}" data-action="qfilter" data-k="${k}">${l}</button>`).join('')}</div>
        </div>
        ${qs.length ? `<div class="quote-wall">${qs.map(quoteCard).join('')}</div>` : `<div class="panel">${emptyHTML('❝', 'no quotes saved yet', 'When a line makes you stop and reread it, save it here. You can add one from any book or from reading now.')}</div>`}`;
    },
  },

  reviews: {
    title: () => 'honest takes',
    sub: () => 'no stars, no fluff: what readers really thought before you buy',
    render() {
      const f = ui.reviewFilter;
      let ts = state.takes.filter(t => t.verdict && reader(t.readerId) && book(t.bookId) && matches(book(t.bookId)));
      const filters = [['all', 'everything'], ['buy', 'worth buying'], ['borrow', 'borrow it'], ['skip', 'skip it'], ['over', 'overhyped'], ['under', 'underrated'], ['mine', 'my takes']];
      ts = ts.filter(t => f === 'all' ? true : f === 'mine' ? t.readerId === state.me : ['over', 'under'].includes(f) ? t.hype === f : t.value === f)
        .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      return `<div class="board-filters">${filters.map(([k, l]) => `<button class="pill ${f === k ? 'on' : ''}" data-action="rfilter" data-k="${k}">${l}</button>`).join('')}</div>
        ${ts.length ? `<div class="review-list">${ts.map(t => `<div class="panel review-card">${coverHTML(book(t.bookId), 'md')}<div class="body"><h4 data-action="open" data-id="${t.bookId}">${esc(book(t.bookId).title)}</h4><div class="by">${esc(book(t.bookId).author)}</div>${takeHTML(t, { showBook: true })}</div></div>`).join('')}</div>`
        : `<div class="panel">${emptyHTML('✎', 'no takes match', 'Try a different filter, or finish a book and write one.')}</div>`}`;
    },
  },
};

function quoteCard(x, { showBook = true } = {}) {
  const b = book(x.bookId), r = reader(x.readerId), isMine = x.readerId === state.me;
  return `<figure class="quote-card" style="--c:${esc(b.color)}">
    <blockquote>${esc(x.text)}</blockquote>
    <figcaption>${showBook ? `<span data-action="open" data-id="${b.id}" style="cursor:pointer">— <i>${esc(b.title)}</i></span>` : '—'}${b.author && showBook ? `, ${esc(b.author)}` : ''}${x.page ? ` · p. ${esc(x.page)}` : ''}</figcaption>
    ${x.note ? `<div class="q-note">${esc(x.note)}</div>` : ''}
    <div class="q-foot">${avatar(r, 'sm')}<span class="grow"></span>
      ${isMine ? `<button class="icon-btn ${x.fav ? 'fav' : ''}" data-action="fav-quote" data-id="${x.id}" title="favourite">${x.fav ? '♥' : '♡'}</button>` : ''}
      <button class="icon-btn" data-action="copy-quote" data-id="${x.id}" title="copy">⧉</button>
      ${isMine ? `<button class="icon-btn" data-action="edit-quote" data-id="${x.id}" title="edit">✎</button>` : ''}
    </div>
  </figure>`;
}

function openQuoteForm(bookId = null, quoteId = null) {
  const existing = quoteId ? state.quotes.find(q => q.id === quoteId) : null;
  const d = existing ? { ...existing } : { id: uid(), readerId: state.me, bookId: bookId || '', text: '', page: '', note: '', fav: false, createdAt: todayISO() };
  if (!d.bookId) { const cur = mine('reading')[0]; if (cur) d.bookId = cur.b.id; }
  if (!d.page && d.bookId && entry(d.bookId)?.status === 'reading') d.page = entry(d.bookId).page || '';
  const onShelf = new Set(state.shelf.filter(e => e.readerId === state.me).map(e => e.bookId));
  const opts = state.books.slice().sort((a, b) => (onShelf.has(b.id) - onShelf.has(a.id)) || a.title.localeCompare(b.title));
  if (!opts.length) { toast('add a book first, then save its quotes ❝'); return; }
  const m = openModal(`<div class="scroll"><div class="pad">
      <h2>${existing ? 'edit quote' : 'save a quote'}</h2>
      <label class="field"><span>from</span><select name="qbook">${opts.map(b => `<option value="${b.id}" ${b.id === d.bookId ? 'selected' : ''}>${esc(b.title)}${b.author ? ` — ${esc(b.author)}` : ''}</option>`).join('')}</select></label>
      <label class="field" id="fQtext"><span>the quote</span><textarea name="qtext" rows="4" autofocus placeholder="the line you couldn't stop thinking about…">${esc(d.text)}</textarea></label>
      <div class="grid2" style="grid-template-columns:110px 1fr">
        <label class="field"><span>page</span><input name="qpage" value="${esc(d.page)}"></label>
        <label class="field"><span>why it stuck with you <em>(optional)</em></span><input name="qnote" value="${esc(d.note)}"></label>
      </div>
    </div></div>
    <footer>${existing ? `<button class="btn danger" data-action="delete-quote" data-id="${d.id}">delete</button>` : ''}<span class="spacer"></span>
      <button class="btn ghost" data-action="close">cancel</button><button class="btn primary" data-action="save-quote">save quote ❝</button></footer>`, 'small');
  m._quote = d;
}

function pageBox(x) {
  return `<div class="pagebox"><span class="muted" style="font-size:12px">on page</span>
    <input type="number" min="0" ${x.b.pages ? `max="${x.b.pages}"` : ''} value="${x.e.page || 0}" data-page="${x.b.id}" aria-label="current page">
    <span class="muted" style="font-size:12px">${x.b.pages ? `of ${x.b.pages}` : ''}</span></div>`;
}

function passHTML(p) {
  const b = book(p.bookId), r = reader(p.from);
  const status = entry(b.id)?.status;
  return `<div class="note-card">
    ${coverHTML(b, 'sm')}
    <div class="grow">
      <div class="from">${avatar(r, 'sm')} <b>${esc(r?.name || 'someone')}</b> passed you <b data-action="open" data-id="${b.id}" style="cursor:pointer">${esc(b.title)}</b></div>
      ${p.note ? `<div class="msg">“${esc(p.note)}”</div>` : ''}
      <div class="acts">
        ${status ? `<span class="chip outline">on your shelf: ${STATUS[status].label}</span>` : `<button class="btn small primary" data-action="queue" data-id="${b.id}">＋ up next</button><button class="btn small" data-action="save-rec" data-id="${b.id}">save for later</button>`}
        <button class="btn small ghost" data-action="open" data-id="${b.id}">read takes</button>
        <button class="btn small ghost" data-action="dismiss-pass" data-id="${p.id}" title="dismiss">✕</button>
      </div>
    </div>
  </div>`;
}

function recCard(b, why, isSaved) {
  return `<div class="panel rec-card" style="--c:${esc(b.color)}">
    ${coverHTML(b, 'md')}
    <div class="info">
      <h4 data-action="open" data-id="${b.id}">${esc(b.title)}</h4>
      <div class="muted" style="font-size:12.5px">${esc(b.author)}${b.genre ? ` · ${esc(b.genre)}` : ''}</div>
      <div class="why">${why}</div>
      <div class="acts">
        <button class="btn small primary" data-action="queue" data-id="${b.id}">＋ up next</button>
        ${isSaved ? `<button class="btn small ghost" data-action="unshelve" data-id="${b.id}">remove</button>` : `<button class="btn small" data-action="save-rec" data-id="${b.id}">save for later</button>`}
      </div>
    </div>
  </div>`;
}

// ───────────── render ─────────────
function render() {
  const v = VIEWS[ui.view] || VIEWS.home;
  $('#viewTitle').textContent = v.title();
  $('#viewSub').textContent = v.sub();
  const scroller = $('#view'); const top = scroller.scrollTop;
  scroller.innerHTML = v.render();
  scroller.scrollTop = top;
  renderChrome();
  ui.modalRefresh && ui.modalRefresh();
}
function go(view) { ui.view = view; $('#view').scrollTop = 0; $('#view').style.animation = 'none'; void $('#view').offsetWidth; $('#view').style.animation = ''; render(); }

// ───────────── modals ─────────────
function openModal(html, cls = '', refresh = null) {
  closeModal(true);
  const root = $('#modalRoot');
  root.innerHTML = `<div class="modal-backdrop"><div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div></div>`;
  ui.modalRefresh = refresh;
  const bd = $('.modal-backdrop', root);
  bd.addEventListener('mousedown', e => { if (e.target === bd) closeModal(); });
  setTimeout(() => { const f = $('[autofocus]', root); f && f.focus(); }, 30);
  return $('.modal', root);
}
function closeModal(instant = false) {
  const root = $('#modalRoot'); const m = $('.modal', root);
  ui.modalRefresh = null;
  if (!m) return;
  if (instant) { root.innerHTML = ''; return; }
  m.classList.add('closing'); $('.modal-backdrop', root).classList.add('closing');
  setTimeout(() => { if ($('.modal.closing', root)) root.innerHTML = ''; }, 180);
}
const shake = () => { const m = $('.modal'); if (!m) return; m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake'); };

// book detail
function openDetail(id) {
  const draw = () => {
    const b = book(id); if (!b) return closeModal();
    const e = entry(id), mineTake = takeOf(id), ts = takesFor(id);
    const others = ts.filter(t => t.readerId !== state.me);
    const m = $('.modal');
    m.innerHTML = `<div class="scroll">
      <div class="detail-top" style="--c:${esc(b.color)}">
        ${coverHTML(b, 'xl', 'noop')}
        <div class="grow">
          <h2>${esc(b.title)}</h2>
          <div class="by">${esc(b.author)}${b.year ? ` · ${esc(b.year)}` : ''}</div>
          <div class="meta">${b.series ? `<span class="chip" style="--c:var(--lavender)">❖ ${esc(seriesLabel(b))}</span>` : ''}${b.genre ? `<span class="chip" style="--c:${esc(b.color)}">${esc(b.genre)}</span>` : ''}${b.tags.map(t => `<span class="chip outline tag-chip" data-action="goto-tag" data-k="${esc(t)}"># ${esc(t)}</span>`).join('')}${b.pages ? `<span class="chip outline">${b.pages} pages</span>` : ''}${e?.status === 'reading' && b.pages ? `<span class="chip outline">${pct(e, b)}% read</span>` : ''}</div>
          ${b.blurb ? `<p style="margin:0 0 12px;color:var(--ink-2)">${esc(b.blurb)}</p>` : ''}
          <div style="font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:600;margin-bottom:5px">on my shelf</div>
          <div class="status-seg">${['wish', 'next', 'reading', 'finished', 'dnf', 'saved'].map(s => `<button class="${e?.status === s ? 'on' : ''}" data-action="set-status" data-id="${id}" data-status="${s}">${STATUS[s].label}</button>`).join('')}${e ? `<button data-action="unshelve" data-id="${id}" title="remove from my shelf">✕</button>` : ''}</div>
          <div class="acts" style="margin-top:12px">
            <button class="btn small primary" data-action="take" data-id="${id}">✎ ${mineTake ? 'edit my take' : 'write my honest take'}</button>
            <button class="btn small" data-action="pass" data-id="${id}">✉ pass it along</button>
            <button class="btn small" data-action="add-quote" data-id="${id}">❝ save a quote</button>
            <button class="btn small ghost" data-action="edit" data-id="${id}">edit book</button>
          </div>
        </div>
        <button class="icon-btn x" data-action="close" title="close">✕</button>
      </div>
      <div class="tabs">
        <button class="${ui.detailTab !== 'quotes' ? 'on' : ''}" data-action="dtab" data-k="takes">honest takes${ts.length ? ` (${ts.length})` : ''}</button>
        <button class="${ui.detailTab === 'quotes' ? 'on' : ''}" data-action="dtab" data-k="quotes">quotes${quotesFor(id).length ? ` (${quotesFor(id).length})` : ''}</button>
      </div>
      ${ui.detailTab === 'quotes' ? `<div class="pad">${quotesFor(id).length ? `<div class="quote-wall">${quotesFor(id).map(q => quoteCard(q, { showBook: false })).join('')}</div>` : emptyHTML('❝', 'no quotes yet', 'Save the lines that made you pause.', 'small')}</div>` : `<div class="pad">
        ${consensusHTML(id)}
        ${mineTake ? `<div class="panel" style="padding:14px 16px"><h3>your take</h3>${takeHTML(mineTake)}</div>` : ''}
        ${others.length ? others.map(t => `<div class="panel" style="padding:14px 16px">${takeHTML(t)}</div>`).join('') : (!mineTake ? emptyHTML('✎', 'no honest takes yet', 'Be the first to say what you really thought.', 'small') : '')}
      </div>`}
    </div>`;
  };
  ui.detailTab = 'takes';
  openModal('', 'wide', draw);
  draw();
}

// add / edit book
function openBookForm(id = null, preset = {}) {
  const existing = id ? book(id) : null;
  const d = existing ? { ...existing, tags: [...existing.tags] } : Object.assign({ id: uid(), title: '', author: '', genre: 'Fiction', pages: '', year: '', blurb: '', coverUrl: '', series: '', seriesNum: '', tags: [], color: SWATCHES[Math.floor(Math.random() * SWATCHES.length)], createdAt: todayISO() }, preset);
  let shelfAs = preset.shelfAs || (ui.view === 'reading' ? 'reading' : ui.view === 'finished' ? 'finished' : ui.view === 'wish' ? 'wish' : 'next');
  delete d.shelfAs;
  const knownSeries = [...new Set(state.books.map(b => b.series).filter(Boolean))];
  const m = openModal(`<div class="scroll"><div class="pad">
      <h2>${existing ? 'edit book' : 'add a book to the nook'}</h2>
      ${existing ? '' : `<div class="field"><span>find it <em>(searches Open Library, fills things in for you)</em></span>
        <div class="lookup"><input id="lk" placeholder="title or author…" autocomplete="off" autofocus><button class="btn" data-action="lookup">search</button></div>
        <div class="lookup-results" id="lkr"></div></div>`}
      <div class="grid2">
        <label class="field" id="fTitle"><span>title</span><input name="title" value="${esc(d.title)}" ${existing ? 'autofocus' : ''}></label>
        <label class="field"><span>author</span><input name="author" value="${esc(d.author)}"></label>
      </div>
      <div class="grid3">
        <label class="field"><span>genre</span><select name="genre">${[...new Set([...GENRES, d.genre])].map(g => `<option ${g === d.genre ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>
        <label class="field"><span>pages</span><input name="pages" type="number" min="0" value="${esc(d.pages)}"></label>
        <label class="field"><span>year</span><input name="year" value="${esc(d.year)}"></label>
      </div>
      <div class="grid2" style="grid-template-columns:1fr 90px">
        <label class="field"><span>series <em>(optional)</em></span><input name="series" list="seriesList" value="${esc(d.series)}" placeholder="e.g. Anne of Green Gables"><datalist id="seriesList">${knownSeries.map(x => `<option value="${esc(x)}">`).join('')}</datalist></label>
        <label class="field"><span>book #</span><input name="seriesNum" value="${esc(d.seriesNum)}" placeholder="1"></label>
      </div>
      <label class="field"><span>tags <em>(comma separated)</em></span><input name="tags" value="${esc(d.tags.join(', '))}" placeholder="book club, comfort reads, gift idea">
        ${allTags().length ? `<div class="choices" style="margin-top:4px">${allTags().slice(0, 14).map(([t]) => `<button class="choice mini" data-action="add-tag" data-k="${esc(t)}"># ${esc(t)}</button>`).join('')}</div>` : ''}</label>
      <label class="field"><span>a little blurb <em>(optional)</em></span><textarea name="blurb" rows="2">${esc(d.blurb)}</textarea></label>
      <div class="grid2" style="align-items:end">
        <div class="field"><span>spine colour</span><div class="swatches">${SWATCHES.map(c => `<button class="swatch ${c === d.color ? 'on' : ''}" style="--c:${c}" data-action="swatch" data-c="${c}"></button>`).join('')}</div></div>
        <label class="field"><span>cover image url <em>(optional)</em></span><input name="coverUrl" value="${esc(d.coverUrl)}" placeholder="https://…"></label>
      </div>
      ${existing ? '' : `<div class="field"><span>put it on</span><div class="status-seg" id="shelfAs">${['next', 'reading', 'finished', 'wish', 'saved'].map(s => `<button class="${s === shelfAs ? 'on' : ''}" data-action="shelf-as" data-status="${s}">${STATUS[s].label}</button>`).join('')}</div></div>
      <label class="field"><span>why this one? <em>(optional note to future you)</em></span><input name="why" placeholder="e.g. Mika won't stop talking about it"></label>`}
    </div></div>
    <footer>
      ${existing ? `<button class="btn danger" data-action="delete-book" data-id="${d.id}">delete book</button>` : ''}
      <span class="spacer"></span>
      <button class="btn ghost" data-action="close">cancel</button>
      <button class="btn primary" data-action="save-book">${existing ? 'save' : 'add to the nook'}</button>
    </footer>`, '');
  m._draft = d;
  m._shelfAs = () => shelfAs;
  m._setShelfAs = s => { shelfAs = s; $$('#shelfAs button', m).forEach(b => b.classList.toggle('on', b.dataset.status === s)); };
  m._existing = !!existing;
  const lk = $('#lk', m);
  lk && lk.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); lookup(); } });
}

async function lookup() {
  const m = $('.modal'); const q = $('#lk', m).value.trim(); const out = $('#lkr', m);
  if (!q) return;
  out.innerHTML = `<div class="muted" style="padding:8px">looking through the stacks…</div>`;
  try {
    const res = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=8&fields=title,author_name,first_publish_year,number_of_pages_median,cover_i,subject`);
    const data = await res.json();
    const docs = (data.docs || []).filter(x => x.title);
    if (!docs.length) { out.innerHTML = `<div class="muted" style="padding:8px">nothing found — just type it in below.</div>`; return; }
    m._results = docs;
    out.innerHTML = docs.map((x, i) => `<div class="row" data-action="pick-result" data-i="${i}">
      ${x.cover_i ? `<div class="cover sm" style="--c:var(--line)"><img src="https://covers.openlibrary.org/b/id/${x.cover_i}-S.jpg" alt=""></div>` : `<div class="cover sm" style="--c:var(--lavender)"><span class="orn">❦</span></div>`}
      <div class="grow"><div class="t">${esc(x.title)}</div><div class="s">${esc((x.author_name || []).slice(0, 2).join(', '))}${x.first_publish_year ? ` · ${x.first_publish_year}` : ''}${x.number_of_pages_median ? ` · ${x.number_of_pages_median}p` : ''}</div></div></div>`).join('');
  } catch (e) {
    out.innerHTML = `<div class="muted" style="padding:8px">couldn't reach Open Library (offline?) — no worries, fill it in by hand.</div>`;
  }
}

function guessGenre(subjects = []) {
  const s = subjects.join(' ').toLowerCase();
  const map = [['fantasy', 'Fantasy'], ['science fiction', 'Sci-fi'], ['romance', 'Romance'], ['love stories', 'Romance'], ['mystery', 'Mystery'], ['detective', 'Mystery'], ['horror', 'Horror'], ['poetry', 'Poetry'], ['biography', 'Memoir'], ['young adult', 'Young adult'], ['comic', 'Graphic novel'], ['history', 'Non-fiction'], ['classic', 'Classic'], ['fiction', 'Fiction']];
  return (map.find(([k]) => s.includes(k)) || [, ''])[1];
}

function saveBook() {
  const m = $('.modal'); const d = m._draft;
  const val = n => ($(`[name="${n}"]`, m)?.value ?? '').trim();
  d.series = val('series'); d.seriesNum = val('seriesNum'); d.tags = parseTags(val('tags'));
  d.title = val('title'); d.author = val('author'); d.genre = val('genre'); d.pages = parseInt(val('pages')) || 0; d.year = val('year'); d.blurb = val('blurb'); d.coverUrl = val('coverUrl');
  if (!d.title) { $('#fTitle', m).classList.add('bad'); shake(); return; }
  if (m._existing) { Object.assign(book(d.id), d); delete book(d.id).sample; closeModal(); commit(); toast('saved ✿'); return; }
  const dup = state.books.find(b => b.title.toLowerCase() === d.title.toLowerCase() && (b.author || '').toLowerCase() === (d.author || '').toLowerCase());
  const b = dup || d;
  if (!dup) state.books.push(d);
  const st = m._shelfAs();
  setStatus(b.id, st, { why: val('why') || entry(b.id)?.why || '' });
  closeModal(); commit();
  toast(`${b.title} → ${STATUS[st].label}`);
  if (st === 'finished') setTimeout(() => openTakeForm(b.id), 250);
}

// the honest take form
function openTakeForm(bookId, preset = {}) {
  const b = book(bookId);
  const existing = takeOf(bookId) || state.takes.find(t => t.bookId === bookId && t.readerId === state.me);
  const d = Object.assign(existing ? { ...existing, moods: [...existing.moods] } : blankTake(state.me, bookId), preset);
  if (d.finished === 'dnf' && !d.dnfAt) d.dnfAt = entry(bookId)?.page || '';
  const group = (k, opts) => `<div class="choices" data-group="${k}">${Object.entries(opts).map(([v, o]) => `<button class="choice ${d[k] === v ? 'on' : ''}" style="--c:${o.c || (o.good ? 'var(--sage)' : o.bad ? 'var(--rose)' : 'var(--lavender)')}" data-action="pick" data-k="${k}" data-v="${v}">${esc(o.label || o)}</button>`).join('')}</div>`;
  const m = openModal(`<div class="scroll"><div class="pad">
      <div style="display:flex;gap:16px;align-items:center">${coverHTML(b, 'md', 'noop')}<div><h2>your honest take</h2><div class="muted">${esc(b.title)} · ${esc(b.author)}</div></div></div>
      <div class="honest-pledge">☕︎ No stars here. Say what you actually felt, so the next reader knows whether to buy it, borrow it, or skip it.</div>
      <div class="field"><span>how was the cup of tea?</span>
        <div class="verdict-scale" data-group="verdict">${VERDICTS.map(v => `<button class="choice ${d.verdict === v.k ? 'on' : ''}" style="--c:${v.c}" data-action="pick" data-k="verdict" data-v="${v.k}">${mugMeter(v)}<span>${v.label}</span></button>`).join('')}</div></div>
      <label class="field" id="fTruth"><span>the honest truth, in a sentence or two</span><textarea name="truth" rows="2" placeholder="what would you tell a friend standing in the bookshop holding it?">${esc(d.truth)}</textarea></label>
      <div class="grid2">
        <div class="field"><span>is it worth the money?</span>${group('value', VALUE)}</div>
        <div class="field"><span>vs. the hype</span>${group('hype', HYPE)}</div>
        <div class="field"><span>would you reread it?</span>${group('reread', REREAD)}</div>
        <div class="field"><span>pace</span>${group('pace', PACE)}</div>
      </div>
      <div class="field"><span>did you finish?</span>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${group('finished', FINISHED)}
          <label class="pagebox" id="dnfAt" ${d.finished === 'dnf' ? '' : 'hidden'}><span class="muted" style="font-size:12px">stopped at page</span><input name="dnfAt" type="number" min="0" value="${esc(d.dnfAt)}"></label></div></div>
      <div class="field"><span>moods <em>(pick any)</em></span><div class="choices">${MOODS.map(x => `<button class="choice ${d.moods.includes(x) ? 'on' : ''}" style="--c:${MOOD_C[x]}" data-action="mood" data-v="${x}">${x}</button>`).join('')}</div></div>
      <div class="grid2">
        <label class="field"><span>perfect for… <em>(optional)</em></span><input name="forWho" value="${esc(d.forWho)}" placeholder="readers who…"></label>
        <label class="field"><span>heads up <em>(content notes, caveats)</em></span><input name="headsUp" value="${esc(d.headsUp)}" placeholder="no spoilers, just warnings"></label>
      </div>
    </div></div>
    <footer>
      ${existing?.verdict ? `<button class="btn danger" data-action="delete-take" data-id="${bookId}">delete take</button>` : ''}
      <span class="spacer"></span>
      <button class="btn ghost" data-action="close">later</button>
      <button class="btn primary" data-action="save-take">save my take</button>
    </footer>`);
  m._take = d; m._takeExisting = existing;
}

function saveTake() {
  const m = $('.modal'); const d = m._take;
  const val = n => ($(`[name="${n}"]`, m)?.value ?? '').trim();
  d.truth = val('truth'); d.forWho = val('forWho'); d.headsUp = val('headsUp'); d.dnfAt = val('dnfAt');
  if (!d.verdict) { shake(); toast('pick a cup of tea first ☕︎'); return; }
  if (!d.truth) { $('#fTruth', m).classList.add('bad'); shake(); toast('one honest sentence, please ✎'); return; }
  d.updatedAt = todayISO();
  const i = state.takes.findIndex(t => t.id === d.id);
  if (i >= 0) state.takes[i] = d; else state.takes.push(d);
  const e = entry(d.bookId);
  if (d.finished === 'dnf' && e && e.status !== 'dnf') setStatus(d.bookId, 'dnf');
  if (!e) setStatus(d.bookId, d.finished === 'dnf' ? 'dnf' : 'finished');
  const bookId = d.bookId;
  closeModal(); commit(); toast('take saved. thank you for being honest ♡');
  setTimeout(() => openDetail(bookId), 220);
}

// pass along / share
function openPass(bookId) {
  const b = book(bookId); const others = realReaders().filter(r => r.id !== state.me);
  const t = takeOf(bookId);
  const m = openModal(`<div class="scroll"><div class="pad">
      <div style="display:flex;gap:16px;align-items:center">${coverHTML(b, 'md', 'noop')}<div><h2>pass it along</h2><div class="muted">${esc(b.title)}</div></div></div>
      <div class="field"><span>to readers in this nook</span>
        ${others.length ? `<div class="choices">${others.map(r => `<button class="choice" style="--c:${esc(r.color)}" data-action="pass-to" data-id="${r.id}">${esc(r.emoji)} ${esc(r.name)}</button>`).join('')}</div>`
        : `<div class="muted" style="font-size:13px">It's just you here. <button class="link-btn" data-action="readers">add another reader</button> or use a share code below.</div>`}</div>
      <label class="field"><span>a little note</span><textarea name="note" rows="2" placeholder="why they'll love it (or why they need to suffer through it with you)"></textarea></label>
      <div class="panel" style="padding:14px;background:var(--surface-2)">
        <h3>✉ someone outside this nook?</h3>
        <p class="muted" style="margin:0 0 10px;font-size:12.5px">Make a share code they can paste into their own Reading Nook. It carries the book${t ? ' and your honest take' : ''}. Or copy a plain message to text them.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn small" data-action="make-code" data-id="${bookId}">make share code</button><button class="btn small" data-action="copy-msg" data-id="${bookId}">copy as a message</button></div>
        <div id="codeOut" style="margin-top:10px"></div>
      </div>
    </div></div>
    <footer><span class="spacer"></span><button class="btn ghost" data-action="close">close</button><button class="btn primary" data-action="send-pass" data-id="${bookId}" ${others.length ? '' : 'disabled'}>pass it on ✉</button></footer>`, 'small');
  m._to = new Set();
}

function shareCode(bookId) {
  const b = book(bookId), t = takeOf(bookId), r = me(), note = ($('[name="note"]')?.value || '').trim();
  const payload = { v: 1, from: { name: r.name, emoji: r.emoji, color: r.color }, note,
    book: { title: b.title, author: b.author, series: b.series, seriesNum: b.seriesNum, genre: b.genre, pages: b.pages, year: b.year, blurb: b.blurb, coverUrl: b.coverUrl, color: b.color },
    take: t ? { verdict: t.verdict, value: t.value, hype: t.hype, reread: t.reread, pace: t.pace, finished: t.finished, dnfAt: t.dnfAt, moods: t.moods, truth: t.truth, forWho: t.forWho, headsUp: t.headsUp, updatedAt: t.updatedAt } : null };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let bin = ''; bytes.forEach(x => bin += String.fromCharCode(x));
  return 'NOOK1:' + btoa(bin);
}
function shareMessage(bookId) {
  const b = book(bookId), t = takeOf(bookId), note = ($('[name="note"]')?.value || '').trim();
  const lines = [`📖 ${b.title}${b.author ? ` by ${b.author}` : ''}`];
  if (note) lines.push(note);
  if (t) {
    lines.push(`my honest take: ${V[t.verdict].label}${t.value ? ` · ${VALUE[t.value].label}` : ''}${t.hype ? ` · ${HYPE[t.hype].label}` : ''}`);
    if (t.truth) lines.push(`“${t.truth}”`);
    if (t.headsUp) lines.push(`heads up: ${t.headsUp}`);
  }
  return lines.join('\n');
}
function decodeShare(code) {
  const m = String(code).trim().match(/NOOK1:([A-Za-z0-9+/=]+)/);
  if (!m) return null;
  try {
    const bin = atob(m[1]); const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    const p = JSON.parse(new TextDecoder().decode(bytes));
    return p && p.book && p.book.title ? p : null;
  } catch (e) { return null; }
}
function openPasteShare() {
  openModal(`<div class="pad">
      <h2>paste a share code</h2>
      <p class="muted" style="margin:0">Someone sent you a <b>NOOK1:</b> code? Paste it here and the book (and their honest take) lands in your recommendations.</p>
      <label class="field" id="fCode"><span>share code</span><textarea name="code" rows="4" autofocus placeholder="NOOK1:…"></textarea></label>
    </div>
    <footer><span class="spacer"></span><button class="btn ghost" data-action="close">cancel</button><button class="btn primary" data-action="accept-share">add it ✿</button></footer>`, 'small');
}
function acceptShare() {
  const p = decodeShare($('[name="code"]').value);
  if (!p) { $('#fCode').classList.add('bad'); shake(); toast("that code didn't look right"); return; }
  const pb = p.book;
  let b = state.books.find(x => x.title.toLowerCase() === String(pb.title).toLowerCase() && (x.author || '').toLowerCase() === String(pb.author || '').toLowerCase());
  if (!b) { b = Object.assign({ id: uid(), series: '', seriesNum: '', tags: [], genre: 'Other', pages: 0, year: '', blurb: '', coverUrl: '', color: SWATCHES[0], createdAt: todayISO() }, pick(pb, ['title', 'author', 'series', 'seriesNum', 'genre', 'pages', 'year', 'blurb', 'coverUrl', 'color'])); b.pages = parseInt(b.pages) || 0; state.books.push(b); }
  const fname = String(p.from?.name || 'a friend').slice(0, 40);
  let r = state.readers.find(x => x.guest && x.name === fname);
  if (!r) { r = { id: uid(), name: fname, emoji: p.from?.emoji || '✉', color: p.from?.color || SWATCHES[3], guest: true }; state.readers.push(r); }
  if (p.take && V[p.take.verdict]) {
    const old = state.takes.find(t => t.bookId === b.id && t.readerId === r.id);
    const t = Object.assign(blankTake(r.id, b.id), pick(p.take, ['verdict', 'value', 'hype', 'reread', 'pace', 'finished', 'dnfAt', 'moods', 'truth', 'forWho', 'headsUp', 'updatedAt']));
    t.moods = Array.isArray(t.moods) ? t.moods.filter(x => MOODS.includes(x)) : [];
    if (old) Object.assign(old, t, { id: old.id }); else state.takes.push(t);
  }
  state.passes.push({ id: uid(), from: r.id, to: state.me, bookId: b.id, note: String(p.note || '').slice(0, 500), createdAt: todayISO(), seen: false, dismissed: false });
  closeModal(); go('recs'); toast(`${fname} passed you ${b.title} ✉`);
}
const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] != null).map(k => [k, o[k]]));

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) { /* ignore */ }
    ta.remove(); return ok;
  }
}

// readers
function openReaders() {
  const draw = () => {
    const m = $('.modal');
    m.innerHTML = `<div class="scroll"><div class="pad">
      <h2>who's reading?</h2>
      <p class="muted" style="margin:0;font-size:13px">Everyone in this nook gets their own shelves and honest takes, and can pass books to each other.</p>
      <div class="reader-list">${realReaders().map(r => {
        const n = state.shelf.filter(e => e.readerId === r.id && e.status === 'finished').length;
        return `<div class="reader-row ${r.id === state.me ? 'on' : ''}" style="--c:${esc(r.color)}">
          ${avatar(r, 'lg')}<div class="grow"><div class="nm">${esc(r.name)}</div><div class="muted" style="font-size:12px">${n} finished · ${state.takes.filter(t => t.readerId === r.id && t.verdict).length} honest takes</div></div>
          ${r.id === state.me ? '<span class="chip" style="--c:var(--sage)">reading as</span>' : `<button class="btn small" data-action="switch-reader" data-id="${r.id}">switch</button>`}
          <button class="icon-btn" data-action="edit-reader" data-id="${r.id}" title="edit">✎</button>
        </div>`;
      }).join('')}</div>
      <div class="panel" style="padding:14px;background:var(--surface-2)" id="readerForm">${readerFormHTML(ui.editReader)}</div>
    </div></div>
    <footer><span class="spacer"></span><button class="btn primary" data-action="close">done</button></footer>`;
  };
  ui.editReader = null;
  openModal('', 'small', draw); draw();
}
function readerFormHTML(id) {
  const r = id ? reader(id) : { name: '', emoji: READER_EMOJI[realReaders().length % READER_EMOJI.length], color: SWATCHES[(realReaders().length + 2) % SWATCHES.length] };
  ui.readerDraft = { ...r };
  return `<h3>${id ? 'edit reader' : '＋ add a reader'}</h3>
    <div style="display:flex;flex-direction:column;gap:10px">
      <label class="field" id="fRname"><input name="rname" placeholder="name" value="${esc(r.name)}"></label>
      <div class="emoji-pick">${READER_EMOJI.map(e => `<button class="${e === r.emoji ? 'on' : ''}" data-action="r-emoji" data-v="${e}">${e}</button>`).join('')}</div>
      <div class="swatches">${SWATCHES.map(c => `<button class="swatch ${c === r.color ? 'on' : ''}" style="--c:${c}" data-action="r-color" data-c="${c}"></button>`).join('')}</div>
      <div style="display:flex;gap:6px">${id && realReaders().length > 1 ? `<button class="btn small danger" data-action="delete-reader" data-id="${id}">remove reader</button>` : ''}<span class="grow"></span>
        ${id ? `<button class="btn small ghost" data-action="cancel-reader">cancel</button>` : ''}<button class="btn small primary" data-action="save-reader">${id ? 'save' : 'add reader'}</button></div>
    </div>`;
}

// ───────────── theme + ambience ─────────────
const mq = window.matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const t = state.settings.theme;
  const key = t === 'auto' ? (mq.matches ? 'night' : 'day') : t;
  const th = THEMES[key] || THEMES.day;
  const root = document.documentElement;
  root.dataset.theme = th.mode;
  if (key === 'day' || key === 'night') delete root.dataset.palette; else root.dataset.palette = key;
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim() || th.sw[0];
  send({ type: 'theme', bg, dark: th.mode === 'night' });
}

function themeCards(cur) {
  return `<div class="theme-grid">${['auto', ...Object.keys(THEMES)].map(k => {
    const th = k === 'auto' ? { label: native ? 'match my Mac' : 'match my device', note: 'paper by day, lamplight by night', sw: ['#f6efe6', '#1c1a29', '#f2a488', '#a996dc'] } : THEMES[k];
    return `<button class="theme-card ${cur === k ? 'on' : ''}" data-action="pick-theme" data-k="${k}">
      <span class="theme-prev" style="background:${th.sw[0]}">${th.sw.slice(1).map(c => `<i style="background:${c}"></i>`).join('')}</span>
      <b>${esc(th.label)}</b><small>${esc(th.note)}</small></button>`;
  }).join('')}</div>`;
}
function openThemes() {
  const draw = () => { $('.modal').innerHTML = `<div class="scroll"><div class="pad"><h2>pick a mood for the nook</h2>${themeCards(state.settings.theme)}</div></div>
    <footer><span class="spacer"></span><button class="btn primary" data-action="close">done</button></footer>`; };
  openModal('', 'small theme-modal', draw); draw();
}

// first run: a gentle hello instead of sample data
function openWelcome() {
  const r = me();
  ui.readerDraft = { ...r };
  openModal(`<div class="scroll"><div class="pad welcome">
      <div class="welcome-art">📚☕︎🕯️</div>
      <h2>welcome to your reading nook</h2>
      <p class="muted" style="margin:0">A cosy corner for the books you're reading, the ones you're dreaming of, and your honest thoughts on all of them. ${native ? 'Everything stays on this computer.' : 'Everything is saved privately in this browser: nothing is uploaded, no account needed. Use “export” now and then to keep a backup.'}</p>
      <label class="field" id="fRname"><span>what should we call you?</span><input name="rname" placeholder="your name" autofocus></label>
      <div class="field"><span>pick a little reading buddy</span><div class="emoji-pick">${READER_EMOJI.map(e => `<button class="${e === r.emoji ? 'on' : ''}" data-action="r-emoji" data-v="${e}">${e}</button>`).join('')}</div></div>
      <div class="field"><span>and a mood <em>(change it any time)</em></span>${themeCards(state.settings.theme)}</div>
    </div></div>
    <footer><button class="btn ghost" data-action="finish-welcome" data-skip="1">skip</button><span class="spacer"></span><button class="btn primary" data-action="finish-welcome">let's get cosy ✿</button></footer>`, 'welcome-modal');
  $('[name="rname"]').addEventListener('keydown', e => { if (e.key === 'Enter') actions['finish-welcome']({ dataset: {} }); });
}
mq.addEventListener?.('change', applyTheme);

function buildAmbient() {
  const a = $('#ambient');
  a.classList.toggle('off', !state.settings.ambient);
  if (a.childElementCount) return;
  const r = (x, y) => x + Math.random() * (y - x);
  const leaves = ['❦', '❧', '✿', '❀', '❁'], cols = ['var(--peach)', 'var(--sage)', 'var(--rose)', 'var(--butter)', 'var(--lavender)'];
  let h = '';
  for (let i = 0; i < 14; i++) h += `<span class="leaf" style="left:${r(0, 100)}%;--size:${r(12, 22)}px;--c:${cols[i % cols.length]};--dur:${r(18, 34)}s;--delay:-${r(0, 30)}s;--sway:${r(-80, 80)}px">${leaves[i % leaves.length]}</span>`;
  for (let i = 0; i < 18; i++) h += `<span class="fly" style="left:${r(0, 100)}%;top:${r(10, 95)}%;--dur:${r(8, 16)}s;--delay:-${r(0, 10)}s;--sway:${r(-60, 60)}px"></span>`;
  for (let i = 0; i < 26; i++) h += `<span class="rain" style="left:${r(0, 100)}%;--dur:${r(1.2, 2.4)}s;--delay:-${r(0, 3)}s"></span>`;
  a.innerHTML = h;
}

// ───────────── toasts + confetti ─────────────
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 2600);
}
window.__toast = toast;
function confetti(x = innerWidth / 2, y = innerHeight / 2) {
  const bits = ['📖', '✨', '🍂', '✿', '☕', '♡'];
  for (let i = 0; i < 22; i++) {
    const s = document.createElement('span'); s.className = 'confetti'; s.textContent = bits[i % bits.length];
    const a = Math.random() * Math.PI * 2, d = 80 + Math.random() * 160;
    s.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 60}px;--rot:${Math.random() * 360}deg`;
    document.body.appendChild(s); setTimeout(() => s.remove(), 1400);
  }
}

// ───────────── export / import ─────────────
function doExport() {
  const json = JSON.stringify(state, null, 2);
  if (native) return send({ type: 'export', data: json });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = `reading-nook-backup-${todayISO()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('backup downloaded ✿');
}
function doImport() { if (native) send({ type: 'import' }); else $('#importFile').click(); }
window.__onImport = data => {
  const s = normalize(data);
  if (!s) return toast("that file doesn't look like a Reading Nook backup");
  state = s; applyTheme(); buildAmbient(); commit(); toast('library restored ✿');
};
$('#importFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { window.__onImport(JSON.parse(await f.text())); } catch (_) { toast("couldn't read that file"); }
  e.target.value = '';
});
window.__export = doExport; window.__import = doImport;
window.__newBook = () => openBookForm();

// ───────────── actions ─────────────
const actions = {
  view: el => go(el.dataset.view),
  new: () => openBookForm(),
  open: el => openDetail(el.dataset.id),
  noop: () => {},
  close: () => closeModal(),
  edit: el => openBookForm(el.dataset.id),
  theme: el => { state.settings.theme = el.dataset.themeSet; applyTheme(); commit(); },
  ambient: () => { state.settings.ambient = !state.settings.ambient; buildAmbient(); commit(); },
  export: doExport,
  import: doImport,
  readers: () => openReaders(),
  themes: () => openThemes(),
  'pick-theme': el => {
    state.settings.theme = el.dataset.k; applyTheme();
    $$('.theme-card').forEach(c => c.classList.toggle('on', c === el));
    save(); renderChrome();
  },
  'finish-welcome': el => {
    const input = $('[name="rname"]'); const name = (input?.value || '').trim();
    if (!el.dataset.skip) {
      if (!name) { $('#fRname').classList.add('bad'); shake(); return; }
      Object.assign(me(), { name, emoji: ui.readerDraft.emoji });
    }
    state.welcomed = true; closeModal(); commit();
    toast(`welcome, ${me().name} ${me().emoji}`);
  },
  'paste-share': () => openPasteShare(),
  'accept-share': () => acceptShare(),

  start: el => {
    const id = el.dataset.id; setStatus(id, 'reading'); commit();
    toast(`settling in with ${book(id).title} ☕︎`);
  },
  pause: el => { setStatus(el.dataset.id, 'next'); commit(); toast('tucked back into up next'); },
  finish: el => {
    const id = el.dataset.id, r = el.getBoundingClientRect();
    setStatus(id, 'finished'); commit(); confetti(r.left + r.width / 2, r.top);
    toast(`finished ${book(id).title}! ✨`);
    setTimeout(() => openTakeForm(id), 600);
  },
  dnf: el => { const id = el.dataset.id; const pg = entry(id)?.page || ''; setStatus(id, 'dnf'); commit(); openTakeForm(id, { finished: 'dnf', dnfAt: pg }); },
  queue: el => { setStatus(el.dataset.id, 'next'); commit(); toast(`${book(el.dataset.id).title} → up next`); },
  'save-rec': el => { setStatus(el.dataset.id, 'saved'); commit(); toast('saved for later ✿'); },
  unshelve: el => { removeFromShelf(el.dataset.id); commit(); toast('taken off your shelf'); },
  'set-status': el => {
    const id = el.dataset.id, s = el.dataset.status;
    setStatus(id, s); commit();
    if (s === 'finished' && !takeOf(id)) { confetti(); setTimeout(() => openTakeForm(id), 500); }
    if (s === 'dnf' && !takeOf(id)) setTimeout(() => openTakeForm(id, { finished: 'dnf' }), 200);
  },
  move: el => {
    const list = mine('next'); const i = list.findIndex(x => x.b.id === el.dataset.id); const j = i + +el.dataset.dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]]; list.forEach((x, k) => x.e.order = k + 1); commit();
  },
  'dismiss-pass': el => { const p = state.passes.find(x => x.id === el.dataset.id); if (p) p.dismissed = true; commit(); },
  'clear-samples': () => {
    const bookIds = new Set(state.books.filter(b => b.sample).map(b => b.id));
    const sampleReaders = new Set(state.readers.filter(r => r.sample).map(r => r.id));
    state.books = state.books.filter(b => !bookIds.has(b.id));
    state.readers = state.readers.filter(r => !sampleReaders.has(r.id));
    const gone = x => bookIds.has(x.bookId) || sampleReaders.has(x.readerId);
    state.shelf = state.shelf.filter(e => !gone(e));
    state.takes = state.takes.filter(t => !gone(t));
    state.quotes = state.quotes.filter(q => !gone(q));
    state.passes = state.passes.filter(p => !bookIds.has(p.bookId) && !sampleReaders.has(p.from) && !sampleReaders.has(p.to));
    state.samples = false; commit(); toast('a fresh, empty nook ✿');
  },
  'new-wish': () => openBookForm(null, { shelfAs: 'wish' }),
  'got-it': el => { setStatus(el.dataset.id, 'next'); commit(); confetti(); toast(`${book(el.dataset.id).title} is yours! → up next ♡`); },
  'pick-tag': el => { ui.tag = ui.tag === el.dataset.k ? null : el.dataset.k; render(); },
  'goto-tag': el => { ui.tag = el.dataset.k; closeModal(); go('collections'); },
  'add-tag': el => { const f = $('[name="tags"]'); const cur = parseTags(f.value); if (!cur.includes(el.dataset.k)) f.value = [...cur, el.dataset.k].join(', '); },
  dtab: el => { ui.detailTab = el.dataset.k; ui.modalRefresh && ui.modalRefresh(); },
  qfilter: el => { ui.quoteFilter = el.dataset.k; render(); },
  'add-quote': el => openQuoteForm(el.dataset.id || null),
  'edit-quote': el => openQuoteForm(null, el.dataset.id),
  'save-quote': () => {
    const m = $('.modal'); const d = m._quote;
    d.bookId = $('[name="qbook"]', m).value; d.text = $('[name="qtext"]', m).value.trim(); d.page = $('[name="qpage"]', m).value.trim(); d.note = $('[name="qnote"]', m).value.trim();
    if (!d.text) { $('#fQtext', m).classList.add('bad'); shake(); return; }
    const i = state.quotes.findIndex(q => q.id === d.id);
    if (i >= 0) state.quotes[i] = d; else state.quotes.push(d);
    closeModal(); commit(); toast('quote tucked away ❝');
  },
  'delete-quote': el => {
    if (!el.classList.contains('armed')) { el.classList.add('armed'); el.textContent = 'really delete?'; return; }
    state.quotes = state.quotes.filter(q => q.id !== el.dataset.id); closeModal(); commit(); toast('quote deleted');
  },
  'fav-quote': el => { const q = state.quotes.find(x => x.id === el.dataset.id); if (q) q.fav = !q.fav; commit(); },
  'copy-quote': async el => {
    const q = state.quotes.find(x => x.id === el.dataset.id); const b = book(q.bookId);
    toast(await copyText(`“${q.text}”\n— ${b.title}${b.author ? `, ${b.author}` : ''}${q.page ? ` (p. ${q.page})` : ''}`) ? 'quote copied ❝' : "couldn't reach the clipboard");
  },
  rfilter: el => { ui.reviewFilter = el.dataset.k; render(); },

  // book form
  lookup: () => lookup(),
  'pick-result': el => {
    const m = $('.modal'); const x = m._results[+el.dataset.i];
    const set = (n, v) => { const f = $(`[name="${n}"]`, m); if (f && v != null && v !== '') f.value = v; };
    set('title', x.title); set('author', (x.author_name || []).slice(0, 2).join(', ')); set('pages', x.number_of_pages_median); set('year', x.first_publish_year);
    if (x.cover_i) set('coverUrl', `https://covers.openlibrary.org/b/id/${x.cover_i}-L.jpg`);
    const g = guessGenre(x.subject); if (g) set('genre', g);
    $('#lkr', m).innerHTML = `<div class="muted" style="padding:6px 8px">✓ filled in — tweak anything below</div>`;
  },
  swatch: el => { const m = $('.modal'); m._draft.color = el.dataset.c; $$('.swatch', m).forEach(s => s.classList.toggle('on', s === el)); },
  'shelf-as': el => $('.modal')._setShelfAs(el.dataset.status),
  'save-book': () => saveBook(),
  'delete-book': el => {
    if (!el.classList.contains('armed')) { el.classList.add('armed'); el.textContent = 'really delete? (everyone’s takes too)'; return; }
    const id = el.dataset.id;
    state.books = state.books.filter(b => b.id !== id);
    state.shelf = state.shelf.filter(e => e.bookId !== id);
    state.takes = state.takes.filter(t => t.bookId !== id);
    state.passes = state.passes.filter(p => p.bookId !== id);
    state.quotes = state.quotes.filter(q => q.bookId !== id);
    closeModal(); commit(); toast('book removed');
  },

  // take form
  take: el => openTakeForm(el.dataset.id),
  pick: el => {
    const m = $('.modal'); const { k, v } = el.dataset; const d = m._take;
    d[k] = d[k] === v && k !== 'verdict' && k !== 'finished' ? '' : v;
    $$(`[data-action="pick"][data-k="${k}"]`, m).forEach(b => b.classList.toggle('on', d[k] === b.dataset.v));
    if (k === 'finished') $('#dnfAt', m).hidden = v !== 'dnf';
  },
  mood: el => {
    const d = $('.modal')._take; const v = el.dataset.v;
    d.moods = d.moods.includes(v) ? d.moods.filter(x => x !== v) : [...d.moods, v];
    el.classList.toggle('on', d.moods.includes(v));
  },
  'save-take': () => saveTake(),
  'delete-take': el => {
    if (!el.classList.contains('armed')) { el.classList.add('armed'); el.textContent = 'really delete?'; return; }
    state.takes = state.takes.filter(t => !(t.bookId === el.dataset.id && t.readerId === state.me));
    closeModal(); commit(); toast('take deleted');
  },

  // pass along
  pass: el => openPass(el.dataset.id),
  'pass-to': el => { const s = $('.modal')._to; s.has(el.dataset.id) ? s.delete(el.dataset.id) : s.add(el.dataset.id); el.classList.toggle('on', s.has(el.dataset.id)); },
  'send-pass': el => {
    const m = $('.modal'); const to = [...m._to]; const note = $('[name="note"]', m).value.trim();
    if (!to.length) { shake(); toast('pick who to pass it to'); return; }
    to.forEach(rid => state.passes.push({ id: uid(), from: state.me, to: rid, bookId: el.dataset.id, note, createdAt: todayISO(), seen: false, dismissed: false }));
    closeModal(); commit(); toast(`passed to ${to.map(id => reader(id).name).join(' & ')} ✉`);
  },
  'make-code': async el => {
    const code = shareCode(el.dataset.id);
    $('#codeOut').innerHTML = `<div class="share-code">${esc(code)}</div>`;
    toast(await copyText(code) ? 'share code copied ✉' : 'select the code to copy it');
  },
  'copy-msg': async el => { toast(await copyText(shareMessage(el.dataset.id)) ? 'message copied, paste it anywhere ✉' : "couldn't reach the clipboard"); },

  // readers
  'switch-reader': el => { state.me = el.dataset.id; closeModal(); commit(); toast(`reading as ${me().name} ${me().emoji}`); },
  'edit-reader': el => { ui.editReader = el.dataset.id; $('#readerForm').innerHTML = readerFormHTML(el.dataset.id); $('[name="rname"]').focus(); },
  'cancel-reader': () => { ui.editReader = null; $('#readerForm').innerHTML = readerFormHTML(null); },
  'r-emoji': el => { ui.readerDraft.emoji = el.dataset.v; $$('.emoji-pick button').forEach(b => b.classList.toggle('on', b === el)); },
  'r-color': el => { ui.readerDraft.color = el.dataset.c; $$('#readerForm .swatch').forEach(b => b.classList.toggle('on', b === el)); },
  'save-reader': () => {
    const name = $('[name="rname"]').value.trim();
    if (!name) { $('#fRname').classList.add('bad'); shake(); return; }
    const d = ui.readerDraft; d.name = name;
    if (ui.editReader) Object.assign(reader(ui.editReader), { name, emoji: d.emoji, color: d.color });
    else state.readers.push({ id: uid(), name, emoji: d.emoji, color: d.color });
    ui.editReader = null; commit(); toast(`${d.emoji} ${name} is in the nook`);
  },
  'delete-reader': el => {
    if (!el.classList.contains('armed')) { el.classList.add('armed'); el.textContent = 'remove their shelves & takes?'; return; }
    const id = el.dataset.id;
    state.readers = state.readers.filter(r => r.id !== id);
    state.shelf = state.shelf.filter(e => e.readerId !== id);
    state.takes = state.takes.filter(t => t.readerId !== id);
    state.passes = state.passes.filter(p => p.from !== id && p.to !== id);
    state.quotes = state.quotes.filter(q => q.readerId !== id);
    if (state.me === id) state.me = realReaders()[0].id;
    ui.editReader = null; commit();
  },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const fn = actions[el.dataset.action];
  if (fn) { e.preventDefault(); fn(el, e); }
});

// page number updates
document.addEventListener('change', e => {
  const wid = e.target.dataset?.wishnote;
  if (wid) { const en = entry(wid); if (en) { en.wishNote = e.target.value.trim(); save(); } return; }
  const id = e.target.dataset?.page; if (!id) return;
  const b = book(id), en = entry(id); if (!b || !en) return;
  const pg = clamp(parseInt(e.target.value) || 0, 0, b.pages || 99999);
  en.page = pg;
  if (b.pages && pg >= b.pages) { commit(); toast('last page! mark it finished? ✓'); return; }
  commit();
});
document.addEventListener('keydown', e => {
  if (e.target.dataset?.page && e.key === 'Enter') e.target.blur();
});

// drag to reorder the queue
let dragId = null;
document.addEventListener('dragstart', e => { const it = e.target.closest?.('[data-drag]'); if (!it) return; dragId = it.dataset.drag; it.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; });
document.addEventListener('dragend', e => { e.target.closest?.('[data-drag]')?.classList.remove('dragging'); $$('.q-item.over').forEach(x => x.classList.remove('over')); dragId = null; });
document.addEventListener('dragover', e => { const it = e.target.closest?.('[data-drag]'); if (!it || !dragId) return; e.preventDefault(); $$('.q-item.over').forEach(x => x !== it && x.classList.remove('over')); it.classList.add('over'); });
document.addEventListener('drop', e => {
  const it = e.target.closest?.('[data-drag]'); if (!it || !dragId) return; e.preventDefault();
  const list = mine('next'); const from = list.findIndex(x => x.b.id === dragId), to = list.findIndex(x => x.b.id === it.dataset.drag);
  if (from < 0 || to < 0 || from === to) return;
  const [moved] = list.splice(from, 1); list.splice(to, 0, moved); list.forEach((x, k) => x.e.order = k + 1); commit();
});

// search + keys
$('#search').addEventListener('input', e => { ui.search = e.target.value; render(); });
document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
  if (e.key === 'Escape') { if ($('.modal')) closeModal(); else if (typing) document.activeElement.blur(); }
  if (typing) return;
  if (e.key === '/') { e.preventDefault(); $('#search').focus(); }
  if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !$('.modal')) { e.preventDefault(); openBookForm(); }
});

// ───────────── boot ─────────────
applyTheme();
buildAmbient();
render();
if (!native ? !localStorage.getItem(STORAGE_KEY) : !window.__INITIAL_DATA__) save();
if (!state.welcomed) setTimeout(openWelcome, 350);
if (!native) {
  $('#macLink').hidden = false;
  // ask the browser not to tidy away the library when storage runs low
  navigator.storage?.persist?.().catch(() => {});
}
