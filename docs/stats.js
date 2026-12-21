// Umumiy qism: ilova (index.html) va admin panel (admin.html) ikkalasi ham ishlatadi.
// Hozircha ma'lumot brauzerda (localStorage) saqlanadi; server ulanganda shu funksiyalar
// serverdagi barcha foydalanuvchilar javoblari ustida ishlaydi.
window.Bio = (() => {
  const K = {user: 'bio_v1', admin: 'bio_admin_v1', demo: 'bio_demo_log_v1'};
  const load = (k, d) => { try { return Object.assign(d, JSON.parse(localStorage.getItem(k) || '{}')); } catch { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const loadArr = k => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };

  // Admin tahrirlari: {edits:{id:{...}}, video:{modul:[{t,url}]}}
  const admin = () => load(K.admin, {edits: {}, video: {}});
  const saveAdmin = a => put(K.admin, a);

  // Tahrirlarni testlarga qo'llash
  function apply(tests, a = admin()) {
    return tests.map(t => ({...t, ...(a.edits[t.id] || {}), asl: t}));
  }

  // Barcha javoblar jurnali: haqiqiy (shu qurilma) + sinov (demo) ma'lumoti
  function allLog() {
    const u = load(K.user, {log: []}).log.map(x => ({...x, u: x.u ?? 'men'}));
    return u.concat(loadArr(K.demo));
  }

  // Savollar tahlili (klassik test nazariyasi)
  const MIN = 30; // xulosa chiqarish uchun eng kam javoblar soni
  function analyze(tests, log = allLog()) {
    // har bir foydalanuvchining umumiy natijasi -> kuchli/kuchsiz guruhlar
    const users = {};
    for (const x of log) { const u = users[x.u] ??= {n: 0, ok: 0}; u.n++; if (x.ok) u.ok++; }
    const ranked = Object.entries(users).filter(([, v]) => v.n >= 10).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n);
    const cut = Math.max(1, Math.round(ranked.length * 0.27));
    const low = new Set(ranked.slice(0, cut).map(r => r[0])), high = new Set(ranked.slice(-cut).map(r => r[0]));
    const by = {};
    for (const x of log) {
      const s = by[x.id] ??= {n: 0, ok: 0, ms: 0, d: {A: 0, B: 0, C: 0, D: 0}, hi: {n: 0, ok: 0, d: {A: 0, B: 0, C: 0, D: 0}}, lo: {n: 0, ok: 0}};
      s.n++; if (x.ok) s.ok++; s.ms += Math.min(x.ms || 0, 300000); if (s.d[x.L] != null) s.d[x.L]++;
      if (high.has(String(x.u))) { s.hi.n++; if (x.ok) s.hi.ok++; s.hi.d[x.L]++; }
      if (low.has(String(x.u))) { s.lo.n++; if (x.ok) s.lo.ok++; }
    }
    const res = {};
    for (const t of tests) {
      const s = by[t.id];
      if (!s) { res[t.id] = {n: 0, flags: []}; continue; }
      const p = s.ok / s.n;
      const D = s.hi.n >= 5 && s.lo.n >= 5 ? s.hi.ok / s.hi.n - s.lo.ok / s.lo.n : null;
      const auto = s.n >= MIN ? (p >= 0.7 ? 1 : p >= 0.4 ? 2 : 3) : null;
      const flags = [];
      if (s.n >= MIN) {
        // kuchli o'quvchilar to'g'ri javobdan ko'ra boshqa variantni ko'proq tanlasa: kalit xato bo'lishi mumkin
        const hiTop = Object.entries(s.hi.d).sort((a, b) => b[1] - a[1])[0];
        if (s.hi.n >= 5 && hiTop[0] !== t.javob && hiTop[1] > s.hi.d[t.javob]) flags.push({k: 'kalit', t: `Kalitni tekshiring: kuchli oʻquvchilar koʻproq ${hiTop[0]} ni tanlaydi`, w: 3});
        if (D != null && D < 0) flags.push({k: 'manfiy', t: 'Kuchsiz oʻquvchilar kuchlilardan yaxshiroq yechadi', w: 3});
        else if (D != null && D < 0.1) flags.push({k: 'ajratmaydi', t: 'Bilganni bilmagandan ajratmaydi', w: 2});
        if (p > 0.95) flags.push({k: 'oson', t: 'Juda oson (deyarli hamma yechadi)', w: 1});
        if (p < 0.2) flags.push({k: 'qiyin', t: 'Juda qiyin yoki notoʻgʻri tuzilgan', w: 2});
        for (const L of 'ABCD') if (L !== t.javob && s.d[L] / s.n < 0.03) flags.push({k: 'bosh', t: `${L} variantni deyarli hech kim tanlamaydi`, w: 1});
        if (auto && auto !== t.qiyinlik) flags.push({k: 'daraja', t: `Qiyinlik oʻzgardi: ${LV[t.qiyinlik]} → ${LV[auto]}`, w: 0});
      }
      res[t.id] = {n: s.n, p, D, auto, ms: s.ms / s.n, d: s.d, hi: s.hi, flags, score: flags.reduce((a, f) => a + f.w, 0)};
    }
    return res;
  }
  const LV = {1: 'Oson', 2: 'Oʻrtacha', 3: 'Qiyin'};

  // Sinov ma'lumoti: 300 ta "virtual o'quvchi". Tizim qanday ishlashini ko'rsatish uchun;
  // ataylab bir nechta "yomon" savol qo'shiladi (kaliti xato, ajratmaydigan).
  function makeDemo(tests) {
    const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
    const ids = tests.map(t => t.id), item = {};
    for (const t of tests) {
      const others = 'ABCD'.split('').filter(L => L !== t.javob);
      item[t.id] = {b: (t.qiyinlik - 2) * 1.1 + gauss() * 0.7, a: 1 + rnd(), key: t.javob, lure: others[Math.floor(rnd() * 3)], dead: rnd() < 0.15 ? others[Math.floor(rnd() * 3)] : null};
    }
    const pickBad = n => Array.from({length: n}, () => ids[Math.floor(rnd() * ids.length)]);
    for (const id of pickBad(6)) item[id].trueKey = item[id].lure;  // kitobdagi kalit xato
    for (const id of pickBad(6)) item[id].a = 0.05;                 // ajratmaydigan savol
    const log = []; const t0 = Date.now() - 20 * 864e5;
    for (let u = 0; u < 300; u++) {
      const th = gauss();
      for (let k = 0; k < 80; k++) {
        const id = ids[Math.floor(rnd() * ids.length)], it = item[id], real = it.trueKey || it.key;
        const pc = 0.25 + 0.75 / (1 + Math.exp(-1.7 * it.a * (th - it.b)));
        let L;
        if (rnd() < pc) L = real;
        else { const opts = 'ABCD'.split('').filter(x => x !== real); const w = opts.map(x => x === it.lure ? 3 : x === it.dead ? 0.05 : 1); let r = rnd() * w.reduce((a, b) => a + b); L = opts.find((x, i) => (r -= w[i]) < 0) || opts[0]; }
        log.push({id, L, ok: L === it.key, ms: Math.round(15000 + rnd() * 60000 + it.b * 10000), at: t0 + k * 6e5, u: 'demo' + u});
      }
    }
    return log;
  }
  const setDemo = log => log ? put(K.demo, log) : localStorage.removeItem(K.demo);
  const hasDemo = () => loadArr(K.demo).length > 0;

  // ---- Server (Supabase). Telegram ichida ochilganda ishlaydi; boshqa joyda ilova brauzer rejimida qoladi.
  const API = 'https://jqztlfdwrqhcozjspdrd.supabase.co/functions/v1/api';
  const tg = () => window.Telegram?.WebApp;
  const remote = () => !!tg()?.initData;
  async function call(path, body = {}, ms = 15000) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
    try {
      const r = await fetch(API + path, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({...body, initData: tg()?.initData || ''}), signal: c.signal});
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error(d.error || r.status), {status: r.status});
      return d;
    } finally { clearTimeout(t); }
  }
  // Tahrirlar, videolar va avtomatik qiyinlik: serverdan, bo'lmasa oxirgi saqlangan nusxadan
  const CK = 'bio_content_v1';
  async function content() {
    if (!remote()) return null;
    try { const c = await call('/content', {}, 5000); put(CK, c); return c; }
    catch { try { return JSON.parse(localStorage.getItem(CK) || 'null'); } catch { return null; } }
  }
  // Javoblar navbati: internet uzilsa ham yo'qolmaydi, keyin yuboriladi
  const QK = 'bio_queue_v1'; let busy = false;
  function queue(a) { if (!remote()) return; const q = loadArr(QK); q.push(a); put(QK, q.slice(-2000)); flush(); }
  async function flush() {
    if (!remote() || busy) return;
    const q = loadArr(QK); if (!q.length) return;
    busy = true; const part = q.slice(0, 200);
    try { await call('/answer', {answers: part}); put(QK, loadArr(QK).slice(part.length)); } catch {}
    busy = false;
    if (loadArr(QK).length && loadArr(QK).length < q.length) flush();
  }
  addEventListener('online', flush);

  return {K, load, put, admin, saveAdmin, apply, analyze, allLog, makeDemo, setDemo, hasDemo, LV, MIN, remote, call, content, queue, flush};
})();
