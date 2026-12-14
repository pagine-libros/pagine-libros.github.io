/* Pagine · lector tipo Kindle
   Páginas con columnas CSS: el capítulo se acomoda en columnas del ancho de la pantalla
   y se pasa de página moviendo el contenido de lado. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const THEMES = {
    pastel: { n: 'Pastel' },                                            // usa los colores de la app
    papel: { n: 'Papel', bg: '#fffdf8', tx: '#2b2622', mut: '#8b8178' },
    sepia: { n: 'Sepia', bg: '#f3e9d2', tx: '#5b4636', mut: '#9a8466' },
    noche: { n: 'Noche', bg: '#1e1f24', tx: '#d9d6cf', mut: '#8d8a84' },
    negro: { n: 'Negro', bg: '#000000', tx: '#b9b9b9', mut: '#6f6f6f' },
  };
  const FONTS = {
    literata: { n: 'Literata', css: '"Literata", Georgia, serif' },
    clasica: { n: 'Clásica', css: 'Georgia, "Times New Roman", serif' },
    moderna: { n: 'Moderna', css: '"Nunito", system-ui, sans-serif' },
  };
  const SPACING = { compacto: 1.4, normal: 1.6, amplio: 1.85 };
  const MARGINS = { estrecho: 14, normal: 26, ancho: 44 };

  const R = Object.assign({ theme: 'papel', font: 'literata', size: 19, spacing: 'normal', margin: 'normal', justify: true },
    JSON.parse(localStorage.getItem('pagine.reader') || '{}'));
  const saveR = () => localStorage.setItem('pagine.reader', JSON.stringify(R));

  const progAll = () => JSON.parse(localStorage.getItem('pagine.prog') || '{}');
  function saveProg(id, p) {
    const all = progAll();
    all[id] = Object.assign(all[id] || {}, p, { t: Date.now() });
    localStorage.setItem('pagine.prog', JSON.stringify(all));
  }

  /* ---------- Descarga del libro ---------- */
  const memo = new Map();
  async function fetchBook(id) {
    if (memo.has(id)) return memo.get(id);
    const res = await fetch(`books/${id}.json.gz`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const buf = new Uint8Array(await res.arrayBuffer());
    let text;
    if (buf[0] === 0x1f && buf[1] === 0x8b) {
      const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
      text = await new Response(stream).text();
    } else {
      text = new TextDecoder().decode(buf); // el servidor ya lo descomprimió
    }
    const data = JSON.parse(text);
    let acc = 0;
    data.ch.forEach(c => { c.start = acc; acc += c.h.length; });
    data.total = acc;
    memo.set(id, data);
    return data;
  }

  /* ---------- Estado ---------- */
  let book = null, meta = null, ch = 0, page = 0, pages = 1, stride = 1, uiOn = true, onClose = null;
  const el = () => $('#reader');

  function applyLook() {
    const r = el(), t = THEMES[R.theme] || THEMES.papel;
    r.dataset.theme = R.theme;
    r.style.setProperty('--rbg', t.bg || 'var(--bg)');
    r.style.setProperty('--rtx', t.tx || 'var(--tx)');
    r.style.setProperty('--rmut', t.mut || 'var(--mut)');
    r.style.setProperty('--rfont', FONTS[R.font].css);
    r.style.setProperty('--rsize', R.size + 'px');
    r.style.setProperty('--rlh', SPACING[R.spacing]);
    r.style.setProperty('--rpad', MARGINS[R.margin] + 'px');
    r.classList.toggle('justify', !!R.justify);
    const dark = R.theme === 'noche' || R.theme === 'negro' || (R.theme === 'pastel' && document.documentElement.dataset.theme === 'dark');
    $('meta[name="theme-color"]').content = dark ? (t.bg || '#18161f') : (t.bg || getComputedStyle(document.documentElement).getPropertyValue('--bg'));
  }

  /* ---------- Paginación ---------- */
  function spread() { return window.innerWidth >= 1000 && window.innerWidth > window.innerHeight * 1.15; }

  function layout(keepFraction) {
    const view = $('.rd-view'), content = $('.rd-content');
    const frac = keepFraction ?? (pages > 1 ? page / (pages - 1) : 0);
    const pad = MARGINS[R.margin] * (window.innerWidth > 700 ? 1.6 : 1);
    view.style.padding = `0 ${pad}px`;
    const w = view.clientWidth - pad * 2;
    const gap = pad * 2;
    const two = spread();
    content.style.columnWidth = two ? `${(w - gap) / 2}px` : `${w}px`;
    content.style.columnGap = `${gap}px`;
    content.style.width = `${w}px`;
    stride = w + gap;
    content.style.transition = 'none';
    pages = Math.max(1, Math.round((content.scrollWidth + gap) / stride));
    page = Math.min(pages - 1, Math.max(0, Math.round(frac * (pages - 1))));
    move(false);
  }

  function move(animate = true) {
    const content = $('.rd-content');
    content.style.transition = animate ? 'transform .28s cubic-bezier(.2,.7,.3,1)' : 'none';
    content.style.transform = `translateX(${-page * stride}px)`;
    updateBar();
    saveProg(book.id, { ch, f: pages > 1 ? page / (pages - 1) : 0, p: percent() });
  }

  function percent() {
    const c = book.ch[ch];
    const f = pages > 1 ? page / (pages - 1) : 1;
    return Math.min(100, Math.round(((c.start + f * c.h.length) / book.total) * 100));
  }

  function updateBar() {
    $('.rd-chap').textContent = book.ch[ch].t || meta.title;
    $('.rd-pos').textContent = `Página ${page + 1} de ${pages}`;
    $('.rd-pct').textContent = `${percent()}%`;
    $('.rd-pct2').textContent = `${page + 1} / ${pages}  ·  ${percent()}%`;
    $('.rd-progress i').style.width = `${percent()}%`;
    const left = pages - page - 1;
    $('.rd-left').textContent = left > 0 ? `${left} ${left === 1 ? 'página' : 'páginas'} para terminar el capítulo` : (ch < book.ch.length - 1 ? 'Última página del capítulo' : 'Fin del libro');
  }

  function renderChapter(n, frac = 0) {
    ch = Math.max(0, Math.min(book.ch.length - 1, n));
    $('.rd-content').innerHTML = book.ch[ch].h;
    $('.rd-content').querySelectorAll('img').forEach(img => img.addEventListener('load', () => layout(), { once: true }));
    layout(frac);
  }

  function next() {
    if (page < pages - 1) { page++; move(); }
    else if (ch < book.ch.length - 1) { renderChapter(ch + 1, 0); }
    else { toast('📖 Terminaste el libro'); saveProg(book.id, { done: true }); }
  }
  function prev() {
    if (page > 0) { page--; move(); }
    else if (ch > 0) { renderChapter(ch - 1, 1); }
  }

  /* ---------- Paneles ---------- */
  function toggleUI(on = !uiOn) { uiOn = on; el().classList.toggle('ui-off', !on); closePanels(); }
  function closePanels() { el().querySelectorAll('.rd-panel').forEach(p => p.hidden = true); }

  function openToc() {
    const p = $('#rdToc');
    p.innerHTML = `<div class="rd-ph"><b>Índice</b><button data-x aria-label="Cerrar">×</button></div>
      <ol>${book.ch.map((c, i) => `<li><button data-ch="${i}" class="${i === ch ? 'on' : ''}"><span>${esc(c.t || (i === 0 ? 'Inicio' : `Parte ${i + 1}`))}</span><small>${Math.round(c.start / book.total * 100)}%</small></button></li>`).join('')}</ol>`;
    closePanels(); p.hidden = false;
    p.querySelector('.on')?.scrollIntoView({ block: 'center' });
  }

  function openAa() {
    const p = $('#rdAa');
    const seg = (key, opts) => `<div class="seg" data-k="${key}">${Object.entries(opts).map(([k, v]) => `<button data-v="${k}" class="${R[key] === k ? 'on' : ''}">${v.n || v}</button>`).join('')}</div>`;
    p.innerHTML = `<div class="rd-ph"><b>Texto</b><button data-x aria-label="Cerrar">×</button></div>
      <div class="rd-size"><button data-size="-1" aria-label="Letra más pequeña">A−</button><span>${R.size}</span><button data-size="1" aria-label="Letra más grande">A+</button></div>
      <div class="lbl">Fondo</div>
      <div class="rd-themes">${Object.entries(THEMES).map(([k, t]) => `<button data-theme="${k}" class="${R.theme === k ? 'on' : ''}" style="background:${t.bg || 'var(--bg)'};color:${t.tx || 'var(--tx)'}">Aa<small>${t.n}</small></button>`).join('')}</div>
      <div class="lbl">Letra</div>${seg('font', FONTS)}
      <div class="lbl">Espacio entre líneas</div>${seg('spacing', { compacto: 'Compacto', normal: 'Normal', amplio: 'Amplio' })}
      <div class="lbl">Márgenes</div>${seg('margin', { estrecho: 'Estrechos', normal: 'Normales', ancho: 'Anchos' })}
      <button class="setrow" data-justify><div><b>Texto justificado</b></div><span class="sw ${R.justify ? 'on' : ''}"></span></button>`;
    closePanels(); p.hidden = false;
  }

  function changed() { saveR(); applyLook(); layout(); if (!$('#rdAa').hidden) openAa(); }

  /* ---------- Abrir y cerrar ---------- */
  let toast = msg => console.log(msg);

  async function open(id, info, opts = {}) {
    meta = info; onClose = opts.onClose; toast = opts.toast || toast;
    const r = el();
    r.hidden = false;
    document.body.classList.add('reading');
    applyLook();
    $('.rd-title').textContent = info.title;
    $('.rd-content').innerHTML = `<div class="rd-loading"><div class="spin"></div><p>Abriendo «${esc(info.title)}»…</p></div>`;
    $('.rd-content').style.transform = 'none';
    toggleUI(true);
    try {
      book = await fetchBook(id);
    } catch {
      $('.rd-content').innerHTML = `<div class="rd-loading"><p>No se pudo abrir el libro. Revisa tu conexión.</p>
        <a class="btn2" href="${esc(info.html)}" target="_blank" rel="noopener">Leerlo en Gutenberg</a></div>`;
      return;
    }
    const p = progAll()[id];
    renderChapter(p?.ch || 0, p?.f || 0);
    setTimeout(() => uiOn && toggleUI(false), 2200);
  }

  function close(silent) {
    if (el().hidden) return;
    el().hidden = true;
    document.body.classList.remove('reading');
    book = null;
    if (!silent && onClose) onClose();
  }

  /* ---------- Eventos ---------- */
  function bind() {
    const r = el();
    r.addEventListener('click', e => {
      const t = e.target;
      if (t.closest('[data-back]')) return close();
      if (t.closest('[data-toc]')) return openToc();
      if (t.closest('[data-aa]')) return openAa();
      if (t.closest('[data-x]')) return closePanels();
      const c = t.closest('[data-ch]'); if (c) { closePanels(); renderChapter(+c.dataset.ch, 0); return; }
      const sz = t.closest('[data-size]'); if (sz) { R.size = Math.max(14, Math.min(32, R.size + +sz.dataset.size)); return changed(); }
      const th = t.closest('[data-theme]'); if (th) { R.theme = th.dataset.theme; return changed(); }
      const sg = t.closest('.seg[data-k] [data-v]'); if (sg) { R[sg.parentElement.dataset.k] = sg.dataset.v; return changed(); }
      if (t.closest('[data-justify]')) { R.justify = !R.justify; return changed(); }
      if (t.closest('.rd-panel, .rd-top, .rd-bottom, a')) return;
      if (!book) return;
      // tocar: izquierda = atrás, derecha = adelante, centro = mostrar/ocultar menús
      const x = e.clientX / window.innerWidth;
      if (!$('#rdToc').hidden || !$('#rdAa').hidden) return closePanels();
      if (x < 0.3) prev(); else if (x > 0.7) next(); else toggleUI();
    });
    let sx = 0, sy = 0, st = 0;
    r.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); }, { passive: true });
    r.addEventListener('touchend', e => {
      if (!book || e.target.closest('.rd-panel')) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - st < 700) {
        e.preventDefault();
        dx < 0 ? next() : prev();
      }
    });
    $('.rd-progress').addEventListener('click', e => {
      e.stopPropagation();
      const f = (e.clientX - e.currentTarget.getBoundingClientRect().left) / e.currentTarget.clientWidth;
      const target = f * book.total;
      const n = book.ch.findIndex(c => c.start + c.h.length >= target);
      const c = book.ch[Math.max(0, n)];
      renderChapter(Math.max(0, n), (target - c.start) / c.h.length);
    });
    document.addEventListener('keydown', e => {
      if (r.hidden || !book) return;
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); next(); }
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); prev(); }
      else if (e.key === 'Escape') { $('#rdToc').hidden && $('#rdAa').hidden ? close() : closePanels(); }
    });
    let rt;
    window.addEventListener('resize', () => { if (book && !r.hidden) { clearTimeout(rt); rt = setTimeout(() => layout(), 150); } });
  }

  window.PagineReader = { open, close, bind, progress: progAll, isOpen: () => !el().hidden };
})();
