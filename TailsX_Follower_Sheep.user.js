// ==UserScript==
// @name         TailsX บอทเดินตาม (ลูกน้อง)
// @namespace    tailsx-follower
// @version      0.24
// @description  ลูกน้อง: รับคำเชิญ → เข้าห้อง → กดพร้อม → ในด่านเดินตามหัวตี้ทุกก้าว (แกะคอยกางปีกกันสถานะ) → จบด่านกดกลับกิลด์
// @match        https://play.tailsxlab.com/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_Follower_Sheep.user.js
// @downloadURL  https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_Follower_Sheep.user.js
// ==/UserScript==
(function () {
window.__txL=window.__txL||(()=>{let w=document.getElementById('tx-bot-layer');if(!w||!w.isConnected){w=document.createElement('div');w.id='tx-bot-layer';w.className='gp-ring';w.style.cssText='display:contents;pointer-events:auto';document.body.appendChild(w)}return w});
  'use strict';
  if (window.__tfBot) return; window.__tfBot = 1;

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
  const ls = (k, v) => { try { k = 'tf.' + k; if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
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
    if (window.__tf?.over?.steer) return window.__tf.over.steer(x, z);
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
  async function cast(code) {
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

  const cfg = { on: ls('on') === '1', leader: ls('leader') || '', wing: ls('wing') !== '0', pots: ls('pots') !== '0', revive: ls('revive') !== '0', buff: ls('buff') !== '0', heal: ls('heal') !== '0', dodge: ls('dodge') !== '0', ret: ls('ret') || 'guild', mode: ls('mode') || 'follow', pacify: ls('pacify') !== '0' };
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
  const HL = { quickR: 5, healR: 18, low: 0.70, urgent: 0.40, revertMp: 70, top: 0.9, topMp: 0.5, ahMin: 1 }; // ปรับสดได้ผ่าน window.__tf.HL
  const SK = (...c) => { const g = G(), ws = g?.world?.skills || {}, cmds = g?.char?.commands || []; return c.find(x => (ws[x]?.tree || []).some(t => cmds.includes(t))); };
  const skReady = c => { const el = c && slotOf(c); return c && (!el || cdOf(el) <= 0); };
  async function castOn(code, tgt) {
    const g = G(); try { g.allyTarget = tgt; } catch (e) {}
    const ok = await cast(code);
    try { g.allyTarget = g.me; } catch (e) {}
    return ok;
  }
  async function healTick() {
    const g = G(); if (!cfg.on || !cfg.heal || g?.char?.cls !== 'sheep' || g?.place?.kind !== 'mission') return false;
    const cb = g.me?.combat || g.char; if (!cb || !(cb.hp > 0)) return false;
    const p = myPos(); if (!p) return false;
    const myR = cb.hp / (cb.mhp || 1), myM = (g.char.mp ?? 0) / (g.char.mmp || 1);
    const HEAL = SK('shp_heal4', 'shp_heal3', 'shp_heal2', 'shp_heal1'), QH = SK('shp_quickHeal2', 'shp_quickHeal1'), AH = SK('shp_allHeal2', 'shp_allHeal1'), RV = SK('shp_revert1');
    const go = async (code, tgt, why) => {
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
    if ((g.char.mp ?? 0) < HL.revertMp && skReady(RV)) return go(RV, g.me, `MP เหลือ ${g.char.mp}`);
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
      if (w.d <= HL.quickR && skReady(QH)) return go(QH, w.a, `${w.a.name} ${Math.round(w.r * 100)}% (ใกล้)`); // Quick Heal = ฮีลเดี่ยว ต้องล็อกเป้าเพื่อน
      if (w.d <= HL.healR && skReady(HEAL)) return go(HEAL, w.a, `${w.a.name} ${Math.round(w.r * 100)}%`);
      if (w.d > HL.healR && skReady(AH)) return go(AH, g.me, `${w.a.name} ${Math.round(w.r * 100)}% (ไกล ${w.d.toFixed(0)}m)`);
      if (w.r < HL.urgent && skReady(AH)) return go(AH, g.me, `${w.a.name} ${Math.round(w.r * 100)}% วิกฤต`);
    }
    // ตัวเองเจ็บ
    if (myR < HL.low) {
      if (skReady(QH)) return go(QH, g.me, `ตัวเอง ${Math.round(myR * 100)}%`);
      if (skReady(HEAL)) return go(HEAL, g.me, `ตัวเอง ${Math.round(myR * 100)}%`);
    }
    // ว่างๆ ไม่มีใครเจ็บหนัก → เติมเลือดใครก็ได้ที่พร่อง (ไม่ใช่แค่คนที่ตาม) ตอน MP ยังเหลือเยอะ
    if (myM > HL.topMp) {
      const t = mates.find(m => m.r < HL.top && m.d <= HL.healR);
      if (t) { if (t.d <= HL.quickR && skReady(QH)) return go(QH, t.a, `เติม ${t.a.name} ${Math.round(t.r * 100)}%`); if (skReady(HEAL)) return go(HEAL, t.a, `เติม ${t.a.name} ${Math.round(t.r * 100)}%`); }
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
      if (wide(p.x, p.z, tx, tz)) { DG.until = Date.now() + ms; DG.to = [tx, tz]; DG.why = why; st.dodges = (st.dodges || 0) + 1; return; }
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
    const dm = deadMates().sort((a, b) => a.root.position.distanceTo(p) - b.root.position.distanceTo(p))[0];
    if (!dm) return false;
    if (Date.now() - revSt.at < 1500) return false;
    const q = dm.root.position, d = Math.hypot(q.x - p.x, q.z - p.z);
    // เดินเข้าไปใกล้ก่อน (ระยะร่าย/ใช้ของ)
    if (d > 4) {
      if (wide(p.x, p.z, q.x, q.z)) steer(q.x, q.z);
      else { const P = plan(p.x, p.z, q.x, q.z, 3.5); if (P && P.length > 1) steer(P[1][0], P[1][1]); else return false; }
      say(`ไปชุบ ${dm.name} ${d.toFixed(1)}m`); return true;
    }
    stopWalk(); revSt.at = Date.now();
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
  async function step() {
    const g = G(), pl = g?.place;
    if (!g || !pl) return say('รอเกมโหลด…');
    if (pl.kind === 'mission') {
      const skip = $('button.talk-skip');
      if (skip && !skip.classList.contains('voted')) { press(skip); say('กดข้ามบทพูด'); return; }
      if (document.querySelector('.cg-ret')) {
        stopWalk(); await sleep(1500);
        if (cfg.ret === 'camp') { say('จบด่าน → กลับแคมป์'); await pressCamp(); }
        else { say('จบด่าน → กด Guild กลับกิลด์'); await pressGuild(); }
        return;
      }
      if (iDead()) return; // ตาย: ห้ามกดอะไรทั้งนั้น รอชุบหรือรอด่านจบ
      const autoOn = $('.ap-auto.on'); if (autoOn) { press(autoOn); say('ปิดออโต้เกม (บอทเดินตามเอง)'); return; }
      return; // เดินตาม + ปีก ทำในลูปเร็วด้านล่าง
    }
    const leader = cfg.leader.trim().toLowerCase();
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
    say(leader ? `รอคำเชิญจาก ${cfg.leader}…` : 'รอคำเชิญ (รับทุกคน)…');
  }

  // นับรอบด่าน
  let inMis = false;
  setInterval(() => { try { const k = G()?.place?.kind === 'mission'; if (k && !inMis) { fw.lockId = null; if (cfg.on) st.runs++; } inMis = k; } catch (e) {} }, 1000);

  // ---------- ลูป ----------
  let busy = false;
  if (hub) hub.t.set('tf-loop', { fn: tick, every: 900, at: performance.now() + 1500 }); else setInterval(tick, 900);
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
    const X = window.__tf?.over || {}; const R = (n, f) => (X[n] || f)(); try { const dg = await R('dodge', dodgeTick); const hl = await R('heal', healTick); if (!dg && !hl && !(await R('revive', reviveTick)) && !(await R('cleanse', cleanseTick)) && !(await R('wing', wingTick)) && !(await R('pacify', pacifyTick)) && !(await R('buff', buffTick))) R('follow', followTick); } catch (e) { say('error: ' + e.message); } finally { fbusy = false; }
  };
  if (hub) hub.t.set('tf-fast', { fn: fast, every: 100, at: performance.now() + 2000 }); else setInterval(fast, 100);

  window.__tf = { over: {}, api: { G, players, myPos, castOn, SK, skReady, stopWalk, steer, seg, wide, plan, fw, holdKeys, OCT, followTick, say: (...a) => say(...a) }, MV, KEEP, iDead, cfg, st, fw, wingSt, HL, DG, PC, setBuffR: v => { BUFF_R = v; } };

  // ---------- UI ----------
  const box = document.createElement('div');
  box.id = 'tf-bot';
  box.style.cssText = 'position:fixed;right:8px;top:64px;z-index:99999;background:rgba(14,20,30,.92);color:#e6eef5;font:12px/1.4 sans-serif;padding:7px 9px;border-radius:8px;min-width:190px;box-shadow:0 2px 8px #0008;user-select:none';
  box.innerHTML = `
    <div id="tf-h" style="cursor:move;font-weight:bold;display:flex;justify-content:space-between;gap:8px">
      <span id="tf-title">บอทเดินตาม</span><span id="tf-min" style="cursor:pointer;padding:0 4px">–</span></div>
    <div id="tf-body">
      <button id="tf-go" style="width:100%;margin:5px 0;padding:4px;border:0;border-radius:5px;font-weight:bold;cursor:pointer"></button>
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
    const cl = G()?.char?.cls; const CN = { sheep: '🐑 แกะ' };
    box.querySelector('#tf-title').textContent = 'เดินตาม · ' + (CN[cl] || cl || '?');
  }
  setInterval(draw, 700); draw();


})();
