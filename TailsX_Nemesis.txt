// ==UserScript==
// @name         TailsX เนเมซิส 3 ตัว (ตุ่น · แกะ · กิ้งก่า)
// @namespace    tailsx-nemesis
// @version      0.50
// @description  ลูกน้อง: รับคำเชิญ → เข้าห้อง → กดพร้อม → ในด่านเดินตามหัวตี้ทุกก้าว (แกะคอยกางปีกกันสถานะ) → จบด่านกดกลับกิลด์
// @match        https://play.tailsxlab.com/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_Nemesis.user.js
// @downloadURL  https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_Nemesis.user.js
// ==/UserScript==
(function __tnBoot() {
// รอเกมโหลด+ล็อกอินเสร็จก่อน (ตัวจัดการสคริปต์รันตอนหน้าเว็บเพิ่งโหลด ตอนนั้นยังไม่มี __12t → ระบบเก็บแร่/จอยห้อง/หลบเลเซอร์ไม่ติดตั้ง)
if (!(window.__12t?.net && window.__12t?.netHandlers?.act && window.__12t?.game?.char)) { setTimeout(__tnBoot, 1000); return; }
window.__txL=window.__txL||(()=>{let w=document.getElementById('tx-bot-layer');if(!w||!w.isConnected){w=document.createElement('div');w.id='tx-bot-layer';w.className='gp-ring';w.style.cssText='display:contents;pointer-events:auto';document.body.appendChild(w)}return w});
  'use strict';
  if (window.__tnBot) return; window.__tnBot = 1;

  // ---------- เครื่องมือพื้นฐาน ----------
  // ตัวจับเวลาผ่าน Worker: แท็บถูกซ่อน setTimeout จะโดนหน่วง → ใช้ hub เดียวกับบอทรวม (ถ้ามี) ไม่งั้นสร้างเอง
  const hub = (() => {
    if (window.__hub) return window.__hub;
    try {
      const h = { t: new Map(), id: 1 };
      h.run = () => { const n = performance.now(); if (n - (h.lastRun || 0) < 12) return; h.lastRun = n; for (const [k, v] of h.t) { if (n >= v.at) { if (v.every) v.at = n + v.every; else h.t.delete(k); try { v.fn(); } catch (e) {} } } };
      const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' })));
      w.onmessage = h.run; window.__hub = h; return h;
    } catch (e) { return null; }
  })();
  const sleep = ms => new Promise(r => { if (hub) hub.t.set(hub.id++, { fn: r, at: performance.now() + ms }); else setTimeout(r, ms); });
  const G = () => window.__12t?.game;
  const send = m => window.__12t?.net?.send(m);
  const vis = el => el && el.isConnected && !el.classList.contains('hidden') && el.offsetParent !== null && !el.disabled;
  const $ = s => [...document.querySelectorAll(s)].find(vis);
  const byText = texts => [...document.querySelectorAll('button, .gbtn, [role=button]')]
    .find(b => vis(b) && (texts.includes(b.innerText.trim()) || texts.includes(b.getAttribute('aria-label') || '')));
  const press = el => {
    if (!el) return false;
    const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, pointerId: 1, pointerType: 'mouse', button: 0 };
    for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'])
      el.dispatchEvent(new (t.startsWith('pointer') ? PointerEvent : MouseEvent)(t, o));
    return true;
  };
  const ls = (k, v) => { try { k = 'tn.' + k; if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));


  // ---------- ตัวละคร / ตำแหน่ง ----------
  const meA = () => { const m = G()?.me; return m?.controlled ?? m; };
  const iDead = () => { const m = G()?.me; return !!m && (m.dead || m.ghost || (m.hp != null && m.hp <= 0)); };
  const myPos = () => meA()?.root?.position ?? null;
  const keyW = down => document.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: 'KeyW', key: 'w', keyCode: 87, which: 87, bubbles: true }));
  const key = (code, k) => { dispatchEvent(new KeyboardEvent('keydown', { code, key: k, bubbles: true })); setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', { code, key: k, bubbles: true })), 80); };
  const players = () => { const A = G()?.actors; const arr = A instanceof Map ? [...A.values()] : Object.values(A || {}); return arr.filter(a => a && a.kind === 'player' && a.id !== G()?.me?.id && a.root?.position); };
  const norm = s => (s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  // หัวตี้: ชื่อที่ตั้งไว้ · ถ้าไม่ได้ตั้งชื่อ → ผู้เล่นที่ใกล้สุด (ในด่านมีแต่คนในตี้)
  function leaderA() {
    const ps = players(); if (!ps.length) return null;
    // แกะ: มีเพื่อนเลือดน้อยอยู่ไกลเกินระยะฮีล → วิ่งไปหาเพื่อนคนนั้นก่อน แล้วค่อยกลับไปตามคนเดิม
    if (fw.chase && Date.now() < fw.chase.until) { const c = ps.find(a => a.id === fw.chase.id && !(a.dead || a.ghost || a.hp <= 0)); if (c) return c; }
    const n = norm(cfg.leader);
    if (n) { const L = ps.find(a => norm(a.name) === n) || ps.find(a => norm(a.name).includes(n)); if (L) { fw.sub = false; return L; } }
    // ไม่ได้ตั้งชื่อ หรือหัวตี้หลุด → ตามคนที่ใกล้สุดไปก่อน (เจอหัวตี้เมื่อไหร่กลับไปตามหัวตี้)
    fw.sub = !!n;
    // ล็อกคนเดิมไว้ทั้งด่าน ไม่สลับไปมาตามคนที่ใกล้สุด (ไม่งั้นมีคนยืนใกล้ก็ไม่ยอมเดินตามตี้)
    const lk = fw.lockId != null && ps.find(a => a.id === fw.lockId); if (lk) return lk;
    const p = myPos(); if (!p) return ps[0];
    const L = ps.sort((a, b) => a.root.position.distanceTo(p) - b.root.position.distanceTo(p))[0];
    fw.lockId = L.id; return L;
  }

  // ---------- เช็กทางเดิน (linecast ของแมพ) + A* ----------
  let V1, V2;
  function seg(x1, z1, x2, z2) {
    const map = G()?.place?.map, p = myPos(); if (!map?.linecast || !p) return true;
    if (!V1) { V1 = p.clone(); V2 = p.clone(); }
    for (const h of [0.4, 1.1]) { V1.set(x1, p.y + h, z1); V2.set(x2, p.y + h, z2); try { if (map.linecast(V1, V2)) return false; } catch (e) {} }
    return true;
  }
  function wide(x1, z1, x2, z2, r = 0.3) {
    if (!seg(x1, z1, x2, z2)) return false;
    const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz) || 1, px = -dz / l * r, pz = dx / l * r;
    return seg(x1 + px, z1 + pz, x2 + px, z2 + pz) && seg(x1 - px, z1 - pz, x2 - px, z2 - pz);
  }
  function plan(sx, sz, tx, tz, goalR, step = 0.5, maxN = 12000, W = 1) {
    const k = (i, j) => i + ',' + j, toW = (i, j) => [sx + i * step, sz + j * step];
    const h = (i, j) => { const [x, z] = toW(i, j); return Math.hypot(tx - x, tz - z); };
    const open = [[h(0, 0), 0, 0, 0]], gs = new Map([[k(0, 0), 0]]), from = new Map(), closed = new Set();
    const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    let n = 0;
    while (open.length && n++ < maxN) {
      let bi = 0; for (let q = 1; q < open.length; q++) if (open[q][0] < open[bi][0]) bi = q;
      const [, gc, i, j] = open.splice(bi, 1)[0], ck = k(i, j);
      if (closed.has(ck)) continue; closed.add(ck);
      const [x, z] = toW(i, j);
      if (Math.hypot(tx - x, tz - z) < goalR) { const path = [[x, z]]; let c = ck; while (from.has(c)) { c = from.get(c); const [a, b] = c.split(',').map(Number); path.unshift(toW(a, b)); } return path; }
      for (const [di, dj] of D) {
        const ni = i + di, nj = j + dj, nk = k(ni, nj); if (closed.has(nk)) continue;
        const [nx, nz] = toW(ni, nj); if (!wide(x, z, nx, nz)) continue;
        const ng = gc + Math.hypot(di, dj) * step;
        if (ng < (gs.get(nk) ?? 1e9)) { gs.set(nk, ng); from.set(nk, ck); open.push([ng + W * h(ni, nj), ng, ni, nj]); }
      }
    }
    return null;
  }

  // ---------- เดินตามหัวตี้ทุกก้าว ----------
  // จดรอยเท้าหัวตี้ทุก 0.1 วิ แล้วเดินตามรอยเท้านั้น (ทางที่หัวตี้เดินผ่านได้ = เราผ่านได้ ไม่ชนกำแพง)
  const NEAR = 1.6, FAR_TP = 25;
  const KEEP = { in: 2, out: 3.5 }; // ยืนห่างหัวตี้ ~2m (เกิน 3.5m ค่อยเดินตามใหม่)
  const fw = { trail: [], scene: '', lid: null, walking: false, path: null, pathAt: 0, lastMove: Date.now(), last: null };
  setInterval(() => {
    try {
      const g = G(); if (!cfg.on || g?.place?.kind !== 'mission') { fw.trail = []; return; }
      const sc = g.place.map?.meta?.scene || '';
      const L = leaderA(); if (!L) return;
      if (sc !== fw.scene || L.id !== fw.lid) { fw.scene = sc; fw.lid = L.id; fw.trail = []; }
      const q = L.root.position, t = fw.trail, e = t[t.length - 1];
      if (e && Math.hypot(q.x - e[0], q.z - e[1]) > FAR_TP) t.length = 0; // หัวตี้วาร์ป → ล้างรอย
      if (!e || Math.hypot(q.x - e[0], q.z - e[1]) > 0.35) t.push([q.x, q.z]);
      if (t.length > 400) t.splice(0, t.length - 400);
    } catch (e) {}
  }, 100);
  // เดินด้วย WASD 8 ทิศ เทียบกับกล้อง → ไม่ต้องหมุนกล้องเลย (กล้องนิ่ง)
  const MV = { keys: new Set(), oct: null, hyst: 0.5, noMove: {} };
  const OCT = [['KeyW'], ['KeyW', 'KeyA'], ['KeyA'], ['KeyS', 'KeyA'], ['KeyS'], ['KeyS', 'KeyD'], ['KeyD'], ['KeyW', 'KeyD']]; // ทีละ +45° (ทวนเข็ม = A)
  const kev = (c, d) => document.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, key: c.slice(3).toLowerCase(), bubbles: true }));
  function holdKeys(list) {
    const want = new Set(list);
    for (const c of MV.keys) if (!want.has(c)) kev(c, false);
    for (const c of want) if (!MV.keys.has(c)) kev(c, true);
    MV.keys = want;
  }
  function stopWalk() { if (fw.walking || MV.keys.size) { holdKeys([]); MV.oct = null; fw.walking = false; } }
  function steer(x, z) {
    if (window.__tn?.over?.steer) return window.__tn.over.steer(x, z);
    const p = myPos(); if (!p) return;
    const now = Date.now();
    // ติดกำแพง (กดเดินแต่ไม่ขยับ) → ไถเลียบกำแพง สลับซ้าย/ขวา
    if (!fw.walking || !MV.lp || Math.hypot(p.x - MV.lp[0], p.z - MV.lp[1]) > 0.15) { MV.lp = [p.x, p.z]; MV.lpt = now; }
    else if (fw.walking && now - MV.lpt > 600) { MV.sl = -(MV.sl || -1); MV.slide = { until: now + 450, ang: MV.sl * 1.2 }; MV.lpt = now; st.slides = (st.slides || 0) + 1; }
    const yaw = window.__12t?.cam?.yaw ?? 0;
    let rel = Math.atan2(x - p.x, z - p.z) - yaw;
    if (MV.slide && now < MV.slide.until) rel += MV.slide.ang;
    rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    // 8 ทิศ + สลับปุ่ม 2 ทิศข้างเคียงตามสัดส่วน → เฉลี่ยแล้วเดินตรงทิศจริง ไม่เฉียงไปชนกำแพง
    const Q = Math.PI / 4, pos = rel / Q, k0 = Math.floor(pos), f = pos - k0;
    let k;
    if (f < 0.12) k = k0; else if (f > 0.88) k = k0 + 1;
    else { MV.acc = (MV.acc || 0) + f; if (MV.acc >= 1) { MV.acc -= 1; k = k0 + 1; } else k = k0; }
    MV.oct = ((k % 8) + 8) % 8;
    holdKeys(OCT[MV.oct]); fw.walking = true;
  }
  // เรียกทุก ~100ms ตอนอยู่ในด่าน
  // โหมดยืนอยู่กับที่: ยืนรอตรงที่กดเลือกไว้ (โดนหลบ/วิ่งไปชุบเพื่อนแล้วเดินกลับจุดเดิมเอง) · ยังฮีล/บัฟ/ชุบตามปกติ
  function stayTick() {
    const p = myPos(); if (!p) return;
    if (!fw.anchor || fw.anchor.sc !== G()?.place?.map?.meta?.scene) fw.anchor = { x: p.x, z: p.z, sc: G()?.place?.map?.meta?.scene };
    const a = fw.anchor, d = Math.hypot(a.x - p.x, a.z - p.z);
    if (d <= 1.2) { fw.br = 'stay'; stopWalk(); return say('🧍 ยืนรออยู่กับที่'); }
    fw.br = 'stayBack';
    if (wide(p.x, p.z, a.x, a.z)) { steer(a.x, a.z); return say(`🧍 เดินกลับจุดยืน ${d.toFixed(1)}m`); }
    const P = plan(p.x, p.z, a.x, a.z, 1.0);
    if (P && P.length) { steer(P[0][0], P[0][1]); return say(`🧍 หาทางกลับจุดยืน ${d.toFixed(1)}m`); }
    stopWalk(); fw.anchor = { x: p.x, z: p.z, sc: a.sc }; say('🧍 กลับจุดเดิมไม่ได้ → ยืนตรงนี้แทน');
  }
  function followTick() {
    if (cfg.mode === 'stay') return stayTick();
    const L = leaderA(), p = myPos();
    if (!L || !p) { stopWalk(); return say(cfg.leader ? `หา ${cfg.leader} ไม่เจอในด่านนี้` : 'ไม่เจอเพื่อนในด่าน'); }
    const lq = L.root.position, d = Math.hypot(lq.x - p.x, lq.z - p.z);
    const nm = L.name + (fw.sub ? ' (แทนหัวตี้)' : '');
    if (fw.hold && d < KEEP.out) { fw.br = 'hold'; stopWalk(); return say(`ยืนห่าง ${nm} ${d.toFixed(1)}m`); }
    fw.hold = false;
    if (d < KEEP.in && seg(p.x, p.z, lq.x, lq.z)) { fw.br = 'hold'; fw.hold = true; stopWalk(); fw.path = null; return say(`ยืนห่าง ${nm} ${d.toFixed(1)}m`); }
    // ติดอยู่กับที่นานเกิน → ใช้ A* หาทางใหม่
    if (fw.last && Math.hypot(p.x - fw.last[0], p.z - fw.last[1]) > 0.2) { fw.last = [p.x, p.z]; fw.lastMove = Date.now(); }
    else if (!fw.last) fw.last = [p.x, p.z];
    const stuck = fw.walking && Date.now() - fw.lastMove > 1200;
    // 1) เดินตรงได้ → เดินหาหัวตี้เลย
    if (!stuck && wide(p.x, p.z, lq.x, lq.z)) { fw.br = 'direct'; fw.path = null; steer(lq.x, lq.z); return say(`ตาม ${nm} ${d.toFixed(1)}m`); }
    // 2) เดินตามรอยเท้า: ข้ามไปจุดไกลสุดที่มองเห็น
    const t = fw.trail;
    while (t.length && Math.hypot(t[0][0] - p.x, t[0][1] - p.z) < 0.6) t.shift();
    if (!stuck && t.length) {
      let pick = -1;
      for (let i = t.length - 1; i >= 0 && i >= t.length - 120; i--) if (wide(p.x, p.z, t[i][0], t[i][1])) { pick = i; break; }
      if (pick >= 0) { fw.br = 'trail'; t.splice(0, pick); steer(t[0][0], t[0][1]); return say(`ตามรอย ${nm} ${d.toFixed(1)}m`); }
    }
    // 3) A* ไปหาหัวตี้ (คิดใหม่ทุก 0.8 วิ เพราะหัวตี้ขยับตลอด)
    const far = d > 15;
    if (!fw.path || Date.now() - fw.pathAt > (far ? 2500 : 800) || stuck) {
      // ใกล้: ละเอียด · ไกล: ก้าวใหญ่ + เร่งค้นหา (ตามไม่ทันก็ยังหาทางไปได้)
      fw.path = far ? (plan(p.x, p.z, lq.x, lq.z, 3, 1.0, 25000, 2) || plan(p.x, p.z, lq.x, lq.z, 4, 1.5, 25000, 3)) : plan(p.x, p.z, lq.x, lq.z, KEEP.in);
      fw.pathAt = Date.now(); fw.lastMove = Date.now();
      if (!fw.path) {
        // หาทางไม่เจอ → อย่ายืนเฉย: เดินไปจุดรอยเท้าที่ใกล้สุด ไม่มีรอยก็พุ่งไปหาหัวตี้ตรงๆ
        const tt = fw.trail; let best = null, bd = 1e9;
        for (const q of tt) { const dd = Math.hypot(q[0] - p.x, q[1] - p.z); if (dd < bd) { bd = dd; best = q; } }
        fw.path = [best && bd > 0.6 ? [best[0], best[1]] : [lq.x, lq.z]]; // ทางชั่วคราว ใช้จนถึงรอบหาทางถัดไป
        fw.pathAt = Date.now() - (far ? 1500 : 400);
        steer(fw.path[0][0], fw.path[0][1]);
        return say(`หาทางไป ${L.name} ไม่เจอ → เดินตามรอย ${d.toFixed(1)}m`);
      }
    }
    const P = fw.path;
    while (P.length > 1 && Math.hypot(P[0][0] - p.x, P[0][1] - p.z) < 0.4) P.shift();
    for (let j = Math.min(P.length - 1, 8); j > 0; j--) if (wide(p.x, p.z, P[j][0], P[j][1])) { P.splice(0, j); break; }
    fw.br = 'astar'; steer(P[0][0], P[0][1]); say(`หาทางไป ${nm} ${d.toFixed(1)}m`);
  }

  // ---------- กดสกิลจากแถบคำสั่ง ----------
  const slotOf = c => [...document.querySelectorAll('.cmdbar .cmdslot[data-cmd]')].find(e => e.dataset.cmd === c);
  const cdOf = el => parseFloat((el?.querySelector('.cd')?.textContent || '').trim()) || 0;
  let pid = 7600;
  // แกะ: ช่วงเลเซอร์บอสไล่ → ห้ามร่ายอะไรเลยนอกจาก Quick Heal (บัฟ/ชุบ/ฮีลอื่นต้องหยุดยืน = ตาย)
  const rayRun = () => { const R = window.__tn?.NM?.ray, rt = R?.at ? Date.now() - R.at : 1e9; return rt > 2500 && rt < 14000 && (rt < 12000 || Date.now() - (R.boltAt || 0) < 1500); };
  async function cast(code) {
    if (G()?.char?.cls === 'sheep' && rayRun() && !/^shp_quickHeal/.test(code || '')) return false;
    let el = slotOf(code);
    for (let i = 0; !el && i < 3; i++) { key('Tab', 'Tab'); await sleep(250); el = slotOf(code); } // สลับหน้าแถบสกิล
    if (!el || cdOf(el) > 0) return false;
    const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, pointerId: ++pid, pointerType: 'mouse', button: 0, isPrimary: true };
    for (const t of ['pointerdown', 'pointerup', 'click']) el.dispatchEvent(new (t.startsWith('pointer') ? PointerEvent : MouseEvent)(t, o));
    const t0 = Date.now(); while (Date.now() - t0 < 1500) { await sleep(120); if (cdOf(slotOf(code)) > 0) return true; }
    return false;
  }

  // ---------- แกะ: กางปีกหมู่ (All Feather → Wing กันสถานะ) ----------
  // ชื่อสถานะของปีกยังไม่รู้แน่ → ครั้งแรกที่ร่ายติด จดสถานะที่เพิ่มขึ้นมาไว้ แล้วใช้เช็กว่าปีกหมดหรือยัง
  const WING = ['shp_allFeather2', 'shp_allFeather1'];
  const wingSt = { key: ls('wingKey') || 'wing', at: 0, retryAt: 0 };
  const hasSt = k => { const s = meA()?.statuses?.[k]; return !!s; };
  async function wingTick() {
    if (!cfg.on || !cfg.wing || G()?.char?.cls !== 'sheep' || G()?.place?.kind !== 'mission') return false;
    const ws = G()?.world?.skills || {}, cmds = G()?.char?.commands || [];
    const code = WING.find(c => (ws[c]?.tree || []).some(t => cmds.includes(t))) || WING[0]; // ใช้ตัวที่อยู่บนแถบคำสั่ง
    if (Date.now() < wingSt.retryAt) return false;
    // ปีกหมู่ระยะ 12m: ร่ายเมื่อตัวเองไม่มีปีก หรือเพื่อนที่อยู่ใกล้ไม่มีปีก (ไม่นับคนติดอิมมูน)
    const pp = myPos(), near = pp ? players().filter(a => !(a.dead || a.hp <= 0) && a.root.position.distanceTo(pp) < 11 && !(a.statuses || {}).immunity) : [];
    const need = !hasSt(wingSt.key) || near.some(a => !(a.statuses || {})[wingSt.key]);
    if (!need || Date.now() - wingSt.at < 4000) return false;
    if (meA()?.statuses?.immunity) return false; // ติดอิมมูน = รับบัฟไม่ได้ ร่ายปีกเสีย MP เปล่า
    const mp = G()?.char?.mp ?? 0; if (mp < 30) return false;
    const before = new Set(Object.keys(meA()?.statuses || {}));
    const was = fw.walking; stopWalk();
    const ok = await cast(code);
    if (!ok) wingSt.retryAt = Date.now() + 3000; // ร่ายไม่ติด (คูลดาวน์/หาปุ่มไม่เจอ) → ลองใหม่ใน 3 วิ ไม่กด Tab รัว
    if (ok) {
      wingSt.at = Date.now(); st.wings++;
      await sleep(500);
      if (!wingSt.key) { const add = Object.keys(meA()?.statuses || {}).filter(k => !before.has(k)); const k = add.find(x => /wing|feather/i.test(x)) || add[0]; if (k) { wingSt.key = k; ls('wingKey', k); } }
      say('กางปีกแล้ว' + (wingSt.key ? ` (${wingSt.key})` : ''));
    }
    return ok || was;
  }

  const cfg = { on: ls('on') === '1', leader: ls('leader') || '', wing: ls('wing') !== '0', pots: ls('pots') !== '0', revive: ls('revive') !== '0', buff: ls('buff') !== '0', heal: ls('heal') !== '0', dodge: ls('dodge') !== '0', ret: ls('ret') || 'guild', mode: ls('mode') || 'follow', lobby: ls('lobby') || 'join', host: ls('host') || '', team: ls('team') || '', mis: ls('mis') || '947', mates: ls('mates') || '', kickWait: +(ls('kickWait') || 10), atk: ls('atk') !== '0', pacify: ls('pacify') !== '0' };
  const st = { status: 'หยุดอยู่', runs: 0, accepts: 0, wings: 0, uses: {} };
  const say = s => { st.status = s; };


  // ---------- แกะ: Bless + Illuminate ตัวเองและเพื่อน (เติมทันทีที่หมด) ----------
  // เล็งเพื่อนด้วย allyTarget ของเกม (คำสั่งร่ายส่ง target = allyTarget) · เพื่อนไกลเกิน/ติดอิมมูน (รับบัฟไม่ได้) → ข้าม
  let BUFF_R = 20;
  const BUFFS = [['bless', ['shp_bless4', 'shp_bless3', 'shp_bless2', 'shp_bless1']], ['illuminate', ['shp_illuminate4', 'shp_illuminate3', 'shp_illuminate2', 'shp_illuminate1']]];
  const bfSt = { retry: {} };
  async function buffTick() {
    const g = G(); if (!cfg.on || !cfg.buff || g?.char?.cls !== 'sheep' || g?.place?.kind !== 'mission') return false;
    const p = myPos(); if (!p || (g.char.mp ?? 0) < 40) return false;
    const ws = g.world?.skills || {}, cmds = g.char.commands || [];
    const onBar = c => (ws[c]?.tree || []).some(t => cmds.includes(t));
    const mates = players().filter(a => !(a.dead || a.ghost || a.hp <= 0) && a.root.position.distanceTo(p) < BUFF_R);
    const targets = [g.me, ...mates];
    for (const [stk, codes] of BUFFS) {
      const code = codes.find(onBar); if (!code) continue;
      const el = slotOf(code); if (el && cdOf(el) > 0) continue;
      const tgt = targets.find(a => { const s = a.statuses || {}; return !s[stk] && !s.immunity && Date.now() > (bfSt.retry[a.id + stk] || 0); });
      if (!tgt) continue;
      const was = fw.walking; stopWalk();
      try { g.allyTarget = tgt; } catch (e) {}
      const ok = await cast(code);
      try { g.allyTarget = g.me; } catch (e) {}
      if (!ok) bfSt.retry[tgt.id + stk] = Date.now() + 3000;
      else { bfSt.retry[tgt.id + stk] = Date.now() + 1500; st.buffs = (st.buffs || 0) + 1; say(`${ws[code]?.name || code} → ${tgt === g.me ? 'ตัวเอง' : tgt.name}`); }
      return ok || was;
    }
    return false;
  }

  // ---------- แกะ: ฮีล (วัดจริงในเกม: Heal ~510 คูล 7 วิ · Quick Heal ~140 รอบตัว คูลสั้น · All Heal ~300 ทั้งตี้ทั่วแมพ คูล 26 วิ) ----------
  // เพื่อนเลือดน้อย: อยู่ใกล้มาก → Quick Heal · อยู่ในระยะเล็ง → Heal เดี่ยว · อยู่ไกล → All Heal
  // ตัวเอง: เลือดน้อย → Quick Heal/Heal ใส่ตัวเอง · เลือดหรือ MP วิกฤต → Revert (เต็มทั้ง HP/MP)
  const HL = { quickR: 5, healR: 18, low: 0.70, urgent: 0.40, revertMp: 70, rvSelf: 0.35, rvMp: 0.15, rvMpAbs: 100, top: 0.9, topMp: 0.5, ahMin: 1 }; // ปรับสดได้ผ่าน window.__tn.HL
  const SK = (...c) => { const g = G(), ws = g?.world?.skills || {}, cmds = g?.char?.commands || []; return c.find(x => (ws[x]?.tree || []).some(t => cmds.includes(t))); };
  const skReady = c => { const el = c && slotOf(c); return c && (!el || cdOf(el) <= 0); };
  async function castOn(code, tgt) {
    const g = G(); try { g.allyTarget = tgt; } catch (e) {}
    const ok = await cast(code);
    try { g.allyTarget = g.me; } catch (e) {}
    return ok;
  }
  const RCD = {};
  // MP เหลือ ≤100 → Revert ใส่ตัวเองก่อนทำอย่างอื่นทั้งหมด (ยกเว้นช่วงเลเซอร์ไล่ ที่ใช้ได้แค่ Quick Heal)
  const RVS = { at: 0, n: 0, why: '' };
  async function revertTick() {
    const g = G(); if (!cfg.on || g?.char?.cls !== 'sheep' || g?.place?.kind !== 'mission' || iDead()) return false;
    const cb = g.me?.combat || g.char; if (!cb || !(cb.hp > 0)) return false;
    const mp = cb.mp ?? g.char.mp ?? 0, mmp = cb.mmp || g.char.mmp || 1, sp = cb.sp ?? g.char.sp ?? 0;
    if (!(mp <= HL.rvMpAbs || mp / mmp < HL.rvMp)) return false;
    if (rayRun()) return false;
    const RV = SK('shp_revert1'), RP = SK('sup_replenishment'), now = Date.now();
    if (RV && mp >= 50 && now >= (RCD[RV] || 0) && skReady(RV)) {
      stopWalk();
      const ok = await castOn(RV, g.me);
      if (ok) { RVS.n++; st.reverts = (st.reverts || 0) + 1; potMsg = `💙 Revert ตัวเอง (MP ${mp})`; return true; }
      RCD[RV] = Date.now() + 6000; RVS.why = `Revert กดไม่ติด (SP ${sp})`;
    } else RVS.why = !RV ? 'ไม่มี Revert บนแถบสกิล'   : mp < 50 ? `MP ไม่พอ (${mp}/50)` : 'Revert ติดคูล';
    if (RP && now >= (RCD[RP] || 0) && skReady(RP)) {
      stopWalk();
      const ok = await castOn(RP, g.me);
      if (ok) { potMsg = `💙 Replenishment ตัวเอง (MP ${mp}) · ${RVS.why}`; return true; }
      RCD[RP] = Date.now() + 4000;
    }
    return false;
  }
  async function healTick() {
    const g = G(); if (!cfg.on || !cfg.heal || g?.char?.cls !== 'sheep' || g?.place?.kind !== 'mission') return false;
    const cb = g.me?.combat || g.char; if (!cb || !(cb.hp > 0)) return false;
    const p = myPos(); if (!p) return false;
    const myR = cb.hp / (cb.mhp || 1), myM = (cb.mp ?? g.char.mp ?? 0) / (cb.mmp || g.char.mmp || 1);
    const HEAL = SK('shp_heal4', 'shp_heal3', 'shp_heal2', 'shp_heal1'), QH = SK('shp_quickHeal2', 'shp_quickHeal1'), AH = SK('shp_allHeal2', 'shp_allHeal1'), RV = SK('shp_revert1');
    const go = async (code, tgt, why) => {
      // เลเซอร์บอสกำลังไล่ → วิ่งอย่างเดียว ใช้ได้แค่ Quick Heal
      const RYx = window.__tn?.NM?.ray, rt = RYx?.at ? Date.now() - RYx.at : 1e9;
      // ช่วงเลเซอร์ไล่: วิ่งเอาตัวรอดอย่างเดียว ใช้ได้แค่ Quick Heal ที่ร่ายตอนวิ่งได้ (ไม่มีข้อยกเว้น ห้ามหยุดยืนเด็ดขาด)
      if (rt > 2500 && rt < 14000 && (rt < 12000 || Date.now() - (RYx.boltAt || 0) < 1500)) {
        if (code !== QH || MV.noMove[code]) return false;
        const ok = await castOn(code, tgt);
        if (ok) { st.heals = (st.heals || 0) + 1; potMsg = '💚 Quick Heal ← ' + why + ' (วิ่งหนีเลเซอร์)'; }
        return ok;
      }
      // ฮีลไปวิ่งไป: ไม่หยุดเดิน เว้นแต่สกิลนี้เคยร่ายตอนวิ่งแล้วไม่ติด
      const moving = fw.walking && !MV.noMove[code];
      if (!moving) stopWalk();
      const ok = await castOn(code, tgt);
      if (!ok && moving && skReady(code)) MV.noMove[code] = 1; // ร่ายตอนวิ่งไม่ติด → ครั้งหน้าหยุดก่อน
      if (ok) { st.heals = (st.heals || 0) + 1; potMsg = '💚 ' + (g.world.skills[code]?.name || code) + ' ← ' + why + (moving ? ' (วิ่งไปฮีลไป)' : ''); }
      return ok;
    };
    // ตัวเองวิกฤต → Revert
    // Revert คูลนาน → เก็บไว้ใช้ตอน MP เหลือน้อยจริงๆ (ต่ำกว่า HL.revertMp หน่วย)
    // Revert (ฟื้น HP+MP เต็ม · ใช้ MP50 SP50) + Replenishment (ซัพพอร์ตกระต่าย ฟื้น hp/mp/sp ตามสัดส่วน)
    // ล็อกตัวเองแล้วกด · ปุ่มอยู่หน้าอื่นของแถบ → ถ้ากดไม่ติด (คูล) รอ 6 วิค่อยลองใหม่ จะได้ไม่กด Tab รัว
    const RP = SK('sup_replenishment'), mpN = cb.mp ?? g.char.mp ?? 0, spN = cb.sp ?? g.char.sp ?? 0, now = Date.now();
    const tryR = async (code, tgt, why) => { if (!code || now < (RCD[code] || 0) || !skReady(code)) return false; const ok = await go(code, tgt, why); if (!ok) RCD[code] = Date.now() + 6000; return ok; };
    const rvCan = RV && mpN >= 50; // ไม่เช็ก SP: ค่า SP ในตัวละครเป็น 0 ตลอด (เดิมเช็กแล้ว Revert ไม่เคยถูกกด)
    if (mpN <= HL.rvMpAbs || myM < HL.rvMp) {
      if (rvCan && await tryR(RV, g.me, `Revert ตัวเอง MP ${mpN}`)) return true;
      if (await tryR(RP, g.me, `Replenishment ตัวเอง MP ${mpN}`)) return true;
    }
    // Revert = เติม MP ตัวเองเท่านั้น (ห้ามใช้เพื่อเลือด ห้ามใช้กับเพื่อน ต่อให้ตาย) · เลือดตัวเองวิกฤตใช้ Replenishment ได้
    if (myR < HL.rvSelf && await tryR(RP, g.me, `Replenishment ตัวเอง HP ${Math.round(myR * 100)}%`)) return true;
    // ตัวเองวิกฤต → เอาตัวรอดก่อน (แกะตาย = ทั้งตี้ไม่มีฮีล)
    if (myR < HL.urgent) {
      if (skReady(QH)) return go(QH, g.me, `ตัวเองวิกฤต ${Math.round(myR * 100)}%`);
      if (skReady(HEAL)) return go(HEAL, g.me, `ตัวเองวิกฤต ${Math.round(myR * 100)}%`);
      if (skReady(AH)) return go(AH, g.me, `ตัวเองวิกฤต ${Math.round(myR * 100)}%`);
    }
    // เพื่อน (ไม่นับคนตาย) เรียงตามเลือดน้อยสุด
    const mates = players().filter(a => !(a.dead || a.ghost || a.hp <= 0) && a.maxHp).map(a => ({ a, r: a.hp / a.maxHp, d: a.root.position.distanceTo(p) })).sort((x, y) => x.r - y.r);
    const hurt = mates.filter(m => m.r < HL.low);
    // หลายคนเจ็บ (รวมตัวเอง) → All Heal คุ้มสุด
    // All Heal ไม่งก: เพื่อนเจ็บแม้คนเดียวก็ใช้เลย (ฮีลได้ทั้งตี้ทั่วแมพ)
    if (skReady(AH) && hurt.length >= HL.ahMin) return go(AH, g.me, `${hurt[0].a.name} ${Math.round(hurt[0].r * 100)}%` + (hurt.length > 1 ? ` +${hurt.length - 1} คน` : ''));
    const w = hurt[0];
    if (w) {
      // ฮีล: Heal เดี่ยว ~500 (ล็อกเป้า ~18m) · All Heal ~300 ทั้งแมพ · Quick Heal ~150 วงรอบตัวเรา (~5m)
      // 1) คนเจ็บอยู่ในวง Quick Heal หลายคน (รวมเรา) → Quick Heal ทีเดียวได้หลายคน
      const nearHurt = hurt.filter(m => m.d <= HL.quickR).length + (myR < HL.low ? 1 : 0);
      if (nearHurt >= 2 && skReady(QH)) return go(QH, g.me, `วงรอบตัว ${nearHurt} คน (${w.a.name} ${Math.round(w.r * 100)}%)`);
      // 2) Heal เดี่ยวแรงสุด → ใช้ก่อนถ้าอยู่ในระยะ
      if (w.d <= HL.healR && skReady(HEAL)) return go(HEAL, w.a, `${w.a.name} ${Math.round(w.r * 100)}%`);
      // 3) อยู่ใกล้ → Quick Heal (วงรอบตัวเรา)
      if (w.d <= HL.quickR && skReady(QH)) return go(QH, g.me, `${w.a.name} ${Math.round(w.r * 100)}% (ใกล้)`);
      if (w.d > HL.healR && skReady(AH)) return go(AH, g.me, `${w.a.name} ${Math.round(w.r * 100)}% (ไกล ${w.d.toFixed(0)}m)`);
      if (w.r < HL.urgent && skReady(AH)) return go(AH, g.me, `${w.a.name} ${Math.round(w.r * 100)}% วิกฤต`);
      // 4) Heal/All Heal ติดคูล แต่ Quick Heal พร้อม → เดินเข้าไปใกล้เพื่อนแล้ว Quick Heal (ไม่ยืนรอคูล)
      if (skReady(QH) && w.d > HL.quickR && !skReady(HEAL)) { fw.chase = { id: w.a.id, until: Date.now() + 4000 }; potMsg = `🏃 เดินไปควิกฮีล ${w.a.name} ${Math.round(w.r * 100)}% (${w.d.toFixed(0)}m)`; }
      else if (w.d > HL.healR - 2) { fw.chase = { id: w.a.id, until: Date.now() + 5000 }; potMsg = `🏃 วิ่งไปฮีล ${w.a.name} ${Math.round(w.r * 100)}% (${w.d.toFixed(0)}m)`; }
      else if (fw.chase?.id === w.a.id) fw.chase = null;
    }
    // ตัวเองเจ็บ
    if (myR < HL.low) {
      if (skReady(QH)) return go(QH, g.me, `ตัวเอง ${Math.round(myR * 100)}%`);
      if (skReady(HEAL)) return go(HEAL, g.me, `ตัวเอง ${Math.round(myR * 100)}%`);
    }
    // ว่างๆ ไม่มีใครเจ็บหนัก → เติมเลือดใครก็ได้ที่พร่อง (ไม่ใช่แค่คนที่ตาม) ตอน MP ยังเหลือเยอะ
    if (myM > HL.topMp) {
      const t = mates.find(m => m.r < HL.top && m.d <= HL.healR);
      if (t) { if (t.d <= HL.quickR && skReady(QH)) return go(QH, g.me, `เติม ${t.a.name} ${Math.round(t.r * 100)}%`); if (skReady(HEAL)) return go(HEAL, t.a, `เติม ${t.a.name} ${Math.round(t.r * 100)}%`); }
    }
    return false;
  }

  // ---------- หลบ: โดนเล็ง / โดนรุมตี → ถอยออก (แกะยืนนิ่งให้มอนตีไม่ได้) ----------
  // ท่ามอน/บอสที่เล็งเรา (start.tid = เรา) หรือจุดตกใกล้ตัว → ก้าวหนีทันที
  // โดนตีถี่ / มอนรุมใกล้ตัว → ถอยไปฝั่งหัวตี้ ห่างจากมอน · โดนหนักๆ → Repel ใส่ตัวเอง
  const DG = { until: 0, to: null, why: '', hits: [], hp: [], repelAt: 0, r: 4.5 };
  const mobs = () => { const A = G()?.actors; const arr = A instanceof Map ? [...A.values()] : Object.values(A || {}); return arr.filter(a => a && a.kind === 'monster' && a.hp > 0 && a.root?.position && !a.noTarget); };
  function dodgeFrom(sx, sz, dist, why, ms = 1300) {
    const p = myPos(); if (!p) return;
    let dx = p.x - sx, dz = p.z - sz, l = Math.hypot(dx, dz);
    if (l < 0.01) { const a = Math.random() * 6.28; dx = Math.cos(a); dz = Math.sin(a); l = 1; }
    dx /= l; dz /= l;
    // เอียงเข้าหาหัวตี้นิดนึง จะได้ไม่หนีหลุดตี้
    const L = leaderA(); if (L) { const q = L.root.position; let lx = q.x - p.x, lz = q.z - p.z, ll = Math.hypot(lx, lz) || 1; dx += 0.4 * lx / ll; dz += 0.4 * lz / ll; const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n; }
    // หาทิศที่เดินได้จริง (ลองหมุน ±30/60/90 องศา)
    for (const ang of [0, 0.52, -0.52, 1.05, -1.05, 1.57, -1.57, 2.4, -2.4]) {
      const c = Math.cos(ang), sn = Math.sin(ang), ux = dx * c - dz * sn, uz = dx * sn + dz * c;
      const tx = p.x + ux * dist, tz = p.z + uz * dist;
      if (wide(p.x, p.z, tx, tz)) { if (Date.now() < (DG.rayLock || 0) && !/เลเซอร์/.test(why || '')) return; DG.until = Date.now() + ms; DG.to = [tx, tz]; DG.why = why; st.dodges = (st.dodges || 0) + 1; return; }
    }
  }
  (() => {
    const H = window.__12t?.netHandlers; if (!H || H.__tfDodge) return; H.__tfDodge = 1;
    const oAct = H.act, oDmg = H.dmg;
    H.act = function (m) {
      try {
        if (cfg.on && cfg.dodge && G()?.place?.kind === 'mission') {
          const me = G()?.me, a = G()?.actors?.get?.(m.id), p = myPos(), s0 = m.start || {};
          if (me && a && a.kind === 'monster' && p) {
            const ip = Array.isArray(s0.pos) && Array.isArray(s0.dir) ? { x: s0.pos[0] + s0.dir[0], z: s0.pos[2] + s0.dir[2] } : null;
            const q = a.root.position, dBoss = Math.hypot(q.x - p.x, q.z - p.z);
            if (s0.tid === me.id) dodgeFrom(q.x, q.z, 5, `หลบ ${m.a || 'ท่า'} ที่เล็งมา`);
            else if (ip && Math.hypot(ip.x - p.x, ip.z - p.z) < 5) dodgeFrom(ip.x, ip.z, 5.5, `หลบจุดตก ${m.a || ''}`);
            else if (dBoss < 3.5) dodgeFrom(q.x, q.z, 4, `ออกห่าง ${a.name || 'มอน'}`, 900);
          }
        }
      } catch (e) {}
      return oAct?.apply(this, arguments);
    };
    H.dmg = function (m) {
      try { const me = G()?.me; if (me && m.id === me.id && m.dmg > 0) { const a = G()?.actors?.get?.(m.by); if (!a || a.kind === 'monster') DG.hits.push({ t: Date.now(), by: m.by, dmg: m.dmg }); } } catch (e) {}
      return oDmg?.apply(this, arguments);
    };
  })();
  async function dodgeTick() {
    const g = G(); if (!cfg.on || !cfg.dodge || g?.place?.kind !== 'mission') return false;
    const p = myPos(); if (!p) return false;
    const cb = g.me?.combat || g.char; if (!cb || !(cb.hp > 0)) return false;
    const now = Date.now();
    DG.hits = DG.hits.filter(h => now - h.t < 2500);
    // กำลังหลบอยู่ → เดินไปจุดหลบ
    if (now < DG.until && DG.to) {
      const d = Math.hypot(DG.to[0] - p.x, DG.to[1] - p.z);
      if (d > 0.5) { steer(DG.to[0], DG.to[1]); say('⚠️ ' + DG.why); return true; }
      DG.until = 0;
    }
    // โดนตีถี่ หรือมอนรุมใกล้ตัว → ถอยจากจุดศูนย์กลางมอน
    const near = mobs().filter(a => a.root.position.distanceTo(p) < DG.r);
    const dmg2s = DG.hits.reduce((s, h) => s + h.dmg, 0);
    if (DG.hits.length >= 2 || near.length >= 2) {
      // โดนหนัก (>15% เลือดใน 2.5 วิ) → Repel ใส่ตัวเอง
      const RP = SK('shp_repel2', 'shp_repel1');
      if (dmg2s > (cb.mhp || 1) * 0.15 && skReady(RP) && now - DG.repelAt > 3000 && !(g.me.statuses || {}).repel) { DG.repelAt = now; const ok = await castOn(RP, g.me); if (ok) { potMsg = '🛡️ Repel ← โดนตี ' + dmg2s; return true; } }
      const src = near.length ? near : DG.hits.map(h => g.actors.get(h.by)).filter(Boolean);
      if (src.length) {
        const cx = src.reduce((s, a) => s + a.root.position.x, 0) / src.length, cz = src.reduce((s, a) => s + a.root.position.z, 0) / src.length;
        dodgeFrom(cx, cz, 4.5, near.length >= 2 ? `มอนรุม ${near.length} ตัว → ถอย` : `โดนตี ${DG.hits.length} ที → ถอย`, 1200);
        DG.hits = [];
        if (DG.to) { steer(DG.to[0], DG.to[1]); say('⚠️ ' + DG.why); return true; }
      }
    }
    return false;
  }

  // ---------- แกะ: Pacify ใส่ตัวเองบ่อยๆ (ลด hate ที่มอนมีต่อแกะ → โดนเล็งน้อยลง) ----------
  const PC = { at: 0, r: 15 };
  async function pacifyTick() {
    const g = G(); if (!cfg.on || !cfg.pacify || g?.char?.cls !== 'sheep' || g?.place?.kind !== 'mission') return false;
    if ((g.char.mp ?? 0) < 60 || Date.now() - PC.at < 1500) return false;
    const p = myPos(); if (!p) return false;
    if (!mobs().some(a => a.root.position.distanceTo(p) < PC.r)) return false; // ไม่มีมอนใกล้ ไม่ต้องเปลือง
    const code = SK('shp_pacify2', 'shp_pacify1'); if (!skReady(code)) return false;
    PC.at = Date.now();
    const was = fw.walking; stopWalk();
    const ok = await castOn(code, g.me);
    if (ok) { st.pacify = (st.pacify || 0) + 1; potMsg = '🕊️ Pacify ← ตัวเอง'; }
    return ok || was;
  }

  // ---------- กินยา (ใช้จากกระเป๋าโดยตรง เหมือนบอทชาบู) ----------
  // HP Potion 5 กับ MP Potion 5 คูลรวมกัน 150 วิ · Angel/Resilient Tonic คูลรวม 12 วิ · Salve = ทางสุดท้าย
  const GRP = { f_hpp5: 'potion', f_mpp5: 'potion', f_ton1: 'tonic', f_ton2: 'tonic' }, GCD = { potion: 150000, tonic: 12000 };
  const pcd = {}; let lastUse = 0, resUntil = 0, potMsg = '';
  const bagSlot = id => { const b = G()?.char?.bag || []; for (let i = 0; i < b.length; i++) if (b[i] && b[i].id === id && !b[i].locked) return i; return -1; };
  const cntOf = id => (G()?.char?.bag || []).reduce((a, b) => a + (b && b.id === id ? b.n || 1 : 0), 0);
  const ready = id => bagSlot(id) >= 0 && Date.now() >= (pcd[GRP[id]] || 0);
  function usePot(id, why) {
    const s = bagSlot(id), gr = GRP[id];
    if (s < 0 || (gr && Date.now() < (pcd[gr] || 0))) return false;
    if (id === 'f_ton2' && Date.now() < resUntil) return false;
    const before = cntOf(id), prev = pcd[gr];
    send({ t: 'use', slot: s, target: null }); lastUse = Date.now();
    if (gr) pcd[gr] = Date.now() + GCD[gr];
    if (id === 'f_ton2') resUntil = Date.now() + 30000;
    st.uses[id] = (st.uses[id] || 0) + 1; potMsg = '💊 ' + (G()?.world?.items?.[id]?.name || id) + ' ← ' + why;
    // ใช้ไม่ติด (ของไม่ลด) → คืนคูลดาวน์ ไม่นับ
    setTimeout(() => { if (cntOf(id) < before) return; st.uses[id] = Math.max(0, st.uses[id] - 1); if (gr) pcd[gr] = prev || 0; if (id === 'f_ton2') resUntil = 0; }, 1500);
    return true;
  }
  const LOCK = /^(snowMan|petrify|paralysis|sleep|coma|stun|freeze|bind|root|ice|frost|heavy|sticky|snowBall)/i;
  // ---------- แกะ: ล้างสถานะด้วยสกิลก่อน (Clear = สถานะทางกาย · Cleanse = อาการผิดปกติ) ----------
  const HARD = /^(petrify|paralysis|sleep|coma|stun|freeze)/i; // พวกนี้ทำอะไรไม่ได้เลย
  const badSts = () => { const sts = meA()?.statuses || {}, W = G()?.world?.status || {}; return Object.keys(sts).filter(k => sts[k] && k !== wingSt.key && (W[k]?.debuff || W[k]?.lock || LOCK.test(k)) && k !== 'dispell'); };
  const hardLocked = () => badSts().filter(k => HARD.test(k) || G()?.world?.status?.[k]?.lock);
  const cleanSt = { triedAt: 0, last: '' };
  const CLEAN = ['shp_clear2', 'shp_clear1', 'shp_cleanse1', 'shp_allCleanse1'];
  async function cleanseTick() {
    const g = G(); if (!cfg.on || !cfg.pots || g?.char?.cls !== 'sheep' || g?.place?.kind !== 'mission') return false;
    const sts = meA()?.statuses || {};
    // ปีกกางอยู่ = กันสถานะเคลื่อนไหว (สโลว์/ติดพื้น) ไม่ต้องล้าง
    let bad = badSts(); if (wingSt.key && sts[wingSt.key]) bad = bad.filter(k => HARD.test(k) || g.world?.status?.[k]?.lock);
    if (!bad.length || (g.char.mp ?? 0) < 20) return false;
    if (Date.now() - cleanSt.triedAt < 1200) return false;
    // เล็งตัวเองก่อนร่าย (สกิลล้างเป็นแบบใส่เป้าเพื่อน)
    if (g.allyTarget && g.allyTarget.id !== g.me?.id) try { g.allyTarget = g.me; } catch (e) {}
    const ws = g.world?.skills || {}, cmds = g.char.commands || [];
    const onBar = c => (ws[c]?.tree || []).some(t => cmds.includes(t));
    // สลับตัวที่ลอง: รอบนี้ไม่หาย → ลองอีกสกิล
    const order = CLEAN.filter(onBar); if (!order.length) return false;
    const pick = cleanSt.last && order.length > 1 ? order[(order.indexOf(cleanSt.last) + 1) % order.length] : order[0];
    const was = fw.walking; stopWalk();
    cleanSt.triedAt = Date.now();
    const ok = await cast(pick);
    cleanSt.last = pick;
    if (ok) { st.cleans = (st.cleans || 0) + 1; potMsg = '✨ ' + (ws[pick]?.name || pick) + ' ← ' + bad.join(','); }
    return ok || was;
  }
  // ---------- แกะ: ชุบเพื่อนที่ตาย (สกิล Revive ก่อน · ติดคูล/ไม่มี → Life Elixir ใส่เพื่อน) ----------
  const REVIVE = ['shp_revive2', 'shp_revive1'];
  const revSt = { at: 0, tries: {} };
  const deadMates = () => players().filter(a => a.dead || a.ghost || (a.hp != null && a.hp <= 0));
  async function reviveTick() {
    const g = G(); if (!cfg.on || !cfg.revive || g?.place?.kind !== 'mission') return false;
    const me = g.me?.combat || g.char; if (!me || !(me.hp > 0)) return false;
    const p = myPos(); if (!p) return false;
    // ชุบแกะก่อน (ฟื้นมาแล้วช่วยชุบคนอื่นต่อได้) แล้วค่อยคนที่ใกล้สุด
    const isShp = a => /sheep/i.test(String(a.cls || a.char?.cls || a.type || a.class || ''));
    const dm = deadMates().sort((a, b) => (isShp(b) - isShp(a)) || (a.root.position.distanceTo(p) - b.root.position.distanceTo(p)))[0];
    if (!dm) return false;
    if (Date.now() - revSt.at < 1500) return false;
    const q = dm.root.position, d = Math.hypot(q.x - p.x, q.z - p.z);
    // เดินเข้าไปใกล้ก่อน (ระยะร่าย/ใช้ของ)
    if (d > 4) {
      // เดินไม่ขยับ (ติดตัวบอส/ของในแมพ ที่เส้นตรงมองไม่เห็น) เกิน 1.2 วิ → หาทางอ้อมด้วย A* ไปสักพัก
      const now = Date.now();
      if (revSt.id !== dm.id || !revSt.lp || Math.hypot(p.x - revSt.lp[0], p.z - revSt.lp[1]) > 0.4) { revSt.id = dm.id; revSt.lp = [p.x, p.z]; revSt.lpAt = now; }
      else if (now - revSt.lpAt > 1200) { revSt.detour = now + 2500; revSt.side = -(revSt.side || -1); revSt.lpAt = now; }
      if (now < (revSt.detour || 0)) {
        const P = plan(p.x, p.z, q.x, q.z, 3.5, 1.0, 20000, 2);
        if (P && P.length > 1) steer(P[1][0], P[1][1]);
        else { const a = Math.atan2(q.z - p.z, q.x - p.x) + revSt.side * 1.2; steer(p.x + Math.cos(a) * 4, p.z + Math.sin(a) * 4); }
      } else if (wide(p.x, p.z, q.x, q.z)) steer(q.x, q.z);
      else { const P = plan(p.x, p.z, q.x, q.z, 3.5); if (P && P.length > 1) steer(P[1][0], P[1][1]); else return false; }
      if (window.__tn) window.__tn.revAt = Date.now(); say(`ไปชุบ ${dm.name} ${d.toFixed(1)}m`); return true;
    }
    stopWalk(); revSt.at = Date.now(); if (window.__tn) window.__tn.revAt = Date.now();
    const ws = g.world?.skills || {}, cmds = g.char?.commands || [];
    const code = g.char?.cls === 'sheep' && REVIVE.find(c => (ws[c]?.tree || []).some(t => cmds.includes(t)));
    const el = code && slotOf(code);
    if (code && (!el || cdOf(el) <= 0) && (g.char.mp ?? 0) >= (ws[code]?.cMP || 30)) {
      try { g.allyTarget = dm; } catch (e) {}
      const ok = await cast(code);
      try { g.allyTarget = g.me; } catch (e) {}
      if (ok) { st.revives = (st.revives || 0) + 1; potMsg = '✨ Revive ← ' + dm.name; return true; }
    }
    // สกิลติดคูล/ร่ายไม่ติด → Life Elixir ใส่เพื่อนที่ตาย
    const sl = bagSlot('f_exl3');
    if (sl >= 0) {
      const before = cntOf('f_exl3');
      send({ t: 'use', slot: sl, target: dm.id });
      st.uses.f_exl3 = (st.uses.f_exl3 || 0) + 1; potMsg = '💊 Life Elixir ← ชุบ ' + dm.name;
      setTimeout(() => { if (cntOf('f_exl3') >= before) { st.uses.f_exl3--; potMsg = 'Life Elixir ใช้ไม่ติด (' + dm.name + ')'; } }, 1500);
      return true;
    }
    return false;
  }
  function potTick() {
    if (iDead()) return;
    const g = G(); if (!cfg.on || !cfg.pots || g?.place?.kind !== 'mission') return;
    const cb = g.me?.combat || g.char; if (!cb || !(cb.hp > 0)) return;
    const r = cb.hp / (cb.mhp || 1), m = cb.mp / (cb.mmp || 1), sts = meA()?.statuses || {}, W = g.world?.status || {};
    if (r < 0.25 && Date.now() < (pcd.potion || 0) && Date.now() < (pcd.tonic || 0) && Date.now() - lastUse > 400) { const sl = bagSlot('f_qhp1'); if (sl >= 0) { send({ t: 'use', slot: sl, target: null }); lastUse = Date.now(); st.uses.f_qhp1 = (st.uses.f_qhp1 || 0) + 1; potMsg = '💊 HP Salve ← เลือดวิกฤต'; return; } }
    if (Date.now() - lastUse < 700) return;
    // Resilient Tonic = ทางรอดสุดท้ายเท่านั้น: โดนล็อคจนร่ายล้างเองไม่ได้ + เลือดต่ำ + ล้างด้วยสกิลไม่ทัน
    const locked = hardLocked();
    if (locked.length && (r < 0.2 || (r < 0.35 && Date.now() - (cleanSt.triedAt || 0) < 4000)) && usePot('f_ton2', 'โดนล็อค ' + locked.join(',') + ' เลือดต่ำ ล้างเองไม่ได้')) return;
    if (r < 0.55 && usePot('f_hpp5', `เลือด ${cb.hp}/${cb.mhp}`)) return;
    if (r < 0.40 && usePot('f_ton1', `เลือด ${cb.hp}/${cb.mhp}`)) return;
    if (m < 0.30 && r >= 0.5 && usePot('f_mpp5', `MP ${cb.mp}/${cb.mmp}`)) return;
  }
  setInterval(() => { try { potTick(); } catch (e) {} }, 250);

  // ---------- จบด่าน: กด Guild (กลับกิลด์) ไม่กลับแคมป์ ----------
  let returning = false;
  async function pressGuild() {
    if (returning) return; returning = true;
    try {
      const sc = G()?.place?.map?.meta?.scene, t0 = Date.now();
      while (cfg.on && Date.now() - t0 < 30000 && G()?.place?.map?.meta?.scene === sc) {
        const btn = [...document.querySelectorAll('.cg-ret')].find(e => e.dataset.testid !== 'cg-camp' && e.isConnected);
        if (btn) btn.click();
        else if (Date.now() - t0 > 4000) send({ t: 'missionReturn', to: 'guild' });
        await sleep(700);
      }
    } finally { returning = false; }
  }

  async function pressCamp() {
    if (returning) return; returning = true;
    try {
      const sc = G()?.place?.map?.meta?.scene, t0 = Date.now();
      while (cfg.on && Date.now() - t0 < 30000 && G()?.place?.map?.meta?.scene === sc) {
        const btn = document.querySelector('[data-testid=cg-camp]') || byText(['กลับแคมป์', 'Mission Camp', 'Camp']);
        if (btn) btn.click();
        else if (Date.now() - t0 > 4000) send({ t: 'missionReturn', to: 'camp' });
        await sleep(700);
      }
    } finally { returning = false; }
  }

  // ---------- ลูกน้อง (ดึงมาจากบอทรวม 8/2) ----------

  // =====================================================================
  //  เนเมซิส: ห้อง (หัวห้องเปิด+เชิญ+เริ่ม / ลูกห้องรับเชิญ+พร้อม) · ตุ่น/กิ้งก่าสู้ · ตัวจดท่าบอส
  // =====================================================================
  const MIS = () => +cfg.mis || 947;
  const teamList = () => cfg.team.split(/[,\n]+/).map(x => x.trim()).filter(Boolean);
  const req = (m, t) => window.__12t.net.request(m, t).catch(e => ({ err: e.message }));
  const lob = { createAt: 0, invAt: 0, startAt: 0, readyAt: 0 };
  async function leaderStep(g) {
    const room = g.room, now = Date.now();
    if (!room) {
      if (now - lob.createAt > 6000) { lob.createAt = now; say(`เปิดห้อง ${MIS()} (ส่วนตัว)`); const r = await req({ t: 'mCreate', mission: MIS(), loot: 0, priv: true }, ['mRoom']); if (r?.err) say('เปิดห้องไม่ได้: ' + r.err); }
      return;
    }
    if (+room.mission !== MIS()) { say(`อยู่ห้องด่านอื่น (${room.mission}) → ออกก่อน`); send({ t: 'mLeave' }); await sleep(1500); return; }
    if (room.state !== 'open') return say('ห้องกำลังนับถอยหลัง…');
    const me = g.char?.name, ps = room.players || [], names = ps.map(x => x.name);
    const miss = teamList().filter(n => !names.includes(n));
    if (miss.length) {
      if (now - lob.invAt > 20000) {
        lob.invAt = now;
        const L = await req({ t: 'mInviteList' }, ['mInviteList']);
        const ids = (L.list || []).filter(x => miss.includes(x.name)).map(x => x.id);
        if (ids.length) { const r = await req({ t: 'mInvite', ids }, ['mInvite']); say('ส่งคำเชิญ: ' + ((r.sent || []).join(', ') || miss.join(', '))); }
        else say('หา ' + miss.join(', ') + ' ไม่เจอในรายชื่อเชิญ (ต้องออนไลน์ อยู่ในเมือง เป็นเพื่อน/กิลด์)');
      } else say('รอ ' + miss.join(', ') + ' เข้าห้อง');
      return;
    }
    if (!teamList().length && ps.length < 2) return say('ห้องเปิดแล้ว รอคนเข้า (ไม่ได้ใส่รายชื่อทีม)');
    const nr = ps.filter(x => x.name !== me && !x.ready);
    if (nr.length) return say('รอ ' + nr.map(x => x.name).join(', ') + ' กดพร้อม');
    if (now - lob.startAt > 6000) { lob.startAt = now; say('ครบแล้ว → กดเริ่มด่าน'); send({ t: 'mStart' }); }
  }
  // ลูกห้อง: รับคำเชิญจากหัวห้องผ่านข้อความเกมโดยตรง (ไม่ต้องรอป๊อปอัป)
  (function hookInv() {
    const H = window.__12t?.netHandlers;
    if (!H?.mInvited) return setTimeout(hookInv, 1000);
    if (H.mInvited.__tn) return;
    const o = H.mInvited;
    H.mInvited = function (e) {
      try {
        if (cfg.on && cfg.lobby === 'member' && e?.token) {
          const who = String(e.from ?? e.name ?? e.by ?? e.inviter ?? e.room?.owner ?? '');
          const host = cfg.host.trim();
          if (!host || who.includes(host)) setTimeout(() => { send({ t: 'mInviteAnswer', token: e.token, ok: true }); st.accepts++; say('รับคำเชิญจาก ' + (who || '?')); }, 700 + Math.random() * 800);
          else say(`ไม่รับคำเชิญจาก ${who} (ตั้งรับจาก ${host})`);
        }
      } catch (x) {}
      return o.apply(this, arguments);
    };
    H.mInvited.__tn = 1;
  })();

  // ---------- ตุ่น / กิ้งก่า: สู้ ----------
  // ตุ่น = ไล่ฆ่าลูก (GenesisSeed / ตัวอ่อน / มอนอื่นที่ไม่ใช่เนเมซิส) · กิ้งก่า = ยิงบอส: หัว → เกราะลำตัว → ร่าง 2
  const nmA = a => `${a.name || ''} ${a.type || ''} ${a.key || ''}`;
  const isNem = a => /nemesis/i.test(nmA(a));
  const AT = { castAt: 0, tapAt: 0, tapN: 0, tid: null, synAt: 0, nearR: 11, rustyAt: 0, rustyId: null };
  function pickTarget(cls, p) {
    const ms = mobs().filter(a => a.root?.position);
    const dist = a => Math.hypot(a.root.position.x - p.x, a.root.position.z - p.z);
    const by = arr => arr.sort((a, b) => dist(a) - dist(b))[0];
    if (cls === 'mole') {
      const adds = ms.filter(a => !isNem(a) && dist(a) < 40);
      const seed = by(adds.filter(a => /genesis|seed|larva/i.test(nmA(a))));
      return seed || by(adds) || (cfg.atk ? by(ms.filter(isNem)) : null);
    }
    // กิ้งก่า: ลูกที่อยู่ใกล้ (≤ AT.nearR) ระเบิดแรง → เคลียร์ก่อน · ลูกไกลช่างมัน · แล้วยิงหัว → ตัว
    const near = by(ms.filter(a => !isNem(a) && dist(a) <= AT.nearR));
    if (near) return near;
    const nem = ms.filter(isNem);
    return by(nem.filter(a => /head/i.test(nmA(a)))) || by(nem.filter(a => /body|armor/i.test(nmA(a)))) || by(nem);
  }
  const cbS = () => G()?.me?.combat || {};
  const atkBtn = () => document.querySelector('.tc-attack');
  function tapAttack() { // ยิง/ตีธรรมดา = แตะปุ่มโจมตีของเกมรัวๆ (~0.26 วิ)
    const b = atkBtn(); if (!b) return;
    if (Date.now() - AT.tapAt < 240 + Math.random() * 60 || Date.now() - AT.castAt < 1200) return;
    AT.tapAt = Date.now();
    const o = { bubbles: true, cancelable: true, pointerId: 7300 + (AT.tapN++ % 50), pointerType: 'touch', isPrimary: false, button: 0, clientX: 1, clientY: 1 };
    b.setPointerCapture = () => {}; b.dispatchEvent(new PointerEvent('pointerdown', o)); setTimeout(() => b.dispatchEvent(new PointerEvent('pointerup', o)), 90 + Math.random() * 40);
  }
  async function useSk(code, why) {
    if (!code || !skReady(code) || Date.now() - AT.castAt < 350) return false;
    const was = fw.walking; if (was) stopWalk();
    const ok = await cast(code);
    if (ok) { AT.castAt = Date.now(); st.casts = (st.casts || 0) + 1; potMsg = '⚔️ ' + (G()?.world?.skills?.[code]?.name || code) + ' ← ' + why; }
    return ok;
  }
  const mineCount = re => { const g = G(), id = g?.me?.id, p = myPos(); let n = 0; for (const a of (g?.actors?.values?.() || [])) if (a && a.ownerId === id && !(a.hp <= 0) && re.test(a.type || '') && a.root && p && a.root.position.distanceTo(p) < 18) n++; return n; };
  async function moleSkills(t, d) {
    const c = cbS(), hp = c.mhp ? c.hp / c.mhp : 1, mp = c.mp ?? 0, sp = c.sp ?? 0;
    if (hp < 0.3 && await useSk(SK('mol_bunker2', 'mol_bunker1'), `เลือด ${Math.round(hp * 100)}% → Bunker`)) return;
    if (d <= 3.2) {
      for (const k of [['mol_napalm5', 'mol_napalm4', 'mol_napalm3'], ['mol_megaDrill5', 'mol_megaDrill4', 'mol_megaDrill3'], ['mol_chopper3', 'mol_chopper2'], ['mol_megaPunch2', 'mol_megaPunch1'], ['mol_megaHammer2', 'mol_megaHammer1']])
        if (await useSk(SK(...k), 'ประชิด ' + d.toFixed(1) + 'm')) return;
    }
    if (d <= 20 && sp >= 15 && await useSk(SK('mol_mortarShot2', 'mol_mortarShot1'), 'Mortar ' + d.toFixed(0) + 'm')) return;
    if (mp >= 25 && mineCount(/Gyro|Gun/i) < 3 && await useSk(SK('mol_autoGyroGun4', 'mol_autoGyroGun3'), 'วางป้อม')) return;
    if (mp >= 55 && mineCount(/Barrel/i) < 2 && await useSk(SK('mol_barrelBot4', 'mol_barrelBot3'), 'หุ่นถัง')) return;
    if (mineCount(/Barrel/i) > 0 && d <= 22 && await useSk(SK('mol_barrelCannon5', 'mol_barrelCannon4'), 'ปืนใหญ่หุ่นถัง')) return;
    if (mp >= 25 && mineCount(/Gyro|Gun/i) >= 2 && d <= 20 && await useSk(SK('mol_synchroMole2', 'mol_synchroMole1'), 'Synchro')) { AT.synAt = Date.now(); return; }
    if (AT.synAt && Date.now() - AT.synAt < 25000 && mp >= 40 && await useSk(SK('mol_reload2', 'mol_reload1'), 'Reload หลัง Synchro')) { AT.synAt = 0; return; }
    if (d <= 2.8) tapAttack();
  }
  async function chmSkills(t, d) {
    const W = G()?.world?.status || {}, sts = meA()?.statuses || {};
    const bad = Object.keys(sts).filter(k => sts[k] && (W[k]?.lock || W[k]?.debuff));
    if (bad.length && await useSk(SK('chm_immunity2', 'chm_immunity1'), 'อิมมูน (' + bad.join(',') + ')')) return;
    if (d <= 20 && await useSk(SK('chm_fatalStrike4', 'chm_fatalStrike3', 'chm_fatalStrike2', 'chm_fatalStrike1'), 'บัฟ FatalStrike')) return;
    const add = !isNem(t), nm = t.name || t.type || '?';
    if (add) {   // ลูกใกล้ตัว → ยิงกระจาย + ยิงรัว ให้ตายไว
      if (d <= 14 && await useSk(SK('chm_massShot2', 'chm_massShot1'), 'MassShot ← ' + nm + ' ' + d.toFixed(0) + 'm')) return;
      if (d <= 20 && await useSk(SK('chm_quickFire5', 'chm_quickFire4', 'chm_quickFire3', 'chm_quickFire2', 'chm_quickFire1'), 'QuickFire ← ' + nm)) return;
    } else {
      if (d <= 20 && (AT.rustyId !== t.id || Date.now() - AT.rustyAt > 9000) && await useSk(SK('chm_rustyDecay5', 'chm_rustyDecay4', 'chm_rustyDecay3', 'chm_rustyDecay2', 'chm_rustyDecay1'), 'RustyDecay ← ' + nm)) { AT.rustyAt = Date.now(); AT.rustyId = t.id; return; }
      if (d <= 20 && await useSk(SK('chm_quickFire5', 'chm_quickFire4', 'chm_quickFire3', 'chm_quickFire2', 'chm_quickFire1'), 'QuickFire ← ' + nm)) return;
      if (d <= 14 && await useSk(SK('chm_massShot2', 'chm_massShot1'), 'MassShot ← ' + nm)) return;
    }
    if (d <= 20) tapAttack();
  }
  async function attackTick() {
    const g = G(), cls = g?.char?.cls;
    if (!cfg.on || g?.place?.kind !== 'mission' || (cls !== 'mole' && cls !== 'chameleon') || iDead()) return false;
    const p = myPos(); if (!p) return false;
    const t = pickTarget(cls, p); if (!t) { AT.tid = null; return false; }
    const q = t.root.position, d = Math.hypot(q.x - p.x, q.z - p.z), want = cls === 'mole' ? 2.0 : 13;
    if ((g.target?.id ?? g.target) !== t.id) g.target = t;
    AT.tid = t.id;
    const nm = (t.name || t.type || '?');
    if (d > want + (cls === 'mole' ? 0.8 : 3)) {
      if (wide(p.x, p.z, q.x, q.z)) steer(q.x, q.z);
      else { const P = plan(p.x, p.z, q.x, q.z, want); if (P && P.length) steer(P[0][0], P[0][1]); else steer(q.x, q.z); }
      say(`${cls === 'mole' ? '🐹' : '🦎'} เข้าหา ${nm} ${d.toFixed(1)}m`);
      if (cls === 'mole' && d > 3.5) return true;     // ตุ่นตีได้แค่ใกล้ → เดินก่อน
      if (cls === 'chameleon' && d > 21) return true;  // กิ้งก่ายิงไกล ~20m
    } else { stopWalk(); say(`${cls === 'mole' ? '🐹 ตี' : '🦎 ยิง'} ${nm} ${d.toFixed(1)}m`); }
    if (cls === 'mole') await moleSkills(t, d); else await chmSkills(t, d);
    return true;
  }

  // ---------- ตัวจดท่าเนเมซิส (ด่าน 947/2947) → localStorage 'tn.nemlog' ----------
  (function rec() {
    const T = window.__12t, H = T?.netHandlers;
    if (!H?.act || !H?.dmg) return setTimeout(rec, 1500);
    if (H.act.__tnRec) return;
    const L = window.__tnNemLog = window.__tnNemLog || [];
    const sc = () => G()?.place?.map?.meta?.scene || '';
    const A = id => G()?.actors?.get?.(id);
    const P = a => a?.root?.position ? [+a.root.position.x.toFixed(1), +a.root.position.z.toFixed(1)] : null;
    const push = o => { if (!/947/.test(sc())) return; o.t = Date.now(); L.push(o); if (L.length > 6000) L.shift(); };
    const wrap = (k, f) => { const o = H[k]; if (!o) return; H[k] = function (m) { try { f(m); } catch (e) {} return o.apply(this, arguments); }; H[k].__tnRec = 1; };
    wrap('act', m => { const a = A(m.id); if (!a || a.kind === 'player') return; push({ e: 'act', who: nmA(a).trim(), a: m.a, code: m.code, st: m.start, pos: P(a), me: P(G()?.me) }); });
    wrap('dmg', m => { const v = A(m.id), b = A(m.by); if (!v || v.kind !== 'player' || (b && b.kind === 'player')) return; push({ e: 'hit', to: v.name, by: b ? nmA(b).trim() : '?', dmg: m.dmg, vpos: P(v), bpos: P(b) }); });
    setInterval(() => { if (/947/.test(sc())) try { localStorage.setItem('tn.nemlog', JSON.stringify(L.slice(-3000))); } catch (e) {} }, 5000);
  })();

  async function step() {
    const g = G(), pl = g?.place;
    if (!g || !pl) return say('รอเกมโหลด…');
    if (pl.kind === 'mission') {
      const skip = $('button.talk-skip');
      if (skip && !skip.classList.contains('voted')) { press(skip); say('กดข้ามบทพูด'); return; }
      if (document.querySelector('.cg-ret')) {
        if (window.__tn?.LOOT?.busy?.()) { say('⛏️ รอเก็บแร่ให้ครบก่อนออก'); return; }
        stopWalk(); await sleep(1500);
        if (cfg.ret === 'camp') { say('จบด่าน → กลับแคมป์'); await pressCamp(); }
        else { say('จบด่าน → กด Guild กลับกิลด์'); await pressGuild(); }
        return;
      }
      if (iDead()) return; // ตาย: ห้ามกดอะไรทั้งนั้น รอชุบหรือรอด่านจบ
      const autoOn = $('.ap-auto.on'); if (autoOn) { press(autoOn); say('ปิดออโต้เกม (บอทเดินตามเอง)'); return; }
      return; // เดินตาม + ปีก ทำในลูปเร็วด้านล่าง
    }
    if (cfg.lobby === 'leader') return leaderStep(g);
    if (cfg.lobby === 'join') return; // หาห้อง/จอย/กดพร้อม ทำในโมดูลจอยห้อง (ด้านล่าง)
    // ลูกห้อง: กดพร้อมเองผ่านข้อความเกม (กันปุ่มพร้อมไม่ขึ้น)
    { const rm = g.room, me = g.char?.name, seat = rm?.players?.find(x => x.name === me);
      if (rm && rm.state === 'open' && seat && !seat.ready && rm.players[0]?.name !== me && Date.now() - lob.readyAt > 4000) { lob.readyAt = Date.now(); send({ t: 'mReady', on: true }); say('กดพร้อม'); return; } }
    const leader = cfg.host.trim().toLowerCase();
    const acc = $('[data-testid=ri-accept]');
    if (acc) {
      const txt = (acc.closest('.ri-popup')?.innerText || '').toLowerCase();
      if (!leader || txt.includes(leader)) { press(acc); st.accepts++; say('รับคำเชิญ'); await sleep(1500); return; }
    }
    const rb = byText(['พร้อม', 'Ready', 'READY!']) || [...document.querySelectorAll('.seat-badge, [class*=seat-badg]')].find(b => vis(b) && b.tagName === 'BUTTON');
    if (rb) { press(rb); say('กดพร้อม'); await sleep(1500); return; }
    const room = g.room;
    if (room && room.state === 'open') return say('พร้อมแล้ว รอหัวหน้ากดเริ่ม');
    if (room) return say('ห้องกำลังนับถอยหลัง…');
    say(leader ? `รอคำเชิญจาก ${cfg.host}…` : 'รอคำเชิญ (รับทุกคน)…');
  }

  // นับรอบด่าน
  let inMis = false;
  setInterval(() => { try { const k = G()?.place?.kind === 'mission'; if (k && !inMis) { fw.lockId = null; if (cfg.on) st.runs++; } inMis = k; } catch (e) {} }, 1000);

  // ---------- ลูป ----------
  let busy = false;
  if (hub) hub.t.set('tn-loop', { fn: tick, every: 900, at: performance.now() + 1500 }); else setInterval(tick, 900);
  async function tick() {
    if (busy || !cfg.on) return; busy = true;
    try { await step(); } catch (e) { say('error: ' + e.message); } finally { busy = false; }
  }

  // ลูปเร็ว: เดินตาม 10 ครั้ง/วิ · ปีกแทรกเมื่อหมด
  let fbusy = false;
  const fast = async () => {
    if (fbusy) return;
    if (!cfg.on || G()?.place?.kind !== 'mission' || document.querySelector('.cg-ret') || $('button.talk-skip:not(.voted)')) { stopWalk(); return; }
    if (iDead()) { stopWalk(); fw.br = 'dead'; return say('💀 แกะตาย → รอเพื่อนชุบ (ไม่กดออก)'); }
    fbusy = true;
    const X = window.__tn?.over || {}; const R = (n, f) => (X[n] || f)(); try { if (await R('revert', revertTick)) return; const dg = await R('dodge', dodgeTick); let rv = false; if (!dg) { const g0 = G(), c0 = g0?.me?.combat || g0?.char, r0 = c0 ? c0.hp / (c0.mhp || 1) : 1; if (r0 >= 0.6) rv = await R('revive', reviveTick); } const hl = !rv && await R('heal', healTick); if (!dg && !rv && !hl && !(await R('attack', attackTick)) && !(await R('revive', reviveTick)) && !(await R('cleanse', cleanseTick)) && !(await R('wing', wingTick)) && !(await R('pacify', pacifyTick)) && !(await R('buff', buffTick))) R('follow', followTick); } catch (e) { say('error: ' + e.message); } finally { fbusy = false; }
  };
  if (hub) hub.t.set('tn-fast', { fn: fast, every: 100, at: performance.now() + 2000 }); else setInterval(fast, 100);

  window.__tn = { RVS, over: {}, api: { attackTick: () => attackTick(), G, players, myPos, castOn, SK, skReady, stopWalk, steer, seg, wide, plan, fw, holdKeys, OCT, followTick, say: (...a) => say(...a) }, MV, KEEP, iDead, cfg, st, fw, wingSt, HL, DG, PC, setBuffR: v => { BUFF_R = v; } };
  // ---------- เนเมซิส: จำท่าบอส + หลบเฉพาะทาง (จาก log รอบจริง) ----------
  // nAttack : เล็งตำแหน่งคน (start.pos+dir) ตกใน ~0.55 วิ รัศมี ~3.5m → ออกจากจุดตก ≥6m
  // cAttack : ลูกตก 6 ลูก ทุก 1 วิ ตามตำแหน่งคน รัศมี ~3m → ช่วง 7 วิ "เดินไม่หยุด" ก้าวละ 4.5m
  // GenesisSeed : ระเบิด ~30-36 วิหลังเกิด แรงสุด ~850 → อายุ >26 วิ ห่างให้ได้ 13m
  // chaosRay : ~5 วิต่อมา ลูกพลังวิ่งใส่ทุกคน (หลบไม่ได้) → เติมเลือดทุกคนให้เต็มก่อน
  (() => {
    const T = window.__tn; if (!T || T.NM) return;
    const A = T.api, DG = T.DG, cfg = T.cfg, HL = T.HL, st = T.st;
    const G = () => window.__12t?.game;
    const NM = { seeds: new Map(), kiteUntil: 0, kiteAt: 0, kiteSide: 1, rayUntil: 0, hlBak: null, nR: 6, cStep: 4.5, seedR: 13, seedAge: 26000, seen: {}, log: [] };
    try { NM.log = JSON.parse(localStorage.getItem('tn.nmlog') || '[]'); } catch (e) {}
    T.NM = NM;
    const inM = () => G()?.place?.kind === 'mission';
    const dead = () => { const m = G()?.me; return !!m && (m.dead || m.ghost || (m.hp != null && m.hp <= 0)); };
    const isBoss = a => a && /nemesis/i.test(a.name || '') ;
    function go(tx, tz, why, ms) { if (Date.now() < (DG.rayLock || 0) && !/เลเซอร์/.test(why || '')) return; DG.until = Date.now() + ms; DG.to = [tx, tz]; DG.why = why; st.dodges = (st.dodges || 0) + 1; }
    function away(sx, sz, dist, why, ms = 1000) {
      const p = A.myPos(); if (!p) return false;
      let dx = p.x - sx, dz = p.z - sz, l = Math.hypot(dx, dz);
      if (l >= dist) return false;
      if (l < 0.01) { const a = Math.random() * 6.28; dx = Math.cos(a); dz = Math.sin(a); l = 0; } else { dx /= l; dz /= l; }
      const need = dist - l + 0.8;
      for (const ang of [0, 0.52, -0.52, 1.05, -1.05, 1.57, -1.57, 2.4, -2.4]) {
        const c = Math.cos(ang), s = Math.sin(ang), ux = dx * c - dz * s, uz = dx * s + dz * c;
        const tx = p.x + ux * need, tz = p.z + uz * need;
        if (A.wide(p.x, p.z, tx, tz)) { go(tx, tz, why, ms); return true; }
      }
      return false;
    }
    function mates() { return A.players().filter(a => !(a.dead || a.ghost || a.hp <= 0)).map(a => a.root.position); }
    function bossPos() { const Ac = G()?.actors; for (const a of (Ac instanceof Map ? Ac.values() : Object.values(Ac || {}))) if (isBoss(a) && a.root?.position) return a.root.position; return null; }
    function note(m, a) {
      const k = (a.name || '?').split('|')[0] + ':' + m.a;
      if (NM.seen[k]) return; NM.seen[k] = 1;
      NM.log.push({ t: Date.now(), k, start: m.start || null }); NM.log = NM.log.slice(-200);
      try { localStorage.setItem('tn.nmlog', JSON.stringify(NM.log)); } catch (e) {}
    }
    const H = window.__12t?.netHandlers;
    if (H && !H.__tnNM) {
      H.__tnNM = 1; const oAct = H.act;
      H.act = function (m) {
        try {
          if (cfg.on && cfg.dodge && inM() && !dead()) {
            const g = G(), me = g?.me, a = g?.actors?.get?.(m.id), p = A.myPos(), s0 = m.start || {}, clip = m.a || '';
            if (a && me && p && a.kind === 'monster') {
              if (isBoss(a)) note(m, a);
              const ip = Array.isArray(s0.pos) && Array.isArray(s0.dir) && s0.dir.length === 3 ? { x: s0.pos[0] + s0.dir[0], z: s0.pos[2] + s0.dir[2] } : null;
              const tgt = s0.tid ?? s0.target;
              if (isBoss(a) && !/_hit$|_bolts$/.test(clip)) {
                if (/^cAttack/.test(clip)) { NM.kiteUntil = Date.now() + 7200; NM.kiteAt = 0; }
                else if (/chaosRay/.test(clip)) { NM.rayUntil = Date.now() + 7500; }
                if (ip && Math.hypot(ip.x - p.x, ip.z - p.z) < NM.nR) away(ip.x, ip.z, NM.nR, `หลบ ${clip} (จุดตก)`, 900);
                else if (tgt === me.id && /nAttack/.test(clip) && ip) away(ip.x, ip.z, NM.nR, `หลบ ${clip} ที่เล็งเรา`, 900);
              }
            }
          }
        } catch (e) {}
        return oAct?.apply(this, arguments);
      };
    }
    setInterval(() => {
      try {
        const now = Date.now();
        // chaosRay → เติมเลือดทุกคนให้เต็มก่อนโดน
        if (now < NM.rayUntil) { if (!NM.hlBak) { NM.hlBak = { top: HL.top, topMp: HL.topMp }; HL.top = 0.99; HL.topMp = 0.15; } }
        else if (NM.hlBak) { HL.top = NM.hlBak.top; HL.topMp = NM.hlBak.topMp; NM.hlBak = null; }
        if (!cfg.on || !cfg.dodge || !inM() || dead()) return;
        const g = G(), p = A.myPos(); if (!p) return;
        // GenesisSeed: นับอายุ
        const Ac = g.actors, live = new Set();
        for (const a of (Ac instanceof Map ? Ac.values() : Object.values(Ac || {}))) {
          if (!a || !/genesis/i.test(a.name || '') || !(a.hp > 0) || !a.root?.position) continue;
          live.add(a.id); if (!NM.seeds.has(a.id)) NM.seeds.set(a.id, now);
          const age = now - NM.seeds.get(a.id), q = a.root.position;
          if (age > NM.seedAge && Math.hypot(q.x - p.x, q.z - p.z) < NM.seedR && now >= DG.until) { away(q.x, q.z, NM.seedR + 1, `เมล็ดใกล้ระเบิด (${(age / 1000) | 0}วิ) → ถอย`, 1500); return; }
        }
        for (const id of [...NM.seeds.keys()]) if (!live.has(id)) NM.seeds.delete(id);
        // cAttack: เดินไม่หยุด ก้าวละ ~4.5m ทุก 0.85 วิ (ด้านข้างบอส) เกาะกลุ่มเพื่อนไว้
        if (now < NM.kiteUntil && now >= DG.until && now - NM.kiteAt > 850) {
          NM.kiteAt = now; const b = bossPos();
          let ox = b ? p.x - b.x : 1, oz = b ? p.z - b.z : 0; const ol = Math.hypot(ox, oz) || 1; ox /= ol; oz /= ol;
          let dx = -oz * NM.kiteSide, dz = ox * NM.kiteSide;
          const ms = mates(); if (ms.length) { const cx = ms.reduce((s, q) => s + q.x, 0) / ms.length, cz = ms.reduce((s, q) => s + q.z, 0) / ms.length; const cl = Math.hypot(cx - p.x, cz - p.z); if (cl > 10) { dx += 0.8 * (cx - p.x) / cl; dz += 0.8 * (cz - p.z) / cl; } }
          const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
          for (const sgn of [1, -1]) {
            const tx = p.x + dx * sgn * NM.cStep, tz = p.z + dz * sgn * NM.cStep;
            if (A.wide(p.x, p.z, tx, tz)) { go(tx, tz, 'ฝนลูกไฟ cAttack → เดินไม่หยุด', 800); if (sgn < 0) NM.kiteSide *= -1; break; }
          }
          if (Math.random() < 0.35) NM.kiteSide *= -1;
        }
      } catch (e) {}
    }, 150);
  })();
  // ---------- ยืนร่ายฮีล: Heal/All Heal ร่ายตอนเดินไม่ติด → มีคนเจ็บ + สกิลพร้อม = หยุดเดินแป๊บให้ร่ายจบ ----------
  // หลบท่าอันตราย (จุดตก nAttack / เมล็ดใกล้ระเบิด) ยังทำงานแม้กำลังยืนร่าย
  (() => {
    const T = window.__tn; if (!T || !T.NM || T.NM.hold) return;
    const A = T.api, NM = T.NM, HL = T.HL, DG = T.DG, cfg = T.cfg;
    const G = () => window.__12t?.game;
    NM.hold = { until: 0, free: 0, n: 0 };
    const HARD = /nAttack|ที่เล็งเรา|เมล็ดใกล้ระเบิด|chaos|genesis|ใกล้บอส/i;
    T.over.steer = function (x, z) {
      const now = Date.now();
      if (now < NM.hold.until && now - (T.revAt || 0) > 700 && !(now < DG.until && HARD.test(DG.why || ''))) { A.stopWalk(); return; }
      const o = T.over.steer; delete T.over.steer;
      try { return A.steer(x, z); } finally { T.over.steer = o; }
    };
    setInterval(() => {
      try {
        const g = G(), now = Date.now();
        if (!cfg.on || !cfg.heal || g?.place?.kind !== 'mission' || g?.char?.cls !== 'sheep') return;
        if (now < NM.hold.until || now < NM.hold.free) return;
        if (now - (T.revAt || 0) < 1500) return; // กำลังไปชุบเพื่อน → ไม่หยุดยืนฮีล
        const p = A.myPos(); if (!p) return;
        const HEAL = A.SK('shp_heal4', 'shp_heal3', 'shp_heal2', 'shp_heal1'), AH = A.SK('shp_allHeal2', 'shp_allHeal1');
        const cb = g.me?.combat || g.char, myR = cb.hp / (cb.mhp || 1), myM = (g.char.mp ?? 0) / (g.char.mmp || 1);
        const ms = A.players().filter(a => !(a.dead || a.ghost || a.hp <= 0) && a.maxHp).map(a => ({ r: a.hp / a.maxHp, d: a.root.position.distanceTo(p) }));
        const need = myR < HL.low || ms.some(m => m.r < HL.low) || (myM > HL.topMp && ms.some(m => m.r < HL.top && m.d <= HL.healR));
        if (!need) return;
        if (!(A.skReady(AH) || A.skReady(HEAL))) return;
        NM.hold.until = now + 1300; NM.hold.free = now + 1300 + 500; NM.hold.n++;
        A.stopWalk();
      } catch (e) {}
    }, 120);
  })();
  // ---------- เลเซอร์ chaosRay: ~4.5 วิหลังร่าย ลงวงแช่ตรงตำแหน่งทุกคน (ติ๊กทุก 0.25 วิ ค้างหลายวิ) ----------
  // → 3.6 วิหลังร่าย เริ่มวิ่งยาว ~10m ไปทางที่ห่างเพื่อน (วงเพื่อนก็ลงด้วย) · ลงแล้วห้ามเข้าใกล้วงทุกวง 6 วิ · ช่วงนี้ห้ามยืนร่ายฮีล
  (() => {
    const T = window.__tn; if (!T || !T.NM || T.NM.ray) return;
    const A = T.api, NM = T.NM, DG = T.DG, cfg = T.cfg, st = T.st;
    const G = () => window.__12t?.game;
    const RY = NM.ray = { at: 0, ran: false, pools: [], poolUntil: 0, runD: 10, poolR: 6.5, n: 0 };
    const inM = () => G()?.place?.kind === 'mission';
    const dead = () => { const m = G()?.me; return !!m && (m.dead || m.ghost || (m.hp != null && m.hp <= 0)); };
    const go = (tx, tz, why, ms) => { if (Date.now() < (DG.rayLock || 0) && !/เลเซอร์/.test(why || '')) return; DG.until = Date.now() + ms; DG.to = [tx, tz]; DG.why = why; st.dodges = (st.dodges || 0) + 1; };
    const actorsArr = () => { const Ac = G()?.actors; return Ac instanceof Map ? [...Ac.values()] : Object.values(Ac || {}); };
    // ตำแหน่งบอส (ทุกส่วนของเนเมซิส) — ห้ามหนีเข้าหาบอส ไม่งั้นติดขาบอส เลเซอร์แช่ตาย
    const bossPts = () => actorsArr().filter(a => a && /nemesis/i.test(a.name || '') && !(a.hp <= 0) && a.root?.position).map(a => ({ x: a.root.position.x, z: a.root.position.z, r: (a.radius || 3) + 6 }));
    function bestRun(p, avoid, dist, prevA = null, banA = null) {
      const bs = bossPts();
      const ms = A.players().filter(a => !(a.dead || a.ghost || a.hp <= 0)).map(a => a.root.position);
      const cx = ms.length ? ms.reduce((s, q) => s + q.x, 0) / ms.length : p.x, cz = ms.length ? ms.reduce((s, q) => s + q.z, 0) / ms.length : p.z;
      let best = null;
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8;
        for (const d of [dist, dist * 0.7]) {
          const tx = p.x + Math.cos(a) * d, tz = p.z + Math.sin(a) * d;
          if (!A.wide(p.x, p.z, tx, tz)) continue;
          let sc = d;
          for (const q of avoid) { const dd = Math.hypot(tx - q.x, tz - q.z); if (dd < 8) sc -= (8 - dd) * 3; }
          const dc = Math.hypot(tx - cx, tz - cz); if (dc > 16) sc -= (dc - 16) * 1.5;   // อย่าหนีจนหลุดระยะฮีล
          if (prevA != null) sc += 5 * Math.cos(a - prevA);   // วิ่งทางเดิมต่อ ไม่กลับหลังหัน (ให้เลเซอร์ไล่ไม่ทัน)
          if (banA != null && Math.cos(a - banA) > 0.7) sc -= 40;   // ทางนี้เพิ่งเดินติด → ห้ามซ้ำ
          for (const b of bs) {
            const db = Math.hypot(tx - b.x, tz - b.z), d0 = Math.hypot(p.x - b.x, p.z - b.z);
            if (db < b.r + 4) sc -= (b.r + 4 - db) * 6;          // จุดหมายใกล้บอส = แย่มาก
            if (db < d0) sc -= (d0 - db) * 2.5;                   // เดินเข้าหาบอส = หักคะแนน
            // เส้นทางตัดผ่านตัวบอส
            const vx = tx - p.x, vz = tz - p.z, L2 = vx * vx + vz * vz || 1, k = Math.max(0, Math.min(1, ((b.x - p.x) * vx + (b.z - p.z) * vz) / L2));
            const ds = Math.hypot(p.x + vx * k - b.x, p.z + vz * k - b.z); if (ds < b.r) sc -= (b.r - ds) * 8;
          }
          if (!best || sc > best.sc) best = { tx, tz, sc };
          break;
        }
      }
      return best;
    }
    const H = window.__12t?.netHandlers;
    if (H && !H.__tnRay) {
      H.__tnRay = 1; const oAct = H.act;
      H.act = function (m) {
        try {
          const a = G()?.actors?.get?.(m.id);
          if (a && /nemesis/i.test(a.name || '') && inM()) {
            if (m.a === 'chaosRay') { RY.at = Date.now(); RY.ran = false; RY.n++; }
            else if (m.a === 'chaosRay_bolts') {
              const ids = (m.start && m.start.ids) || [], me = G()?.me, pts = [];
              for (const id of ids) { const x = id === me?.id ? me : G()?.actors?.get?.(id); const q = x?.root?.position; if (q) pts.push({ x: q.x, z: q.z }); }
              const p = A.myPos(); if (p) pts.push({ x: p.x, z: p.z });
              RY.pools = pts; RY.poolUntil = Date.now() + 6500; RY.boltAt = Date.now(); if (!RY.at) RY.at = Date.now() - 4500;
            }
          }
        } catch (e) {}
        return oAct?.apply(this, arguments);
      };
    }
    setInterval(() => {
      try {
        const now = Date.now();
        if (!cfg.on || !cfg.dodge || !inM() || dead()) return;
        const p = A.myPos(); if (!p) return;
        const t = now - RY.at;
        // ช่วงเลเซอร์ → ห้ามยืนร่าย
        if (RY.at && t > 2500 && t < 11000 && NM.hold) { NM.hold.free = now + 400; NM.hold.until = 0; }
        // 3.4 วิหลังร่าย → วิ่งไม่หยุดจนเลเซอร์เลิกไล่ (เลเซอร์ล็อกเป้าวิ่งตามเรา ยืนนิ่ง = ตาย) · ไปทางเดิมต่อเนื่อง เลี้ยวเมื่อติดกำแพง
        const active = RY.at && t > 3400 && t < 14000 && (t < 12000 || now - (RY.boltAt || 0) < 1500);
        if (active) { DG.rayLock = now + 300; if (now >= DG.until || !/เลเซอร์/.test(DG.why || '')) RY.lastGo = 0; }   // ช่วงเลเซอร์: ท่าหลบอื่นห้ามแย่ง · ถึงจุดแล้วสั่งวิ่งต่อทันที ไม่ยืนรอ
        if (active) {
          // เดินติด (ขยับไม่ถึง 0.6m ใน 0.9 วิ) → ห้ามทางเดิม เลือกทางใหม่ทันที
          let ban = null;
          if (RY.lp && now - RY.lpAt > 900) { if (Math.hypot(p.x - RY.lp.x, p.z - RY.lp.z) < 0.6 && RY.dir != null) { ban = RY.dir; RY.dirAt = 0; RY.lastGo = 0; } RY.lp = { x: p.x, z: p.z }; RY.lpAt = now; }
          if (!RY.lp) { RY.lp = { x: p.x, z: p.z }; RY.lpAt = now; }
          if (now - (RY.lastGo || 0) > 900) {
            RY.lastGo = now; RY.ran = true;
            const avoid = A.players().map(a => ({ x: a.root.position.x, z: a.root.position.z })).concat(RY.pools || []);
            const b = bestRun(p, avoid, 7, RY.dirAt && now - RY.dirAt < 3000 ? RY.dir : null, ban);
            if (b) { RY.dir = Math.atan2(b.tz - p.z, b.tx - p.x); RY.dirAt = now; go(b.tx, b.tz, 'วิ่งหนีเลเซอร์ (ไม่หยุด)', 1300); }
          }
          return;
        }
        // วงแช่ลงแล้ว → ออกจากทุกวง
        if (now < RY.poolUntil && RY.pools.length) {
          let near = null, nd = 1e9;
          for (const q of RY.pools) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < nd) { nd = d; near = q; } }
          if (near && nd < RY.poolR && !(now < DG.until && /เลเซอร์/.test(DG.why || ''))) {
            const b = bestRun(p, RY.pools, RY.poolR + 2);
            if (b) go(b.tx, b.tz, 'หนีวงแช่เลเซอร์', 1500);
          }
        }
      } catch (e) {}
    }, 100);
  })();
  // ---------- กิ้งก่า (ตัวแบก + ล่อบอส): ไม่ตามเพื่อน ยืนบนวงรอบบอส ~18.5m (ยิงได้ 21m) · บัฟ FatalStrike อย่างเดียว ยิงธรรมดารัว · ลูกบอสในระยะช่วยยิงก่อน · แล้วหัว → ตัว ----------
  (() => {
    const T = window.__tn, A = T.api, cfg = T.cfg, st = T.st;
    const G = () => window.__12t?.game;
    const AT = T.CHM = { castAt: 0, tapAt: 0, tapN: 0, nearR: 20, rustyAt: 0, rustyId: null, want: 18.5, far: 21, close: 16, range: 21, ring: 18.5, spread: 5, spreadAt: 0, rustyEvery: 20000, tapGap: 350, tapMs: 150, useSpace: false };
    const nmA = a => `${a.name || ''} ${a.type || ''} ${a.key || ''}`;
    const isNem = a => /nemesis/i.test(nmA(a));
    const mobs = () => { const Ac = G()?.actors; return (Ac instanceof Map ? [...Ac.values()] : Object.values(Ac || {})).filter(a => a && a.kind === 'monster' && a.hp > 0 && a.root?.position && !a.noTarget); };
    const dead = () => { const m = G()?.me; return !!m && (m.dead || m.ghost || (m.hp != null && m.hp <= 0)); };
    const nemAll = () => { const Ac = G()?.actors; return (Ac instanceof Map ? [...Ac.values()] : Object.values(Ac || {})).filter(a => a && /nemesis/i.test(a.name || '') && !(a.hp <= 0) && a.root?.position); };
    // จุดกลางบอส: ส่วนเนเมซิสที่เลือดเยอะสุด (ร่างหลัก) ไม่งั้นเฉลี่ยทุกส่วน
    function bossC() { const ns = nemAll(); if (!ns.length) return null; const big = ns.slice().sort((a, b) => (b.maxHp || b.mhp || b.hp || 0) - (a.maxHp || a.mhp || a.hp || 0))[0]; return big.root.position; }
    function pick(p) {
      const ms = mobs(), dist = a => Math.hypot(a.root.position.x - p.x, a.root.position.z - p.z), by = arr => arr.sort((a, b) => dist(a) - dist(b))[0];
      const near = by(ms.filter(a => !isNem(a) && dist(a) <= AT.nearR)); if (near) return near;
      const nem = ms.filter(isNem);
      return by(nem.filter(a => /head/i.test(nmA(a)))) || by(nem.filter(a => /body|armor/i.test(nmA(a)))) || by(nem);
    }
    function tap() {
      if (Date.now() - AT.tapAt < AT.tapMs + Math.random() * 40 || Date.now() - AT.castAt < AT.tapGap) return;
      AT.tapAt = Date.now(); AT.tapN++;
      if (AT.useSpace) { const ev = d => document.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: 'Space', key: ' ', keyCode: 32, which: 32, bubbles: true })); ev(1); setTimeout(() => ev(0), 60 + Math.random() * 30); return; }
      const b = document.querySelector('.tc-attack'); if (!b) return;
      const o = { bubbles: true, cancelable: true, pointerId: 7300 + (AT.tapN++ % 50), pointerType: 'touch', isPrimary: false, button: 0, clientX: 1, clientY: 1 };
      b.setPointerCapture = () => {}; b.dispatchEvent(new PointerEvent('pointerdown', o)); setTimeout(() => b.dispatchEvent(new PointerEvent('pointerup', o)), 90 + Math.random() * 40);
    }
    async function use(code, why) {
      if (!code || !A.skReady(code) || Date.now() - AT.castAt < 350) return false;
      if (A.fw.walking) A.stopWalk();
      const ok = await A.castOn(code, G().me);
      if (ok) { AT.castAt = Date.now(); st.casts = (st.casts || 0) + 1; A.say('⚔️ ' + (G()?.world?.skills?.[code]?.name || code) + ' ← ' + why); }
      return ok;
    }
    const QF = () => A.SK('chm_quickFire5', 'chm_quickFire4', 'chm_quickFire3', 'chm_quickFire2', 'chm_quickFire1');
    const MS = () => A.SK('chm_massShot2', 'chm_massShot1');
    T.over.follow = function () { const g = G(); if (g?.char?.cls === 'chameleon' && g?.place?.kind === 'mission') { A.stopWalk(); return true; } const o = T.over.follow; delete T.over.follow; try { return A.followTick(); } finally { T.over.follow = o; } };
    T.over.attack = async function () {
      const g = G(), cls = g?.char?.cls;
      if (cls !== 'chameleon') return A.attackTick ? A.attackTick() : false;
      if (!cfg.on || g?.place?.kind !== 'mission' || dead()) return false;
      const p = A.myPos(); if (!p) return false;
      const t = pick(p); if (!t) { A.stopWalk(); A.say('🦎 ยืนรอบอส (ไม่ตามเพื่อน)'); return true; }
      const q = t.root.position, d = Math.hypot(q.x - p.x, q.z - p.z), nm = t.name || '?';
      if ((g.target?.id ?? g.target) !== t.id) g.target = t;
      // กิ้งก่า = ตัวแบก + ล่อบอส: ไม่ตามเพื่อน ยืนยิงห่างบอส 13-19m (ยิงได้ 20m) · ห่างเพื่อน ≥5m (ท่าบอสที่เล็งเราจะได้ไม่โดนเพื่อน)
      let nb = null, nbD = 1e9; for (const a of nemAll()) { const dd = Math.hypot(a.root.position.x - p.x, a.root.position.z - p.z); if (dd < nbD) { nbD = dd; nb = a; } }
      const mates = A.players().filter(a => !(a.dead || a.ghost || a.hp <= 0)).map(a => a.root.position);
      const close = mates.filter(m => Math.hypot(m.x - p.x, m.z - p.z) < AT.spread);
      // ยืนบนวงรอบตัวบอส รัศมี ~18.5m (ไกลแบบคนอื่น แต่ยังยิงถึง 21m) · ห่าง/ใกล้เกิน 2.5m → เดินไปจุดบนวงที่ใกล้สุดที่เดินไปได้
      const C = bossC(), dc = C ? Math.hypot(p.x - C.x, p.z - C.z) : null;
      AT.dbg = { t: Date.now(), me: [+p.x.toFixed(1), +p.z.toFixed(1)], C: C && [+C.x.toFixed(1), +C.z.toFixed(1)], dc: dc && +dc.toFixed(1), tgt: nm, d: +d.toFixed(1) };
      if (C && Math.abs(dc - AT.ring) > 2.5) {
        const base = Math.atan2(p.z - C.z, p.x - C.x);
        let go = null;
        for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1]) {
          const a = base + da, tx = C.x + Math.cos(a) * AT.ring, tz = C.z + Math.sin(a) * AT.ring;
          if (A.wide(p.x, p.z, tx, tz)) { go = [tx, tz]; break; }
        }
        if (!go) { const a = base, tx = C.x + Math.cos(a) * AT.ring, tz = C.z + Math.sin(a) * AT.ring, P = A.plan(p.x, p.z, tx, tz, 1); if (P && P.length) go = P[0]; }
        if (go) { A.steer(go[0], go[1]); A.say(`🦎 ไปยืนไกลบอส (ตอนนี้ ${dc.toFixed(1)}m → ${AT.ring}m)`); } else A.stopWalk();
        AT.dbg.act = 'ring';
      } else if (close.length && Date.now() - AT.spreadAt > 1500) {
        AT.spreadAt = Date.now();
        const cx = close.reduce((s, m) => s + m.x, 0) / close.length, cz = close.reduce((s, m) => s + m.z, 0) / close.length;
        // เดินด้านข้าง (รักษาระยะบอส) ไปฝั่งที่ห่างเพื่อน
        const bx = (p.x - q.x) / (d || 1), bz = (p.z - q.z) / (d || 1);
        let best = null;
        for (const sgn of [1, -1]) { const tx = p.x - bz * sgn * 4.5, tz = p.z + bx * sgn * 4.5; if (!A.wide(p.x, p.z, tx, tz)) continue; const sc = Math.hypot(tx - cx, tz - cz); if (!best || sc > best.sc) best = { tx, tz, sc }; }
        if (best && !(Date.now() < (T.DG.rayLock || 0))) { T.DG.until = Date.now() + 900; T.DG.to = [best.tx, best.tz]; T.DG.why = 'ล่อบอสออกห่างเพื่อน'; }
      } else { A.stopWalk(); A.say(`🦎 ยิง ${nm} ${d.toFixed(1)}m`); }
      // ใช้แค่บัฟ FatalStrike สกิลเดียว ที่เหลือยิงธรรมดารัวๆ (ดาเมจหลักมาจากยิงธรรมดา)
      if (d <= AT.range && await use(A.SK('chm_fatalStrike4', 'chm_fatalStrike3', 'chm_fatalStrike2', 'chm_fatalStrike1'), 'บัฟ FatalStrike')) return true;
      if (d <= AT.range) tap();
      return true;
    };
    // ยิงธรรมดารัวแยกจากลูปหลัก → ยิงต่อได้แม้กำลังเดินหลบฝนลูกไฟ (หยุดยิงเฉพาะตอนหลบท่าหนัก)
    const HARD = /nAttack|ที่เล็งเรา|เมล็ด|เลเซอร์|วงแช่|chaos/i;
    setInterval(() => {
      try {
        const g = G(); if (!cfg.on || g?.char?.cls !== 'chameleon' || g?.place?.kind !== 'mission' || dead()) return;
        if (Date.now() < T.DG.until && HARD.test(T.DG.why || '')) return;
        const p = A.myPos(), t = g.target && (g.target.root ? g.target : g.actors?.get?.(g.target)); if (!p || !t?.root || !(t.hp > 0)) return;
        const d = Math.hypot(t.root.position.x - p.x, t.root.position.z - p.z); if (d <= AT.range) tap();
      } catch (e) {}
    }, 60);
    setInterval(() => { try { if (AT.dbg && Date.now() - AT.dbg.t < 1500) { AT.log = (AT.log || []).concat([AT.dbg]).slice(-300); } } catch (e) {} }, 1000);
  })();
  (() => {
    // ---------- แกะเนเมซิส: ไม่เข้าใกล้บอส (ฮีลจากระยะ) + หลบไฟ chaosFire ร่าง 2 ----------
    // chaosFire: บอสพ่นไฟเป็นเส้นตรงจากตัวบอส ไปทาง start.dir (~30m) ลงจริง ~0.7 วิต่อมา → อยู่ใกล้เส้น < 4.5m = วิ่งออกด้านข้าง
    const T = window.__tn; if (!T || T.SHP) return;
    const A = T.api, DG = T.DG, cfg = T.cfg, st = T.st;
    const G = () => window.__12t?.game;
    const SP = T.SHP = { minR: 11, safeR: 14, fireW: 4.5, fireLen: 1.7, n: 0 };
    const inM = () => G()?.place?.kind === 'mission';
    const dead = () => { const m = G()?.me; return !!m && (m.dead || m.ghost || (m.hp != null && m.hp <= 0)); };
    const nemAll = () => { const Ac = G()?.actors; return (Ac instanceof Map ? [...Ac.values()] : Object.values(Ac || {})).filter(a => a && /nemesis/i.test(a.name || '') && !(a.hp <= 0) && a.root?.position); };
    function bossC() { const ns = nemAll(); if (!ns.length) return null; return ns.slice().sort((a, b) => (b.maxHp || b.mhp || b.hp || 0) - (a.maxHp || a.mhp || a.hp || 0))[0].root.position; }
    const go = (tx, tz, why, ms) => { if (Date.now() < (DG.rayLock || 0) && !/เลเซอร์/.test(why || '')) return; DG.until = Date.now() + ms; DG.to = [tx, tz]; DG.why = why; st.dodges = (st.dodges || 0) + 1; };
    function ringOut(p, C, R, why) {
      const base = Math.atan2(p.z - C.z, p.x - C.x);
      for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.8, -1.8, 2.3, -2.3]) {
        const a = base + da, tx = C.x + Math.cos(a) * R, tz = C.z + Math.sin(a) * R;
        if (A.wide(p.x, p.z, tx, tz)) { go(tx, tz, why, 1400); return true; }
      }
      return false;
    }
    function leader() {
      const g = G(), id = A.fw?.lockId; let L = id != null ? g?.actors?.get?.(id) : null;
      if (!L || !L.root) { const p = A.myPos(), ps = A.players(); if (!p || !ps.length) return null; L = ps.slice().sort((a, b) => a.root.position.distanceTo(p) - b.root.position.distanceTo(p))[0]; }
      return L;
    }
    // ตามหัวตี้ แต่ไม่ตามเข้าไปใกล้บอส
    const prevF = T.over.follow;
    T.over.follow = function () {
      try {
        const g = G();
        if (cfg.on && g?.char?.cls === 'sheep' && inM()) {
          const C = bossC(), p = A.myPos(), L = leader();
          if (C && p && L) {
            const dc = Math.hypot(p.x - C.x, p.z - C.z), lc = Math.hypot(L.root.position.x - C.x, L.root.position.z - C.z);
            if (dc < SP.safeR && lc < dc + 1) { A.stopWalk(); A.say('🐑 ยืนฮีลห่างบอส (ไม่ตามเข้าไป)'); return true; }
          }
        }
      } catch (e) {}
      if (prevF) return prevF();
      const o = T.over.follow; delete T.over.follow; try { return A.followTick(); } finally { T.over.follow = o; }
    };
    // หลบไฟ chaosFire (ทุกอาชีพ)
    const H = window.__12t?.netHandlers;
    if (H && !H.__tnFire) {
      H.__tnFire = 1; const oAct = H.act;
      H.act = function (m) {
        try {
          if (cfg.on && cfg.dodge && inM() && !dead() && m && m.a === 'chaosFire') {
            const s = m.start || {}, p = A.myPos();
            if (p && Array.isArray(s.pos) && Array.isArray(s.dir)) {
              const ax = s.pos[0], az = s.pos[2], dx = s.dir[0] * SP.fireLen, dz = s.dir[2] * SP.fireLen, L2 = dx * dx + dz * dz || 1;
              let u = ((p.x - ax) * dx + (p.z - az) * dz) / L2; u = Math.max(0, Math.min(1, u));
              const cx = ax + dx * u, cz = az + dz * u, dist = Math.hypot(p.x - cx, p.z - cz);
              if (dist < SP.fireW) {
                const l = Math.sqrt(L2), nx = -dz / l, nz = dx / l, side = ((p.x - cx) * nx + (p.z - cz) * nz) >= 0 ? 1 : -1;
                for (const sg of [side, -side]) { const step = SP.fireW + 2.5 - (sg === side ? dist : -dist), tx = p.x + nx * sg * step, tz = p.z + nz * sg * step; if (A.wide(p.x, p.z, tx, tz)) { go(tx, tz, 'หลบไฟ chaosFire (เส้นตรง)', 1100); SP.n++; break; } }
              }
            }
          }
        } catch (e) {}
        return oAct?.apply(this, arguments);
      };
    }
    // แกะเข้าใกล้บอสเกิน → ถอยออกไปยืนห่าง
    setInterval(() => {
      try {
        const g = G(); if (!cfg.on || !cfg.dodge || g?.char?.cls !== 'sheep' || !inM() || dead() || Date.now() < DG.until) return;
        if (Date.now() - (T.revAt || 0) < 1500) return; // กำลังไปชุบเพื่อน (ศพอาจอยู่ใกล้บอส) → ไม่ถอยออก
        const C = bossC(), p = A.myPos(); if (!C || !p) return;
        const dc = Math.hypot(p.x - C.x, p.z - C.z);
        if (dc < SP.minR) ringOut(p, C, SP.safeR, `ใกล้บอส ${dc.toFixed(0)}m → ถอยไปฮีลห่างๆ`);
      } catch (e) {}
    }, 150);
  })();
  (() => {
    // ---------- เก็บแร่ตอนจบด่าน: Meteorite (m_spm7) แย่งกันกด → ส่ง lootPick ทันทีที่หมดเวลาหน่วง แล้วรัวซ้ำจนได้ผล ----------
    const T = window.__tn || (window.__tn = {}); if (T.LOOT) return;
    const H = window.__12t?.netHandlers, net = window.__12t?.net; if (!H || !net) return;
    const LT = T.LOOT = { want: ['m_spm7'], on: true, lead: 0, frontLead: 150, gap: 60, span: 20000, log: [], got: 0, lost: 0, cur: null, errs: [] };
    try { LT.log = JSON.parse(localStorage.getItem('tn.lootlog') || '[]'); } catch (e) {}
    // ส่งตรง (ไม่ผ่านตัวกั้น)
    const rawSend = net.send.bind(net);
    const send = m => { try { rawSend(m); } catch (e) {} };
    // ยังเก็บแร่ไม่ครบ → ห้ามออกจากด่าน (กันบอท/ปุ่มกด Guild/แคมป์ ตัดจบก่อนเก็บก้อนที่เหลือ)
    const busy = () => { const j = LT.cur; return !!(j && !j.done && Date.now() < (j.until || 0)); };
    LT.busy = busy;
    if (!net.__tnLootGuard) {
      net.__tnLootGuard = 1;
      const oSend = net.send;
      net.send = function (m) {
        try { if (m && m.t === 'missionReturn' && busy()) { if (Date.now() - (LT.blockSay || 0) > 1500) { LT.blockSay = Date.now(); try { T.api?.say?.('⛏️ ยังเก็บแร่ไม่ครบ รอก่อนค่อยออก'); } catch (e) {} } return; } } catch (e) {}
        return oSend.apply(this, arguments);
      };
    }
    const save = x => { LT.log.push(x); LT.log = LT.log.slice(-30); try { localStorage.setItem('tn.lootlog', JSON.stringify(LT.log)); } catch (e) {} };
    const hasFree = () => { const b = window.__12t?.game?.char?.bag; return !Array.isArray(b) || b.some(s => !s); };
    function fire(job) {
      if (job.done || Date.now() > job.until) return;
      job.n++;
      // ทีละคำสั่ง: ส่งแล้วรอเกมตอบ (ได้/ไม่ได้/error) ก่อนส่งอันต่อไป — ไม่รัวช่องเดิมซ้อน (ช่องที่มีหลายก้อนจะเก็บซ้ำจนครบจำนวน)
      if (job.pend && Date.now() - job.pend.at > 1500) job.pend = null; // เงียบเกิน 1.5 วิ → ส่งใหม่
      if (!job.pend && Date.now() >= (job.pauseUntil || 0) && job.q.length) { job.pend = { slot: job.q[0], at: Date.now() }; send({ t: 'lootPick', id: job.id, slot: job.q[0] }); }
      if (!job.q.length) { job.done = true; return; }
      const late = Date.now() - (job.t0 + job.open) > 1200;
      setTimeout(() => fire(job), late ? 120 : (job.gap || LT.gap));
    }
    const oEnd = H.missionEnd;
    H.missionEnd = function (m) {
      try {
        const L = m && m.loot;
        if (L && Array.isArray(L.items)) {
          save({ t: Date.now(), id: L.id, delay: L.delay, items: L.items.map((x, i) => ({ id: x.id, n: x.n, slot: x.slot ?? i, r: x.result })) });
          const slots = L.items.map((x, i) => ({ id: x.id, slot: x.slot ?? i })).filter(x => LT.want.includes(x.id)).map(x => x.slot);
          // คิวเก็บ: ช่องละ n ครั้งตามจำนวนก้อนในช่อง (เดิมเก็บช่องละครั้งเดียว ก้อนที่เหลือหลุด)
          const q = []; L.items.forEach((x, i) => { if (LT.want.includes(x.id)) for (let k = 0; k < Math.max(1, +(x.n || 1)); k++) q.push(x.slot ?? i); });
          q.sort((a, b) => b - a); // คนส่วนใหญ่แย่งช่องแรก ๆ → เราเริ่มจากช่องท้ายก่อน
          if (LT.on && slots.length) {
            if (!hasFree()) T.api?.say?.('⚠️ กระเป๋าเต็ม เก็บแร่ไม่ได้!');
            const job = LT.cur = { id: L.id, slots, q: q.slice(0, window.__12t?.game?.world?.rewards?.loot?.maxPicks || 7), tries: {}, pend: null, res: {}, n: 0, done: false, t0: Date.now(), rows: Array.isArray(m.rows) ? m.rows.length : 5 };
            // หน้าจบด่าน: ผล 4 วิ → คะแนน 3 วิ (แพ้ 1 วิ) → หน้าเก็บของ แล้วต้องรออีก delay วิ ถึงกดได้ → เริ่มรัวก่อนนิดนึง
            const open = ((m.ok ? 7 : 5) + (Number(L.delay) || 0)) * 1000;
            // เริ่มยิงก่อนหน้าเก็บของเปิด 0.3 วิ แล้วรัวทุก 90ms จนเซิร์ฟรับ → ได้ทันทีที่เซิร์ฟเปิดให้เก็บ (ช่องท้ายก่อน)
            // เริ่มกดแทบทันทีที่หน้าเก็บของเปิด (0–0.03 วิ) แล้วรัวทุก 60ms
            // แร่อยู่ช่องหน้า (ช่อง 1–2) = ทุกคนแย่งช่องนี้ก่อน → เริ่มยิงก่อนหน้าเก็บของเปิด 0.15 วิ แล้วรัวถี่ขึ้น (ส่งก่อนเปิดเซิร์ฟตีกลับเฉย ๆ ไม่เสียอะไร)
            const front = Math.min(...q) <= 1;
            job.gap = front ? 40 : LT.gap;
            const wait = Math.max(0, open - (front ? LT.frontLead : LT.lead) + Math.random() * 30);
            job.open = open; job.until = Date.now() + wait + LT.span;
            setTimeout(() => fire(job), wait);
            try { T.api?.say?.('⛏️ เจอแร่ Meteorite ' + slots.length + ' ช่อง → รอ ' + (wait / 1000).toFixed(1) + ' วิ แล้วกด'); } catch (e) {}
          }
        }
      } catch (e) {}
      return oEnd?.apply(this, arguments);
    };
    const oPick = H.lootPick;
    H.lootPick = function (m) {
      try {
        const j = LT.cur;
        if (j && m && m.id === j.id && j.slots.includes(m.slot) && m.result != null && m.result !== 1) {
          j.res[m.slot] = m.result; j.pend = null;
          const qi = j.q.indexOf(m.slot);
          if (m.result === 2) { LT.got++; if (qi >= 0) j.q.splice(qi, 1); j.pauseUntil = Date.now() + 600; j.gap = 120; } // เก็บได้แล้ว: เว้นแค่ 0.6 วิ (เดิม 2.6 วิ ช้าไป ก้อนถัดไปโดนแย่ง) แล้วยิงก้อนถัดไปทุก 0.12 วิ
          else { LT.lost++; j.q = j.q.filter(s => s !== m.slot); j.pauseUntil = 0; } // โดนแย่งแล้ว = ช่องนั้นหมด → ข้ามไปช่องถัดไปทันที ไม่ยิงซ้ำ
          if (!j.q.length) j.done = true; else if (m.result !== 2) setTimeout(() => fire(j), 0);
          save({ t: Date.now(), pick: m.slot, result: m.result, ms: Date.now() - j.t0, tries: j.n });
          try { T.api?.say?.(m.result === 2 ? '⛏️ ได้แร่ Meteorite!' : '😢 แร่โดนแย่ง (result ' + m.result + ')'); } catch (e) {}
        }
      } catch (e) {}
      return oPick?.apply(this, arguments);
    };
    const oErr = H.error;
    H.error = function (m) {
      try { const j = LT.cur; if (j && m && m.req === 'lootPick' && !j.done) { const ms = Date.now() - j.t0; if (!j.errs) j.errs = {}; const k = m.code || m.text || '?'; if (!j.errs[k]) { j.errs[k] = ms; save({ t: Date.now(), err: k, ms }); } j.lastErr = ms; j.pend = null; } } catch (e) {}
      return oErr?.apply(this, arguments);
    };
    // ระบบทอย need/greed (ถ้าแร่มาทางนี้) → กด need ทันที
    const oRoll = H.lootRoll;
    H.lootRoll = function (m) {
      try {
        if (LT.on && m && Array.isArray(m.items)) {
          save({ t: Date.now(), roll: m.id, items: m.items.map(x => ({ id: x.id, idx: x.idx })) });
          for (const x of m.items) if (LT.want.includes(x.id)) send({ t: 'lootRollChoose', id: m.id, idx: x.idx, need: true });
        }
      } catch (e) {}
      return oRoll?.apply(this, arguments);
    };
  })();
  (() => {
    // ---------- จอยห้องคนอื่นเอง (วนลูป): เดินไปแพนด้าแดง → หาห้องเนเมซิสที่มีคนแล้ว → จอย → กดพร้อม → รอหัวห้องกดเริ่ม (ไม่ออกเอง) → จบด่านกลับมาหาห้องใหม่ ----------
    // ถ้าเรากลายเป็นหัวห้อง → ออกแล้วหาห้องใหม่
    const T = window.__tn; if (!T || T.JOIN) return;
    const G = () => window.__12t?.game, net = window.__12t?.net; if (!net) return;
    const J = T.JOIN = { bl: new Map(), at: 0, joinedAt: 0, every: 1500, n: 0, busy: false, near: 2.6, walking: false, kickBl: new Map(), kickUntil: 0, last: null, selfLeaveAt: 0 };
    const leave = () => { J.selfLeaveAt = Date.now(); net.send({ t: 'mLeave' }); };
    // ตัวเราเอง (บอทหลายจอ): ชื่อที่ใส่ในช่อง "ตัวเรา" + ชื่อที่จอในเครื่องนี้จดไว้เอง → ไม่จอยห้องเดียวกัน
    const mates = () => { const me = (G()?.char?.name || '').toLowerCase(); let auto = []; try { auto = JSON.parse(localStorage.getItem('tn.mateAuto') || '[]'); } catch (e) {} return [...new Set(String(T.cfg.mates || '').split(/[,،\n]+/).concat(auto).map(x => x.trim().toLowerCase()).filter(x => x && x !== me))]; };
    setInterval(() => { try { const me = G()?.char?.name; if (!me) return; const a = JSON.parse(localStorage.getItem('tn.mateAuto') || '[]'); if (!a.includes(me)) { a.push(me); localStorage.setItem('tn.mateAuto', JSON.stringify(a.slice(-12))); } } catch (e) {} }, 10000);
    const hasMate = room => { const ms = mates(); return ms.length && (room?.players || []).some(p => ms.includes(String(p.name || '').toLowerCase())); };
    const say = (...a) => { try { T.api.say(...a); } catch (e) {} };
    const mis = () => [Number(T.cfg.mis) || 947];
    // แพนด้าแดง (บอร์ดภารกิจ) ในแมพกิลด์
    function panda() {
      const g = G(), m = g?.place?.map?.meta, p = T.api.myPos(); if (!m || !p) return null;
      const n = (m.npcs || []).find(x => /redpanda/i.test(x.name || '') || /RedPanda/i.test(x.command || ''));
      if (!n || !Array.isArray(n.pos)) return null;
      return { x: n.pos[0], z: n.pos[2], d: Math.hypot(n.pos[0] - p.x, n.pos[2] - p.z) };
    }
    // เดินไปแพนด้าด้วยระบบเดินของแผนที่ (เหมือนกด M แล้วคลิก) — หาทางเอง ไม่ชนของ
    const mapKey = (code, k) => { dispatchEvent(new KeyboardEvent('keydown', { code, key: k, bubbles: true })); setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', { code, key: k, bubbles: true })), 80); };
    const walkPt = (x, z) => {
      const pl = document.querySelector('.am-view'), g = G(); if (!pl || !g) return false;
      pl.setPointerCapture = () => {};
      const id = 'tnw' + Date.now(); g.actors.set(id, { id, root: { position: { x, y: 0, z } } });
      const el = document.createElement('i'); el.dataset.walk = 'point:' + id; pl.appendChild(el);
      const o = { bubbles: true, pointerId: 9081, button: 0, isPrimary: true, clientX: 1, clientY: 1 };
      try { el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o)); } finally { el.remove(); g.actors.delete(id); }
      return true;
    };
    const W = { at: 0, mapAt: 0, last: null, moveAt: 0 };
    setInterval(() => {
      try {
        const g = G(), cfg = T.cfg, A = T.api;
        const want = cfg.on && cfg.lobby === 'join' && g?.place && g.place.kind !== 'mission' && !(g.room && g.room.id !== J.ghost && g.room.players?.some(x => x.name === g.char?.name)) && !T.LOOT?.busy?.();
        const pd = want ? panda() : null;
        if (pd && pd.d > J.near) {
          const p = A.myPos(), now = Date.now();
          if (!W.last || Math.hypot(p.x - W.last.x, p.z - W.last.z) > 0.3) { W.last = { x: p.x, z: p.z }; W.moveAt = now; }
          // จุดหมาย: หน้าแพนด้า ห่าง 1.5m ฝั่งที่เรายืน (ไม่เดินชนตัวแพนด้า)
          const k = 1.5 / Math.max(0.01, pd.d), tx = pd.x + (p.x - pd.x) * k, tz = pd.z + (p.z - pd.z) * k;
          if (!J.walking || now - W.moveAt > 2500 || now - W.at > 8000) {
            if (!document.querySelector('.am-view')) { if (now - W.mapAt > 3000) { W.mapAt = now; mapKey('KeyM', 'm'); } }
            else { W.at = now; W.moveAt = now; walkPt(tx, tz); if (document.querySelector('.am-view')?.offsetParent) setTimeout(() => { if (document.querySelector('.am-view')?.offsetParent) mapKey('KeyM', 'm'); }, 400); }
          }
          if (!J.walking) W.start = now; J.walking = true; say(`🐼 เดินไปแพนด้าแดง ${pd.d.toFixed(1)}m`);
        } else if (J.walking) { J.walking = false; }
      } catch (e) {}
    }, 200);
    async function tick() {
      const g = G(), cfg = T.cfg;
      if (!cfg.on || cfg.lobby !== 'join' || !g?.place) return;
      if (g.place.kind === 'mission') { J.joinedAt = 0; J.last = null; return; }
      if (T.LOOT?.busy?.()) return;
      const now = Date.now(), me = g.char?.name;
      // ห้องค้างในเครื่อง (เรากดออกเองแล้วแต่เกมยังจำห้องไว้) → ถ้าไม่มีที่นั่งเรา หรือนับถอยหลังค้างเกิน 3 วิ → เช็กกับเซิร์ฟ
      let rm = g.room && g.room.id !== J.ghost && g.room.players?.some(x => x.name === me) ? g.room : null;
      if (rm && rm.state !== 'open') { if (!J.cdAt || J.cdRoom !== rm.id) { J.cdAt = now; J.cdRoom = rm.id; } if (now - J.cdAt > 3000) { J.cdAt = now; try { const r = await net.request({ t: 'mList' }, ['mList']); const x = (r?.rooms || []).find(y => y.id === rm.id); if (!x || !x.players?.some(y => y.name === me)) { J.ghost = rm.id; rm = null; say('ออกจากห้องแล้ว → หาห้องใหม่'); } } catch (e) {} } }
      // จดห้องล่าสุด → ห้องหายไปตอนยังเปิดรออยู่ + เราไม่ได้กดออกเอง = โดนเตะ → รอก่อนแล้วไม่กลับห้องนั้นอีก
      if (rm) J.last = { id: rm.id, state: rm.state, owner: rm.owner };
      else if (J.last) {
        if (J.last.state === 'open' && now - J.selfLeaveAt > 6000) { J.kickUntil = now + (Number(cfg.kickWait) || 10) * 1000; J.kickBl.set(J.last.id, now); say(`👢 โดน ${J.last.owner || 'หัวห้อง'} เตะออก → รอ ${Number(cfg.kickWait) || 10} วิ แล้วหาห้องอื่น (ไม่กลับห้องนี้)`); }
        J.last = null;
      }
      if (rm) {
        // บอทเราอีกตัวอยู่ห้องเดียวกัน → ตัวที่นั่งหลังออกไปหาห้องอื่น (ไม่แย่งแร่กันเอง)
        if (rm.state === 'open' && hasMate(rm)) { const ms = mates(), ps = rm.players || [], myI = ps.findIndex(x => x.name === me), mI = ps.findIndex(x => ms.includes(String(x.name || '').toLowerCase())); if (myI > mI && now - J.at > 3000) { J.at = now; J.bl.set(rm.id, now); leave(); say(`บอทเรา (${ps[mI]?.name}) อยู่ห้องนี้แล้ว → ออกไปหาห้องอื่น`); return; } }
        if (!mis().includes(Number(rm.mission))) { if (now - J.at > 3000) { J.at = now; leave(); say('ห้องนี้ไม่ใช่เนเมซิส → ออก'); } return; }
        if (!J.joinedAt) J.joinedAt = now;
        const seat = rm.players?.find(x => x.name === me);
        if (rm.state === 'open' && rm.players?.[0]?.name === me) {   // คนอื่นออกหมด เหลือเราเป็นเจ้าของ → ออกไปหาห้องใหม่
          if (now - J.at > 3000) { J.at = now; J.bl.set(rm.id, now); leave(); say('กลายเป็นเจ้าของห้อง → ออกไปหาห้องใหม่'); }
          return;
        }
        if (rm.state === 'open' && seat && !seat.ready && now - J.at > 3000) { J.at = now; net.send({ t: 'mReady', on: true }); say('เข้าห้องแล้ว → กดพร้อม'); return; }
        say(rm.state === 'open' ? `รอหัวห้อง ${rm.owner} กดเริ่ม (${rm.players?.length || '?'}/${rm.cap || '?'})` : 'ห้องกำลังนับถอยหลัง…');
        return;
      }
      J.joinedAt = 0;
      if (now < J.kickUntil) { say(`👢 โดนเตะ → รออีก ${Math.ceil((J.kickUntil - now) / 1000)} วิ ค่อยหาห้องใหม่`); return; }
      // ต้องเดินไปถึงแพนด้าแดงก่อน แล้วเปิดบอร์ดภารกิจ กดเลือกห้อง + กดเข้าร่วม เหมือนคนเล่น
      const pd = panda();
      if (pd && pd.d > J.near + 0.8) { J.boardAt = 0; if (!(W.start && now - W.start > 60000)) return; }   // ยังเดินไม่ถึง (เกิน 60 วิค่อยลองจากตรงนี้)
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const board = () => document.querySelector('.room-row') || joinBtn();
      // เปิดบอร์ด: คุยกับแพนด้าแดง (ระบบเดินของแผนที่ → npc:ชื่อ เดินไปแล้วเปิดคุยให้เอง)
      if (!board()) {
        if (now - (J.talkAt || 0) < 4000) return;
        J.talkAt = now;
        const nm = (G()?.place?.map?.meta?.npcs || []).find(x => /redpanda/i.test(x.name || '') || /RedPanda/i.test(x.command || ''))?.name || 'RedPanda';
        if (!document.querySelector('.am-view')) { mapKey('KeyM', 'm'); await sleep(700); }
        const pl = document.querySelector('.am-view');
        if (pl) {
          pl.setPointerCapture = () => {};
          const el = document.createElement('i'); el.dataset.walk = 'npc:' + nm; pl.appendChild(el);
          const o = { bubbles: true, pointerId: 9082, button: 0, isPrimary: true, clientX: 1, clientY: 1 };
          try { el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o)); } finally { el.remove(); }
          if (pl.offsetParent) setTimeout(() => { if (document.querySelector('.am-view')?.offsetParent) mapKey('KeyM', 'm'); }, 400);
        }
        say('🐼 คุยกับแพนด้าแดง เปิดบอร์ดภารกิจ');
        return;
      }
      if (!J.boardAt) J.boardAt = now;
      if (now - J.at < J.every) return; J.at = now;
      let r; try { r = await net.request({ t: 'mList' }, ['mList']); } catch (e) { say('ดูรายการห้องไม่ได้: ' + (e?.message || e)); return; }
      for (const [id, t] of J.bl) if (now - t > 120000) J.bl.delete(id);
      for (const [id, t] of J.kickBl) if (now - t > 180000) J.kickBl.delete(id);   // ห้องที่เตะเรา งดกลับ 3 นาที
      const rooms = (r?.rooms || []).filter(x => mis().includes(Number(x.mission)) && !x.priv && !x.locked && x.state === 'open' && (x.players?.length || 0) >= 1 && x.players.length < (x.cap || 12) && !J.bl.has(x.id) && !J.kickBl.has(x.id) && !hasMate(x))
        .sort((a, b) => b.players.length - a.players.length);
      if (!rooms.length) { say('ยังไม่มีห้องเนเมซิสในบอร์ด… รอดูใหม่'); return; }
      const x = rooms[0];
      const row = document.querySelector(`.room-row[data-room="${x.id}"]`);
      if (row) {
        row.click(); await sleep(350);
        const jb = joinBtn();
        if (jb && !jb.disabled) { jb.click(); J.n++; J.joinedAt = Date.now(); say(`กดเข้าร่วมห้อง ${x.owner} (${x.players.length + 1}/${x.cap})`); return; }
      }
      // ห้องไม่โผล่ในบอร์ด (คนละแท็บ/ยังไม่อัปเดต) เกิน 5 วิ → ยืนอยู่หน้าแพนด้าแล้ว ส่งคำสั่งเข้าร่วมแบบเดียวกับปุ่ม
      if (now - J.boardAt < 5000) { say(`หาห้อง ${x.owner} ในบอร์ด…`); return; }
      try { await net.request({ t: 'mJoin', room: x.id }, ['mRoom']); J.n++; J.joinedAt = Date.now(); say(`เข้าร่วมห้อง ${x.owner} (${x.players.length + 1}/${x.cap})`); }
      catch (e) { J.bl.set(x.id, now); say('จอยไม่ได้: ' + (e?.message || e?.code || e)); }
    }
    // ปุ่มเข้าร่วมบนบอร์ด (รูป button_join)
    function joinBtn() { return [...document.querySelectorAll('button, [role=button], .gbtn, div')].find(el => { if (!el.offsetParent) return false; const bg = el.style?.backgroundImage || ''; const im = el.querySelector?.(':scope > img')?.src || ''; return /button_join(?!_h)/.test(bg) || /button_join(?!_h)/.test(im) || (/เข้าร่วม|^Join$/.test((el.textContent || '').trim()) && el.tagName === 'BUTTON'); }); }
    setInterval(() => { if (J.busy) return; J.busy = true; tick().catch(() => {}).finally(() => { J.busy = false; }); }, 1500);
  })();

  // ---------- UI ----------
  const box = document.createElement('div');
  box.id = 'tn-bot';
  box.style.cssText = 'position:fixed;right:8px;top:64px;z-index:99999;background:rgba(14,20,30,.92);color:#e6eef5;font:12px/1.4 sans-serif;padding:7px 9px;border-radius:8px;min-width:190px;box-shadow:0 2px 8px #0008;user-select:none';
  box.innerHTML = `
    <div id="tf-h" style="cursor:move;font-weight:bold;display:flex;justify-content:space-between;gap:8px">
      <span id="tf-title">บอทเดินตาม</span><span id="tf-min" style="cursor:pointer;padding:0 4px">–</span></div>
    <div id="tf-body">
      <button id="tf-go" style="width:100%;margin:5px 0;padding:4px;border:0;border-radius:5px;font-weight:bold;cursor:pointer"></button>
      <label style="display:block">ห้อง: <select id="tn-lobby"><option value="join">หาห้องคนอื่นจอยเอง (วนลูป)</option><option value="member">รอคำเชิญ (ลูกห้อง)</option><option value="leader">ฉันเปิดห้อง+เชิญ+เริ่ม</option></select></label>
      <div id="tn-lead-box" style="margin:2px 0 4px 8px">
        ด่าน: <select id="tn-mis"><option value="947">947 เนเมซิส</option><option value="2947">2947 บอสกิลด์ 7</option></select><br>
        เชิญ (คั่นด้วย ,): <input id="tn-team" style="width:100%;box-sizing:border-box" placeholder="ชื่อตุ่น, ชื่อแกะ">
      </div>
      <div id="tn-join-box" style="margin:2px 0 4px 8px">
        บอทตัวอื่นของเรา (ไม่จอยห้องเดียวกัน): <input id="tn-mates" style="width:100%;box-sizing:border-box" placeholder="ชื่อตัวอื่น คั่นด้วย ,">
        โดนเตะแล้วรอ <input id="tn-kickw" type="number" style="width:40px"> วิ
      </div>
      <div id="tn-mem-box" style="margin:2px 0 4px 8px">รับเชิญจาก: <input id="tn-host" style="width:100%;box-sizing:border-box" placeholder="ว่าง = รับทุกคน"></div>
      <label style="display:block">ในด่าน: <select id="tf-mode"><option value="follow">เดินตาม</option><option value="stay">ยืนอยู่กับที่</option></select></label>
      <label style="display:block">ตามใคร<br>
        <select id="tf-lead" style="width:100%;box-sizing:border-box;margin-top:2px"></select></label>
      <label style="display:block;margin-top:4px">จบด่าน: <select id="tf-ret"><option value="guild">กลับกิลด์</option><option value="camp">กลับแคมป์</option></select></label>
      <details style="margin-top:4px;color:#aab"><summary style="cursor:pointer">⚙ ขั้นสูง</summary>
      <label style="display:block"><input type="checkbox" id="tf-dodge"> หลบเมื่อโดนเล็ง/รุม</label>
      <label style="display:block"><input type="checkbox" id="tf-pots"> กินยา</label>
      <label style="display:block"><input type="checkbox" id="tf-rev"> ชุบเพื่อน</label>
      <label style="display:block"><input type="checkbox" id="tf-heal"> ฮีล</label>
      <label style="display:block"><input type="checkbox" id="tf-buff"> บัฟ</label>
      <label style="display:block"><input type="checkbox" id="tf-wing"> ปีก</label>
      <label style="display:block"><input type="checkbox" id="tf-pac"> Pacify</label>
      </details>
      <div id="tf-pm" style="color:#fc8"></div>
      <div id="tf-st" style="margin-top:5px;color:#9fd"></div>
      <div id="tf-n" style="color:#aab"></div>
    </div>`;
  const mount = () => { if (!box.isConnected && document.body) window.__txL().appendChild(box); };
  mount(); setInterval(mount, 3000);
  const goBtn = box.querySelector('#tf-go'), lead = box.querySelector('#tf-lead'), wingCb = box.querySelector('#tf-wing');
  { const lb = box.querySelector('#tn-lobby'), ms2 = box.querySelector('#tn-mis'), tm = box.querySelector('#tn-team'), hs = box.querySelector('#tn-host');
    const sync = () => { box.querySelector('#tn-join-box').style.display = cfg.lobby === 'join' ? '' : 'none'; box.querySelector('#tn-lead-box').style.display = cfg.lobby === 'leader' ? '' : 'none'; box.querySelector('#tn-mem-box').style.display = cfg.lobby === 'member' ? '' : 'none'; };
    lb.value = cfg.lobby; ms2.value = cfg.mis; tm.value = cfg.team; hs.value = cfg.host; sync();
    lb.addEventListener('change', () => { cfg.lobby = lb.value; ls('lobby', cfg.lobby); sync(); });
    ms2.addEventListener('change', () => { cfg.mis = ms2.value; ls('mis', cfg.mis); });
    { const mt = box.querySelector('#tn-mates'), kw = box.querySelector('#tn-kickw'); mt.value = cfg.mates; kw.value = cfg.kickWait;
      mt.addEventListener('input', () => { cfg.mates = mt.value; ls('mates', mt.value); }); mt.addEventListener('keydown', e => e.stopPropagation(), true);
      kw.addEventListener('change', () => { cfg.kickWait = Math.max(0, +kw.value || 0); ls('kickWait', String(cfg.kickWait)); }); kw.addEventListener('keydown', e => e.stopPropagation(), true); }
    for (const [el, k] of [[tm, 'team'], [hs, 'host']]) { el.addEventListener('input', () => { cfg[k] = el.value; ls(k, el.value); }); el.addEventListener('keydown', e => e.stopPropagation(), true); }
  }
  const modeSel = box.querySelector('#tf-mode'); modeSel.value = cfg.mode; modeSel.addEventListener('change', () => { cfg.mode = modeSel.value; ls('mode', cfg.mode); fw.anchor = null; stopWalk(); });
  const retSel = box.querySelector('#tf-ret'); retSel.value = cfg.ret; retSel.addEventListener('change', () => { cfg.ret = retSel.value; ls('ret', cfg.ret); });
  const dgCb = box.querySelector('#tf-dodge'); dgCb.checked = cfg.dodge; dgCb.addEventListener('change', () => { cfg.dodge = dgCb.checked; ls('dodge', cfg.dodge ? '1' : '0'); });
  const pcCb = box.querySelector('#tf-pac'); pcCb.checked = cfg.pacify; pcCb.addEventListener('change', () => { cfg.pacify = pcCb.checked; ls('pacify', cfg.pacify ? '1' : '0'); });
  const hlCb = box.querySelector('#tf-heal'); hlCb.checked = cfg.heal; hlCb.addEventListener('change', () => { cfg.heal = hlCb.checked; ls('heal', cfg.heal ? '1' : '0'); });
  const bfCb = box.querySelector('#tf-buff'); bfCb.checked = cfg.buff; bfCb.addEventListener('change', () => { cfg.buff = bfCb.checked; ls('buff', cfg.buff ? '1' : '0'); });
  const revCb = box.querySelector('#tf-rev'); revCb.checked = cfg.revive; revCb.addEventListener('change', () => { cfg.revive = revCb.checked; ls('revive', cfg.revive ? '1' : '0'); });
  const potCb = box.querySelector('#tf-pots'); potCb.checked = cfg.pots; potCb.addEventListener('change', () => { cfg.pots = potCb.checked; ls('pots', cfg.pots ? '1' : '0'); });
  wingCb.checked = cfg.wing; wingCb.addEventListener('change', () => { cfg.wing = wingCb.checked; ls('wing', cfg.wing ? '1' : '0'); });
  // รายชื่อจากห้อง/ตี้ (เลือกด้วยจอยได้ ไม่ต้องพิมพ์)
  const fillLead = () => {
    if (document.activeElement === lead) return;
    const g = G(), me = g?.char?.name || g?.me?.name;
    const names = new Set([...(g?.room?.players || []).map(x => x.name), ...(g?.place?.kind === 'mission' ? players().map(a => a.name) : [])].filter(nm => nm && nm !== me));
    if (cfg.leader) names.add(cfg.leader);
    const want = ['', ...names].join('|');
    if (lead.dataset.k !== want) {
      lead.dataset.k = want;
      lead.innerHTML = '';
      for (const nm of ['', ...names]) { const o = document.createElement('option'); o.value = nm; o.textContent = nm || 'อัตโนมัติ (ล็อกคนใกล้สุดตอนเข้าด่าน)'; lead.appendChild(o); }
    }
    lead.value = cfg.leader;
  };
  fillLead(); setInterval(fillLead, 2000);
  lead.addEventListener('change', () => { cfg.leader = lead.value; ls('leader', lead.value); fw.lockId = null; });
  goBtn.addEventListener('click', () => { cfg.on = !cfg.on; if (!cfg.on) stopWalk(); ls('on', cfg.on ? '1' : '0'); say(cfg.on ? 'เริ่ม…' : 'หยุดอยู่'); draw(); });
  box.querySelector('#tf-min').addEventListener('click', () => { const b = box.querySelector('#tf-body'); b.style.display = b.style.display === 'none' ? '' : 'none'; });
  // ลากย้ายกล่อง
  (() => { const h = box.querySelector('#tf-h'); let d = null;
    h.addEventListener('pointerdown', e => { if (e.target.id === 'tf-min') return; d = { x: e.clientX, y: e.clientY, l: box.offsetLeft, t: box.offsetTop }; h.setPointerCapture(e.pointerId); });
    h.addEventListener('pointermove', e => { if (!d) return; box.style.left = d.l + e.clientX - d.x + 'px'; box.style.top = d.t + e.clientY - d.y + 'px'; box.style.right = 'auto'; });
    h.addEventListener('pointerup', () => { d = null; }); })();
  function draw() {
    goBtn.textContent = cfg.on ? '■ หยุด' : '▶ เริ่ม';
    goBtn.style.background = cfg.on ? '#c55' : '#4a7';
    goBtn.style.color = '#fff';
    box.querySelector('#tf-st').textContent = (cfg.on ? '● ' : '○ ') + st.status;
    box.querySelector('#tf-pm').textContent = potMsg;
    box.querySelector('#tf-n').textContent = `ด่าน ${st.runs} · ฮีล ${st.heals || 0} · บัฟ ${st.buffs || 0}`;
    const cl = G()?.char?.cls; const CN = { sheep: '🐑 แกะ', mole: '🐹 ตุ่น', chameleon: '🦎 กิ้งก่า' };
    box.querySelector('#tf-title').textContent = 'เนเมซิส · ' + (CN[cl] || cl || '?') + ' · v0.50';
  }
  setInterval(draw, 700); draw();


})();
(function __tnAlone() {
  // ---------- เหลือคนเดียวในด่านบอส (คนอื่นออกห้องหมด) → ออกจากด่านเอง (เหมือนกด Quest → Quit Mission) ไม่งั้นมีฮีลตายไม่ลง ติดตลอดไป ----------
  const T12 = window.__12t, T = window.__tn;
  if (!T || !T12?.net) { setTimeout(__tnAlone, 1500); return; }
  if (T.ALONE) return;
  const G = () => T12.game;
  const AL = T.ALONE = { on: true, wait: 180000, since: 0, misAt: 0, code: 0, quits: 0 };
  const say = s => { try { T.api?.say?.(s); } catch (e) {} };
  const others = () => { const A = G()?.actors; const arr = A instanceof Map ? [...A.values()] : Object.values(A || {}); return arr.filter(a => a && a.kind === 'player' && a.id !== G()?.me?.id).length; };
  const bossAlive = () => { const A = G()?.actors; const arr = A instanceof Map ? [...A.values()] : Object.values(A || {}); return arr.some(a => a && a.kind !== 'player' && /Nemesis/i.test(a.type || a.name || '') && a.hp > 0); };
  setInterval(() => {
    try {
      const pl = G()?.place;
      if (!AL.on || pl?.kind !== 'mission' || !(pl.code > 100)) { AL.since = 0; AL.code = 0; return; }
      if (AL.code !== pl.code) { AL.code = pl.code; AL.misAt = Date.now(); AL.since = 0; }
      if (Date.now() - AL.misAt < 20000) return;                 // เพิ่งเข้าด่าน คนอื่นยังโหลดไม่เสร็จ
      if (T.LOOT?.busy?.()) { AL.since = 0; return; }            // กำลังเก็บแร่ตอนจบ ห้ามออก
      if (others() > 0 || !bossAlive()) { AL.since = 0; return; }
      if (!AL.since) { AL.since = Date.now(); say('👤 เหลือเราคนเดียวในด่าน — ถ้า 3 นาทีแล้วยังไม่มีใครกลับมา จะออกจากด่าน'); return; }
      if (Date.now() - AL.since < AL.wait) return;
      AL.since = Date.now(); AL.quits++;
      say('🚪 เหลือคนเดียวกับบอส → ออกจากด่าน (Quit Mission)');
      T12.net.send({ t: 'town' });
    } catch (e) {}
  }, 10000);   // เช็คทุก 10 วิ (ไม่ต้องถี่)
})();

// ===== TailsX Nav v0.5 (เดินหาทาง/ข้ามแมพ/บิน/ซื้อยาด้วย Gil เท่านั้น) — ใช้ร่วมทุกบอท: window.__txNav.api =====
(() => {
  // ================= TailsX Nav: เดินหาทางในแมพ (A* บน grid.bin) + ข้ามแมพไปกิลด์ =================
  if (window.__txNav) return;
  const T12 = window.__12t, G = () => T12.game;
  const NV = window.__txNav = { grids: {}, path: null, i: 0, goal: null, keys: new Set(), status: '', log: [], busy: false };
  const say = s => { NV.status = s; NV.log.push(new Date().toLocaleTimeString() + ' ' + s); NV.log = NV.log.slice(-60); try { window.__txNavSay?.(s); } catch (e) {} };
  const scene = () => G()?.place?.map?.meta?.scene || '';
  const meta = () => G()?.place?.map?.meta;
  const me = () => G()?.me;
  const pos = () => { const p = me()?.root?.position; return p ? { x: p.x, y: p.y, z: p.z } : null; };

  // ---------- grid ----------
  async function grid(sc = scene()) {
    if (NV.grids[sc]) return NV.grids[sc];
    const m = G().world.maps[sc] || G().world.maps[sc.replace(/_n$/, '')];
    const gi = (m && m.grid) || meta().grid;
    const buf = await (await fetch('/assets/maps/' + sc + '/grid.bin')).arrayBuffer();
    const h = new Float32Array(buf);
    return (NV.grids[sc] = { x0: gi.x0, z0: gi.z0, c: gi.cell, w: gi.w, h: gi.h, hgt: h });
  }
  const cellOf = (g, x, z) => [Math.floor((x - g.x0) / g.c), Math.floor((z - g.z0) / g.c)];
  const ctr = (g, ix, iz) => [g.x0 + (ix + 0.5) * g.c, g.z0 + (iz + 0.5) * g.c];
  const H = (g, ix, iz) => (ix < 0 || iz < 0 || ix >= g.w || iz >= g.h) ? NaN : g.hgt[iz * g.w + ix];
  const ok = (g, ix, iz) => !Number.isNaN(H(g, ix, iz)) && !(g.block && g.block.has(iz * g.w + ix)) && !(g.avoid && g.avoid.has(iz * g.w + ix));
  // ช่องเดินได้ที่ใกล้สุด (หา ring รอบๆ)
  function nearestOk(g, ix, iz, R = 12) {
    if (ok(g, ix, iz)) return [ix, iz];
    for (let r = 1; r <= R; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      if (ok(g, ix + dx, iz + dz)) return [ix + dx, iz + dz];
    }
    return null;
  }
  // กันชิดขอบ: ค่าปรับช่องที่ติดกำแพง
  function wallCost(g, ix, iz) { let n = 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (!ok(g, ix + dx, iz + dz)) n++; return n; }

  // ---------- A* ----------
  function astar(g, sx, sz, isGoal, hx, hz, maxN = 400000) {
    const W = g.w, N = W * g.h;
    const gs = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const heap = []; // [f, idx]
    const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const s = sz * W + sx; gs[s] = 0; push(0, s);
    const D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    let n = 0;
    while (heap.length && n++ < maxN) {
      const [, cur] = pop(); if (closed[cur]) continue; closed[cur] = 1;
      const cx = cur % W, cz = (cur / W) | 0;
      if (isGoal(cx, cz)) { const out = []; let k = cur; while (k >= 0) { out.push([k % W, (k / W) | 0]); k = from[k]; } return out.reverse(); }
      const h0 = g.hgt[cur];
      for (const [dx, dz, w] of D) {
        const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= g.h) continue;
        const ni = nz * W + nx; if (closed[ni]) continue;
        const h1 = g.hgt[ni]; if (Number.isNaN(h1) || (g.block && g.block.has(ni)) || (g.avoid && g.avoid.has(ni))) continue;
        if (h1 - h0 > 0.6 || h0 - h1 > 2) continue;
        if (dx && dz && (!ok(g, cx + dx, cz) || !ok(g, cx, cz + dz))) continue; // ห้ามตัดมุม
        const ng = gs[cur] + w + wallCost(g, nx, nz) * 0.35;
        if (ng < gs[ni]) { gs[ni] = ng; from[ni] = cur; push(ng + Math.hypot(nx - hx, nz - hz), ni); }
      }
    }
    return null;
  }
  // มองเห็นกันบนกริด (ใช้ตัดจุดทาง)
  function los(g, a, b) {
    const [x0, z0] = a, [x1, z1] = b; const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)) * 2);
    let ph = H(g, x0, z0);
    for (let k = 1; k <= n; k++) {
      const x = Math.round(x0 + (x1 - x0) * k / n), z = Math.round(z0 + (z1 - z0) * k / n);
      const h = H(g, x, z); if (Number.isNaN(h) || h - ph > 0.6 || wallCost(g, x, z) > 2) return false; ph = h;
    }
    return true;
  }
  function smooth(g, cells) {
    if (!cells || cells.length < 3) return cells;
    const out = [cells[0]]; let i = 0;
    while (i < cells.length - 1) { let j = Math.min(cells.length - 1, i + 40); while (j > i + 1 && !los(g, cells[i], cells[j])) j--; out.push(cells[j]); i = j; }
    return out;
  }

  // ---------- คุมเดิน (WASD เทียบกล้อง) ----------
  const KEY = { W: ['w', 'KeyW', 87], A: ['a', 'KeyA', 65], S: ['s', 'KeyS', 83], D: ['d', 'KeyD', 68] };
  function key(k, down) {
    if (down === NV.keys.has(k)) return;
    down ? NV.keys.add(k) : NV.keys.delete(k);
    const [key, code, kc] = KEY[k];
    const ev = new KeyboardEvent(down ? 'keydown' : 'keyup', { key, code, keyCode: kc, which: kc, bubbles: true });
    window.dispatchEvent(ev); document.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key, code, keyCode: kc, which: kc, bubbles: true }));
  }
  function stopKeys() { for (const k of [...NV.keys]) key(k, false); }
  function camFwd() {
    try { const b = G().me?.camera?.basis?.(); if (b && b.fwd) { const l0 = Math.hypot(b.fwd.x, b.fwd.z) || 1; return { x: b.fwd.x / l0, z: b.fwd.z / l0 }; } } catch (e) {} const cam = T12.camera; if (cam && cam.getWorldDirection && T12.THREE) { const v = cam.getWorldDirection(new T12.THREE.Vector3()); const l = Math.hypot(v.x, v.z) || 1; return { x: v.x / l, z: v.z / l }; }
    return { x: 0, z: 1 };
  }
  function steer(tx, tz) {
    const p = pos(); if (!p) return;
    let dx = tx - p.x, dz = tz - p.z; const l = Math.hypot(dx, dz); if (l < 0.05) return stopKeys(); dx /= l; dz /= l;
    const f = camFwd(), r = { x: -f.z, z: f.x }; // ขวาของกล้อง
    const fw = dx * f.x + dz * f.z, rt = (dx * r.x + dz * r.z);
    // หันละเอียด: เกมรับแค่ 8 ทิศ → สลับระหว่าง 2 ทิศที่ใกล้สุดตามสัดส่วน (dither) เดินเฉียงได้ทุกมุม ไม่ชนขอบทางแคบ
    const a = Math.atan2(rt, fw), fo = a / (Math.PI / 4), lo = Math.floor(fo), frac = fo - lo;
    NV.acc = (NV.acc || 0) + frac; let oct = lo; if (NV.acc >= 1) { oct = lo + 1; NV.acc -= 1; }
    if (oct > 4) oct -= 8; if (oct < -4) oct += 8;
    const map = { 0: 'W', 1: 'WD', 2: 'D', 3: 'SD', 4: 'S', '-4': 'S', '-1': 'WA', '-2': 'A', '-3': 'SA' };
    const want = map[oct] || 'W';
    for (const k of 'WASD') key(k, want.includes(k));
  }

  // ปิดหน้าต่าง ร้าน/คลัง/เปลี่ยนตัว ที่ค้างอยู่ (เปิดค้าง = เกมล็อกการเดิน)
  async function closeUi() {
    for (let i = 0; i < 4; i++) {
      const g = document.querySelector('.shop-gui, .storage-gui, .change-gui'); if (!g) return true;
      const x = g.querySelector('.gclose') || [...g.querySelectorAll('button.gbtn')].find(b => parseFloat(b.style.left) === 184 && parseFloat(b.style.top) === -1);
      if (x) x.click(); else { const o = { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }; window.dispatchEvent(new KeyboardEvent('keydown', o)); window.dispatchEvent(new KeyboardEvent('keyup', o)); }
      await new Promise(r => setTimeout(r, 600));
    }
    return !document.querySelector('.shop-gui, .storage-gui, .change-gui');
  }
  // ---------- เดินไปจุด ----------
  // goal: {x,z,r} หรือ {box:{c:[x,y,z],e:[ex,ey,ez]}}
  async function walkTo(goal, label = 'เป้าหมาย', timeout = 90000) {
    await closeUi();
    const g = await grid(); const p = pos(); if (!p) throw new Error('no pos');
    // กันเดินทับกล่องประตูอื่น (เดินผ่าน = โดนวาร์ปผิดเมือง)
    g.avoid = new Set();
    for (const b of goal.avoid || []) { const c = b.center, e = b.extents; const [x0, z0] = cellOf(g, c[0] - e[0] - 0.8, c[2] - e[2] - 0.8), [x1, z1] = cellOf(g, c[0] + e[0] + 0.8, c[2] + e[2] + 0.8); for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) g.avoid.add(z * g.w + x); }
    { const [sx0, sz0] = cellOf(g, p.x, p.z); for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) g.avoid.delete((sz0 + dz) * g.w + sx0 + dx); }
    const s = nearestOk(g, ...cellOf(g, p.x, p.z)); if (!s) throw new Error('ยืนนอกตารางเดิน');
    let isGoal, gx, gz;
    if (goal.box) {
      const bc = goal.box.center || goal.box.c, be = goal.box.extents || goal.box.e; const cx = bc[0], cz = bc[2], ex = be[0], ez = be[2]; gx = cx; gz = cz;
      isGoal = (ix, iz) => { const [x, z] = ctr(g, ix, iz); return Math.abs(x - cx) <= Math.max(0.6, ex - 0.4) && Math.abs(z - cz) <= Math.max(0.6, ez - 0.4); };
    } else {
      gx = goal.x; gz = goal.z; const r = goal.r ?? 1.5;
      isGoal = (ix, iz) => { const [x, z] = ctr(g, ix, iz); return Math.hypot(x - gx, z - gz) <= r; };
    }
    const [hx, hz] = cellOf(g, gx, gz);
    const cells = astar(g, s[0], s[1], isGoal, hx, hz);
    if (!cells) throw new Error('หาทางไป ' + label + ' ไม่เจอ');
    const pts = smooth(g, cells).map(c => ctr(g, ...c));
    NV.path = pts; NV.i = 1; NV.goal = label;
    say(`🧭 เดินไป ${label} (${pts.length} จุด)`);
    const t0 = Date.now(), sc0 = scene(); let best = 1e9, bestAt = Date.now();
    return await new Promise((res, rej) => {
      const iv = setInterval(() => {
        try {
          if (scene() !== sc0) { clearInterval(iv); stopKeys(); NV.path = null; return res('scene'); }
          const q = pos(); if (!q) return; NV.lastPos = q;
          if (isGoal(...cellOf(g, q.x, q.z)) || NV.i >= pts.length) { clearInterval(iv); stopKeys(); NV.path = null; return res('arrived'); }
          let [tx, tz] = pts[NV.i]; let d = Math.hypot(tx - q.x, tz - q.z);
          if (d < 0.6) { NV.i++; if (NV.i >= pts.length) return; [tx, tz] = pts[NV.i]; d = Math.hypot(tx - q.x, tz - q.z); }
          const rem = d + pts.slice(NV.i + 1).reduce((s, c, k, a) => s + Math.hypot(c[0] - (k ? a[k - 1][0] : tx), c[1] - (k ? a[k - 1][1] : tz)), 0);
          if (rem < best - 0.3) { best = rem; bestAt = Date.now(); }
          if (Date.now() - bestAt > 2500) { clearInterval(iv); stopKeys(); NV.path = null; return rej(new Error('ติด ไม่ขยับ')); }
          if (Date.now() - t0 > timeout) { clearInterval(iv); stopKeys(); NV.path = null; return rej(new Error('หมดเวลา')); }
          NV.lastWp = [tx, tz]; steer(tx, tz);
        } catch (e) { clearInterval(iv); stopKeys(); rej(e); }
      }, 50);
    });
  }
  async function walkRetry(goal, label, tries = 5) {
    for (let k = 1; k <= tries; k++) {
      try { return await walkTo(goal, label); }
      catch (e) {
        say(`⚠️ ${label}: ${e.message} (ลองใหม่ ${k}/${tries})`); stopKeys();
        // จำจุดที่ติดเป็นสิ่งกีดขวาง (ของที่ไม่อยู่ในตารางเดิน เช่น เสา/NPC/คน) แล้วถอยออกมาก่อนหาทางใหม่
        try {
          const g = await grid(), p = pos(), wp = NV.lastWp;
          const mark = (x, z, r) => { const [cx, cz] = cellOf(g, x, z), R = Math.ceil(r / g.c); g.block = g.block || new Set(); for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dz * dz <= R * R) g.block.add((cz + dz) * g.w + cx + dx); };
          if (p && wp) { const dx = wp[0] - p.x, dz = wp[1] - p.z, l = Math.hypot(dx, dz) || 1; mark(p.x + dx / l * 1.2, p.z + dz / l * 1.2, 0.9); }
          if (p) { const a = Math.random() * 6.28; steer(p.x - Math.cos(a) * 3, p.z - Math.sin(a) * 3); await new Promise(r => setTimeout(r, 700)); stopKeys(); }
        } catch (x) {}
        await new Promise(r => setTimeout(r, 300));
      }
    }
    throw new Error('ไป ' + label + ' ไม่สำเร็จ');
  }

  // ---------- ข้ามแมพ: กราฟประตู ----------
  // ป้ายประตู → ฉากปลายทาง ('guild' = กิลด์ G31 ถ้ามีกิลด์ ไม่งั้น G30)
  const SIGN = { colosseum: 'T56_PlainColosseum', lightcity: 'T51_MainStreet', noguild: 'G30_NoGuild', centralstreet: 'T52_CentralSquare', mainstreet: 'T51_MainStreet', citylibrary: 'T53_CityLibrary', lightgarden: 'T54_LightPark', guild: 'GUILD' };
  const base = s => s.replace(/_n$/, '');
  // ประตูที่ปลายทางต่างจากป้าย (เรียนรู้จากเดินจริง) + จำเพิ่มเองอัตโนมัติ
  const FIX = { 'T56_PlainColosseum|guild': 'G30_NoGuild', 'T51_MainStreet|guild': 'G31_GuildPlain' };
  let LEARN = {}; try { LEARN = JSON.parse(localStorage.getItem('tx.navLearn') || '{}'); } catch (e) {}
  const learn = (from, sign, to) => { LEARN[base(from) + '|' + sign] = base(to); try { localStorage.setItem('tx.navLearn', JSON.stringify(LEARN)); } catch (e) {} };
  const inGuild = () => !!(G().char?.guild || G().char?.gid || window.__txGuildId);
  const guildScene = () => inGuild() ? 'G31_GuildPlain' : 'G30_NoGuild';
  async function metaOf(sc) { NV.metas = NV.metas || {}; if (NV.metas[sc]) return NV.metas[sc]; const m = G().world.maps[sc]; return (NV.metas[sc] = await (await fetch('/assets/' + m.meta)).json()); }
  async function edges(sc, useLearn = true) {
    const m = await metaOf(base(sc)); const out = [];
    for (const it of m.interactables || []) if (it.script === 'ExitZone' && it.active !== false) {
      const sign = it.fields?.sign?.name, k = base(sc) + '|' + sign;
      let to = (useLearn && LEARN[k]) || FIX[k] || SIGN[sign]; if (!to) continue; if (to === 'GUILD') to = guildScene();
      out.push({ to, sign, box: it.bounds, label: 'ประตู ' + sign });
    }
    return out;
  }
  // บินกับนักบิน PilotMole (Gaza): มีที่ Plain Colosseum + ทุกค่าย
  const FLY = ['T56_PlainColosseum', 'G32_SnowCamp', 'G33_CrystalBeach', 'G34_ExcavationCamp', 'G35_UndergroundCamp', 'G36_ForestCamp'];
  async function flyEdges(sc) {
    const m = await metaOf(base(sc)); if (!(m.npcs || []).some(n => /PilotMole/.test(n.name))) return [];
    return FLY.filter(x => x !== base(sc)).map(to => ({ to, fly: true, label: 'บินไป ' + to }));
  }
  function talk(name) {
    const m = meta(); const i = (m.npcs || []).findIndex(n => n.name === name || n.name.replace(/_npc$/, '') === name);
    T12.net.send({ t: 'talk', name: (m.npcs[i] || {}).name || name, index: Math.max(0, i) });
  }
  const waitMsg = (type, pred, ms = 6000) => new Promise((res, rej) => {
    const H = T12.netHandlers, o = H[type]; let done = false;
    H[type] = function (m) { try { if (!done && (!pred || pred(m))) { done = true; H[type] = o; res(m); } } catch (e) {} return o?.apply(this, arguments); };
    setTimeout(() => { if (!done) { done = true; H[type] = o; rej(new Error('ไม่ได้รับ ' + type)); } }, ms);
  });
  async function fly(to) {
    await goNpc('PilotMole', 2);
    const p = waitMsg('ui', m => m && m.npc === 'PilotMole' && Array.isArray(m.list));
    talk('PilotMole');
    const ui = await p; const opt = ui.list.find(o => base(o.scene) === base(to));
    if (!opt) throw new Error('นักบินไม่มีเที่ยวไป ' + to);
    say(`✈️ บินไป ${opt.name_en || opt.name} (ค่าตั๋ว ${opt.fare})`);
    const sc0 = scene(); T12.net.send({ t: 'mInput', kind: 'transport', i: opt.i });
    await waitScene(sc0, 25000);
  }
  async function bfs(from, to, useLearn) {
    const q = [[base(from), []]], seen = new Set([base(from)]);
    while (q.length) { const [s, path] = q.shift(); if (s === base(to)) return path; for (const e of (await edges(s, useLearn)).concat(await flyEdges(s))) if (!seen.has(e.to)) { seen.add(e.to); q.push([e.to, path.concat([{ from: s, ...e }])]); } }
    return null;
  }
  async function route(from, to) {
    let r = await bfs(from, to, true);
    if (!r) {
      // ทางที่จำไว้อาจผิด (เคยโดนวาร์ปแล้วจำผิด) → หาทางจากป้ายประตูอย่างเดียว แล้วลบที่จำผิดทิ้ง
      r = await bfs(from, to, false);
      if (r) { let n = 0; for (const e of r) { const k = base(e.from) + '|' + e.sign; if (LEARN[k] && LEARN[k] !== e.to) { delete LEARN[k]; n++; } } if (n) { try { localStorage.setItem('tx.navLearn', JSON.stringify(LEARN)); } catch (x) {} say(`🧹 ลบทางที่จำผิด ${n} จุด แล้วเดินตามป้ายประตูแทน`); } }
    }
    return r;
  }
  const waitScene = (sc0, ms = 20000) => new Promise((res, rej) => { const t0 = Date.now(); const iv = setInterval(() => { const s = scene(); if (s && base(s) !== base(sc0) && G()?.place?.ready !== false && pos()) { clearInterval(iv); setTimeout(() => res(s), 1200); } else if (Date.now() - t0 > ms) { clearInterval(iv); rej(new Error('ไม่ย้ายฉาก')); } }, 300); });
  async function goScene(target) {
    for (let hop = 0; hop < 8; hop++) {
      const cur = base(scene()); if (cur === base(target)) return say('✅ ถึง ' + target);
      const r = await route(cur, target); if (!r || !r.length) throw new Error(`ไม่มีทางเดินจาก ${cur} ไป ${target}`);
      const e = r[0]; say(`🚪 ${cur} → ${e.to} (${e.label})`);
      const sc0 = scene();
      if (e.fly) { await fly(e.to); continue; }
      const others = (await edges(cur)).filter(x => x.box !== e.box).map(x => x.box);
      const res = await walkRetry({ box: e.box, avoid: others }, e.label);
      if (res !== 'scene') { // อยู่ในกล่องประตูแล้ว ขยับเข้าไปอีกนิดรอย้ายฉาก
        steer(e.box.center[0], e.box.center[2]); try { await waitScene(sc0, 6000); } catch (x) { stopKeys(); throw x; } stopKeys();
      } else await new Promise(r2 => setTimeout(r2, 1500));
      if (base(scene()) !== base(sc0)) {
        // จำเฉพาะตอนแน่ใจว่าวาร์ปจากกล่องประตูนี้จริง (ตำแหน่งสุดท้ายอยู่ในกล่อง)
        const lp = NV.lastPos, c = e.box.center, x = e.box.extents;
        const inBox = lp && Math.abs(lp.x - c[0]) <= x[0] + 1.5 && Math.abs(lp.z - c[2]) <= x[2] + 1.5;
        if (inBox) { if (base(scene()) !== base(e.to)) say(`ℹ️ ประตู ${e.sign} พาไป ${base(scene())} (จำไว้แล้ว)`); learn(sc0, e.sign, scene()); }
        else say(`ℹ️ โดนวาร์ปก่อนถึงประตู ${e.sign} → หาทางใหม่จาก ${base(scene())}`);
      }
    }
    throw new Error('เกิน 8 ประตู');
  }
  async function goGuild() {
    const k = G()?.place?.kind;
    if (k === 'mission') { say('ออกจากด่าน → กลับกิลด์'); try { T12.net.send({ t: 'missionReturn', to: 'guild' }); } catch (e) {} await waitScene(scene(), 30000).catch(() => {}); }
    return goScene(guildScene());
  }
  // เดินไปหา NPC / จุดใช้งาน ในฉากนี้ ตามชื่อ (RedPanda, StorageBox, Owl2 …)
  async function goNpc(name, r = 2) {
    const m = meta(); const re = new RegExp(name, 'i');
    const n = (m.npcs || []).find(x => re.test(x.name) || re.test(x.label || '') || re.test(x.command || ''))
      || (m.interactables || []).find(x => re.test(x.name) || re.test(x.fields?.mCommand || ''));
    if (!n) throw new Error('ไม่เจอ ' + name + ' ในฉากนี้');
    return walkRetry({ x: n.pos[0], z: n.pos[2], r }, n.label && n.label !== 'none' ? n.label : n.name);
  }
  // ---------- ร้านค้า ----------
  // Linlin (Owl2) ขายยา HP/MP/SP, Tonic, Elixir, กุญแจดัน k_dun1-6 (ราคาติดลบ = จ่ายเป็น RP)
  const NO_BUY = ['f_qhp1', 'f_qmp1', 'f_qsp1']; // Salve ทุกชนิด ห้ามซื้อ
  const bagCount = id => (G().char?.bag || []).filter(x => x && x.id === id).reduce((a, x) => a + (x.n || 1), 0);
  const freeSlots = () => (G().char?.bag || []).filter(x => !x).length;
  async function openShop(npc = 'Owl2') {
    if (!(meta().npcs || []).some(n => n.name.replace(/_npc$/, '') === npc)) { say(`🏪 ฉากนี้ไม่มี ${npc} → ไปกิลด์`); await goScene(guildScene()); }
    await goNpc(npc, 2);
    const p = waitMsg('svc', m => m && m.kind === 'shop');
    talk(npc); const shop = await p; say(`🏪 เปิดร้าน ${npc} (${shop.items?.length || 0} อย่าง)`); return shop;
  }
  // want = { f_hpp5: 50, f_mpp5: 30, k_dun2: 5 } → ซื้อให้ครบจำนวน (ไม่เกิน gil/rp ที่มี)
  async function restock(want, npc = 'Owl2') {
    const need = Object.entries(want).map(([id, n]) => [id, n - bagCount(id)]).filter(([, k]) => k > 0);
    if (!need.length) return say('🏪 ของครบแล้ว ไม่ต้องซื้อ');
    const shop = await openShop(npc); const rows = Object.fromEntries((shop.items || []).map(x => [x.id, x]));
    const got = {};
    for (const [id, k0] of need) {
      const row = rows[id];
      if (!row) { say(`⚠️ ร้านนี้ไม่มี ${id}`); continue; }
      // ⛔ กฎเหล็ก: ใช้แค่ Gil เท่านั้น — ราคาติดลบ = Jil (เงินจริง), row.rp = แต้ม RP → ห้ามซื้อเด็ดขาด · ห้ามซื้อ HP Salve
      if (NO_BUY.includes(id) || !(row.price > 0) || row.rp || row.jil) { say(`⛔ ไม่ซื้อ ${id} (ไม่ใช่ราคา Gil / อยู่ในรายการห้ามซื้อ)`); continue; }
      const gil = G().char?.gil ?? 0;
      if (gil < row.price) { say(`⚠️ Gil ไม่พอซื้อ ${id}`); NV.lowGil = true; continue; }
      let k = k0;
      while (k > 0) {
        const n = Math.min(k, 99, Math.floor((G().char?.gil ?? 0) / row.price)); if (n <= 0) { NV.lowGil = true; say(`⚠️ Gil หมดระหว่างซื้อ ${id}`); break; }
        // กระเป๋าเต็ม → ซื้อได้แค่เติมกองเดิมให้ครบ 99 (ไม่งั้นเซิร์ฟไม่ตอบ แล้วบอทค้าง)
        const room = freeSlots() > 0 ? 99 : (99 - (bagCount(id) % 99)) % 99;
        if (room <= 0) { say(`⚠️ กระเป๋าเต็ม ซื้อ ${id} ต่อไม่ได้`); break; }
        const nn = Math.min(n, room);
        try {
          await Promise.race([T12.net.request({ t: 'shopBuy', item: id, n: nn }, ['shopBuy']), new Promise((_, rej) => setTimeout(() => rej(new Error('ร้านไม่ตอบ (กระเป๋าเต็ม?)')), 6000))]);
          k -= nn; got[id] = (got[id] || 0) + nn;
        }
        catch (e) { say(`⚠️ ซื้อ ${id} ไม่ได้: ${e.message || e.code || e}`); break; }
        await new Promise(r => setTimeout(r, 250));
      }
    }
    try { T12.net.send({ t: 'svcClose' }); } catch (e) {}
    await closeUi();
    say('🏪 ซื้อแล้ว ' + (Object.entries(got).map(([i, n]) => i + '×' + n).join(', ') || '-'));
    return got;
  }
  NV.api = { closeUi, openShop, restock, bagCount, freeSlots, fly, talk, waitMsg, grid, walkTo, walkRetry, goScene, goGuild, goNpc, route, edges, stopKeys, steer, say };
  say('🧭 Nav พร้อม');
})();

// ----- ตั้งค่า watchdog ของบอทนี้ -----
window.__txWDcfg = window.__txWDcfg || { name: 'nemesis', on: () => localStorage.getItem('tn.on') === '1', canReload: () => !window.__12t?.game?.room, stuckMin: 30 };
// ===================== 🐕 TailsX Watchdog: กันค้างข้ามคืน (หลุดเน็ต/ค้างเฉย/ตายค้าง/หน้าต่างร้านค้างเปิด) =====================
(function __txWatch() {
  if (window.__txWD_on) return;
  const T12 = window.__12t;
  if (!T12?.game || !T12?.net) { setTimeout(__txWatch, 2000); return; }
  window.__txWD_on = 1;
  const CFG = window.__txWDcfg || {};               // { name, on(), stuckMin, canReload() }
  const G = () => T12.game;
  const now = () => Date.now();
  const WD = window.__txWD = { log: [], badSince: 0, sameSince: now(), lastKey: '', deadSince: 0, guiSince: 0, reloads: 0 };
  const say = s => { WD.log.push(new Date().toTimeString().slice(0, 8) + ' 🐕 ' + s); WD.log = WD.log.slice(-40); try { console.log('[TailsX watchdog]', s); } catch (e) {} };
  // จำกัดรีโหลด: ไม่เกิน 4 ครั้ง/ชั่วโมง ต่อแท็บ (sessionStorage อยู่รอดข้ามการรีโหลด)
  const recent = () => { try { return JSON.parse(sessionStorage.getItem('tx.wd.rl') || '[]').filter(t => now() - t < 3600000); } catch (e) { return []; } };
  const reload = why => {
    const r = recent(); if (r.length >= 4) { if (!WD.capSaid) { WD.capSaid = 1; say('รีโหลดครบ 4 ครั้งในชั่วโมงนี้แล้ว — หยุดรีโหลดก่อน: ' + why); try { document.title = '⚠️ ค้าง: ' + why; } catch (e) {} } return; }
    r.push(now()); try { sessionStorage.setItem('tx.wd.rl', JSON.stringify(r)); } catch (e) {}
    say('รีโหลดหน้า: ' + why); try { document.title = '🔄 ' + why; } catch (e) {}
    setTimeout(() => location.reload(), 500);
  };
  const loginScreen = () => !!document.querySelector('input[type=password]') && !G()?.place;
  const connected = () => { const ws = T12.net.ws; return !!(ws && ws.readyState === 1 && G()?.char && G()?.place); };
  const bagSum = () => (G()?.char?.bag || []).reduce((a, b) => a + (b ? (b.n || 1) : 0), 0);
  const pos = () => { const p = G()?.me?.root?.position; return p ? Math.round(p.x / 4) + ',' + Math.round(p.z / 4) : '-'; };
  setInterval(() => {
    try {
      const on = !!(CFG.on ? CFG.on() : true);
      // 1) หลุดเน็ต / หน้าโหลดค้าง → รอ 90 วิ แล้วรีโหลด (ถ้าเด้งไปหน้าล็อกอิน = ต้องให้คนล็อกอินเอง ไม่ยุ่ง)
      if (!connected()) {
        if (loginScreen()) { if (!WD.loginSaid) { WD.loginSaid = 1; say('อยู่หน้าล็อกอิน — ต้องล็อกอินเอง'); } try { document.title = '⚠️ หลุด ต้องล็อกอินใหม่'; } catch (e) {} WD.badSince = 0; return; }
        if (!WD.badSince) WD.badSince = now();
        if (on && now() - WD.badSince > 90000) { WD.badSince = 0; reload('หลุดการเชื่อมต่อ/โหลดค้าง ' + (T12.net.lostWhy || '')); }
        return;
      }
      WD.badSince = 0; WD.loginSaid = 0;
      if (!on) { WD.sameSince = now(); WD.deadSince = 0; WD.guiSince = 0; return; }
      const pl = G().place, me = G().me;
      // 2) ตายค้างในด่านเกิน 5 นาที → ออกจากด่าน
      const dead = pl.kind === 'mission' && me && (me.hp ?? me.actor?.hp ?? 1) <= 0;
      if (dead) { if (!WD.deadSince) WD.deadSince = now(); if (now() - WD.deadSince > 300000) { WD.deadSince = 0; say('ตายค้างในด่านเกิน 5 นาที → ออกจากด่าน'); try { T12.net.send({ t: 'town' }); } catch (e) {} } }
      else WD.deadSince = 0;
      // 3) หน้าต่างร้าน/คลัง/เปลี่ยนตัว เปิดค้างเกิน 3 นาที → ปิดให้
      const gui = document.querySelector('.shop-gui, .storage-gui, .change-gui');
      if (gui && gui.offsetParent !== null) {
        if (!WD.guiSince) WD.guiSince = now();
        if (now() - WD.guiSince > 180000) { WD.guiSince = 0; say('หน้าต่างร้าน/คลังเปิดค้าง → ปิด'); const x = gui.querySelector('.gclose'); if (x) x.click(); else { const o = { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }; window.dispatchEvent(new KeyboardEvent('keydown', o)); window.dispatchEvent(new KeyboardEvent('keyup', o)); } try { T12.net.send({ t: 'svcClose' }); } catch (e) {} }
      } else WD.guiSince = 0;
      // 4) ไม่มีอะไรขยับเลยนานเกินไป (ตำแหน่ง/เงิน/ของ/ฉาก/สถานะบอท เหมือนเดิมหมด) → รีโหลด แล้วบอทจะเริ่มต่อเอง
      if (CFG.canReload && !CFG.canReload()) { WD.sameSince = now(); return; }
      const key = [pl.kind, pl.code, pl.map?.meta?.scene, pos(), G().char.gil, bagSum(), CFG.progress ? CFG.progress() : ''].join('|');
      if (key !== WD.lastKey) { WD.lastKey = key; WD.sameSince = now(); return; }
      const lim = (CFG.stuckMin || 20) * 60000;
      if (now() - WD.sameSince > lim) { WD.sameSince = now(); reload(`บอทนิ่งเกิน ${CFG.stuckMin || 20} นาที`); }
    } catch (e) {}
  }, 15000);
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
