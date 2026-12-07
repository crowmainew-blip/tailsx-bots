// ==UserScript==
// @name         TailsX บอทเดินตาม (ลูกน้อง)
// @namespace    tailsx-follower
// @version      0.28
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
    box.querySelector('#tf-title').textContent = 'เดินตาม · ' + (CN[cl] || cl || '?') + ' · v0.28';
  }
  setInterval(draw, 700); draw();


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
