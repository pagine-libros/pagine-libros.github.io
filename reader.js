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

  /* ---------- Estadísticas de lectura ---------- */
  const today = () => new Date().toLocaleDateString('sv'); // AAAA-MM-DD local
  const statsAll = () => Object.assign({ chars: 0, ms: 0, days: {} }, JSON.parse(localStorage.getItem('pagine.stats') || '{}'));
  let lastTurn = 0, lastPageChars = 0;
  function countTime() {
    const now = Date.now(), dt = now - lastTurn;
    if (lastTurn && dt > 2000 && dt < 5 * 60000 && lastPageChars) {
      const st = statsAll();
      st.chars += lastPageChars; st.ms += dt;
      st.days[today()] = (st.days[today()] || 0) + dt;
      const lg = meta?.lang || 'it'; st.langs = st.langs || {}; st.langs[lg] = (st.langs[lg] || 0) + dt;
      const keys = Object.keys(st.days).sort(); while (keys.length > 120) delete st.days[keys.shift()];
      localStorage.setItem('pagine.stats', JSON.stringify(st));
      const goal = +(R.goal || 0), before = (st.days[today()] - dt) / 60000;
      if (goal && before < goal && st.days[today()] / 60000 >= goal) toast(`🎯 ¡Cumpliste tu meta de hoy: ${goal} minutos!`);
    }
    lastTurn = now;
  }
  // caracteres (del HTML) por minuto; si aún no hay datos, un ritmo típico
  function speed() { const st = statsAll(); return st.ms > 5 * 60000 ? st.chars / (st.ms / 60000) : 1300; }
  function streak() {
    const st = statsAll(); let n = 0; const d = new Date();
    if (!st.days[today()]) d.setDate(d.getDate() - 1); // la racha sigue viva si leíste ayer
    while (st.days[d.toLocaleDateString('sv')] >= 60000) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  const minutesToday = () => Math.round((statsAll().days[today()] || 0) / 60000);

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
    countTime();
    lastPageChars = book.ch[ch].h.length / pages;
    const left = Math.round(book.total * (1 - percent() / 100) / speed());
    saveProg(book.id, { ch, f: pages > 1 ? page / (pages - 1) : 0, p: percent(), n: book.ch.length, ct: book.ch[ch].t || '', left });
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
    paintMarks();
    $('.rd-content').querySelectorAll('img').forEach(img => img.addEventListener('load', () => layout(), { once: true }));
    layout(frac);
  }

  function next(auto) {
    if (!auto) stopListen();
    if (page < pages - 1) { page++; move(); }
    else if (ch < book.ch.length - 1) { renderChapter(ch + 1, 0); }
    else { toast('🎉 ¡Terminaste el libro!'); saveProg(book.id, { done: true, p: 100, fin: Date.now() }); }
  }
  function prev() {
    stopListen();
    if (page > 0) { page--; move(); }
    else if (ch > 0) { renderChapter(ch - 1, 1); }
  }

  /* ---------- Paneles ---------- */
  function toggleUI(on = !uiOn) { uiOn = on; el().classList.toggle('ui-off', !on); closePanels(); }
  function closePanels() { el().querySelectorAll('.rd-panel').forEach(p => p.hidden = true); }

  function openToc() {
    const p = $('#rdToc');
    p.innerHTML = `<div class="rd-ph"><b>Índice</b><button data-x aria-label="Cerrar">×</button></div>
      <div class="rd-tabs"><button class="on">Índice</button><button data-tomarks>Subrayados (${Marks.of(book.id).length})</button></div>
      <form class="rd-find"><input type="search" placeholder="🔎 Buscar en el libro…" value="${esc(lastFind)}" aria-label="Buscar en el libro"></form>
      <div class="rd-hits" hidden></div>
      <ol>${book.ch.map((c, i) => `<li><button data-ch="${i}" class="${i === ch ? 'on' : ''}"><span>${esc(c.t || (i === 0 ? 'Inicio' : `Parte ${i + 1}`))}</span><small>${Math.round(c.start / book.total * 100)}%</small></button></li>`).join('')}</ol>`;
    closePanels(); p.hidden = false;
    p.querySelector('.on')?.scrollIntoView({ block: 'center' });
    const form = $('.rd-find', p), inp = $('input', form);
    form.onsubmit = e => { e.preventDefault(); inp.blur(); findInBook(inp.value); };
    let ft; inp.oninput = () => { clearTimeout(ft); ft = setTimeout(() => findInBook(inp.value), 350); };
    if (lastFind) findInBook(lastFind);
  }

  let lastFind = '', plain = null;
  const norm = t => t.replace(/[^\x00-\x7f]/g, c => c.normalize('NFD')[0]).toLowerCase(); // mismo largo: así los resultados caen en su lugar
  function findInBook(q) {
    q = q.trim(); lastFind = q;
    const p = $('#rdToc'), box = $('.rd-hits', p), list = $('ol', p);
    if (q.length < 2) { box.hidden = true; list.hidden = false; return; }
    if (!plain || plain.id !== book.id) {
      const d = document.createElement('div');
      plain = { id: book.id, ch: book.ch.map(c => { d.innerHTML = c.h; const t = d.textContent.replace(/\s+/g, ' '); return { t, n: norm(t) }; }) };
    }
    const nq = norm(q), hits = [];
    plain.ch.forEach((c, i) => {
      let k = 0, from = 0;
      while (hits.length < 200 && (from = c.n.indexOf(nq, from)) >= 0) { hits.push({ i, k, at: from }); k++; from += nq.length; }
    });
    list.hidden = !!hits.length || false; box.hidden = false;
    box.innerHTML = hits.length ? `<p class="rd-hn">${hits.length >= 200 ? 'Más de 200' : hits.length} ${hits.length === 1 ? 'resultado' : 'resultados'}</p>` + hits.map(h => {
      const t = plain.ch[h.i].t, a = Math.max(0, h.at - 50), b = Math.min(t.length, h.at + nq.length + 70);
      return `<button data-hit="${h.i}:${h.k}"><small>${esc(book.ch[h.i].t || `Parte ${h.i + 1}`)}</small><span>${a ? '…' : ''}${esc(t.slice(a, h.at))}<mark>${esc(t.slice(h.at, h.at + nq.length))}</mark>${esc(t.slice(h.at + nq.length, b))}…</span></button>`;
    }).join('') : '<p class="rd-hn">No aparece en este libro.</p>';
    if (!hits.length) list.hidden = false;
  }
  function goHit(i, k) {
    closePanels();
    renderChapter(i, 0);
    const nq = norm(lastFind), content = $('.rd-content');
    const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
    // juntar el texto del capítulo para encontrar la k-ésima coincidencia
    const nodes = []; let all = '';
    while (walker.nextNode()) { nodes.push([walker.currentNode, all.length]); all += walker.currentNode.textContent; }
    const nAll = norm(all);
    let at = -1, from = 0;
    for (let j = 0; j <= k; j++) { at = nAll.indexOf(nq, from); if (at < 0) break; from = at + nq.length; }
    if (at < 0) return;
    const [node, base] = nodes.filter(([, b]) => b <= at).pop();
    const range = document.createRange();
    const off = Math.min(at - base, node.textContent.length);
    range.setStart(node, off); range.setEnd(node, Math.min(node.textContent.length, off + nq.length));
    const mk = document.createElement('mark'); mk.className = 'hit';
    try { range.surroundContents(mk); } catch { return; }
    const left = mk.getBoundingClientRect().left - content.getBoundingClientRect().left;
    page = Math.max(0, Math.min(pages - 1, Math.floor((left + 1) / stride)));
    move(false);
    setTimeout(() => mk.classList.add('fade'), 2500);
  }

  function openAa() {
    const p = $('#rdAa');
    const seg = (key, opts) => `<div class="seg" data-k="${key}">${Object.entries(opts).map(([k, v]) => `<button data-v="${k}" class="${R[key] === k ? 'on' : ''}">${v.n || v}</button>`).join('')}</div>`;
    p.innerHTML = `<div class="rd-ph"><b>Texto</b><button data-x aria-label="Cerrar">×</button></div>
      <div class="rd-size"><button data-size="-1" aria-label="Letra más pequeña">A−</button><span>${R.size}</span><button data-size="1" aria-label="Letra más grande">A+</button></div>
      <div class="lbl">Fondo</div>
      <div class="rd-themes">${Object.entries(THEMES).map(([k, t]) => `<button data-rtheme="${k}" class="${R.theme === k ? 'on' : ''}" style="background:${t.bg || 'var(--bg)'};color:${t.tx || 'var(--tx)'}">Aa<small>${t.n}</small></button>`).join('')}</div>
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
    if (!book || book.id !== id) lastFind = '';
    meta = info; onClose = opts.onClose;
    $('.rd-content').lang = info.lang || 'it'; toast = opts.toast || toast;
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
    const jump = opts.jump;
    if (jump && book.ch[jump.ch]) { renderChapter(jump.ch, 0); goToMark(jump.mid); }
    else renderChapter(p?.ch || 0, p?.f || 0);
    setTimeout(() => uiOn && toggleUI(false), 2200);
  }

  function close(silent) {
    if (el().hidden) return;
    stopListen(true); hideWord();
    el().hidden = true;
    document.body.classList.remove('reading');
    book = null; lastTurn = 0;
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
      if (t.closest('[data-tomarks]')) return openMarks();
      if (t.closest('[data-totoc]')) return openToc();
      const gm = t.closest('[data-gomark]'); if (gm) { const [c, mid] = gm.dataset.gomark.split(':'); closePanels(); renderChapter(+c, 0); return goToMark(mid); }
      const hn = t.closest('.hl-note'); if (hn) { const m = Marks.of(book.id).find(x => x.mid === hn.dataset.mid); if (m) markEditor(m.text); return; }
      const hit = t.closest('[data-hit]'); if (hit) { const [i, k] = hit.dataset.hit.split(':').map(Number); return goHit(i, k); }
      const c = t.closest('[data-ch]'); if (c) { closePanels(); renderChapter(+c.dataset.ch, 0); return; }
      const sz = t.closest('[data-size]'); if (sz) { R.size = Math.max(14, Math.min(32, R.size + +sz.dataset.size)); return changed(); }
      const th = t.closest('[data-rtheme]'); if (th) { R.theme = th.dataset.rtheme; return changed(); }
      const sg = t.closest('.seg[data-k] [data-v]'); if (sg) { R[sg.parentElement.dataset.k] = sg.dataset.v; return changed(); }
      if (t.closest('[data-justify]')) { R.justify = !R.justify; return changed(); }
      if (t.closest('[data-listen]')) return toggleListen();
      if (t.closest('[data-play]')) return playing ? pauseListen() : startListen();
      if (t.closest('[data-stop]')) return stopListen(true);
      if (t.closest('[data-sleepbtn]')) return sleepMenu();
      const sl = t.closest('[data-sleep]'); if (sl) { setSleep(sl.dataset.sleep); $('.rd-sleep').hidden = true; if (sleep) toast(sleep.at ? `🌙 La lectura se pausará en ${sl.dataset.sleep} minutos` : '🌙 La lectura se pausará al terminar el capítulo'); if (sleep && !playing) startListen(); return; }
      if (t.closest('[data-rate]')) { const rs = [0.8, 1, 1.2, 1.5]; R.rate = rs[(rs.indexOf(R.rate || 1) + 1) % rs.length]; saveR(); updatePlayer(); if (playing) { speechSynthesis.cancel(); speakBlock(); } return; }
      if (t.closest('.rd-word, .rd-player, .rd-sleep, .rd-panel, .rd-top, .rd-bottom, a')) return;
      if (!$('.rd-sleep').hidden) { $('.rd-sleep').hidden = true; return; }
      if (!book) return;
      if (!$('#rdToc').hidden || !$('#rdAa').hidden) return closePanels();
      if (!$('.rd-word').hidden) return hideWord();
      // bordes = pasar página; arriba o abajo = menús; tocar una palabra = ventanita
      const x = e.clientX / window.innerWidth, y = e.clientY / window.innerHeight;
      if (x < 0.15) return prev();
      if (x > 0.85) return next();
      if (y < 0.12 || y > 0.9) return toggleUI();
      const w = wordAt(e.clientX, e.clientY);
      if (w) return showWord(w);
      toggleUI();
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
      if (e.target.closest('input, textarea')) return;
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); next(); }
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); prev(); }
      else if (e.key === 'Escape') { $('#rdToc').hidden && $('#rdAa').hidden ? close() : closePanels(); }
    });
    let rt;
    window.addEventListener('resize', () => { if (book && !r.hidden) { clearTimeout(rt); rt = setTimeout(() => layout(), 150); } });
  }

  /* ================= Escuchar el libro ================= */
  let playing = false, blockIdx = 0, blocks = [], chunkQ = [];
  const synth = window.speechSynthesis;
  // Ajustes por idioma del libro: voz, traducción y diccionario
  const BL = {
    it: { voice: 'it-IT', name: 'italiano', tr: 'it|es', dict: w => `https://www.wordreference.com/ites/${w}` },
    en: { voice: 'en-GB', name: 'inglés', tr: 'en|es', dict: w => `https://www.wordreference.com/enes/${w}` },
    es: { voice: 'es-ES', name: 'español', tr: null, dict: w => `https://dle.rae.es/${w}` },
  };
  const bl = lang => BL[lang || meta?.lang] || BL.it;
  function itVoice(lang) {
    const vs = synth ? synth.getVoices() : [], code = bl(lang).voice, base = code.slice(0, 2);
    return vs.find(v => v.lang.replace('_', '-').toLowerCase() === code.toLowerCase() && v.localService) || vs.find(v => v.lang.toLowerCase().startsWith(base)) || null;
  }
  synth?.addEventListener?.('voiceschanged', () => {});

  function collectBlocks() {
    const all = [...$('.rd-content').querySelectorAll('p, h2, h3, h4, .ln, li, blockquote, td')];
    blocks = all.filter(b => !all.some(o => o !== b && b.contains(o)) && b.textContent.trim());
  }
  function pageOf(elm) {
    const content = $('.rd-content');
    const r = elm.getClientRects()[0] || elm.getBoundingClientRect();
    // el contenido ya está corrido; su borde izquierdo marca dónde empieza la página 1
    return Math.max(0, Math.floor((r.left - content.getBoundingClientRect().left + 2) / stride));
  }
  function firstBlockOnPage() {
    collectBlocks();
    const i = blocks.findIndex(b => pageOf(b) >= page);
    return i < 0 ? 0 : i;
  }
  function chunks(text) {
    const parts = text.replace(/\s+/g, ' ').trim().match(/[^.!?;:]+[.!?;:»”"']*\s*/g) || [text];
    const out = [];
    parts.forEach(p => {
      while (p.length > 220) { const cut = p.lastIndexOf(' ', 220) > 60 ? p.lastIndexOf(' ', 220) : 220; out.push(p.slice(0, cut)); p = p.slice(cut); }
      if (p.trim()) out.push(p);
    });
    return out;
  }
  /* ---------- Temporizador para dormir ---------- */
  let sleep = null, sleepTick = 0; // { at: hora de parar } o { ch: capítulo al terminar }
  function setSleep(v) {
    clearInterval(sleepTick); sleep = null;
    if (v === 'ch') sleep = { ch };
    else if (+v) { sleep = { at: Date.now() + v * 60000 }; sleepTick = setInterval(checkSleep, 5000); }
    updatePlayer();
  }
  function checkSleep() {
    if (!sleep?.at) return;
    if (Date.now() >= sleep.at) { setSleep(0); if (playing) { pauseListen(); toast('🌙 Se pausó la lectura. ¡Buenas noches!'); } }
    else updatePlayer();
  }
  function sleepMenu() {
    const box = $('.rd-sleep');
    if (!box.hidden) { box.hidden = true; return; }
    const cur = sleep?.ch !== undefined ? 'ch' : sleep?.at ? Math.round((sleep.at - Date.now()) / 60000) : 0;
    box.innerHTML = `<h4>🌙 Dejar de leer en…</h4><div class="sl-g">${[15, 30, 45].map(m => `<button data-sleep="${m}">${m} min</button>`).join('')}
      <button class="sl-w ${cur === 'ch' ? 'on' : ''}" data-sleep="ch">Al terminar el capítulo</button>
      ${sleep ? `<button class="sl-w" data-sleep="0">Apagar temporizador${sleep.at ? ` (quedan ${cur} min)` : ''}</button>` : ''}</div>`;
    box.hidden = false;
  }
  function speakBlock() {
    if (!playing) return;
    $('.rd-content .speaking')?.classList.remove('speaking');
    if (blockIdx >= blocks.length && sleep?.ch !== undefined) { setSleep(0); pauseListen(); toast('🌙 Terminó el capítulo. ¡Buenas noches!'); return; }
    if (blockIdx >= blocks.length) {
      if (ch < book.ch.length - 1) { renderChapter(ch + 1, 0); collectBlocks(); blockIdx = 0; return setTimeout(speakBlock, 300); }
      stopListen(true); toast('🎉 ¡Terminaste el libro!'); saveProg(book.id, { done: true, p: 100, fin: Date.now() }); return;
    }
    const b = blocks[blockIdx];
    b.classList.add('speaking');
    const pg = pageOf(b);
    if (pg !== page && pg < pages) { page = pg; move(); }
    chunkQ = chunks(b.textContent);
    sayNext();
  }
  function sayNext() {
    if (!playing) return;
    if (!chunkQ.length) { blockIdx++; return speakBlock(); }
    const u = new SpeechSynthesisUtterance(chunkQ.shift());
    u.lang = bl().voice; u.rate = R.rate || 1;
    const v = itVoice(); if (v) u.voice = v;
    u.onend = () => sayNext();
    u.onerror = e => { if (e.error !== 'interrupted' && e.error !== 'canceled') { stopListen(true); toast('No se pudo leer en voz alta en este dispositivo'); } };
    synth.speak(u);
  }
  function startListen() {
    if (!synth) { toast('Este navegador no puede leer en voz alta'); return; }
    if (!itVoice() && synth.getVoices().length) toast(`No hay voz en ${bl().name} instalada; se usará otra voz`);
    if (!playing && !$('.rd-content .speaking')) blockIdx = firstBlockOnPage(); else collectBlocks();
    playing = true; el().classList.add('listening'); updatePlayer();
    synth.cancel(); speakBlock();
  }
  function pauseListen() { playing = false; synth?.cancel(); updatePlayer(); }
  function stopListen(hide) {
    if (!el().classList.contains('listening')) return;
    playing = false; synth?.cancel();
    $('.rd-content .speaking')?.classList.remove('speaking');
    if (hide !== false) { el().classList.remove('listening'); setSleep(0); $('.rd-sleep').hidden = true; }
    updatePlayer();
  }
  function toggleListen() { el().classList.contains('listening') ? stopListen(true) : startListen(); }
  function updatePlayer() {
    $('[data-play]').innerHTML = playing ? '⏸' : '▶';
    $('[data-play]').setAttribute('aria-label', playing ? 'Pausar' : 'Seguir escuchando');
    $('[data-rate]').textContent = `${String(R.rate || 1).replace('.', ',')}×`;
    const sb = $('[data-sleepbtn]');
    sb.classList.toggle('on', !!sleep);
    sb.textContent = sleep?.at ? `🌙 ${Math.max(1, Math.ceil((sleep.at - Date.now()) / 60000))}` : sleep ? '🌙 Cap.' : '🌙';
  }

  /* ================= Tocar una palabra ================= */
  const LETTER = /[\p{L}\p{M}]/u;
  function wordAt(x, y) {
    let node, off;
    if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); node = p?.offsetNode; off = p?.offset; }
    else if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); node = r?.startContainer; off = r?.startOffset; }
    if (!node || node.nodeType !== 3 || !$('.rd-content').contains(node)) return null;
    const txt = node.textContent;
    let a = off, b = off;
    while (a > 0 && LETTER.test(txt[a - 1])) a--;
    while (b < txt.length && LETTER.test(txt[b])) b++;
    if (b - a < 1) return null;
    const range = document.createRange(); range.setStart(node, a); range.setEnd(node, b);
    const rect = range.getBoundingClientRect();
    if (x < rect.left - 6 || x > rect.right + 6 || y < rect.top - 6 || y > rect.bottom + 6) return null;
    const blockEl = node.parentElement.closest('p, h2, h3, h4, .ln, li, blockquote, td') || node.parentElement;
    const full = blockEl.textContent.replace(/\s+/g, ' ');
    const word = txt.slice(a, b);
    const sentences = full.match(/[^.!?;]+[.!?;»”]*/g) || [full];
    const sentence = (sentences.find(s => s.includes(word)) || full).trim();
    return { word, rect, sentence, blockEl };
  }

  const tcache = new Map();
  async function translate(q) {
    const ck = bl().tr + '|' + q;
    if (tcache.has(ck)) return tcache.get(ck);
    if (!bl().tr) return { main: '', alts: [] };
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=${bl().tr}`);
    const j = await res.json();
    const main = (j.responseData?.translatedText || '').trim();
    const alts = [...new Set((j.matches || []).filter(m => m.quality >= 50 || m.quality === '').map(m => (m.translation || '').trim().toLowerCase()))]
      .filter(t => t && t !== main.toLowerCase() && t.length < 40).slice(0, 3);
    const out = { main, alts };
    tcache.set(ck, out);
    return out;
  }

  function sayWord(w, lang) {
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(w); u.lang = bl(lang).voice; u.rate = 0.85;
    const v = itVoice(lang); if (v) u.voice = v;
    synth.speak(u);
    if (playing) { playing = false; updatePlayer(); }
  }

  function showWord({ word, rect, sentence, blockEl }) {
    const box = $('.rd-word');
    const saved = Words.has(word);
    box.innerHTML = `
      <div class="rw-head"><b>${esc(word)}</b><button class="rw-say" data-say="${esc(word)}" aria-label="Escuchar pronunciación">🔊</button><button class="rw-x" data-wclose aria-label="Cerrar">×</button></div>
      <div class="rw-tr" aria-live="polite"><span class="spin sm"></span> Traduciendo…</div>
      <div class="rw-sent" hidden></div>
      <div class="rw-actions">
        <button class="btn2 sm" data-wsave>${saved ? '⭐ Guardada' : '☆ Guardar palabra'}</button>
        <button class="btn2 sm" data-wmark>${markOf(sentence) ? '🖍️ Editar subrayado' : '🖍️ Subrayar'}</button>
        ${bl().tr ? `<button class="btn2 sm" data-wsent>Traducir la oración</button>
        <button class="btn2 sm" data-wpar>${blockEl?.nextElementSibling?.classList.contains('bil') ? 'Quitar traducción' : '🇪🇸 Párrafo en español'}</button>` : ''}
        <a class="btn2 sm" href="${bl().dict(encodeURIComponent(word.toLowerCase()))}" target="_blank" rel="noopener">📖 Diccionario</a>
      </div>`;
    box.hidden = false;
    // ubicar cerca de la palabra (en teléfono va abajo como hoja)
    if (window.innerWidth > 760) {
      const w = 340, h = box.offsetHeight;
      let left = Math.min(window.innerWidth - w - 12, Math.max(12, rect.left + rect.width / 2 - w / 2));
      let top = rect.bottom + 10; if (top + h > window.innerHeight - 12) top = rect.top - h - 10;
      Object.assign(box.style, { left: left + 'px', top: Math.max(12, top) + 'px' });
    } else { box.style.left = box.style.top = ''; }
    sayWord(word);
    let tr = null;
    if (!bl().tr) $('.rw-tr', box).innerHTML = '<small>Toca «📖 Diccionario» para ver el significado en la RAE.</small>';
    else translate(word.toLowerCase()).then(t => {
      tr = t;
      $('.rw-tr', box).innerHTML = t.main ? `<span class="flag">🇪🇸</span> <b>${esc(t.main)}</b>${t.alts.length ? `<small>También: ${t.alts.map(esc).join(', ')}</small>` : ''}` : 'Sin traducción. Prueba el diccionario.';
    }).catch(() => { $('.rw-tr', box).textContent = 'Sin conexión para traducir. Prueba el diccionario.'; });
    box.onclick = e => {
      e.stopPropagation();
      if (e.target.closest('[data-wclose]')) return hideWord();
      const sy = e.target.closest('[data-say]'); if (sy) return sayWord(sy.dataset.say);
      if (e.target.closest('[data-wsave]')) {
        const on = Words.toggle({ w: word, tr: tr?.main || '', s: sentence, book: book.id, title: meta.title, lang: meta.lang || 'it' });
        e.target.closest('[data-wsave]').textContent = on ? '⭐ Guardada' : '☆ Guardar palabra';
        toast(on ? '⭐ Guardada en Mis palabras' : 'Quitada de Mis palabras');
        return;
      }
      if (e.target.closest('[data-wmark]')) return markEditor(sentence);
      if (e.target.closest('[data-wpar]')) { hideWord(); return toggleParagraph(blockEl); }
      if (e.target.closest('[data-wsent]')) {
        const sent = $('.rw-sent', box); sent.hidden = false;
        sent.innerHTML = `<i>${esc(sentence)}</i><div class="rw-st"><span class="spin sm"></span> Traduciendo…</div>`;
        e.target.closest('[data-wsent]').remove();
        translate(sentence.slice(0, 480)).then(t => { $('.rw-st', box).innerHTML = `🇪🇸 ${esc(t.main)} <button class="rw-say" data-say="${esc(sentence.slice(0, 480))}" aria-label="Escuchar la oración">🔊</button>`; })
          .catch(() => { $('.rw-st', box).textContent = 'Sin conexión para traducir.'; });
      }
    };
  }
  /* ---------- Subrayados y notas ---------- */
  const MCOLORS = { amarillo: '#ffe58a', rosa: '#ffc2dc', verde: '#bdf0cf', azul: '#bfe0ff' };
  const Marks = {
    all: () => JSON.parse(localStorage.getItem('pagine.marks') || '{}'),
    save: a => localStorage.setItem('pagine.marks', JSON.stringify(a)),
    of: id => Marks.all()[id] || [],
    put(id, m) {
      const a = Marks.all(); const list = a[id] || (a[id] = []);
      const i = list.findIndex(x => x.mid === m.mid);
      if (i >= 0) list[i] = m; else list.push(m);
      Marks.save(a);
    },
    del(id, mid) { const a = Marks.all(); a[id] = (a[id] || []).filter(x => x.mid !== mid); if (!a[id].length) delete a[id]; Marks.save(a); },
    titles: () => JSON.parse(localStorage.getItem('pagine.marktitles') || '{}'),
  };
  const markOf = text => book && Marks.of(book.id).find(m => m.ch === ch && m.text === text);
  const rxFor = text => new RegExp(text.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ +/g, '\\s+'));
  // Envuelve un texto (aunque cruce cursivas u otras etiquetas) con <mark>
  function wrapText(root, text, make) {
    const nodes = []; let all = '';
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { if (w.currentNode.parentElement.closest('.bil, mark.hl')) continue; nodes.push([w.currentNode, all.length]); all += w.currentNode.textContent; }
    const m = rxFor(text).exec(all); if (!m) return [];
    const a = m.index, b = a + m[0].length, out = [];
    for (const [node, base] of nodes) {
      const end = base + node.textContent.length;
      if (end <= a || base >= b) continue;
      const range = document.createRange();
      range.setStart(node, Math.max(0, a - base)); range.setEnd(node, Math.min(node.textContent.length, b - base));
      const el = make(); range.surroundContents(el); out.push(el);
    }
    return out;
  }
  function paintMarks() {
    const content = $('.rd-content');
    for (const m of Marks.of(book.id).filter(x => x.ch === ch)) {
      const els = wrapText(content, m.text, () => { const e = document.createElement('mark'); e.className = 'hl'; e.dataset.mid = m.mid; e.style.setProperty('--hl', MCOLORS[m.color] || MCOLORS.amarillo); return e; });
      if (m.note && els.length) els[els.length - 1].insertAdjacentHTML('afterend', `<sup class="hl-note" data-mid="${m.mid}" title="${esc(m.note)}">📝</sup>`);
    }
  }
  function goToMark(mid) {
    const mk = $(`.rd-content mark.hl[data-mid="${mid}"]`); if (!mk) return;
    const left = mk.getBoundingClientRect().left - $('.rd-content').getBoundingClientRect().left;
    page = Math.max(0, Math.min(pages - 1, Math.floor((left + 1) / stride))); move(false);
  }
  function repaint() { const pg = page; const c = $('.rd-content'); c.innerHTML = book.ch[ch].h; paintMarks(); layout(); page = Math.min(pg, pages - 1); move(false); }
  function markEditor(text) {
    const box = $('.rd-word');
    const m = markOf(text) || { mid: Date.now().toString(36), ch, text, color: 'amarillo', note: '', t: Date.now() };
    const isNew = !markOf(text);
    box.innerHTML = `
      <div class="rw-head"><b>🖍️ Subrayar</b><button class="rw-x" data-wclose aria-label="Cerrar">×</button></div>
      <p class="mk-txt" style="--hl:${MCOLORS[m.color]}">«${esc(text.length > 260 ? text.slice(0, 260) + '…' : text)}»</p>
      <div class="mk-cols">${Object.entries(MCOLORS).map(([k, c]) => `<button data-mc="${k}" class="${m.color === k ? 'on' : ''}" style="background:${c}" aria-label="${k}"></button>`).join('')}</div>
      <textarea class="mk-note" rows="2" placeholder="Escribe una nota (opcional)…">${esc(m.note || '')}</textarea>
      <div class="rw-actions">${isNew ? '' : '<button class="btn2 sm" data-mdel>🗑️ Quitar</button>'}<button class="btn sm" data-msave>Guardar</button></div>`;
    box.hidden = false;
    box.onclick = e => {
      e.stopPropagation();
      if (e.target.closest('[data-wclose]')) return hideWord();
      const c = e.target.closest('[data-mc]');
      if (c) { m.color = c.dataset.mc; box.querySelectorAll('[data-mc]').forEach(b => b.classList.toggle('on', b === c)); $('.mk-txt', box).style.setProperty('--hl', MCOLORS[m.color]); return; }
      if (e.target.closest('[data-mdel]')) { Marks.del(book.id, m.mid); hideWord(); repaint(); toast('Subrayado quitado'); return; }
      if (e.target.closest('[data-msave]')) {
        m.note = $('.mk-note', box).value.trim(); m.t = Date.now(); m.title = meta.title;
        Marks.put(book.id, m); hideWord(); repaint(); toast(isNew ? '🖍️ Subrayado' : 'Guardado');
      }
    };
  }
  function openMarks() {
    const p = $('#rdToc');
    const list = Marks.of(book.id).sort((a, b) => a.ch - b.ch || a.t - b.t);
    p.innerHTML = `<div class="rd-ph"><b>🖍️ Subrayados</b><button data-x aria-label="Cerrar">×</button></div>
      <div class="rd-tabs"><button data-totoc>Índice</button><button class="on">Subrayados (${list.length})</button></div>
      ${list.length ? list.map(m => `<button class="mk-item" data-gomark="${m.ch}:${m.mid}" style="--hl:${MCOLORS[m.color]}"><small>${esc(book.ch[m.ch]?.t || `Parte ${m.ch + 1}`)}</small><span>${esc(m.text.length > 180 ? m.text.slice(0, 180) + '…' : m.text)}</span>${m.note ? `<em>📝 ${esc(m.note)}</em>` : ''}</button>`).join('')
        : '<p class="rd-hn">Todavía no subrayaste nada. Toca una palabra y elige «🖍️ Subrayar».</p>'}`;
    closePanels(); p.hidden = false;
  }

  // Modo bilingüe: el párrafo traducido aparece debajo del original, sin perder la página.
  function relayoutKeep() { const pg = page; layout(); page = Math.min(pg, pages - 1); move(false); }
  async function toggleParagraph(blockEl) {
    if (!blockEl) return;
    const nx = blockEl.nextElementSibling;
    if (nx?.classList.contains('bil')) { nx.remove(); return relayoutKeep(); }
    const box = document.createElement('div');
    box.className = 'bil'; box.lang = 'es';
    box.innerHTML = '<span class="spin sm"></span> Traduciendo…';
    blockEl.after(box); relayoutKeep();
    const full = blockEl.textContent.replace(/\s+/g, ' ').trim();
    const parts = []; let cur = '';
    for (const sn of full.match(/[^.!?;]+[.!?;»”]*\s*/g) || [full]) {
      if ((cur + sn).length > 450 && cur) { parts.push(cur); cur = ''; }
      cur += sn.length > 450 ? sn.slice(0, 450) : sn;
    }
    if (cur.trim()) parts.push(cur);
    try {
      const out = [];
      for (const q of parts) out.push((await translate(q.trim())).main);
      box.innerHTML = `<span class="bil-f">🇪🇸</span> ${esc(out.join(' '))}`;
    } catch { box.textContent = 'Sin conexión para traducir.'; }
    if (box.isConnected) relayoutKeep();
  }

  function hideWord() { const b = $('.rd-word'); if (b) b.hidden = true; }

  /* ================= Mis palabras ================= */
  const Words = {
    all: () => JSON.parse(localStorage.getItem('pagine.words') || '[]'),
    save: a => localStorage.setItem('pagine.words', JSON.stringify(a)),
    has: w => Words.all().some(x => x.w.toLowerCase() === w.toLowerCase()),
    toggle(item) {
      const a = Words.all(); const i = a.findIndex(x => x.w.toLowerCase() === item.w.toLowerCase());
      if (i >= 0) { a.splice(i, 1); Words.save(a); return false; }
      a.unshift(Object.assign(item, { t: Date.now() })); Words.save(a); return true;
    },
    remove(w) { Words.save(Words.all().filter(x => x.w.toLowerCase() !== w.toLowerCase())); },
    // Repaso tipo tarjetas: cada acierto sube de nivel y la palabra vuelve más tarde; un fallo la regresa al inicio.
    DAYS: [0, 1, 3, 7, 14, 30],
    due: () => Words.all().filter(x => (x.due || 0) <= Date.now()),
    grade(w, ok) {
      const a = Words.all(); const x = a.find(y => y.w.toLowerCase() === w.toLowerCase()); if (!x) return;
      x.lv = ok ? Math.min((x.lv || 0) + 1, Words.DAYS.length - 1) : 0;
      x.due = ok ? new Date(new Date().setHours(4, 0, 0, 0) + Words.DAYS[x.lv] * 864e5).getTime() : Date.now();
      x.seen = (x.seen || 0) + 1; if (ok) x.ok = (x.ok || 0) + 1;
      Words.save(a);
    },
  };

  function setProgress(id, p) {
    const all = progAll();
    if (p === null) delete all[id]; else all[id] = Object.assign(all[id] || {}, p, { t: Date.now() });
    localStorage.setItem('pagine.prog', JSON.stringify(all));
  }
  window.PagineReader = { open, close, bind, progress: progAll, setProgress, stats: { speed, streak, minutesToday, all: statsAll }, isOpen: () => !el().hidden, words: Words, say: sayWord,
    marks: Marks, markColors: MCOLORS,
    goal(v) { if (v !== undefined) { R.goal = v; saveR(); } return +(R.goal || 0); } };
})();
