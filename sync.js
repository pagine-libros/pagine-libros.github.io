/* Pagine · copia de seguridad
   - Entrar con Google y guardar una copia en una carpeta oculta de la app en tu Google Drive
     (solo esta app la ve; no toca tus otros archivos).
   - Copia automática una vez al día y botón para hacerla a mano.
   - Restaurar al cambiar de teléfono.
   - Plan B: descargar o cargar la copia como archivo. */
(() => {
  'use strict';

  const CLIENT_ID = (window.PAGINE_CONFIG && window.PAGINE_CONFIG.googleClientId) || '';
  const SCOPES = 'openid email profile https://www.googleapis.com/auth/drive.appdata';
  const FILE = 'pagine-respaldo.json';
  const DAY = 20 * 3600e3; // "una vez al día" con un poco de margen
  const KEYS = ['pagine.settings', 'pagine.lib', 'pagine.prog', 'pagine.words', 'pagine.stats', 'pagine.reader', 'pagine.marks'];

  const st = () => JSON.parse(localStorage.getItem('pagine.sync') || '{}');
  const setSt = p => localStorage.setItem('pagine.sync', JSON.stringify(Object.assign(st(), p)));
  const tokenOk = () => { const t = JSON.parse(sessionStorage.getItem('pagine.gtok') || 'null'); return t && t.exp > Date.now() + 60e3 ? t.v : null; };

  /* ---------- Datos que se guardan ---------- */
  function snapshot() {
    const data = {};
    KEYS.forEach(k => { const v = localStorage.getItem(k); if (v != null) data[k] = JSON.parse(v); });
    if (data['pagine.settings']) { data['pagine.settings'] = Object.assign({}, data['pagine.settings']); delete data['pagine.settings'].lock; } // el PIN no viaja
    return { app: 'pagine', v: 1, saved: Date.now(), data };
  }
  function summary(snap) {
    const d = snap.data || {};
    const prog = Object.values(d['pagine.prog'] || {});
    return { books: prog.length, done: prog.filter(p => p.done).length, words: (d['pagine.words'] || []).length, lib: (d['pagine.lib'] || []).length };
  }
  function apply(snap) {
    if (!snap || snap.app !== 'pagine' || !snap.data) throw new Error('El archivo no es una copia de Pagine');
    const lock = JSON.parse(localStorage.getItem('pagine.settings') || '{}').lock;
    KEYS.forEach(k => {
      if (!(k in snap.data)) return;
      let v = snap.data[k];
      if (k === 'pagine.settings') v = Object.assign({}, v, { lock: lock || {} });
      localStorage.setItem(k, JSON.stringify(v));
    });
    localStorage.removeItem('pagine.themevars');
  }

  /* ---------- Google ---------- */
  let gsiReady = null;
  function loadGsi() {
    if (gsiReady) return gsiReady;
    gsiReady = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => res(); s.onerror = () => { gsiReady = null; rej(new Error('Sin conexión con Google')); };
      document.head.appendChild(s);
    });
    return gsiReady;
  }
  // Pide permiso a Google. Debe llamarse al tocar un botón (si no, el navegador bloquea la ventanita).
  async function getToken(interactive) {
    const ok = tokenOk(); if (ok) return ok;
    if (!CLIENT_ID) throw new Error('Falta configurar el inicio de sesión con Google');
    await loadGsi();
    return new Promise((res, rej) => {
      const client = google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID, scope: SCOPES,
        hint: st().email || undefined,
        callback: r => {
          if (r.error) return rej(new Error(r.error === 'access_denied' ? 'Cancelaste el permiso' : r.error));
          sessionStorage.setItem('pagine.gtok', JSON.stringify({ v: r.access_token, exp: Date.now() + (r.expires_in || 3600) * 1000 }));
          res(r.access_token);
        },
        error_callback: e => rej(new Error(e.type === 'popup_closed' ? 'Cerraste la ventana de Google' : 'No se pudo abrir Google')),
      });
      client.requestAccessToken({ prompt: interactive && !st().email ? 'consent' : '' });
    });
  }
  async function api(path, opts = {}, token) {
    const r = await fetch(path, Object.assign({}, opts, { headers: Object.assign({ Authorization: `Bearer ${token}` }, opts.headers || {}) }));
    if (r.status === 401) { sessionStorage.removeItem('pagine.gtok'); throw new Error('La sesión de Google venció'); }
    if (!r.ok) throw new Error(`Google respondió ${r.status}`);
    return r;
  }
  async function findFile(token) {
    const q = encodeURIComponent(`name='${FILE}'`);
    const r = await api(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime)&pageSize=1`, {}, token);
    return (await r.json()).files?.[0] || null;
  }

  async function signIn() {
    const token = await getToken(true);
    const me = await (await api('https://www.googleapis.com/oauth2/v3/userinfo', {}, token)).json();
    setSt({ email: me.email, name: me.name || me.email, pic: me.picture || '' });
    return { token, me };
  }
  function signOut() {
    const t = tokenOk();
    if (t && window.google?.accounts?.oauth2) google.accounts.oauth2.revoke(t, () => {});
    sessionStorage.removeItem('pagine.gtok');
    localStorage.removeItem('pagine.sync');
  }

  async function backupNow(interactive = true) {
    const token = interactive ? await getToken(true) : tokenOk();
    if (!token) throw new Error('Hace falta tocar para confirmar con Google');
    const body = JSON.stringify(snapshot());
    const f = await findFile(token);
    if (f) {
      await api(`https://www.googleapis.com/upload/drive/v3/files/${f.id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body }, token);
    } else {
      const meta = { name: FILE, parents: ['appDataFolder'], mimeType: 'application/json' };
      const fd = new FormData();
      fd.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
      fd.append('file', new Blob([body], { type: 'application/json' }));
      await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', { method: 'POST', body: fd }, token);
    }
    setSt({ last: Date.now() });
    return st().last;
  }

  async function cloudInfo() {
    const token = await getToken(true);
    const f = await findFile(token);
    if (!f) return null;
    const snap = await (await api(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`, {}, token)).json();
    return { snap, when: snap.saved || Date.parse(f.modifiedTime), sum: summary(snap) };
  }
  async function restoreFromCloud(info) { apply((info || await cloudInfo()).snap); setSt({ restored: Date.now() }); }

  /* ---------- Copia diaria ---------- */
  const due = () => !!st().email && Date.now() - (st().last || 0) > DAY;
  // Si Google ya dio permiso en esta sesión, la copia del día se hace sola; si no, la app muestra un aviso para tocar.
  async function autoBackup() {
    if (!due() || !tokenOk()) return false;
    try { await backupNow(false); return true; } catch { return false; }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) autoBackup(); });

  /* ---------- Archivo (plan B) ---------- */
  function downloadFile() {
    const blob = new Blob([JSON.stringify(snapshot(), null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `pagine-respaldo-${new Date().toLocaleDateString('sv')}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    setSt({ lastFile: Date.now() });
  }
  async function readFile(file) { const snap = JSON.parse(await file.text()); summary(snap); return { snap, when: snap.saved, sum: summary(snap) }; }

  window.PagineSync = {
    configured: () => !!CLIENT_ID, state: st, due, signIn, signOut, backupNow, autoBackup, cloudInfo, restoreFromCloud,
    downloadFile, readFile, applySnapshot: apply, summary: () => summary(snapshot()),
  };
})();
