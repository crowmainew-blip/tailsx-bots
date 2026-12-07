// ==UserScript==
// @name         TailsX เคลียร์จดหมาย
// @namespace    tailsx-mailclean
// @version      1.1
// @description  ไปตู้จดหมายในกิลด์ → กดรับทั้งหมด → ขายของที่ติ๊กว่าเป็นขยะที่ Linlin → วนจนตู้ว่าง (ของเดิมในกระเป๋า/ของไม่ได้ติ๊ก ไม่ขาย)
// @match        https://play.tailsxlab.com/*
// @grant        none
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_MailClean.user.js
// @downloadURL  https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_MailClean.user.js
// ==/UserScript==
(function __txMailClean() {
  // ===== TailsX 📬 เคลียร์จดหมาย: กดรับทั้งหมด → ขายของที่ติ๊กว่าเป็นขยะที่ Linlin → วนจนตู้ว่าง =====
  // ไม่ขาย: ของที่อยู่ในกระเป๋าก่อนกดเริ่ม · ของล็อก · กุญแจ (k_) · ของ Jil (ราคา ≤ 0) · HP Salve · ของที่ไม่ได้ติ๊ก
  const T = window.__12t;
  if (!(T?.net && T?.game?.char && T?.game?.world)) { setTimeout(__txMailClean, 1500); return; }
  if (window.__txMailCleanOn) return; window.__txMailCleanOn = 1;
  const G = () => T.game, IT = id => G().world.items?.[id];
  const sleep = ms => new Promise(r => setTimeout(r, ms)), rnd = (a, b) => a + Math.random() * (b - a);
  const vis = el => el && el.isConnected && el.offsetParent !== null;
  const waitFor = async (fn, ms, st = 200) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = fn(); if (v) return v; await sleep(st); } return null; };
  const key = (code, k) => { dispatchEvent(new KeyboardEvent('keydown', { code, key: k, bubbles: true })); setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', { code, key: k, bubbles: true })), 80); };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DEF_JUNK = ['w_wlf36', 'm_zin2', 'm_wod1', 'f_spp3', 'f_hpp3', 'm_fab11', 'm_spm3', 'm_crs4', 'm_spm5', 'm_crs3', 'm_spm1', 'm_crs5', 'm_orb6', 'm_bon2', 'w_pgn23', 'w_mol23', 'w_rab23', 'w_mol39'];
  const NEVER = id => /^k_/.test(id) || id === 'f_qhp1' || !((IT(id)?.price ?? 0) > 0);
  const LSK = 'tx.mailclean.junk';
  let JUNK;
  try { JUNK = new Set(JSON.parse(localStorage.getItem(LSK) || 'null') || DEF_JUNK); } catch (e) { JUNK = new Set(DEF_JUNK); }
  const saveJunk = () => { try { localStorage.setItem(LSK, JSON.stringify([...JUNK])); } catch (e) {} };
  const isJunk = id => JUNK.has(id) && !NEVER(id);
  const S = window.__txMail = { on: false, stop: false, log: [], claimed: 0, sold: 0, gil: 0, kept: {}, status: 'พร้อม', mail: null };
  const say = s => { S.status = s; S.log.push(new Date().toTimeString().slice(0, 8) + ' ' + s); S.log = S.log.slice(-30); document.title = '📬 ' + s; draw(); };
  const bag = () => G().char.bag || [], bagSize = () => 30 * (1 + (G().char.bagPages ?? 0));
  const free = () => { let n = 0; for (let i = 0; i < bagSize(); i++) if (!bag()[i]) n++; return n; };
  const meta = () => G().place?.map?.meta || {};
  const mailIcon = () => { const i = (meta().interactables || []).findIndex(n => n.fields?.mCommand === 'UseMailBox'); return i >= 0 ? 'icon:' + i : null; };
  const linlin = () => (meta().npcs || []).find(n => n.label === 'Linlin')?.name;
  const mapOpen = async () => { if (document.querySelector('.am-view')) return true; key('KeyM', 'm'); return !!(await waitFor(() => document.querySelector('.am-view'), 3000)); };
  const walkKey = async k => {
    if (!(await mapOpen())) return false;
    const pl = document.querySelector('.am-view'); pl.setPointerCapture = () => {};
    const el = document.createElement('i'); el.dataset.walk = k; pl.appendChild(el);
    const o = { bubbles: true, pointerId: 9080, button: 0, isPrimary: true, clientX: 1, clientY: 1 };
    try { el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o)); } finally { el.remove(); }
    await sleep(500); if (document.querySelector('.am-view')) key('KeyM', 'm'); return true;
  };
  const gui = c => vis(document.querySelector(c));
  const closeGuis = async () => { for (let a = 0; a < 5; a++) { const g = [...document.querySelectorAll('.shop-gui,.mail-gui,.storage-gui')].find(vis); if (!g) return true; const x = g.querySelector('.gclose'); if (x) x.click(); else key('Escape', 'Escape'); await sleep(900); } return true; };
  const openBy = async (walk, sel, label, talk) => {
    for (let a = 0; a < 3 && !S.stop; a++) {
      if (gui(sel)) return true;
      await closeGuis(); say('เดินไป' + label); await walkKey(walk);
      const t0 = Date.now();
      while (Date.now() - t0 < 25000 && !S.stop) {
        await sleep(400); if (gui(sel)) return true;
        if (talk) { const s = [...document.querySelectorAll('button.talk-skip,button.talk-next')].find(vis); if (s && !s.classList.contains('voted')) s.click(); }
      }
    }
    return gui(sel);
  };
  let PROTECT = new Set();
  const keptNow = () => { const k = {}; bag().forEach((b, i) => { if (b && !PROTECT.has(i) && !isJunk(b.id)) { const n = IT(b.id)?.name || b.id; k[n] = (k[n] || 0) + (b.n || 1); } }); return k; };
  async function claimAll() {
    const ic = mailIcon(); if (!ic) { say('แมพนี้ไม่มีตู้จดหมาย — ไปที่กิลด์ก่อน'); return -1; }
    if (!(await openBy(ic, '.mail-gui', 'ตู้จดหมาย'))) { say('เปิดตู้จดหมายไม่ได้'); return -1; }
    await sleep(3500);
    let r; try { r = await T.net.request({ t: 'mailClaimAll' }, ['mailClaimAll', 'error']); } catch (e) { say('กดรับทั้งหมดไม่ตอบ'); return -1; }
    if (r.t === 'error') { say('รับทั้งหมดไม่ได้: ' + (r.text || r.code)); return -1; }
    await sleep(1200); const n = (r.claimed || []).length; S.claimed += n;
    say(`กดรับทั้งหมด ได้ ${n} ฉบับ · กระเป๋าว่าง ${free()}`); return n;
  }
  async function sellJunk() {
    const slots = () => bag().map((b, i) => b && isJunk(b.id) && !b.locked && !PROTECT.has(i) && i < bagSize() ? i : -1).filter(i => i >= 0);
    if (!slots().length) return true;
    const ln = linlin(); if (!ln) { say('แมพนี้ไม่มี Linlin — ไปที่กิลด์ก่อน'); return false; }
    if (!(await openBy('npc:' + ln, '.shop-gui', 'หา Linlin', true))) { say('เปิดร้าน Linlin ไม่ได้'); return false; }
    await sleep(700); const gil0 = G().char.gil; let fails = 0;
    while (!S.stop && fails <= 3) {
      const l = slots(); if (!l.length) break;
      const s = l[0], it = bag()[s], bf = JSON.stringify(it);
      say(`ขายขยะ เหลือ ${l.length} ช่อง`);
      T.net.send({ t: 'shopSell', slot: s, n: it.n || 1 });
      let ok = await waitFor(() => JSON.stringify(bag()[s] ?? null) !== bf, 2500);
      if (!ok) { T.net.send({ t: 'shopSell', slot: s, n: it.n || 1, valuable: true }); ok = await waitFor(() => JSON.stringify(bag()[s] ?? null) !== bf, 2500); }
      if (ok) { S.sold += it.n || 1; fails = 0; } else fails++;
      await sleep(rnd(350, 800));
    }
    S.gil += Math.max(0, G().char.gil - gil0); await closeGuis(); return true;
  }
  async function run() {
    if (S.on) return;
    if (G().place?.kind === 'mission') { say('อยู่ในด่าน — ออกมาที่กิลด์ก่อน'); return; }
    Object.assign(S, { on: true, stop: false, claimed: 0, sold: 0, gil: 0, kept: {} });
    PROTECT = new Set(bag().map((b, i) => b ? i : -1).filter(i => i >= 0));
    try {
      if (!(await sellJunk())) return;
      for (let r = 0; r < 300 && !S.stop; r++) {
        if (free() < 3) { S.kept = keptNow(); say('กระเป๋าเต็มด้วยของที่ไม่ได้ติ๊กขาย → หยุด'); break; }
        const got = await claimAll(); if (got < 0) break;
        await closeGuis();
        if (!(await sellJunk())) break;
        if (got === 0) { S.kept = keptNow(); say(`เสร็จ ✅ รับ ${S.claimed} ฉบับ · ขาย ${S.sold} ชิ้น · ${S.gil.toLocaleString()} Gil`); break; }
      }
      if (S.stop) say('หยุดแล้ว');
    } catch (e) { say('พัง: ' + (e.message || e)); }
    finally { S.on = false; S.stop = false; draw(); }
  }
  S.run = run; // ให้ TailsX Hub สั่งเริ่มได้
  async function peekMail() {
    say('เปิดดูของในจดหมาย…');
    let r; try { r = await T.net.request({ t: 'mailList' }, ['mailList', 'error']); } catch (e) { r = null; }
    if (!r || r.t === 'error') {
      const ic = mailIcon(); if (!ic) { say('ไปที่กิลด์ก่อน (ต้องเปิดตู้จดหมาย)'); return; }
      if (!(await openBy(ic, '.mail-gui', 'ตู้จดหมาย'))) { say('เปิดตู้จดหมายไม่ได้'); return; }
      await sleep(3500);
      try { r = await T.net.request({ t: 'mailList' }, ['mailList', 'error']); } catch (e) { say('โหลดรายการจดหมายไม่ได้'); return; }
    }
    const cnt = {}; for (const m of r.mails || []) for (const i of m.items || []) cnt[i.id] = (cnt[i.id] || 0) + (i.n || 1);
    S.mail = { n: (r.mails || []).length, items: Object.entries(cnt).sort((a, b) => b[1] - a[1]) };
    say(`จดหมาย ${S.mail.n} ฉบับ (หน้าแรก) · ติ๊กของที่จะขาย`);
  }
  // ---------- หน้าต่าง ----------
  window.__txL = window.__txL || (() => { let w = document.getElementById('tx-bot-layer'); if (!w || !w.isConnected) { w = document.createElement('div'); w.id = 'tx-bot-layer'; w.className = 'gp-ring'; w.style.cssText = 'display:contents;pointer-events:auto'; document.body.appendChild(w); } return w; });
  const box = document.createElement('div'); box.id = 'tx-mailclean';
  box.style.cssText = 'position:fixed;right:8px;top:70px;z-index:2147483641;width:300px;max-height:78vh;overflow:auto;font:12px sans-serif;color:#e8eef7;background:rgba(18,22,32,.94);border:1px solid #3a4a66;border-radius:10px;padding:8px 10px;box-shadow:0 8px 24px #0008';
  for (const ev of ['pointerdown', 'mousedown', 'keydown', 'wheel']) box.addEventListener(ev, e => e.stopPropagation());
  let mini = false, tab = 'junk';
  const row = (id, n) => { const it = IT(id), nv = NEVER(id), ck = isJunk(id); return `<label style="display:flex;gap:6px;align-items:center;padding:2px 0;${nv ? 'opacity:.45' : ''}"><input type="checkbox" data-j="${esc(id)}" ${ck ? 'checked' : ''} ${nv ? 'disabled' : ''}><span style="flex:1">${esc(it?.name || id)}</span>${n != null ? `<span style="color:#8593a8">×${n}</span>` : ''}${nv ? '<span style="color:#ffb547">ห้ามขาย</span>' : ''}</label>`; };
  function draw() {
    if (!box.isConnected) window.__txL().appendChild(box);
    const B = (t, a, x = '') => `<button data-a="${a}" style="background:#1a2332;border:1px solid #2e3d55;color:#e8eef7;border-radius:7px;padding:3px 8px;cursor:pointer;${x}">${t}</button>`;
    let h = `<div style="display:flex;align-items:center;gap:6px"><b style="flex:1">📬 เคลียร์จดหมาย v1.1</b>${B(mini ? '▾' : '▴', 'mini')}</div>`;
    h += `<div style="margin:6px 0;color:#9fb3cc">${esc(S.status)}</div>`;
    if (!mini) {
      h += `<div style="display:flex;gap:6px;margin-bottom:6px">${S.on ? B('⏹ หยุด', 'stop', 'border-color:#7a2a38') : B('▶ เริ่ม (รับทั้งหมด + ขายขยะ)', 'go', 'background:linear-gradient(135deg,#3f7cf0,#7a5cf0);border:0;flex:1')}</div>`;
      if (S.claimed || S.sold) h += `<div style="color:#ffc861;margin-bottom:6px">รับ ${S.claimed} ฉบับ · ขาย ${S.sold} ชิ้น · +${S.gil.toLocaleString()} Gil</div>`;
      const kept = Object.entries(S.kept || {});
      if (kept.length) h += `<div style="margin-bottom:6px;color:#8ff0c3">เก็บไว้ (ไม่ได้ขาย): ${kept.map(([n, c]) => esc(n) + ' ×' + c).join(', ')}</div>`;
      h += `<div style="display:flex;gap:4px;margin-bottom:4px">${B('🗑 ขยะ (' + [...JUNK].filter(id => !NEVER(id)).length + ')', 'tjunk', tab === 'junk' ? 'border-color:#6aa8ff' : '')}${B('🎒 กระเป๋า', 'tbag', tab === 'bag' ? 'border-color:#6aa8ff' : '')}${B('✉ จดหมาย', 'tmail', tab === 'mail' ? 'border-color:#6aa8ff' : '')}</div>`;
      h += '<div style="color:#8593a8;font-size:11px;margin-bottom:3px">ติ๊ก = ขายทิ้ง · ของที่มีในกระเป๋าก่อนกดเริ่มจะไม่โดนขาย</div>';
      if (tab === 'junk') h += [...JUNK].map(id => row(id)).join('') || '<div style="color:#8593a8">ยังไม่มี — ไปติ๊กในแท็บ 🎒 หรือ ✉</div>';
      if (tab === 'bag') { const c = {}; for (const b of bag()) if (b) c[b.id] = (c[b.id] || 0) + (b.n || 1); h += Object.entries(c).map(([id, n]) => row(id, n)).join('') || '<div style="color:#8593a8">กระเป๋าว่าง</div>'; }
      if (tab === 'mail') h += S.mail ? (S.mail.items.map(([id, n]) => row(id, n)).join('') || '<div style="color:#8593a8">ไม่มีของในจดหมาย</div>') + `<div style="margin-top:4px">${B('↻ โหลดใหม่', 'peek')}</div>` : `<div>${B('เปิดดูของในจดหมาย', 'peek')}</div>`;
    }
    box.innerHTML = h;
  }
  box.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'mini') { mini = !mini; draw(); }
    else if (a === 'go') run();
    else if (a === 'stop') { S.stop = true; say('กำลังหยุด…'); }
    else if (a === 'tjunk' || a === 'tbag' || a === 'tmail') { tab = a.slice(1); draw(); if (tab === 'mail' && !S.mail && !S.on) peekMail(); }
    else if (a === 'peek' && !S.on) peekMail();
  });
  box.addEventListener('change', e => { const id = e.target.dataset?.j; if (!id) return; if (e.target.checked) JUNK.add(id); else JUNK.delete(id); saveJunk(); draw(); });
  draw();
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
