/* Pagine · catálogo de libros gratis (Project Gutenberg vía Gutendex) */
(() => {
  'use strict';

  const APP_NAME = 'Pagine';

  /* ================= Configuración ================= */

  // Idiomas de los libros
  const LANGS = [
    { code: 'it', label: 'Italiano', name: 'italiano', flag: '🇮🇹', enabled: true },
    { code: 'es', label: 'Español', name: 'español', flag: '🇪🇸', enabled: true },
    { code: 'en', label: 'English', name: 'inglés', flag: '🇬🇧', enabled: true },
  ];

  // "keys": palabras que se buscan en los temas y estanterías de Gutenberg.
  const CATEGORIES = [
    { slug: 'populares', name: 'Más leídos', em: '⭐', keys: null, c: '#ffd6a5', desc: 'Los libros más descargados.' },
    { slug: 'faciles', name: 'Fáciles para empezar', em: '🟢', keys: null, level: 1, c: '#caf0d4', desc: 'Lecturas sencillas: oraciones cortas y palabras de uso común.' },
    { slug: 'novela', name: 'Novela', em: '📖', keys: ['fiction', 'novels', 'romanz'], c: '#bde0fe', desc: 'Novelas y relatos de ficción.' },
    { slug: 'poesia', name: 'Poesía', em: '🌸', keys: ['poetry', 'poems', 'poesi', 'sonnets'], c: '#ffc8dd', desc: 'Versos de los grandes poetas.' },
    { slug: 'teatro', name: 'Teatro', em: '🎭', keys: ['drama', 'plays', 'teatro', 'comedies', 'tragedies', 'libretto', 'opera'], c: '#cdb4db', desc: 'Comedias, tragedias y obras de teatro.' },
    { slug: 'cuentos', name: 'Cuentos', em: '🌙', keys: ['short stories', 'novelle', 'racconti', 'tales'], c: '#fdffb6', desc: 'Historias breves para leer de una sentada.' },
    { slug: 'infantil', name: 'Infantil', em: '🧸', keys: ['children', 'fairy tales', 'fables', 'juvenile'], c: '#caffbf', desc: 'Fábulas y libros para niños.' },
    { slug: 'historia', name: 'Historia', em: '🏛️', keys: ['history', 'storia'], c: '#e2ece9', desc: 'Historia, crónicas y memorias.' },
    { slug: 'biografias', name: 'Biografías', em: '👤', keys: ['biograph', 'memoir', 'autobiograph'], c: '#ffcfd2', desc: 'Vidas de personajes célebres.' },
    { slug: 'filosofia', name: 'Filosofía', em: '💭', keys: ['philosophy', 'ethics'], c: '#d0d1ff', desc: 'Pensamiento, ensayo y filosofía.' },
    { slug: 'viajes', name: 'Viajes', em: '🧭', keys: ['travel', 'voyages', 'viaggi'], c: '#a0e7e5', desc: 'Relatos de viajes y aventuras.' },
  ];

  // Listas sugeridas: se arman solas con el nivel, el largo (minutos) y el tema de cada libro.
  const LIT = ['fiction', 'novels', 'romanz', 'poetry', 'poems', 'poesi', 'sonnets', 'drama', 'plays', 'teatro', 'comedies', 'tragedies', 'short stories', 'novelle', 'racconti', 'tales', 'fables', 'children', 'literature', 'letteratura'];
  const LISTS = [
    { slug: 'empezar', name: 'Para empezar', em: '🌱', level: 1, g: ['#d7f5df', '#b6e6c4'], desc: 'Libros fáciles y populares para tus primeras lecturas.' },
    { slug: 'cortos', name: 'Clásicos cortos', em: '⏱️', max: 120, min: 15, keys: LIT, g: ['#ffe3ec', '#ffc7da'], desc: 'Se leen en menos de 2 horas.' },
    { slug: 'tarde', name: 'Para una tarde', em: '☕', max: 45, min: 5, keys: LIT, g: ['#fff1cc', '#ffe08f'], desc: 'Menos de 45 minutos de lectura.' },
    { slug: 'escuchar', name: 'Para escuchar', em: '🎧', max: 240, keys: ['poetry', 'poems', 'poesi', 'fairy tales', 'fables', 'short stories', 'novelle', 'racconti', 'tales', 'children'], g: ['#e4dcff', '#cbbcff'], desc: 'Poesía, fábulas y cuentos que suenan bonito en voz alta.' },
  ];
  const listName = l => l.slug === 'empezar' ? `Para empezar en ${LANGS.find(x => x.code === S.lang)?.name || ''}` : l.name;

  // Portadas generadas en tonos pastel
  const GRADIENTS = [
    ['#fbe1e8', '#f6c1d1'], ['#e4ddf7', '#c9bcf0'], ['#d2efe2', '#a9dfc7'], ['#fbe1d0', '#f6c4a4'],
    ['#d6e7f8', '#b0d0f1'], ['#f4ebc6', '#ead893'], ['#e2f0cb', '#c5e1a5'], ['#ffdfd3', '#fec8b8'],
    ['#dcd3ff', '#bfb2ff'], ['#c7f0ec', '#9fe2da'], ['#f9d5e5', '#eeb4cf'], ['#e8e8f8', '#cfd0ef'],
  ];

  // Temas (mismas paletas que Mis series): [fondo, tarjeta, tarjeta2, acento, texto, apagado]
  const PAL = {
    lavanda:  { n: 'Lavanda',      L: ['#f4f1fb', '#ffffff', '#e4ddf7', '#8a75cf', '#2c2640', '#837b9c'], D: ['#18161f', '#221f2c', '#302b40', '#b9a9f0', '#f1eef8', '#a39cb5'] },
    rosa:     { n: 'Rosa algodón', L: ['#fdf1f4', '#ffffff', '#f9dbe5', '#d9688f', '#3a2530', '#97798a'], D: ['#1f171b', '#2a1f24', '#3a2a31', '#f2a7bf', '#f6eef1', '#b09aa3'] },
    menta:    { n: 'Menta',        L: ['#eef8f3', '#ffffff', '#d2efe2', '#3a9a75', '#1f3a30', '#6b9083'], D: ['#141c19', '#1b2622', '#24352e', '#8fdcbc', '#ecf6f1', '#94ada3'] },
    durazno:  { n: 'Durazno',      L: ['#fdf4ee', '#ffffff', '#fbe1d0', '#d9774a', '#40281b', '#9e8170'], D: ['#1e1814', '#29201b', '#3a2c24', '#f7b892', '#f7efe9', '#b3a194'] },
    cielo:    { n: 'Cielo',        L: ['#eef5fc', '#ffffff', '#d6e7f8', '#4a8cca', '#1e3045', '#758da6'], D: ['#141a21', '#1b232d', '#25313f', '#9cc6ee', '#edf3f9', '#98a8b8'] },
    vainilla: { n: 'Vainilla',     L: ['#fcf9ec', '#ffffff', '#f4ebc6', '#a88424', '#3a3220', '#958a66'], D: ['#1c1a13', '#26231a', '#353022', '#e8cf7e', '#f6f2e4', '#ada58c'] },
    papel:    { n: 'Papel',        L: ['#f7f3ec', '#fffdf9', '#ece4d6', '#9a6b4f', '#33291f', '#8a7d6e'], D: ['#1a1714', '#24201c', '#332d27', '#e0b896', '#f3ede5', '#ab9f92'] },
  };
  const SHAPES = { recta: [6, 6, 4], redonda: [18, 14, 12], burbuja: [26, 22, 16] };

  /* ================= Utilidades ================= */

  const $ = (sel, root = document) => root.querySelector(sel);
  const view = $('#view');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  let toastT;
  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); };

  const h2r = h => { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const r2h = a => '#' + a.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => r2h(h2r(a).map((x, i) => x + (h2r(b)[i] - x) * t));
  const lum = h => { const [r, g, b] = h2r(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  function hsl(h, s, l) { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return r2h([0, 8, 4].map(n => 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))))); }
  function hueOf(hex) { const [r, g, b] = h2r(hex).map(v => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return 0; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; }

  /* ================= Ajustes guardados ================= */

  const S = Object.assign(
    { palette: 'lavanda', custom: '#9b8ce0', mode: 'sistema', shape: 'redonda', lang: 'it', lock: {} },
    JSON.parse(localStorage.getItem('pagine.settings') || '{}'));
  const save = () => localStorage.setItem('pagine.settings', JSON.stringify(S));
  if (!LANGS.some(l => l.code === S.lang && l.enabled)) S.lang = 'it';

  /* ================= Tema ================= */

  function palette(key) {
    if (key === 'custom') {
      const c = S.custom, h = hueOf(c);
      return { L: [hsl(h, 45, 96), '#ffffff', hsl(h, 50, 89), c, hsl(h, 30, 18), hsl(h, 12, 48)],
               D: [hsl(h, 15, 10), hsl(h, 15, 14), hsl(h, 15, 20), mix(c, '#ffffff', .45), hsl(h, 20, 94), hsl(h, 10, 64)] };
    }
    return PAL[key] || PAL.lavanda;
  }
  function themeVars([bg, card, card2, acc, tx, mut], dark) {
    return { bg, card, card2, acc, tx, mut, on: lum(acc) > .35 ? '#17151c' : '#ffffff',
      tx2: mix(tx, bg, .18), line: dark ? mix(card, tx, .08) : card2 };
  }
  const mqDark = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  function applyTheme() {
    const dark = S.mode === 'oscuro' || (S.mode === 'sistema' && mqDark && mqDark.matches);
    const p = palette(S.palette);
    const V = { L: themeVars(p.L, false), D: themeVars(p.D, true) };
    const sh = SHAPES[S.shape] || SHAPES.redonda;
    [V.L, V.D].forEach(v => { v.rc = sh[0] + 'px'; v.rb = sh[1] + 'px'; v.rp = sh[2] + 'px'; });
    const v = V[dark ? 'D' : 'L'];
    for (const k in v) document.documentElement.style.setProperty('--' + k, v[k]);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    $('meta[name="theme-color"]').content = v.bg;
    try { localStorage.setItem('pagine.themevars', JSON.stringify(V)); } catch { /* sin espacio */ }
  }
  mqDark?.addEventListener?.('change', applyTheme);

  /* ================= Datos ================= */

  // El catálogo vive en data/<idioma>.json; lo arma GitHub Actions cada semana desde Project Gutenberg.
  const catalogs = {};
  function loadCatalog(lang = S.lang) {
    if (!catalogs[lang]) {
      catalogs[lang] = fetch(`data/${lang}.json`, { cache: 'no-cache' })
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(async j => {
          const side = f => fetch(`data/${f}_${lang}.json`, { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
          const [lv, mins] = await Promise.all([side('niveles'), side('largo')]);
          return j.books.map(b => Object.assign(normalize(b), { level: lv[b.id] || 0, mins: mins[b.id] || 0, lang }));
        })
        .catch(e => { delete catalogs[lang]; throw e; });
    }
    return catalogs[lang];
  }

  const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const GB = 'https://www.gutenberg.org';

  function normalize(b) {
    const full = (b.t || 'Sin título').replace(/\s+/g, ' ').trim();
    const [title, ...rest] = full.split(/[:;]\s/);
    return {
      id: b.id, title: title.trim(), subtitle: rest.join(': ').trim(),
      authors: b.a.filter(n => !/^(anonymous|various|unknown)$/i.test(n)).map((name, i) => ({ name, years: i === 0 ? b.y : '' })),
      summary: '',
      subjects: [...new Set(b.b.filter(x => !/^IT /.test(x)).concat(b.s))].slice(0, 6),
      topics: fold([...b.b, ...b.s].join(' | ')),
      words: fold(full + ' ' + b.a.join(' ')),
      cover: b.g ? '' : `${GB}/cache/epub/${b.id}/pg${b.id}.cover.medium.jpg`,
      epub: `${GB}/ebooks/${b.id}.epub3.images`,
      html: `${GB}/ebooks/${b.id}.html.images`,
      downloads: b.d || 0,
    };
  }

  // Libros que ya tienen el texto descargado para el lector
  let AVAIL = null;
  const loadAvail = () => AVAIL || (AVAIL = fetch('data/disponibles.json', { cache: 'no-cache' })
    .then(r => r.ok ? r.json() : []).then(a => new Set(a.map(String))).catch(() => { AVAIL = null; return new Set(); }));
  // Todos los idiomas juntos: para tu biblioteca, lo que estás leyendo y abrir un libro por su número
  async function loadAll() {
    const lists = await Promise.allSettled(LANGS.filter(l => l.enabled).map(l => loadCatalog(l.code)));
    const seen = new Map();
    for (const r of [{ value: await loadCatalog() }, ...lists]) if (r.value) for (const b of r.value) if (!seen.has(b.id)) seen.set(b.id, b);
    return [...seen.values()];
  }
  async function findBook(id) {
    if (bookCache.has(String(id))) return bookCache.get(String(id));
    const b = (await loadAll()).find(x => String(x.id) === String(id));
    if (b) bookCache.set(String(id), b);
    return b;
  }

  const PAGE = 32;
  const SORTS = [['pop', 'Más leídos'], ['az', 'Título A–Z'], ['autor', 'Autor'], ['nuevos', 'Recién llegados']];
  const byText = k => (a, b) => (a[k] || '').localeCompare(b[k] || '', S.lang, { sensitivity: 'base' });
  const LEVELS = { 1: ['🟢', 'Fácil'], 2: ['🟡', 'Medio'], 3: ['🔴', 'Difícil'] };
  async function query({ cat = null, search = '', author = '', ids = null, sort = 'pop', page = 1, level = 0 }) {
    let books = ids ? await loadAll() : await loadCatalog();
    level = level || cat?.level || 0;
    if (level) books = books.filter(b => b.level === level);
    if (ids) { const pos = new Map(ids.map((id, i) => [String(id), i])); books = books.filter(b => pos.has(String(b.id))).sort((a, b) => pos.get(String(a.id)) - pos.get(String(b.id))); }
    if (author) books = books.filter(b => b.authors.some(a => a.name === author));
    if (cat && cat.keys) books = books.filter(b => cat.keys.some(k => b.topics.includes(k)));
    if (cat?.max) books = books.filter(b => b.mins && b.mins <= cat.max && b.mins >= (cat.min || 0));
    if (search) {
      const terms = fold(search).split(/\s+/).filter(Boolean);
      books = books.filter(b => terms.every(t => b.words.includes(t)));
    }
    if (sort === 'az') books = [...books].sort(byText('title'));
    else if (sort === 'autor') books = [...books].sort((a, b) => (a.authors[0]?.name || 'zzz').localeCompare(b.authors[0]?.name || 'zzz', S.lang) || byText('title')(a, b));
    else if (sort === 'nuevos') books = [...books].sort((a, b) => b.id - a.id);
    return { count: books.length, next: books.length > page * PAGE, books: books.slice((page - 1) * PAGE, page * PAGE) };
  }

  /* ================= Libros descargados (sin internet) ================= */
  const OFF = {
    set: new Set(), ok: 'caches' in window,
    key: id => new URL(`books/${id}.json.gz`, location.href).pathname,
    async refresh() {
      if (!this.ok) return this.set;
      const keys = await (await caches.open('pagine-libros')).keys();
      this.set = new Set(keys.map(r => (r.url.match(/books\/(\d+)\.json\.gz/) || [])[1]).filter(Boolean).map(Number));
      return this.set;
    },
    has(id) { return this.set.has(Number(id)); },
    async add(id) {
      const c = await caches.open('pagine-libros');
      const res = await fetch(`books/${id}.json.gz`, { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      await c.put(this.key(id), res);
      this.set.add(Number(id));
      if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
    },
    async remove(id) { await (await caches.open('pagine-libros')).delete(this.key(id)); this.set.delete(Number(id)); },
    async clear() { await caches.delete('pagine-libros'); this.set.clear(); },
    async size() { const e = await navigator.storage?.estimate?.().catch(() => null); return e ? e.usage : 0; },
  };
  const offReady = OFF.refresh().catch(() => OFF.set);

  /* ================= Mi biblioteca ================= */
  let LIB = JSON.parse(localStorage.getItem('pagine.lib') || '[]');
  const inLib = id => LIB.includes(Number(id));
  function toggleLib(id) {
    id = Number(id);
    LIB = inLib(id) ? LIB.filter(x => x !== id) : [id, ...LIB];
    localStorage.setItem('pagine.lib', JSON.stringify(LIB));
    toast(inLib(id) ? '💜 Guardado en Mi biblioteca' : 'Quitado de Mi biblioteca');
    return inLib(id);
  }

  /* ================= Componentes ================= */

  function coverHTML(b) {
    const [a, z] = GRADIENTS[hash(b.title) % GRADIENTS.length];
    const gen = `<div class="gen-cover" style="--g:linear-gradient(160deg,${a},${z})">
        <div><div class="t">${esc(b.title)}</div><div class="orn"></div></div>
        <div class="a">${esc(b.authors[0]?.name || '')}</div></div>`;
    const img = b.cover && !S.pastelCovers ? `<img src="${esc(b.cover)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : '';
    return `<div class="cover">${gen}${img}</div>`;
  }

  function ago(t) {
    if (!t) return '';
    const m = (Date.now() - t) / 60000;
    if (m < 2) return 'ahora mismo';
    if (m < 60) return `hace ${Math.round(m)} min`;
    const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    if (t >= d0.getTime()) return `hoy, hace ${Math.round(m / 60)} h`;
    if (t >= d0.getTime() - 864e5) return 'ayer';
    const d = Math.ceil((d0.getTime() - t) / 864e5);
    return d < 31 ? `hace ${d} días` : new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short' });
  }
  const fmtMin = m => m >= 60 ? `≈ ${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `≈ ${Math.max(1, Math.round(m))} min`;

  const progOf = id => (window.PagineReader ? PagineReader.progress()[id] : null);
  const bookHTML = (b, showProg) => {
    const p = showProg && progOf(b.id);
    const dl = OFF.has(b.id) ? '<span class="dltag" title="Disponible sin internet">⬇</span>' : '';
    const cov = coverHTML(b).replace(/<\/div>$/, dl + (p ? `<span class="ptag">${p.done ? '✓' : (p.p || 0) + '%'}</span><span class="pbar"><i style="width:${p.done ? 100 : p.p || 0}%"></i></span></div>` : '</div>'));
    return `<button class="book" data-id="${b.id}" aria-label="${esc(b.title)}">
      ${cov}
      <span class="title">${esc(b.title)}</span>
      <span class="author">${esc(b.authors.map(a => a.name).join(', ') || 'Anónimo')}</span>
    </button>`;
  };

  const skeletons = n => Array.from({ length: n }, () =>
    `<div class="book skel" aria-hidden="true"><div class="cover"></div><div class="bar"></div><div class="bar short"></div></div>`).join('');

  const bookCache = new Map();
  const remember = books => books.forEach(b => bookCache.set(String(b.id), b));

  const chipsHTML = active => `<nav class="chips" aria-label="Categorías">${CATEGORIES.map(c =>
    `<a class="chip ${c.slug === active ? 'on' : ''}" href="#/c/${c.slug}"><span class="em">${c.em}</span>${esc(c.name)}</a>`).join('')}</nav>`;

  const mobileSearch = (q = '') => `<form class="search mobile-search" data-search role="search">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <input type="search" name="q" value="${esc(q)}" placeholder="Buscar título o autor…" autocomplete="off" aria-label="Buscar"></form>`;

  function setTab(tab) {
    document.querySelectorAll('[data-tab]').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  }

  /* ================= Vistas ================= */

  function miniCover(b) {
    const [a, z] = GRADIENTS[hash(b.title) % GRADIENTS.length];
    const img = b.cover && !S.pastelCovers ? `<img src="${esc(b.cover)}" alt="" loading="lazy" onerror="this.remove()">` : '';
    return `<span class="cl-cov" style="background:linear-gradient(160deg,${a},${z})"><span>${esc(b.title)}</span>${img}</span>`;
  }

  function goalHTML() {
    const g = PagineReader.goal(); if (!g) return '';
    const m = PagineReader.stats.minutesToday(), f = Math.min(1, m / g), st = PagineReader.stats.streak();
    return `<a class="goal ${f >= 1 ? 'ok' : ''}" href="#/progreso" aria-label="Ver mi progreso"><div class="goal-ring" style="--f:${f}"><span>${f >= 1 ? '✓' : m}</span></div>
      <div><b>${f >= 1 ? '🎯 ¡Meta de hoy cumplida!' : `Hoy llevas ${m} de ${g} minutos`}</b><small>${f >= 1 ? 'Muy bien, sigue así' : `Te faltan ${g - m} min para tu meta`}${st > 1 ? ` · 🔥 ${st} días seguidos` : ''}</small></div><span class="goal-go">›</span></a>`;
  }

  function renderHome() {
    setTab('inicio');
    view.innerHTML = `
      ${chipsHTML(null)}
      ${mobileSearch()}
      <div class="sync-nudge" id="syncNudge" hidden></div>
      ${goalHTML()}
      <section class="continue" id="continueCard" hidden></section>
      <section class="lists" id="homeLists">
        <div class="shx"><h2>📚 Listas para ti</h2><a href="#/categorias">Ver todas</a></div>
        <div class="lst">${LISTS.map(listCard).join('')}</div>
      </section>
      ${LIB.length ? `
        <section class="shelf" style="--c:var(--card2)" data-lib>
          <div class="shelf-head"><h2><span class="em">💜</span>Mi biblioteca</h2><a href="#/biblioteca">Ver todo</a></div>
          <div class="row">${skeletons(Math.min(LIB.length, 8))}</div>
        </section>` : ''}
      ${CATEGORIES.map(c => `
        <section class="shelf" style="--c:${c.c}" data-slug="${c.slug}">
          <div class="shelf-head"><h2><span class="em">${c.em}</span>${esc(c.name)}</h2><a href="#/c/${c.slug}">Ver todo</a></div>
          <div class="row">${skeletons(8)}</div>
        </section>`).join('')}`;

    fillLists($('#homeLists'));
    if (!sessionStorage.getItem('pagine.nudge')) dailyBackup();
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target); loadShelf(e.target);
    }), { rootMargin: '400px 0px' });
    view.querySelectorAll('.shelf[data-slug]').forEach(s => io.observe(s));
    const prog = window.PagineReader ? PagineReader.progress() : {};
    const reading = Object.entries(prog).filter(([, p]) => !p.done).sort((a, b) => b[1].t - a[1].t).map(([id]) => Number(id)).slice(0, 20);
    if (reading.length) query({ ids: reading, sort: '' }).then(({ books }) => {
      if (!books.length) return;
      remember(books);
      const card = $('#continueCard');
      card.hidden = false;
      card.innerHTML = `
        <div class="cl-head"><h2>📖 Continuar leyendo</h2>${books.length > 3 ? `<a href="#/biblioteca" data-leyendo>Ver todos (${books.length})</a>` : ''}</div>
        <div class="cl-list">${books.slice(0, 3).map(b => {
          const p = prog[b.id];
          return `<a class="cl-row" href="#/leer/${b.id}">
            ${miniCover(b)}
            <div class="cl-tx"><b>${esc(b.title)}</b><small>${esc(b.authors[0]?.name || 'Anónimo')} · ${esc(ago(p.t))}</small>
              <div class="cl-bar"><i style="width:${p.p || 0}%"></i></div>
              <small>${p.p || 0}%${p.n ? ` · Capítulo ${p.ch + 1} de ${p.n}` : ''}${p.left ? ` · ⏳ ${fmtMin(p.left)}` : ''}</small></div>
            <span class="cl-play" aria-label="Seguir leyendo">▶</span></a>`;
        }).join('')}</div>`;
      const all = $('[data-leyendo]', card); if (all) all.onclick = () => sessionStorage.setItem('pagine.libf', 'leyendo');
    }).catch(() => {});
    const libShelf = $('.shelf[data-lib]');
    if (libShelf) query({ ids: LIB, sort: '' }).then(({ books }) => { remember(books); $('.row', libShelf).innerHTML = books.slice(0, 20).map(bookHTML).join(''); }).catch(() => libShelf.remove());
  }

  function listCard(l) {
    return `<a class="lcard" href="#/l/${l.slug}" data-list="${l.slug}" style="--g:linear-gradient(150deg,${l.g[0]},${l.g[1]})">
      <b>${l.em} ${esc(listName(l))}</b><small>${esc(l.desc)}</small><span class="lcov"></span></a>`;
  }
  function fillLists(box) {
    if (!box) return;
    box.querySelectorAll('[data-list]').forEach(card => {
      const l = LISTS.find(x => x.slug === card.dataset.list);
      query({ cat: l }).then(({ books, count }) => {
        if (!count) { card.remove(); if (!box.querySelector('[data-list]')) box.remove(); return; }
        $('small', card).textContent = `${count} ${count === 1 ? 'libro' : 'libros'} · ${l.desc}`;
        const seen = new Set();
        const k = b => fold(b.title).replace(/^(la|il|lo|el|the|le|i)\s+/, '').slice(0, 18);
        $('.lcov', card).innerHTML = books.filter(b => !seen.has(k(b)) && seen.add(k(b))).slice(0, 4).map(miniCover).join('');
      }).catch(() => {});
    });
  }

  async function loadShelf(section) {
    const cat = CATEGORIES.find(c => c.slug === section.dataset.slug);
    const row = $('.row', section);
    try {
      const { books } = await query({ cat });
      remember(books);
      if (!books.length) { section.remove(); return; }
      row.innerHTML = books.slice(0, 20).map(bookHTML).join('');
      const stack = $('#heroStack');
      if (cat.slug === 'populares' && stack) {
        stack.innerHTML = books.slice(0, 3).map((b, i) => coverHTML(b).replace('class="cover"', `class="cover" style="--r:${[-6, 2, 8][i]}deg"`)).join('');
      }
    } catch {
      row.innerHTML = `<p class="notice">No se pudieron cargar estos libros. <button class="btn2" data-retry>Reintentar</button></p>`;
      $('[data-retry]', row).onclick = () => { row.innerHTML = skeletons(8); loadShelf(section); };
    }
  }

  function renderCategories() {
    setTab('categorias');
    view.innerHTML = `
      <div class="page-head"><h1>Categorías</h1><p>Escoge qué te provoca leer hoy.</p></div>
      <section class="lists lists-grid" id="catLists"><div class="shx"><h2>📚 Listas</h2></div><div class="lst">${LISTS.map(listCard).join('')}</div></section>
      <div class="shx"><h2>🗂️ Temas</h2></div>
      <div class="cats">${CATEGORIES.map(c => `
        <a class="cat" style="--c:${c.c}" href="#/c/${c.slug}">
          <span class="em">${c.em}</span>
          <span><b>${esc(c.name)}</b><small>${esc(c.desc)}</small></span>
        </a>`).join('')}</div>`;
    fillLists($('#catLists'));
  }

  function renderSearchPage() {
    setTab('buscar');
    view.innerHTML = `${mobileSearch()}
      <div class="page-head"><h1>Buscar</h1><p>Escribe el título o el autor, por ejemplo “Pinocchio” o “Pirandello”.</p></div>
      ${chipsHTML(null)}`;
    setTimeout(() => $('.mobile-search input')?.focus(), 50);
  }

  function renderList({ title, subtitle, cat = null, search = '', author = '', lib = false, slug = null, empty = 'No encontramos libros. Prueba con otra palabra.' }) {
    setTab(lib ? 'biblioteca' : search ? 'buscar' : author ? '' : 'categorias');
    let sort = lib ? 'mine' : (sessionStorage.getItem('pagine.sort') || 'pop');
    const sorts = lib ? [['mine', 'Recientes'], ...SORTS.slice(1)] : SORTS;
    let lf = sessionStorage.getItem('pagine.libf') || 'todos';
    let lvl = cat?.level ? 0 : +(sessionStorage.getItem('pagine.lvl') || 0);
    const libIds = () => {
      const pr = PagineReader.progress();
      const started = Object.entries(pr).sort((a, b) => b[1].t - a[1].t).map(([id]) => Number(id));
      if (lf === 'leyendo') return started.filter(id => !pr[id].done);
      if (lf === 'terminados') return started.filter(id => pr[id].done);
      if (lf === 'porleer') return LIB.filter(id => !pr[id]);
      if (lf === 'descargados') return [...new Set([...started, ...LIB, ...OFF.set])].filter(id => OFF.has(id));
      return [...new Set([...started, ...LIB])];
    };
    view.innerHTML = `
      ${search ? mobileSearch(search) : ''}
      ${lib ? libTabs('libros') : author ? '' : chipsHTML(slug)}
      <div class="page-head"><h1>${esc(title)}</h1><p id="listInfo">${esc(subtitle)}</p></div>
      ${lib ? `<div class="chips libf" id="libf">${[['todos', 'Todos'], ['leyendo', '📖 Leyendo'], ['porleer', '🔖 Por leer'], ['terminados', '✓ Terminados'], ['descargados', '⬇️ Descargados']].map(([k, l]) => `<button class="chip ${k === lf ? 'on' : ''}" data-lf="${k}">${l}</button>`).join('')}</div>` : ''}
      <div class="sortbar" id="sortbar" role="group" aria-label="Ordenar">${sorts.map(([k, l]) => `<button data-sort="${k}" class="${k === sort ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${cat?.level ? '' : `<div class="sortbar lvlbar" id="lvlbar" role="group" aria-label="Nivel"><span>Nivel:</span>${[[0, 'Todos'], ...Object.entries(LEVELS).map(([k, [e, n]]) => [+k, `${e} ${n}`])].map(([k, l]) => `<button data-lvl="${k}" class="${k === lvl ? 'on' : ''}">${l}</button>`).join('')}</div>`}
      <div class="grid" id="grid">${skeletons(12)}</div>
      <div class="more" id="more"></div>`;
    const grid = $('#grid'), more = $('#more'), info = $('#listInfo');
    let page = 1, first = true;
    if (lib) $('#libf').onclick = e => {
      const k = e.target.closest('[data-lf]')?.dataset.lf; if (!k || k === lf) return;
      lf = k; sessionStorage.setItem('pagine.libf', k);
      $('#libf').querySelectorAll('[data-lf]').forEach(b => b.classList.toggle('on', b.dataset.lf === k));
      page = 1; first = true; grid.innerHTML = skeletons(6); load();
    };
    const lb = $('#lvlbar');
    if (lb) lb.onclick = e => {
      const k = e.target.dataset.lvl; if (k === undefined || +k === lvl) return;
      lvl = +k; sessionStorage.setItem('pagine.lvl', k);
      lb.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.lvl === lvl));
      page = 1; first = true; grid.innerHTML = skeletons(12); load();
    };
    $('#sortbar').onclick = e => {
      const k = e.target.dataset.sort; if (!k || k === sort) return;
      sort = k; if (!lib) sessionStorage.setItem('pagine.sort', k);
      $('#sortbar').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.sort === k));
      page = 1; first = true; grid.innerHTML = skeletons(12); load();
    };

    async function load() {
      const token = location.hash;
      more.innerHTML = first ? '' : '<button class="btn" disabled>Cargando…</button>';
      try {
        const data = await query({ cat, search, author, ids: lib ? libIds() : null, sort: sort === 'mine' ? '' : sort, page, level: lvl });
        if (location.hash !== token) return;
        remember(data.books);
        if (first) {
          grid.innerHTML = '';
          info.textContent = data.count ? `${subtitle} · ${data.count.toLocaleString('es')} ${data.count === 1 ? 'libro' : 'libros'}` : empty;
          $('#sortbar').hidden = data.count < 2;
        }
        grid.insertAdjacentHTML('beforeend', data.books.map(b => bookHTML(b, lib)).join(''));
        first = false;
        more.innerHTML = data.next ? '<button class="btn">Cargar más libros</button>' : '';
        if (data.next) $('button', more).onclick = () => { page++; load(); };
      } catch {
        if (first) grid.innerHTML = '';
        more.innerHTML = '<p class="notice">Hubo un problema de conexión. <button class="btn2">Reintentar</button></p>';
        $('button', more).onclick = load;
      }
    }
    load();
  }

  const libTabs = on => `<nav class="libtabs"><a href="#/biblioteca" class="${on === 'libros' ? 'on' : ''}">📚 Libros</a><a href="#/palabras" class="${on === 'palabras' ? 'on' : ''}">⭐ Palabras (${PagineReader.words.all().length})</a><a href="#/subrayados" class="${on === 'marcas' ? 'on' : ''}">🖍️ Subrayados</a><a href="#/progreso" class="${on === 'progreso' ? 'on' : ''}">📊 Progreso</a></nav>`;

  function renderWords() {
    setTab('biblioteca');
    const W = PagineReader.words.all();
    view.innerHTML = `${libTabs('palabras')}
      <div class="page-head"><h1>⭐ Mis palabras</h1><p>${W.length ? `${W.length} ${W.length === 1 ? 'palabra guardada' : 'palabras guardadas'}` : 'Mientras lees, toca una palabra y elige «☆ Guardar palabra» para repasarla aquí.'}</p></div>
      ${W.length ? (() => { const d = PagineReader.words.due().length; return `<div class="rv-cta"><div><b>🃏 Repaso con tarjetas</b><small>${d ? `${d} ${d === 1 ? 'palabra para repasar hoy' : 'palabras para repasar hoy'}` : '✓ Todo repasado por hoy'}</small></div><a class="btn sm" href="#/repaso">${d ? 'Repasar' : 'Repasar igual'}</a></div>`; })() : ''}
      <div class="words">${W.map(x => `
        <div class="wcard" data-w="${esc(x.w)}" data-l="${x.lang || 'it'}">
          <b>${esc(x.w)}${x.lv ? ` <i class="lvl" title="Nivel ${x.lv} de 5">${'●'.repeat(x.lv)}${'○'.repeat(5 - x.lv)}</i>` : ''}</b>
          <div class="wbtns"><button data-say aria-label="Escuchar">🔊</button><button data-del aria-label="Quitar">🗑️</button></div>
          <span class="tr">${esc(x.tr || '—')}</span>
          ${x.s ? `<span class="ctx">«${esc(x.s.length > 220 ? x.s.slice(0, 220) + '…' : x.s)}»</span>` : ''}
          ${x.title ? `<span class="src">De <a href="#/leer/${x.book}">${esc(x.title)}</a></span>` : ''}
        </div>`).join('')}</div>`;
    view.querySelector('.words').onclick = e => {
      const card = e.target.closest('.wcard'); if (!card) return;
      if (e.target.closest('[data-say]')) PagineReader.say(card.dataset.w, card.dataset.l);
      if (e.target.closest('[data-del]')) { PagineReader.words.remove(card.dataset.w); renderWords(); }
    };
  }

  /* ================= Mi progreso ================= */
  async function renderProgress() {
    setTab('biblioteca');
    const st = PagineReader.stats.all(), goal = PagineReader.goal();
    const key = d => d.toLocaleDateString('sv'), minOf = d => Math.round((st.days[key(d)] || 0) / 60000);
    const now = new Date(), mon = new Date(now); mon.setHours(12, 0, 0, 0); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7);
    const week = [...Array(7)].map((_, i) => { const d = new Date(mon); d.setDate(d.getDate() + i); return { d, m: minOf(d), today: key(d) === key(now), future: d > now }; });
    const prev = [...Array(7)].reduce((a, _, i) => { const d = new Date(mon); d.setDate(d.getDate() - 7 + i); return a + minOf(d); }, 0);
    const wk = week.reduce((a, x) => a + x.m, 0), diff = wk - prev;
    // racha más larga
    let best = 0, run = 0, last = null;
    Object.keys(st.days).sort().forEach(k => {
      if (st.days[k] < 60000) { run = 0; last = null; return; }
      const d = new Date(k + 'T12:00'); run = last && (d - last) < 1.5 * 864e5 ? run + 1 : 1; last = d; best = Math.max(best, run);
    });
    const streak = PagineReader.stats.streak();
    const prog = PagineReader.progress(), fin = Object.values(prog).filter(p => p.done);
    const month = key(now).slice(0, 7), finMonth = fin.filter(p => key(new Date(p.fin || p.t)).slice(0, 7) === month).length;
    const W = PagineReader.words.all(), lvOf = x => x.lv || 0;
    const groups = [['Nuevas', '#ffd0d0', x => !lvOf(x)], ['Aprendiendo', '#ffe5a0', x => lvOf(x) >= 1 && lvOf(x) <= 2], ['Casi', '#c8e6ff', x => lvOf(x) === 3], ['Aprendidas', '#bdf0cf', x => lvOf(x) >= 4]].map(([n, c, f]) => [n, c, W.filter(f).length]);
    const learned = groups[3][2];
    const top = Math.max(goal || 0, ...week.map(x => x.m), 10);
    const total = Math.round(st.ms / 60000);
    view.innerHTML = `${libTabs('progreso')}
      <div class="page-head"><h1>📊 Mi progreso</h1><p>Esta semana${goal ? ` · meta ${goal} min al día` : ''}${total ? ` · ${fmtMin(total).replace('≈ ', '')} leyendo en total` : ''}</p></div>
      <div class="kp">
        <div><small>Minutos esta semana</small><b>${wk}</b>${prev || wk ? `<em class="${diff < 0 ? 'down' : ''}">${diff >= 0 ? `▲ ${diff} más` : `▼ ${-diff} menos`} que la anterior</em>` : ''}</div>
        <div><small>Racha</small><b>${streak ? `🔥 ${streak} ${streak === 1 ? 'día' : 'días'}` : '—'}</b><em>${best ? `Récord: ${best} ${best === 1 ? 'día' : 'días'}` : 'Lee hoy para empezar'}</em></div>
        <div><small>Libros terminados</small><b>${fin.length}</b><small>${finMonth} este mes</small></div>
        <div><small>Palabras aprendidas</small><b>${learned}</b><small>de ${W.length} guardadas</small></div>
      </div>
      <div class="pcard"><h3>Minutos por día</h3>
        <div class="bars">${goal ? `<span class="gline" style="bottom:${22 + Math.round(goal / top * 100)}px"><i>meta</i></span>` : ''}${week.map(x => `<div class="${x.today ? 'today' : ''}"><em>${x.m || ''}</em><i class="${goal ? (x.m >= goal ? 'ok' : '') : (x.m ? 'ok' : '')}" style="height:${Math.max(x.m ? 4 : 0, Math.round(x.m / top * 100))}px"></i><span>${'LKMJVSD'[week.indexOf(x)]}</span></div>`).join('')}</div>
      </div>
      ${W.length ? `<div class="pcard"><h3>Mis palabras por nivel</h3>
        <div class="lvls">${groups.filter(g => g[2]).map(([, c, n]) => `<i style="flex:${n};background:${c}"></i>`).join('')}</div>
        <div class="leg">${groups.map(([n, c, k]) => `<span style="--c:${c}">${n} ${k}</span>`).join('')}</div>
        <a class="btn sm" href="#/repaso" style="margin-top:12px">🃏 Repasar palabras</a></div>` : ''}
      <div class="pcard" id="byLang" hidden><h3>Por idioma</h3></div>`;
    // por idioma: minutos (desde que se empezó a medir) y libros empezados o terminados
    const ids = Object.keys(prog).map(Number);
    const books = ids.length ? (await query({ ids, sort: '' }).catch(() => ({ books: [] }))).books : [];
    if (!location.hash.startsWith('#/progreso')) return;
    const rows = LANGS.map(L => {
      const bs = books.filter(b => b.lang === L.code), m = Math.round(((st.langs || {})[L.code] || 0) / 60000);
      const done = bs.filter(b => prog[b.id]?.done).length;
      return bs.length || m ? `<div class="rowb">${L.flag} ${L.label}<small>${m ? `${m} min · ` : ''}${bs.length} ${bs.length === 1 ? 'libro' : 'libros'}${done ? ` (${done} ✓)` : ''}</small></div>` : '';
    }).join('');
    if (rows) { const c = $('#byLang'); c.insertAdjacentHTML('beforeend', rows); c.hidden = false; }
  }

  /* ================= Subrayados de todos los libros ================= */
  async function renderMarks() {
    setTab('biblioteca');
    const all = PagineReader.marks.all(), C = PagineReader.markColors;
    const ids = Object.keys(all).sort((a, b) => Math.max(...all[b].map(m => m.t)) - Math.max(...all[a].map(m => m.t)));
    const n = ids.reduce((t, id) => t + all[id].length, 0);
    view.innerHTML = `${libTabs('marcas')}
      <div class="page-head"><h1>🖍️ Subrayados</h1><p>${n ? `${n} ${n === 1 ? 'subrayado' : 'subrayados'} en ${ids.length} ${ids.length === 1 ? 'libro' : 'libros'}` : 'Mientras lees, toca una palabra y elige «🖍️ Subrayar» para guardar frases con color y notas.'}</p></div>
      <div class="marks">${ids.map(id => `
        <section class="mk-book"><h3>${esc(all[id][0].title || 'Libro')}</h3>
          ${all[id].sort((a, b) => a.ch - b.ch || a.t - b.t).map(m => `<button class="mk-item" data-jump="${id}:${m.ch}:${m.mid}" style="--hl:${C[m.color] || C.amarillo}"><span>${esc(m.text)}</span>${m.note ? `<em>📝 ${esc(m.note)}</em>` : ''}<small>${esc(ago(m.t))}</small></button>`).join('')}
        </section>`).join('')}</div>`;
    view.querySelector('.marks').onclick = e => {
      const j = e.target.closest('[data-jump]'); if (!j) return;
      const [id, c, mid] = j.dataset.jump.split(':');
      sessionStorage.setItem('pagine.jump', JSON.stringify({ id, ch: +c, mid }));
      location.hash = `#/leer/${id}`;
    };
  }

  /* ================= Repaso de palabras (tarjetas) ================= */
  function renderReview() {
    setTab('biblioteca');
    const Wd = PagineReader.words;
    let deck = Wd.due().sort((a, b) => (a.due || 0) - (b.due || 0));
    const extra = !deck.length;
    if (extra) deck = Wd.all().sort(() => Math.random() - .5);
    deck = deck.slice(0, 20).map(x => x.w);
    if (!deck.length) { location.hash = '#/palabras'; return; }
    const total = deck.length; let done = 0, good = 0, flipped = false;
    const missed = new Set();
    let mode = localStorage.getItem('pagine.rvmode') || 'leer';
    if (!window.speechSynthesis) mode = 'leer';
    view.innerHTML = `
      <div class="rv">
        <div class="rv-top"><a href="#/palabras" class="rv-x" aria-label="Salir">×</a><div class="rv-bar"><i></i></div><span class="rv-n"></span></div>
        ${window.speechSynthesis ? `<div class="rv-mode" role="group" aria-label="Cómo repasar">
          <button data-mode="leer"><b>👀 Leer</b><small>Ves la palabra y adivinas qué significa</small></button>
          <button data-mode="escuchar"><b>👂 Escuchar</b><small>La app la dice en voz alta y tú adivinas</small></button></div>` : ''}
        <div class="rv-stage"></div>
      </div>`;
    const stage = $('.rv-stage');
    const blank = (s, w) => esc(s).replace(new RegExp(`(^|[^\\p{L}])(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![\\p{L}])`, 'iu'), '$1<mark>$2</mark>');
    const short = t => { t = String(t || '—'); return t.length > 70 ? t.slice(0, 68) + '…' : t; };
    // opciones para el modo escuchar: la buena y 3 de otras palabras guardadas
    function options(x) {
      const right = short(x.tr), seen = new Set([right.toLowerCase()]);
      const others = Wd.all().map(y => short(y.tr)).filter(t => t !== '—' && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase())).sort(() => Math.random() - .5).slice(0, 3);
      return others.length >= 2 ? [right, ...others].sort(() => Math.random() - .5) : null;
    }
    let answer = null;
    function showListen(x) {
      const ops = x.tr ? options(x) : null;
      answer = ops ? { x, right: short(x.tr) } : null;
      stage.innerHTML = `
        <div class="lis">
          <span class="rv-k">${ops ? 'Escucha y elige qué significa' : 'Escucha: ¿qué significa?'}</span>
          <button class="lis-big" data-rsay aria-label="Escuchar otra vez">🔊</button>
          <span class="rv-hint">Toca para escuchar otra vez</span>
          <div class="lis-ans" hidden><b class="rv-w">${esc(x.w)}</b><span class="rv-tr">${esc(x.tr || '—')}</span></div>
          ${ops ? `<div class="lis-opts">${ops.map(o => `<button data-opt="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : ''}
        </div>
        <div class="rv-acts">${ops ? '' : '<button class="btn rv-flip" data-lshow>Ver respuesta</button>'}</div>`;
      PagineReader.say(x.w, x.lang);
    }
    function pick(btn) {
      if (!answer || $('.lis-opts').classList.contains('done')) return;
      const ok = btn.dataset.opt === answer.right;
      $('.lis-opts').classList.add('done');
      $('.lis-opts').querySelectorAll('button').forEach(b => { if (b.dataset.opt === answer.right) b.classList.add('ok'); });
      if (!ok) btn.classList.add('bad');
      $('.lis-ans').hidden = false;
      $('.rv-acts').innerHTML = `<button class="btn" data-lnext="${ok ? 1 : 0}">${ok ? '✓ ¡Bien! Siguiente' : 'Siguiente'} →</button>`;
    }
    function reveal() {
      $('.lis-ans').hidden = false;
      $('.rv-acts').innerHTML = `<button class="btn2 rv-no" data-rno>✗ No la sabía</button><button class="btn rv-ok" data-rok>✓ La sabía</button>`;
    }
    function setMode(m) {
      mode = m; localStorage.setItem('pagine.rvmode', m);
      view.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
    }
    if (window.speechSynthesis) setMode(mode);
    view.querySelector('.rv-mode')?.addEventListener('click', e => {
      const b = e.target.closest('[data-mode]'); if (!b || b.dataset.mode === mode) return;
      setMode(b.dataset.mode); if (deck.length) show();
    });
    function show() {
      $('.rv-bar i').style.width = `${done / total * 100}%`;
      $('.rv-n').textContent = `${done}/${total}`;
      if (!deck.length) return finish();
      const x = Wd.all().find(y => y.w === deck[0]);
      if (!x) { deck.shift(); return show(); }
      flipped = false;
      if (mode === 'escuchar') return showListen(x);
      stage.innerHTML = `
        <button class="rv-card" id="rvCard">
          <div class="rv-face rv-front">
            <span class="rv-k">¿Qué significa?</span>
            <b class="rv-w">${esc(x.w)}</b>
            ${x.s ? `<p class="rv-s">«${blank(x.s.length > 200 ? x.s.slice(0, 200) + '…' : x.s, x.w)}»</p>` : ''}
            <span class="rv-hint">Toca para ver la respuesta</span>
          </div>
          <div class="rv-face rv-back">
            <b class="rv-w">${esc(x.w)}</b>
            <span class="rv-tr">${esc(x.tr || '—')}</span>
            ${x.title ? `<small class="rv-src">De «${esc(x.title)}»</small>` : ''}
          </div>
        </button>
        <div class="rv-acts">
          <button class="btn2 rv-say" data-rsay aria-label="Escuchar">🔊</button>
          <button class="btn rv-flip" data-rflip>Ver respuesta</button>
        </div>`;
      PagineReader.say(x.w, x.lang);
    }
    function flip() {
      if (flipped) return; flipped = true;
      $('#rvCard').classList.add('on');
      $('.rv-acts').innerHTML = `<button class="btn2 rv-no" data-rno>✗ No la sabía</button><button class="btn rv-ok" data-rok>✓ La sabía</button>`;
    }
    function grade(ok) {
      const w = deck.shift();
      if (!extra || ok) Wd.grade(w, ok);
      if (ok) { done++; if (!missed.has(w)) good++; }
      else { missed.add(w); deck.splice(Math.min(3, deck.length), 0, w); }
      show();
    }
    function finish() {
      view.querySelector('.rv-mode')?.remove();
      const next = Wd.all().filter(x => x.due).sort((a, b) => a.due - b.due)[0];
      stage.innerHTML = `<div class="rv-end">
        <div class="rv-big">${good === total ? '🎉' : '👏'}</div>
        <h2>¡Repaso terminado!</h2>
        <p>Acertaste <b>${good} de ${total}</b> a la primera.${missed.size ? ` Las que fallaste volverán pronto.` : ''}</p>
        ${next && next.due > Date.now() ? `<p class="muted">Próximo repaso: ${esc(new Date(next.due).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }))}</p>` : ''}
        <div class="sync-btns" style="justify-content:center"><a class="btn2" href="#/palabras">Ver Mis palabras</a><a class="btn" href="#/">Ir a Inicio</a></div>
      </div>`;
    }
    stage.onclick = e => {
      if (e.target.closest('[data-rsay]')) return PagineReader.say(deck[0], Wd.all().find(y => y.w === deck[0])?.lang);
      if (e.target.closest('[data-rok]')) return grade(true);
      const op = e.target.closest('[data-opt]'); if (op) return pick(op);
      const nx = e.target.closest('[data-lnext]'); if (nx) return grade(nx.dataset.lnext === '1');
      if (e.target.closest('[data-lshow]')) return reveal();
      if (mode === 'escuchar') return;
      if (e.target.closest('[data-rno]')) return grade(false);
      if (e.target.closest('#rvCard, [data-rflip]')) flip();
    };
    show();
  }

  async function renderSettings() {
    setTab('ajustes');
    const L = S.lock;
    view.innerHTML = `
      <div class="page-head"><h1>Ajustes</h1><p>Personaliza la app a tu gusto.</p></div>
      <div class="settings">
        <details class="card fold" id="foldTema" ${sessionStorage.getItem('pagine.fold.tema') ? 'open' : ''}>
          <summary><span class="fold-ic" style="background:linear-gradient(135deg,var(--acc),var(--card2))">🎨</span><div><b>Tema</b><small>${esc(S.palette === 'custom' ? 'Mi color' : PAL[S.palette]?.n || '')} · ${{ claro: 'Claro', oscuro: 'Oscuro', sistema: 'Sistema' }[S.mode]} · Esquinas ${S.shape}${S.pastelCovers ? ' · Portadas pastel' : ''}</small></div><span class="fold-ch">⌄</span></summary>
          <div class="fold-body">
          <div class="lbl">Color</div>
          <div class="swg" id="palG">${Object.entries(PAL).map(([k, p]) => `
            <button class="swb ${S.palette === k ? 'on' : ''}" data-k="${k}"><i style="background:linear-gradient(135deg,${p.L[2]} 50%,${p.L[3]} 50%)"></i>${p.n}</button>`).join('')}
            <label class="swb ${S.palette === 'custom' ? 'on' : ''}" style="cursor:pointer">
              <i style="background:${S.palette === 'custom' ? S.custom : 'conic-gradient(#f9a8c9,#c8b6ff,#a8e6cf,#ffd3a5,#a8d8ff,#f9a8c9)'}"></i>Mi color
              <input type="color" id="custC" value="${S.custom}" style="position:absolute;opacity:0;width:1px;height:1px">
            </label>
          </div>
          <div class="lbl" style="margin-top:18px">Modo</div>
          <div class="seg" id="modeSeg">${[['claro', '☀️ Claro'], ['oscuro', '🌙 Oscuro'], ['sistema', '📱 Sistema']].map(([k, l]) =>
            `<button data-m="${k}" class="${S.mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
          <div class="lbl" style="margin-top:18px">Forma de las esquinas</div>
          <div class="seg" id="shapeSeg">${[['recta', '▢ Recta'], ['redonda', '▢ Redonda'], ['burbuja', '◯ Burbuja']].map(([k, l]) =>
            `<button data-sh="${k}" class="${S.shape === k ? 'on' : ''}">${l}</button>`).join('')}</div>
          <p class="muted" style="font-size:12.5px;margin:10px 0 0">«Sistema» sigue el modo claro u oscuro de tu dispositivo.</p>
          <div class="lbl" style="margin-top:18px">Portadas</div>
          <button class="setrow" id="sCovers"><div><b>Siempre portadas pastel</b><small>Usa las portadas de colores de la app en vez de las originales de cada libro</small></div><span class="sw ${S.pastelCovers ? 'on' : ''}"></span></button>
          </div>
        </details>
        <div class="card"><div class="lbl">Meta diaria de lectura</div>
          <div class="seg" id="goalSeg">${[[0, 'Sin meta'], [10, '10 min'], [15, '15 min'], [20, '20 min'], [30, '30 min']].map(([k, l]) =>
            `<button data-g="${k}" class="${PagineReader.goal() === k ? 'on' : ''}">${l}</button>`).join('')}</div>
          <p class="muted" style="font-size:12.5px;margin:10px 0 0">Te aviso cuando la cumplas y ves tu avance del día en Inicio.</p>
        </div>
        <div class="card"><div class="lbl">Sin internet</div><div id="offBody"><p class="sync-p muted">Calculando…</p></div></div>
        <div class="card"><div class="lbl">Copia de seguridad</div><div id="syncBody"></div></div>
        <div class="card"><div class="lbl">Seguridad</div><div id="secBody"></div></div>
        <p class="muted" style="font-size:12px;text-align:center">${APP_NAME} · versión 0.18</p>
      </div>`;

    $('#foldTema').ontoggle = e => e.target.open ? sessionStorage.setItem('pagine.fold.tema', '1') : sessionStorage.removeItem('pagine.fold.tema');
    $('#palG').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; S.palette = b.dataset.k; save(); applyTheme(); renderSettings(); };
    $('#custC').oninput = e => { S.custom = e.target.value; S.palette = 'custom'; save(); applyTheme(); };
    $('#custC').onchange = () => renderSettings();
    $('#modeSeg').onclick = e => { const m = e.target.dataset.m; if (!m) return; S.mode = m; save(); applyTheme(); renderSettings(); };
    $('#shapeSeg').onclick = e => { const s = e.target.dataset.sh; if (!s) return; S.shape = s; save(); applyTheme(); renderSettings(); };
    $('#goalSeg').onclick = e => { const g = e.target.dataset.g; if (g === undefined) return; PagineReader.goal(+g); toast(+g ? `🎯 Meta: ${g} minutos al día` : 'Meta quitada'); renderSettings(); };
    $('#sCovers').onclick = () => { S.pastelCovers = !S.pastelCovers; save(); renderSettings(); };
    bindSecurity();
    renderSync();
    renderOffline();
  }

  async function renderOffline() {
    const box = $('#offBody'); if (!box) return;
    await offReady; await OFF.refresh().catch(() => {});
    const mb = Math.round((await OFF.size()) / 1048576);
    const n = OFF.set.size;
    box.innerHTML = `<p class="sync-p">⬇️ <b>${n} ${n === 1 ? 'libro descargado' : 'libros descargados'}</b>${mb ? ` · la app ocupa ${mb} MB` : ''}<br>
      <small class="muted">Los libros que abres se guardan solos. Para tener uno antes de quedarte sin señal, ábrelo una vez o toca «⬇️ Descargar» en su ficha.</small></p>
      <div class="sync-btns"><a class="btn2 sm" href="#/biblioteca" id="offSee">Ver descargados</a>${n ? '<button class="btn2 sm" id="offClear">Borrar descargas</button>' : ''}</div>`;
    $('#offSee').onclick = () => sessionStorage.setItem('pagine.libf', 'descargados');
    const c = $('#offClear');
    if (c) c.onclick = async () => {
      if (!await confirmBox('Borrar descargas', `Se borran los ${n} libros guardados en este dispositivo. Tu avance y tus palabras no se pierden.`, 'Borrar')) return;
      await OFF.clear(); toast('Descargas borradas'); renderOffline();
    };
  }

  /* ================= Copia de seguridad ================= */

  function confirmBox(title, text, ok = 'Aceptar') {
    return new Promise(res => {
      $('#mbox').innerHTML = `<h3 class="cf-t">${esc(title)}</h3><p class="cf-p">${text}</p>
        <div class="cf-b"><button class="btn2" data-no>Cancelar</button><button class="btn" data-yes>${esc(ok)}</button></div>`;
      const close = v => { $('#modal').classList.remove('on'); res(v); };
      $('#modal').classList.add('on');
      $('[data-no]', $('#mbox')).onclick = () => close(false);
      $('[data-yes]', $('#mbox')).onclick = () => close(true);
    });
  }
  const fmtWhen = t => t ? new Date(t).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'nunca';
  const sumTxt = s => `${s.books} libros empezados (${s.done} terminados), ${s.lib} guardados y ${s.words} palabras`;

  function renderSync() {
    const box = $('#syncBody'); if (!box) return;
    const Y = window.PagineSync, st = Y.state();
    const busy = (btn, txt) => { btn.disabled = true; btn.dataset.t = btn.innerHTML; btn.innerHTML = txt; };
    const fail = e => { toast('⚠️ ' + (e.message || 'Algo falló')); renderSync(); };
    const google = !Y.configured() ? `<p class="muted sync-p">La copia en Google Drive se activará en cuanto termine de configurarla.</p>`
      : st.email ? `
        <div class="sync-who">${st.pic ? `<img src="${esc(st.pic)}" alt="" referrerpolicy="no-referrer">` : '<span>G</span>'}<div><b>${esc(st.name || st.email)}</b><small>${esc(st.email)}</small></div></div>
        <p class="sync-p">☁️ Última copia en Google Drive: <b>${esc(fmtWhen(st.last))}</b><br><small class="muted">Se hace sola una vez al día cuando usas la app.</small></p>
        <div class="sync-btns">
          <button class="btn sm" id="syNow">☁️ Hacer copia ahora</button>
          <button class="btn2 sm" id="syRestore">↩️ Restaurar</button>
          <button class="btn2 sm" id="syOut">Salir</button>
        </div>`
      : `<p class="sync-p">Entra con tu cuenta de Google y tu progreso, biblioteca, palabras y ajustes se guardan en tu Google Drive. Si cambias de teléfono, entras y lo recuperas todo.</p>
        <button class="gbtn" id="syIn"><svg viewBox="0 0 48 48" width="20" height="20"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>Entrar con Google</button>`;
    box.innerHTML = google + `
      <div class="sync-file">
        <p class="sync-p"><b>📁 Copia en archivo</b><br><small class="muted">Guárdala tú mismo en el teléfono o la computadora, por si acaso.</small></p>
        <div class="sync-btns"><button class="btn2 sm" id="syDown">⬇️ Descargar copia</button><label class="btn2 sm" style="cursor:pointer">⬆️ Cargar copia<input type="file" id="syUp" accept=".json,application/json" hidden></label></div>
      </div>`;

    const on = (id, fn) => { const el = $('#' + id); if (el) el.onclick = fn; };
    on('syIn', async e => {
      busy(e.currentTarget, 'Abriendo Google…');
      try {
        await Y.signIn();
        let info = null; try { info = await Y.cloudInfo(); } catch {}
        if (info && await confirmBox('Encontré una copia', `Del ${esc(fmtWhen(info.when))}: ${esc(sumTxt(info.sum))}.<br><br>¿Quieres cargarla en este dispositivo? Reemplaza lo que tienes aquí.`, 'Cargar copia')) {
          await Y.restoreFromCloud(info); toast('✅ Copia cargada'); return setTimeout(() => location.reload(), 700);
        }
        if (!info) await Y.backupNow(true);
        toast('✅ Listo, tu copia está en Google Drive');
      } catch (err) { return fail(err); }
      renderSync();
    });
    on('syNow', async e => { busy(e.currentTarget, 'Guardando…'); try { await Y.backupNow(true); toast('✅ Copia guardada en Google Drive'); } catch (err) { return fail(err); } renderSync(); });
    on('syRestore', async e => {
      busy(e.currentTarget, 'Buscando…');
      try {
        const info = await Y.cloudInfo();
        if (!info) { toast('No hay ninguna copia en Google Drive todavía'); return renderSync(); }
        if (!await confirmBox('Restaurar copia', `Copia del ${esc(fmtWhen(info.when))}: ${esc(sumTxt(info.sum))}.<br><br>Esto reemplaza lo que tienes en este dispositivo.`, 'Restaurar')) return renderSync();
        await Y.restoreFromCloud(info); toast('✅ Copia restaurada'); setTimeout(() => location.reload(), 700);
      } catch (err) { fail(err); }
    });
    on('syOut', async () => { if (await confirmBox('Salir de Google', 'Tus libros y progreso se quedan en este dispositivo, pero ya no se hará la copia diaria.', 'Salir')) { Y.signOut(); toast('Saliste de Google'); renderSync(); } });
    on('syDown', () => { Y.downloadFile(); toast('⬇️ Copia descargada'); });
    $('#syUp').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const info = await Y.readFile(f);
        if (!await confirmBox('Cargar copia', `Copia del ${esc(fmtWhen(info.when))}: ${esc(sumTxt(info.sum))}.<br><br>Esto reemplaza lo que tienes en este dispositivo.`, 'Cargar')) return;
        Y.applySnapshot(info.snap); toast('✅ Copia cargada'); setTimeout(() => location.reload(), 700);
      } catch { toast('⚠️ Ese archivo no es una copia de Pagine'); }
      e.target.value = '';
    };
  }

  // Copia diaria: si Google ya dio permiso, se hace sola; si no, aviso en Inicio para tocar una vez.
  async function dailyBackup() {
    const Y = window.PagineSync;
    if (!Y || !Y.configured() || !Y.due()) return;
    if (await Y.autoBackup()) return;
    const card = $('#syncNudge'); if (!card) return;
    card.hidden = false;
    card.innerHTML = `<span>☁️ Copia de hoy pendiente</span><button class="btn sm" id="nudgeGo">Hacer ahora</button><button class="x" id="nudgeX" aria-label="Cerrar">×</button>`;
    $('#nudgeX').onclick = () => { card.hidden = true; sessionStorage.setItem('pagine.nudge', '1'); };
    $('#nudgeGo').onclick = async e => {
      e.currentTarget.disabled = true; e.currentTarget.textContent = 'Guardando…';
      try { await Y.backupNow(true); card.innerHTML = '<span>✅ Copia guardada en Google Drive</span>'; setTimeout(() => card.hidden = true, 2500); }
      catch (err) { toast('⚠️ ' + err.message); card.hidden = true; }
    };
  }

  function dlBtn(btn) { btn.disabled = false; btn.classList.toggle('on', OFF.has(btn.dataset.dl)); btn.textContent = OFF.has(btn.dataset.dl) ? '✅ Descargado' : '⬇️ Descargar'; }
  async function toggleDownload(btn) {
    const id = btn.dataset.dl;
    if (OFF.has(id)) {
      if (!await confirmBox('Quitar descarga', 'El libro deja de estar disponible sin internet. Tu avance no se pierde.', 'Quitar')) return;
      await OFF.remove(id); dlBtn(btn); toast('Descarga quitada'); return;
    }
    btn.disabled = true; btn.textContent = 'Descargando…';
    try { await OFF.add(id); toast('✅ Listo, ya puedes leerlo sin internet'); }
    catch { toast('⚠️ No se pudo descargar. Revisa tu conexión.'); }
    dlBtn(btn);
  }

  /* ================= Ficha del libro ================= */

  let lastFocus = null;
  function openBook(id) {
    const b = bookCache.get(String(id));
    if (!b) return;
    lastFocus = document.activeElement;
    const authors = b.authors.length ? b.authors.map(a => `<a href="#/a/${encodeURIComponent(a.name)}">${esc(a.name)}</a>${a.years ? ` <small>(${esc(a.years)})</small>` : ''}`).join(', ') : 'Anónimo';
    $('#sheetCard').innerHTML = `
      <button class="close" data-close aria-label="Cerrar">×</button>
      ${coverHTML(b)}
      <div>
        <h2 id="sheetTitle">${esc(b.title)}</h2>
        ${b.subtitle ? `<p class="by" style="margin-bottom:4px">${esc(b.subtitle)}</p>` : ''}
        <p class="by">${authors}</p>
        ${b.downloads || b.level ? `<div class="meta">${b.level ? `<span class="lvl-b l${b.level}" title="Estimado según el largo de las oraciones y lo comunes que son las palabras">${LEVELS[b.level].join(' ')}</span>` : ''}${b.downloads ? `<span>📥 ${b.downloads.toLocaleString("es")} descargas este mes</span>` : ''}</div>` : ""}
        ${b.summary ? `<p class="summary">${esc(b.summary)}</p>` : ''}
        ${b.subjects.length ? `<div class="tags">${b.subjects.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>` : ''}
        <div class="actions">
          <span data-readbtn="${b.id}"><a class="btn" href="${esc(b.html)}" target="_blank" rel="noopener">📖 Leer en Gutenberg</a></span>
          <button class="btn2 save ${inLib(b.id) ? 'on' : ''}" data-save="${b.id}">${inLib(b.id) ? '💜 Guardado' : '🤍 Guardar'}</button>
          ${b.epub ? `<a class="btn2" href="${esc(b.epub)}" target="_blank" rel="noopener">Descargar EPUB</a>` : ''}
        </div>
      </div>`;
    $('#sheet').hidden = false;
    loadAvail().then(set => {
      const slot = $(`[data-readbtn="${b.id}"]`);
      if (!slot || !set.has(String(b.id))) return;
      const p = progOf(b.id);
      const dlb = document.createElement('button');
      dlb.className = 'btn2'; dlb.dataset.dl = b.id; dlBtn(dlb);
      slot.after(dlb);
      if (!navigator.onLine && !OFF.has(b.id)) { slot.innerHTML = `<button class="btn" disabled>📴 Necesitas internet para abrirlo</button>`; return; }
      slot.innerHTML = `<a class="btn" href="#/leer/${b.id}">📖 ${p && !p.done && p.p ? `Seguir leyendo · ${p.p}%` : p?.done ? 'Leer de nuevo' : 'Leer ahora'}</a>`;
      if (p) {
        const info = document.createElement('div');
        info.className = 'sheet-prog';
        info.innerHTML = `<div class="cc-bar"><i style="width:${p.done ? 100 : p.p || 0}%"></i></div>
          <p>${p.done ? '✓ Terminado' : `${p.p || 0}%${p.n ? ` · Capítulo ${p.ch + 1} de ${p.n}` : ''}${p.left ? ` · ${fmtMin(p.left)} para terminar` : ''}`} · ${esc(ago(p.t))}</p>
          <div class="sp-btns">${p.done ? '' : `<button class="btn2 sm" data-markdone="${b.id}">✓ Marcar como terminado</button>`}<button class="btn2 sm" data-unprog="${b.id}">Quitar de Seguir leyendo</button></div>`;
        $('.actions', $('#sheetCard')).before(info);
      }
    });
    document.body.style.overflow = 'hidden';
    $('.close', $('#sheetCard')).focus({ preventScroll: true });
  }
  function closeBook() {
    if ($('#sheet').hidden) return;
    $('#sheet').hidden = true;
    document.body.style.overflow = '';
    if (location.hash === '#/biblioteca') route();
    lastFocus?.focus?.({ preventScroll: true });
  }

  /* ================= Bloqueo con PIN y huella ================= */

  let locked = false, hiddenAt = 0, busy = false, fails = 0, waitUntil = 0;
  const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  const fingerSVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 11v3m-4-5a4 4 0 0 1 8 0v5a4 4 0 0 1-1 2.6M8 9v5c0 2 .8 3.8 2 5M5 8a7 7 0 0 1 14 0v5M5 12v1c0 2.6 1 5 2.6 6.8"/></svg>';

  async function bioAvailable() {
    try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); }
    catch { return false; }
  }
  async function bioRegister() {
    busy = true;
    try {
      const c = await navigator.credentials.create({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: APP_NAME },
        user: { id: crypto.getRandomValues(new Uint8Array(16)), name: APP_NAME, displayName: APP_NAME },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
        timeout: 60000, attestation: 'none' } });
      return b64(c.rawId);
    } finally { setTimeout(() => busy = false, 800); }
  }
  async function bioCheck() {
    busy = true;
    try {
      await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)),
        allowCredentials: [{ type: 'public-key', id: unb64(S.lock.cred), transports: ['internal'] }], userVerification: 'required', timeout: 60000 } });
      return true;
    } finally { setTimeout(() => busy = false, 800); }
  }

  function pinPad(el, title, sub, onDone, extra = '') {
    let v = '';
    el.innerHTML = `<div class="ptitle">${title}</div><div class="muted" style="font-size:14px;margin-top:4px;text-align:center" id="pSub">${sub}</div>
      <div class="dots" id="pDots">${'<i></i>'.repeat(4)}</div>
      <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}<span></span><button data-k="0">0</button><button class="x" data-k="del">Borrar</button></div>${extra}`;
    const dots = () => el.querySelectorAll('#pDots i').forEach((d, i) => d.classList.toggle('f', i < v.length));
    el.querySelector('.pad').onclick = e => {
      const k = e.target.dataset.k; if (!k) return;
      if (k === 'del') v = v.slice(0, -1); else if (v.length < 4) v += k;
      dots();
      if (v.length === 4) { const x = v; setTimeout(() => { v = ''; dots(); onDone(x); }, 120); }
    };
    return {
      shake(msg) { const d = el.querySelector('#pDots'); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); if (msg) el.querySelector('#pSub').textContent = msg; },
      sub(m) { el.querySelector('#pSub').textContent = m; },
    };
  }
  function askPin(title, sub) {
    return new Promise(res => {
      const close = v => { $('#modal').classList.remove('on'); res(v); };
      $('#modal').classList.add('on');
      pinPad($('#mbox'), title, sub, p => close(p), '<button class="btn2" id="pCancel" style="margin-top:18px">Cancelar</button>');
      $('#pCancel').onclick = () => close(null);
    });
  }
  const verifyPin = async p => (await sha(S.lock.salt + p)) === S.lock.pin;

  function showLock() {
    if (!S.lock.on || !S.lock.pin) { document.documentElement.classList.remove('locked'); return; }
    locked = true; document.documentElement.classList.add('locked');
    const el = $('#lock'); el.classList.add('on');
    const pad = pinPad(el, APP_NAME, 'Ingresa tu PIN', async p => {
      if (Date.now() < waitUntil) { pad.shake('Espera unos segundos e intenta de nuevo'); return; }
      if (await verifyPin(p)) { fails = 0; unlock(); }
      else if (++fails >= 5) { waitUntil = Date.now() + 30000; fails = 0; pad.shake('Demasiados intentos. Espera 30 segundos'); }
      else pad.shake('PIN incorrecto');
    }, S.lock.bio && S.lock.cred ? `<button class="bio" id="bioBtn">${fingerSVG}Usar huella / Face ID</button>` : '');
    el.insertAdjacentHTML('afterbegin', '<img class="lockicon" src="icons/icon.svg" alt="">');
    const tryBio = async () => { try { if (await bioCheck()) unlock(); } catch { pad.sub('Ingresa tu PIN'); } };
    if ($('#bioBtn')) { $('#bioBtn').onclick = tryBio; setTimeout(tryBio, 300); }
  }
  function unlock() { locked = false; document.documentElement.classList.remove('locked'); $('#lock').classList.remove('on'); $('#lock').innerHTML = ''; }
  document.addEventListener('visibilitychange', () => {
    if (busy) return;
    if (document.hidden) hiddenAt = Date.now();
    else if (S.lock.on && !locked && hiddenAt && Date.now() - hiddenAt >= (S.lock.after ?? 1) * 60000) showLock();
  });

  async function bindSecurity() {
    const L = S.lock, bioOk = await bioAvailable();
    const body = $('#secBody'); if (!body) return;
    body.innerHTML = `
      <button class="setrow" id="sLock"><div><b>Bloquear con PIN</b><small>Pide un PIN de 4 dígitos al abrir la app</small></div><span class="sw ${L.on ? 'on' : ''}"></span></button>
      ${L.on ? `
      <button class="setrow" id="sBio" ${bioOk ? '' : 'disabled'}><div><b>Entrar con huella / Face ID</b><small>${bioOk ? 'Entra con tu huella o tu cara; el PIN queda de respaldo' : 'Este dispositivo o navegador no lo permite'}</small></div><span class="sw ${L.bio && L.cred ? 'on' : ''}"></span></button>
      <div class="setrow"><div><b>Bloquear</b><small>Cuándo pedir el PIN de nuevo</small></div>
        <select id="sAfter"><option value="0">Al salir de la app</option><option value="1">Después de 1 minuto</option><option value="5">Después de 5 minutos</option></select></div>
      <button class="setrow" id="sChg"><div><b>Cambiar PIN</b></div><span class="muted">›</span></button>` : ''}`;
    if ($('#sAfter')) { $('#sAfter').value = String(L.after ?? 1); $('#sAfter').onchange = e => { L.after = +e.target.value; save(); }; }
    const enableBio = async () => {
      try { L.cred = await bioRegister(); L.bio = true; save(); toast('✅ Huella activada'); }
      catch (e) { toast(e.name === 'NotAllowedError' ? 'Se canceló la huella' : 'No se pudo activar la huella aquí'); }
    };
    $('#sLock').onclick = async () => {
      if (!L.on) {
        const p1 = await askPin('Crea tu PIN', 'Elige 4 números que recuerdes'); if (!p1) return;
        const p2 = await askPin('Confirma tu PIN', 'Escríbelo otra vez'); if (!p2) return;
        if (p1 !== p2) { toast('Los PIN no coinciden. Intenta de nuevo.'); return; }
        L.salt = b64(crypto.getRandomValues(new Uint8Array(12))); L.pin = await sha(L.salt + p1); L.on = true; L.after = 1; save();
        toast('🔒 Bloqueo activado');
        if (bioOk) await enableBio();
      } else {
        const p = await askPin('Quitar bloqueo', 'Ingresa tu PIN actual'); if (!p) return;
        if (!(await verifyPin(p))) { toast('PIN incorrecto'); return; }
        Object.assign(L, { on: false, pin: '', salt: '', bio: false, cred: '' }); save(); toast('Bloqueo desactivado');
      }
      bindSecurity();
    };
    if ($('#sBio')) $('#sBio').onclick = async () => { if (L.bio && L.cred) { L.bio = false; L.cred = ''; save(); toast('Huella desactivada'); } else await enableBio(); bindSecurity(); };
    if ($('#sChg')) $('#sChg').onclick = async () => {
      const o = await askPin('Cambiar PIN', 'Ingresa tu PIN actual'); if (!o) return;
      if (!(await verifyPin(o))) { toast('PIN incorrecto'); return; }
      const p1 = await askPin('Nuevo PIN', 'Elige 4 números'); if (!p1) return;
      const p2 = await askPin('Confirma el nuevo PIN', 'Escríbelo otra vez'); if (!p2) return;
      if (p1 !== p2) { toast('Los PIN no coinciden'); return; }
      L.pin = await sha(L.salt + p1); save(); toast('PIN cambiado');
    };
  }

  /* ================= Rutas y eventos ================= */

  function route() {
    closeBook();
    const [, kind, arg] = location.hash.split('/');
    if (kind === 'c') {
      const cat = CATEGORIES.find(c => c.slug === arg);
      if (cat) return renderList({ title: `${cat.em} ${cat.name}`, subtitle: cat.desc, cat, slug: cat.slug });
    }
    if (kind === 'l') {
      const l = LISTS.find(x => x.slug === arg);
      if (l) return renderList({ title: `${l.em} ${listName(l)}`, subtitle: l.desc, cat: l });
    }
    if (kind === 's' && arg) {
      const q = decodeURIComponent(arg);
      $('#searchInput').value = q;
      return renderList({ title: `“${q}”`, subtitle: 'Resultados de la búsqueda', search: q });
    }
    if (kind === 'leer' && arg) {
      findBook(arg).then(b => {
        if (!b) { location.hash = '#/'; return; }
        let jump = JSON.parse(sessionStorage.getItem('pagine.jump') || 'null'); sessionStorage.removeItem('pagine.jump');
        if (jump && String(jump.id) !== String(b.id)) jump = null;
        PagineReader.open(b.id, b, { jump, toast, onClose: () => { navCount > 0 ? history.back() : (location.hash = '#/'); } });
      });
      return;
    }
    if (PagineReader.isOpen()) PagineReader.close(true);
    if (kind === 'a' && arg) {
      const name = decodeURIComponent(arg);
      return renderList({ title: name, subtitle: 'Todos sus libros', author: name });
    }
    if (kind === 'biblioteca') return renderList({ title: '💜 Mi biblioteca', subtitle: 'Tus libros', lib: true,
      empty: 'Nada por aquí todavía. Guarda libros con «🤍 Guardar» o empieza a leer uno.' });
    if (kind === 'palabras') return renderWords();
    if (kind === 'repaso') return renderReview();
    if (kind === 'subrayados') return renderMarks();
    if (kind === 'progreso') return renderProgress();
    if (kind === 'categorias') return renderCategories();
    if (kind === 'buscar') return renderSearchPage();
    if (kind === 'ajustes') return renderSettings();
    renderHome();
  }

  document.addEventListener('click', e => {
    const book = e.target.closest('.book[data-id]');
    if (book) { openBook(book.dataset.id); return; }
    const md = e.target.closest('[data-markdone]');
    if (md) { PagineReader.setProgress(md.dataset.markdone, { done: true, p: 100 }); toast('✓ Marcado como terminado'); closeBook(); route(); return; }
    const up = e.target.closest('[data-unprog]');
    if (up) { PagineReader.setProgress(up.dataset.unprog, null); toast('Quitado de Seguir leyendo'); closeBook(); route(); return; }
    const dl = e.target.closest('[data-dl]');
    if (dl) { toggleDownload(dl); return; }
    const sv = e.target.closest('[data-save]');
    if (sv) { const on = toggleLib(sv.dataset.save); sv.classList.toggle('on', on); sv.textContent = on ? '💜 Guardado' : '🤍 Guardar'; return; }
    if (e.target.closest('[data-close]')) closeBook();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeBook(); });
  document.addEventListener('submit', e => {
    const form = e.target.closest('#searchForm, [data-search]');
    if (!form) return;
    e.preventDefault();
    const input = form.querySelector('input');
    const q = input.value.trim();
    location.hash = q ? `#/s/${encodeURIComponent(q)}` : '#/';
    input.blur();
  });
  let navCount = 0;
  window.addEventListener('hashchange', () => {
    navCount++;
    route(); if (!location.hash.startsWith('#/leer/')) window.scrollTo(0, 0);
  });
  PagineReader.bind();

  /* ---- Selector de idioma (arriba a la derecha) ---- */
  function renderLangSel() {
    const box = $('#langSel'), cur = LANGS.find(l => l.code === S.lang);
    box.innerHTML = `<button class="ls-btn" aria-haspopup="true" aria-expanded="false" aria-label="Idioma de los libros: ${cur.label}">${cur.flag} ${cur.code.toUpperCase()} <small>▾</small></button>
      <div class="ls-menu" hidden>${LANGS.filter(l => l.enabled).map(l => `<button data-ls="${l.code}" class="${l.code === S.lang ? 'on' : ''}">${l.flag} ${l.label}</button>`).join('')}</div>`;
  }
  renderLangSel();
  document.addEventListener('click', e => {
    const box = $('#langSel'), menu = $('.ls-menu', box);
    if (e.target.closest('.ls-btn')) { menu.hidden = !menu.hidden; $('.ls-btn', box).setAttribute('aria-expanded', String(!menu.hidden)); return; }
    const pick = e.target.closest('[data-ls]');
    if (pick) {
      menu.hidden = true;
      if (pick.dataset.ls !== S.lang) { S.lang = pick.dataset.ls; save(); renderLangSel(); toast(`${LANGS.find(l => l.code === S.lang).flag} Libros en ${LANGS.find(l => l.code === S.lang).name}`); route(); }
      return;
    }
    if (!e.target.closest('#langSel')) menu.hidden = true;
  });

  /* ---- App instalable, sin internet y aviso de versión nueva ---- */
  function showUpdate(reg) {
    if ($('#updBar')) return;
    const bar = document.createElement('div');
    bar.id = 'updBar'; bar.className = 'updbar';
    bar.innerHTML = `<span>✨ Hay una versión nueva de Pagine</span><button class="btn sm">Actualizar</button>`;
    $('button', bar).onclick = () => { bar.querySelector('button').textContent = 'Actualizando…'; reg.waiting?.postMessage('actualizar'); };
    document.body.appendChild(bar);
  }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').then(reg => {
      const watch = w => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate(reg); });
      if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg);
      reg.addEventListener('updatefound', () => watch(reg.installing));
      setInterval(() => reg.update().catch(() => {}), 60 * 60e3);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading || !$('#updBar')) return; reloading = true; location.reload(); });
  }
  const netBar = () => document.body.classList.toggle('offline', !navigator.onLine);
  addEventListener('online', () => { netBar(); toast('📶 Volviste a tener internet'); });
  addEventListener('offline', () => { netBar(); toast('📴 Sin internet: puedes leer tus libros descargados'); });
  netBar();
  const markDl = () => document.querySelectorAll('.book[data-id] .cover').forEach(c => {
    const on = OFF.has(c.closest('.book').dataset.id), tag = c.querySelector('.dltag');
    if (on && !tag) c.insertAdjacentHTML('beforeend', '<span class="dltag" title="Disponible sin internet">⬇</span>');
    if (!on && tag) tag.remove();
  });
  offReady.then(markDl);
  window.addEventListener('hashchange', () => OFF.refresh().then(markDl).catch(() => {}));

  applyTheme();
  route();
  showLock();
})();
