// ==UserScript==
// @name         TailsX ตกปลา
// @namespace    tailsx-fishing
// @version      1.1
// @description  ยืนในวงจุดตกปลา → โยนเบ็ด → กดดึง → คุมเข็มในช่องเขียว → วนจนครบโควต้าวันนี้
// @match        https://play.tailsxlab.com/*
// @grant        none
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_Fishing.user.js
// @downloadURL  https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_Fishing.user.js
// ==/UserScript==
(function __txFish() {
  // ===== TailsX 🎣 ตกปลา: ยืนในจุดตกปลา → โยนเบ็ด → ปลากินเบ็ดกดดึง → คุมเข็มให้อยู่ช่องเขียว → วนจนครบโควต้าวันนี้ =====
  const T = window.__12t;
  if (!(T?.net && T?.game?.char && typeof T.fishing === 'function')) { setTimeout(__txFish, 1500); return; }
  if (window.__txFishOn) return; window.__txFishOn = 1;
  const F = () => T.fishing(), G = () => T.game;
  const sleep = ms => new Promise(r => setTimeout(r, ms)), rnd = (a, b) => a + Math.random() * (b - a);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const kd = d => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: 'KeyE', key: 'e', bubbles: true, cancelable: true }));
  const free = () => { const c = G().char, b = c.bag || [], n = 30 * (1 + (c.bagPages ?? 0)); let f = 0; for (let i = 0; i < n; i++) if (!b[i]) f++; return f; };
  const LS = 'tx.fish.on';
  const S = window.__txFish = { on: false, stop: false, caught: 0, lost: 0, got: {}, status: 'พร้อม — ไปยืนในวงจุดตกปลาแล้วกดเริ่ม' };
  const say = s => { S.status = s; if (S.on) document.title = '🎣 ' + s; draw(); };
  async function run() {
    if (S.on) return;
    Object.assign(S, { on: true, stop: false });
    try { localStorage.setItem(LS, '1'); } catch (e) {}
    try {
      while (!S.stop) {
        const f0 = F();
        if (f0.left === 0) { say('ตกครบโควต้าวันนี้แล้ว ✅'); break; }
        if (free() < 1) { say('กระเป๋าเต็ม → หยุด'); break; }
        if (G().me?.dead) { say('ตายอยู่ → รอ'); await sleep(3000); continue; }
        if (!f0.on || !f0.inSpot) { say('ไม่ได้ยืนในจุดตกปลา (วงบนพื้น) → รอ'); await sleep(2000); continue; }
        if (f0.state !== 'idle') { await sleep(400); continue; }
        const b = [...document.querySelectorAll('button.npcbtn')].find(x => x.offsetParent !== null && /ตกปลา|Fish/.test(x.innerText));
        if (!b) { await sleep(800); continue; }
        b.click();
        say(`โยนเบ็ด · ได้ ${S.caught} หลุด ${S.lost} · ตกได้อีก ${F().left ?? '?'} ตัว`);
        const t0 = Date.now();
        while (F().state !== 'bite' && F().state !== 'idle' && Date.now() - t0 < 60000 && !S.stop) await sleep(40);
        if (F().state !== 'bite') { await sleep(1000); continue; }
        await sleep(rnd(150, 320)); kd(true); setTimeout(() => kd(false), 70);
        const t1 = Date.now();
        while (F().state !== 'fight' && Date.now() - t1 < 5000) await sleep(25);
        // คุมเข็ม: กดค้าง = แรงตึงขึ้น · ปล่อย = แรงตึงลง → เลี้ยงไว้กลางช่องเขียว
        while (F().state === 'fight' && F().fight && !F().fight.result) {
          const f = F().fight, want = f.tension < (f.lo + f.hi) / 2;
          if (want !== f.holding) kd(want);
          await sleep(30);
        }
        kd(false);
        const res = F().fight?.result; await sleep(1800);
        if (res === 'land') { S.caught++; const c = F().lastCatch; if (c) { const n = G().world.items?.[c.item]?.name || c.item; S.got[n] = (S.got[n] || 0) + (c.n || 1); } }
        else S.lost++;
        say(`${res === 'land' ? 'ได้ปลา 🐟' : 'ปลาหลุด'} · ได้ ${S.caught} หลุด ${S.lost} · ตกได้อีก ${F().left ?? '?'} ตัว`);
        await sleep(rnd(700, 1500));
      }
      if (S.stop) say('หยุดแล้ว');
    } catch (e) { say('พัง: ' + (e.message || e)); }
    finally { kd(false); S.on = false; S.stop = false; try { localStorage.removeItem(LS); } catch (e) {} draw(); }
  }
  S.run = run; // ให้ TailsX Hub สั่งเริ่มได้
  // ---------- หน้าต่าง ----------
  window.__txL = window.__txL || (() => { let w = document.getElementById('tx-bot-layer'); if (!w || !w.isConnected) { w = document.createElement('div'); w.id = 'tx-bot-layer'; w.className = 'gp-ring'; w.style.cssText = 'display:contents;pointer-events:auto'; document.body.appendChild(w); } return w; });
  const box = document.createElement('div'); box.id = 'tx-fish';
  box.style.cssText = 'position:fixed;right:8px;top:70px;z-index:2147483641;width:270px;font:12px sans-serif;color:#e8eef7;background:rgba(18,22,32,.94);border:1px solid #3a4a66;border-radius:10px;padding:8px 10px;box-shadow:0 8px 24px #0008';
  for (const ev of ['pointerdown', 'mousedown', 'wheel']) box.addEventListener(ev, e => e.stopPropagation());
  let mini = false;
  function draw() {
    if (!box.isConnected) window.__txL().appendChild(box);
    const B = (t, a, x = '') => `<button data-a="${a}" style="background:#1a2332;border:1px solid #2e3d55;color:#e8eef7;border-radius:7px;padding:4px 9px;cursor:pointer;${x}">${t}</button>`;
    let h = `<div style="display:flex;align-items:center;gap:6px"><b style="flex:1">🎣 ตกปลา v1.1</b>${B(mini ? '▾' : '▴', 'mini')}</div><div style="margin:6px 0;color:#9fb3cc">${esc(S.status)}</div>`;
    if (!mini) {
      h += S.on ? B('⏹ หยุด', 'stop', 'width:100%;border-color:#7a2a38') : B('▶ เริ่มตกปลา', 'go', 'width:100%;background:linear-gradient(135deg,#3f7cf0,#7a5cf0);border:0');
      const g = Object.entries(S.got);
      if (S.caught || S.lost) h += `<div style="margin-top:6px;color:#ffc861">ได้ ${S.caught} · หลุด ${S.lost}</div>`;
      if (g.length) h += `<div style="margin-top:3px;color:#8ff0c3">${g.map(([n, c]) => esc(n) + ' ×' + c).join(' · ')}</div>`;
    }
    box.innerHTML = h;
  }
  box.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'mini') { mini = !mini; draw(); } else if (a === 'go') run(); else if (a === 'stop') { S.stop = true; say('กำลังหยุด…'); }
  });
  draw();
  // รีเฟรชหน้าแล้วตกต่อเอง ถ้ากำลังตกอยู่
  try { if (localStorage.getItem(LS) === '1') setTimeout(run, 4000); } catch (e) {}
})();
// ===================== 🎁 รับรางวัลรายวันเอง + 📊 รายงานรายได้ (ใช้ร่วมทุกบอท รันครั้งเดียวต่อหน้า) =====================
(function __txExtra() {
  if (window.__txExtraOn) return;
  const T12 = window.__12t;
  if (!(T12?.net && T12?.game?.char && T12?.game?.account)) { setTimeout(__txExtra, 2000); return; }
  window.__txExtraOn = 1;
  const G = () => T12.game, now = () => Date.now();
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const req = (m, types, ms = 6000) => Promise.race([T12.net.request(m, types), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  const msg = s => { try { T12.events?.emit?.('gameMessage', s); } catch (e) {} try { console.log('[TailsX]', s); } catch (e) {} };

  // ---------- 🎁 รับรางวัล: เช็คอินรายวัน + ออนไลน์สะสมเวลา (ไม่จ่ายอะไร แค่กดรับของฟรี) ----------
  const RW = window.__txRew = { log: [], last: null, at: 0 };
  const rlog = s => { RW.log.push(new Date().toTimeString().slice(0, 8) + ' ' + s); RW.log = RW.log.slice(-30); msg('🎁 ' + s); };
  async function claimRewards() {
    const pl = G()?.place; if (!pl?.ready || pl.kind === 'mission' || G()?.room) return;
    let d; try { d = await req({ t: 'dailyGet' }, ['daily']); } catch (e) { return; }
    RW.last = d; RW.at = now();
    // เช็คอินรายวัน — ถ้าวันนั้นมี Jil แต่เงื่อนไขรับ Jil ยังไม่ผ่าน (กดรับตอนนี้ = เสีย Jil วันนั้น) → ไม่กด ปล่อยให้คนกดเอง
    const ck = d?.checkin;
    if (ck?.enabled && ck.available) {
      const jil = ck.rewards?.[ck.next - 1]?.jil ?? 0;
      if (jil > 0 && ck.jilGate?.ok === false) { if (!RW.ckWarn) { RW.ckWarn = 1; rlog(`เช็คอินวันที่ ${ck.next} มี ${jil} Jil แต่ยังรับ Jil ไม่ได้ → ไม่กดให้ (กดเองถ้าจะยอมเสีย Jil)`); } }
      else { try { await req({ t: 'dailyClaim' }, ['dailyClaim', 'dailyErr', 'error'], 8000); rlog(`รับเช็คอินรายวัน วันที่ ${ck.next} แล้ว`); } catch (e) { rlog('รับเช็คอินไม่สำเร็จ: ' + (e.message || e)); } await sleep(1500); }
    }
    // ออนไลน์รับรางวัล — รับทีละขั้นตามลำดับ จนกว่าจะไม่มีขั้นที่พร้อม
    for (let i = 0; i < 6; i++) {
      let o = (RW.last || d)?.online;
      if (!(o?.enabled && !o.locked && o.available && o.next)) break;
      try { await req({ t: 'onlineClaim', tier: o.next }, ['onlineClaim', 'dailyErr', 'error'], 8000); rlog(`รับรางวัลออนไลน์ขั้นที่ ${o.next} แล้ว`); }
      catch (e) { rlog('รับรางวัลออนไลน์ไม่สำเร็จ: ' + (e.message || e)); break; }
      await sleep(1500);
      try { RW.last = await req({ t: 'dailyGet' }, ['daily']); } catch (e) { break; }
    }
  }
  setTimeout(() => claimRewards().catch(() => {}), 25000);
  setInterval(() => claimRewards().catch(() => {}), 5 * 60000);
  try { T12.events?.on?.('onlineReady', () => setTimeout(() => claimRewards().catch(() => {}), 4000)); } catch (e) {}

  // ---------- 📊 รายงานรายได้: Gil/ชม. · รอบ/ชม. · ของที่ได้ (แยกตามตัวละคร · อยู่รอดข้ามการรีโหลด) ----------
  const day = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const cname = () => G()?.char?.name || '?';
  const bagMap = () => { const m = {}; for (const b of (G()?.char?.bag || [])) if (b?.id) m[b.id] = (m[b.id] || 0) + (b.n || 1); return m; };
  const SK = () => 'tx.stat.' + cname();
  const DK = () => 'tx.statDay.' + cname();
  const load = (k, store) => { try { return JSON.parse(store.getItem(k) || 'null'); } catch (e) { return null; } };
  let S = null, curChar = null, inMis = false, lastBag = null, lastGil = null;
  const fresh = () => ({ t0: now(), gil0: G().char.gil ?? 0, runs: 0, deaths: 0, got: {} });
  function ensure() {
    if (curChar === cname() && S) return;
    curChar = cname(); S = load(SK(), sessionStorage) || fresh(); lastBag = bagMap(); lastGil = G().char.gil ?? 0;
  }
  function saveAll() {
    try { sessionStorage.setItem(SK(), JSON.stringify(S)); } catch (e) {}
  }
  function addDay(field, v, id) {
    try {
      const all = load(DK(), localStorage) || {}; const k = day(); const d = all[k] = all[k] || { gil: 0, runs: 0, deaths: 0, got: {} };
      if (field === 'got') d.got[id] = (d.got[id] || 0) + v; else d[field] += v;
      const keys = Object.keys(all).slice(-8); const keep = {}; for (const x of keys) keep[x] = all[x];
      localStorage.setItem(DK(), JSON.stringify(keep));
    } catch (e) {}
  }
  const iname = id => { const it = G()?.world?.items?.[id]; return (it && (it.name || it.name_en)) || id; };
  setInterval(() => {
    try {
      if (!G()?.char) return;
      ensure();
      const g = G(), gil = g.char.gil ?? 0;
      if (lastGil != null && gil !== lastGil) addDay('gil', gil - lastGil);
      lastGil = gil;
      const m = g.place?.kind === 'mission';
      if (m && !inMis) { S.runs++; addDay('runs', 1); }
      inMis = m;
      // ของที่ได้เพิ่ม (นับเฉพาะตอนจำนวนเพิ่ม · ตอนขาย/ฝาก/ใช้ ไม่หักออก)
      const bm = bagMap();
      if (lastBag) for (const [id, n] of Object.entries(bm)) { const inc = n - (lastBag[id] || 0); if (inc > 0 && !/^f_/.test(id)) { S.got[id] = (S.got[id] || 0) + inc; addDay('got', inc, id); } }
      lastBag = bm;
      const dead = m && (g.me?.hp ?? 1) <= 0;
      if (dead && !S.wasDead) { S.deaths++; addDay('deaths', 1); }
      S.wasDead = dead;
      saveAll(); draw();
    } catch (e) {}
  }, 2000);

  // ---------- หน้าต่างเล็ก (อยู่ในเลเยอร์ gp-ring → ไม่บังจอย) ----------
  window.__txL = window.__txL || (() => { let w = document.getElementById('tx-bot-layer'); if (!w || !w.isConnected) { w = document.createElement('div'); w.id = 'tx-bot-layer'; w.className = 'gp-ring'; w.style.cssText = 'display:contents;pointer-events:auto'; document.body.appendChild(w); } return w; });
  const box = document.createElement('div'); box.id = 'tx-stat';
  box.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:2147483640;font:11px sans-serif;color:#dde;background:rgba(16,18,28,.82);border:1px solid #445;border-radius:7px;padding:3px 7px;max-width:330px;cursor:pointer;user-select:none';
  box.addEventListener('pointerdown', e => e.stopPropagation());
  let open = false; box.onclick = e => { if (e.target?.dataset?.reset) { S = fresh(); lastBag = bagMap(); lastGil = G().char.gil ?? 0; saveAll(); draw(); return; } open = !open; draw(); };
  const fmt = n => { const a = Math.abs(n), s = n < 0 ? '-' : '+'; return s + (a >= 1e6 ? (a / 1e6).toFixed(2) + 'M' : a >= 1e3 ? Math.round(a / 1e3) + 'k' : a); };
  const per = (v, ms) => ms > 60000 ? v / (ms / 3600000) : 0;
  function draw() {
    if (!S) return;
    if (!box.isConnected || box.parentNode?.id !== 'tx-bot-layer') window.__txL().appendChild(box);
    const ms = now() - S.t0, gd = (G()?.char?.gil ?? 0) - S.gil0, hrs = (ms / 3600000);
    const top = Object.entries(S.got).sort((a, b) => b[1] - a[1]).slice(0, open ? 8 : 2).map(([id, n]) => `${iname(id)} ×${n}`).join(' · ');
    let html = `📊 ${hrs.toFixed(1)} ชม. · Gil ${fmt(gd)} (${fmt(Math.round(per(gd, ms)))}/ชม.) · รอบ ${S.runs}${ms > 60000 ? ` (${per(S.runs, ms).toFixed(1)}/ชม.)` : ''}${S.deaths ? ` · ตาย ${S.deaths}` : ''}${top ? '<br>🎒 ' + top : ''}`;
    if (open) {
      const all = load(DK(), localStorage) || {}; const ks = Object.keys(all).slice(-3).reverse();
      html += ks.map(k => { const d = all[k]; const t3 = Object.entries(d.got || {}).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id, n]) => `${iname(id)} ×${n}`).join(', '); return `<br><b>${k === day() ? 'วันนี้' : k}</b>: Gil ${fmt(d.gil)} · รอบ ${d.runs}${d.deaths ? ' · ตาย ' + d.deaths : ''}${t3 ? '<br>&nbsp;&nbsp;' + t3 : ''}`; }).join('');
      if (RW.log.length) html += '<br>🎁 ' + RW.log.slice(-2).join('<br>🎁 ');
      html += '<br><span data-reset="1" style="color:#e99;text-decoration:underline">เริ่มนับใหม่</span>';
    }
    box.innerHTML = html;
  }
})();
