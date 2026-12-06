// ==UserScript==
// @name         TailsX บอทรวม (All-in-One)
// @namespace    tailsx-aio
// @version      4.02
// @description  บอทรวมทุกอย่างในไฟล์เดียว: บอทรวม (ทุกด่าน/15/6) · ชาบู · เนเมซิส · เดินตาม(แกะ) + ระบบเดินข้ามแมพ — เลือกโหมดที่ป้าย 🤖 บนจอ (จำแยกตามไอดี)
// @match        https://play.tailsxlab.com/*
// @grant        none
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_AllInOne.user.js
// @downloadURL  https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_AllInOne.user.js
// ==/UserScript==
(function __txAio4() {
  // ===== TailsX AllInOne 4.0: ตัวเลือกโหมด — รันได้ทีละโหมดต่อแท็บ, จำโหมดแยกตามไอดี (account.id) =====
  if (window.__txAio4) return;
  const g = () => window.__12t?.game;
  if (!(window.__12t?.net && window.__12t?.netHandlers && g()?.char && g()?.account)) { setTimeout(__txAio4, 1000); return; }
  window.__txAio4 = 1;
  const MODES = { aio: '🧰 บอทรวม (ทุกด่าน/15/6)', shabu: '🍲 ชาบู (ตุ่น/กิ้งก่า)', nemesis: '☄️ เนเมซิส (ตุ่น/แกะ/กิ้งก่า)', sheep: '🐑 เดินตาม (ลูกน้อง/แกะ)' };
  const KEY = 'tx.mode.' + (g().account.id || 'x');
  const getMode = () => { try { const m = localStorage.getItem(KEY); return MODES[m] ? m : 'aio'; } catch (e) { return 'aio'; } };
  // สลับโหมด = จำไว้แล้วโหลดหน้าใหม่ (Hub/Tampermonkey จะฉีดไฟล์นี้ให้ใหม่เอง แล้วเปิดโหมดที่เลือก)
  const setMode = (m, reload = true) => { if (!MODES[m]) return false; try { localStorage.setItem(KEY, m); } catch (e) {} if (reload) setTimeout(() => location.reload(), 300); return true; };
  const mode = getMode();
  window.__txMode = { mode, MODES, get: getMode, set: setMode };
  // ปุ่มเลือกโหมด: 🤖 เล็กๆ มุมล่างซ้าย (กดแล้วค่อยกางรายการ) — ไม่ทับหน้าต่างบอท
  try {
    const box = document.createElement('div'); box.id = 'tx-mode-pick';
    box.style.cssText = 'position:fixed;bottom:6px;left:6px;z-index:2147483646;font:12px sans-serif;background:rgba(20,20,30,.8);color:#fff;border-radius:8px;padding:2px 5px;display:flex;gap:4px;align-items:center;opacity:.45;cursor:pointer;user-select:none';
    const lb = document.createElement('span'); lb.textContent = '🤖'; lb.title = 'เลือกโหมดบอท: ' + MODES[mode];
    const sel = document.createElement('select'); sel.style.cssText = 'display:none;font:12px sans-serif;background:#222;color:#fff;border:1px solid #555;border-radius:5px';
    for (const [k, v] of Object.entries(MODES)) { const o = document.createElement('option'); o.value = k; o.textContent = v; if (k === mode) o.selected = true; sel.appendChild(o); }
    const open = on => { sel.style.display = on ? '' : 'none'; box.style.opacity = on ? '1' : '.45'; };
    lb.onclick = () => open(sel.style.display === 'none');
    sel.onchange = () => { lb.textContent = '⏳'; setMode(sel.value); };
    box.append(lb, sel);
    (document.body || document.documentElement).appendChild(box);
  } catch (e) {}
  // ===================== ระบบเดิน (Nav) ใช้ร่วมทุกโหมด =====================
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
  async function edges(sc) {
    const m = await metaOf(base(sc)); const out = [];
    for (const it of m.interactables || []) if (it.script === 'ExitZone' && it.active !== false) {
      const sign = it.fields?.sign?.name, k = base(sc) + '|' + sign;
      let to = LEARN[k] || FIX[k] || SIGN[sign]; if (!to) continue; if (to === 'GUILD') to = guildScene();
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
  async function route(from, to) {
    const q = [[base(from), []]], seen = new Set([base(from)]);
    while (q.length) { const [s, path] = q.shift(); if (s === base(to)) return path; for (const e of (await edges(s)).concat(await flyEdges(s))) if (!seen.has(e.to)) { seen.add(e.to); q.push([e.to, path.concat([{ from: s, ...e }])]); } }
    return null;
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
        try { await T12.net.request({ t: 'shopBuy', item: id, n }, ['shopBuy']); k -= n; got[id] = (got[id] || 0) + n; }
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
  const MOD = {};
  // ===================== โหมด aio: TailsX_AllInOne =====================
  MOD.aio = function () {
(function () {
window.__txL=window.__txL||(()=>{let w=document.getElementById('tx-bot-layer');if(!w||!w.isConnected){w=document.createElement('div');w.id='tx-bot-layer';w.className='gp-ring';w.style.cssText='display:contents;pointer-events:auto';document.body.appendChild(w)}return w});
  'use strict';
  if (window.__aioBot) return; window.__aioBot = 1;
  const VERSION = '4.02';
  const MODS = [];
  // =====================================================================
  //  ส่วนกลาง (ใช้ร่วมกันทุกโมดูล) — แก้ให้น้อยที่สุด เพราะพังแล้วกระทบทุกด่าน
  // =====================================================================
  const C = {};
  // ตัวเดินเวลาแบบ Worker: แท็บ/หน้าต่างถูกซ่อน (เช่นสลับไปแอปอื่น) setTimeout จะโดนเบราว์เซอร์หน่วงเหลือนาทีละครั้ง → บอทช้ามาก
  C.hub = () => { if (window.__hub) return window.__hub; try { const hub = { t: new Map(), id: 1 }; hub.run = () => { const n = performance.now(); if (n - (hub.lastRun || 0) < 12) return; hub.lastRun = n; for (const [k, v] of hub.t) { if (n >= v.at) { if (v.every) v.at = n + v.every; else hub.t.delete(k); try { v.fn(); } catch (e) {} } } }; const b = new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' }); hub.worker = new Worker(URL.createObjectURL(b)); hub.worker.onmessage = () => hub.run(); window.__hub = hub; return hub; } catch (e) { return null; } };
  C.sleep = ms => new Promise(r => { const h = C.hub(); if (h) h.t.set(h.id++, { fn: r, at: performance.now() + ms }); else setTimeout(r, ms); });
  C.G = () => window.__12t?.game;
  C.send = m => window.__12t?.net?.send(m);
  C.ls = (k, v) => { try { k = 'aio.' + k; if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  C.lsJ = (k, def) => { try { const v = JSON.parse(C.ls(k) || 'null'); return v == null ? def : v; } catch (e) { return def; } };
  C.vis = el => el && el.isConnected && !el.classList.contains('hidden') && el.offsetParent !== null && !el.disabled;
  C.$ = s => [...document.querySelectorAll(s)].find(C.vis);
  C.$$ = s => [...document.querySelectorAll(s)].filter(C.vis);
  C.byText = texts => [...document.querySelectorAll('button, .gbtn, [role=button]')]
    .find(b => C.vis(b) && (texts.includes(b.innerText.trim()) || texts.includes(b.getAttribute('aria-label') || '')));
  C.press = el => {
    if (!el) return false;
    const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, pointerId: 1, pointerType: 'mouse', button: 0 };
    for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'])
      el.dispatchEvent(new (t.startsWith('pointer') ? PointerEvent : MouseEvent)(t, o));
    return true;
  };
  C.key = (code, k) => {
    dispatchEvent(new KeyboardEvent('keydown', { code, key: k, bubbles: true }));
    setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', { code, key: k, bubbles: true })), 80);
  };
  C.keyW = down => document.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: 'KeyW', key: 'w', keyCode: 87, which: 87, bubbles: true }));
  C.rnd = (a, b) => a + Math.random() * (b - a);
  // จังหวะแบบคนกด: 0.45–1.1 วิ บางครั้งหยุดคิด 1.5–3.5 วิ
  C.humanGap = () => C.sleep(Math.random() < 0.12 ? C.rnd(1500, 3500) : C.rnd(450, 1100));

  // ---- สถานะบอท (ตัวรันโมดูลเป็นคนตั้ง) ----
  let aliveFn = () => false;
  C.alive = () => aliveFn();
  C.curId = '';
  C.isCur = id => C.curId === id && C.alive();
  C.status = '';
  C.say = s => { C.status = s; };
  C.waitFor = async (fn, ms, step = 200) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = fn(); if (v) return v; await C.sleep(step); } return null; };

  // ---- ตัวละคร / กระเป๋า ----
  C.me = () => C.G()?.char;
  C.myPos = () => { const m = C.G()?.me; const r = (m?.controlled ?? m)?.root?.position; return r ? { x: r.x, z: r.z } : null; };
  C.bag = () => C.me()?.bag ?? [];
  C.bagSize = () => 30 * (1 + (C.me()?.bagPages ?? 0));
  C.freeSlots = () => { const b = C.bag(); let n = 0; for (let i = 0; i < C.bagSize(); i++) if (!b[i]) n++; return n; };
  C.charKey = () => { const c = C.me(); return c ? `${c.id ?? ''}|${c.name}|${c.slot}` : ''; };
  C.slotOf = cls => (C.G()?.chars || []).find(c => c && c.cls === cls)?.slot;
  C.CLS_TH = { chameleon: 'กิ้งก่า', rabbit: 'กระต่าย', mole: 'ตุ่น', wolf: 'หมาป่า', sheep: 'แกะ', monkey: 'ลิง', fox: 'จิ้งจอก', cat: 'แมว', dog: 'หมา', bear: 'หมี', owl: 'นกฮูก' };
  C.clsName = cls => C.CLS_TH[cls] || cls;

  // ---- สถานที่ ----
  C.npcs = () => C.G()?.place?.map?.meta?.npcs || [];
  C.boxCmds = () => (C.G()?.place?.map?.meta?.colliders?.boxes || []).flatMap(b => (b.scripts || []).map(s => s.fields?.mCommand || s.fields?.command || ''));
  C.scene = () => C.G()?.place?.map?.meta?.scene || '';
  // กิลด์ = ฉาก G30/G31 เท่านั้น (เมืองน้ำแข็ง/แคมป์ก็มี Linlin เหมือนกัน ห้ามดูจาก NPC อย่างเดียว)
  C.inGuild = () => { const s = C.scene(); return s ? /^G3[01]_/.test(s) : C.npcs().some(n => n.name === 'Owl2' || n.label === 'Linlin'); };
  C.hasPanda = () => C.npcs().some(n => /RedPanda/i.test(n.name || n.label || ''));
  C.hasAltar = () => C.boxCmds().includes('UseLifeAltar');
  C.missionName = code => Object.values(C.G()?.world?.missions || {}).find(m => m.code === code)?.name;
  C.where = isMis => {
    const pl = C.G()?.place; if (!pl) return '-';
    if (pl.kind === 'mission') return 'ในด่าน' + (isMis && isMis(pl) ? ' (ด่านที่เลือก)' : ` ${C.missionName(pl.code) || ''}`);
    if (C.inGuild()) return 'กิลด์';
    const nm = C.missionName(pl.code);
    return 'แคมป์/เมือง' + (nm ? ` (${nm})` : '');
  };

  // ---- ดักข้อมูลจากเซิร์ฟเวอร์ ----
  C.net = { st: null, chg: null, err: null };
  const endHandlers = [];
  C.onMissionEnd = fn => endHandlers.push(fn);
  (function hook() {
    const H = window.__12t?.netHandlers;
    if (!H || !H.svc) return setTimeout(hook, 1000);
    if (H.__aio) return; H.__aio = 1;
    const wrap = (name, fn) => { const o = H[name]; H[name] = m => { try { fn(m); } catch (e) {} return o?.(m); }; };
    wrap('svc', m => {
      if (m.kind === 'storage') C.net.stAt = Date.now(), C.net.st = { size: m.size ?? 24, items: m.items ?? [] };
      if (m.kind === 'change') C.net.chg = { at: Date.now(), cur: m.cur, cooldowns: m.cooldowns || [] };
    });
    wrap('storage', m => { C.net.stAt = Date.now(); C.net.st = { size: m.size ?? C.net.st?.size ?? 24, items: m.items ?? [] }; });
    wrap('error', m => { C.net.err = { ...m, at: Date.now() }; });
    window.__12t.events?.on?.('missionEnd', e => { for (const f of endHandlers) { try { f(e); } catch (x) {} } });
  })();

  // ---- ออโต้ของเกม: เปิด/ปิด/พัก (โดนแตะจอ) ----
  C.ap = { on: !!document.querySelector('.ap-auto.on'), paused: '', repeating: false };
  let pausedAt = 0;
  C.onResume = null;
  (function apHook() {
    const ev = window.__12t?.events; if (!ev?.on) return setTimeout(apHook, 1000);
    ev.on('autoplay', s => {
      if (s.paused && !C.ap.paused) pausedAt = Date.now();
      if (!s.paused) { if (C.ap.paused && C.alive()) C.onResume?.(); pausedAt = 0; }
      C.ap = s;
    });
  })();
  C.apBtn = () => document.querySelector('.ap-auto');
  let apClickAt = 0;
  C.apClick = () => { if (Date.now() - apClickAt < 1500) return false; const a = C.apBtn(); if (!a) return false; apClickAt = Date.now(); a.click(); return true; };
  // กดปุ่มออโต้: ปิด→เปิด, เปิด→ปิด, พัก→ทำต่อ
  C.setAuto = want => {
    const a = C.apBtn(); if (!a) return false;
    const on = a.classList.contains('on');
    if (want) { if (!on || C.ap.paused) return C.apClick(); return false; }
    if (on) return C.apClick();
    return false;
  };
  C.autoOff = async () => {
    for (let t = 0; t < 8 && C.apBtn()?.classList.contains('on'); t++) { C.setAuto(false); await C.sleep(500); }
    return !C.apBtn()?.classList.contains('on');
  };
  // โดนแตะจอ → ออโต้พัก → รอ N วิ แล้วกดให้ทำต่อ (คืน true ถ้ากำลังจัดการอยู่)
  C.resumeSec = 3;
  C.fixPause = () => {
    if (!C.ap.on || !C.ap.paused) return false;
    const left = C.resumeSec - (Date.now() - (pausedAt || Date.now())) / 1000;
    if (left > 0) { C.say(`ออโต้โดนขัด (แตะจอ) → ทำต่อใน ${Math.ceil(left)} วิ`); return true; }
    if (C.apClick()) C.say('ออโต้โดนขัด → กดให้ทำต่อแล้ว');
    return true;
  };
  // ตั้งออโต้ให้เก็บของ: ids = รายการ "บอทเก็บ" ของตัวนี้, only = เปิด "เก็บเฉพาะที่เลือก" หรือไม่
  C.apCfg = () => { try { return JSON.parse(localStorage.getItem('12tw.autoplay') || '{}'); } catch (e) { return {}; } };
  C.lootReady = (ids, only) => {
    const keep = C.me()?.lootKeep || [], a = C.apCfg();
    return (!only || ids.every(id => keep.includes(id))) && a.loot === true && a.lootOnly === !!only;
  };
  C.ensureLoot = async (ids, only) => {
    if (C.lootReady(ids, only)) return true;
    if (only) { const keep = C.me()?.lootKeep || []; for (const id of ids) if (!keep.includes(id)) { C.send({ t: 'lootFilter', list: 'keep', id, on: true }); await C.sleep(C.rnd(500, 1200)); } }
    const want = { loot: true, lootOnly: !!only };
    if (Object.keys(want).some(k => C.apCfg()[k] !== want[k])) {
      const panel = document.querySelector('.ap-panel'), hidden = panel?.classList.contains('hidden');
      if (hidden) { document.querySelector('.ap-gear')?.click(); await C.sleep(600); }   // สวิตช์กดได้เฉพาะตอนแผงเปิด
      const sw = rx => [...document.querySelectorAll('.ap-panel .ap-switch')].find(b => rx.test(b.parentElement?.textContent || ''));
      for (const [k, rx] of [['loot', /^เก็บของแล้วกลับแคมป์|^Pick loot/], ['lootOnly', /^เก็บเฉพาะที่เลือก|^Pick chosen/]]) {
        if (C.apCfg()[k] !== want[k]) { const b = sw(rx); if (b) { b.click(); await C.sleep(500); } }
      }
      if (hidden) { document.querySelector('.ap-close')?.click(); await C.sleep(300); }
    }
    await C.sleep(500);
    return C.lootReady(ids, only);
  };

  // ---- เดินด้วยระบบเดินของแผนที่ ----
  C.ensureMapView = async () => {
    if (document.querySelector('.am-view')) return true;
    C.key('KeyM', 'm');
    const ok = await C.waitFor(() => document.querySelector('.am-view'), 4000);
    await C.sleep(400);
    if (document.querySelector('.am-view')?.offsetParent) { C.key('KeyM', 'm'); await C.sleep(400); }
    return !!ok;
  };
  C.walkKey = k => {
    const pl = document.querySelector('.am-view'); if (!pl) return false;
    pl.setPointerCapture = () => {};
    const el = document.createElement('i'); el.dataset.walk = k; pl.appendChild(el);
    const o = { bubbles: true, pointerId: 9080, button: 0, isPrimary: true, clientX: 1, clientY: 1 };
    try { el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o)); } finally { el.remove(); }
    return true;
  };
  C.walkPoint = (x, z) => {
    const g = C.G(); if (!g || !document.querySelector('.am-view')) return false;
    const id = 'aiow' + Date.now();
    g.actors.set(id, { id, root: { position: { x, y: 0, z } } });
    try { return C.walkKey('point:' + id); } finally { g.actors.delete(id); }
  };
  C.walkTo = async (x, z, near = 1.0, timeout = 40000) => {
    for (let a = 0; a < 3 && C.alive(); a++) {
      let p = C.myPos(); if (!p) return false;
      if (Math.hypot(p.x - x, p.z - z) <= near) return true;
      await C.ensureMapView();
      C.walkPoint(x, z);
      const t0 = Date.now(); let last = p, lastMove = Date.now();
      while (C.alive() && Date.now() - t0 < timeout) {
        await C.sleep(250);
        p = C.myPos(); if (!p) return false;
        if (Math.hypot(p.x - x, p.z - z) <= near) return true;
        if (Math.hypot(p.x - last.x, p.z - last.z) > 0.3) { last = p; lastMove = Date.now(); }
        if (Date.now() - lastMove > 4000) break;
      }
    }
    const p = C.myPos(); return !!p && Math.hypot(p.x - x, p.z - z) <= near + 1.5;
  };
  C.skipTalk = () => { const s = C.$('button.talk-skip') || C.$('button.talk-next'); if (s && !s.classList.contains('voted')) C.press(s); };
  C.closeAll = async () => {
    for (let a = 0; a < 4; a++) {
      const g = document.querySelector('.shop-gui, .storage-gui, .change-gui');
      if (!g) break;
      const x = g.querySelector('.gclose') || [...g.querySelectorAll('button.gbtn')].find(b => parseFloat(b.style.left) === 184 && parseFloat(b.style.top) === -1);
      if (x) x.click(); else C.key('Escape', 'Escape');
      await C.sleep(700);
    }
  };
  // เดินไปไอคอนบนแผนที่ (หีบ / เสาเปลี่ยนตัว) เกมเดินไปและเปิดหน้าต่างให้เอง
  C.useIcon = async (rx, ready, label) => {
    for (let a = 0; a < 4 && C.alive(); a++) {
      if (ready()) return true;
      await C.closeAll();
      if (!(await C.ensureMapView())) { await C.sleep(1000); continue; }
      const find = () => [...document.querySelectorAll('[data-walk^="icon:"]')].find(e => rx.test(e.querySelector('img')?.src || e.innerHTML))?.dataset.walk;
      let k = find(), opened = false;
      if (!k) { C.key('KeyM', 'm'); opened = true; k = await C.waitFor(find, 3000); }
      if (!k) { if (opened) C.key('KeyM', 'm'); C.say(`ไม่เจอ${label}บนแผนที่`); return false; }
      const p0 = C.myPos();
      C.walkKey(k);
      if (opened) { await C.sleep(500); C.key('KeyM', 'm'); }
      C.say(`เดินไป${label}`);
      await C.sleep(3000);
      const p1 = C.myPos();
      if (!ready() && p0 && p1 && Math.hypot(p1.x - p0.x, p1.z - p0.z) < 0.05) { C.say(`สั่งเดินไป${label}ไม่ติด ลองใหม่ (${a + 1}/4)`); continue; }
      if (await C.waitFor(ready, 15000)) return true;
    }
    return !!ready();
  };
  C.talk = async (npc, ready) => {
    for (let a = 0; a < 3 && C.alive(); a++) {
      if (ready()) return true;
      const meta = C.npcs().find(n => n.label === npc || n.name === npc);
      if (!(await C.ensureMapView())) { await C.sleep(1000); continue; }
      const p0 = C.myPos();
      C.walkKey('npc:' + (meta?.name || npc));
      await C.sleep(3000);
      const p1 = C.myPos();
      if (!ready() && p0 && p1 && Math.hypot(p1.x - p0.x, p1.z - p0.z) < 0.05) { C.say(`สั่งเดินไปหา ${npc} ไม่ติด ลองใหม่ (${a + 1}/3)`); continue; }
      const t0 = Date.now();
      while (C.alive() && Date.now() - t0 < 30000) {
        await C.sleep(400);
        if (ready()) return true;
        if ((Date.now() - t0) % 1200 < 400) C.skipTalk();
      }
    }
    return !!ready();
  };

  // ---- คลัง ----
  C.stGui = () => document.querySelector('.storage-gui');
  C.openStorage = async () => {
    C.net.st = null;
    if (!(await C.useIcon(/storagebox/i, C.stGui, 'หีบคลัง'))) { C.say('เปิดคลังไม่ขึ้น'); return false; }
    if (!(await C.waitFor(() => C.net.st, 6000))) { C.say('ไม่ได้ข้อมูลคลังจากเกม'); await C.closeAll(); return false; }
    // รอคลังโหลดครบ: ข้อมูลต้องนิ่ง 1.5 วิ และเปิดมาแล้วอย่างน้อย 2.5 วิ
    const t0 = Date.now();
    while (Date.now() - t0 < 7000 && (Date.now() - t0 < 2500 || Date.now() - (C.net.stAt || 0) < 1500)) await C.sleep(250);
    return true;
  };
  const sameStack = (a, b, stack) => a && b && a.id === b.id && !a.locked && !b.locked && (b.n || 1) < stack;
  // ฝากของในกระเป๋าที่ pred(item) เป็นจริง (คลังต้องเปิดอยู่) คืนจำนวนชิ้นที่ฝากได้
  C.deposit = async (pred, stack = 99, label = 'ของ') => {
    let fails = 0, moved = 0, rechk = 0;
    const bad = new Set();   // ช่องคลังที่ฝากแล้วไม่เข้า (กองเต็มจริงแล้ว) → ไม่กดซ้ำ
    while (C.alive() && fails < 2) {
      const list = C.bag().map((b, i) => b && !b.locked && pred(b) && i < C.bagSize() ? i : -1).filter(i => i >= 0);
      if (!list.length) break;
      const b = list[0], it = C.bag()[b], items = C.net.st.items, size = C.net.st.size;
      let s = -1;
      for (let i = 0; i < size && s < 0; i++) if (!bad.has(i) && sameStack(it, items[i], stack)) s = i;
      for (let i = 0; i < size && s < 0; i++) if (!bad.has(i) && !items[i]) s = i;
      if (s < 0) { if (!rechk++) { C.say('คลังดูเหมือนเต็ม รอคลังโหลดให้ครบแล้วเช็กอีกที'); await C.sleep(2500); continue; } C.say('คลังเต็ม ฝากต่อไม่ได้'); break; }
      const before = JSON.stringify(it);
      C.send({ t: 'stSwap', s, b, to: 's' });
      const ok = await C.waitFor(() => JSON.stringify(C.bag()[b] ?? null) !== before, 4000);
      if (ok) { moved += Math.max(0, (it.n || 1) - (C.bag()[b]?.id === it.id ? (C.bag()[b].n || 1) : 0)); fails = 0; } else { fails++; bad.add(s); }
      C.say(`ฝาก${label} เหลือ ${Math.max(0, list.length - 1)} กอง`);
      await C.humanGap();
    }
    return moved;
  };
  // ถอนของในคลังที่ pred(item) เป็นจริง จนกระเป๋าเต็ม (คลังต้องเปิดอยู่) คืนจำนวนกอง
  C.withdraw = async (pred, stack = 99, label = 'ของ', maxStacks = Infinity) => {
    let moved = 0, fails = 0, rechk = 0;
    while (C.alive() && fails < 4 && moved < maxStacks) {
      const items = C.net.st.items, size = C.net.st.size;
      let s = -1;
      for (let i = 0; i < size && s < 0; i++) if (items[i] && !items[i].locked && pred(items[i])) s = i;
      if (s < 0) { if (!moved && !rechk++) { C.say('ยังไม่เห็นของในคลัง รอคลังโหลดให้ครบแล้วเช็กอีกที'); await C.sleep(2500); continue; } break; }
      const it = items[s], B = C.bag();
      let b = -1;
      for (let i = 0; i < C.bagSize() && b < 0; i++) if (sameStack(it, B[i], stack)) b = i;
      for (let i = 0; i < C.bagSize() && b < 0; i++) if (!B[i]) b = i;
      if (b < 0) break;
      const before = JSON.stringify(B[b] ?? null);
      C.send({ t: 'stSwap', s, b, to: 'b' });
      const ok = await C.waitFor(() => JSON.stringify(C.bag()[b] ?? null) !== before, 4000);
      if (ok) { moved++; fails = 0; } else fails++;
      C.say(`ถอน${label}จากคลัง ${moved} กอง · กระเป๋าว่าง ${C.freeSlots()}`);
      await C.humanGap();
    }
    return moved;
  };

  // ---- ขายที่ Linlin (กิลด์) ----
  C.shopOpen = () => { const s = document.querySelector('.shop-gui'); return s && s.offsetParent !== null; };
  // ขายของในกระเป๋าที่ pred(item) เป็นจริง คืน { gil, n } (n = จำนวนชิ้นที่ขาย)
  C.sell = async (pred, label = 'ของ', npc = 'Linlin') => {
    const slots = () => C.bag().map((b, i) => b && !b.locked && b.id[0] !== 'k' && pred(b) && i < C.bagSize() ? i : -1).filter(i => i >= 0);
    if (!slots().length) return { gil: 0, n: 0 };
    C.say(`เดินไปขาย${label}ที่ ${npc}`);
    if (npc === 'Linlin' || !C.shopOpen()) { await C.closeAll(); if (!(await C.talk(npc, C.shopOpen))) { C.say(`เปิดร้าน ${npc} ไม่ได้`); return null; } }
    await C.sleep(800);
    const gil0 = C.me()?.gil ?? 0, who = C.charKey();
    let fails = 0, n = 0;
    while (C.alive() && fails <= 3) {
      if (C.charKey() !== who) { C.say('ตัวละครเปลี่ยนระหว่างขาย'); break; }
      const list = slots(); if (!list.length) break;
      const slot = list[0], it = C.bag()[slot], before = JSON.stringify(it);
      C.say(`ขาย${label} เหลือ ${list.length} ช่อง`);
      C.send({ t: 'shopSell', slot, n: it.n });
      let ok = await C.waitFor(() => JSON.stringify(C.bag()[slot] ?? null) !== before, 2500);
      if (!ok) { C.send({ t: 'shopSell', slot, n: it.n, valuable: true }); ok = await C.waitFor(() => JSON.stringify(C.bag()[slot] ?? null) !== before, 2500); }
      if (ok) { n += it.n || 1; fails = 0; } else fails++;
      await C.humanGap();
    }
    const gil = Math.max(0, (C.me()?.gil ?? 0) - gil0);
    await C.closeAll();
    return { gil, n };
  };

  // ---- เปลี่ยนตัวที่ Life Altar (เลือกตามเผ่า) ----
  C.chgGui = () => document.querySelector('.change-gui');
  C.changeTo = async cls => {
    if (C.me()?.cls === cls) return true;
    const slot = C.slotOf(cls);
    if (slot == null) { C.say(`ไม่มีตัวละคร${C.clsName(cls)}ในบัญชีนี้`); return false; }
    await C.autoOff();
    C.net.chg = null;
    if (!(await C.useIcon(/lifealtar/i, C.chgGui, 'เสาเปลี่ยนตัว'))) { C.say('เปิดหน้าเปลี่ยนตัวไม่ขึ้น'); return false; }
    await C.waitFor(() => C.net.chg, 3000);
    const cd = (C.net.chg?.cooldowns?.[slot] || 0) * 1000;   // เกมส่งมาเป็นวินาที
    if (cd > 0) {
      await C.closeAll();
      const t0 = Date.now();
      while (C.alive() && Date.now() - t0 < cd + 500) { await C.sleep(1000); C.say(`${C.clsName(cls)} ติดคูลดาวน์เปลี่ยนตัว อีก ${Math.max(0, Math.ceil((cd - (Date.now() - t0)) / 1000))} วิ`); }
      return false;
    }
    await C.sleep(1300);
    const t0 = Date.now();
    C.send({ t: 'change', slot });
    C.say(`เปลี่ยนเป็น${C.clsName(cls)}`);
    const ok = await C.waitFor(() => C.me()?.cls === cls, 15000);
    if (!ok && C.net.err && C.net.err.at > t0 && C.net.err.req === 'change') C.say(`เปลี่ยนตัวไม่สำเร็จ (${C.net.err.code || 'error'})`);
    await C.sleep(1500);
    await C.closeAll();
    return !!ok;
  };

  // ---- สร้างห้องด่านแล้วเริ่ม (แพนด้าแดง) ----
  C.boardOpen = () => { const b = C.$('.mission-ui'); return b && b.children.length > 0 ? b : null; };
  C.startMission = async (chapter, row, label) => {
    const room = C.G()?.room;
    if (room && room.state === 'open') {
      const s = C.byText(['เริ่ม', 'Start']);
      if (s) { C.press(s); C.say(`กดเริ่มด่าน ${label}`); await C.waitFor(() => C.G()?.place?.kind === 'mission', 20000); }
      return;
    }
    C.say('เดินไปหาแพนด้าแดง');
    await C.closeAll();
    if (!(await C.talk('RedPanda', C.boardOpen))) { C.say('กระดานภารกิจไม่ขึ้น ลองใหม่'); return; }
    await C.sleep(600);
    const findRow = () => [...document.querySelectorAll('button.mrow')].find(b => C.vis(b) && b.innerText.trim().startsWith(row));
    let r = findRow();
    if (!r) {
      const tab = [...document.querySelectorAll('.mission-ui button.captioned')].find(b => C.vis(b) && b.getAttribute('aria-label') === chapter);
      if (tab) { C.press(tab); await C.sleep(700); r = await C.waitFor(findRow, 3000); }
    }
    if (!r && !C.inGuild() && window.__txNav && !C.__navBack) {
      // กระดานที่นี่ไม่มีด่านนี้ (เช่นอยู่เมืองน้ำแข็ง/เมืองแสง) → เดินกลับกิลด์แล้วลองใหม่
      C.say(`ที่นี่ไม่มีด่าน ${label} → เดินกลับกิลด์`);
      await C.closeAll(); C.__navBack = true;
      try { await window.__txNav.api.goGuild(); } catch (e) { C.say('เดินกลับกิลด์ไม่สำเร็จ: ' + (e.message || e)); }
      try { return await C.startMission(chapter, row, label); } finally { C.__navBack = false; }
    }
    if (!r) { C.say(`ไม่เจอด่าน ${label} ในกระดาน (ปลดล็อกหรือยัง?)`); return; }
    if (!r.classList.contains('selected')) { C.press(r); await C.sleep(600); }
    for (let t = 1; t <= 4 && C.alive(); t++) {
      const create = await C.waitFor(() => C.byText(['สร้าง', 'Create']), 4000);
      if (!create) { C.say('ไม่เจอปุ่มสร้างห้อง'); return; }
      C.press(create); C.say(`สร้างห้อง ${label}`);
      if (await C.waitFor(() => C.G()?.room?.state === 'open', 3000)) break;
    }
    await C.sleep(800);
    const s = await C.waitFor(() => C.byText(['เริ่ม', 'Start']), 4000);
    if (s) { C.press(s); C.say(`กดเริ่มด่าน ${label}`); await C.waitFor(() => C.G()?.place?.kind === 'mission', 20000); }
  };

  // ---- จบด่าน: กด Guild (กลับกิลด์) ----
  C.pressGuild = async () => {
    const sc = C.G()?.place?.map?.meta?.scene;
    const t0 = Date.now();
    while (Date.now() - t0 < 30000 && C.G()?.place?.map?.meta?.scene === sc) {
      const btn = [...document.querySelectorAll('.cg-ret')].find(e => e.dataset.testid !== 'cg-camp' && e.isConnected);
      if (btn) btn.click();
      else if (Date.now() - t0 > 4000) C.send({ t: 'missionReturn', to: 'guild' });
      await C.sleep(700);
    }
  };

  C.perH = (v, ms) => ms < 60000 ? '-' : Math.round(v * 3600000 / ms).toLocaleString();
  C.hms = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  C.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  C.itemName = id => C.G()?.world?.items?.[id]?.name || id;
  // ไอคอนของ: ถ้าข้อมูลเกมยังโหลดไม่เสร็จตอนวาดหน้าตั้งค่า (เคยขึ้น ❔) → วางช่องไว้ก่อน แล้วเติมรูปทีหลังเอง
  C.icon = (id, px = 22) => { const ic = C.G()?.world?.items?.[id]?.icon; return `<img data-ic="${id}" src="${ic ? '/assets/' + ic : ''}" alt="" style="width:${px}px;height:${px}px;vertical-align:middle;${ic ? '' : 'background:#334;border-radius:4px'}">`; };
  setInterval(() => { try { const W = C.G()?.world?.items; if (!W) return; document.querySelectorAll('img[data-ic]').forEach(im => { if (im.getAttribute('src')) return; const ic = W[im.dataset.ic]?.icon; if (ic) { im.src = '/assets/' + ic; im.style.background = ''; } }); } catch (e) {} }, 2000);
  // =====================================================================
  //  โมดูล: ฟามของ (13/6 ขายของ, 15/6 แร่ ฝากคลัง-ตัวขาย)
  // =====================================================================
  const ORES = [['m_spm1', 'Acacite'], ['m_spm2', 'Murad'], ['m_spm3', 'Suntide'], ['m_spm4', 'Anema'], ['m_spm5', 'Berock'], ['m_spm6', 'Zeranite'], ['m_spm7', 'Meteorite']];
  const FARM_PRESETS = {
    f136: {
      label: '13/6', title: 'ฟามของขาย 13/6', codes: [956, 949], scene: /^M949/, chapter: '13', row: '#13/6',
      // ขายทุกอย่างที่ไม่อยู่ในรายการเก็บ, ของในรายการเก็บที่ครบกองฝากเข้าคลัง, ตัวเดียว
      mode: 'sell', lootOnly: false,
      def: { freeMin: 8, stack: 99, keep: ORES.map(o => o[0]), extra: '', resume: 3 },
    },
    f156: {
      label: '15/6', title: 'ฟามแร่ 15/6', codes: [1506, 906], scene: /^M906/, chapter: '15', row: '#15/6',
      // ตัวฟามเก็บแต่แร่ → ฝากคลังทุกกอง → ตัวขายถอนไปขายจนหมด → กลับตัวฟาม
      mode: 'ore', lootOnly: true,
      def: { freeMin: 3, stack: 99, keep: ORES.map(o => o[0]), extra: '', resume: 3, farmer: 'chameleon', seller: 'rabbit' },
    },
  };

  function makeFarm(id) {
    const P = FARM_PRESETS[id];
    const isMis = pl => !!pl && pl.kind === 'mission' && (P.codes.includes(pl.code) || P.scene.test(pl.map?.meta?.scene || ''));
    const PH_TH = { farm: 'ฟามด่าน', service: 'ขาย/ฝากของ', deposit: 'ฝากแร่เข้าคลัง', toSeller: 'ไปเปลี่ยนเป็นตัวขาย', sell: 'ถอนแร่ไปขาย', toFarmer: 'ไปเปลี่ยนกลับตัวฟาม', start: `สร้างห้อง ${P.label}` };
    let ctx = null, phase = 'farm', ride = false, goingGuild = false, idleSince = 0, campFail = 0;
    const setPhase = p => { phase = p; C.ls(id + '.phase', p); };
    const setRide = v => { ride = v; C.ls(id + '.ride', v ? '1' : '0'); };
    const cfg = () => ctx.cfg;
    const keepIds = () => [...cfg().keep, ...String(cfg().extra || '').split(/[\s,]+/).map(x => x.trim()).filter(Boolean)];
    const isKeep = it => keepIds().includes(it.id);
    const FREE_MIN = () => Math.max(1, Math.min(60, +cfg().freeMin || P.def.freeMin));
    const STACK = () => Math.max(1, Math.min(999, +cfg().stack || 99));
    const isFarmer = () => P.mode === 'sell' || C.me()?.cls === cfg().farmer;
    const isSeller = () => P.mode === 'ore' && C.me()?.cls === cfg().seller;
    const keepCount = () => C.bag().reduce((n, b) => n + (b && !b.locked && isKeep(b) ? (b.n || 1) : 0), 0);
    const keepSlots = () => C.bag().filter((b, i) => b && !b.locked && isKeep(b) && i < C.bagSize()).length;
    const junkSlots = () => C.bag().filter((b, i) => b && !b.locked && !isKeep(b) && b.id[0] !== 'k' && i < C.bagSize()).length;

    // จบด่าน
    C.onMissionEnd(() => {
      if (!ctx || !C.isCur(id) || !isMis(C.G()?.place) || !isFarmer()) return;
      ctx.st.runs++; ctx.save();
      if (phase === 'farm' && C.freeSlots() <= FREE_MIN()) backToGuild();
    });
    async function backToGuild() {
      if (goingGuild) return; goingGuild = true;
      try {
        setPhase(P.mode === 'ore' ? 'deposit' : 'service');
        const sc = C.G()?.place?.map?.meta?.scene;
        C.say('กระเป๋าใกล้เต็ม → รอเก็บของรอบนี้แล้วกลับกิลด์');
        let snap = JSON.stringify(C.bag()), changed = false, stableAt = Date.now();
        const w0 = Date.now();
        while (Date.now() - w0 < 6000 && C.G()?.place?.map?.meta?.scene === sc) {
          await C.sleep(250);
          const now = JSON.stringify(C.bag());
          if (now !== snap) { snap = now; changed = true; stableAt = Date.now(); }
          if (changed && Date.now() - stableAt > 1200) break;
          if (C.freeSlots() <= 0) break;
        }
        if (C.G()?.place?.map?.meta?.scene !== sc) return;
        C.say('กดกลับกิลด์');
        await C.pressGuild();
      } finally { goingGuild = false; }
    }

    // ขั้นตอนที่กิลด์
    async function serviceSell() {    // 13/6: ขายทุกอย่างที่ไม่เก็บ → ฝากของเก็บที่ครบกอง
      if (junkSlots()) {
        const r = await C.sell(it => !isKeep(it), 'ของ');
        if (!r) return false;
        ctx.st.gil += r.gil; ctx.st.sold += r.n; ctx.st.trips++; ctx.save();
        if (junkSlots()) return false;
      }
      const full = C.bag().some(b => b && !b.locked && isKeep(b) && (b.n || 1) >= STACK());
      if (full) {
        if (!(await C.openStorage())) return true;   // เปิดคลังไม่ได้ก็ไปฟามต่อ
        ctx.st.dep += await C.deposit(it => isKeep(it) && (it.n || 1) >= STACK(), STACK(), 'ของครบกอง');
        ctx.save();
        await C.closeAll();
      }
      return true;
    }
    async function step() {
      const g = C.G(); if (!g?.place || !g.char) { C.say('รอโหลดเกม'); return; }
      if (goingGuild) return;
      const pl = g.place;
      if (ride && pl.kind !== 'mission' && C.inGuild()) setRide(false);

      if (pl.kind === 'mission') {
        if (!isMis(pl)) { C.say('อยู่ด่านอื่น รอจบด่าน'); return; }
        C.skipTalk();
        if (ride || (!isFarmer() && (phase === 'sell' || phase === 'toSeller'))) {
          // เข้าด่านมาเพื่อกลับกิลด์: ให้ออโต้เล่นจบ แล้วกด Guild
          if (!ride) setRide(true);
          if (document.querySelector('.cg-ret')) { await C.sleep(1500); C.say('จบด่าน → กด Guild กลับกิลด์'); await C.pressGuild(); return; }
          if (C.fixPause()) return;
          C.setAuto(true); C.say('เข้าด่านเพื่อกลับกิลด์ → รอจบด่านแล้วกด Guild'); return;
        }
        if (!isFarmer()) {
          if (!C.fixPause() && !document.querySelector('.cg-ret')) C.setAuto(true);
          if (phase === 'farm') setPhase('toFarmer');
          C.say('ตัวนี้ไม่ใช่ตัวฟาม → ให้ออโต้เล่นจบ แล้วไปเปลี่ยนเป็นตัวฟาม'); return;
        }
        if (phase !== 'farm' && phase !== 'deposit' && phase !== 'service') setPhase('farm');
        if (C.fixPause()) return;
        if (!document.querySelector('.cg-ret') && C.setAuto(true)) C.say('เปิดออโต้ในด่าน');
        if ((phase === 'deposit' || phase === 'service') && document.querySelector('.cg-ret')) { backToGuild(); return; }
        C.say(`ในด่าน ${P.label} · กระเป๋าว่าง ${C.freeSlots()} ช่อง`);
        return;
      }

      // ---- ในเมือง ----
      if (phase === 'farm') {
        if (!isFarmer()) { setPhase('toFarmer'); return; }
        if (!C.lootReady(keepIds(), P.lootOnly)) { C.say('ตั้งค่าออโต้ให้เก็บของ'); await C.ensureLoot(keepIds(), P.lootOnly); return; }
        if (C.freeSlots() <= FREE_MIN() && C.inGuild() && (P.mode === 'sell' ? junkSlots() || keepSlots() : keepSlots())) { setPhase(P.mode === 'ore' ? 'deposit' : 'service'); return; }
        if (C.fixPause()) { idleSince = 0; return; }
        if (C.setAuto(true)) { C.say('เปิดออโต้ให้เกมวนด่านต่อ'); idleSince = 0; return; }
        // ออโต้วนด่านซ้ำได้เฉพาะตอนกลับแคมป์เอง ถ้าโดนขัด/ไม่วนแล้ว 8 วิ → บอทสร้างห้องเอง
        const apTxt = document.querySelector('.ap-status')?.textContent || '';
        if (!C.ap.repeating || /รอเข้าภารกิจ|Waiting for a mission/i.test(apTxt)) {
          idleSince ||= Date.now();
          const left = Math.ceil((8000 - (Date.now() - idleSince)) / 1000);
          if (left <= 0 && C.hasPanda()) { setPhase('start'); idleSince = 0; return; }
          C.say(`ออโต้ไม่วนด่านต่อ → บอทจะสร้างห้องเองใน ${Math.max(0, left)} วิ`); return;
        }
        idleSince = 0;
        C.say(`ออโต้เกมกำลังวน ${P.label} · กระเป๋าว่าง ${C.freeSlots()} ช่อง`);
        return;
      }
      if (phase === 'start' && !C.inGuild() && C.hasPanda()) {
        if (!isFarmer()) { setPhase('toFarmer'); return; }
        await C.autoOff(); await C.ensureLoot(keepIds(), P.lootOnly); await C.startMission(P.chapter, P.row, P.label);
        if (C.G()?.place?.kind === 'mission') setPhase('farm');
        return;
      }
      if (!C.inGuild()) {
        // อยู่แคมป์/เมือง: ตัวฟาม → ฟามต่อเลย (กระเป๋าใกล้เต็มจะกด Guild ตอนจบด่าน)
        if (isFarmer() && C.hasPanda()) { setPhase('start'); return; }
        //  ตัวอื่น → เปลี่ยนเป็นตัวฟามที่เสาในแคมป์
        if (P.mode === 'ore' && C.hasAltar() && C.hasPanda() && campFail < 2) {
          C.say('อยู่นอกกิลด์ → เปลี่ยนเป็นตัวฟามแล้วไปฟามต่อ');
          if (await C.changeTo(cfg().farmer)) { campFail = 0; setPhase('start'); } else campFail++;
          return;
        }
        campFail = 0;
        if (C.hasPanda()) {   // ไม่มีเสา → เข้าด่านหนึ่งรอบแล้วกด Guild
          C.say(`อยู่นอกกิลด์ → เข้า ${P.label} หนึ่งรอบแล้วกด Guild กลับกิลด์`);
          setRide(true); await C.autoOff(); await C.startMission(P.chapter, P.row, P.label);
        } else C.say('อยู่นอกกิลด์ และที่นี่ไม่มีแพนด้าแดง: พาตัวละครไปกิลด์หรือแคมป์ก่อน');
        await C.sleep(1000);
        return;
      }
      await C.autoOff();
      if (phase === 'service') { if (await serviceSell()) setPhase('start'); else await C.sleep(2000); return; }
      if (phase === 'deposit') {
        if (!keepSlots()) { setPhase('toSeller'); return; }
        if (!(await C.openStorage())) { await C.sleep(2000); return; }
        const moved = await C.deposit(isKeep, STACK(), 'แร่'); ctx.st.dep += moved; ctx.save();
        await C.closeAll();
        if (!keepSlots()) { ctx.st.trips++; ctx.save(); setPhase('toSeller'); }
        // ฝากไม่หมด = คลังเต็มแล้ว → ไม่ต้องเปิดๆปิดๆ คลังวนไป: ไปเปลี่ยนเป็นตัวขาย ถอนแร่จากคลังไปขายให้คลังว่างก่อน (แร่ที่ค้างในตัวฟามค่อยฝากรอบหน้า)
        else { C.say(`คลังเต็ม ฝากไม่หมด (ค้างในตัว ${keepSlots()} กอง) → ไปเปลี่ยนเป็นตัวขาย ขายแร่ในคลังก่อน`); ctx.st.trips++; ctx.save(); setPhase('toSeller'); }
        return;
      }
      if (phase === 'toSeller') { if (isSeller() || await C.changeTo(cfg().seller)) setPhase('sell'); return; }
      if (phase === 'sell') {
        if (!isSeller()) { setPhase('toSeller'); return; }
        if (keepSlots()) {
          const r = await C.sell(isKeep, 'แร่');
          if (r) { ctx.st.gil += r.gil; ctx.st.sold += r.n; ctx.save(); }
          return;
        }
        // กระเป๋ากระต่ายเต็ม → ขายของขยะทิ้งก่อน (เก็บยา/ของกิน f_* กับกุญแจไว้) ไม่งั้นถอนแร่ไม่ได้
        if (C.freeSlots() < 2) {
          const junk = it => !isKeep(it) && it.id[0] !== 'f';
          if (C.bag().some((it, i) => it && !it.locked && junk(it) && i < C.bagSize())) {
            C.say('กระเป๋าตัวขายเต็ม → ขายของขยะก่อนถอนแร่');
            const r = await C.sell(junk, 'ของขยะ');
            if (r) { ctx.st.gil += r.gil; ctx.save(); }
            return;
          }
          C.say('กระเป๋าตัวขายเต็มไปด้วยยา ถอนแร่ไม่ได้ → เคลียร์กระเป๋ากระต่ายก่อน'); setPhase('toFarmer'); return;
        }
        if (!(await C.openStorage())) { await C.sleep(2000); return; }
        const got = await C.withdraw(isKeep, STACK(), 'แร่');
        await C.closeAll();
        if (got === 0 && !keepSlots()) { C.say('แร่ในคลังหมดแล้ว'); setPhase('toFarmer'); }
        return;
      }
      if (phase === 'toFarmer') { if (isFarmer() || await C.changeTo(cfg().farmer)) setPhase('start'); return; }
      if (phase === 'start') {
        if (!isFarmer()) { setPhase('toFarmer'); return; }
        await C.ensureLoot(keepIds(), P.lootOnly); await C.startMission(P.chapter, P.row, P.label);
        if (C.G()?.place?.kind === 'mission') setPhase('farm');
        return;
      }
      setPhase('farm');
    }

    // นับของที่เก็บได้ = ของในรายการเก็บในกระเป๋าตัวฟามที่เพิ่มขึ้น (ตอนเปิดคลังไม่นับ)
    let lastN = null, lastK = '';
    setInterval(() => {
      if (!ctx || !C.isCur(id)) { lastN = null; return; }
      const k = C.charKey();
      if (k !== lastK || !isFarmer() || C.stGui()) { lastK = k; lastN = null; return; }
      const n = keepCount(); if (lastN !== null && n > lastN) { ctx.st.got += n - lastN; ctx.save(); } lastN = n;
    }, 1000);

    return {
      id, tab: P.label, title: P.title,
      def: P.def,
      blank: () => ({ runs: 0, got: 0, dep: 0, sold: 0, gil: 0, trips: 0 }),
      settings(c) {
        const charOpts = sel => (C.G()?.chars || []).filter(Boolean).map(ch => `<option value="${ch.cls}" ${ch.cls === sel ? 'selected' : ''}>${C.clsName(ch.cls)} · ${C.esc(ch.name)}</option>`).join('') || `<option value="${sel}">${C.clsName(sel)}</option>`;
        return (P.mode === 'ore' ? `<label>ตัวฟาม <select data-c="farmer">${charOpts(c.farmer)}</select></label><br><label>ตัวขาย <select data-c="seller">${charOpts(c.seller)}</select></label><br>` : '')
          + `<label>กลับไป${P.mode === 'ore' ? 'ฝาก' : 'ขาย'}เมื่อกระเป๋าว่าง ≤ <input data-c="freeMin" data-num="1-60" type="number" style="width:44px"> ช่อง</label><br>`
          + `<div style="margin-top:3px">${P.mode === 'ore' ? 'แร่ที่เก็บ/ฝาก/ขาย' : 'ของที่ไม่ขาย (ครบกองฝากคลัง)'}:</div>`
          + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 6px">${ORES.map(([oid, nm]) => `<label title="${oid}" style="white-space:nowrap"><input type="checkbox" data-keep="${oid}" ${c.keep.includes(oid) ? 'checked' : ''}>${C.icon(oid)} ${nm}</label>`).join('')}</div>`
          + `<div style="margin-top:3px">ไอดีของอื่นเพิ่ม (คั่นด้วย , ):</div><input data-c="extra" placeholder="เช่น f_qhp1" style="width:100%;box-sizing:border-box">`;
      },
      attach(c) { if (!ctx) ctx = c; },
      start(c) {
        ctx = c;
        phase = C.ls(id + '.phase') || 'farm'; ride = C.ls(id + '.ride') === '1';
        if (P.mode === 'ore') {
          if (c.cfg.farmer === c.cfg.seller) return 'ตัวฟามกับตัวขายต้องเป็นคนละตัว';
          if (C.slotOf(c.cfg.farmer) == null || C.slotOf(c.cfg.seller) == null) return 'บัญชีนี้ไม่มีตัวฟามหรือตัวขายที่ตั้งไว้ (ดู ⚙ ตั้งค่า)';
          setPhase(isSeller() ? 'sell' : 'farm');
        } else setPhase('farm');
        setRide(false); idleSince = 0; campFail = 0;
        return null;
      },
      step,
      info(c) {
        const st = c.st, ms = c.ms(), ch = C.me();
        return `ตัวนี้: ${ch ? C.clsName(ch.cls) + ' · ' + C.esc(ch.name) : '-'} ${isFarmer() ? '<b style="color:#8d8">(ฟาม)</b>' : isSeller() ? '<b style="color:#fc6">(ขาย)</b>' : ''}<br>`
          + `อยู่ที่: ${C.esc(C.where(isMis))}${ride ? ' · <b style="color:#fc6">กำลังกลับกิลด์</b>' : ''}<br>`
          + `ขั้นตอน: <b>${PH_TH[phase] || phase}</b><br>`
          + `จบด่าน: ${st.runs} รอบ · <b>${C.perH(st.runs, ms)}</b>/ชม.<br>`
          + `${P.mode === 'ore' ? 'แร่' : 'ของเก็บ'}ที่ได้: ${st.got.toLocaleString()} ชิ้น · <b>${C.perH(st.got, ms)}</b>/ชม.<br>`
          + `ฝากคลัง: ${st.dep.toLocaleString()} ชิ้น · ขาย: ${st.sold.toLocaleString()} ชิ้น<br>`
          + `Gil จากการขาย: ${st.gil.toLocaleString()} · <b>${C.perH(st.gil, ms)}</b>/ชม.<br>`
          + `กระเป๋าว่าง: ${C.freeSlots()} ช่อง (กลับเมื่อ ≤ ${FREE_MIN()})`;
      },
      mini: () => PH_TH[phase] || phase,
      skip() { const nx = P.mode === 'ore' ? { farm: 'deposit', deposit: 'toSeller', toSeller: 'sell', sell: 'toFarmer', toFarmer: 'start', start: 'farm' } : { farm: 'service', service: 'start', start: 'farm' }; setPhase(nx[phase] || 'farm'); return PH_TH[phase]; },
    };
  }
  MODS.push(makeFarm('f136'), makeFarm('f156'));
  // =====================================================================
  //  โมดูล: 1/5 ป้อมตุ่น (ตัวหลักวางป้อม / ลูกน้องรับ EXP เปลี่ยนตัวที่เสา)
  // =====================================================================
  (function () {
    const MISSION = 105;
    const PER_SPOT = 3, SPOT_R = 12, SPACING = 5.9, TOWER_CD = 8, BUFF_LEFT = 18;
    const TOWER = 'mol_autoGyroGun', BUFF = 'mol_synchroMole', POTION = 'f_mpp';
    const T = () => performance.now() / 1000;
    const gme = () => C.G()?.me;
    const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    const mp = () => gme()?.combat?.mp ?? 0;
    const nowG = () => gme()?.runtime?.ctx?.now?.() ?? 0;
    const buffLeft = () => { const s = gme()?.statuses?.synchroMole; return s ? s.until - nowG() : 0; };
    const actors = () => [...(C.G()?.actors?.values() ?? [])];
    const isGun = a => /^AutoGyroGun\d$/.test(a?.type || '') && !a.dead && (a.hp ?? 1) > 0;
    const allGuns = () => actors().filter(isGun).map(a => ({ a, x: a.root.position.x, z: a.root.position.z }));
    const myGuns = () => { const id = gme()?.id; return allGuns().filter(o => o.a.ownerId === id); };
    const inMission = () => { const p = C.G()?.place; return p && p.kind === 'mission' && p.code === MISSION && p.ready !== false; };
    let ctx = null;

    let spotsCache = null, spotsScene = null;
    function spots() {
      const p = C.G()?.place; const sc = p?.map?.meta?.scene;
      if (spotsCache && spotsScene === sc) return spotsCache;
      const pts = p?.map?.meta?.points || {};
      spotsCache = Object.entries(pts).filter(([k]) => /^SpawnPoint\d+$/.test(k)).map(([k, v]) => ({ name: k, x: v.pos[0], z: v.pos[2], bad: new Map(), skipUntil: 0 }));
      spotsScene = sc;
      return spotsCache;
    }
    const countAt = s => myGuns().filter(o => dist(o, s) <= SPOT_R).length;
    function walkable(x, z) {
      const gr = C.G()?.place?.map?.grid; if (!gr) return false;
      for (const [dx, dz] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) if (!Number.isFinite(gr.rawAt(x + dx, z + dz))) return false;
      return true;
    }
    function candidate(s) {
      const guns = allGuns(), t = T();
      for (const r of [0, 2.5, 4.5, 6.5, 8.5]) {
        const n = r === 0 ? 1 : 12;
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2, x = s.x + r * Math.cos(a), z = s.z + r * Math.sin(a);
          const key = Math.round(x) + ',' + Math.round(z);
          if ((s.bad.get(key) || 0) > t) continue;
          if (!walkable(x, z)) continue;
          if (guns.some(o => Math.hypot(o.x - x, o.z - z) < SPACING)) continue;
          return { x, z, key, r };
        }
      }
      return null;
    }
    const slots = () => [...document.querySelectorAll('.cmdslot[data-cmd]')];
    async function useCmd(prefix, back = TOWER) {
      let idx = -1;
      for (let k = 0; k < 4; k++) { idx = slots().findIndex(s => s.dataset.cmd.startsWith(prefix)); if (idx >= 0) break; C.key('Tab', 'Tab'); await C.sleep(350); }
      if (idx < 0) return false;
      const d = (idx + 1) % 10;
      C.key('Digit' + d, String(d));
      await C.sleep(300);
      if (back && !slots().some(s => s.dataset.cmd.startsWith(back)))
        for (let k = 0; k < 3 && !slots().some(s => s.dataset.cmd.startsWith(back)); k++) { C.key('Tab', 'Tab'); await C.sleep(350); }
      return true;
    }
    let lastBuffTry = 0, nextTower = 0, lastPot = 0;
    async function doPotion(min = 45) {
      if (mp() >= min || T() - lastPot < 4) return;
      lastPot = T(); const before = mp();
      C.say('MP ต่ำ กินยา');
      if (!(await useCmd(POTION))) { C.say('ไม่เจอขวดยา MP บนแถบลัด'); return; }
      await C.sleep(700);
      if (mp() > before) { ctx.st.pots++; ctx.save(); }
    }
    async function doBuff() {
      if (!myGuns().length || buffLeft() > BUFF_LEFT || T() - lastBuffTry < 3) return;
      lastBuffTry = T();
      const before = buffLeft();
      await useCmd(BUFF);
      await C.sleep(900);
      if (buffLeft() > before + 5) { ctx.st.buffs++; ctx.save(); C.say('กดบัฟป้อมแล้ว'); }
    }
    async function placeOne() {
      const p = C.myPos(); if (!p) return;
      const list = spots().map(s => ({ s, n: countAt(s) })).filter(o => o.n < PER_SPOT && o.s.skipUntil < T()).sort((a, b) => a.n - b.n || dist(p, a.s) - dist(p, b.s));
      if (!list.length) { C.say('ป้อมครบทุกจุด รอเติม'); await C.sleep(800); return; }
      const s = list[0].s, c = candidate(s);
      if (!c) { s.skipUntil = T() + 25; C.say(`${s.name}: ไม่มีที่ว่างวางป้อม ข้ามไปก่อน`); return; }
      C.say(`เดินไป ${s.name} (มี ${list[0].n}/${PER_SPOT})`);
      if (!(await C.walkTo(c.x, c.z, 1.0))) { s.bad.set(c.key, T() + 60); return; }
      while (C.alive() && T() < nextTower) { C.say(`รอคูลดาวน์ป้อม ${(nextTower - T()).toFixed(0)} วิ`); await doBuff(); await C.sleep(300); }
      if (!C.alive()) return;
      if (mp() < 20) await doPotion();
      const before = myGuns().length;
      C.say(`วางป้อมที่ ${s.name}`);
      await useCmd(TOWER, null);
      const t0 = T(); let ok = false;
      while (T() - t0 < 4) { await C.sleep(250); if (myGuns().length > before) { ok = true; break; } }
      if (ok) { ctx.st.placed++; ctx.save(); nextTower = T() + TOWER_CD; }
      else { s.bad.set(c.key, T() + 45); nextTower = T() + 1.5; }
    }
    async function mainStep() {
      const g = C.G();
      if (!g?.place) { C.say('รอโหลดเกม'); return; }
      if (!inMission()) { C.say('รอเข้าด่าน 1/5 (Needle Cave)'); await C.sleep(500); return; }
      if (g.me?.dead) { C.say('ตัวละครตาย'); return; }
      await doPotion(); await doBuff(); await placeOne();
    }

    // ---- ลูกน้อง: ยืนเก็บ EXP พอถึงเวลเป้าหมายไปเปลี่ยนเป็นตัวถัดไปที่เสา ----
    let lv = C.lsJ('t15.lv', {});
    const levelOf = s => { const g = C.G(); if (g?.char?.slot === s) return g.char.level; return Math.max(lv[s] ?? 0, g?.chars?.[s]?.level ?? 0); };
    const goal = () => Math.max(2, Math.min(99, +ctx.cfg.goal || 20));
    const followSlots = () => String(ctx.cfg.slots || '2,3,4,5').split(/[\s,]+/).map(x => +x - 1).filter(x => x >= 0 && x < 10);
    const exists = s => !!C.G()?.chars?.[s];
    const nextSlot = () => followSlots().find(s => exists(s) && levelOf(s) < goal());
    function altar() {
      const b = C.G()?.place?.map?.meta?.colliders?.boxes?.find(x => (x.scripts || []).some(s => s.fields?.mCommand === 'UseLifeAltar'));
      return b ? { x: b.center[0], z: b.center[2], r: b.scripts.find(s => s.fields?.mCommand === 'UseLifeAltar').fields.mRange ?? 2 } : null;
    }
    const charButtons = () => [...document.querySelectorAll('.change-gui button.gbtn:not(.change-lock-btn):not(.change-new-btn)')].map(b => ({ b, slot: Math.round((parseFloat(b.style.left) - 32) / 81) }));
    async function swapTo(slot) {
      const al = altar();
      if (!al) { C.say('ไม่เจอเสาเปลี่ยนตัวในฉากนี้'); return false; }
      C.say(`เดินไปเสา (จะเปลี่ยนเป็นช่อง ${slot + 1})`);
      if (!(await C.walkTo(al.x, al.z, Math.max(0.8, al.r - 0.6)))) { C.say('เดินไปเสาไม่ถึง ลองใหม่'); return false; }
      await C.sleep(400);
      let gui = null;
      for (let i = 0; i < 3 && !gui; i++) { C.key('KeyE', 'e'); gui = await C.waitFor(() => charButtons().length, 3000, 250); }
      if (!gui) { C.say('กดเสาไม่ขึ้นหน้าเปลี่ยนตัว ลองใหม่'); return false; }
      await C.sleep(300);
      const btn = charButtons().find(x => x.slot === slot);
      if (!btn) { C.say(`ช่อง ${slot + 1} ยังกดไม่ได้ (ติดคูลดาวน์) รอก่อน`); charButtons().find(x => x.slot === C.G().char.slot)?.b.click(); await C.sleep(5000); return false; }
      btn.b.click();
      if (await C.waitFor(() => C.G()?.char?.slot === slot, 10000, 300)) { C.say(`เปลี่ยนเป็น ${C.G().char.name} แล้ว`); ctx.st.swaps++; ctx.save(); return true; }
      C.say('เปลี่ยนตัวไม่สำเร็จ ลองใหม่'); return false;
    }
    async function followStep() {
      const g = C.G();
      if (g?.char) { const c = g.char; if (c.level > (lv[c.slot] ?? 0)) { lv[c.slot] = c.level; C.ls('t15.lv', JSON.stringify(lv)); } }
      if (!g?.place || g.place.kind !== 'mission') { C.say('รอเข้าด่าน'); await C.sleep(700); return; }
      if (g.me?.dead) { C.say('ตัวละครตาย'); return; }
      const cur = g.char.slot;
      if (followSlots().includes(cur) && g.char.level < goal()) { C.say(`เก็บเวล ${g.char.name} Lv ${g.char.level}/${goal()}`); await C.sleep(700); return; }
      const nx = nextSlot();
      if (nx === undefined) { C.say(`ครบเวล ${goal()} ทุกตัวแล้ว ยืนรอเฉย ๆ`); await C.sleep(700); return; }
      await swapTo(nx);
    }

    MODS.push({
      id: 't15', tab: '1/5', title: 'ป้อมตุ่น 1/5',
      roles: [['main', 'ตัวหลัก (วางป้อม)'], ['follow', 'ลูกน้อง (รับ EXP)']],
      def: { role: 'main', goal: 20, slots: '2,3,4,5', resume: 3 },
      blank: () => ({ placed: 0, buffs: 0, pots: 0, swaps: 0 }),
      settings: c => c.role === 'follow'
        ? `<label>เวลเป้าหมาย <input data-c="goal" type="number" style="width:44px"></label><br><label>ช่องตัวละครที่จะเก็บเวล <input data-c="slots" style="width:80px"></label><div style="color:#9ab;font-size:11px">ใส่เลขช่อง คั่นด้วย , (ช่องแรก = 1)</div>`
        : `<div style="color:#9ab;font-size:11px">ต้องเป็นตุ่น ใส่สกิลป้อม (Auto Gyro Gun) บัฟ (Synchro Mole) และยา MP ไว้บนแถบลัด</div>`,
      attach(c) { if (!ctx) ctx = c; },
      start(c) { ctx = c; nextTower = 0; return null; },
      step: () => ctx.cfg.role === 'follow' ? followStep() : mainStep(),
      info(c) {
        const st = c.st;
        if (c.cfg.role === 'follow') {
          const g = C.G();
          return followSlots().filter(exists).map(s => { const ch = g.chars[s], l = levelOf(s); return `${g.char?.slot === s ? '▶ ' : ''}ช่อง ${s + 1} ${C.esc(ch.name)}: Lv ${l}${l >= goal() ? ' ✓' : ''}`; }).join('<br>') + `<br>เปลี่ยนตัวไปแล้ว ${st.swaps} ครั้ง`;
        }
        let h = '';
        if (inMission()) h += spots().map(s => `${s.name.replace('SpawnPoint', 'จุด ')}: ${countAt(s)}/${PER_SPOT}`).join('<br>') + `<br>ป้อมของเรา: ${myGuns().length} · บัฟ: ${buffLeft() > 0 ? buffLeft().toFixed(0) + ' วิ' : 'ไม่มี'} · MP: ${mp()}<br>`;
        return h + `วางป้อม ${st.placed} · บัฟ ${st.buffs} · ยา ${st.pots}`;
      },
      mini: () => ctx?.cfg.role === 'follow' ? 'ลูกน้องเก็บเวล' : `ป้อม ${myGuns().length}`,
    });
  })();
  // =====================================================================
  //  โมดูล: 4/2 Desert Path — วิ่งไปสู้บอส เก็บ Broken Blade
  // =====================================================================
  (function () {
    const MISSION = 402, CHAPTER = '4', ITEM = 'm_bug57', ICON = 'material/bug57';
    const PICK = '.cg-pick, .cg-cellpick';
    const { G, sleep, $, $$, vis, press, byText, keyW } = C;
    const myPos = () => { const m = G()?.me; return (m?.controlled ?? m)?.root?.position ?? null; };
    const scene = () => G()?.place?.map?.meta?.scene;
    const bladeCount = () => (G()?.char?.bag || []).reduce((s, b) => s + (b?.id === ITEM ? (b.n || 1) : 0), 0);
    const setAuto = want => { const a = document.querySelector('.ap-auto'); if (a && a.classList.contains('on') !== want) { a.click(); return true; } return false; };
    const waitFor = async (fn, ms = 8000, step = 200) => { const end = Date.now() + ms; while (C.alive() && Date.now() < end) { const v = fn(); if (v) return v; await sleep(step); } return null; };
    let ctx = null;
    const goal = () => Math.max(1, +ctx?.cfg.goal || 1000);

    // ---- เช็คสิ่งกีดขวาง (linecast ของแผนที่) + วิ่งหักหลบ ----
    let V1, V2;
    const hAt = (x, z, fb) => { const h = G()?.place?.map?.heightAt?.(x, z); return Number.isFinite(h) ? h : fb; };
    function seg(x1, z1, x2, z2) {
      const map = G()?.place?.map, p = myPos(); if (!map?.linecast || !p) return true;
      if (!V1) { V1 = p.clone(); V2 = p.clone(); }
      const y1 = hAt(x1, z1, p.y), y2 = hAt(x2, z2, y1), L = Math.hypot(x2 - x1, z2 - z1) || 1;
      if ((y2 - y1) / L > 1.2) return false;
      for (const h of [0.5, 1.2]) { V1.set(x1, y1 + h, z1); V2.set(x2, y2 + h, z2); try { if (map.linecast(V1, V2)) return false; } catch {} }
      return true;
    }
    function wide(x1, z1, x2, z2, r = 0.45) {
      if (!seg(x1, z1, x2, z2)) return false;
      const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz) || 1, ux = -dz / l, uz = dx / l;
      for (const o of [r / 2, -r / 2, r, -r]) if (!seg(x1 + ux * o, z1 + uz * o, x2 + ux * o, z2 + uz * o)) return false;
      return true;
    }
    async function sidestep(base, dir, ms = 600) { if (window.__12t?.cam) window.__12t.cam.yaw = base + dir * Math.PI / 2; keyW(true); await sleep(ms); keyW(false); }
    async function plan(sx, sz, tx, tz, goalR, step, maxN = 60000, totalMs = 3000) {
      const tStart = performance.now(); let slice = performance.now();
      const k = (i, j) => i * 100003 + j, toW = (i, j) => [sx + i * step, sz + j * step];
      const h = (i, j) => { const [x, z] = toW(i, j); return Math.hypot(tx - x, tz - z) * 1.2; };
      const heap = [];
      const push = n => { heap.push(n); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
      push([h(0, 0), 0, 0, 0]);
      const gs = new Map([[k(0, 0), 0]]), from = new Map(), closed = new Set();
      const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      let n = 0, best = null;
      while (heap.length && n++ < maxN) {
        const now = performance.now();
        if (now - tStart > totalMs) break;
        if (now - slice > 12) { await sleep(0); slice = performance.now(); }
        const [, gc, i, j] = pop(), ck = k(i, j);
        if (closed.has(ck)) continue; closed.add(ck);
        const [x, z] = toW(i, j), dd = Math.hypot(tx - x, tz - z);
        if (!best || dd < best[0]) best = [dd, i, j];
        if (dd < goalR) break;
        for (const [di, dj] of D) {
          const ni = i + di, nj = j + dj, nk = k(ni, nj); if (closed.has(nk)) continue;
          const [nx, nz] = toW(ni, nj); if (!wide(x, z, nx, nz)) continue;
          const ng = gc + Math.hypot(di, dj) * step;
          if (ng < (gs.get(nk) ?? 1e9)) { gs.set(nk, ng); from.set(nk, [i, j]); push([ng + h(ni, nj), ng, ni, nj]); }
        }
      }
      if (!best) return null;
      const path = [toW(best[1], best[2])]; let c = [best[1], best[2]];
      while (from.has(k(c[0], c[1]))) { c = from.get(k(c[0], c[1])); path.unshift(toW(c[0], c[1])); }
      return path;
    }
    async function go(target, goalR, done = () => false, timeout = 150000) {
      const end = Date.now() + timeout; let replans = 0;
      try {
        while (C.alive() && Date.now() < end) {
          if (done()) return true;
          const t = target(); if (!t) return false;
          const p = myPos(); if (!p) { await sleep(300); continue; }
          const far = Math.hypot(t[0] - p.x, t[1] - p.z) > 25;
          const path = await plan(p.x, p.z, t[0], t[1], goalR, far ? 1.0 : 0.5);
          if (!path || path.length < 2) return Math.hypot(t[0] - p.x, t[1] - p.z) < goalR;
          let idx = 1, last = { x: p.x, z: p.z }, lastT = Date.now(), t0 = Date.now();
          while (C.alive() && Date.now() < end) {
            if (done()) return true;
            const q = myPos(); if (!q) break;
            for (let j = Math.min(path.length - 1, idx + 12); j > idx; j--) if (wide(q.x, q.z, path[j][0], path[j][1])) { idx = j; break; }
            const [wx, wz] = path[Math.min(idx, path.length - 1)];
            if (Math.hypot(wx - q.x, wz - q.z) < 0.6) { if (idx >= path.length - 1) break; idx++; continue; }
            if (window.__12t?.cam) window.__12t.cam.yaw = Math.atan2(wx - q.x, wz - q.z);
            keyW(true);
            if (Math.hypot(q.x - last.x, q.z - last.z) > 0.3) { last = { x: q.x, z: q.z }; lastT = Date.now(); }
            else if (Date.now() - lastT > 1200) { replans++; keyW(false); await sidestep(Math.atan2(wx - q.x, wz - q.z), replans % 2 ? 1 : -1); break; }
            if (Date.now() - t0 > 8000) break;
            await sleep(100);
          }
          keyW(false);
          const q = myPos(), t2 = target();
          if (q && t2 && Math.hypot(t2[0] - q.x, t2[1] - q.z) < goalR) return true;
          if (replans > 10) return false;
        }
        return false;
      } finally { keyW(false); }
    }
    async function run(target, goalR, done = () => false, timeout = 150000) {
      const end = Date.now() + timeout;
      let last = null, lastT = Date.now(), side = 1, dodgeUntil = 0, dodgeYaw = 0;
      try {
        while (C.alive() && Date.now() < end) {
          if (done()) return true;
          const t = target(), p = myPos();
          if (!t) return false;
          if (!p) { await sleep(200); continue; }
          const dx = t[0] - p.x, dz = t[1] - p.z, d = Math.hypot(dx, dz);
          if (d < goalR) return true;
          const base = Math.atan2(dx, dz), look = Math.min(2.5, d);
          let yaw = base;
          if (Date.now() < dodgeUntil) yaw = dodgeYaw;
          else if (!seg(p.x, p.z, p.x + Math.sin(base) * look, p.z + Math.cos(base) * look)) {
            for (const off of [0.4, 0.8, 1.2, 1.6, 2.2]) {
              const a = base + off * side, b = base - off * side;
              if (seg(p.x, p.z, p.x + Math.sin(a) * look, p.z + Math.cos(a) * look)) { yaw = a; break; }
              if (seg(p.x, p.z, p.x + Math.sin(b) * look, p.z + Math.cos(b) * look)) { yaw = b; break; }
            }
          }
          if (window.__12t?.cam) window.__12t.cam.yaw = yaw;
          keyW(true);
          if (!last || Math.hypot(p.x - last.x, p.z - last.z) > 0.4) { last = { x: p.x, z: p.z }; lastT = Date.now(); }
          else if (Date.now() - lastT > 1200) { side = -side; dodgeYaw = base + 1.6 * side; dodgeUntil = Date.now() + 900; lastT = Date.now(); }
          await sleep(100);
        }
        return false;
      } finally { keyW(false); }
    }

    // ---- ในเมือง: แพนด้าแดง → สร้างห้อง 4/2 → เริ่ม ----
    const boardOpen = () => { const b = $('.mission-ui'); return b && b.children.length > 0 ? b : null; };
    const norm = s => (s || '').toLowerCase().replace(/[’‘'`]/g, '').replace(/\s+/g, ' ').trim();
    let cdSince = 0;
    async function townStep() {
      const g = G();
      if (setAuto(false)) { C.say('ปิดออโต้ในเมือง'); await sleep(600); }
      const room = g.room;
      if (room && room.state !== 'open') { cdSince ||= Date.now(); } else cdSince = 0;
      if (room && room.state !== 'open' && boardOpen() && Date.now() - cdSince < 20000) return C.say('นับถอยหลังเข้าด่าน…');
      if (room && room.state === 'open') { const st = byText(['เริ่ม', 'Start']); if (st) { press(st); C.say('กดเริ่ม'); await sleep(2500); } return; }
      const npc = (g.place?.map?.meta?.npcs || []).find(n => /red\s*panda/i.test(n.name || ''));
      if (!npc) return C.say('⚠ ไม่เจอแพนด้าแดง — ไปที่ค่าย Gao Desert ก่อน');
      const [x, , z] = npc.pos, R = npc.range || 2;
      const dist = () => { const p = myPos(); return p ? Math.hypot(x - p.x, z - p.z) : 99; };
      const canTalk = () => dist() < R && !!$('#labels .npcbtn');
      if (!boardOpen()) {
        if (!canTalk()) {
          C.say('เดินไปหาแพนด้าแดง…');
          await go(() => [x, z], R - 0.6, canTalk, 60000);
          if (!C.alive()) return;
          if (!canTalk()) { C.say('เดินไม่ถึงแพนด้าแดง ลองใหม่'); await sleep(1000); return; }
        }
        await sleep(200);
        press($('#labels .npcbtn')); C.say('คุยกับแพนด้าแดง');
        if (!await waitFor(boardOpen, 5000)) {
          for (let i = 0; i < 20 && !boardOpen(); i++) { press($('button.talk-skip') || $('button.talk-next')); await sleep(300); }
          if (!boardOpen()) return C.say('กระดานภารกิจไม่ขึ้น');
        }
      }
      await sleep(600);
      const m = g.world?.missions?.[MISSION] || {}, names = [m.name, m.name_en].filter(Boolean).map(norm);
      const findRow = () => [...document.querySelectorAll('button.mrow')].find(b => vis(b) && names.some(n => norm(b.innerText).includes(n)));
      let row = findRow();
      if (!row) { const tab = [...document.querySelectorAll('.mission-ui button.captioned')].find(b => vis(b) && b.getAttribute('aria-label') === CHAPTER); if (tab) { press(tab); await sleep(700); row = await waitFor(findRow, 3000); } }
      if (!row) return C.say('⚠ ไม่เจอด่าน 4/2 ในกระดาน (ปลดล็อกด่านหรือยัง?)');
      if (!row.classList.contains('selected')) { press(row); await sleep(600); }
      for (let t = 1; t <= 4 && C.alive(); t++) {
        const create = await waitFor(() => byText(['สร้าง', 'Create']), 4000);
        if (!create) return C.say('ไม่เจอปุ่มสร้าง');
        press(create); C.say(t === 1 ? 'สร้างห้อง 4/2' : `สร้างห้อง (ครั้งที่ ${t})`);
        if (await waitFor(() => G()?.room?.state === 'open', 2500)) return;
      }
    }

    // ---- ในด่าน ----
    const zoneBox = () => (G()?.place?.map?.meta?.colliders?.boxes || []).find(b => (b.scripts || []).some(s => /^(Exit|Enter)Zone$/.test(s.class)));
    const actorName = a => [a?.name, a?.type, a?.kind, a?.char?.name, a?.data?.type].join(' ');
    const alpaca = () => [...(G()?.actors?.values?.() || [])].find(a => /alpaca/i.test(actorName(a)) && !(a.hp <= 0));
    const bossNear = () => { const al = alpaca(); if (!al) return null; return [...G().actors.values()].filter(a => a.kind === 'monster' && !(a.hp <= 0)).sort((a, b) => a.root.position.distanceTo(al.root.position) - b.root.position.distanceTo(al.root.position))[0] || null; };
    let rushedScene = null;
    async function missionStep() {
      const sk = $('button.talk-skip');
      if (sk && !sk.classList.contains('voted')) { press(sk); C.say('ข้ามบทพูด'); await sleep(300); return; }
      if (C.fixPause()) return;
      const sc = scene(); if (!sc) return;
      const z = zoneBox();
      if (z) {
        if (setAuto(false)) await sleep(400);
        C.say('วิ่งไปทางออก…');
        const r = Math.max(1.5, Math.min(z.size[0], z.size[2]) / 2 - 1);
        await run(() => [z.center[0], z.center[2]], r, () => scene() !== sc || !!$('button.talk-skip') || G()?.place?.kind !== 'mission');
        await waitFor(() => scene() !== sc || $('button.talk-skip') || G()?.place?.kind !== 'mission', 15000, 300);
        return;
      }
      if (rushedScene !== sc) {
        const al = alpaca();
        if (al) {
          if (setAuto(false)) await sleep(300);
          C.say('รีบวิ่งไปช่วยอัลปาก้า!');
          const tgt = () => { const b = bossNear() || alpaca(); return b ? [b.root.position.x, b.root.position.z] : null; };
          await run(tgt, 4, () => { const t = tgt(), q = myPos(); return !t || !q || Math.hypot(t[0] - q.x, t[1] - q.z) < 4 || !!$('button.talk-skip'); }, 40000);
        }
        rushedScene = sc;
      }
      if (setAuto(true)) C.say('เปิดออโต้ สู้!'); else C.say('ออโต้กำลังสู้…');
    }

    // ---- จบด่าน: ทอยของหายาก + เก็บ Broken Blade ----
    let endInfo = null;
    async function resultStep() {
      setAuto(false);
      const since = Date.now() - endInfo.at;
      const needAll = $('[data-testid=lr-need-all]');
      if (needAll) { press(needAll); C.say('ทอยของหายาก: ต้องการทั้งหมด'); await sleep(800); return; }
      const roll = $('[data-testid=lootroll]');
      for (const b of (roll ? [...roll.querySelectorAll('button.lr-btn.need')] : [])) if (vis(b) && !b.closest('.lr-all')) { press(b); await sleep(300); }
      if (!endInfo.picked) {
        const items = endInfo.loot?.items || [];
        if (!endInfo.want) {
          endInfo.want = items.filter(it => it.id === ITEM).map(it => it.slot);
          endInfo.before = bladeCount(); endInfo.tries = {};
          endInfo.expect = items.filter(it => it.id === ITEM).reduce((a, it) => a + (it.n || 1), 0);
        }
        const noLootInfo = !items.length;
        if (!noLootInfo && !endInfo.want.length) { C.say('รอบนี้ไม่มี Broken Blade'); endInfo.picked = true; endInfo.doneAt = Date.now(); return; }
        const gained = bladeCount() - endInfo.before;
        if (endInfo.want.length && gained >= endInfo.expect) { C.say(`เก็บ Broken Blade แล้ว +${gained} 🎉`); endInfo.picked = true; endInfo.doneAt = Date.now(); return; }
        if (since > 35000) {
          const bagFull = /เต็ม|full/i.test(document.querySelector('.cg-bag')?.innerText || '');
          if (bagFull && endInfo.want.length) { ctx.stop('⚠ กระเป๋าเต็ม เก็บ Broken Blade ไม่ได้! ขาย/ทิ้งของ แล้วกด ▶ เริ่ม ใหม่'); return; }
          C.say(gained > 0 ? `เก็บ Broken Blade แล้ว +${gained}` : '⚠ เก็บ Broken Blade ไม่ทันรอบนี้');
          endInfo.picked = true; endInfo.doneAt = Date.now(); return;
        }
        const iconOf = el => [...(el.parentElement?.children || [])].map(x => x.style?.backgroundImage || x.src || '').join(' ');
        const btnForSlot = sl => {
          const left = `${96 + 52 * (sl % 7)}px`, top = `${386 + 52 * Math.floor(sl / 7)}px`;
          const pic = [...document.querySelectorAll('.gpic')].find(g => g.style.left === left && g.style.top === top && g.parentElement?.querySelector(PICK));
          return pic?.parentElement.querySelector(PICK) || null;
        };
        const targets = noLootInfo ? $$(PICK).filter(p => iconOf(p).includes(ICON)).map((p, k) => [k, p]) : endInfo.want.map(sl => [sl, btnForSlot(sl)]);
        let pressed = false;
        for (const [sl, b] of targets) {
          if (!b || !vis(b) || !iconOf(b).includes(ICON)) continue;
          if (Date.now() - (endInfo.tries[sl] || 0) < 1500) continue;
          endInfo.tries[sl] = Date.now(); press(b); pressed = true;
          C.say('เจอ Broken Blade! กำลังเก็บ…');
          await sleep(600);
        }
        if (!pressed) C.say(noLootInfo ? `รอของดรอปโผล่… (${Math.round(since / 1000)} วิ)` : `มี Broken Blade! รอช่องเปิด… (${Math.round(since / 1000)} วิ)`);
        if (noLootInfo && since > 20000) { endInfo.picked = true; endInfo.doneAt = Date.now(); }
        return;
      }
      if (Date.now() - (endInfo.doneAt || 0) < 1200) return;
      const camp = $('[data-testid=cg-camp]') || byText(['กลับแคมป์', 'Mission Camp']);
      if (camp) { press(camp); C.say('กลับแคมป์'); await sleep(2500); return; }
      C.say('รอกลับแคมป์…');
    }

    let lastBlades = null, misT0 = 0, inMis = false;
    C.onMissionEnd(e => {
      if (e?.quiet || G()?.place?.code !== MISSION || !ctx || C.curId !== 'b42') return;
      endInfo = { ok: !!e.ok, at: Date.now(), loot: e.loot, picked: false };
      if (!C.isCur('b42')) return;
      setAuto(false);
      if (e.ok) ctx.st.wins++; else ctx.st.losses++;
      if (misT0) ctx.st.totalMs += Date.now() - misT0;
      misT0 = 0; ctx.save();
    });
    function track() {
      const g = G(); if (!g?.place || !ctx) return;
      const nowMis = g.place.kind === 'mission' && g.place.code === MISSION;
      if (nowMis && !inMis && C.isCur('b42')) { ctx.st.runs++; misT0 = Date.now(); rushedScene = null; ctx.save(); }
      if (!nowMis) endInfo = null;
      inMis = nowMis;
      const b = bladeCount();
      if (lastBlades != null && b > lastBlades && C.isCur('b42')) { ctx.st.gained += b - lastBlades; ctx.save(); }
      lastBlades = b;
    }
    setInterval(() => { try { track(); } catch {} }, 1000);

    MODS.push({
      id: 'b42', tab: '4/2', title: 'Broken Blade 4/2',
      def: { goal: 1000, resume: 3 },
      blank: () => ({ runs: 0, wins: 0, losses: 0, totalMs: 0, gained: 0 }),
      settings: () => `<label>เป้าหมาย Broken Blade <input data-c="goal" type="number" style="width:60px"> ชิ้น</label>`,
      attach(c) { if (!ctx) ctx = c; },
      start(c) { ctx = c; rushedScene = null; return null; },
      async step() {
        const g = G(), pl = g?.place;
        if (!g || !pl) C.say('รอเกมโหลด…');
        else if (pl.kind === 'mission' && pl.code === MISSION) { if (endInfo) await resultStep(); else await missionStep(); }
        else if (pl.kind === 'mission') C.say('⚠ อยู่ในด่านอื่น — ออกจากด่านก่อน');
        else await townStep();
        if (bladeCount() >= goal()) ctx.stop(`ครบเป้าหมาย Broken Blade ${goal()} ชิ้นแล้ว 🎉`);
      },
      onStop() { keyW(false); },
      info(c) {
        const st = c.st, done = st.wins + st.losses, have = bladeCount();
        return `<div style="height:7px;background:#fff2;border-radius:4px;margin:2px 0 4px;overflow:hidden"><i style="display:block;height:100%;width:${Math.min(100, have / goal() * 100)}%;background:#f39c12"></i></div>`
          + `Broken Blade ในกระเป๋า: ${have.toLocaleString()} / ${goal().toLocaleString()}<br>`
          + `ได้เพิ่ม: +${st.gained} · <b>${C.perH(st.gained, c.ms())}</b>/ชม.<br>`
          + `รอบ: ${st.runs} · ชนะ/แพ้ ${st.wins}/${st.losses} · เฉลี่ย ${done ? C.hms(st.totalMs / done) : '-'} ต่อรอบ`;
      },
      mini: () => `Blade ${bladeCount()}`,
    });
  })();
  // =====================================================================
  //  โมดูล: 8/2 ปาร์ตี้พาเวล (หัวหน้าสร้างห้อง+เชิญ / ลูกน้องรับเชิญ+พร้อม)
  // =====================================================================
  (function () {
    const REINVITE_MS = 62000, NOBODY_RETRY_MS = 10000, COOLDOWN_RETRY_MS = 5000, GRACE_MS = 15000;
    const { G, sleep, $, vis, press, keyW } = C;
    const byText = C.byText;
    const myPos = () => { const m = G()?.me; return (m?.controlled ?? m)?.root?.position ?? null; };
    const norm = s => (s || '').toLowerCase().replace(/[’‘'`]/g, '').replace(/\s+/g, ' ').trim();
    const boardOpen = () => { const b = $('.mission-ui'); return b && b.children.length > 0 ? b : null; };
    const waitFor = async (fn, ms = 8000, step = 200) => { const end = Date.now() + ms; while (C.alive() && Date.now() < end) { const v = fn(); if (v) return v; await sleep(step); } return null; };
    let ctx = null;
    const MISSION = () => +ctx?.cfg.mission || 802;

    // ---- หาเส้นทาง A* (linecast ของแผนที่) ----
    let V1, V2;
    function seg(x1, z1, x2, z2) {
      const map = G()?.place?.map, p = myPos(); if (!map?.linecast || !p) return true;
      if (!V1) { V1 = p.clone(); V2 = p.clone(); }
      for (const h of [0.4, 1.1]) { V1.set(x1, p.y + h, z1); V2.set(x2, p.y + h, z2); try { if (map.linecast(V1, V2)) return false; } catch {} }
      return true;
    }
    function wide(x1, z1, x2, z2, r = 0.3) {
      if (!seg(x1, z1, x2, z2)) return false;
      const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz) || 1, px = -dz / l * r, pz = dx / l * r;
      return seg(x1 + px, z1 + pz, x2 + px, z2 + pz) && seg(x1 - px, z1 - pz, x2 - px, z2 - pz);
    }
    function plan(sx, sz, tx, tz, goalR, step = 0.5, maxN = 30000) {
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
          if (ng < (gs.get(nk) ?? 1e9)) { gs.set(nk, ng); from.set(nk, ck); open.push([ng + h(ni, nj), ng, ni, nj]); }
        }
      }
      return null;
    }
    async function go(tx, tz, goalR, done = () => false, timeout = 45000) {
      const end = Date.now() + timeout; let replans = 0;
      try {
        while (C.alive() && Date.now() < end) {
          if (done()) return { ok: true };
          const p = myPos(); if (!p) { await sleep(300); continue; }
          const path = plan(p.x, p.z, tx, tz, goalR);
          if (!path) return { ok: false, why: 'หาเส้นทางไม่เจอ' };
          let idx = 1, last = { x: p.x, z: p.z }, lastT = Date.now();
          while (C.alive() && Date.now() < end) {
            if (done()) return { ok: true };
            const q = myPos();
            for (let j = Math.min(path.length - 1, idx + 8); j > idx; j--) if (wide(q.x, q.z, path[j][0], path[j][1])) { idx = j; break; }
            const [wx, wz] = path[Math.min(idx, path.length - 1)];
            if (Math.hypot(wx - q.x, wz - q.z) < 0.35) { if (idx >= path.length - 1) break; idx++; continue; }
            if (window.__12t?.cam) window.__12t.cam.yaw = Math.atan2(wx - q.x, wz - q.z);
            keyW(true);
            if (Math.hypot(q.x - last.x, q.z - last.z) > 0.3) { last = { x: q.x, z: q.z }; lastT = Date.now(); }
            else if (Date.now() - lastT > 1500) { replans++; break; }
            await sleep(100);
          }
          keyW(false);
          const q = myPos(); if (q && Math.hypot(tx - q.x, tz - q.z) < goalR) return { ok: true };
          if (replans > 6) return { ok: false, why: 'ติดซ้ำหลายครั้ง' };
        }
        return { ok: false, why: 'หมดเวลา' };
      } finally { keyW(false); }
    }
    async function skipTalkAll() { for (let i = 0; i < 30; i++) { const b = $('button.talk-skip:not(.voted)') || $('button.talk-next'); if (!b) return; press(b); await sleep(300); } }

    // ---- หัวหน้า ----
    let lastInvite = 0, invited = 0, retryAt = 0, lastAutoPress = 0, cdSince = 0;
    const redPanda = () => (G()?.place?.map?.meta?.npcs || []).find(n => /red\s*panda/i.test(n.name || ''));
    async function createRoom() {
      const npc = redPanda();
      if (!npc) return C.say('ไม่เจอแพนด้าแดงในแมพนี้ — ต้องอยู่ในแคมป์');
      const [x, , z] = npc.pos;
      if (!boardOpen()) {
        const autoOn = $('.ap-auto.on');
        if (autoOn) { press(autoOn); C.say('ปิดออโต้ก่อนเดินในแคมป์'); await sleep(600); }
        const R = npc.range || 2;
        const dist = () => { const p = myPos(); return p ? Math.hypot(x - p.x, z - p.z) : 99; };
        const canTalk = () => dist() < R && !!$('#labels .npcbtn');
        if (!canTalk()) {
          C.say('เดินไปหาแพนด้าแดง…');
          const r = await go(x, z, R - 0.6, canTalk);
          if (!C.alive()) return;
          if (!canTalk()) { C.say('เดินไม่ถึงแพนด้าแดง (' + (r.why || 'ไม่อยู่ในระยะ') + ') ลองใหม่'); await sleep(1000); return; }
        }
        await sleep(200);
        const talk = $('#labels .npcbtn');
        if (!talk || dist() >= R) return;
        press(talk); C.say('คุยกับแพนด้าแดง');
        if (!await waitFor(() => boardOpen(), 4000)) { await skipTalkAll(); if (!await waitFor(() => boardOpen(), 4000)) return C.say('กระดานภารกิจไม่ขึ้น'); }
      }
      const m = G()?.world?.missions?.[MISSION()] || {};
      const names = [m.name, m.name_en].filter(Boolean).map(norm);
      const row = await waitFor(() => [...document.querySelectorAll('button.mrow')].find(b => vis(b) && names.some(n => norm(b.innerText).includes(n))), 5000);
      if (!row) return C.say('ไม่เจอแถวด่าน ' + MISSION() + ' ในกระดาน');
      await sleep(600);
      if (!row.classList.contains('selected')) { press(row); await sleep(500); }
      for (let t = 1; t <= 4 && C.alive(); t++) {
        const create = await waitFor(() => byText(['สร้าง', 'Create']), 4000);
        if (!create) return C.say('ไม่เจอปุ่มสร้าง');
        press(create); C.say(t === 1 ? 'สร้างห้อง' : `สร้างห้อง (ครั้งที่ ${t})`);
        if (await waitFor(() => G()?.room?.state === 'open', 2500)) { lastInvite = 0; invited = 0; retryAt = 0; cdSince = 0; return; }
      }
    }
    const others = () => (G()?.room?.players || []).filter(p => p.slot !== 0 && p.team >= 0);
    async function inviteAll() {
      const btn = $('[data-testid=room-invite]');
      if (!btn) return C.say('ไม่เจอปุ่มชวนเพื่อน');
      press(btn);
      const list = await waitFor(() => { const l = document.querySelector('[data-testid=ri-list]'); return l && (l.querySelector('[data-testid=ri-pick]') || l.querySelector('.trc-empty') && !/โหลด|Loading/.test(l.innerText)) ? l : null; }, 6000);
      let picked = 0;
      const before = others().length;
      if (list) {
        await sleep(200);
        for (const lab of list.querySelectorAll('[data-testid=ri-pick]')) { const cb = lab.querySelector('input[type=checkbox]'); if (!cb || cb.disabled || cb.checked) continue; cb.click(); picked++; }
        if (picked) { press($('[data-testid=ri-send]')); await waitFor(() => document.querySelector('[data-testid=ri-result]'), 4000); }
      }
      const result = document.querySelector('[data-testid=ri-result]')?.innerText || '';
      const toast = [...document.querySelectorAll('.toast, [class*=toast], [class*=notice], [role=alert], [role=status]')].map(e => e.innerText).join(' ');
      const tooSoon = /เพิ่ง|พึ่ง|กรุณารอ|รอสักครู่|รอก่อน|too soon|recently|wait/i.test(result + ' ' + toast);
      await sleep(300);
      press($('[data-testid=ri-cancel]') || byText(['ปิด', 'Close']));
      if (tooSoon) { retryAt = Date.now() + COOLDOWN_RETRY_MS; C.say('เกมให้รอก่อนชวนใหม่ → ลองอีกใน 5 วิ'); return 0; }
      retryAt = 0;
      if (picked) invited = Math.max(invited, picked + before);
      C.say(picked ? `ชวน ${picked} คน${result ? ' — ' + result : ''}` : 'ยังไม่มีเพื่อนออนไลน์ให้ชวน');
      return picked;
    }
    async function roomStep() {
      const room = G().room;
      if (room.state !== 'open') return C.say('นับถอยหลังเข้าด่าน…');
      const os = others(), ready = os.filter(p => p.ready).length;
      const allReady = os.length > 0 && ready === os.length;
      const sinceInvite = Date.now() - lastInvite;
      if (allReady && (os.length >= invited || sinceInvite > GRACE_MS)) {
        const st = byText(['เริ่ม', 'Start']);
        if (st) { press(st); C.say(`ลูกน้อง READY ครบ ${ready} คน → Start`); await sleep(2000); } else C.say('หาปุ่ม Start ไม่เจอ');
        return;
      }
      const wait = invited === 0 ? NOBODY_RETRY_MS : REINVITE_MS;
      const due = retryAt ? Date.now() >= retryAt : sinceInvite > wait;
      if (os.length < Math.max(invited, 1) && due) { lastInvite = Date.now(); await inviteAll(); return; }
      C.say(`รอลูกน้อง: ในห้อง ${os.length}${invited ? '/' + invited : ''}, READY ${ready}`);
    }
    async function leaderMission() {
      const skip = $('button.talk-skip');
      if (skip && !skip.classList.contains('voted')) { press(skip); C.say('กดข้ามบทพูด'); return; }
      if (skip) return;
      const camp = $('[data-testid=cg-camp]') || byText(['กลับแคมป์', 'Mission Camp']);
      if (camp) { press(camp); C.say('จบด่าน → กดกลับแคมป์'); await sleep(2000); return; }
      if (C.fixPause()) return;
      const auto = $('.ap-auto');
      if (auto && !auto.classList.contains('on') && Date.now() - lastAutoPress > 3000) { lastAutoPress = Date.now(); press(auto); C.say('เปิดออโต้ในเกม'); return; }
      C.say('ออโต้กำลังสู้ รอจบด่าน…');
    }
    async function leaderStep() {
      const g = G(), pl = g?.place;
      if (!g || !pl) return C.say('รอเกมโหลด…');
      if (pl.kind === 'mission') return leaderMission();
      const r = g.room;
      if (r && r.state !== 'open') { cdSince ||= Date.now(); } else cdSince = 0;
      if (r && (r.state === 'open' || Date.now() - cdSince < 20000)) return roomStep();
      return createRoom();
    }

    // ---- ลูกน้อง ----
    async function friendStep() {
      const g = G(), pl = g?.place;
      if (!g || !pl) return C.say('รอเกมโหลด…');
      if (pl.kind === 'mission') {
        const skip = $('button.talk-skip');
        if (skip && !skip.classList.contains('voted')) { press(skip); C.say('กดข้ามบทพูด'); return; }
        const camp = $('[data-testid=cg-camp]') || byText(['กลับแคมป์', 'Mission Camp']);
        if (camp) { press(camp); C.say('จบด่าน → กดกลับแคมป์'); await sleep(2000); return; }
        return C.say('อยู่ในด่าน รอจบ…');
      }
      const leader = String(ctx.cfg.leader || '').trim().toLowerCase();
      const acc = $('[data-testid=ri-accept]');
      if (acc) {
        const txt = (acc.closest('.ri-popup')?.innerText || '').toLowerCase();
        if (!leader || txt.includes(leader)) { press(acc); C.say('รับคำเชิญ'); await sleep(1500); return; }
      }
      const rb = byText(['พร้อม', 'Ready', 'READY!']) || [...document.querySelectorAll('.seat-badge, [class*=seat-badg]')].find(b => vis(b) && b.tagName === 'BUTTON');
      if (rb) { press(rb); C.say('กดพร้อม'); await sleep(1500); return; }
      const room = g.room;
      if (room && room.state === 'open') return C.say('พร้อมแล้ว รอหัวหน้ากดเริ่ม');
      if (room) return C.say('ห้องกำลังนับถอยหลัง…');
      C.say('รอคำเชิญจากหัวหน้า…');
    }

    // ---- สถิติ ----
    let inMis = false, misT0 = 0, lastGil = null, lastExp = null, lastLv = null, lastNexp = 0;
    C.onMissionEnd(e => {
      if (e?.quiet || !ctx || !C.isCur('p82')) return;
      const dur = misT0 ? Date.now() - misT0 : 0;
      if (e.ok) ctx.st.wins++; else ctx.st.losses++;
      if (dur) { ctx.st.totalMs += dur; if (e.ok && (!ctx.st.best || dur < ctx.st.best)) ctx.st.best = dur; }
      ctx.st.last = [...(ctx.st.last || []), !!e.ok].slice(-10);
      misT0 = 0; ctx.save();
    });
    setInterval(() => {
      try {
        const g = G(), c = g?.char; if (!g?.place || !ctx) return;
        const nowMis = g.place.kind === 'mission';
        if (nowMis && !inMis && C.isCur('p82')) { ctx.st.runs++; misT0 = Date.now(); ctx.save(); }
        inMis = nowMis;
        if (c) {
          if (C.isCur('p82') && lastGil != null && c.gil !== lastGil) ctx.st.gil += c.gil - lastGil;
          if (C.isCur('p82') && lastExp != null) { if (c.level > lastLv) ctx.st.exp += (lastNexp - lastExp) + c.exp; else if (c.exp > lastExp) ctx.st.exp += c.exp - lastExp; }
          lastGil = c.gil; lastExp = c.exp; lastLv = c.level; lastNexp = c.nexp || lastNexp;
        }
      } catch {}
    }, 1000);

    MODS.push({
      id: 'p82', tab: '8/2', title: 'ปาร์ตี้พาเวล 8/2',
      roles: [['leader', 'หัวหน้า (สร้างห้อง+เชิญ)'], ['friend', 'ลูกน้อง (รับเชิญ+พร้อม)']],
      def: { role: 'leader', mission: 802, leader: '', resume: 3 },
      blank: () => ({ runs: 0, wins: 0, losses: 0, totalMs: 0, best: 0, last: [], gil: 0, exp: 0 }),
      settings: c => c.role === 'friend'
        ? `<label>รับเชิญเฉพาะหัวหน้าชื่อ <input data-c="leader" placeholder="ว่าง = รับทุกคน" style="width:110px"></label>`
        : `<label>รหัสด่าน <input data-c="mission" type="number" style="width:60px"></label><div style="color:#9ab;font-size:11px">802 = 8/2 · 604 = 6/4</div>`,
      attach(c) { if (!ctx) ctx = c; },
      start(c) { ctx = c; lastInvite = 0; invited = 0; retryAt = 0; cdSince = 0; return null; },
      step: () => ctx.cfg.role === 'friend' ? friendStep() : leaderStep(),
      onStop() { keyW(false); },
      info(c) {
        const st = c.st, done = st.wins + st.losses;
        return `รอบ: ${st.runs} · ชนะ/แพ้ ${st.wins}/${st.losses}${done ? ` (${Math.round(st.wins / done * 100)}%)` : ''}<br>`
          + `เฉลี่ย ${done ? C.hms(st.totalMs / done) : '-'} · เร็วสุด ${st.best ? C.hms(st.best) : '-'} · ${C.perH(st.runs, c.ms())} รอบ/ชม.<br>`
          + `Gil ${st.gil >= 0 ? '+' : ''}${Math.round(st.gil).toLocaleString()} · EXP +${Math.round(st.exp).toLocaleString()}<br>`
          + `ล่าสุด: ${(st.last || []).map(w => w ? '✅' : '❌').join('') || '-'}`;
      },
      mini: () => ctx?.cfg.role === 'friend' ? 'ลูกน้อง' : 'หัวหน้า',
    });
  })();
  // =====================================================================
  //  โมดูล: เปิดกล่อง General Box หายา (ยาครบ 99 ฝากหีบ · ของอื่นขายที่ Linlin)
  // =====================================================================
  (function () {
    const BOXES = ['f_rpb1', 'f_rpb2', 'f_rpb3'];      // Soldier / Colonel / General Box
    const WANT = [];                                    // (เลิกหา Metal Geta แล้ว → ได้มาก็ขาย)
    const KEEP_EXTRA = ['f_ton3', 'f_exl1', 'f_exl2', 'f_exl3', 'f_qhp1', 'f_ton1', 'f_ton2'];
    // รายการให้ติ๊ก: ติ๊ก = เก็บ (ของซ้อนได้ครบ 99 ฝากหีบ · ของชิ้นเดียวเช่นสร้อย/กำไลฝากหีบทันที) · ไม่ติ๊ก = ขายที่ Linlin
    const BASE_ITEMS = ['f_qhp1', 'f_qmp1', 'f_qsp1', 'f_ton1', 'f_ton2', 'f_ton3', 'f_exl1', 'f_exl2', 'f_exl3', 'f_lbs3', 'f_sbs3', 'f_mbs2', 'f_ebs1', 'f_ebs2'];
    let seen = C.lsJ('box.seen', []);
    const itemList = () => [...new Set([...BASE_ITEMS, ...seen])].filter(id => !BOXES.includes(id)).sort((a, b) => (a[0] === 'f' ? 0 : 1) - (b[0] === 'f' ? 0 : 1) || a.localeCompare(b));
    const keepIds = () => (ctx?.cfg?.keep && Array.isArray(ctx.cfg.keep)) ? ctx.cfg.keep : KEEP_EXTRA;
    const isKeep = id => BOXES.includes(id) || WANT.includes(id) || keepIds().includes(id);
    const stackable = id => /^[fmd]_/.test(id);
    const STACK_FULL = 99, BUY_BOX = 'f_rpb3', BUY_STACKS = 6, SELL_AT = 4, SHOP_NPC = 'Panther1';
    const EXIT_TO_SHOP = 'ExitToColosseum', EXIT_BACK = 'ExitToGuild';
    const { G, sleep, send } = C;
    let ctx = null;
    const bag = C.bag;
    const slotsOf = ids => bag().map((b, i) => b && ids.includes(b.id) ? i : -1).filter(i => i >= 0);
    const toStoreP = b => b && !b.locked && !BOXES.includes(b.id) && (WANT.includes(b.id) || (keepIds().includes(b.id) && (!stackable(b.id) || b.n >= STACK_FULL)));
    // กันของเดิม: จำ 'จำนวน' ของแต่ละชนิดตอนกดเริ่ม → ขายได้เฉพาะส่วนที่เกินจากของเดิม (ของชนิดเดียวกันที่ได้จากกล่องยังขายได้)
    let protect = C.lsJ('box.protectCnt', {});
    const protObjs = () => { const left = { ...protect }, set = new Set(); bag().forEach(b => { if (b && left[b.id] > 0) { set.add(b); left[b.id] -= (b.n || 1); } }); return set; };
    let runChar = '', storeFull = false;
    const snapshotBag = () => { protect = {}; if (ctx.cfg.protect) bag().forEach(b => { if (b && !BOXES.includes(b.id) && !isKeep(b.id)) protect[b.id] = (protect[b.id] || 0) + (b.n || 1); }); C.ls('box.protectCnt', JSON.stringify(protect)); };
    const isJunk = b => b && !isKeep(b.id) && !b.locked && !protObjs().has(b);
    const boxCount = () => bag().reduce((a, b) => a + (BOXES.includes(b?.id) ? b.n : 0), 0);

    let lastOpen = null, nextOpenAt = 0, sortAt = 0;
    (function hook() {
      const h = window.__12t?.netHandlers;
      if (!h?.boxOpen) return setTimeout(hook, 1000);
      if (h.boxOpen.__aioBox) return;
      const o = h.boxOpen;
      h.boxOpen = function (e) {
        try {
          if (BOXES.includes(e?.box) && ctx && C.curId === 'box') {
            lastOpen = e;
            try { let add = false; for (const x of (e.items || [])) if (x?.id && !seen.includes(x.id)) { seen.push(x.id); add = true; } if (add) C.ls('box.seen', JSON.stringify(seen)); } catch (er) {}
            ctx.st.boxes += e.n || 0;
            ctx.st.found += (e.items || []).filter(x => WANT.includes(x.id)).reduce((a, x) => a + (x.n || 1), 0);
            ctx.save();
            nextOpenAt = Date.now() + (e.wait ?? 3 * (e.n || 1)) * 1000 + 500;
          }
        } catch (err) {}
        return o.apply(this, arguments);
      };
      h.boxOpen.__aioBox = 1;
      const oe = h.error;
      h.error = function (e) {
        try { if (e?.req === 'use' && e.code === 'cooldown' && e.group === 'prize') { nextOpenAt = Date.now() + (Number(e.left) || 3) * 1000 + 500; lastOpen = { cooldown: true }; } } catch (err) {}
        return oe.apply(this, arguments);
      };
    })();

    const scene = () => G()?.place?.map?.meta?.scene;
    async function travel(cmd) {
      const boxes = G()?.place?.map?.meta?.colliders?.boxes ?? [];
      const i = boxes.findIndex(b => (b.scripts || []).some(x => x.fields?.command === cmd));
      if (i < 0) return false;
      const from = scene();
      await C.ensureMapView();
      for (let a = 0; a < 3 && C.alive(); a++) {
        C.walkKey('exit:' + i);
        const t0 = Date.now();
        while (Date.now() - t0 < 40000) { await sleep(500); if (scene() !== from && G()?.place?.ready !== false) { await sleep(1500); return true; } }
      }
      return false;
    }
    async function buyBoxes() {
      C.say('กล่องหมด เดินไปซื้อกล่องที่ Plain Colosseum');
      if (!(await travel(EXIT_TO_SHOP))) { ctx.stop('กล่องหมด และไปเมืองร้านค้าไม่ได้'); return false; }
      let opened = false;
      for (let a = 0; a < 3 && !opened && C.alive(); a++) { C.say('เดินไปคุยกับทหารร้าน Rank Shop'); await C.ensureMapView(); C.walkKey('npc:' + SHOP_NPC); opened = !!(await C.waitFor(C.shopOpen, 30000)); }
      if (!opened) { ctx.stop('เปิดร้าน Rank Shop ไม่ได้'); return false; }
      await sleep(800);
      const cnt = () => bag().reduce((a, b) => a + (b?.id === BUY_BOX ? b.n : 0), 0);
      let bought = 0;
      for (let k = 0; k < BUY_STACKS; k++) {
        if (C.freeSlots() < 2) break;
        const before = cnt();
        send({ t: 'shopBuy', item: BUY_BOX, n: 99 });
        if (!(await C.waitFor(() => cnt() > before, 4000))) break;
        bought += cnt() - before;
        C.say(`ซื้อ General Box แล้ว ${bought} กล่อง`);
        await C.humanGap();
      }
      ctx.st.bought += bought; ctx.save();
      C.key('Escape', 'Escape'); await sleep(500);
      C.say('เดินกลับเมืองที่มีหีบ');
      if (!(await travel(EXIT_BACK))) { ctx.stop('กลับเมืองเดิมไม่ได้'); return false; }
      if (!bought) { ctx.stop('ซื้อกล่องไม่ได้ (RP ไม่พอ หรือกระเป๋าเต็ม)'); return false; }
      return true;
    }
    async function store() {
      if (!(await C.openStorage())) return false;
      const before = bag().filter(toStoreP).length;
      await C.deposit(toStoreP, STACK_FULL, 'ยา');
      const after = bag().filter(toStoreP).length;
      ctx.st.stored += Math.max(0, before - after); ctx.save();
      if (bag().some(toStoreP)) { storeFull = true; C.say('ฝากเข้าคลังไม่หมด (คลังอาจเต็ม) → เก็บของไว้ในตัวแทน'); }
      await C.closeAll();
      return true;
    }
    async function trashJunk() {
      const pick = () => { const slots = [], items = []; bag().forEach((b, i) => { if (isJunk(b)) { slots.push(i); items.push({ ...b }); } }); return { slots, items }; };
      for (let a = 0; a < 2; a++) {
        const p = pick();
        if (!p.slots.length) return true;
        if (runChar && C.charKey() !== runChar) { ctx.stop('เปลี่ยนตัวละคร บอทหยุดเพื่อกันทิ้งของตัวอื่น'); return true; }
        C.say(`ทิ้งขยะ ${p.slots.length} ช่อง`);
        send({ t: 'trashMany', slots: p.slots, items: p.items, ...(a ? { valuable: true } : {}) });
        await C.waitFor(() => pick().slots.length < p.slots.length, 3000);
        const left = pick().slots.length;
        ctx.st.trashed += p.slots.length - left; ctx.save();
        if (!left) return true;
      }
      return !pick().slots.length;
    }
    // ขายขยะที่ Linlin (แทนการทิ้ง)
    async function sellJunk(force) {
      const n = bag().filter(isJunk).length;
      if (!n) return true;   // เปิดทีเดียวกระเป๋าเต็ม → เปิดเสร็จขายเลยทุกรอบ (ระหว่างรอคูลเปิดกล่อง)
      if (runChar && C.charKey() !== runChar) { ctx.stop('เปลี่ยนตัวละคร บอทหยุดเพื่อกันขายของตัวอื่น'); return true; }
      const r = await C.sell(isJunk, 'ของจากกล่อง');
      if (!r) return false;
      ctx.st.sold = (ctx.st.sold || 0) + r.n; ctx.st.gil = (ctx.st.gil || 0) + r.gil; ctx.save();
      return true;
    }
    async function openBoxes() {
      const s = slotsOf(BOXES);
      if (!s.length) {
        await sellJunk(true);
        if (ctx.cfg.pull !== false && !noneInStore) { const got = await pullBoxes(); if (got) return; }
        if (ctx.cfg.buy && canBuy()) { noneInStore = false; await buyBoxes(); return; }
        ctx.stop(`กล่องหมดแล้ว (เปิดไป ${ctx.st.boxes} กล่อง)` + (ctx.cfg.pull !== false ? ' · ในคลังก็ไม่มีกล่องแล้ว' : '') + (ctx.cfg.buy && !canBuy() ? ' · ตัวนี้ไม่ได้อยู่ในรายชื่อที่ให้ซื้อเอง' : '')); return;
      }
      const free = C.freeSlots();
      if (free <= 0) { if (storeFull) ctx.stop('คลังเต็ม และกระเป๋าเต็มแล้ว หยุดบอท'); return; }
      while (C.alive() && Date.now() < nextOpenAt) { C.say(`รอเปิดกล่องรอบต่อไป ${Math.ceil((nextOpenAt - Date.now()) / 1000)} วิ`); await sleep(500); }
      if (!C.alive()) return;
      const n = Math.min(free, bag()[s[0]].n);
      lastOpen = null;
      C.say(`เปิดกล่อง ${n} กล่อง`);
      send({ t: 'use', slot: s[0], n, id: bag()[s[0]].id });
      if (!(await C.waitFor(() => lastOpen, 6000))) { nextOpenAt = Date.now() + 3000; return; }
      await sleep(600);
    }
    const hasStorage = () => C.boxCmds().includes('UseStorageBox');
    // ดึงกล่องจากคลังมาเปิด ทีละไม่กี่กอง (ไม่ใช้ RP) · ซื้อกล่องเป็นอีกฟังก์ชัน เปิดเฉพาะตัวที่ RP เยอะ
    let noneInStore = false;
    const canBuy = () => { const names = String(ctx?.cfg?.buyChars || '').split(/[,\n]+/).map(x => x.trim().toLowerCase()).filter(Boolean); return !names.length || names.includes(String(G()?.char?.name || '').toLowerCase()); };
    async function pullBoxes() {
      const want = Math.max(1, Math.min(10, +ctx.cfg.pullN || 3));
      C.say(`กล่องในตัวหมด → ไปดึงกล่องจากคลัง ${want} กอง`);
      if (!(await C.openStorage())) return 0;
      const got = await C.withdraw(it => BOXES.includes(it.id), STACK_FULL, 'กล่อง', want);
      await C.closeAll();
      ctx.st.pulled = (ctx.st.pulled || 0) + got; ctx.save();
      if (!got) { noneInStore = true; C.say('ในคลังไม่มีกล่องแล้ว'); }
      else C.say(`ดึงกล่องจากคลังมา ${got} กอง`);
      return got;
    }

    MODS.push({
      id: 'box', tab: 'กล่อง', title: 'เปิดกล่อง General Box หายา',
      def: { pull: true, pullN: 3, buy: false, buyChars: '', protect: true, keep: ['f_ton3', 'f_exl1', 'f_exl2', 'f_exl3', 'f_qhp1', 'f_ton1', 'f_ton2'] },
      blank: () => ({ boxes: 0, found: 0, stored: 0, trashed: 0, bought: 0, sold: 0, gil: 0 }),
      settings: c => `<label><input type="checkbox" data-cb="pull"> กล่องในตัวหมด → ดึงกล่องจากคลังมาเปิด ทีละ <input data-c="pullN" data-num="1-10" type="number" style="width:40px"> กอง</label><br>`
        + `<label><input type="checkbox" data-cb="buy"> ในคลังก็หมด → เดินไปซื้อ General Box (500 RP) เอง</label><br>`
        + `<label style="display:block;margin-left:16px;font-size:11px;color:#ffd27a">ให้ซื้อได้เฉพาะตัว (คั่นด้วย , · ว่าง = ทุกตัว): <input data-c="buyChars" style="width:100%;box-sizing:border-box" placeholder="ชื่อตัวหลักที่ RP เยอะ"></label>`
        + `<label><input type="checkbox" data-cb="protect"> กันของเดิมในกระเป๋าไม่ให้ขาย</label>`
        + `<div style="margin-top:4px;color:#ffd27a;font-size:11px">ติ๊ก = เก็บ (ครบ 99 ฝากหีบ) · ไม่ติ๊ก = ขาย</div>`
        + `<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 6px;max-height:190px;overflow:auto">${itemList().map(id => `<label title="${id}" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><input type="checkbox" data-keep="${id}" ${(c.keep || KEEP_EXTRA).includes(id) ? 'checked' : ''}>${C.icon(id, 18)} ${C.esc(C.itemName(id))}</label>`).join('')}</div>`
        + `<div style="color:#9ab;font-size:11px">ของใหม่ที่เปิดได้จะโผล่ในรายการเอง (เริ่มต้นไม่ติ๊ก = ขาย) · ของที่ล็อกไว้ไม่โดนขาย</div>`,
      attach(c) { if (!ctx) ctx = c; },
      start(c) { ctx = c; storeFull = false; noneInStore = false;
        // ค่าเก่า (ก่อน 3.27) ติ๊ก 'ซื้อเอง' ไว้ → ปิดให้ครั้งเดียว กัน RP ตัวรองหมด (อยากซื้อค่อยติ๊กเอง)
        if (!('pull' in C.lsJ('cfg.box', {}))) { c.cfg.buy = false; c.cfg.pull = true; try { C.ls('cfg.box', JSON.stringify(c.cfg)); } catch (e) {} }
        runChar = C.charKey(); snapshotBag(); return null; },
      async step() {
        const g = G();
        if (g?.char && runChar && C.charKey() !== runChar) { ctx.stop('เปลี่ยนตัวละคร บอทหยุดเพื่อกันทิ้งของตัวอื่น (กดเริ่มใหม่ถ้าจะใช้ตัวนี้)'); return; }
        if (g?.place?.ready === false) { C.say('รอโหลดฉาก'); return; }
        if (g?.place?.kind !== 'town') { C.say('ไปยืนในเมือง (ที่มีหีบสมบัติ) ก่อน'); return; }
        if (!hasStorage()) { if (await travel(EXIT_BACK)) return; C.say('เมืองนี้ไม่มีหีบสมบัติ ไปยืนเมืองที่มีหีบก่อน'); return; }
        // ของได้จากกล่องไม่รวมกองเอง → ยาชนิดเดียวกันแยกหลายช่องให้กดจัดกระเป๋า 1 ที (ไม่งั้นไม่มีวันครบ 99)
        if (keepIds().filter(stackable).some(id => bag().filter(b => b?.id === id && b.n < STACK_FULL).length > 1) && Date.now() - sortAt > 5000) { sortAt = Date.now(); C.say('จัดกระเป๋า (รวมกองยา)'); send({ t: 'sort', where: 'bag' }); await sleep(1200); }
        if (!storeFull && bag().some(toStoreP)) { if (!(await store())) return; }
        if (!C.alive()) return;
        if (!(await sellJunk(false))) { C.say('ขายของไม่สำเร็จ ลองใหม่'); await sleep(2000); return; }
        await openBoxes();
      },
      info: c => `กล่องเหลือ: ${boxCount()} · เปิดไปแล้ว: ${c.st.boxes}<br><b>ของที่เก็บในตัว: ${keepIds().map(id => C.itemName(id) + ' ' + bag().reduce((a, b) => a + (b?.id === id ? b.n : 0), 0)).filter(x => !/ 0$/.test(x)).join(' · ') || '-'}</b><br>ฝากหีบ ${c.st.stored} กอง · ดึงกล่องจากคลัง ${c.st.pulled || 0} กอง · ซื้อกล่อง ${c.st.bought} · ขายไป ${c.st.sold || 0} ชิ้น (${(c.st.gil || 0).toLocaleString()} Gil) · กระเป๋าว่าง ${C.freeSlots()}`,
      mini: () => `กล่อง ${boxCount()}`,
    });
  })();
  // =====================================================================
  //  โมดูล: Lucky Box (ซื้อ+ขายที่ Owl เมืองแสง → เปิด → ขาย · เก็บแค่กุญแจ Cursed Fragment + Ice Shabu-Shabu)
  // =====================================================================
  (function () {
    const BOX = 'f_box1', SHOP = 'Owl1', PRICE = 777;
    const KEEP = ['k_dun1', 'k_dun2'];                // Cursed Fragment (Maoh's Tomb) · Ice Shabu-Shabu (Frozen's Tower)
    // ของที่ออกจาก Lucky Box (ไม่นับเป็น 'ของเดิม' แม้มีอยู่ก่อนกดเริ่ม → ขายได้เสมอ)
    const LOOT = ['d_drk1','d_veg2','m_bug1','d_veg4','m_bug26','m_bug27','m_zin1','m_cop1','m_peb1','d_hrb2','d_hrb1','m_stn3','m_stn1','m_gas2','m_gas1','m_peb3','m_bug6','m_stn2','m_rck1','m_rck2','m_cop2','m_zin2','m_wod1','m_wod2','m_wmt5','m_amt2','m_amt3','m_amt1','m_wmt10','m_zin3','m_cop3','m_wmt1','m_wmt2','m_wmt11','m_wmt14','m_wmt9','m_wmt4','m_spm3'];
    const { G, sleep, send } = C;
    const bag = C.bag;
    let ctx = null, runChar = '', lastOpen = null, nextOpenAt = 0, sortAt = 0, storeFull = false;
    let protect = {};
    const toStore = b => b && !b.locked && KEEP.includes(b.id) && b.n >= 99;
    const boxCount = () => bag().reduce((a, b) => a + (b?.id === BOX ? b.n : 0), 0);
    const keyCount = id => bag().reduce((a, b) => a + (b?.id === id ? b.n : 0), 0);
    const protObjs = () => { const left = { ...protect }, set = new Set(); bag().forEach(b => { if (b && left[b.id] > 0) { set.add(b); left[b.id] -= (b.n || 1); } }); return set; };
    const isJunk = b => b && b.id !== BOX && !KEEP.includes(b.id) && b.id[0] !== 'k' && !b.locked && !protObjs().has(b);
    (function hook() {
      const h = window.__12t?.netHandlers;
      if (!h?.boxOpen) return setTimeout(hook, 1000);
      if (h.boxOpen.__aioLucky) return;
      const o = h.boxOpen;
      h.boxOpen = function (e) {
        try {
          if (e?.box === BOX && ctx && C.curId === 'lucky') {
            lastOpen = e;
            ctx.st.boxes += e.n || 0;
            for (const x of (e.items || [])) if (KEEP.includes(x?.id)) ctx.st.keys = (ctx.st.keys || 0) + (x.n || 1);
            ctx.save();
            nextOpenAt = Date.now() + (e.wait ?? 3 * (e.n || 1)) * 1000 + 500;
          }
        } catch (err) {}
        return o.apply(this, arguments);
      };
      h.boxOpen.__aioLucky = 1;
      const oe = h.error;
      h.error = function (e) {
        try { if (C.curId === 'lucky' && e?.req === 'use' && e.code === 'cooldown') { nextOpenAt = Date.now() + (Number(e.left) || 3) * 1000 + 500; lastOpen = { cooldown: true }; } } catch (err) {}
        return oe.apply(this, arguments);
      };
    })();
    const hasOwl = () => C.npcs().some(n => n.name === SHOP || n.label === SHOP);
    async function buy() {
      const gil = C.me()?.gil ?? 0, reserve = Number(ctx.cfg.reserve) || 0;
      const can = Math.floor((gil - reserve) / PRICE);
      if (can < 1) { ctx.stop(`เงินไม่พอซื้อ Lucky Box (มี ${gil.toLocaleString()} Gil · เก็บไว้ ${reserve.toLocaleString()})`); return false; }
      C.say('เดินไปซื้อ Lucky Box ที่ Owl');
      if (!C.shopOpen()) { await C.closeAll(); if (!(await C.talk(SHOP, C.shopOpen))) { ctx.stop('เปิดร้าน Owl ไม่ได้'); return false; } }
      await sleep(800);
      let bought = 0;
      for (const n of [99, 30, 10, 5, 1]) {
        while (C.alive() && C.freeSlots() >= 2) {
          const want = Math.min(n, Math.floor(((C.me()?.gil ?? 0) - reserve) / PRICE), (Number(ctx.cfg.lot) || 99) - bought);
          if (want < 1 || want < n && n > 1) break;
          const before = boxCount();
          send({ t: 'shopBuy', item: BOX, n: want });
          if (!(await C.waitFor(() => boxCount() > before, 4000))) break;
          bought += boxCount() - before;
          C.say(`ซื้อ Lucky Box แล้ว ${bought} กล่อง`);
          await C.humanGap();
          if (bought >= (Number(ctx.cfg.lot) || 99)) break;
        }
        if (bought >= (Number(ctx.cfg.lot) || 99)) break;
      }
      ctx.st.bought += bought; ctx.save();
      await C.closeAll();
      if (!bought) { ctx.stop('ซื้อ Lucky Box ไม่ได้ (เงินไม่พอ / กระเป๋าเต็ม / ร้านจำกัดจำนวนต่อสัปดาห์)'); return false; }
      return true;
    }
    async function sellJunk() {
      if (!bag().some(isJunk)) return true;
      if (runChar && C.charKey() !== runChar) { ctx.stop('เปลี่ยนตัวละคร บอทหยุดเพื่อกันขายของตัวอื่น'); return true; }
      const r = await C.sell(isJunk, 'ของจาก Lucky Box', SHOP);
      if (!r) return false;
      ctx.st.sold = (ctx.st.sold || 0) + r.n; ctx.st.gil = (ctx.st.gil || 0) + r.gil; ctx.save();
      return true;
    }
    async function openBoxes() {
      const s = bag().map((b, i) => b?.id === BOX ? i : -1).filter(i => i >= 0);
      if (!s.length) return false;
      const free = C.freeSlots();
      if (free <= 0) return true;              // กระเป๋าเต็ม → รอบหน้าขายก่อน
      while (C.alive() && Date.now() < nextOpenAt) { C.say(`รอเปิดกล่องรอบต่อไป ${Math.ceil((nextOpenAt - Date.now()) / 1000)} วิ`); await sleep(500); }
      if (!C.alive()) return true;
      const n = Math.min(free, bag()[s[0]].n);
      lastOpen = null;
      C.say(`เปิด Lucky Box ${n} กล่อง`);
      send({ t: 'use', slot: s[0], n, id: BOX });
      if (!(await C.waitFor(() => lastOpen, 6000))) nextOpenAt = Date.now() + 3000;
      await sleep(600);
      return true;
    }
    MODS.push({
      id: 'lucky', tab: 'ลัคกี้', title: 'Lucky Box: ซื้อ → เปิด → ขาย (เก็บแค่กุญแจ 2 อย่าง)',
      def: { buy: true, protect: true, reserve: 0, lot: 99 },
      blank: () => ({ boxes: 0, bought: 0, sold: 0, gil: 0, keys: 0 }),
      settings: c => `<label><input type="checkbox" data-cb="buy"> กล่องหมดให้ไปซื้อที่ Owl เอง (777 Gil/กล่อง)</label><br>`
        + `<label><input type="checkbox" data-cb="protect"> กันของเดิมในกระเป๋าไม่ให้ขาย</label>`
        + `<div style="margin-top:4px;color:#ffd27a;font-size:11px">เก็บ: ${KEEP.map(id => C.icon(id, 16) + ' ' + C.esc(C.itemName(id))).join(' · ')} · ที่เหลือขายที่ Owl ทั้งหมด</div>`
        + `<div style="color:#9ab;font-size:11px">ไปยืนที่เมืองแสง (มี Owl ซื้อ+ขาย และหีบ) แล้วกดเริ่ม · ขายขยะทุกรอบที่เปิด · กุญแจครบ 99 ฝากหีบ · ของที่ล็อกไว้ไม่โดนขาย</div>`,
      attach(c) { if (!ctx) ctx = c; },
      start(c) {
        ctx = c; runChar = C.charKey(); protect = {}; storeFull = false;
        if (c.cfg.protect) bag().forEach(b => { if (b && b.id !== BOX && b.id[0] !== 'k' && !LOOT.includes(b.id)) protect[b.id] = (protect[b.id] || 0) + (b.n || 1); });
        return null;
      },
      async step() {
        const g = G();
        if (g?.char && runChar && C.charKey() !== runChar) { ctx.stop('เปลี่ยนตัวละคร บอทหยุด (กดเริ่มใหม่ถ้าจะใช้ตัวนี้)'); return; }
        if (g?.place?.ready === false) { C.say('รอโหลดฉาก'); return; }
        if (g?.place?.kind === 'mission') { C.say('อยู่ในด่าน — ออกมายืนที่กิลด์ก่อน'); return; }
        if (!hasOwl()) {
          // ไม่อยู่เมืองแสง → เดินไปเอง (ระบบเดิน Nav: บิน/เดินข้ามแมพไป T51 ที่มี Owl Xinfu)
          if (window.__txNav && !ctx.__nav) {
            ctx.__nav = true; C.say('เดินไปเมืองแสง (Owl Xinfu)');
            try { await C.closeAll(); await window.__txNav.api.goScene('T51_MainStreet'); } catch (e) { C.say('เดินไปเมืองแสงไม่สำเร็จ: ' + (e.message || e)); await sleep(3000); } finally { ctx.__nav = false; }
            return;
          }
          C.say('ไปยืนที่เมืองแสง (ที่มี Owl) ก่อน'); return;
        }
        // ลูปเหมือน RP: ของที่เก็บครบ 99 → ฝากคลัง · มีขยะ → ขายที่ Owl · มีกล่อง → เปิด · กล่องหมด → ซื้อ
        if (KEEP.some(id => bag().filter(b => b?.id === id && b.n < 99).length > 1) && Date.now() - sortAt > 5000) { sortAt = Date.now(); C.say('จัดกระเป๋า (รวมกองกุญแจ)'); send({ t: 'sort', where: 'bag' }); await sleep(1200); return; }
        if (!storeFull && bag().some(toStore) && C.boxCmds().includes('UseStorageBox')) {
          if (await C.openStorage()) { await C.deposit(toStore, 99, 'กุญแจ'); await C.closeAll(); if (bag().some(toStore)) { storeFull = true; C.say('ฝากคลังไม่หมด (คลังอาจเต็ม) → เก็บไว้ในตัวแทน'); } else ctx.st.stored = (ctx.st.stored || 0) + 1; ctx.save(); }
          return;
        }
        if (bag().some(isJunk)) { if (!(await sellJunk())) { C.say('ขายของไม่สำเร็จ ลองใหม่'); await sleep(2000); } return; }
        if (boxCount()) { if (C.freeSlots() <= 0) { ctx.stop('กระเป๋าเต็ม (ไม่มีขยะให้ขาย) หยุดบอท'); return; } await openBoxes(); return; }
        if (!ctx.cfg.buy) { ctx.stop(`กล่องหมดแล้ว (เปิดไป ${ctx.st.boxes} กล่อง)`); return; }
        await buy();
      },
      info: c => `กล่องเหลือ: ${boxCount()} · เปิดไปแล้ว: ${c.st.boxes} · ซื้อ ${c.st.bought}<br><b>กุญแจ: Cursed Fragment ${keyCount('k_dun1')} · Ice Shabu-Shabu ${keyCount('k_dun2')}</b> (ได้จากรอบนี้ ${c.st.keys || 0})<br>ขายไป ${c.st.sold || 0} ชิ้น (${(c.st.gil || 0).toLocaleString()} Gil) · เงิน ${(C.me()?.gil ?? 0).toLocaleString()} · กระเป๋าว่าง ${C.freeSlots()}`,
      mini: () => `ลัคกี้ ${boxCount()}`,
    });
  })();
  // =====================================================================
  //  โมดูล: ดึงของจบด่าน — เล่นด่านเองด้วยมือ บอทแค่แย่งกดเก็บของที่ตั้งไว้ตอนหน้าเก็บของ (ระบบเดียวกับเนเมซิส)
  // =====================================================================
  (function () {
    // ของสำคัญที่ใส่ให้ก่อน (ลำดับในรายการ = ลำดับที่กดก่อน)
    const DEF_WANT = ['m_spm7', 'm_bro8', 'm_bug63'];
    let ctx = null, active = false, q = '';
    const LT = { cur: null, log: [], got: 0, lost: 0, lead: 900, gap: 90, span: 20000 };
    const cfg = () => ctx?.cfg || {};
    const want = () => Array.isArray(cfg().want) ? cfg().want : DEF_WANT;
    const items = () => C.G()?.world?.items || {};
    const nm = id => items()[id]?.name || id;
    const nmEn = id => items()[id]?.name_en || '';
    const net = () => window.__12t?.net;
    const send = m => { try { (net().__lootRaw || net().send.bind(net()))(m); } catch (e) {} };
    const say = s => { const t = new Date().toTimeString().slice(0, 8) + ' ' + s; LT.log.push(t); LT.log = LT.log.slice(-12); C.say(s); };
    const busy = () => { const j = LT.cur; return !!(j && !j.done && Date.now() < (j.until || 0)); };
    const hasFree = () => { const b = C.G()?.char?.bag; return !Array.isArray(b) || b.some(s => !s); };

    function fire(job) {
      if (job.done || Date.now() > job.until || !active) return;
      job.n++;
      // ทีละคำสั่ง: ส่งแล้วรอเกมตอบก่อนส่งอันต่อไป (ไม่รัวช่องเดิมซ้อน) · ช่องที่มีหลายชิ้นเก็บซ้ำจนครบ
      if (job.pend && Date.now() - job.pend.at > 1500) job.pend = null;
      if (!job.q.length) { job.done = true; return; }
      if (!job.pend && Date.now() >= (job.pauseUntil || 0)) { job.pend = { slot: job.q[0], at: Date.now() }; send({ t: 'lootPick', id: job.id, slot: job.q[0] }); }
      const late = Date.now() - (job.t0 + job.open) > 1200;
      setTimeout(() => fire(job), late ? 200 : LT.gap);
    }
    (function hook() {
      const H = window.__12t?.netHandlers, n = net();
      if (!H || !n || !H.missionEnd) return setTimeout(hook, 1000);
      if (H.__aioLootPick) return; H.__aioLootPick = 1;
      if (!n.__lootRaw) n.__lootRaw = n.send.bind(n);
      // ยังกดของไม่เสร็จ → กันปุ่มออกจากด่านตัดจบก่อน
      const oSend = n.send;
      n.send = function (m) { try { if (m && m.t === 'missionReturn' && active && busy()) { C.say('🎁 ยังดึงของไม่เสร็จ รอแป๊บค่อยออก'); return; } } catch (e) {} return oSend.apply(this, arguments); };
      const oEnd = H.missionEnd;
      H.missionEnd = function (m) {
        try {
          const L = m && m.loot;
          if (active && L && Array.isArray(L.items)) {
            const W = want(), all = L.items.map((x, i) => ({ id: x.id, slot: x.slot ?? i, n: Math.max(1, +(x.n || 1)) }));
            const pick = all.filter(x => W.includes(x.id)).sort((a, b) => W.indexOf(a.id) - W.indexOf(b.id));
            const max = C.G()?.world?.rewards?.loot?.maxPicks || 7;
            const slots = pick.slice(0, max).map(x => x.slot);
            if (!slots.length) say('🎁 จบด่าน · ไม่มีของที่ตั้งไว้รอบนี้');
            else {
              if (!hasFree()) say('⚠️ กระเป๋าเต็ม ดึงของไม่ได้!');
              const open = ((m.ok === false || m.win === false ? 5 : 7) + (Number(L.delay) || 0)) * 1000, wait = Math.max(0, open - LT.lead);
              const q = []; for (const x of pick) for (let k = 0; k < x.n && q.length < max; k++) q.push(x.slot);
              const job = LT.cur = { id: L.id, slots, q, tries: {}, pend: null, ids: pick.slice(0, max).map(x => x.id), res: {}, n: 0, done: false, t0: Date.now(), open, until: Date.now() + wait + LT.span, rows: Array.isArray(m.rows) ? m.rows.length : 5 };
              setTimeout(() => fire(job), wait);
              say('🎁 เจอ ' + job.ids.map(nm).join(', ') + ' → รอ ' + (wait / 1000).toFixed(1) + ' วิ แล้วกด');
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
            const id = j.ids[j.slots.indexOf(m.slot)], qi = j.q.indexOf(m.slot);
            if (m.result === 2) { LT.got++; if (qi >= 0) j.q.splice(qi, 1); if (ctx) { ctx.st.got = (ctx.st.got || 0) + 1; ctx.save(); } j.pauseUntil = Date.now() + 500 * Math.min(5, j.rows || 5) + 120; say('✅ ได้ ' + nm(id)); }
            else { j.tries[m.slot] = (j.tries[m.slot] || 0) + 1; if (j.tries[m.slot] >= 3) { j.q = j.q.filter(s => s !== m.slot); LT.lost++; if (ctx) { ctx.st.lost = (ctx.st.lost || 0) + 1; ctx.save(); } say('😢 ' + nm(id) + ' ไม่ได้'); } else j.pauseUntil = Date.now() + 300; }
            if (!j.q.length) j.done = true;
          }
        } catch (e) {}
        return oPick?.apply(this, arguments);
      };
      const oErr = H.error;
      H.error = function (m) { try { const j = LT.cur; if (j && m && m.req === 'lootPick') j.pend = null; } catch (e) {} return oErr?.apply(this, arguments); };
      // ระบบทอย need/greed → กด need ของที่ตั้งไว้
      const oRoll = H.lootRoll;
      H.lootRoll = function (m) {
        try { if (active && m && Array.isArray(m.items)) for (const x of m.items) if (want().includes(x.id)) send({ t: 'lootRollChoose', id: m.id, idx: x.idx, need: true }); } catch (e) {}
        return oRoll?.apply(this, arguments);
      };
    })();

    // ---- สมุดภาพ: ดูรูปของทุกชิ้น แยกหมวด กดรูปเพื่อเพิ่ม (พิมพ์กรองชื่อได้) ----
    let cat = '', page = 0, book = false;
    const PER = 30;
    const cats = () => { const s = {}; for (const it of Object.values(items())) if (it.category) s[it.category] = (s[it.category] || 0) + 1; return Object.keys(s).sort(); };
    const listBook = () => { const s = q.trim().toLowerCase(), I = items(); return Object.keys(I).filter(id => (!cat || I[id].category === cat) && (!s || ((I[id].name || '') + ' ' + (I[id].name_en || '') + ' ' + id).toLowerCase().includes(s))); };
    const chip = (id, i) => `<div title="${id}" style="display:flex;align-items:center;gap:4px;background:#1c2630;border:1px solid #35566b;border-radius:5px;padding:2px 4px;margin:2px 0">`
      + `<b style="color:#7fd3ff;width:14px">${i + 1}</b>${C.icon(id, 26)}<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${C.esc(nm(id))}<br><span style="color:#789;font-size:10px">${C.esc(nmEn(id))} · ${id}</span></span>`
      + `<button data-lt="up:${id}" title="เลื่อนขึ้น">▲</button><button data-lt="del:${id}" title="ลบ">✕</button></div>`;
    const drawBook = () => {
      const g = document.querySelector('#aio-bot .lt-grid'); if (!g) return;
      const W = want(), L = listBook(), pages = Math.max(1, Math.ceil(L.length / PER)); page = Math.min(page, pages - 1);
      g.innerHTML = `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:3px;margin-top:4px">`
        + L.slice(page * PER, page * PER + PER).map(id => { const on = W.includes(id); return `<div data-lt="${on ? 'del' : 'add'}:${id}" title="${C.esc(nm(id))} · ${id}" style="cursor:pointer;text-align:center;background:${on ? '#2a5a3a' : '#1c2630'};border:1px solid ${on ? '#8d8' : '#35566b'};border-radius:5px;padding:2px 1px">${C.icon(id, 34)}<div style="font-size:9px;line-height:11px;height:22px;overflow:hidden">${C.esc(nm(id))}</div></div>`; }).join('')
        + `</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:3px"><button data-lt="pg:-1">◀</button><span style="font-size:11px">หน้า ${page + 1}/${pages} · ${L.length} ชิ้น</span><button data-lt="pg:1">▶</button></div>`
        + `<div style="color:#9ab;font-size:10px">แตะรูปเพื่อเพิ่ม (กรอบเขียว = อยู่ในรายการแล้ว แตะอีกทีเพื่อเอาออก)</div>`;
    };
    const render = () => {
      const el = document.querySelector('#aio-bot .lt-box'); if (!el) return;
      const W = want();
      el.innerHTML = `<div style="color:#ffd27a;font-size:11px;margin-bottom:2px">จะดึง ${W.length} อย่าง (บนสุดกดก่อน):</div>`
        + (W.map(chip).join('') || '<div style="color:#9ab">ยังไม่ได้ตั้งของ</div>')
        + `<div style="margin-top:5px"><button data-lt="book" style="width:100%;padding:3px">${book ? '📕 ปิดสมุดภาพ' : '📖 เปิดสมุดภาพ เลือกของที่จะดึง'}</button></div>`
        + (book ? `<div style="margin-top:4px;display:flex;gap:3px"><select class="lt-cat" style="flex:1"><option value="">ทุกหมวด</option>${cats().map(c => `<option value="${C.esc(c)}" ${c === cat ? 'selected' : ''}>${C.esc(c)}</option>`).join('')}</select><input class="lt-q" placeholder="กรองชื่อ" style="width:90px" value="${C.esc(q)}"></div><div class="lt-grid"></div>` : '')
        + `<div style="margin-top:4px"><button data-lt="reset">คืนค่ารายการเริ่มต้น</button></div>`;
      if (book) {
        el.querySelector('.lt-cat').onchange = e => { cat = e.target.value; page = 0; drawBook(); };
        el.querySelector('.lt-q').oninput = e => { q = e.target.value; page = 0; drawBook(); };
        drawBook();
      }
    };
    document.addEventListener('click', e => {
      const t = e.target.closest?.('#aio-bot [data-lt]'); if (!t || !ctx) return;
      const [a, id] = t.dataset.lt.split(':'); const W = want().slice();
      if (a === 'book') { book = !book; render(); return; }
      if (a === 'pg') { page = Math.max(0, page + +id); drawBook(); return; }
      if (a === 'add' && !W.includes(id)) W.push(id);
      if (a === 'del') W.splice(W.indexOf(id), 1);
      if (a === 'up') { const i = W.indexOf(id); if (i > 0) [W[i - 1], W[i]] = [W[i], W[i - 1]]; }
      if (a === 'reset') { if (!confirm('คืนรายการเริ่มต้น?')) return; W.length = 0; W.push(...DEF_WANT); }
      ctx.cfg.want = W; ctx.saveCfg();
      if (book && (a === 'add' || a === 'del') && t.closest('.lt-grid')) { const sc = document.querySelector('#aio-bot').scrollTop; render(); document.querySelector('#aio-bot').scrollTop = sc; } else render();
    }, true);

    MODS.push({
      id: 'loot', tab: 'ดึงของ', title: 'ดึงของจบด่าน (เล่นมือ บอทกดเก็บให้)',
      def: { want: DEF_WANT.slice() },
      blank: () => ({ got: 0, lost: 0 }),
      settings: () => { setTimeout(render, 0); return `<div style="color:#9ab;font-size:11px">กด ▶ เริ่ม แล้วเล่นด่านเองตามปกติ จบด่านบอทจะรัวกดเก็บของในรายการให้ทันทีที่กดได้ (ระบบเดียวกับเนเมซิส)</div><div class="lt-box"></div>`; },
      attach(c) { ctx = c; },
      start(c) { ctx = c; active = true; return null; },
      async step() { C.say(LT.cur && !LT.cur.done && busy() ? '🎁 กำลังรัวกดเก็บของ…' : '🎁 รอจบด่าน (เล่นด่านเองได้เลย)'); await C.sleep(700); },
      onStop() { active = false; },
      info: c => `<div style="margin:2px 0">จะดึง: ${want().map(id => `<span title="${C.esc(nm(id))}">${C.icon(id, 26)}</span>`).join(' ') || '-'}</div>`
        + `<div style="color:#9ab;font-size:11px">${want().map(nm).map(C.esc).join(' · ')}</div>`
        + `ได้ ${c.st.got || 0} ชิ้น · โดนแย่ง ${c.st.lost || 0} <a data-l="cfg" style="color:#7fd3ff;cursor:pointer">✏️ แก้รายการ</a><br><div style="color:#9ab;font-size:11px">${LT.log.slice(-3).map(C.esc).join('<br>')}</div>`,
      mini: () => active ? 'ดึงของ ' + want().length + ' อย่าง' : 'ดึงของหยุด',
    });
  })();
  // =====================================================================
  //  โมดูล: ตัวบันทึก (สำหรับด่านไกล) — ไม่เล่นแทน จดอย่างเดียว ให้ผู้เล่นเล่นเองหนึ่งรอบ
  // =====================================================================
  (function () {
    const MAX = 40000;
    let ctx = null, rec = [], t0 = 0, recOn = false;
    const T = () => +((Date.now() - t0) / 1000).toFixed(1);
    const cut = (v, n = 400) => { try { const s = JSON.stringify(v); return s.length > n ? s.slice(0, n) + '…' : s; } catch (e) { return String(v).slice(0, n); } };
    const push = (k, d) => { if (!recOn) return; rec.push({ t: T(), k, ...d }); if (rec.length > MAX) rec.shift(); };
    const r1 = v => Math.round(v * 10) / 10;

    // ---- ข้อความจากเซิร์ฟเวอร์ที่เกี่ยวกับด่าน (อ่านอย่างเดียว) ----
    const IN = ['hud', 'mState', 'countdown', 'castBar', 'cast', 'castEnd', 'gameMessage', 'notice', 'missionEnd', 'place', 'status', 'unstatus', 'ko', 'dead', 'revive', 'dialog', 'story', 'actorCountdown', 'mNotice', 'timer', 'score', 'itemCd', 'objective', 'quest'];
    (function hookIn() {
      const H = window.__12t?.netHandlers;
      if (!H || !H.svc) return setTimeout(hookIn, 1000);
      if (H.__aioRec) return; H.__aioRec = 1;
      for (const name of IN) {
        const o = H[name]; if (!o) continue;
        H[name] = m => {
          try {
            if (recOn) {
              const meId = C.G()?.me?.id;
              // สถานะ: จดเฉพาะของตัวเรา
              if ((name === 'status' || name === 'unstatus') && m && m.id != null && m.id !== meId) { /* ข้าม */ }
              else push('in', { m: name, d: cut(m) });
            }
          } catch (e) {}
          return o(m);
        };
      }
    })();
    // ---- สิ่งที่ผู้เล่นกด (ส่งออก) — ข้ามการเดิน/มุมกล้องที่ส่งถี่ ----
    const SKIP_OUT = /^(mv|look|ping|pong|act?Sync|vis|camera|heartbeat|fx)$/i;
    const HIDE_OUT = /^(login|resume|pass|pin|email|mailCode|accountDelete|guestUpgrade|pwForgot)/i;
    (function hookOut() {
      const net = window.__12t?.net;
      if (!net?.send) return setTimeout(hookOut, 1000);
      if (net.__aioRec) return; net.__aioRec = 1;
      const o = net.send.bind(net);
      net.send = m => {
        try { if (recOn && m && m.t && !SKIP_OUT.test(m.t) && !HIDE_OUT.test(m.t)) push('out', { m: m.t, d: cut(m, 250) }); } catch (e) {}
        return o(m);
      };
    })();

    // ---- จับภาพสถานะทุก 0.5 วิ: ตำแหน่ง เลือด/MP สถานะ บอส ป้อม ----
    let lastPos = null, lastVit = 0, lastSt = '', lastBoss = 0, guns = new Set(), lastScene = '';
    setInterval(() => {
      if (!recOn) return;
      try {
        const g = C.G(), m = g?.me, pl = g?.place; if (!m || !pl) return;
        const sc = pl.map?.meta?.scene || '';
        if (sc !== lastScene) { lastScene = sc; lastPos = null; push('scene', { sc, kind: pl.kind, code: pl.code }); }
        const p = C.myPos();
        if (p && (!lastPos || Math.hypot(p.x - lastPos.x, p.z - lastPos.z) > 1.0)) { lastPos = p; push('pos', { x: r1(p.x), z: r1(p.z) }); }
        const cb = m.combat || {};
        if (Date.now() - lastVit > 2000) { lastVit = Date.now(); push('vit', { hp: cb.hp, mhp: cb.maxHp ?? cb.mhp, mp: cb.mp, mmp: cb.maxMp ?? cb.mmp, sp: cb.sp }); }
        const sts = Object.keys(m.statuses || {}).sort().join(',');
        if (sts !== lastSt) { push('st', { s: sts, was: lastSt }); lastSt = sts; }
        // บอส/มอนตัวใหญ่ 3 ตัวแรก (ตามเลือดสูงสุด)
        if (Date.now() - lastBoss > 1000) {
          lastBoss = Date.now();
          const mons = [...(g.actors?.values() || [])].filter(a => a.kind === 'monster' && !(a.hp <= 0) && a.root?.position)
            .map(a => ({ a, mx: a.maxHp ?? a.mhp ?? a.combat?.maxHp ?? 0 })).sort((x, y) => y.mx - x.mx).slice(0, 3);
          if (mons.length && p) push('mob', { l: mons.map(({ a, mx }) => ({ n: a.name || a.type, hp: a.hp ?? a.combat?.hp, mx, x: r1(a.root.position.x), z: r1(a.root.position.z), d: r1(Math.hypot(a.root.position.x - p.x, a.root.position.z - p.z)) })) });
        }
        // ป้อมที่เราวาง
        for (const a of g.actors?.values() || []) {
          if (a.ownerId === m.id && /Gun|Tower|Turret/i.test(a.type || '') && !guns.has(a.id)) { guns.add(a.id); push('tower', { type: a.type, x: r1(a.root.position.x), z: r1(a.root.position.z) }); }
        }
      } catch (e) {}
    }, 500);

    const save = () => { try { C.ls('rec.data', JSON.stringify({ t0, rec: rec.slice(-15000) })); } catch (e) {} };
    setInterval(() => { if (recOn) save(); }, 10000);
    (function load() { const d = C.lsJ('rec.data', null); if (d?.rec) { rec = d.rec; t0 = d.t0 || Date.now(); } })();

    function download() {
      const g = C.G();
      const meta = { at: new Date().toISOString(), char: g?.char ? { cls: g.char.cls, level: g.char.level } : null, n: rec.length };
      const blob = new Blob([JSON.stringify({ meta, rec })], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `tailsx_record_${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }

    MODS.push({
      id: 'rec', tab: 'บันทึก', title: 'ตัวบันทึกด่านไกล',
      def: {},
      blank: () => ({ marks: 0 }),
      settings: () => `<div style="color:#9ab;font-size:11px">กด ▶ เริ่ม แล้วเล่นด่านเองตามปกติหนึ่งรอบ บอทไม่เล่นแทน จดอย่างเดียว: เส้นทาง เป้าหมายแต่ละเวฟ จุดวางป้อม ยาที่กิน สถานะที่โดน เลือดและตำแหน่งบอส จบแล้วกด "ดาวน์โหลดไฟล์บันทึก" ส่งไฟล์ให้ Claude · ไม่จดรหัสผ่านหรือข้อมูลบัญชี</div>`,
      attach(c) { if (!ctx) ctx = c; },
      start(c) { ctx = c; if (!rec.length) t0 = Date.now(); recOn = true; push('start', { where: C.where() }); return null; },
      async step() { C.say(`กำลังบันทึก… ${rec.length.toLocaleString()} รายการ · ${C.hms(Date.now() - t0)}`); await C.sleep(800); },
      onStop() { push('stop', {}); recOn = false; save(); },
      info: () => `จดไปแล้ว ${rec.length.toLocaleString()} รายการ<br>`
        + `<button data-act="mark">📌 ปักหมุดตรงนี้ (เช่น เริ่มเวฟใหม่)</button><br>`
        + `<button data-act="dl">⬇ ดาวน์โหลดไฟล์บันทึก</button> <button data-act="clear">ล้าง</button>`,
      act(a) {
        if (a === 'mark') { const was = recOn; recOn = true; push('mark', { note: prompt('โน้ตสั้น ๆ (เช่น เวฟ 2 เริ่ม)', '') || '' }); recOn = was; if (ctx) { ctx.st.marks++; ctx.save(); } }
        if (a === 'dl') download();
        if (a === 'clear' && confirm('ล้างบันทึกทั้งหมด?')) { rec = []; t0 = Date.now(); save(); }
      },
      mini: () => recOn ? `บันทึก ${rec.length}` : 'บันทึกหยุด',
    });
  })();
  // =====================================================================
  //  เปลือก: กล่องบอท + เลือกด่าน + ตัวรันโมดูล (ทำงานทีละโมดูล, error ไม่ลามข้ามโมดูล)
  // =====================================================================
  const OLD = { __s13Bot: 'ขาย 13/6', __f15Bot: 'แร่ 15/6', __tbBot: 'ป้อม 1/5', __swBot: 'ลูกน้องเปลี่ยนตัว', __bladeFarm: 'Broken Blade', __txLeader: 'ปาร์ตี้', __boBot: 'เปิดกล่อง' };
  const oldBots = () => Object.keys(OLD).filter(k => window[k]).map(k => OLD[k]);
  const modById = id => MODS.find(m => m.id === id) || MODS[0];
  const cfgCache = {}, stCache = {};
  const cfgOf = m => cfgCache[m.id] ||= Object.assign(JSON.parse(JSON.stringify(m.def || {})), C.lsJ('cfg.' + m.id, {}));
  const stOf = m => stCache[m.id] ||= Object.assign({ ms: 0, resumes: 0 }, m.blank(), C.lsJ('st.' + m.id, {}));
  const saveCfg = m => C.ls('cfg.' + m.id, JSON.stringify(cfgOf(m)));
  const saveSt = m => C.ls('st.' + m.id, JSON.stringify(stOf(m)));
  let gcfg = Object.assign({ resume: 3 }, C.lsJ('global', {}));
  C.resumeSec = Math.max(1, Math.min(60, +gcfg.resume || 3));

  let cur = modById(C.ls('cur') || 'f156');
  let on = false, runToken = 0, stopArm = 0;
  const ctxOf = m => ({
    get cfg() { return cfgOf(m); },
    saveCfg: () => saveCfg(m),
    get st() { return stOf(m); },
    save: () => saveSt(m),
    ms: () => stOf(m).ms,
    stop: msg => stopBot(msg),
  });
  C.onResume = () => { stOf(cur).resumes++; saveSt(cur); };

  async function startBot() {
    if (on) return;
    const old = oldBots();
    if (old.length) { C.say(`⚠ ปิดบอทตัวเดี่ยวใน Tampermonkey ก่อน: ${old.join(', ')} (เปิดซ้อนกันจะแย่งกันกด)`); return; }
    if (!C.G()?.place) { C.say('รอเกมโหลดก่อน'); return; }
    const m = cur, ctx = ctxOf(m);
    const err = m.start(ctx);
    if (err) { C.say(err); return; }
    on = true; C.ls('on', '1'); C.curId = m.id;
    const my = ++runToken;
    aliveFn = () => on && runToken === my;
    C.say('เริ่ม ' + m.title);
    let errs = 0;
    while (C.alive()) {
      try { await m.step(ctx); errs = 0; }
      catch (e) {
        errs++; console.error('[TailsX บอทรวม]', m.id, e);
        C.say(`error (${errs}/6): ${e.message}`);
        if (errs >= 6) { stopBot(`⚠ ${m.title} error ซ้ำหลายครั้ง บอทหยุดเฉพาะด่านนี้: ${e.message}`); break; }
        await C.sleep(1500);
      }
      await C.sleep(400);
    }
  }
  function stopBot(msg) {
    if (!on) { if (msg) C.say(msg); return; }
    on = false; C.ls('on', '0'); runToken++;
    try { cur.onStop?.(); } catch (e) {}
    C.keyW(false);
    C.say(msg || 'หยุดแล้ว');
  }
  // เวลาบอท
  let lastT = Date.now();
  setInterval(() => { const now = Date.now(), dt = now - lastT; lastT = now; if (on && C.G()?.place) { stOf(cur).ms += Math.min(dt, 5000); saveSt(cur); } }, 1000);

  // ---------- หน้าต่าง ----------
  const css = document.createElement('style');
  css.textContent = `
  #aio-bot{position:fixed;right:8px;top:120px;z-index:99999;background:rgba(14,18,24,.93);color:#e6eef5;font:12px/1.45 sans-serif;padding:8px 10px;border-radius:9px;border:1px solid #4a7a9a;width:286px;user-select:none;max-height:82vh;overflow:auto;box-shadow:0 2px 10px #0007}
  #aio-bot button{font:inherit;cursor:pointer}
  #aio-bot input,#aio-bot select{background:#1c2630;color:#e6eef5;border:1px solid #4a7a9a;border-radius:4px;padding:1px 4px;font:inherit}
  #aio-bot .hd{display:flex;align-items:center;gap:6px}
  #aio-bot .ttl{cursor:move;touch-action:none;font-weight:bold;flex:1;white-space:nowrap;padding:2px 0}
  #aio-bot .mn{background:#1c2630;color:#e6eef5;border:1px solid #4a7a9a;border-radius:4px;padding:0 7px;font-size:13px;line-height:18px}
  #aio-bot .tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin:6px 0}
  #aio-bot .tabs button{background:#1c2630;color:#cfe;border:1px solid #35566b;border-radius:5px;padding:3px 0}
  #aio-bot .tabs button.cur{background:#2a7a9a;color:#fff;border-color:#7fd3ff;font-weight:bold}
  #aio-bot .roles{display:flex;gap:3px;margin-bottom:5px}
  #aio-bot .roles button{flex:1;background:#1c2630;color:#cfe;border:1px solid #35566b;border-radius:5px;padding:2px 0;font-size:11px}
  #aio-bot .roles button.cur{background:#3a6a3a;color:#fff;border-color:#8d8}
  #aio-bot .go{width:100%;padding:5px;margin-bottom:6px;border:0;border-radius:6px;color:#fff;font-weight:bold}
  #aio-bot .st{color:#7fd3ff;margin-top:4px}
  #aio-bot .lnk a{color:#9ab;cursor:pointer;font-size:11px}
  #aio-bot .cfg{display:none;margin-top:6px;padding-top:6px;border-top:1px solid #4a7a9a}
  #aio-bot .warn{color:#fb8;font-size:11px;margin-top:3px}
  #aio-bot .info button{background:#1c2630;color:#e6eef5;border:1px solid #4a7a9a;border-radius:4px;padding:1px 6px;margin-top:3px}`;
  document.head.appendChild(css);
  const box = document.createElement('div');
  box.id = 'aio-bot';
  box.innerHTML = `<div class="hd"><span class="ttl" title="ลากเพื่อย้าย">⠿ TailsX บอทรวม <span style="color:#9ab;font-weight:normal">v${VERSION}</span></span><span class="mini" style="display:none;white-space:nowrap;font-size:11px;cursor:pointer"></span><button class="mn">–</button></div>
  <div class="body">
    <div class="tabs">${MODS.map(m => `<button data-tab="${m.id}">${m.tab}</button>`).join('')}</div>
    <div class="mt" style="font-weight:bold;margin-bottom:3px"></div>
    <div class="roles"></div>
    <button class="go"></button>
    <div class="info"></div>
    <div class="st"></div>
    <div class="warn"></div>
    <div class="lnk" style="margin-top:4px"><a data-l="cfg">⚙ ตั้งค่า</a> · <a data-l="skip">ข้ามไปขั้นถัดไป</a> · <a data-l="rst">ล้างสถิติ</a></div>
    <div class="cfg"><div class="mcfg"></div>
      <div style="margin-top:6px;padding-top:4px;border-top:1px dashed #35566b">ทุกด่าน: <label>โดนแตะจอแล้วให้ออโต้ทำต่อใน <input class="gres" type="number" min="1" max="60" style="width:40px"> วิ</label></div>
    </div>
  </div>`;
  const mount = () => { if (!document.getElementById('aio-bot')) window.__txL().appendChild(box); };
  mount(); setInterval(mount, 3000);
  const q = s => box.querySelector(s);

  // ย่อ/ขยาย + ลาก (จำค่า)
  let mini = C.ls('minV') == null ? innerWidth < 900 : C.ls('minV') === '1';
  const clampPos = () => { const r = box.getBoundingClientRect(); if (box.style.left) { box.style.left = Math.max(0, Math.min(innerWidth - r.width, parseFloat(box.style.left))) + 'px'; box.style.top = Math.max(0, Math.min(innerHeight - Math.min(r.height, 40), parseFloat(box.style.top))) + 'px'; } };
  const applyMini = () => { q('.body').style.display = mini ? 'none' : ''; q('.mini').style.display = mini ? '' : 'none'; q('.mn').textContent = mini ? '＋' : '–'; box.style.width = mini ? 'auto' : '286px'; box.style.padding = mini ? '3px 6px' : '8px 10px'; box.style.overflow = mini ? 'visible' : 'auto'; clampPos(); };
  q('.mini').onclick = () => { mini = false; C.ls('minV', '0'); applyMini(); };
  q('.mn').onclick = e => { e.stopPropagation(); mini = !mini; C.ls('minV', mini ? '1' : '0'); applyMini(); };
  try { const pos = C.lsJ('pos', null); if (pos) { box.style.right = 'auto'; box.style.left = pos.x + 'px'; box.style.top = pos.y + 'px'; } } catch (e) {}
  addEventListener('resize', clampPos);
  { const h = q('.ttl'); let d = null;
    h.addEventListener('pointerdown', e => { const r = box.getBoundingClientRect(); d = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId }; h.setPointerCapture?.(e.pointerId); e.preventDefault(); e.stopPropagation(); });
    h.addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; box.style.right = 'auto'; box.style.left = (e.clientX - d.dx) + 'px'; box.style.top = (e.clientY - d.dy) + 'px'; clampPos(); e.stopPropagation(); });
    const end = e => { if (!d) return; d = null; C.ls('pos', JSON.stringify({ x: parseFloat(box.style.left) || 0, y: parseFloat(box.style.top) || 0 })); e.stopPropagation(); };
    h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end); }
  ['pointerdown', 'mousedown', 'touchstart', 'wheel'].forEach(t => box.addEventListener(t, e => e.stopPropagation(), { passive: true }));
  ['keydown', 'keyup', 'keypress'].forEach(t => box.addEventListener(t, e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) e.stopPropagation(); }));

  // เลือกด่าน / บทบาท / ตั้งค่า
  function renderMod() {
    box.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('cur', b.dataset.tab === cur.id));
    q('.mt').textContent = cur.title;
    const c = cfgOf(cur);
    try { cur.attach?.(ctxOf(cur)); } catch (e) {}
    q('.roles').innerHTML = (cur.roles || []).map(([id, lb]) => `<button data-role="${id}" class="${c.role === id ? 'cur' : ''}">${lb}</button>`).join('');
    q('.roles').style.display = cur.roles ? '' : 'none';
    q('.mcfg').innerHTML = cur.settings(c) || '';
    bindCfg();
    lastInfo = '';
  }
  function bindCfg() {
    const m = cur, c = cfgOf(m);
    q('.mcfg').querySelectorAll('[data-c]').forEach(el => {
      const k = el.dataset.c; el.value = c[k] ?? '';
      el.onchange = () => { c[k] = el.type === 'number' ? +el.value : el.value; saveCfg(m); };
    });
    q('.mcfg').querySelectorAll('[data-cb]').forEach(el => { const k = el.dataset.cb; el.checked = !!c[k]; el.onchange = () => { c[k] = el.checked; saveCfg(m); }; });
    q('.mcfg').querySelectorAll('[data-keep]').forEach(el => { el.onchange = () => { c.keep = [...q('.mcfg').querySelectorAll('[data-keep]:checked')].map(x => x.dataset.keep); saveCfg(m); }; });
  }
  box.addEventListener('click', e => {
    const t = e.target.closest('[data-tab],[data-role],[data-l],[data-act]'); if (!t) return;
    if (t.dataset.tab) {
      if (t.dataset.tab === cur.id) return;
      if (on && !confirm('บอทกำลังทำงาน เปลี่ยนด่านจะหยุดบอทก่อน ตกลงไหม?')) return;
      stopBot('เปลี่ยนด่าน');
      cur = modById(t.dataset.tab); C.ls('cur', cur.id); renderMod();
    } else if (t.dataset.role) {
      if (on) { C.say('หยุดบอทก่อนเปลี่ยนบทบาท'); return; }
      cfgOf(cur).role = t.dataset.role; saveCfg(cur); renderMod();
    } else if (t.dataset.l === 'cfg') { const el = q('.cfg'); el.style.display = el.style.display === 'block' ? 'none' : 'block'; }
    else if (t.dataset.l === 'skip') { if (cur.skip) C.say('ข้ามไป: ' + cur.skip()); else C.say('ด่านนี้ไม่มีขั้นให้ข้าม'); }
    else if (t.dataset.l === 'rst') { if (confirm(`ล้างสถิติ ${cur.title}?`)) { stCache[cur.id] = Object.assign({ ms: 0, resumes: 0 }, cur.blank()); saveSt(cur); } }
    else if (t.dataset.act) cur.act?.(t.dataset.act);
  });
  q('.gres').value = C.resumeSec;
  q('.gres').onchange = e => { C.resumeSec = Math.max(1, Math.min(60, +e.target.value || 3)); e.target.value = C.resumeSec; gcfg.resume = C.resumeSec; C.ls('global', JSON.stringify(gcfg)); };
  // ปุ่มเริ่ม/หยุด: กันเผลอแตะ ต้องแตะ "หยุด" ซ้ำภายใน 2 วิ
  q('.go').onclick = () => {
    if (!on) { startBot(); return; }
    if (Date.now() - stopArm > 2000) { stopArm = Date.now(); return; }
    stopArm = 0; stopBot();
  };

  let lastInfo = '';
  setInterval(() => {
    const go = q('.go');
    go.textContent = on ? (Date.now() - stopArm < 2000 ? 'แตะอีกครั้งเพื่อหยุด' : '■ หยุด') : '▶ เริ่ม';
    go.style.background = on ? '#a33' : '#2a7a9a';
    const st = stOf(cur);
    let html = '';
    try { html = cur.info(ctxOf(cur)); } catch (e) { html = 'แสดงข้อมูลไม่ได้: ' + C.esc(e.message); }
    html = `เวลาบอท: ${C.hms(st.ms)} · ออโต้โดนขัดแล้วกู้คืน ${st.resumes} ครั้ง<br>` + html;
    if (html !== lastInfo) { q('.info').innerHTML = html; lastInfo = html; }
    q('.st').textContent = on ? C.status : (C.status || 'หยุดอยู่');
    const old = oldBots();
    q('.warn').textContent = old.length ? `⚠ เปิดบอทตัวเดี่ยวซ้อนอยู่: ${old.join(', ')} — ปิดใน Tampermonkey ก่อนใช้บอทรวม` : '';
    let mn = ''; try { mn = cur.mini?.() || ''; } catch (e) {}
    q('.mini').innerHTML = `<span style="color:${on ? '#5d5' : '#888'}">●</span> ${cur.tab} · ${on ? C.esc(mn) : 'หยุด'}`;
  }, 700);

  renderMod(); applyMini();
  // เปิดค้างไว้ก่อนรีเฟรช → เริ่มต่อเองเมื่อเกมโหลดเสร็จ
  if (C.ls('on') === '1') { C.ls('on', '0'); const t = setInterval(() => { if (C.G()?.place && C.G()?.char) { clearInterval(t); setTimeout(startBot, 1500); } }, 1000); }
})();
  };
  // ===================== โหมด shabu: TailsX_Shabu =====================
  MOD.shabu = function () {
(function __shbBoot() {
// รอเกมโหลด+เลือกตัวละครเสร็จก่อน (ตัวจัดการสคริปต์รันตอนหน้าเว็บเพิ่งโหลด) · ใช้ window.setTimeout เพราะ setTimeout ในฟังก์ชันนี้ถูกประกาศทับด้านล่าง
if (!(window.__12t?.net && window.__12t?.netHandlers && window.__12t?.game?.char)) { window.setTimeout(__shbBoot, 1000); return; }
window.__txL=window.__txL||(()=>{let w=document.getElementById('tx-bot-layer');if(!w||!w.isConnected){w=document.createElement('div');w.id='tx-bot-layer';w.className='gp-ring';w.style.cssText='display:contents;pointer-events:auto';document.body.appendChild(w)}return w});
const __wt=(()=>{try{const m=new Map;let id=1;const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),20)'],{type:'text/javascript'})));w.onmessage=()=>{const n=performance.now();for(const[k,v]of m)if(n>=v.at){if(v.ev)v.at=n+v.ev;else m.delete(k);try{v.f(...v.a)}catch(e){}}};return{si:(f,t=0,...a)=>{if(typeof f!=='function')return window.setInterval(f,t);m.set(id,{f,a,at:performance.now()+(+t||0),ev:Math.max(+t||0,1)});return id++},st:(f,t=0,...a)=>{if(typeof f!=='function')return window.setTimeout(f,t);m.set(id,{f,a,at:performance.now()+(+t||0)});return id++},cl:i=>{m.delete(i)}}}catch(e){return null}})();
const setInterval=__wt?__wt.si:window.setInterval.bind(window),setTimeout=__wt?__wt.st:window.setTimeout.bind(window),clearInterval=__wt?__wt.cl:window.clearInterval.bind(window),clearTimeout=__wt?__wt.cl:window.clearTimeout.bind(window);
  'use strict';
  if (window.__aioBot) return; window.__aioBot = 1; // ลงบอทตระกูล AllInOne ได้ทีละตัว (บอทรวม/ชาบู/ลัคกี้)
  const VERSION = '4.02 ชาบู';
  const MODS = [];
  // =====================================================================
  //  ส่วนกลาง (ใช้ร่วมกันทุกโมดูล) — แก้ให้น้อยที่สุด เพราะพังแล้วกระทบทุกด่าน
  // =====================================================================
  const C = {};
  // ตัวเดินเวลาแบบ Worker: แท็บ/หน้าต่างถูกซ่อน (เช่นสลับไปแอปอื่น) setTimeout จะโดนเบราว์เซอร์หน่วงเหลือนาทีละครั้ง → บอทช้ามาก
  C.hub = () => { if (window.__hub) return window.__hub; try { const hub = { t: new Map(), id: 1 }; hub.run = () => { const n = performance.now(); if (n - (hub.lastRun || 0) < 12) return; hub.lastRun = n; for (const [k, v] of hub.t) { if (n >= v.at) { if (v.every) v.at = n + v.every; else hub.t.delete(k); try { v.fn(); } catch (e) {} } } }; const b = new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' }); hub.worker = new Worker(URL.createObjectURL(b)); hub.worker.onmessage = () => hub.run(); window.__hub = hub; return hub; } catch (e) { return null; } };
  C.sleep = ms => new Promise(r => { const h = C.hub(); if (h) h.t.set(h.id++, { fn: r, at: performance.now() + ms }); else setTimeout(r, ms); });
  C.G = () => window.__12t?.game;
  C.send = m => window.__12t?.net?.send(m);
  C.ls = (k, v) => { try { k = 'aio.' + k; if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  C.lsJ = (k, def) => { try { const v = JSON.parse(C.ls(k) || 'null'); return v == null ? def : v; } catch (e) { return def; } };
  C.vis = el => el && el.isConnected && !el.classList.contains('hidden') && el.offsetParent !== null && !el.disabled;
  C.$ = s => [...document.querySelectorAll(s)].find(C.vis);
  C.$$ = s => [...document.querySelectorAll(s)].filter(C.vis);
  C.byText = texts => [...document.querySelectorAll('button, .gbtn, [role=button]')]
    .find(b => C.vis(b) && (texts.includes(b.innerText.trim()) || texts.includes(b.getAttribute('aria-label') || '')));
  C.press = el => {
    if (!el) return false;
    const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, pointerId: 1, pointerType: 'mouse', button: 0 };
    for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'])
      el.dispatchEvent(new (t.startsWith('pointer') ? PointerEvent : MouseEvent)(t, o));
    return true;
  };
  C.key = (code, k) => {
    dispatchEvent(new KeyboardEvent('keydown', { code, key: k, bubbles: true }));
    setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', { code, key: k, bubbles: true })), 80);
  };
  C.keyW = down => document.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: 'KeyW', key: 'w', keyCode: 87, which: 87, bubbles: true }));
  C.rnd = (a, b) => a + Math.random() * (b - a);
  // จังหวะแบบคนกด: 0.45–1.1 วิ บางครั้งหยุดคิด 1.5–3.5 วิ
  C.humanGap = () => C.sleep(Math.random() < 0.12 ? C.rnd(1500, 3500) : C.rnd(450, 1100));

  // ---- สถานะบอท (ตัวรันโมดูลเป็นคนตั้ง) ----
  let aliveFn = () => false;
  C.alive = () => aliveFn();
  C.curId = '';
  C.isCur = id => C.curId === id && C.alive();
  C.status = '';
  C.say = s => { C.status = s; };
  C.waitFor = async (fn, ms, step = 200) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = fn(); if (v) return v; await C.sleep(step); } return null; };

  // ---- ตัวละคร / กระเป๋า ----
  C.me = () => C.G()?.char;
  C.myPos = () => { const m = C.G()?.me; const r = (m?.controlled ?? m)?.root?.position; return r ? { x: r.x, z: r.z } : null; };
  C.bag = () => C.me()?.bag ?? [];
  C.bagSize = () => 30 * (1 + (C.me()?.bagPages ?? 0));
  C.freeSlots = () => { const b = C.bag(); let n = 0; for (let i = 0; i < C.bagSize(); i++) if (!b[i]) n++; return n; };
  C.charKey = () => { const c = C.me(); return c ? `${c.id ?? ''}|${c.name}|${c.slot}` : ''; };
  C.slotOf = cls => (C.G()?.chars || []).find(c => c && c.cls === cls)?.slot;
  C.CLS_TH = { chameleon: 'กิ้งก่า', rabbit: 'กระต่าย', mole: 'ตุ่น', wolf: 'หมาป่า', sheep: 'แกะ', monkey: 'ลิง', fox: 'จิ้งจอก', cat: 'แมว', dog: 'หมา', bear: 'หมี', owl: 'นกฮูก' };
  C.clsName = cls => C.CLS_TH[cls] || cls;

  // ---- สถานที่ ----
  C.npcs = () => C.G()?.place?.map?.meta?.npcs || [];
  C.boxCmds = () => (C.G()?.place?.map?.meta?.colliders?.boxes || []).flatMap(b => (b.scripts || []).map(s => s.fields?.mCommand || s.fields?.command || ''));
  C.inGuild = () => C.npcs().some(n => n.name === 'Owl2' || n.label === 'Linlin');
  C.hasPanda = () => C.npcs().some(n => /RedPanda/i.test(n.name || n.label || ''));
  C.hasAltar = () => C.boxCmds().includes('UseLifeAltar');
  C.missionName = code => Object.values(C.G()?.world?.missions || {}).find(m => m.code === code)?.name;
  C.where = isMis => {
    const pl = C.G()?.place; if (!pl) return '-';
    if (pl.kind === 'mission') return 'ในด่าน' + (isMis && isMis(pl) ? ' (ด่านที่เลือก)' : ` ${C.missionName(pl.code) || ''}`);
    if (C.inGuild()) return 'กิลด์';
    const nm = C.missionName(pl.code);
    return 'แคมป์/เมือง' + (nm ? ` (${nm})` : '');
  };

  // ---- ดักข้อมูลจากเซิร์ฟเวอร์ ----
  C.net = { st: null, chg: null, err: null };
  const endHandlers = [];
  C.onMissionEnd = fn => endHandlers.push(fn);
  (function hook() {
    const H = window.__12t?.netHandlers;
    if (!H || !H.svc) return setTimeout(hook, 1000);
    if (H.__aio) return; H.__aio = 1;
    const wrap = (name, fn) => { const o = H[name]; H[name] = m => { try { fn(m); } catch (e) {} return o?.(m); }; };
    wrap('svc', m => {
      if (m.kind === 'storage') C.net.stAt = Date.now(), C.net.st = { size: m.size ?? 24, items: m.items ?? [] };
      if (m.kind === 'change') C.net.chg = { at: Date.now(), cur: m.cur, cooldowns: m.cooldowns || [] };
    });
    wrap('storage', m => { C.net.stAt = Date.now(); C.net.st = { size: m.size ?? C.net.st?.size ?? 24, items: m.items ?? [] }; });
    wrap('error', m => { C.net.err = { ...m, at: Date.now() }; });
    window.__12t.events?.on?.('missionEnd', e => { for (const f of endHandlers) { try { f(e); } catch (x) {} } });
  })();

  // ---- ออโต้ของเกม: เปิด/ปิด/พัก (โดนแตะจอ) ----
  C.ap = { on: !!document.querySelector('.ap-auto.on'), paused: '', repeating: false };
  let pausedAt = 0;
  C.onResume = null;
  (function apHook() {
    const ev = window.__12t?.events; if (!ev?.on) return setTimeout(apHook, 1000);
    ev.on('autoplay', s => {
      if (s.paused && !C.ap.paused) pausedAt = Date.now();
      if (!s.paused) { if (C.ap.paused && C.alive()) C.onResume?.(); pausedAt = 0; }
      C.ap = s;
    });
  })();
  C.apBtn = () => document.querySelector('.ap-auto');
  let apClickAt = 0;
  C.apClick = () => { if (Date.now() - apClickAt < 1500) return false; const a = C.apBtn(); if (!a) return false; apClickAt = Date.now(); a.click(); return true; };
  // กดปุ่มออโต้: ปิด→เปิด, เปิด→ปิด, พัก→ทำต่อ
  C.setAuto = want => {
    const a = C.apBtn(); if (!a) return false;
    const on = a.classList.contains('on');
    if (want) { if (!on || C.ap.paused) return C.apClick(); return false; }
    if (on) return C.apClick();
    return false;
  };
  C.autoOff = async () => {
    for (let t = 0; t < 8 && C.apBtn()?.classList.contains('on'); t++) { C.setAuto(false); await C.sleep(500); }
    return !C.apBtn()?.classList.contains('on');
  };
  // โดนแตะจอ → ออโต้พัก → รอ N วิ แล้วกดให้ทำต่อ (คืน true ถ้ากำลังจัดการอยู่)
  C.resumeSec = 3;
  C.fixPause = () => {
    if (!C.ap.on || !C.ap.paused) return false;
    const left = C.resumeSec - (Date.now() - (pausedAt || Date.now())) / 1000;
    if (left > 0) { C.say(`ออโต้โดนขัด (แตะจอ) → ทำต่อใน ${Math.ceil(left)} วิ`); return true; }
    if (C.apClick()) C.say('ออโต้โดนขัด → กดให้ทำต่อแล้ว');
    return true;
  };
  // ตั้งออโต้ให้เก็บของ: ids = รายการ "บอทเก็บ" ของตัวนี้, only = เปิด "เก็บเฉพาะที่เลือก" หรือไม่
  C.apCfg = () => { try { return JSON.parse(localStorage.getItem('12tw.autoplay') || '{}'); } catch (e) { return {}; } };
  C.lootReady = (ids, only) => {
    const keep = C.me()?.lootKeep || [], a = C.apCfg();
    return (!only || ids.every(id => keep.includes(id))) && a.loot === true && a.lootOnly === !!only;
  };
  C.ensureLoot = async (ids, only) => {
    if (C.lootReady(ids, only)) return true;
    if (only) { const keep = C.me()?.lootKeep || []; for (const id of ids) if (!keep.includes(id)) { C.send({ t: 'lootFilter', list: 'keep', id, on: true }); await C.sleep(C.rnd(500, 1200)); } }
    const want = { loot: true, lootOnly: !!only };
    if (Object.keys(want).some(k => C.apCfg()[k] !== want[k])) {
      const panel = document.querySelector('.ap-panel'), hidden = panel?.classList.contains('hidden');
      if (hidden) { document.querySelector('.ap-gear')?.click(); await C.sleep(600); }   // สวิตช์กดได้เฉพาะตอนแผงเปิด
      const sw = rx => [...document.querySelectorAll('.ap-panel .ap-switch')].find(b => rx.test(b.parentElement?.textContent || ''));
      for (const [k, rx] of [['loot', /^เก็บของแล้วกลับแคมป์|^Pick loot/], ['lootOnly', /^เก็บเฉพาะที่เลือก|^Pick chosen/]]) {
        if (C.apCfg()[k] !== want[k]) { const b = sw(rx); if (b) { b.click(); await C.sleep(500); } }
      }
      if (hidden) { document.querySelector('.ap-close')?.click(); await C.sleep(300); }
    }
    await C.sleep(500);
    return C.lootReady(ids, only);
  };

  // ---- เดินด้วยระบบเดินของแผนที่ ----
  C.ensureMapView = async () => {
    if (document.querySelector('.am-view')) return true;
    C.key('KeyM', 'm');
    const ok = await C.waitFor(() => document.querySelector('.am-view'), 4000);
    await C.sleep(400);
    if (document.querySelector('.am-view')?.offsetParent) { C.key('KeyM', 'm'); await C.sleep(400); }
    return !!ok;
  };
  C.walkKey = k => {
    const pl = document.querySelector('.am-view'); if (!pl) return false;
    pl.setPointerCapture = () => {};
    const el = document.createElement('i'); el.dataset.walk = k; pl.appendChild(el);
    const o = { bubbles: true, pointerId: 9080, button: 0, isPrimary: true, clientX: 1, clientY: 1 };
    try { el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o)); } finally { el.remove(); }
    return true;
  };
  C.walkPoint = (x, z) => {
    const g = C.G(); if (!g || !document.querySelector('.am-view')) return false;
    const id = 'aiow' + Date.now();
    g.actors.set(id, { id, root: { position: { x, y: 0, z } } });
    try { return C.walkKey('point:' + id); } finally { g.actors.delete(id); }
  };
  C.walkTo = async (x, z, near = 1.0, timeout = 40000) => {
    for (let a = 0; a < 3 && C.alive(); a++) {
      let p = C.myPos(); if (!p) return false;
      if (Math.hypot(p.x - x, p.z - z) <= near) return true;
      await C.ensureMapView();
      C.walkPoint(x, z);
      const t0 = Date.now(); let last = p, lastMove = Date.now();
      while (C.alive() && Date.now() - t0 < timeout) {
        await C.sleep(250);
        p = C.myPos(); if (!p) return false;
        if (Math.hypot(p.x - x, p.z - z) <= near) return true;
        if (Math.hypot(p.x - last.x, p.z - last.z) > 0.3) { last = p; lastMove = Date.now(); }
        if (Date.now() - lastMove > 4000) break;
      }
    }
    const p = C.myPos(); return !!p && Math.hypot(p.x - x, p.z - z) <= near + 1.5;
  };
  C.skipTalk = () => { const s = C.$('button.talk-skip') || C.$('button.talk-next'); if (s && !s.classList.contains('voted')) C.press(s); };
  C.closeAll = async () => {
    for (let a = 0; a < 4; a++) {
      const g = document.querySelector('.shop-gui, .storage-gui, .change-gui');
      if (!g) break;
      const x = g.querySelector('.gclose') || [...g.querySelectorAll('button.gbtn')].find(b => parseFloat(b.style.left) === 184 && parseFloat(b.style.top) === -1);
      if (x) x.click(); else C.key('Escape', 'Escape');
      await C.sleep(700);
    }
  };
  // เดินไปไอคอนบนแผนที่ (หีบ / เสาเปลี่ยนตัว) เกมเดินไปและเปิดหน้าต่างให้เอง
  C.useIcon = async (rx, ready, label) => {
    for (let a = 0; a < 4 && C.alive(); a++) {
      if (ready()) return true;
      await C.closeAll();
      if (!(await C.ensureMapView())) { await C.sleep(1000); continue; }
      const find = () => [...document.querySelectorAll('[data-walk^="icon:"]')].find(e => rx.test(e.querySelector('img')?.src || e.innerHTML))?.dataset.walk;
      let k = find(), opened = false;
      if (!k) { C.key('KeyM', 'm'); opened = true; k = await C.waitFor(find, 3000); }
      if (!k) { if (opened) C.key('KeyM', 'm'); C.say(`ไม่เจอ${label}บนแผนที่`); return false; }
      const p0 = C.myPos();
      C.walkKey(k);
      if (opened) { await C.sleep(500); C.key('KeyM', 'm'); }
      C.say(`เดินไป${label}`);
      await C.sleep(3000);
      const p1 = C.myPos();
      if (!ready() && p0 && p1 && Math.hypot(p1.x - p0.x, p1.z - p0.z) < 0.05) { C.say(`สั่งเดินไป${label}ไม่ติด ลองใหม่ (${a + 1}/4)`); continue; }
      if (await C.waitFor(ready, 15000)) return true;
    }
    return !!ready();
  };
  C.talk = async (npc, ready) => {
    for (let a = 0; a < 3 && C.alive(); a++) {
      if (ready()) return true;
      const meta = C.npcs().find(n => n.label === npc || n.name === npc);
      if (!(await C.ensureMapView())) { await C.sleep(1000); continue; }
      const p0 = C.myPos();
      C.walkKey('npc:' + (meta?.name || npc));
      await C.sleep(3000);
      const p1 = C.myPos();
      if (!ready() && p0 && p1 && Math.hypot(p1.x - p0.x, p1.z - p0.z) < 0.05) { C.say(`สั่งเดินไปหา ${npc} ไม่ติด ลองใหม่ (${a + 1}/3)`); continue; }
      const t0 = Date.now();
      while (C.alive() && Date.now() - t0 < 30000) {
        await C.sleep(400);
        if (ready()) return true;
        if ((Date.now() - t0) % 1200 < 400) C.skipTalk();
      }
    }
    return !!ready();
  };

  // ---- คลัง ----
  C.stGui = () => document.querySelector('.storage-gui');
  C.openStorage = async () => {
    C.net.st = null;
    if (!(await C.useIcon(/storagebox/i, C.stGui, 'หีบคลัง'))) { C.say('เปิดคลังไม่ขึ้น'); return false; }
    if (!(await C.waitFor(() => C.net.st, 6000))) { C.say('ไม่ได้ข้อมูลคลังจากเกม'); await C.closeAll(); return false; }
    // รอคลังโหลดครบ: ข้อมูลต้องนิ่ง 1.5 วิ และเปิดมาแล้วอย่างน้อย 2.5 วิ
    const t0 = Date.now();
    while (Date.now() - t0 < 7000 && (Date.now() - t0 < 2500 || Date.now() - (C.net.stAt || 0) < 1500)) await C.sleep(250);
    return true;
  };
  const sameStack = (a, b, stack) => a && b && a.id === b.id && !a.locked && !b.locked && (b.n || 1) < stack;
  // ฝากของในกระเป๋าที่ pred(item) เป็นจริง (คลังต้องเปิดอยู่) คืนจำนวนชิ้นที่ฝากได้
  C.deposit = async (pred, stack = 99, label = 'ของ') => {
    let fails = 0, moved = 0, rechk = 0;
    const bad = new Set();   // ช่องคลังที่ฝากแล้วไม่เข้า (กองเต็มจริงแล้ว) → ไม่กดซ้ำ
    while (C.alive() && fails < 2) {
      const list = C.bag().map((b, i) => b && !b.locked && pred(b) && i < C.bagSize() ? i : -1).filter(i => i >= 0);
      if (!list.length) break;
      const b = list[0], it = C.bag()[b], items = C.net.st.items, size = C.net.st.size;
      let s = -1;
      for (let i = 0; i < size && s < 0; i++) if (!bad.has(i) && sameStack(it, items[i], stack)) s = i;
      for (let i = 0; i < size && s < 0; i++) if (!bad.has(i) && !items[i]) s = i;
      if (s < 0) { if (!rechk++) { C.say('คลังดูเหมือนเต็ม รอคลังโหลดให้ครบแล้วเช็กอีกที'); await C.sleep(2500); continue; } C.say('คลังเต็ม ฝากต่อไม่ได้'); break; }
      const before = JSON.stringify(it);
      C.send({ t: 'stSwap', s, b, to: 's' });
      const ok = await C.waitFor(() => JSON.stringify(C.bag()[b] ?? null) !== before, 4000);
      if (ok) { moved += Math.max(0, (it.n || 1) - (C.bag()[b]?.id === it.id ? (C.bag()[b].n || 1) : 0)); fails = 0; } else { fails++; bad.add(s); }
      C.say(`ฝาก${label} เหลือ ${Math.max(0, list.length - 1)} กอง`);
      await C.humanGap();
    }
    return moved;
  };
  // ถอนของในคลังที่ pred(item) เป็นจริง จนกระเป๋าเต็ม (คลังต้องเปิดอยู่) คืนจำนวนกอง
  C.withdraw = async (pred, stack = 99, label = 'ของ') => {
    let moved = 0, fails = 0, rechk = 0;
    while (C.alive() && fails < 4) {
      const items = C.net.st.items, size = C.net.st.size;
      let s = -1;
      for (let i = 0; i < size && s < 0; i++) if (items[i] && !items[i].locked && pred(items[i])) s = i;
      if (s < 0) { if (!moved && !rechk++) { C.say('ยังไม่เห็นของในคลัง รอคลังโหลดให้ครบแล้วเช็กอีกที'); await C.sleep(2500); continue; } break; }
      const it = items[s], B = C.bag();
      let b = -1;
      for (let i = 0; i < C.bagSize() && b < 0; i++) if (sameStack(it, B[i], stack)) b = i;
      for (let i = 0; i < C.bagSize() && b < 0; i++) if (!B[i]) b = i;
      if (b < 0) break;
      const before = JSON.stringify(B[b] ?? null);
      C.send({ t: 'stSwap', s, b, to: 'b' });
      const ok = await C.waitFor(() => JSON.stringify(C.bag()[b] ?? null) !== before, 4000);
      if (ok) { moved++; fails = 0; } else fails++;
      C.say(`ถอน${label}จากคลัง ${moved} กอง · กระเป๋าว่าง ${C.freeSlots()}`);
      await C.humanGap();
    }
    return moved;
  };

  // ---- ขายที่ Linlin (กิลด์) ----
  C.shopOpen = () => { const s = document.querySelector('.shop-gui'); return s && s.offsetParent !== null; };
  // ขายของในกระเป๋าที่ pred(item) เป็นจริง คืน { gil, n } (n = จำนวนชิ้นที่ขาย)
  C.sell = async (pred, label = 'ของ', npc = 'Linlin') => {
    const slots = () => C.bag().map((b, i) => b && !b.locked && b.id[0] !== 'k' && pred(b) && i < C.bagSize() ? i : -1).filter(i => i >= 0);
    if (!slots().length) return { gil: 0, n: 0 };
    C.say(`เดินไปขาย${label}ที่ ${npc}`);
    if (npc === 'Linlin' || !C.shopOpen()) { await C.closeAll(); if (!(await C.talk(npc, C.shopOpen))) { C.say(`เปิดร้าน ${npc} ไม่ได้`); return null; } }
    await C.sleep(800);
    const gil0 = C.me()?.gil ?? 0, who = C.charKey();
    let fails = 0, n = 0;
    while (C.alive() && fails <= 3) {
      if (C.charKey() !== who) { C.say('ตัวละครเปลี่ยนระหว่างขาย'); break; }
      const list = slots(); if (!list.length) break;
      const slot = list[0], it = C.bag()[slot], before = JSON.stringify(it);
      C.say(`ขาย${label} เหลือ ${list.length} ช่อง`);
      C.send({ t: 'shopSell', slot, n: it.n });
      let ok = await C.waitFor(() => JSON.stringify(C.bag()[slot] ?? null) !== before, 2500);
      if (!ok) { C.send({ t: 'shopSell', slot, n: it.n, valuable: true }); ok = await C.waitFor(() => JSON.stringify(C.bag()[slot] ?? null) !== before, 2500); }
      if (ok) { n += it.n || 1; fails = 0; } else fails++;
      await C.humanGap();
    }
    const gil = Math.max(0, (C.me()?.gil ?? 0) - gil0);
    await C.closeAll();
    return { gil, n };
  };

  // ---- เปลี่ยนตัวที่ Life Altar (เลือกตามเผ่า) ----
  C.chgGui = () => document.querySelector('.change-gui');
  C.changeTo = async cls => {
    if (C.me()?.cls === cls) return true;
    const slot = C.slotOf(cls);
    if (slot == null) { C.say(`ไม่มีตัวละคร${C.clsName(cls)}ในบัญชีนี้`); return false; }
    await C.autoOff();
    C.net.chg = null;
    if (!(await C.useIcon(/lifealtar/i, C.chgGui, 'เสาเปลี่ยนตัว'))) { C.say('เปิดหน้าเปลี่ยนตัวไม่ขึ้น'); return false; }
    await C.waitFor(() => C.net.chg, 3000);
    const cd = (C.net.chg?.cooldowns?.[slot] || 0) * 1000;   // เกมส่งมาเป็นวินาที
    if (cd > 0) {
      await C.closeAll();
      const t0 = Date.now();
      while (C.alive() && Date.now() - t0 < cd + 500) { await C.sleep(1000); C.say(`${C.clsName(cls)} ติดคูลดาวน์เปลี่ยนตัว อีก ${Math.max(0, Math.ceil((cd - (Date.now() - t0)) / 1000))} วิ`); }
      return false;
    }
    await C.sleep(1300);
    const t0 = Date.now();
    C.send({ t: 'change', slot });
    C.say(`เปลี่ยนเป็น${C.clsName(cls)}`);
    const ok = await C.waitFor(() => C.me()?.cls === cls, 15000);
    if (!ok && C.net.err && C.net.err.at > t0 && C.net.err.req === 'change') C.say(`เปลี่ยนตัวไม่สำเร็จ (${C.net.err.code || 'error'})`);
    await C.sleep(1500);
    await C.closeAll();
    return !!ok;
  };

  // ---- สร้างห้องด่านแล้วเริ่ม (แพนด้าแดง) ----
  C.boardOpen = () => { const b = C.$('.mission-ui'); return b && b.children.length > 0 ? b : null; };
  C.startMission = async (chapter, row, label) => {
    const room = C.G()?.room;
    if (room && room.state === 'open') {
      const s = C.byText(['เริ่ม', 'Start']);
      if (s) { C.press(s); C.say(`กดเริ่มด่าน ${label}`); await C.waitFor(() => C.G()?.place?.kind === 'mission', 20000); }
      return;
    }
    C.say('เดินไปหาแพนด้าแดง');
    await C.closeAll();
    if (!(await C.talk('RedPanda', C.boardOpen))) { C.say('กระดานภารกิจไม่ขึ้น ลองใหม่'); return; }
    await C.sleep(600);
    const findRow = () => [...document.querySelectorAll('button.mrow')].find(b => C.vis(b) && b.innerText.trim().startsWith(row));
    let r = findRow();
    if (!r) {
      const tab = [...document.querySelectorAll('.mission-ui button.captioned')].find(b => C.vis(b) && b.getAttribute('aria-label') === chapter);
      if (tab) { C.press(tab); await C.sleep(700); r = await C.waitFor(findRow, 3000); }
    }
    if (!r) { C.say(`ไม่เจอด่าน ${label} ในกระดาน (ปลดล็อกหรือยัง?)`); return; }
    if (!r.classList.contains('selected')) { C.press(r); await C.sleep(600); }
    for (let t = 1; t <= 4 && C.alive(); t++) {
      const create = await C.waitFor(() => C.byText(['สร้าง', 'Create']), 4000);
      if (!create) { C.say('ไม่เจอปุ่มสร้างห้อง'); return; }
      C.press(create); C.say(`สร้างห้อง ${label}`);
      if (await C.waitFor(() => C.G()?.room?.state === 'open', 3000)) break;
    }
    await C.sleep(800);
    const s = await C.waitFor(() => C.byText(['เริ่ม', 'Start']), 4000);
    if (s) { C.press(s); C.say(`กดเริ่มด่าน ${label}`); await C.waitFor(() => C.G()?.place?.kind === 'mission', 20000); }
  };

  // ---- จบด่าน: กด Guild (กลับกิลด์) ----
  C.pressGuild = async () => {
    const sc = C.G()?.place?.map?.meta?.scene;
    const t0 = Date.now();
    while (Date.now() - t0 < 30000 && C.G()?.place?.map?.meta?.scene === sc) {
      const btn = [...document.querySelectorAll('.cg-ret')].find(e => e.dataset.testid !== 'cg-camp' && e.isConnected);
      if (btn) btn.click();
      else if (Date.now() - t0 > 4000) C.send({ t: 'missionReturn', to: 'guild' });
      await C.sleep(700);
    }
  };

  C.perH = (v, ms) => ms < 60000 ? '-' : Math.round(v * 3600000 / ms).toLocaleString();
  C.hms = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  C.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  C.itemName = id => C.G()?.world?.items?.[id]?.name || id;
  // ไอคอนของ: ถ้าข้อมูลเกมยังโหลดไม่เสร็จตอนวาดหน้าตั้งค่า (เคยขึ้น ❔) → วางช่องไว้ก่อน แล้วเติมรูปทีหลังเอง
  C.icon = (id, px = 22) => { const ic = C.G()?.world?.items?.[id]?.icon; return `<img data-ic="${id}" src="${ic ? '/assets/' + ic : ''}" alt="" style="width:${px}px;height:${px}px;vertical-align:middle;${ic ? '' : 'background:#334;border-radius:4px'}">`; };
  setInterval(() => { try { const W = C.G()?.world?.items; if (!W) return; document.querySelectorAll('img[data-ic]').forEach(im => { if (im.getAttribute('src')) return; const ic = W[im.dataset.ic]?.icon; if (ic) { im.src = '/assets/' + ic; im.style.background = ''; } }); } catch (e) {} }, 2000);
  // =====================================================================
  //  โมดูล: ตุ่นชาบู (Frozen Tower 972) — เปิดค้างไว้ ผู้เล่นคีห้อง/กดเริ่มเอง พอเข้าด่านบอทเล่นเองจนถึงห้องพักชั้น 10 แล้วหยุดรอ
  // =====================================================================
  (function () {
    let ctx = null;
    function engine() {
(function(){
'use strict';
// ตัวจับเวลา: แท็บถูกซ่อนแล้ว setInterval โดนบีบเหลือวิละครั้ง → ผูกกับลูปวาดภาพของเกมแทน (เร็วตลอด)
if(!window.__hub){const hub={t:new Map(),id:1};window.__hub=hub;
 hub.run=()=>{const n=performance.now();if(n-(hub.lastRun||0)<12)return;hub.lastRun=n;for(const [k,v] of hub.t){if(n>=v.at){if(v.every){v.at=n+v.every}else hub.t.delete(k);try{v.fn()}catch(e){}}}};
 // ตัวเดินเวลา 2 ทาง: ลูปวาดภาพของเกม + Worker (แท็บซ่อน/เกมหยุดวาด ก็ยังเดิน)
 const r=window.__12t.renderer,o=r.render;r.render=function(){hub.run();return o.apply(this,arguments)};
 try{const b=new Blob(['setInterval(()=>postMessage(0),50)'],{type:'text/javascript'});hub.worker=new Worker(URL.createObjectURL(b));hub.worker.onmessage=()=>hub.run()}catch(e){hub.iv=window.setInterval(()=>hub.run(),100)}}
const setInterval=(fn,ms)=>{const h=window.__hub,id=h.id++;h.t.set(id,{fn,every:Math.max(16,ms),at:performance.now()+ms});return 'h'+id},clearInterval=id=>{if(typeof id==='string'&&id[0]==='h')window.__hub.t.delete(+id.slice(1));else window.clearInterval(id)},setTimeout=(fn,ms)=>{const h=window.__hub,id=h.id++;h.t.set(id,{fn,at:performance.now()+(ms||0)});return 'h'+id};
// ===================== ชาบูบอท v3 (Frozen Tower 972) — ตุ่น =====================
for(const k of ['__shabu','__shabuF','__shabuA']){const o=window[k];if(o){o.on=false;o.dead=true;o.box?.remove();}}
for(const k of Object.keys(window))if(/^__(godGuard|demonGuard|lockGuard|keepMove|afterGates|roomEnter|earlyTon|wPulse|restStop|autoOnNew|crystalHold|unstuck)$/.test(k)&&window[k]){clearInterval(window[k]);window[k]=null}
document.getElementById('shabu-ui')?.remove();
const T=window.__12t,G=()=>T.game,send=m=>T.net.send(m),H=T.netHandlers;
if(!window.__holdGate){window.__holdGate=1;addEventListener('keydown',e=>{if(!e.isTrusted&&Date.now()<(window.__shabuHold||0)&&/^(Key[WASD]|Digit\d|Tab)$/.test(e.code)){e.stopImmediatePropagation();e.preventDefault()}},true)} // ระหว่าง Bunker: บล็อกปุ่มเดิน/สกิลที่บอทส่ง
const now=()=>Date.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const floor=()=>{const m=(G().place?.map?.meta?.scene||'').match(/IceTower(\d+)$/);return m?+m[1]:0};
const P3=()=>{const r=(G().me?.controlled??G().me)?.root?.position;return r?{x:r.x,y:r.y??0,z:r.z}:null};
const mons=()=>{const g=G(),p=P3();const out=[];if(!p)return out;for(const a of g.actors.values()){if(!a||a.kind!=='monster'||!a.root?.position)continue;const hp=a.hp??a.combat?.hp;if(!(hp>0))continue;const n=a.name||a.type||'';if(/SnowMupo|FireGod/i.test(n))continue;if(a.combat?.team!=null&&a.combat.team===g.me?.combat?.team)continue;const mx=a.maxHp??a.mhp??a.combat?.mhp??0;const q=a.root.position,dy=(q.y??0)-p.y;const hh=Math.hypot(q.x-p.x,q.z-p.z);if(Math.abs(dy)<0.5&&hh>0.3&&hh<(window.__shabuMinH[n]??9))window.__shabuMinH[n]=hh;out.push({a,n,mx,hp,x:q.x,z:q.z,dy,same:Math.abs(dy)<3,d:Math.hypot(q.x-p.x,q.z-p.z,dy*1.5),h:hh})}return out.sort((u,v)=>u.d-v.d)};
// ข้อมูลจริงจากเกม: สถานะไหนเป็น debuff / สกิลไหนกิน MP SP เท่าไหร่
const WD=()=>G().world||{};
const isDebuff=k=>{const s=WD().status?.[k];return !!(s&&s.debuff)&&k!=='dispell'}; // dispell = บอสล้างบัฟเรา ยาแก้ไม่ได้
const afford=c=>{const s=WD().skills?.[c],cb=G().me?.combat;if(!s||!cb)return true;return (cb.mp??0)>=Math.max(0,s.cMP||0)&&(cb.sp??0)>=Math.max(0,s.cSP||0)};
const MINH=window.__shabuMinH||(window.__shabuMinH={}); // ระยะใกล้สุดที่เคยเข้าถึงได้ต่อชนิดมอน = ระยะตัวชนกันจริง
const touchR=m=>Math.max((G().me?.radius||0.3)+(m?.a?.radius??0.4),(MINH[m?.n]??0)-0.05);const gap=m=>m.h-touchR(m);const DANGER=/Papa Penguin|IcePenguin3/i; // ตีแรง (ATK 190) แต่เดินช้า (4) → ห้ามประชิด ใช้ป้อม/ปืนใหญ่/Mortar ไล่ยิง
const meleeOk=()=>{const R=F.isReady;return !!R&&(R('mol_napalm5')||R('mol_megaDrill5'))};const touching=m=>gap(m)<=0.3&&m.same; // ตัวติดกัน = ระยะห่างผิว <0.4m
const mkLog=O=>s=>{if(O.log.at(-1)?.slice(9)===s)return;O.log.push(new Date().toTimeString().slice(0,8)+' '+s);if(O.log.length>80)O.log.shift()};
// hooks (ครั้งเดียว)
const HUD={...(window.__shabuHUD||{})};window.__shabuHUD=HUD;const OLDS=window.__shabu;
if(!H.__v3hud){H.__v3hud=1;const o=H.hud;H.hud=m=>{try{if(m?.obj)window.__shabuHUD[m.obj.key]={n:m.obj.n,of:m.obj.of,at:now()}}catch(e){}return o(m)}}
const CDG={potion:0,tonic:0,food:0,...(window.__shabuCDG||{})};window.__shabuCDG=CDG;
if(!H.__v3icd){H.__v3icd=1;const o=H.itemCd;H.itemCd=m=>{try{if(m?.group)window.__shabuCDG[m.group]=now()+m.left*1000}catch(e){}return o(m)}}
// เดินด้วยระบบเดินของเกม (แผนที่)
const walkKey=k=>{const pl=document.querySelector('.am-view');if(!pl)return false;pl.setPointerCapture=()=>{};const el=document.createElement('i');el.dataset.walk=k;pl.appendChild(el);const o={bubbles:true,pointerId:9080,button:0,isPrimary:true,clientX:1,clientY:1};try{el.dispatchEvent(new PointerEvent('pointerdown',o));el.dispatchEvent(new PointerEvent('pointerup',o))}finally{el.remove()}return true};
const walkPt=(x,z)=>{const g=G(),id='w3'+now()+Math.random();g.actors.set(id,{id,root:{position:{x,y:P3()?.y??0,z}}});try{walkKey('point:'+id)}finally{g.actors.delete(id)}};
const keyEv=(type,code,key,kc,mod={})=>document.dispatchEvent(new KeyboardEvent(type,{key,code,keyCode:kc,which:kc,bubbles:true,cancelable:true,...mod}));

// ===================== บอทสู้ =====================
const F={on:true,log:[],casts:{},ready:{},lock:{},synAt:0,natAt:0,cfg:{melee:3.0,napalm:2.4,approach:1.2,approachBig:3.0,farNapalm:13}};window.__shabuF=F;const fsay=mkLog(F);
const slots=()=>[...document.querySelectorAll('.cmdbar .cmdslot[data-cmd]')];
const scan=()=>{const t0=now();for(const e of slots()){const c=e.dataset.cmd;if(!c)continue;const t=(e.querySelector('.cd')?.textContent||'').trim();const n=parseFloat(t);if(!(t&&n>0)&&F.lock[c]>t0)continue;F.ready[c]={at:t&&n>0?t0+n*1000:t0,inactive:e.classList.contains('inactive'),seen:t0}}};
const R=c=>{const r=F.ready[c];if(r&&!(now()>=r.at&&!(r.inactive&&now()-r.seen<600)))return false;return afford(c)};
const left=c=>Math.max(0,((F.ready[c]?.at)||0)-now())/1000;
const onPage=c=>slots().findIndex(e=>e.dataset.cmd===c);
let busy=false,lastCast=0;
const CD={mol_synchroMole2:87,mol_reload2:60,sup_zephyrLore:500,sup_replenishment:500,sup_divineChannel:500};
F.cast=async(c,why)=>{
 if(/autoGyroGun/.test(c)){const p=P3(),id=G().me?.id;if(p&&[...G().actors.values()].some(a=>a&&a.ownerId===id&&/Gyro/i.test(a.type||'')&&!(a.hp<=0)&&a.root&&Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z)<6)){F.ready[c]={at:now()+1500,seen:now()};return false}} // ป้อมวางชิดป้อมตัวเองไม่ได้
 if(WD().skills?.[c]?.mode==='target'&&!G().target){if(now()-lockAt>500){lockAt=now();keyEv('keydown','Space',' ',32);setTimeout(()=>keyEv('keyup','Space',' ',32),60)}F.ready[c]={at:now()+700,seen:now()};return false} // สกิลต้องมีเป้า
 const cb0=G().me?.combat||{},mp0=cb0.mp,sp0=cb0.sp;busy=true;try{
 if(G().me?.cls==='chameleon'){const b=document.querySelector('.tc-attack');if(b&&atkN>0)b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,cancelable:true,pointerId:7300+((atkN-1)%50),pointerType:'touch',isPrimary:false,button:0,clientX:1,clientY:1}));const t1=now();while(now()-t1<900&&G().me?.state?.actionState==='attack')await sleep(60);await sleep(120+Math.random()*80)}
 let i=onPage(c),ctrl=false;
 if(i<0){keyEv('keydown','Tab','Tab',9);setTimeout(()=>keyEv('keyup','Tab','Tab',9),60);await sleep(180+Math.random()*100);scan();i=onPage(c)}
 if(i<0){keyEv('keydown','ControlLeft','Control',17,{ctrlKey:true});await sleep(150);i=onPage(c);ctrl=i>=0;if(!ctrl)keyEv('keyup','ControlLeft','Control',17)}
 if(i<0){fsay('หาปุ่ม '+c+' ไม่เจอ');F.ready[c]={at:now()+20000,seen:now()};return false}
 const d=i<9?String(i+1):'0',mod=ctrl?{ctrlKey:true}:{};keyEv('keydown','Digit'+d,d,48+(+d),mod);setTimeout(()=>keyEv('keyup','Digit'+d,d,48+(+d),mod),70+Math.random()*50);
 if(ctrl){await sleep(130);keyEv('keyup','ControlLeft','Control',17)}
 lastCast=now();F.casts[c]=(F.casts[c]||0)+1;F.ready[c]={at:now()+(CD[c]?CD[c]*1000:3500),seen:now()};F.lock[c]=now()+(/sup_/.test(c)?8000:3500);
 if(c==='mol_reload2')for(const k of Object.keys(F.ready))if(/^mol_/.test(k)&&k!=='mol_reload2')F.ready[k]={at:now()+300,seen:now()};
 if(!/^sup_/.test(c)){const sk=WD().skills?.[c]||{},cm=Math.max(0,sk.cMP||0),cs=Math.max(0,sk.cSP||0);let okc=false;const t1=now();while(now()-t1<1200){await sleep(150);const e=slots().find(x=>x.dataset.cmd===c),cb2=G().me?.combat||{};if(parseFloat((e?.querySelector('.cd')?.textContent||'').trim())>0||(cm&&cb2.mp<=mp0-cm*0.6)||(cs&&cb2.sp<=sp0-cs*0.6)){okc=true;break}}if(!okc){F.casts[c]--;F.fails=F.fails||{};const nf=F.fails[c]=(F.fails[c]||0)+1;F.ready[c]={at:now()+Math.min(10000,1200*2**Math.min(nf,3)),seen:now()};F.lock[c]=0;if(c==='mol_synchroMole2'){F.needReload=false;F.synAt=0}if(c==='mol_reload2')F.needReload=true;fsay(c+' กดไม่ติด → ลองใหม่');return false}}
 if(F.fails)F.fails[c]=0;fsay(c.replace(/^(mol|sup)_/,'')+' ← '+why);return true}finally{busy=false}};
F.isReady=R;F.busy=()=>busy;const BAN=new Map();F.__ban=BAN;
const gatesDone=()=>{const h=HUD['ice-gates'];return !!h&&h.n>=h.of};
// เป้าที่ "ต้องสู้" ของแต่ละชั้น (ใช้ทั้งสู้และเดิน)
F.want=(m,f)=>{
 if(f===1||f===10)return false;
 if(f===9)return m.same&&m.h<2.2&&now()-stillSince>1500; // ชั้น 9 ด่านวิ่ง: ไม่สู้ ยกเว้นโดน Papa บล็อกตัวติด (ยืนนิ่ง >1.5 วิ ห่าง <2.2m) → ตีให้หลุด
 {const b=BAN.get(m.a.id);if(b&&b>now())return false}
 if(/IceDemon/i.test(m.n)&&Math.abs(m.dy)<5)return m.h<(gatesDone()?22:16);
 if(!m.same)return false;
 if(f===3){const c=HUD.crystal;if(!c||c.n<c.of)return m.d<7;return true}
 if(/IceDemon/i.test(m.n))return m.h<(gatesDone()?22:16);
 if(f===7)return false; // ชั้น 7: ไม่ไล่ตี Papa — วางป้อม/หุ่นถังล่อแล้วทำประตู (โดนรุมค่อยระเบิดแล้วหนี)
 if(f===8)return false;
 if(f===4||f===5)return m.mx>=3000&&m.h<9;
 return m.mx>=3000};
const mine=()=>{const g=G(),id=g.me?.id,p=P3();let gy=0,bb=0;for(const a of g.actors.values())if(a&&a.ownerId===id&&!(a.hp<=0)&&a.root?.position){const q=a.root.position;if(p&&(Math.abs((q.y??0)-p.y)>4||Math.hypot(q.x-p.x,q.z-p.z)>18))continue;if(/Gyro|Gun/i.test(a.type||''))gy++;else if(/Barrel/i.test(a.type||''))bb++}return{gy,bb}};
// ===== กิ้งก่า (chameleon): เน้นยิงธรรมดา (กด Space ค้าง) + บัฟ FatalStrike เติมเรื่อยๆ + วนซ้าย/วนขวา =====
const CHM=()=>G().me?.cls==='chameleon';
// ยิงธรรมดา = กดปุ่มโจมตีค้าง (ปุ่มโจมตีของเกมเอง) / Space = ล็อคเป้า
let spaceOn=false,spaceAt=0,lockAt=0,atkN=0;
const atkBtn=()=>document.querySelector('.tc-attack');
// กดปุ่มโจมตีรัวๆ (กดค้างบนคอมเกมตัดทิ้ง เลยแตะซ้ำทุก ~0.25 วิ = ยิงรัว)
const space=on=>{const b=atkBtn();if(!b)return;spaceOn=on;if(!on)return;if(now()-spaceAt<230+Math.random()*60)return;
 if(busy||now()-lastCast<1300)return; // เพิ่งกดสกิล → หยุดยิงธรรมดาให้สกิลออกจนจบ (ยิงทับแล้วสกิลโดนยกเลิก)
spaceAt=now();
 const o={bubbles:true,cancelable:true,pointerId:7300+(atkN++%50),pointerType:'touch',isPrimary:false,button:0,clientX:1,clientY:1};
 b.setPointerCapture=()=>{};b.dispatchEvent(new PointerEvent('pointerdown',o));setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerup',o)),90+Math.random()*40)};
const lockOn=t=>{const cur=G().target;const id=cur?.id??cur;if(id!==t.a.id&&now()-lockAt>900){lockAt=now();keyEv('keydown','Space',' ',32);setTimeout(()=>keyEv('keyup','Space',' ',32),60)}};
// ล็อคบอสก่อนกดสกิล (ชั้น 4–9): กด Space แบบผู้เล่น วนเป้าทุก ~0.32 วิ จนเกมล็อคตัวที่ต้องการ / วนครบ 8 ครั้งไม่ได้ → ตีตัวที่ล็อคอยู่ไปก่อน 5 วิแล้วลองใหม่
let lockFor=null,lockTries=0,lockGive=0;
const isBoss=m=>m.mx>=3000&&!/Tower|Crystal/i.test(m.n);
const ensureLock=t=>{const cur=G().target,cid=cur?.id??cur;if(cid===t.a.id){lockFor=t.a.id;lockTries=0;lockGive=0;return true}
 if(lockFor!==t.a.id){lockFor=t.a.id;lockTries=0;lockGive=0}
 if(lockGive){if(now()-lockGive<5000)return true;lockGive=0;lockTries=0}
 if(lockTries>=8){lockGive=now();fsay('ล็อค '+t.n+' ไม่ได้ → ตีตัวที่ล็อคอยู่ไปก่อน');return true}
 if(now()-lockAt>320){lockAt=now();lockTries++;if(lockTries===1)fsay('ล็อคเป้า '+t.n+' ก่อนกดสกิล');keyEv('keydown','Space',' ',32);setTimeout(()=>keyEv('keyup','Space',' ',32),60)}
 return false};
const chamTick=()=>{
 const g=G(),cb=g.me?.combat;if(!cb||g.place?.kind!=='mission'||g.mState==='allhold'||!(cb.hp>0)){space(false);return}
 const f=floor(),hp=cb.hp/cb.mhp;
 const fs=mons().filter(m=>F.want(m,f));
 // ล็อคเป้าเดียวยิงจนตาย: ใช้เป้าที่เกมล็อคอยู่ / ยังไม่มีเป้า → กด Space ล็อค (ห้ามกดซ้ำตอนมีเป้าแล้ว เพราะ Space จะสลับเป้า)
 const gt=g.target,gid=gt?.id??gt;let t=gid!=null?fs.find(m=>m.a.id===gid):null;
 if(f>=4){const b=fs.find(m=>m.d<=20&&isBoss(m));if(b&&(!t||t.a.id!==b.a.id)){if(!ensureLock(b)){space(false);return}if(G().target&&(G().target.id??G().target)===b.a.id)t=b}}
 if(!t&&fs[0]&&fs[0].d<=20&&now()-lockAt>1200){lockAt=now();keyEv('keydown','Space',' ',32);setTimeout(()=>keyEv('keyup','Space',' ',32),60)}
 // เสา/คริสตัลดูดเลือดไม่ได้ → เลือดต่ำกว่า 50% และมีมอนตัวเป็นๆ ในระยะ ให้กด Space สลับไปยิงมอนก่อน (ยิงมอนได้เลือดคืน)
 if(t&&/Tower|Crystal/i.test(t.n)&&hp<0.5&&fs.some(m=>!/Tower|Crystal/i.test(m.n)&&m.d<=20)&&now()-lockAt>500){lockAt=now();keyEv('keydown','Space',' ',32);setTimeout(()=>keyEv('keyup','Space',' ',32),60)}
 if(!t||t.d>23){space(false)}else space(true);
 // ยิงแล้วดาเมจไม่เข้า (ติดสิ่งกีดขวาง): เลือดเป้าไม่ลดเลย 3 วิ ทั้งที่ยิงอยู่ → บอกฝั่งเดินให้เข้าไปใกล้/อ้อม 5 วิ
 if(t&&t.d<=23){const h=t.hp;if(!F.hit||F.hit.id!==t.a.id||h<F.hit.hp-1){F.hit={id:t.a.id,hp:h,at:now()}}else if(now()-F.hit.at>3000&&now()>(F.blockUntil||0)){F.blockUntil=now()+5000;F.blockId=t.a.id;F.hit.at=now();fsay('ยิงไม่เข้า '+t.n+' (ติดสิ่งกีดขวาง) → เดินเข้าใกล้')}}
 if(now()-lastCast<380+Math.random()*380)return;
 if(hp<0.40&&R('sup_replenishment'))return void F.cast('sup_replenishment','เลือด '+cb.hp);
 if(hp<0.55&&now()<CDG.potion&&R('sup_divineChannel'))return void F.cast('sup_divineChannel','เลือด '+cb.hp+' HP5 ติดคูล');
 if(!t||t.d>20)return;
 if(R('chm_fatalStrike4'))return void F.cast('chm_fatalStrike4','บัฟ FatalStrike');
 if(t.d<=15&&R('chm_leftStride2'))return void F.cast('chm_leftStride2','วนซ้าย'); // ใช้แค่วนซ้าย
};
const fightTick=()=>{
 if(!floor())return; // ทำงานเฉพาะในด่านชาบู
 if(now()<(window.__shabuHold||0))return; // กำลัง Bunker
 if(window.__shabuA?.dodge?.until>now()){space(false);return} // กำลังหลบท่าแรง → ยังไม่กดสกิล/ไม่ยิง
 if(CHM())return chamTick();
 const g=G(),cb=g.me?.combat;if(!cb||g.place?.kind!=='mission'||g.mState==='allhold'||!(cb.hp>0))return;
 if(now()-lastCast<380+Math.random()*380)return;
 const f=floor(),hp=cb.hp/cb.mhp,sp=cb.sp,mp=cb.mp;
 if(hp<0.40&&R('sup_replenishment'))return void F.cast('sup_replenishment','เลือด '+cb.hp);
 if(hp<0.55&&now()<CDG.potion&&R('sup_divineChannel'))return void F.cast('sup_divineChannel','เลือด '+cb.hp+' HP5 ติดคูล');
 if(hp<0.3&&R('mol_bunker2'))return void F.cast('mol_bunker2','เลือด '+cb.hp+' → มุดหลุม Bunker (กัน KO ลดดาเมจ 3/4)'); // ไม่มี Salve แล้ว: ทางรอดสุดท้าย
 {const near=mons().filter(m=>m.same&&m.h<2.8),big=near.filter(m=>m.mx>=3000).length; // โดนรุม: มอนใหญ่ ≥2 หรือมอน ≥3 ติดตัว
  if(big>=2||near.length>=3){F.surroundAt=now();
   if(R('mol_napalm5'))return void F.cast('mol_napalm5','โดนรุม '+near.length+' ตัว → Napalm');
   if(R('mol_megaDrill5'))return void F.cast('mol_megaDrill5','โดนรุม → สว่าน');
   if(R('mol_megaHammer2'))return void F.cast('mol_megaHammer2','โดนรุม → ค้อน');
   if(!(F.escape>now()))fsay('ระเบิดครบแล้ว → หนี');F.escape=now()+2500}}
 if(f===7&&R('mol_synchroMole2')&&mp>=25&&mine().gy>=1){F.synAt=now();F.needReload=R('mol_reload2');return void F.cast('mol_synchroMole2','ห้องเพนกวิน: มีป้อมแล้ว → เขียวเลย')} // เฉพาะชั้น 7
 if(f===7&&F.needReload&&now()-F.synAt<25000&&!R('mol_synchroMole2')&&R('mol_reload2')&&mp>=40){F.needReload=false;F.reloadAt=now();return void F.cast('mol_reload2','Reload → เขียวสำรอง')}
 const fs=mons().filter(m=>F.want(m,f));let t=fs[0];if(!t||t.d>24)return;
 if(f>=4){const b=fs.find(m=>m.d<=24&&isBoss(m));if(b)t=b}
 const {gy,bb}=mine();
 const BIG=fs.some(m=>m.d<=24&&/IceGuardian|IceGod|Venero/i.test(m.n));
 const boss=fs.find(m=>m.d<=20&&m.mx>=3000);const swarm=fs.filter(m=>m.d<=10).length>=4;const BOSS=BIG||!!boss||swarm;
 // ป้อม: คูลเสร็จปักเลย ไม่งก (ยิ่งเยอะยิ่งแรง + เป็นตัวล่อ) / หุ่นถังได้แค่ 2
 if(R('mol_autoGyroGun4')&&mp>=25)return void F.cast('mol_autoGyroGun4','วางป้อม ('+gy+')');
 if(R('mol_barrelBot4')&&bb<2&&mp>=55)return void F.cast('mol_barrelBot4','หุ่นถัง ('+bb+')');
 // เขียว (คูล 87): กดเขียว → กด Reload ทันที ให้มีเขียวสำรองพร้อมเสมอ / สำรองใช้ตอนคุ้ม แล้ว Reload (คูล ~60) กลับมาเป็นเขียวรอบ 3
 if(F.needReload&&now()-F.synAt<25000&&R('mol_reload2')&&!R('mol_synchroMole2')&&mp>=40){F.needReload=false;F.reloadAt=now();return void F.cast('mol_reload2','Reload → เขียวสำรองพร้อม')}
 if(R('mol_synchroMole2')&&mp>=25&&gy>=2&&t.d<=20){
  if(R('mol_reload2')&&mp>=80){F.synAt=now();F.needReload=true;return void F.cast('mol_synchroMole2','เขียว ป้อม'+gy+' ถัง'+bb+' (ต่อด้วย Reload)')}
  // ฟูลคอมโบตอนเจอบอส: ป้อม→ถัง→เขียว→Reload→ป้อม→ถัง→เขียว→ปืนใหญ่ (หลัง Reload กดเขียวรอบ 2 ต่อได้ทันที)
  if((now()-F.synAt>20000&&(BOSS||gy>=4))||(BOSS&&now()-(F.reloadAt||0)<15000)){F.synAt=now();F.needReload=true;return void F.cast('mol_synchroMole2','เขียวสำรอง ป้อม'+gy+' ถัง'+bb+(BOSS?' (บอส/รุม)':''))}
 }
 // ชั้น 4–9: สกิลโจมตีต้องล็อคเป้าให้ตรงก่อน (ป้อม/หุ่นถัง/เขียว/Reload ด้านบนกดได้เลย ไม่ต้องมีเป้า)
 if(f>=4&&!ensureLock(t))return;
 // ปืนใหญ่หุ่นถัง: แรงมาก มีหุ่นถังเมื่อไหร่ใช้ตลอด
 if(R('mol_barrelCannon5')&&bb>0&&t.d<=22)return void F.cast('mol_barrelCannon5','ปืนใหญ่หุ่นถัง');
 const struct=/Tower|Crystal/i.test(t.n),close=touching(t)&&!DANGER.test(t.n)&&hp>=0.5,gp=' (ห่าง '+gap(t).toFixed(2)+'m)';
 if(close&&f<4&&!struct&&!ensureLock(t))return;
 // ประชิด: Napalm + สว่าน คูลเสร็จใช้ทันที (แรงสุด)
 if(close){
  if(!struct&&R('mol_napalm5'))return void F.cast('mol_napalm5','Napalm ประชิด'+gp);
  if(R('mol_megaDrill5'))return void F.cast('mol_megaDrill5','สว่าน'+gp);
 }
 // Chopper: ใช้เมื่อ Napalm + สว่านติดคูลทั้งคู่ / ห้ามใช้ชั้นกวาง (6)
 if(f!==6&&close&&!R('mol_napalm5')&&!R('mol_megaDrill5')&&R('mol_chopper3'))return void F.cast('mol_chopper3','Chopper (Napalm/สว่านติดคูล)');
 if(close){
  if(R('mol_mortarShot2'))return void F.cast('mol_mortarShot2','Mortar');
  if(R('mol_megaPunch2'))return void F.cast('mol_megaPunch2','Punch');
  if(R('mol_megaHammer2'))return void F.cast('mol_megaHammer2','Hammer');
 }else if(t.d<=20&&R('mol_mortarShot2')&&sp>=15)return void F.cast('mol_mortarShot2','Mortar ระยะไกล');
};

// ===================== บอทยา =====================
const S={on:true,log:[],uses:OLDS?.uses||{},cd:CDG,early:OLDS?.early||{},tonF:OLDS?.tonF||{},foodF:OLDS?.foodF||{}};window.__shabu=S;const ssay=mkLog(S);
const GRP={f_hpp5:'potion',f_mpp5:'potion',f_ton1:'tonic',f_ton2:'tonic',d_snw1:'food'},GCD={potion:150,tonic:12,food:120};
const slotOf=id=>{const b=G().char.bag||[];for(let i=0;i<b.length;i++)if(b[i]&&b[i].id===id&&!b[i].locked)return i;return -1};
let lastUse=0,salve=0,lastSalve=0,lastSalveLog=0;
const cntOf=id=>(G().char.bag||[]).reduce((a,b)=>a+(b&&b.id===id?(b.n||1):0),0);
const use=(id,why)=>{
 if(id==='f_ton2'&&now()<(S.resUntil||0))return false; // Resilient ยังกันสถานะอยู่ (30 วิ) ไม่ต้องกินซ้ำ
 const s=slotOf(id),gr=GRP[id];if(s<0||(gr&&now()<CDG[gr]))return false;
 const before=cntOf(id),prevCd=gr?CDG[gr]:0;
 send({t:'use',slot:s,target:null});lastUse=now();if(gr)CDG[gr]=now()+GCD[gr]*1000;if(id==='f_ton2')S.resUntil=now()+30000;
 S.uses[id]=(S.uses[id]||0)+1;ssay(id+' ← '+why);
 // เช็คว่าเซิร์ฟรับจริงไหม: ของในกระเป๋าไม่ลด = ใช้ไม่ติด → ไม่นับ และคืนคูลดาวน์ที่เดาไว้
 setTimeout(()=>{if(cntOf(id)<before)return;S.uses[id]=Math.max(0,(S.uses[id]||1)-1);if(gr&&CDG[gr]>now())CDG[gr]=prevCd;if(id==='f_ton2')S.resUntil=0;ssay(id+' ใช้ไม่ติด → ไม่นับ')},1500);
 return true};
const potTick=()=>{
 if(!floor())return;
 const g=G(),cb=g.me?.combat;if(!cb||g.place?.kind!=='mission')return;
 const hp=cb.hp,mhp=cb.mhp,mp=cb.mp,mmp=cb.mmp,st=g.me.statuses||{},r=hp/mhp,f=floor();if(!(hp>0))return;
 if(r<=0.3)salve=1;if(r>=0.4)salve=0;
 const hpReady=slotOf('f_hpp5')>=0&&now()>=CDG.potion,angReady=slotOf('f_ton1')>=0&&now()>=CDG.tonic;
 if(salve&&!hpReady&&!angReady&&now()-lastSalve>400){const s=slotOf('f_qhp1');if(s>=0){send({t:'use',slot:s,target:null});lastSalve=now();S.uses.f_qhp1=(S.uses.f_qhp1||0)+1;if(now()-lastSalveLog>1500){lastSalveLog=now();ssay('Salve รัว ← เลือด '+hp)}}}
 if(now()-lastUse<700)return;
 const ms=mons(),bossNear=ms.some(m=>m.mx>=3000&&m.d<25),fight=ms.some(m=>m.d<10&&m.same);
 const W=WD().status||{},hardLock=Object.keys(st).some(k=>st[k]&&(W[k]?.lock||/^(snowMan|petrify|paralysis|sleep|coma)$/.test(k)));
 const slow=hardLock&&r>=0.5; // สโลว์เฉยๆ (ice) ไม่ต้องเปลือง Resilient ใช้เฉพาะโดนล็อคจริง · เลือด <50% เก็บคูลยาไว้ให้ Angel
 // โดนล็อคขา/สถานะแย่ แล้วตัวนิ่ง >1 วิ = เป้านิ่ง → กิน Resilient ทันที ไม่มีเพดาน (ยกเว้นชั้นกวาง เพราะกวางล้างให้)
 const bad=Object.keys(st).filter(k=>st[k]&&isDebuff(k));
 if(CHM()){
  // แซนวิช (Bacon Sandwich) เฉพาะชั้น 2 (เสา) / 3 (เพนกวิน) / 6 (กวาง) ชั้นละอัน — ต้องกินก่อนกดอิมมูน ไม่งั้นบัฟไม่ติด
  const foodDue=(f===2||f===3||f===6)&&!S.foodF[f];
  // ห้ามกินตอนมีอิมมูนเด็ดขาด (บัฟไม่ติด เสียฟรี) + กันจังหวะเพิ่งกดอิมมูน/กิน Resilient แต่สถานะยังไม่ขึ้น 3 วิ
  if(foodDue&&!st.immunity&&!st.cleanse&&now()-(S.immAt||0)>3000&&now()-(S.tonAt||0)>3000&&g.mState!=='allhold'&&use('d_snw2','แซนวิช (ชั้น '+f+')')){S.foodF[f]=1;return}
  // โดนสถานะ → กดสกิลอิมมูน (ประหยัดกว่ายา) / อิมมูนติดคูลค่อยใช้ Resilient ถ้ามี
  if((slow||bad.length)&&!st.immunity&&f!==6&&!(foodDue&&slotOf('d_snw2')>=0)){
   if(R('chm_immunity2')&&!F.busy()&&now()-(S.immAt||0)>2000){S.immAt=now();S.uses.imm=(S.uses.imm||0)+1;F.cast('chm_immunity2','อิมมูน ('+(bad.join(',')||'สโลว์')+')');return}
   // Resilient แพง: ใช้เฉพาะตอนอิมมูนยังติดคูลอีกนาน (>8 วิ) และโดนล็อคจนตัวนิ่งเกิน 2 วิ / ใกล้หมดคูลรอสกิลแทน
   const immLeft=Math.max(((F.ready.chm_immunity2?.at)||0)-now(),(parseFloat(document.querySelector('.cmdslot[data-cmd="chm_immunity2"] .cd')?.textContent)||0)*1000);
   if(!R('chm_immunity2')&&immLeft>4000&&!st.cleanse&&now()-(S.immAt||0)>1500&&now()-(S.tonAt||0)>2500&&use('f_ton2','อิมมูนติดคูลอีก '+Math.round(immLeft/1000)+' วิ → กดยา Resilient แทน')){S.tonAt=now();return}}
  if(r<0.55&&use('f_hpp5','เลือด '+hp+'/'+mhp))return;
  if(r<0.40&&use('f_ton1','เลือด '+hp+'/'+mhp))return;
  return}
 if(hardLock&&r>=0.5&&!st.immunity&&f!==6&&now()-stillSince>1500&&ms.some(m=>/IceDemon|Papa/i.test(m.n)&&m.d<25)&&!(r<0.25&&now()>=CDG.tonic&&slotOf('f_ton1')>=0)){if(use('f_ton2','โดนล็อค/สถานะ ('+bad.join(',')+') ตัวนิ่ง → แก้ทันที'))return}
 if((f===1||f===8||f===9)&&(st.ice||st.snowBall||st.heavy||st.frost)&&!st.immunity&&r>=0.4&&use('f_ton2','ชั้น '+f+' วิ่งอยู่โดนสโลว์ → กันสถานะ'))return; // ชั้นวิ่ง (1/8/9): โดนสไลด์/สโลว์แล้วเสียเวลามาก
 if(slow&&!st.immunity){
  if(f>=1&&f<=3){if((S.early[f]||0)<1&&use('f_ton2','สโลว์ (ขวดของชั้น '+f+')')){S.early[f]=(S.early[f]||0)+1;return}}
  // ชั้น 4–9: สโลว์ระหว่างสู้ ใช้ได้ชั้นละ 1 ขวด (ประหยัด Resilient)
  else if(f!==6&&(fight||st.snowMan)&&!(S.tonF[f]>=1)){
   if(use('f_ton2','สโลว์ระหว่างสู้ (ขวดของชั้น '+f+')')){S.tonF[f]=(S.tonF[f]||0)+1;return}}
 }
 // แช่แข็งจนเดินไม่ได้ (นิ่ง >1.5 วิ) ยอมเพิ่มได้อีก 1 ขวด/ชั้น
 if(slow&&!st.immunity&&f!==6&&now()-stillSince>1500&&!(S.tonF[f]>=2)&&use('f_ton2','ติดน้ำแข็งเดินไม่ได้')){S.tonF[f]=(S.tonF[f]||0)+1;return}
 if(r<0.55&&use('f_hpp5','เลือด '+hp+'/'+mhp))return;
 if(r<0.40&&use('f_ton1','เลือด '+hp+'/'+mhp))return;
 // MP หมด → กิน MP5 ได้เลย (ป้อมต้องปักต่อ) ยกเว้นเลือดต่ำกว่า 50% เก็บคูลไว้ให้ HP5
 if(mp/mmp<0.25&&r>=0.5&&use('f_mpp5','MP '+mp+' ใกล้หมด'))return;
 if(mp/mmp<0.2&&now()<CDG.potion&&now()-lastSalve>400){const s=slotOf('f_qmp1');if(s>=0){send({t:'use',slot:s,target:null});lastSalve=now();S.uses.f_qmp1=(S.uses.f_qmp1||0)+1;return}} // MP Salve ก่อน (เก็บ Angel ไว้เติมเลือด)
 if(mp/mmp<0.2&&now()<CDG.potion&&use('f_ton1','MP ใกล้หมด '+mp+' (MP5 ติดคูล) ป้อมต้องปักต่อ'))return;
 if(!st.vitUp&&g.mState!=='allhold'&&use('d_snw1','บัฟอาหาร'))return;
};

// ===================== เดินเอง =====================
const A={on:true,log:[],hud:HUD,pauseUntil:0,lock:null,restAt:0};window.__shabuA=A;const asay=mkLog(A);
// ===== หลบท่าแรง (ท่าอื่นยอมโดนเพื่อเข้าไปตี) =====
// absoluteZero (IceDemon ~380) ชั้น 4–9: ตกที่จุด start.pos+start.dir → ก้าวออก 4.5m
// ชั้น 6 กวาง: cAttack (พุ่งชน เกือบตาย) → ก้าวออกตั้งฉากกับแนวพุ่ง 4m ทุกครั้ง
//              iceStream (ลำกว้าง 3m ยาว ~23m ง้าง 1 วิ แช่แข็ง) → ว่างอยู่: ก้าวออกข้างให้ห่างแนวลำ 5m / กำลังกดสกิล: ยอมโดน
//              blizzard (โดนเฉพาะวงแหวน 8–24m รอบกวาง) → วิ่งเข้าไปใกล้กวาง 3m · nAttack/dispell ไม่สน
const DODGE={absoluteZero:{k:'pt',r:2.6,step:4.5,ms:1700},cAttack:{k:'charge',fl:6,r:3.2,step:4,ms:1300},iceStream:{k:'line',fl:6,w:2.3,len:24,step:5,ms:1500,free:1},blizzard:{k:'near',fl:6,ms:2500}};
// 🛡️ Bunker: ท่าแรงกำลังจะโดน → กดมุดหลุมทันที (ส่งปุ่มตรง ไม่รอคิว) ลดดาเมจ 3/4 กัน KO · ติดคูลค่อยหลบแทน
const bunk=(nm,a,ms)=>{if(CHM()||!F.isReady('mol_bunker2'))return false;const i=onPage('mol_bunker2');if(i<0)return false;const d=i<9?String(i+1):'0';keyEv('keydown','Digit'+d,d,48+(+d));setTimeout(()=>keyEv('keyup','Digit'+d,d,48+(+d)),60);F.ready.mol_bunker2={at:now()+4000,seen:now()};F.lock.mol_bunker2=now()+4000;lastCast=now();A.pauseUntil=Math.max(A.pauseUntil,now()+(ms||1800));A.dodge={until:now()+(ms||1800),x:0,z:0};A.bunks=(A.bunks||0)+1;asay('🛡️ '+nm+' '+a+' → Bunker (ยืนนิ่งรอโดนท่า)');
 for(const k of ['KeyW','KeyA','KeyS','KeyD'])keyEv('keyup',k,k.slice(3).toLowerCase(),k.charCodeAt(3));
 const h0=G().me?.combat?.hp??0;window.__shabuHold=now()+2800;const hv=setInterval(()=>{const h=G().me?.combat?.hp??0;if(h<h0-15||now()>=window.__shabuHold){window.__shabuHold=Math.min(window.__shabuHold,now()+250);clearInterval(hv)}},100);return true};window.__shabuBunk=bunk;
window.__shabuOnAct=m=>{try{const f=floor(),z=DODGE[m?.a];
 // ท่าอื่นของมอนตัวใหญ่ที่เล็งเราในระยะใกล้ (เช่น Papa Penguin) → Bunker ถ้าพร้อม
 if(!z){if(!f)return;const g=G(),me=g.me,a=g.actors.get(m?.id),p=P3();if(!a||a.kind!=='monster'||!p||!(me?.combat?.hp>0))return;const mx=a.maxHp??0;if(mx<3000||/IceDemon|IceGuardian/i.test(a.type||'')||/^(dead|ko|walk|run|idle)/i.test(m.a||''))return;const s0=m.start||{},q=a.root.position;if(s0.tid===me.id&&Math.hypot(q.x-p.x,q.z-p.z)<7&&me.combat.hp/me.combat.mhp<0.75)bunk(a.name||a.type,m.a,1500);return}if(z.fl?f!==z.fl:(f<4||f>9))return;const g=G(),me=g.me,p=P3();if(!p||!(me?.combat?.hp>0))return;
 const a=g.actors.get(m.id);if(!a||a.kind!=='monster'||!a.root)return;const q=a.root.position,nm=a.name||a.type;if(Math.abs((q.y??0)-p.y)>4||Math.hypot(q.x-p.x,q.z-p.z)>30)return;
 const s0=m.start||{},d3=Array.isArray(s0.pos)&&Array.isArray(s0.dir)&&s0.dir.length>=3;let tx,tz;
 if(z.k==='near'){const dx=p.x-q.x,dz=p.z-q.z,l=Math.hypot(dx,dz)||1;if(l<5)return;tx=q.x+dx/l*3;tz=q.z+dz/l*3}
 else if(z.k==='line'){if(!d3)return;const L=Math.hypot(s0.dir[0],s0.dir[2]);if(L<0.3)return;const ux=s0.dir[0]/L,uz=s0.dir[2]/L,vx=p.x-s0.pos[0],vz=p.z-s0.pos[2],t=vx*ux+vz*uz,side=vx*-uz+vz*ux;
  if(t<-1||t>z.len||Math.abs(side)>z.w)return;
  if(z.free&&(busy||now()-lastCast<900)){if(!bunk(nm,m.a,z.ms))asay('⚠️ '+nm+' '+m.a+' แต่กำลังกดสกิล → ยอมโดน');return}
  let nx=-uz,nz=ux;if(side<0||(Math.abs(side)<0.2&&Math.random()<0.5)){nx=-nx;nz=-nz}tx=s0.pos[0]+ux*t+nx*z.step;tz=s0.pos[2]+uz*t+nz*z.step}
 else{let c=null;if(d3)c={x:s0.pos[0]+s0.dir[0],z:s0.pos[2]+s0.dir[2]};if(s0.tid===me.id&&(!c||Math.hypot(c.x-p.x,c.z-p.z)>z.r))c={x:p.x,z:p.z};if(!c||Math.hypot(c.x-p.x,c.z-p.z)>z.r)return;
  if(z.k==='charge'){const L=Math.hypot(s0.dir[0],s0.dir[2])||1,ux=s0.dir[0]/L,uz=s0.dir[2]/L,sd=((p.x-q.x)*-uz+(p.z-q.z)*ux)>=0?1:-1;tx=p.x-uz*z.step*sd;tz=p.z+ux*z.step*sd}
  else{let vx=p.x-c.x,vz=p.z-c.z,l=Math.hypot(vx,vz);if(l<0.3){vx=p.x-q.x;vz=p.z-q.z;l=Math.hypot(vx,vz)||1;const sd=Math.random()<0.5?1:-1,ox=vx;vx=-vz*sd;vz=ox*sd}tx=c.x+vx/l*z.step;tz=c.z+vz/l*z.step}}
 if(z.k!=='near'&&bunk(nm,m.a,z.ms))return;
 A.dodge={until:now()+z.ms,x:tx,z:tz};A.pauseUntil=Math.max(A.pauseUntil,now()+z.ms);A.dodges=(A.dodges||0)+1;asay('⚠️ '+nm+' '+m.a+(z.k==='near'?' → เข้าใกล้กวาง':' → หลบ'));
 if(window.__stairStepTo)window.__stairStepTo(tx,tz,z.ms-150);else walkPt(tx,tz)}catch(e){}};
if(!H.__v3act){H.__v3act=1;const o=H.act;H.act=function(m){try{window.__shabuOnAct&&window.__shabuOnAct(m)}catch(e){}return o.apply(this,arguments)}}
addEventListener('keydown',e=>{if(e.isTrusted&&/^(Key[WASD]|Arrow)/.test(e.code)&&A.on&&!A.dead){A.pauseUntil=now()+5000;asay('มึงคุมเอง → หยุด 5 วิ')}},true);
const MK={W:['KeyW','w',87],S:['KeyS','s',83],A:['KeyA','a',65],D:['KeyD','d',68]},mvHeld=new Set(),mvAt={};const setMv=ks=>{for(const k of [...mvHeld])if(!ks.includes(k)){keyEv('keyup',...MK[k]);mvHeld.delete(k)}for(const k of ks)if(!mvHeld.has(k)||now()-(mvAt[k]||0)>1500){keyEv('keydown',...MK[k]);mvHeld.add(k);mvAt[k]=now()}};
let lastCmd=0,lastKey='',lastPos=null,stillSince=now(),orbitDir=1,flipAt=0,lastFloor=floor()||-1,wAt=0;
// สั่งเดิน: กันสั่งซ้ำถี่ แต่ถ้าตัวนิ่ง >0.6 วิ สั่งซ้ำทันที
const go=(key,fn,why)=>{if(busy||now()-lastCast<450)return;A.walkAt=now();const still=now()-stillSince>600;if(key===lastKey&&!still&&now()-lastCmd<1500)return;fn();lastCmd=now();lastKey=key;if(why)asay(why)};
const goPt=(x,z,why)=>(A.dest={x,z,at:now()},go('p'+Math.round(x)+','+Math.round(z),()=>walkPt(x,z),why));
const goIcon=(i,why)=>go('i'+i,()=>walkKey('icon:'+i),why);
const goExit=why=>go('exit',()=>{for(let i=0;i<3;i++)walkKey('exit:'+i)},why);
const navTo=(m,why)=>{if(window.__nav&&!window.__navS?.busy&&now()>(A.navNext||0)){asay(why);A.navNext=now()+1500;window.__nav(m.x,m.a.root.position.y,m.z,why).then(ok=>{if(!ok){(A.unreach||(A.unreach={}))[m.a.id]=now()+12000;asay('ไปหา '+m.n+' ไม่ได้ (ประตูยังปิด?) → ทำประตูต่อก่อน')}})}};
const reach=m=>!(A.unreach&&A.unreach[m.a.id]>now());
const walkOk=(x,z,y)=>{const gr=G().place?.map?.grid;if(!gr)return true;const i=Math.floor((x-gr.x0)/gr.cell),j=Math.floor((z-gr.z0)/gr.cell);if(i<0||j<0||i>=gr.w||j>=gr.h)return false;const k=j*gr.w+i,N=gr.w*gr.h,L=gr.lower?gr.lower.length/N:0;const vs=[gr.data[k]];for(let l=0;l<L;l++)vs.push(gr.lower[l*N+k]);return vs.some(v=>v!=null&&!isNaN(v)&&Math.abs(v-y)<1.2)};
const apr=m=>CHM()?14:touchR(m)+0.15; // ตุ่นเข้าไปตัวติด // กิ้งก่ายิงไกล 20m → เข้าไปแค่ 14m พอ
const aprIn=m=>CHM()?apr(m):Math.max(0.3,touchR(m)-0.5); // เดินเข้าลึกกว่าผิว (ชนตัวแล้วหยุดเอง = ตัวติดพอดี)
const toward=(m,dd,why)=>{
 if(!CHM()&&m.a&&m.h<3.5&&dd<touchR(m)+0.3&&window.__stairStepTo){go('push'+m.a.id,()=>window.__stairStepTo(m.x,m.z,700),why+' (ดันเข้าตัว)');return} // ใกล้แล้ว: กดปุ่มเดินดันเข้าไปจนตัวชน
const p=P3(),dx=m.x-p.x,dz=m.z-p.z,l=Math.hypot(dx,dz)||1;goPt(m.x-dx/l*dd,m.z-dz/l*dd,why)};
const away=(m,dd,why)=>{const p=P3(),dx=p.x-m.x,dz=p.z-m.z,l=Math.hypot(dx,dz)||1;goPt(m.x+dx/l*dd,m.z+dz/l*dd,why)};
const orbit=(m,r,why)=>{const p=P3();if(now()>flipAt){orbitDir=Math.random()<0.3?-orbitDir:orbitDir;flipAt=now()+4000+Math.random()*4000}const ang=Math.atan2(p.z-m.z,p.x-m.x)+orbitDir*(0.55+Math.random()*0.3);const x=m.x+Math.cos(ang)*r,z=m.z+Math.sin(ang)*r;if(now()-stillSince<700&&now()-lastCmd<1800)return;go('o'+now(),()=>walkPt(x,z),why)};
const ORDER={3:[0,2,1],4:[0,1,2,3,4,5],5:[5,4,3,2,1,0],7:[3,2,1,0],8:[1,2]};
const gates=()=>(G().place?.map?.meta?.interactables||[]).filter(i=>/IceTowerGate/.test(i.name));
const iconOfGate=(f,gt)=>{const byH=gates().sort((a,b)=>a.pos[1]-b.pos[1]||a.name.localeCompare(b.name));return ORDER[f][Math.min(byH.indexOf(gt),ORDER[f].length-1)]};
const skipTalk=()=>{const s=[...document.querySelectorAll('button.talk-skip, button.talk-next')].find(b=>b.offsetParent&&!b.classList.contains('voted'));if(!s)return false;const r=s.getBoundingClientRect(),o={bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2,pointerId:1,pointerType:'mouse',button:0};for(const t of['pointerdown','mousedown','pointerup','mouseup','click'])s.dispatchEvent(new(t.startsWith('pointer')?PointerEvent:MouseEvent)(t,o));return true};
const newRun=()=>{A.zep8=0;A.f9imm=0;A.f1d=null;S.early={};S.tonF={};S.foodF={};S.uses={};F.casts={};for(const k in HUD)delete HUD[k];A.restAt=0;A.lock=null};
const walkTick=()=>{
 const g=G(),cb=g.me?.combat,p=P3(),f=floor();
 if(!f){if(mvHeld.size)setMv([]);return}
 if(f!==1&&wAt){keyEv('keyup','KeyW','w',87);wAt=0}
 if(f!==1&&mvHeld.size)setMv([]);
 if(!cb||!p||g.place?.kind!=='mission')return;
 if(now()<(window.__shabuHold||0))return; // กำลัง Bunker: ห้ามเดิน
 if(!lastPos||Math.hypot(p.x-lastPos.x,p.z-lastPos.z)>0.25){lastPos={x:p.x,z:p.z};stillSince=now()}
 if(skipTalk())return asay('ข้ามบทพูด');
 if(g.mState==='allhold'||!(cb.hp>0))return;
 if(f!==lastFloor){if(f===1&&lastFloor!==1)newRun();lastFloor=f;A.lock=null;for(const k in HUD)if(now()-HUD[k].at>4000)delete HUD[k];if(f===4||f===5)HUD.demon=HUD.demon||{n:0,of:3,at:now()};asay('ชั้น '+f)}
 /* กิ้งก่า ชั้น 9: เริ่มด่านมาต้องมีอิมมูนทันที — สกิลพร้อมกดสกิล / ติดคูลกิน Resilient (ครั้งเดียวต่อรอบ) */
 if(CHM()&&f===9&&!A.f9imm){const st2=G().me.statuses||{};if(st2.immunity||now()<(S.resUntil||0))A.f9imm=1;else if(R('chm_immunity2')){if(!F.busy()&&now()-(S.immAt||0)>1500){S.immAt=now();F.cast('chm_immunity2','ชั้น 9: อิมมูนตั้งแต่เริ่มด่าน')}}else if(now()-(S.immAt||0)>1500&&use('f_ton2','ชั้น 9: อิมมูนติดคูล → Resilient ตั้งแต่เริ่มด่าน')){S.tonAt=now();A.f9imm=1}}
 if(now()<A.pauseUntil)return;
 if(window.__navS?.busy)return;
 /* 🧱 กันเดินติดเสา/กำแพง/มอน: สั่งเดินแล้วตัวนิ่งเกิน 2.5 วิ → มอนขวางตัว = เบี่ยงข้างอ้อม · ไม่มีมอน = นำทาง A* อ้อม */{if(A.walkAt&&now()-A.walkAt<2500&&!busy&&now()-stillSince>2500&&now()-(A.unstAt||0)>3000){A.unstAt=now();setMv([]);if(wAt){keyEv('keyup','KeyW','w',87);wAt=0}const sec=((now()-stillSince)/1000).toFixed(1),bk=mons().find(m=>m.same&&m.h<3.2),dst=A.dest&&now()-A.dest.at<2500&&Math.hypot(A.dest.x-p.x,A.dest.z-p.z)>2.5?A.dest:null;
  if(bk||!dst||!window.__nav){let bx=bk?p.x-bk.x:Math.random()-.5,bz=bk?p.z-bk.z:Math.random()-.5;const l=Math.hypot(bx,bz)||1;bx/=l;bz/=l;A.sideS=-(A.sideS||-1);for(const sd of [A.sideS,-A.sideS]){const x=p.x+(-bz*sd)*3.2+bx*1.2,z=p.z+(bx*sd)*3.2+bz*1.2;if(walkOk(x,z,p.y)&&window.__stairStepTo){A.pauseUntil=now()+1500;asay('🧱 ติด '+sec+' วิ'+(bk?' (มอนขวาง '+bk.n+')':'')+' → เบี่ยง'+(sd>0?'ขวา':'ซ้าย'));window.__stairStepTo(x,z,1300);return}}}
  if(dst&&window.__nav){asay('🧱 ติด '+sec+' วิ → นำทางอ้อม');window.__nav(dst.x,p.y,dst.z,'อ้อมสิ่งกีดขวาง');return}}}
 // 🏃 หนีออกจากวงล้อม: ถอยสวนทางจุดกลางของมอนรอบตัว เลือกทางที่เดินได้
 /* กิ้งก่า: มอน ≥2 ตัวประชิด (<4m) = กำลังโดนรุมปิดทาง → วิ่งหนีออกจากวงไปยิงจากข้างนอก */
 if((!CHM()&&F.escape>now())||(false&&CHM()&&f===7&&now()-(A.escAt||0)>2500&&mons().filter(m=>m.same&&m.h<4).length>=2)){const nr=mons().filter(m=>m.same&&m.h<6);if(nr.length){A.escAt=now();let cx=0,cz=0;for(const m of nr){cx+=m.x;cz+=m.z}cx/=nr.length;cz/=nr.length;const bx=p.x-cx,bz=p.z-cz,l=Math.hypot(bx,bz)||1;
  for(const a of [0,0.5,-0.5,1,-1,1.6,-1.6,2.4,-2.4]){const c=Math.cos(a),s=Math.sin(a),ux=(bx*c-bz*s)/l,uz=(bx*s+bz*c)/l;if(walkOk(p.x+ux*4,p.z+uz*4,p.y)&&walkOk(p.x+ux*8,p.z+uz*8,p.y)){A.pauseUntil=now()+1600;asay('🏃 หนีออกจากวงล้อม ('+nr.length+' ตัว)');window.__stairStepTo?.(p.x+ux*8,p.z+uz*8,1600);return}}}}
 // ชั้น 3: ถึงคริสตัลแล้วยืนนิ่ง = กำลังร่าย → ห้ามเดิน/กดสกิล 6.5 วิ
 if(f===3&&HUD.crystal&&HUD.crystal.n<HUD.crystal.of&&(mine().gy>=3||!mons().some(m=>m.same&&m.h<6))&&/^ไปประตู\/จุด/.test((A.log.at(-1)||'').slice(9))&&now()-stillSince>800){A.pauseUntil=now()+6500;const was=F.on;F.on=false;setTimeout(()=>{if(!F.dead)F.on=was},6500);return asay('ร่ายคริสตัล (นิ่ง 6 วิ)')}
 // เดินเข้าหาเป้าแล้วระยะไม่ลด 3 วิ → ข้ามเป้านั้น 15 วิ
 {const mm=(A.log.at(-1)||'').slice(9).match(/\((\d+\.\d)m\)$/);if(mm&&/^(เข้าหา|ฆ่า)/.test((A.log.at(-1)||'').slice(9))){const d=+mm[1];if(A._sd==null||Math.abs(d-A._sd)>0.6){A._sd=d;A._ss=now()}else if(now()-A._ss>3000){const t=mons().find(x=>Math.abs(x.h-d)<1.2);if(t&&/IceDemon/i.test(t.n)){navTo(t,'เดินตรงไม่ถึง IceDemon → นำทางเอง')}else if(t&&t.h>=apr(t)+2){BAN.set(t.a.id,now()+15000);asay('เข้าไม่ถึง '+t.n+' → ข้าม 15 วิ')}A._sd=null}}else A._sd=null}
 const hpR=cb.hp/cb.mhp,ms=mons(),potCd=now()<CDG.potion,tonCd=now()<CDG.tonic;
 // ชั้น 1: กด W ค้าง (กดซ้ำทุก 1.5 วิ กันหลุดตอนโดนลม)
 // ZephyrLore = วิ่งไว (คูล 500 วิ) ใช้แค่ชั้น 8 ตอนเริ่มวิ่งรอบวง
 // กดตอนเข้าชั้นแล้ว 2 วิ (ตอนเปลี่ยนฉากกดไม่ติด) แล้วเช็คว่าติดคูลจริง ไม่ติด → กดใหม่ (สูงสุด 4 ครั้ง)
 if(f===8&&!CHM()){if(!A.z8at)A.z8at=now();const zs=slots().find(e=>e.dataset.cmd==='sup_zephyrLore'),zcd=parseFloat(zs?.querySelector('.cd')?.textContent||'')>0;
  if(zcd)A.zep8=9;else if((A.zep8||0)<4&&!busy&&now()-A.z8at>2000&&g.mState!=='allhold'&&now()-(A.z8try||0)>2500){A.zep8=(A.zep8||0)+1;A.z8try=now();F.ready.sup_zephyrLore=null;F.lock.sup_zephyrLore=0;F.cast('sup_zephyrLore','ชั้น 8 วิ่งไว (ครั้งที่ '+A.zep8+')').then(ok=>{if(ok===false){A.zep8=9;asay('ไม่มี ZephyrLore (ซัพพอร์ตกิ้งก่า) → ข้าม')}})}}else A.z8at=0;
 // ชั้น 1: กดปุ่มเดินตรงไปทางออก (คิดทิศจากกล้อง กล้องหมุนก็ยังไปถูก) กดซ้ำทุก 1.5 วิ กันหลุดตอนโดนลม
 if(f===1){const ex=(G().place.map.meta.colliders?.boxes||[]).find(b=>b.name==='ExitZone');if(ex){A.dest={x:ex.center[0],z:ex.center[2],at:now()};A.walkAt=now()}
  // ติดสิ่งกีดขวาง: ไม่เข้าใกล้ทางออกเลย 4 วิ → ก้าวหลบซ้าย/ขวาสลับกัน 4m แล้วเดินต่อ
  if(ex){const dEx=Math.hypot(ex.center[0]-p.x,ex.center[2]-p.z);if(A.f1d==null||dEx<A.f1d-0.8){A.f1d=dEx;A.f1t=now()}else if(now()-A.f1t>4000&&window.__stairStepTo){A.f1t=now();A.f1s=-(A.f1s||-1);setMv([]);A.pauseUntil=now()+2200;asay('ชั้น 1: ติด → ก้าวหลบ'+(A.f1s>0?'ขวา':'ซ้าย'));window.__stairStepTo(p.x+4*A.f1s,p.z-1,1800);return}}
  if(ex){const dx=ex.center[0]-p.x,dz=Math.min(8,ex.center[2]-p.z),d=Math.hypot(dx,dz)||1;const fv=new T.THREE.Vector3();T.camera.getWorldDirection(fv);fv.y=0;fv.normalize();const fw=(dx*fv.x+dz*fv.z)/d,rt=(dx*-fv.z+dz*fv.x)/d;const want=[];if(fw>0.38)want.push('W');if(fw<-0.38)want.push('S');if(rt>0.38)want.push('D');if(rt<-0.38)want.push('A');setMv(want)}else if(now()-wAt>1500){keyEv('keydown','KeyW','w',87);wAt=now()}return asay('ชั้น 1: เดินไปทางออก')}
 // ชั้น 10 = ห้องพัก → หยุดทุกอย่าง รอคน
 if(f===10){if(!A.restAt){A.restAt=now();A.on=false;F.on=false;asay('✅ ถึงห้องพักชั้น 10 → หยุดรอคน');try{document.title='✅ ถึงห้องพักชาบูแล้ว'}catch(e){}}return}
 // ชั้น 6 กวาง: ช่วงแรกห่าง 9m, พายุ (<50%) ติดตัว, ห้ามถอย
 if(f===6){const gd=ms.find(m=>/Guardian/i.test(m.n));if(gd){const storm=gd.hp/(gd.mx||1)<0.5;
   const melee=!CHM()&&hpR>0.6&&(R('mol_napalm5')||R('mol_megaDrill5'));
   if(storm){if(gd.h>2.4)toward(gd,0.8,'พายุ! ติดตัวกวาง '+gd.h.toFixed(1)+'m');else orbit(gd,apr(gd),'วนติดตัวกวาง')}
   else if(melee){if(gd.h>apr(gd)+0.3)toward(gd,aprIn(gd),'Napalm/สว่านพร้อม → เข้าตีกวาง');else orbit(gd,apr(gd),'ตีประชิดกวาง')}
   else if(gd.h<7)away(gd,9,'ยืนห่างกวาง 9m');else if(gd.h>11)toward(gd,9,'เข้าระยะกวาง');else orbit(gd,9,'วนรอบกวาง 9m');return}}
 // ชั้นประตู: IceDemon ระดับเดียวกัน → ฆ่าก่อน
 // กิ้งก่า: มีเป้าที่ล็อคอยู่ในระยะยิง → ยืนยิง ไม่เดิน (เดินแล้วการยิงหลุด)
 if(CHM()){const gt=g.target,gid=gt?.id??gt;const m=gid!=null&&ms.find(x=>x.a.id===gid&&F.want(x,f)&&x.d<=21&&Math.abs(x.dy)<3);if(m&&now()<(F.blockUntil||0)&&F.blockId===m.a.id){const p=P3();if(m.h>4){if(now()-stillSince>1200){const a=Math.atan2(p.z-m.z,p.x-m.x)+(Math.random()<.5?1:-1)*0.9;goPt(m.x+Math.cos(a)*4,m.z+Math.sin(a)*4,'ยิงไม่เข้า → อ้อมเข้าหา '+m.n)}else toward(m,4,'ยิงไม่เข้า → เข้าใกล้ '+m.n)}return}if(m){asay('ยืนยิง '+m.n+' ('+m.d.toFixed(1)+'m)');return}}
 if(ORDER[f]&&f!==3){
  let dm=A.lock&&ms.find(m=>m.a.id===A.lock&&reach(m)&&Math.abs(m.dy)<12&&m.h<30);
  if(!dm){A.lock=null;dm=ms.find(m=>/IceDemon/i.test(m.n)&&reach(m)&&(F.want(m,f)||(Math.abs(m.dy)<12&&m.h<20)));if(dm)A.lock=dm.a.id}
  if(dm){if(hpR<0.35){away(dm,9,'เลือดต่ำ ถอยจาก IceDemon');return}
   if(!CHM()&&Math.abs(dm.dy)<2.5&&(!meleeOk()||hpR<0.6)){const kd=6;if(dm.h<kd-1)away(dm,kd,'ตีแล้วถอย: รอสกิลประชิด (IceDemon)');else if(dm.h>kd+3)toward(dm,kd,'เข้าระยะยิง IceDemon');else orbit(dm,kd,'ยืนยิงห่าง IceDemon');return}
   // อยู่คนละระดับ (ทางลาด) → เดินตรงไม่ถึง ใช้นำทางเอง
   if(Math.abs(dm.dy)>=2.5){navTo(dm,'IceDemon ต่างระดับ '+dm.dy.toFixed(1)+'m → นำทาง');return}
   if(dm.h>apr(dm)+(CHM()?0.9:0.3))toward(dm,aprIn(dm),'ฆ่า IceDemon ('+dm.h.toFixed(1)+'m)');else orbit(dm,CHM()?1.4:apr(dm),'วนตี IceDemon');return}
  // ประตูครบแล้ว แต่ IceDemon อยู่คนละระดับ → เดินผ่านไอคอนประตูระดับเดียวกับมัน (ไอคอนพาขึ้นลงถูกชั้นเสมอ)
  if(gatesDone()){const d2=ms.find(m=>/IceDemon/i.test(m.n)&&reach(m));if(d2){navTo(d2,'IceDemon อยู่อีกระดับ → นำทางไปหา');return}}
  // ยังเหลือ IceDemon ระดับใกล้ๆ → ห้ามขึ้นไปประตูถัดไป ไปฆ่าก่อน
  {const d3=ms.find(m=>/IceDemon/i.test(m.n)&&reach(m)&&Math.abs(m.dy)<12&&m.h<30);if(d3){navTo(d3,'ฆ่า IceDemon ก่อนไปประตูต่อ');return}}
 }
 // บอส/เป้าทั่วไปของชั้น
 // ล็อกเป้าเดิมไว้จนตาย/หลุด กันสลับไปมาระหว่างเป้า 2 ตัว
 let boss=A.tl&&ms.find(m=>m.a.id===A.tl&&F.want(m,f)&&reach(m)&&m.d<32);if(!boss){boss=ms.find(m=>F.want(m,f)&&reach(m)&&m.d<32);A.tl=boss?boss.a.id:null}
 if(boss){
  if(hpR<0.35||(hpR<0.5&&potCd&&tonCd)){away(boss,9,'เลือดต่ำ ถอยจาก '+boss.n);return}
  if(!CHM()&&!/Tower|Crystal/i.test(boss.n)&&boss.mx>=3000&&(!meleeOk()||hpR<0.6||DANGER.test(boss.n))){const kd=DANGER.test(boss.n)?9:6;if(boss.h<kd-1)away(boss,kd,'ตีแล้วถอย: รอสกิลประชิด/เลือดน้อย ('+boss.n+')');else if(boss.h>kd+3)toward(boss,kd,'เข้าระยะยิง '+boss.n);else orbit(boss,kd,'ยืนยิงห่าง '+boss.n);return}
  if(boss.d>apr(boss)+(CHM()?(/Tower|Crystal/i.test(boss.n)?1.8:0.9):0.3))toward(boss,aprIn(boss),'เข้าหา '+boss.n+' ('+boss.d.toFixed(1)+'m)');else orbit(boss,CHM()?(/Tower|Crystal/i.test(boss.n)?3.2:1.4):apr(boss),'วนตี '+boss.n);return}
 // ชั้น 9: เส้นทางของเกมพาไปชนข้างทางลาด (ติดกำแพงประจำ) → ใช้นำทางเองของเรา (ห้ามก้าวขึ้นเกิน 0.35) / นำทางพลาดค่อยใช้ทางของเกม
 // ชั้น 9 จุดติดประจำ (ข้างทางลาดชั้นล่าง) → อ้อมลงใต้ไปตั้งหลักหน้าตีนทางลาดก่อน
 if(f===9&&Math.abs(p.y-18)<1&&Math.hypot(p.x+12.4,p.z+1.2)<2.5&&window.__stairStepTo&&!A.f9s){A.f9s=1;A.pauseUntil=now()+7000;asay('ชั้น 9: จุดติดประจำ → อ้อมไปตีนทางลาด');window.__stairStepTo(-12.3,-4.5,2500).then(()=>window.__stairStepTo(-13.8,-5.5,2000)).finally(()=>{A.pauseUntil=0;A.f9s=0});return}
 if(f===9){const ex=(G().place.map.meta.interactables||[]).find(i=>i.name==='ExitZone');if(ex&&Math.abs(p.y-ex.pos[1])<4&&Math.hypot(p.x-ex.pos[0],p.z-ex.pos[2])<10)return goExit('ชั้น 9: ถึงหน้าทางออก → เข้าประตู');if(ex&&window.__nav&&!(A.exitFail>now())){if(!window.__navS?.busy){asay('ชั้น 9: นำทางเองไปทางออก');window.__nav(ex.pos[0],ex.pos[1],ex.pos[2],'ชั้น 9 ไปทางออก').then(ok=>{if(!ok)A.exitFail=now()+4000;else A.exitFail=now()+8000})}return}return goExit('ชั้น 9: ไปทางออก')}
 if(f===2){const t=ms.find(m=>/FrostTower/i.test(m.n));if(t){goPt(t.x,t.z,'ไปทุบ FrostTower');return}}
 const ord=ORDER[f];
 // วางป้อม/หุ่นถังไว้ล่อก่อนเข้าประตู (Papa หันไปสนใจของที่วาง)
 if(!CHM()&&ord&&f!==3&&!F.busy()&&now()-(A.decoyAt||0)>5000&&ms.some(m=>DANGER.test(m.n)&&m.h<18)){const {bb}=mine(),mp=cb.mp;if(F.isReady('mol_autoGyroGun4')&&mp>=25){A.decoyAt=now();F.cast('mol_autoGyroGun4','วางป้อมล่อก่อนเข้าประตู');return}if(F.isReady('mol_barrelBot4')&&bb<2&&mp>=55){A.decoyAt=now();F.cast('mol_barrelBot4','วางหุ่นถังล่อก่อนเข้าประตู');return}}
 /* กิ้งก่า: ต้องมีอิมมูนก่อนเปิดประตูเสมอ — สกิลพร้อมกดสกิล / ติดคูลกิน Resilient · ยืนรอหน้าประตูได้ไม่เกิน 4 วิ */
 if(CHM()&&ord&&(f===7||f===8)){const h=HUD['ice-gates'],n=h?h.n:0;if(!h||n<h.of){const ic=ord[Math.min(n,ord.length-1)],gt=gates().find(x=>iconOfGate(f,x)===ic),st2=G().me.statuses||{};
  if(gt&&Math.abs(gt.pos[1]-p.y)<3&&Math.hypot(gt.pos[0]-p.x,gt.pos[2]-p.z)<7&&!st2.immunity&&now()>=(S.resUntil||0)){if(A.gateIc!==ic){A.gateIc=ic;A.gateHold=now()}
   if(now()-A.gateHold<4000){if(R('chm_immunity2')){if(!F.busy()&&now()-(S.immAt||0)>1500){S.immAt=now();F.cast('chm_immunity2','อิมมูนก่อนเปิดประตู '+ic)}}else if(now()-(S.immAt||0)>1500&&use('f_ton2','อิมมูนติดคูล → Resilient ก่อนเปิดประตู '+ic))S.tonAt=now();setMv([]);return asay('🛡️ รออิมมูนก่อนเปิดประตู '+ic)}}}}
 if(ord){const key=f===3?'crystal':'ice-gates';const h=HUD[key],n=h?h.n:0;if(!h||n<h.of){goIcon(ord[Math.min(n,ord.length-1)],'ไปประตู/จุด '+ord[Math.min(n,ord.length-1)]+' ('+n+'/'+(h?.of??ord.length)+')');return}}
 if(f===3){const t=ms.find(m=>/Penguin/i.test(m.n)&&m.same);if(t){goPt(t.x,t.z,'ไล่ฆ่าเพนกวิน');return}}
 const pend=Object.entries(HUD).filter(([k,h])=>h.n<h.of&&k!=='exit');
 if(pend.length){const p2=P3();if(now()-stillSince>800){const a=Math.random()*Math.PI*2;lastKey='';go('wait',()=>walkPt(p2.x+Math.cos(a)*3,p2.z+Math.sin(a)*3))}return asay('รอเป้า: '+pend.map(([k,h])=>k+' '+h.n+'/'+h.of).join(','))}
 goExit('ไปทางออก');
};

// ===================== ลูปหลัก =====================
const loops=[setInterval(()=>{if(F.dead)return;scan()},250),
 setInterval(()=>{if(F.dead)return;if(F.on&&!busy)try{fightTick()}catch(e){fsay('err '+e.message)}},200),
 setInterval(()=>{if(S.dead)return;if(S.on)try{potTick()}catch(e){}},300),
 setInterval(()=>{if(A.dead)return;if(A.on)try{walkTick()}catch(e){asay('err '+e.message)}else if(wAt){keyEv('keyup','KeyW','w',87);wAt=0}},250),
 // เข้าด่านรอบใหม่ → เปิดทุกอย่างให้เอง
 setInterval(()=>{const f=floor();if(f===1&&!A.on&&!A.dead&&A.restAt){A.on=true;F.on=true;S.on=true;A.restAt=0;try{document.title='TailsX'}catch(e){}}},1000)];
window.__shabuStop=()=>{for(const o of [S,F,A])o.dead=true;space(false);loops.forEach(clearInterval);document.getElementById('shabu-ui')?.remove();keyEv('keyup','KeyW','w',87)};

// ===================== UI =====================
(function ui(){
const css=`#shabu-ui{position:fixed;top:70px;right:12px;z-index:99999;width:250px;font:12px/1.35 system-ui,sans-serif;color:#eef3f8;background:rgba(18,24,34,.93);border:1px solid rgba(140,180,220,.35);border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.45);user-select:none}
#shabu-ui .hd{display:flex;align-items:center;gap:6px;padding:7px 10px;cursor:move;border-bottom:1px solid rgba(255,255,255,.08)}#shabu-ui .hd b{font-size:13px;flex:1}
#shabu-ui .fl{font-size:11px;color:#9fc3e8;background:rgba(80,140,200,.18);padding:1px 7px;border-radius:9px}#shabu-ui .tm{font-size:11px;color:#9ab}
#shabu-ui .hd button{background:none;border:0;color:#9ab;cursor:pointer;font-size:14px;padding:0 2px}
#shabu-ui .bd{padding:8px 10px;display:flex;flex-direction:column;gap:7px}
#shabu-ui .bar{height:6px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}#shabu-ui .bar i{display:block;height:100%;border-radius:3px;transition:width .3s}
#shabu-ui .row{display:flex;justify-content:space-between;color:#aab8c6;font-size:11px}
#shabu-ui .tg{display:flex;gap:5px}#shabu-ui .tg button{flex:1;border:1px solid rgba(255,255,255,.15);border-radius:8px;padding:5px 0;cursor:pointer;font:600 12px system-ui,sans-serif;background:rgba(255,255,255,.05);color:#8a98a6}
#shabu-ui .tg button.on{color:#fff;border-color:transparent}#shabu-ui .tg .p.on{background:#2f8f5b}#shabu-ui .tg .f.on{background:#b5533a}#shabu-ui .tg .w.on{background:#4f5fc4}
#shabu-ui .obj{font-size:11px;color:#d8e6f3;background:rgba(255,255,255,.05);border-radius:7px;padding:5px 7px}
#shabu-ui .log div{font-size:11px;color:#c3ced9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#shabu-ui .log span{display:inline-block;width:16px}
#shabu-ui .use{display:flex;flex-wrap:wrap;gap:4px}#shabu-ui .use span{font-size:10.5px;background:rgba(255,255,255,.07);border-radius:6px;padding:1px 6px;color:#b9c6d3}
#shabu-ui .warn{font-size:11px;color:#ffd27a;min-height:0}#shabu-ui.min .bd{display:none}`;
const el=document.createElement('div');el.id='shabu-ui';el.innerHTML=`<style>${css}</style>
<div class="hd"><b>🍲 ชาบูบอท</b><span class="tm"></span><span class="fl">-</span><button class="mn">–</button></div>
<div class="bd"><div><div class="row"><span>HP</span><span class="hpt">-</span></div><div class="bar"><i class="hp" style="background:#e0584f"></i></div></div>
<div><div class="row"><span>MP</span><span class="mpt">-</span></div><div class="bar"><i class="mp" style="background:#4f8fe0"></i></div></div>
<div class="tg"><button class="p">💊 ยา</button><button class="f">⚔️ สู้</button><button class="w">🚶 เดิน</button></div>
<div class="obj">-</div><div class="log"><div class="lw"></div><div class="lf"></div><div class="lp"></div></div><div class="use"></div><div class="cost" style="font-size:12px;font-weight:600;color:#ffd27a"></div><div class="warn"></div></div>`;
window.__txL().appendChild(el);const q=s=>el.querySelector(s);
q('.tg .p').onclick=e=>{e.stopPropagation();S.on=!S.on};q('.tg .f').onclick=e=>{e.stopPropagation();F.on=!F.on};
q('.tg .w').onclick=e=>{e.stopPropagation();A.on=!A.on;if(A.on){A.pauseUntil=0;A.restAt=0;F.on=true}};
q('.mn').onclick=e=>{e.stopPropagation();el.classList.toggle('min');q('.mn').textContent=el.classList.contains('min')?'+':'–';try{localStorage.setItem('shabu.ui.min',el.classList.contains('min')?'1':'0')}catch(x){}};
try{const pos=JSON.parse(localStorage.getItem('shabu.ui.pos')||'null');if(pos){el.style.left=Math.min(pos.l,innerWidth-260)+'px';el.style.top=Math.min(pos.t,innerHeight-60)+'px';el.style.right='auto'}if(localStorage.getItem('shabu.ui.min')==='1'){el.classList.add('min');q('.mn').textContent='+'}}catch(x){}
let drag=null;const hd=q('.hd');hd.addEventListener('pointerdown',e=>{if(e.target.tagName==='BUTTON')return;const r=el.getBoundingClientRect();drag={dx:e.clientX-r.left,dy:e.clientY-r.top};hd.setPointerCapture(e.pointerId)});
hd.addEventListener('pointermove',e=>{if(!drag)return;el.style.left=Math.max(0,Math.min(innerWidth-el.offsetWidth,e.clientX-drag.dx))+'px';el.style.top=Math.max(0,Math.min(innerHeight-40,e.clientY-drag.dy))+'px';el.style.right='auto'});
hd.addEventListener('pointerup',()=>{if(!drag)return;drag=null;const r=el.getBoundingClientRect();try{localStorage.setItem('shabu.ui.pos',JSON.stringify({l:r.left,t:r.top}))}catch(x){}});
for(const ev of ['pointerdown','mousedown','click','wheel','touchstart'])el.addEventListener(ev,e=>e.stopPropagation());
const PRICE={f_ton2:4000,f_ton1:3000,f_hpp5:800,f_mpp5:800,f_qhp1:70000};window.__shabuPrice=PRICE;
const NM={f_ton2:'Resilient',f_ton1:'Angel',f_hpp5:'HP5',f_mpp5:'MP5',f_qhp1:'Salve',d_snw1:'อาหาร',d_snw2:'แซนวิช',imm:'อิมมูน(สกิล)'};
const OB={exit:'ทางออก',tower:'FrostTower',crystal:'คริสตัล',penguin:'เพนกวิน','ice-gates':'ประตู',demon:'IceDemon',guardian:'กวาง','ice-god-entry':'ลานบอส'};
const last=o=>{const s=o.log.at(-1);return s?s.slice(9):'-'};let lastF=-1;
const mmss=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');
const runs=()=>{try{return JSON.parse(localStorage.getItem('shabu.runs')||'[]')}catch(x){return[]}};
const iv=setInterval(()=>{if(!document.body.contains(el)||A.dead)return clearInterval(iv);try{
 const g=G(),cb=g?.me?.combat,f=floor();
 // จับเวลาต่อตา: เข้าชั้น 1 = เริ่ม, หน้าเก็บของตอนจบด่าน = จบ
 /* เริ่ม/จบจับเวลาย้ายไปที่ตัวเก็บสถิติ (จบตอนหน้าเก็บของ) */
 
 if(f)lastF=f;
 q('.fl').textContent=f?('ชั้น '+f+'/10'):(g?.place?.kind==='mission'?'ในด่าน':'นอกด่าน');
 {const r=runs(),best=r.length?Math.min(...r.map(x=>x.ms)):0;q('.tm').textContent=A.runStart?('⏱ '+mmss((A.runEnd||now())-A.runStart)+(A.runEnd?' ✓':'')):'';q('.tm').title=r.length?('ตาล่าสุด: '+r.slice(-5).map(x=>mmss(x.ms)).join(', ')+' · ดีสุด '+mmss(best)):''}
 if(cb){q('.hp').style.width=Math.max(0,Math.min(100,cb.hp/cb.mhp*100))+'%';q('.hpt').textContent=cb.hp+' / '+cb.mhp;q('.mp').style.width=Math.max(0,Math.min(100,cb.mp/cb.mmp*100))+'%';q('.mpt').textContent=cb.mp+' / '+cb.mmp}
 q('.tg .p').classList.toggle('on',S.on);q('.tg .f').classList.toggle('on',F.on);q('.tg .w').classList.toggle('on',A.on);
 const parts=Object.entries(HUD).filter(([k])=>k!=='exit').map(([k,v])=>(OB[k]||k)+' '+v.n+'/'+v.of+(v.n>=v.of?' ✓':''));q('.obj').textContent='เป้า: '+(parts.join(' · ')||'-');
 q('.lw').innerHTML='<span>🚶</span>'+last(A);q('.lf').innerHTML='<span>⚔️</span>'+last(F);q('.lp').innerHTML='<span>💊</span>'+last(S);
 q('.use').innerHTML=Object.entries(S.uses).map(([k,v])=>`<span>${NM[k]||k} ${v}${PRICE[k]?' · '+(v*PRICE[k]).toLocaleString():''}</span>`).join('');
 {const tot=Object.entries(S.uses).reduce((a,[k,v])=>a+v*(PRICE[k]||0),0);const ns=tot-(S.uses.f_qhp1||0)*PRICE.f_qhp1;q('.cost').innerHTML='ค่ายาตานี้: '+tot.toLocaleString()+' Gil<br>ไม่นับ Salve: '+ns.toLocaleString()+' Gil'}
 if(!(window.__boss&&!window.__boss.dead&&[...g.actors.values()].some(a=>/IceGod/.test(a?.type||''))))q('.warn').textContent=A.restAt&&f===10?'✅ ถึงห้องพักแล้ว รอคนมาเล่น':(A.on&&now()<A.pauseUntil?'✋ มึงคุมอยู่ บอทหยุดเดินชั่วคราว':'');
}catch(x){}},400)})();
return 'ชาบูบอท v3 พร้อม';
})();
// ชาบู: แก้ติดบันได — ถ้าเดินไม่ขยับ 2.5 วิ ให้หาตีนบันไดในตาราง แล้วเดินอ้อมไปขึ้นทางตรง
(()=>{
const setInterval=(fn,ms)=>{const h=window.__hub,id=h.id++;h.t.set(id,{fn,every:ms,at:performance.now()+ms});return 'h'+id},setTimeout=(fn,ms)=>{const h=window.__hub,id=h.id++;h.t.set(id,{fn,at:performance.now()+(ms||0)});return 'h'+id};
if(window.__stairFix){if(typeof window.__stairFix==='string')window.__hub.t.delete(+window.__stairFix.slice(1));else window.clearInterval(window.__stairFix)}
const T=window.__12t,g=T.game,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const keyEv=(type,code,key,kc)=>{const e=new KeyboardEvent(type,{code,key,keyCode:kc,which:kc,bubbles:true,cancelable:true});document.dispatchEvent(e)};
const K={W:['KeyW','w',87],S:['KeyS','s',83],A:['KeyA','a',65],D:['KeyD','d',68]};
let held=new Set();
const setKeys=ks=>{for(const k of [...held])if(!ks.includes(k)){keyEv('keyup',...K[k]);held.delete(k)}for(const k of ks)if(!held.has(k)){keyEv('keydown',...K[k]);held.add(k)}};
const pos=()=>g.me.root.position;
// เดินด้วยปุ่มไปยัง x,z (คิดทิศจากกล้องใหม่ทุก 50ms) หยุดเมื่อถึง/เลยเป้า/หมดเวลา
const stepTo=async(tx,tz,maxMs)=>{const cam=T.camera,V=T.THREE.Vector3;const p0=pos();const d0=Math.hypot(tx-p0.x,tz-p0.z);maxMs=maxMs||Math.min(4000,400+d0/Math.max(2,g.me.runSpeed||4)*1600);let best=d0;const t0=Date.now();
 try{while(Date.now()-t0<maxMs){const p=pos(),dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(d<0.3||d>best+0.4)break;best=Math.min(best,d);
  const f=new V();cam.getWorldDirection(f);f.y=0;f.normalize();const fw=dx*f.x+dz*f.z,rt=dx*-f.z+dz*f.x;const ks=[];
  if(fw/d>0.38)ks.push('W');if(fw/d<-0.38)ks.push('S');if(rt/d>0.38)ks.push('D');if(rt/d<-0.38)ks.push('A');setKeys(ks);await sleep(50)}}
 finally{setKeys([])}};
// ความสูงของช่องในตาราง ที่ใกล้ระดับ y ที่สุด
const hAt=(x,z,y)=>{const gr=g.place?.map?.grid;if(!gr)return null;const i=Math.floor((x-gr.x0)/gr.cell),j=Math.floor((z-gr.z0)/gr.cell);if(i<0||j<0||i>=gr.w||j>=gr.h)return null;const k=j*gr.w+i,N=gr.w*gr.h,L=gr.lower?gr.lower.length/N:0;let best=null;const c=v=>{if(v==null||isNaN(v))return;if(best==null||Math.abs(v-y)<Math.abs(best-y))best=v};c(gr.data[k]);for(let l=0;l<L;l++)c(gr.lower[l*N+k]);return best};
// หาตีนบันได: ช่องระดับเดียวกับเรา ที่ถัดไปทางเดียวกันค่อยๆ สูงขึ้น 2 ช่องติด
const findFoot=(P)=>{const p=P||pos(),y=p.y,cs=g.place.map.grid.cell,D=[[1,0],[-1,0],[0,1],[0,-1]];let best=null;
 for(let dx=-7;dx<=7;dx+=cs)for(let dz=-7;dz<=7;dz+=cs){const x=p.x+dx,z=p.z+dz,dist=Math.hypot(dx,dz);if(dist<0.7||dist>7)continue;const h0=hAt(x,z,y);if(h0==null||Math.abs(h0-y)>0.15)continue;
  for(const [ux,uz] of D){let prev=h0,ok=true;for(let n=1;n<=6;n++){const h=hAt(x+n*ux*cs,z+n*uz*cs,prev+0.15);if(h==null||h-prev<-0.02||h-prev>0.35){ok=false;break}prev=h}
   if(!ok||prev-h0<0.7)continue;
   const sc=dist;if(!best||sc<best.sc)best={x,z,ux,uz,sc}}}
 return best};
const S={hist:[],busy:false,fixes:0,last:''};window.__stairS=S;
const say=t=>{S.last=new Date().toTimeString().slice(0,8)+' '+t;try{const A=window.__shabuA;A&&A.log&&A.log.push(S.last)}catch{}};
const enemyNear=()=>{const p=pos();for(const a of g.actors.values()){if(a===g.me||a.dead||a.kind==='player'||a.kind==='npc')continue;const q=a.root.position;if(Math.abs(q.y-p.y)<3&&Math.hypot(q.x-p.x,q.z-p.z)<7&&(a.hp??1)>0&&a.team!==g.me.team)return true}return false};
window.__stairFix=setInterval(async()=>{
 const A=window.__shabuA;if(!A||!A.on||A.dead||S.busy)return;if(Date.now()<(A.pauseUntil||0))return;
 const sc=g.place?.map?.meta?.scene||'';if(!/IceTower[2-9]$/.test(sc))return;
 const p=pos(),now=Date.now();S.hist.push([now,p.x,p.y,p.z]);while(S.hist.length&&now-S.hist[0][0]>2600)S.hist.shift();
 if(S.hist.length<3||now-S.hist[0][0]<2400)return;
 const o=S.hist[0];if(Math.hypot(p.x-o[1],p.z-o[3])>0.35||Math.abs(p.y-o[2])>0.3)return;
 if(enemyNear())return;
 const bm=g.me.bodyMove;if(!bm||!bm.to||bm.to[1]-p.y<0.25)return; // ติดจริง = เกมพยายามก้าวขึ้นที่สูงแต่ขึ้นไม่ได้
 S.busy=true;S.hist=[];
 try{const f=findFoot();A.pauseUntil=Date.now()+9000;
  if(f){say('ติดบันได → อ้อมไปตีนบันได');const cs=g.place.map.grid.cell;
   await stepTo(f.x-f.ux*1.2+cs/2,f.z-f.uz*1.2+cs/2);await stepTo(f.x+f.ux*2.5+cs/2,f.z+f.uz*2.5+cs/2,1800)}
  else{say('ติดอยู่ → ถอยออกมา');const a=Math.random()*Math.PI*2;await stepTo(p.x+Math.cos(a)*2,p.z+Math.sin(a)*2,1200)}
  S.fixes++}catch(e){say('stair err '+e.message)}finally{A.pauseUntil=Date.now()+300;S.busy=false}
},250);
window.__stairStepTo=stepTo;window.__stairFoot=findFoot;
})();
// ชาบู: นำทางเอง (A* บนตารางพื้นของเกม หลายชั้น) — ใช้ตอนไอคอนประตูหายไปแล้ว ต้องเดินขึ้น/ลงหาเป้าคนละระดับ
(()=>{
const hub=window.__hub,T=window.__12t,g=T.game;
const hs=ms=>new Promise(r=>hub.t.set(hub.id++,{fn:r,at:performance.now()+ms}));
const keyEv=(type,code,key,kc)=>document.dispatchEvent(new KeyboardEvent(type,{code,key,keyCode:kc,which:kc,bubbles:true,cancelable:true}));
const K={W:['KeyW','w',87],S:['KeyS','s',83],A:['KeyA','a',65],D:['KeyD','d',68]};
let held=new Set();const setKeys=ks=>{for(const k of [...held])if(!ks.includes(k)){keyEv('keyup',...K[k]);held.delete(k)}for(const k of ks)if(!held.has(k)){keyEv('keydown',...K[k]);held.add(k)}};
const pos=()=>g.me.root.position;
// ช่อง → รายการความสูงทุกชั้นของช่องนั้น
const layers=k=>{const gr=g.place.map.grid,N=gr.w*gr.h,L=gr.lower?gr.lower.length/N:0,out=[];const v0=gr.data[k];if(v0!=null&&!isNaN(v0))out.push(v0);for(let l=0;l<L;l++){const v=gr.lower[l*N+k];if(v!=null&&!isNaN(v)&&!out.some(u=>Math.abs(u-v)<0.05))out.push(v)}return out};
const cellOf=(x,z)=>{const gr=g.place.map.grid;return [Math.floor((x-gr.x0)/gr.cell),Math.floor((z-gr.z0)/gr.cell)]};
const center=(i,j)=>{const gr=g.place.map.grid;return [gr.x0+(i+0.5)*gr.cell,gr.z0+(j+0.5)*gr.cell]};
const nearestNode=(x,y,z,rad=3)=>{const gr=g.place.map.grid,[ci,cj]=cellOf(x,z);let best=null;for(let di=-rad;di<=rad;di++)for(let dj=-rad;dj<=rad;dj++){const i=ci+di,j=cj+dj;if(i<0||j<0||i>=gr.w||j>=gr.h)continue;const hs=layers(j*gr.w+i);for(const h of hs){const sc=Math.abs(h-y)*3+Math.hypot(di,dj)*gr.cell;if(Math.abs(h-y)<1.2&&(!best||sc<best.sc))best={i,j,h,sc}}}return best};
// A*: ก้าวขึ้นได้ไม่เกิน 0.35 ลงได้ไม่เกิน 0.6 ต่อช่อง (กันเกาะขอบ/ตกชั้น)
const astar=(s,t,maxN=60000)=>{const gr=g.place.map.grid,W=gr.w,H=gr.h;const key=(i,j,h)=>i+','+j+','+Math.round(h*10);
 const open=[],gS=new Map(),from=new Map();const hf=(i,j,h)=>Math.hypot(i-t.i,j-t.j)*gr.cell+Math.abs(h-t.h)*0.5;
 const push=(n)=>{open.push(n);let c=open.length-1;while(c>0){const p=(c-1)>>1;if(open[p].f<=open[c].f)break;[open[p],open[c]]=[open[c],open[p]];c=p}};
 const pop=()=>{const top=open[0],last=open.pop();if(open.length){open[0]=last;let c=0;for(;;){const l=2*c+1,r=l+1;let m=c;if(l<open.length&&open[l].f<open[m].f)m=l;if(r<open.length&&open[r].f<open[m].f)m=r;if(m===c)break;[open[m],open[c]]=[open[c],open[m]];c=m}}return top};
 const sk=key(s.i,s.j,s.h);gS.set(sk,0);push({i:s.i,j:s.j,h:s.h,f:hf(s.i,s.j,s.h),k:sk});let n=0;
 const D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 while(open.length&&n++<maxN){const c=pop();if(c.i===t.i&&c.j===t.j&&Math.abs(c.h-t.h)<0.3){const path=[];let k=c.k;while(k){const [i,j,h]=k.split(',').map(Number);path.push({i,j,h:h/10});k=from.get(k)}return path.reverse()}
  const gc=gS.get(c.k);for(const [di,dj] of D){const i=c.i+di,j=c.j+dj;if(i<0||j<0||i>=W||j>=H)continue;
   if(di&&dj){const a=layers(c.j*W+i),b=layers(j*W+c.i);if(!a.some(h=>Math.abs(h-c.h)<0.6)||!b.some(h=>Math.abs(h-c.h)<0.6))continue}
   if(BL().has(i+','+j))continue;for(const h of layers(j*W+i)){const dh=h-c.h;if(dh>0.35||dh<-0.6)continue;const nk=key(i,j,h),ng=gc+Math.hypot(di,dj)*gr.cell+(Math.abs(dh)>0.3?0.3:0);if(ng<(gS.get(nk)??1e9)){gS.set(nk,ng);from.set(nk,c.k);push({i,j,h,f:ng+hf(i,j,h),k:nk})}}}}
 return null};
// เดินตามทางด้วยปุ่ม (ทิศคิดจากกล้องทุกเฟรม)
const steer=async(tx,tz,maxMs)=>{const t0=performance.now();let best=1e9,bestAt=t0;try{while(performance.now()-t0<maxMs){const p=pos(),dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(d<0.45)return true;if(d>best+0.8)return false;if(d<best-0.08){best=d;bestAt=performance.now()}if(performance.now()-bestAt>(slowed()?3000:1500))return 'stuck';
 const f=new T.THREE.Vector3();T.camera.getWorldDirection(f);f.y=0;f.normalize();const fw=dx*f.x+dz*f.z,rt=dx*-f.z+dz*f.x,ks=[];if(fw/d>0.38)ks.push('W');if(fw/d<-0.38)ks.push('S');if(rt/d>0.38)ks.push('D');if(rt/d<-0.38)ks.push('A');setKeys(ks);await hs(30)}}finally{setKeys([])}return false};
const slowed=()=>{const s=g.me.statuses||{};return !!(s.ice||s.frost||s.snowMan||s.snowBall||s.heavy||s.sticky)}; // โดนสโลว์ = เดินช้า ให้เวลามากขึ้นก่อนถือว่าติด
const N={busy:false,last:'',runs:0,blocked:new Map()};window.__navS=N;
// ช่องที่เคยเดินติด จำไว้ข้ามตา (localStorage)
try{const o=JSON.parse(localStorage.getItem('shabu.navblock')||'{}');for(const k in o)N.blocked.set(k,new Set(o[k]))}catch(e){}
const saveBL=()=>{try{const o={};for(const [k,v] of N.blocked)o[k]=[...v];localStorage.setItem('shabu.navblock',JSON.stringify(o))}catch(e){}};
const BL=()=>{const sc=g.place.map.meta.scene;if(!N.blocked.has(sc))N.blocked.set(sc,new Set());return N.blocked.get(sc)};
window.__nav=async(x,y,z,why)=>{if(N.busy)return false;N.busy=true;N.runs++;const A=window.__shabuA;try{
 let tries=0,bestD=1e9;
 for(let attempt=0;attempt<14&&tries<5;attempt++){const p=pos();const dNow=Math.hypot(x-p.x,z-p.z)+Math.abs(y-p.y);if(dNow<bestD-1){bestD=dNow;tries=0}else tries++; // ยังเข้าใกล้ได้ → ไม่นับว่าล้ม
 const s=nearestNode(p.x,p.y,p.z),t=nearestNode(x,y,z,4);if(!s||!t){N.last='หาช่องไม่เจอ';return false}
  const path=astar(s,t);if(!path){N.last='ไม่มีทาง';return false}
  // ย่อทาง: เก็บจุดทุก ~1.5m หรือจุดที่เปลี่ยนความสูง/ทิศ
  const wp=[];let lastW=null;for(let n=0;n<path.length;n++){const c=path[n],[cx,cz]=center(c.i,c.j);if(!lastW||n===path.length-1||Math.hypot(cx-lastW[0],cz-lastW[1])>=1.5){wp.push([cx,c.h,cz]);lastW=[cx,cz]}}
  N.last=(why||'นำทาง')+' '+wp.length+' จุด';N.wp=wp;if(A)A.log.push(new Date().toTimeString().slice(0,8)+' 🧭 '+N.last);
  let ok=true;for(const [wx,wy,wz] of wp){if(A)A.pauseUntil=Date.now()+4000;const r=await steer(wx,wz,6000);const p2=pos();if(r==='stuck'){/* ติดส่วนใหญ่เพราะมอนบล็อกตัว ไม่ใช่กำแพง → แค่วางทางใหม่ ไม่กันช่อง */N.stuck=(N.stuck||0)+1;if(A)A.log.push(new Date().toTimeString().slice(0,8)+' 🧭 ติด → วางทางใหม่');ok=false;break}if(!r||Math.abs(p2.y-wy)>1.2){ok=false;N.fail=[wx,wy,wz,p2.x,p2.y,p2.z];break}}
  if(ok)return true}
 return false}finally{N.busy=false;if(A)A.pauseUntil=Date.now()+200}};
})();
// ===================== บอสชาบู: IceGod Venero (ห้องบอสหลังชั้น 10) =====================
// เฟส 1: ตีเสา 6 ต้นให้แตก (อัญเชิญเทพไฟ) — ยืนไกลบอส วางป้อมเยอะๆ หลบสกิล
// เฟส 2: เทพไฟออกมาแล้ว — ถอยไกลบอส วางป้อมช่วย หลบสกิลระยะไกล ไม่ตายพอ
(function(){
if(window.__boss){const o=window.__boss;o.dead=true;for(const k of ['iv','ui','ent'])if(o[k])window.__hub.t.delete(o[k])}
const T=window.__12t,G=()=>T.game,send=m=>T.net.send(m),H=T.netHandlers,hub=window.__hub;
const now=()=>Date.now(),F=()=>window.__shabuF;
const B={on:true,dead:false,log:[],acts:[],phase:0,pauseUntil:0,moveAt:0,uses:{},cd:{potion:0,tonic:0},lockAt:0,lockTries:0};window.__boss=B;
const say=s=>{if(B.log.at(-1)?.slice(9)===s)return;B.log.push(new Date().toTimeString().slice(0,8)+' '+s);if(B.log.length>200)B.log.shift()};
const me=()=>G().me,pos=()=>me()?.root?.position;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const acts=()=>[...G().actors.values()].filter(a=>a&&a.root?.position&&!(a.hp<=0));
const boss=()=>acts().find(a=>/IceGod/i.test(a.type||a.name||''));
const fire=()=>acts().find(a=>/FireGod/i.test(a.type||a.name||'')&&!/npc/i.test(a.type||''));
const PIL=/Tower|Crystal|Pillar|Totem|Obelisk|Statue|Seal|Altar/i;
const pillars=()=>acts().filter(a=>a.kind==='monster'&&!/IceGod/i.test(a.type||'')&&PIL.test((a.type||'')+' '+(a.name||''))&&a.ownerId!==me()?.id);
const inBoss=()=>!!boss()||/IceGod/i.test(G().place?.map?.meta?.scene||'');
const step=(x,z,ms)=>{if(window.__stairStepTo)return window.__stairStepTo(x,z,ms||1500);return Promise.resolve()};
const away=(from,d,why)=>{if(now()<(B.rootUntil||0))return false;const p=pos();let dx=p.x-from.x,dz=p.z-from.z,l=Math.hypot(dx,dz);/* จุดตกอยู่ใต้ตัวพอดี (0m) เดิมคำนวณทิศได้ 0 = ไม่ขยับเลย → ก้าวข้าง ตั้งฉากกับแนวบอส สลับซ้าย/ขวา */if(l<0.6){const b=boss();B.sd=-(B.sd||-1);if(b){const bx=p.x-b.root.position.x,bz=p.z-b.root.position.z;dx=-bz*B.sd;dz=bx*B.sd}else{dx=B.sd;dz=0}l=Math.hypot(dx,dz)}l=l||1;dx/=l;dz/=l;
 // หาทางถอยที่เดินได้: ลองตรงข้ามบอสก่อน แล้วค่อยเอียงซ้าย/ขวา
 for(const a of [0,0.6,-0.6,1.2,-1.2,1.8,-1.8]){const c=Math.cos(a),s=Math.sin(a),ux=dx*c-dz*s,uz=dx*s+dz*c,tx=p.x+ux*d,tz=p.z+uz*d;if(walkable(tx,tz,p.y)){B.moveAt=now();say(why);step(tx,tz,Math.min(3000,d*450));const p0=[p.x,p.z];setTimeout(()=>{try{const q=pos();if(q&&Math.hypot(q.x-p0[0],q.z-p0[1])<0.3)unroot('สั่งหลบแล้วขยับไม่ได้ (โดนล็อคขา)')}catch(e){}},650);return true}}
 return false};
const walkable=(x,z,y)=>{const gr=G().place?.map?.grid;if(!gr)return true;const i=Math.floor((x-gr.x0)/gr.cell),j=Math.floor((z-gr.z0)/gr.cell);if(i<0||j<0||i>=gr.w||j>=gr.h)return false;const k=j*gr.w+i,N=gr.w*gr.h,L=gr.lower?gr.lower.length/N:0;const vs=[gr.data[k]];for(let l=0;l<L;l++)vs.push(gr.lower[l*N+k]);return vs.some(v=>v!=null&&!isNaN(v)&&Math.abs(v-y)<1.2)};
const toward=(t,keep,why)=>{const p=pos(),d=dist(p,t);if(d<=keep+0.8)return false;const k=(d-keep)/d;B.moveAt=now();say(why);step(p.x+(t.x-p.x)*k,p.z+(t.z-p.z)*k,Math.min(3000,(d-keep)*450));return true};
// ล็อคเป้าที่ต้องการ (กด Space วนเป้าแบบผู้เล่น)
const keyEv=(type,code,key,kc)=>document.dispatchEvent(new KeyboardEvent(type,{code,key,keyCode:kc,which:kc,bubbles:true,cancelable:true}));
const lockOn=a=>{const cur=G().target,cid=cur?.id??cur;if(cid===a.id){B.lockTries=0;return true}if(now()-B.lockAt>330&&B.lockTries<10){B.lockAt=now();B.lockTries++;keyEv('keydown','Space',' ',32);setTimeout(()=>keyEv('keyup','Space',' ',32),60)}if(B.lockTries>=10&&now()-B.lockAt>4000)B.lockTries=0;return false};
// ---- ยา ----
const slotOf=id=>{const b=G().char.bag||[];for(let i=0;i<b.length;i++)if(b[i]&&b[i].id===id&&!b[i].locked)return i;return -1};
const GRP={f_hpp5:'potion',f_mpp5:'potion',f_ton1:'tonic',f_ton2:'tonic'},GCD={potion:150,tonic:12};
const CDG=()=>window.__shabuCDG||B.cd;
let lastUse=0,resUntil=0;
const use=(id,why)=>{const s=slotOf(id),gr=GRP[id],cd=CDG();if(s<0||(gr&&now()<(cd[gr]||0)))return false;if(id==='f_ton2'&&now()<resUntil)return false;send({t:'use',slot:s,target:null});lastUse=now();if(gr)cd[gr]=now()+GCD[gr]*1000;if(id==='f_ton2')resUntil=now()+30000;B.uses[id]=(B.uses[id]||0)+1;say('💊 '+id+' ← '+why);return true};
/* โดนล็อคขาในห้องบอส (กิ้งก่า): อิมมูนพร้อมกดสกิล ไม่พร้อมกิน Resilient */
const unroot=why=>{if(me().cls!=='chameleon'||now()<(B.rootUntil||0))return;B.rootUntil=now()+7000;B.pauseUntil=0;const st=me().statuses||{};(window.__rootSeen||(window.__rootSeen={}))['st:'+Object.keys(st).filter(k=>st[k]).join(',')]=1;say('🧊 '+why+' → ยืนยิงทำลายน้ำแข็ง (ยา/อิมมูนกันไม่ได้)')};
const potTick=()=>{const cb=me()?.combat;if(!cb||!(cb.hp>0))return;const r=cb.hp/cb.mhp,st=me().statuses||{},W=G().world.status||{},cd=CDG();
 const hard=Object.keys(st).some(k=>st[k]&&(W[k]?.lock||/^(snowMan|petrify|paralysis|sleep|coma)$/.test(k)));
 // Salve = ทางสุดท้าย (HP5 กับ Angel ติดคูลทั้งคู่)
 if(r<0.25&&now()<(cd.potion||0)&&now()<(cd.tonic||0)){const s=slotOf('f_qhp1');if(s>=0&&now()-lastUse>400){send({t:'use',slot:s,target:null});lastUse=now();B.uses.f_qhp1=(B.uses.f_qhp1||0)+1}}
 if(now()-lastUse<700)return;
 if(hard&&!st.immunity&&use('f_ton2','โดนล็อค ('+Object.keys(st).join(',')+')'))return;
 if(r<0.55&&use('f_hpp5','เลือด '+cb.hp))return;
 if(r<0.40&&use('f_ton1','เลือด '+cb.hp))return;
 if(cb.mp/cb.mmp<0.25&&r>=0.5&&use('f_mpp5','MP '+cb.mp))return};
// ---- หลบสกิลบอส: ทุกท่าที่เล็งเรา หรือจุดตกอยู่ใกล้เรา → ก้าวออก (และจดชื่อท่าไว้เรียนรู้) ----
const AVOID={}; // ชื่อท่า → ระยะที่ต้องหลบ (เรียนจากที่โดน)
window.__bossOnAct=m=>{try{if(!B.on||B.dead)return;const a=G().actors.get(m.id);if(!a||!/IceGod/i.test(a.type||a.name||''))return;const p=pos();if(!p)return;
 const q=a.root.position,s0=m.start||{},hp0=me().combat?.hp;let ip=null;if(Array.isArray(s0.pos)&&Array.isArray(s0.dir))ip={x:s0.pos[0]+s0.dir[0],z:s0.pos[2]+s0.dir[2]};
 const rec={t:new Date().toTimeString().slice(0,8),a:m.a,dBoss:+dist(p,q).toFixed(1),tgtMe:s0.tid===me().id,dImpact:ip?+dist(p,ip).toFixed(1):null,ph:B.phase};B.acts.push(rec);if(B.acts.length>300)B.acts.shift();
 setTimeout(()=>{const hp1=me()?.combat?.hp;rec.dmg=hp0-hp1;if(rec.dmg>me().combat.mhp*0.08)AVOID[m.a]=Math.max(AVOID[m.a]||0,rec.dBoss+4)},1600);
 /* กิ้งก่าเฟส 2: หลบเฉพาะท่าที่เล็งเราหรือจุดตกใกล้ตัว <4m ที่เหลือยืนยิงช่วยเทพไฟ */const danger=(me().cls==="chameleon")?(rec.tgtMe||ip&&rec.dImpact<4):rec.tgtMe||(ip&&rec.dImpact<5)||(AVOID[m.a]&&rec.dBoss<AVOID[m.a])||rec.dBoss<7;
 if(!danger)return;
 B.pauseUntil=now()+1400;
 if(window.__shabuBunk&&window.__shabuBunk('IceGod',m.a,1600))return; // 🛡️ Bunker ก่อน ติดคูลค่อยหลบ
 if(ip&&rec.dImpact<5)away(ip,6,'⚠️ หลบ '+m.a+' (จุดตก '+rec.dImpact+'m)');else away(q,7,'⚠️ หลบ '+m.a+' (บอส '+rec.dBoss+'m)')}catch(e){}};
if(!H.__bossAct){H.__bossAct=1;const o=H.act;H.act=function(m){try{window.__bossOnAct&&window.__bossOnAct(m)}catch(e){}return o.apply(this,arguments)}}
// ---- สกิล (ใช้ตัวกดสกิลของบอทชาบู) ----
const R=c=>F()?.isReady?.(c);
let lastCast=0;
const cast=(c,why)=>{const b=boss(),p=pos();if(b&&p&&dist(p,b.root.position)<10&&!/autoGyroGun|barrelBot4|synchroMole|reload|replenishment|divineChannel/.test(c))return false; // บอสใกล้: ห้ามท่าร่ายนาน แต่ป้อม/หุ่นถัง/เขียว วางได้ตลอด
 if(!F()||F().busy()||now()-lastCast<1200)return false;lastCast=now();F().cast(c,why);return true};
const mine=()=>{const id=me()?.id;let gy=0,bb=0;for(const a of acts())if(a.ownerId===id){if(/Gyro|Gun/i.test(a.type||''))gy++;else if(/Barrel/i.test(a.type||''))bb++}return{gy,bb}};
const fightTick=(tgt,b)=>{const cb=me().combat,mp=cb.mp,p=pos(),{gy,bb}=mine();
 if(cb.hp/cb.mhp<0.40&&R('sup_replenishment'))return cast('sup_replenishment','เลือดต่ำ');
 if(cb.hp/cb.mhp<0.55&&now()<(CDG().potion||0)&&R('sup_divineChannel'))return cast('sup_divineChannel','เลือดต่ำ HP5 ติดคูล');
 // ป้อม: ต้องอยู่ในระยะยิง 24m ของเป้า
 if(R('mol_autoGyroGun4')&&mp>=25&&!acts().some(a=>a.ownerId===me().id&&/Gyro/i.test(a.type||'')&&dist(a.root.position,p)<6.5))return cast('mol_autoGyroGun4','วางป้อม ('+gy+')');
 if(R('mol_barrelBot4')&&bb<2&&mp>=55)return cast('mol_barrelBot4','หุ่นถัง');
 if(gy>=2&&R('mol_synchroMole2')&&mp>=25){F().needReload=true;F().synAt=now();return cast('mol_synchroMole2','เขียว ป้อม'+gy)}
 if(F().needReload&&!R('mol_synchroMole2')&&R('mol_reload2')&&mp>=40){F().needReload=false;return cast('mol_reload2','Reload')}
 if(!tgt)return;const d=dist(p,tgt.root.position);
 if(d<=22&&bb>0&&R('mol_barrelCannon5')&&lockOn(tgt))return cast('mol_barrelCannon5','ปืนใหญ่หุ่นถัง');
 if(d<=20&&R('mol_mortarShot2')&&cb.sp>=15&&lockOn(tgt))return cast('mol_mortarShot2','Mortar');
 // ตีเสาประชิดได้เฉพาะตอนบอสอยู่ไกล (>16m)
 if(tgt!==b&&d<=(me().radius||0.3)+(tgt.radius||0.5)+0.6&&(!b||dist(p,b.root.position)>9)&&lockOn(tgt)){
  if(R('mol_megaDrill5'))return cast('mol_megaDrill5','สว่านเสา');if(R('mol_megaHammer2'))return cast('mol_megaHammer2','ค้อนเสา');if(R('mol_megaPunch2'))return cast('mol_megaPunch2','หมัดเสา')}};
const skipTalk=()=>{const s=[...document.querySelectorAll('button.talk-skip, button.talk-next')].find(b=>b.offsetParent&&!b.classList.contains('voted'));if(s){const r=s.getBoundingClientRect(),o={bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2,pointerId:1,pointerType:'mouse',button:0};for(const t of['pointerdown','mousedown','pointerup','mouseup','click'])s.dispatchEvent(new(t.startsWith('pointer')?PointerEvent:MouseEvent)(t,o));return true}return false};
const tick=()=>{if(B.dead||!B.on)return;const g=G();if(!g?.me)return;if(/IceTower10$/.test(g.place?.map?.meta?.scene||'')&&skipTalk())return say('ข้ามบทพูด');if(!inBoss())return;const cb=me().combat;if(!cb||!(cb.hp>0))return;
 // ปิดบอทเดินของชาบู (มันหยุดที่ชั้น 10 อยู่แล้ว) — กันแย่งกันคุม
 if(window.__shabuA){window.__shabuA.on=false}if(F())F().on=false;
 potTick();
 if(now()<(window.__shabuHold||0))return; // กำลัง Bunker: ยืนนิ่ง
 const b=boss(),fg=fire(),p=pos(),pl=pillars();B.phase=fg?2:1;
 if(g.mState==='allhold')return;
 /* กิ้งก่าเฟส 2: ยิงถึงแค่ ~14m → ไม่ถอยไป 17m */const KEEP=B.phase===1?(me().cls==="chameleon"?6:9):(me().cls==="chameleon"?8:17); /* กิ้งก่าเฟส 1: ไม่หนีบอส โฟกัสตีเสา หลบแค่ท่า */ // ระยะห่างบอสที่ปลอดภัย
 if(now()<B.pauseUntil)return fightTick(B.phase===1?(pl[0]||b):b,b);
 // ตุ่นเน้นป้อม: คูลเสร็จวางเลย ไม่ว่ากำลังทำอะไร
 {const mp=me().combat.mp,{bb}=mine();if(R('mol_autoGyroGun4')&&mp>=25&&!acts().some(a=>a.ownerId===me().id&&/Gyro/i.test(a.type||'')&&dist(a.root.position,p)<6.5)&&cast('mol_autoGyroGun4','วางป้อม (คูลเสร็จ)'))return;if(R('mol_barrelBot4')&&bb<2&&mp>=55&&cast('mol_barrelBot4','หุ่นถัง (คูลเสร็จ)'))return}
 if(b&&dist(p,b.root.position)<KEEP){away(b.root.position,KEEP-dist(p,b.root.position)+4,'ถอยห่างบอส ('+dist(p,b.root.position).toFixed(1)+'m)');B.pauseUntil=now()+900;return}
 let tgt=null;
 if(B.phase===1&&pl.length){// เสาที่อยู่ไกลบอสที่สุดก่อน (ปลอดภัย)
  tgt=(B.tgt&&pl.includes(B.tgt))?B.tgt:(B.tgt=pl.map(a=>({a,s:-(a.hp/4000)*12-dist(a.root.position,p)*0.4+Math.min(b?dist(a.root.position,b.root.position):20,20)*0.6})).sort((x,y)=>y.s-x.s)[0].a); // ล็อคเสาเดียวจนแตก: เลือดน้อย+ใกล้+ห่างบอส
  const d=dist(p,tgt.root.position),bd=b?dist(tgt.root.position,b.root.position):99;
  // ป้อมพร้อมแต่ตรงนี้วางไม่ได้ (ชิดป้อมเดิม) → เดินไปจุดว่างรอบเสาเป้า 5–9m (ห่างบอส ≥9m) ป้อมเยอะ = ดูดเป้าบอส + ยิงเสา
  if(R('mol_autoGyroGun4')&&me().combat.mp>=25&&now()-B.moveAt>1200){const id=me().id,tw=acts().filter(a=>a.ownerId===id&&/Gyro/i.test(a.type||''));if(tw.some(a=>dist(a.root.position,p)<6.5)){const cp=tgt.root.position;let best=null;for(const r of [5,7,9])for(let k=0;k<12;k++){const an=k*Math.PI/6,tx=cp.x+Math.cos(an)*r,tz=cp.z+Math.sin(an)*r;if(!walkable(tx,tz,p.y)||tw.some(a=>Math.hypot(a.root.position.x-tx,a.root.position.z-tz)<6.5))continue;if(b&&Math.hypot(b.root.position.x-tx,b.root.position.z-tz)<9)continue;const sc=Math.hypot(tx-p.x,tz-p.z);if(!best||sc<best.sc)best={tx,tz,sc}}if(best){B.moveAt=now();say('เดินหาที่วางป้อมใหม่รอบเสา ('+best.sc.toFixed(0)+'m)');step(best.tx,best.tz,Math.min(3000,best.sc*400+300));return}}}
  // บอสไกลเสา → เข้าไปตีประชิด / บอสใกล้เสา → ยืน 14m วางป้อมยิงแทน
  const want=bd>9?(me().radius||0.3)+(tgt.radius||0.5)+0.2:7;
  if(now()-B.moveAt>900&&toward(tgt.root.position,want,'ไปเสา '+(tgt.name||tgt.type)+' ('+d.toFixed(1)+'m · บอสห่างเสา '+bd.toFixed(0)+'m) เหลือ '+pl.length+' ต้น'))return}
 else if(b){tgt=b;const d=dist(p,b.root.position);
  if(d>22&&now()-B.moveAt>900){toward(b.root.position,19,'เฟส 2: เข้าระยะป้อม (บอส '+d.toFixed(0)+'m)');return}
  // ป้อมพร้อมแต่ตรงนี้วางไม่ได้ (ชิดป้อมเดิม <6m) → เดินวนรอบบอสที่ 19m หาจุดว่าง
  if(R('mol_autoGyroGun4')&&me().combat.mp>=25&&now()-B.moveAt>1200){const id=me().id,tw=acts().filter(a=>a.ownerId===id&&/Gyro/i.test(a.type||''));if(tw.some(a=>dist(a.root.position,p)<6.5)){const bp=b.root.position,ang=Math.atan2(p.z-bp.z,p.x-bp.x);for(const da of [0.45,-0.45,0.8,-0.8,1.2,-1.2,1.7,-1.7]){const tx=bp.x+Math.cos(ang+da)*19,tz=bp.z+Math.sin(ang+da)*19;if(walkable(tx,tz,p.y)&&!tw.some(a=>Math.hypot(a.root.position.x-tx,a.root.position.z-tz)<6.5)){B.moveAt=now();say('เดินหาที่วางป้อมใหม่ (ห่างบอส 19m)');step(tx,tz,2500);return}}}}
  if(now()-B.moveAt>2500&&d>=KEEP){say('เฟส 2: ยืนไกลบอส '+d.toFixed(0)+'m ให้เทพไฟสู้')}}
 fightTick(tgt,b)};
// เข้าห้องบอสเอง: ถึงห้องพักชั้น 10 แล้ว 3 วิ → เดินเข้า EnterZone (ลองได้ 3 ครั้งต่อตา)
B.autoEnter=true;B.enterTry=0;
B.ent=hub.id++;hub.t.set(B.ent,{every:1000,at:performance.now()+1000,fn:()=>{try{if(B.dead||!B.autoEnter||inBoss())return;const sc=G().place?.map?.meta?.scene||'';if(!/IceTower10$/.test(sc)){B.enterTry=0;return}if((window.__shabuHUD||{})['ice-god-entry']?.n>=1)return;const A=window.__shabuA;if(!A?.restAt||now()-A.restAt<3000||window.__navS?.busy||B.enterTry>=3||now()-(B.enterAt||0)<15000)return;B.enterTry++;B.enterAt=now();B.enter()}catch(e){}}});
B.iv=hub.id++;hub.t.set(B.iv,{every:250,at:performance.now()+250,fn:()=>{try{tick()}catch(e){say('err '+e.message)}}});
// ปุ่มบนหน้าต่างชาบู: แสดงสถานะบอส
B.ui=hub.id++;hub.t.set(B.ui,{every:500,at:performance.now()+500,fn:()=>{try{if(!inBoss())return;const el=document.querySelector('#shabu-ui .warn');if(el){const b=boss();el.textContent='👑 บอส เฟส '+B.phase+(b?' · Venero '+Math.round(b.hp/1000)+'k':'')+' · เสา '+pillars().length+' · '+(B.log.at(-1)||'').slice(9)}}catch(e){}}});
// เข้าห้องบอส: เดินไป EnterZone ที่ชั้น 10
B.enter=async()=>{const ez=(G().place.map.meta.interactables||[]).find(i=>i.name==='EnterZone');if(!ez)return 'ไม่เจอทางเข้า';say('เดินเข้าห้องบอส');if(window.__nav)return window.__nav(ez.pos[0],ez.pos[1],ez.pos[2],'เข้าห้องบอส')};
say('บอทบอสพร้อม');
})();
// ===================== เก็บของหลังจบด่านชาบู: เขากวาง + อาวุธ/สูตร/หมวก/มาวท์ทุกเผ่า =====================
(function(){
if(window.__shabuLoot){window.__shabuLoot.dead=true;window.__hub.t.delete(window.__shabuLoot.iv)}
const T=window.__12t,G=()=>T.game,hub=window.__hub,now=()=>Date.now();
// เรียงตามความสำคัญ: เขากวางก่อน → อาวุธ Frozen/พิเศษ → หมวก/มาวท์/สัตว์เลี้ยง → อาวุธ Golden → สูตร
const PRI=[/^m_bro[78]$|^t_fem15$/,/^w_[a-z]{3}56$|^w_rab(68|80)$/,/^c_all56$|^o_dun3$|^p_s(im|pg)1$/,/^w_[a-z]{3}49$/,/^r_[a-z]{3}7$/];
const rank=id=>{const i=PRI.findIndex(r=>r.test(id));return i<0?99:i};
const L={dead:false,end:null,log:[]};window.__shabuLoot=L;
const say=s=>{const t=new Date().toTimeString().slice(0,8)+' '+s;L.log.push(t);if(L.log.length>60)L.log.shift();const A=window.__shabuA;if(A?.log)A.log.push(t)};
const vis=e=>e&&e.isConnected&&e.offsetParent!==null&&!e.disabled;
const press=el=>{const r=el.getBoundingClientRect(),o={bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2,pointerId:1,pointerType:'mouse',button:0};for(const t of['pointerdown','mousedown','pointerup','mouseup','click'])el.dispatchEvent(new(t.startsWith('pointer')?PointerEvent:MouseEvent)(t,o))};
const nm=id=>G().world.items[id]?.name_en||id;
const iconKey=id=>(G().world.items[id]?.icon||'').split('/').pop().replace(/\.\w+$/,'');
const bagN=id=>(G().char?.bag||[]).reduce((a,b)=>a+(b&&b.id===id?(b.n||1):0),0);
const MAXP=()=>G().world.rewards?.loot?.maxPicks||7; // เล่นคนเดียวเก็บได้สูงสุด 7 ชิ้น (ไม่มีทอย)
const val=it=>Math.max(0,G().world.items[it.id]?.price||0)*(it.n||1);
// ตัวกรองเก็บของของเกม: รายการ 'ไม่เก็บ' → ไม่เก็บ · ถ้าเปิด 'เก็บเฉพาะที่เลือก' → เก็บเฉพาะรายการ 'เก็บ'
if(T.netHandlers&&!T.netHandlers.__aioLF&&T.netHandlers.lootFilter){const o0=T.netHandlers.lootFilter;T.netHandlers.lootFilter=function(m){try{window.__aioLootSrv=Object.assign(window.__aioLootSrv||{},m)}catch(x){}return o0.apply(this,arguments)};T.netHandlers.__aioLF=1}
const lootLists=()=>{const out={keep:[],skip:[]};for(const o of [G().char,G().me,window.__aioLootSrv]){if(!o)continue;for(const k of Object.keys(o)){if(o!==window.__aioLootSrv&&!/^loot/i.test(k))continue;const v=o[k],arr=Array.isArray(v)?v:v instanceof Set?[...v]:(v&&typeof v==='object'&&!Array.isArray(v)&&Object.values(v).every(x=>x===true||x===1))?Object.keys(v):null;if(!arr)continue;if(/keep|want|only|pick/i.test(k))out.keep.push(...arr);else if(/skip|ignore|block|drop|no|off|never|trash|ban|exclude|hide/i.test(k))out.skip.push(...arr)}}return out};
const apOnly=()=>{try{return JSON.parse(localStorage.getItem('12tw.autoplay')||'{}').lootOnly===true}catch(e){return false}};
const lootOk=id=>{const L2=lootLists();if(L2.skip.includes(id))return false;if(apOnly())return L2.keep.includes(id);return true};
const onEnd=e=>{try{if(e?.quiet)return;if(!/IceTower/.test(G().place?.map?.meta?.scene||''))return;
 const all=(e.loot?.items||[]).map((it,i)=>({...it,slot:it.slot??i}));
 const want=all.filter(it=>rank(it.id)<99).sort((a,b)=>rank(a.id)-rank(b.id)||val(b)-val(a));
 const rest=all.filter(it=>rank(it.id)>=99&&lootOk(it.id)).sort((a,b)=>val(b)-val(a)); // ช่องที่เหลือ: เติมของราคาสูงสุด (ข้ามของที่ตั้ง 'ไม่เก็บ' ในเกม)
 const plan=[];for(const it of want.filter((it,i,a)=>a.findIndex(x=>x.slot===it.slot)===i)){const q=Math.max(1,+(it.n??it.count??it.qty??it.num??1)||1);for(let k=0;k<q&&plan.length<MAXP();k++)plan.push(it)} /* เก็บเฉพาะของในรายการ ไม่เติมของอื่น (เดิมเติมของราคาสูงจนได้ขยะ) */
 L.end={at:now(),plan,want,i:0,tries:{},done:false,picked:[],used:new Set(),last:0,lid:e.loot?.id,res:{},rows:Array.isArray(e.rows)?e.rows.length:1};
 say('🎁 จบด่าน · ของที่ต้องการ: '+(want.map(it=>nm(it.id)).join(', ')||'ไม่มีรอบนี้')+' · จะเก็บ '+plan.length+' ชิ้น')}catch(x){}};
if(!T.__lootHook){T.__lootHook=1;T.events?.on?.('missionEnd',m=>{try{window.__shabuLoot?.onEnd(m)}catch(x){}})}
// ---- สถิติชาบูต่อตา: เข้าชั้น 1 = เริ่มจับเวลา · จบตอนหน้าเก็บของ (missionEnd) · ชนะ/แพ้ + ตายกี่ที ชั้นไหน ----
(()=>{if(window.__shabuRun&&!window.__shabuRun.dead)return;const R={dead:false,cur:null};window.__shabuRun=R;
const hist=()=>{try{return JSON.parse(localStorage.getItem('shabu.hist')||'[]')}catch(x){return[]}};
const flr=()=>{const m=(G()?.place?.map?.meta?.scene||'').match(/IceTower(\d+)$/);return m?+m[1]:0};
const finish=(res,why)=>{const c=R.cur;if(!c)return;R.cur=null;const ms=now()-c.start;const A=window.__shabuA;if(A){A.runEnd=now()}
 const h=hist();h.push({at:c.start,ms,res,fl:c.fl,d:c.deaths,dfl:c.dfl,why:why||''});localStorage.setItem('shabu.hist',JSON.stringify(h.slice(-60)));
 if(res==='win'){try{const r=JSON.parse(localStorage.getItem('shabu.runs')||'[]');r.push({at:c.start,ms});localStorage.setItem('shabu.runs',JSON.stringify(r.slice(-10)))}catch(x){}}};
R.finish=finish;R.hist=hist;
T.events?.on?.('missionEnd',e=>{try{const c=R.cur;if(!c||e?.quiet)return;
 const fail=e?.win===false||e?.success===false||e?.cleared===false||/fail|lose|lost|timeout|time ?up|wipe|defeat/i.test(String(e?.result??e?.reason??e?.outcome??''));
 const win=!fail&&(c.fl>=10||e?.win===true||e?.success===true||e?.cleared===true||/win|clear|success/i.test(String(e?.result??'')));
 finish(win?'win':'lose',win?'':(fail?String(e?.result??e?.reason??'แพ้'):'จบด่านก่อนถึงชั้น 10'))}catch(x){}});
setInterval(()=>{try{if(R.dead)return;const g=G(),f=flr(),kind=g?.place?.kind;
 if(f===1&&!R.cur){R.cur={start:now(),fl:1,deaths:0,dfl:[],dn:false};const A=window.__shabuA;if(A){A.runStart=R.cur.start;A.runEnd=0}}
 const c=R.cur;if(!c)return;
 if(f)c.fl=Math.max(c.fl,f);
 const m=g?.me,dn=!!m&&(m.dead||m.ghost||(m.hp!=null&&m.hp<=0)||(m.combat&&m.combat.hp<=0));
 if(dn&&!c.dn){c.deaths++;c.dfl.push(f||c.fl)}c.dn=dn;
 if(kind&&kind!=='mission'&&now()-c.start>5000){if(!c.out)c.out=now();if(now()-c.out>4000)finish('lose','ออกจากด่าน (ชั้น '+c.fl+')')}else c.out=0;
}catch(x){}},500);
})();

L.onEnd=onEnd;
// หาปุ่มเก็บของช่องนั้น: ตามตำแหน่งช่อง (7 ช่องต่อแถว) ก่อน ไม่เจอค่อยหาจากรูปไอคอน
const btnForSlot=sl=>{const left=(96+52*(sl%7))+'px',top=(386+52*Math.floor(sl/7))+'px';const pic=[...document.querySelectorAll('.gpic')].find(g=>g.style.left===left&&g.style.top===top&&g.parentElement?.querySelector('.cg-pick, .cg-cellpick'));return pic?.parentElement.querySelector('.cg-pick, .cg-cellpick')||null};
/* เก็บผ่านคำสั่งเครือข่าย (แบบเนเมซิส): ส่ง lootPick ซ้ำทุก 0.3 วิจนเกมตอบผล · ได้แล้วรอคูลดาวน์ค่อยชิ้นต่อไป
   เดิมกดปุ่มทีละ 0.55 วิแบบไม่รอผล → ชิ้นที่ 2-3 ไปชนคูลดาวน์ เลยได้เขาแค่ชิ้นเดียว */
/* v3.32: เดิมส่งเก็บช่องละครั้งแล้วขยับไปช่องต่อไปเลย ถ้ากดก่อนเซิร์ฟเปิดให้เก็บ (เซิร์ฟเงียบ/ตอบ error) = ช่องนั้นหลุดไปเฉยๆ
   ตอนนี้: ยึดช่องเดิมไว้จนกว่าเซิร์ฟจะตอบผลจริง · error (ยังไม่เปิด) → ส่งช่องเดิมซ้ำทุก 0.3 วิ · เงียบเกิน 1.5 วิ → ส่งช่องเดิมซ้ำ
   ไม่ส่งซ้ำระหว่างรอผล (กันเก็บชิ้นเดิมเบิ้ล) · ได้ของแล้วค่อยรอคูลดาวน์ไปช่องต่อไป */
const lpOf=E=>E.plan[E.ni||0];
if(T.netHandlers&&!T.netHandlers.__shbLP){const o1=T.netHandlers.lootPick;T.netHandlers.lootPick=function(m){try{const E=window.__shabuLoot?.end,P=E&&E.pend;if(P&&E.lid!=null&&m&&m.id===E.lid&&m.slot===P.slot&&m.result!=null&&m.result!==1){E.pend=null;if(m.result===2){E.picked.push(nm(P.id));E.ni++;E.err=0;window.__shabuLoot.say?.('🎁 ได้ '+nm(P.id)+' ⭐')}else{E.fail=E.fail||{};E.fail[P.slot]=(E.fail[P.slot]||0)+1;if(E.fail[P.slot]>=3){E.ni++;window.__shabuLoot.say?.('🎁 '+nm(P.id)+' ไม่ได้ (ผล '+m.result+') → ข้าม')}else{E.next=now()+300;window.__shabuLoot.say?.('🎁 '+nm(P.id)+' ยังไม่ได้ (ผล '+m.result+') → ลองช่องเดิมอีก')}}}}catch(x){}return o1?.apply(this,arguments)};T.netHandlers.__shbLP=1}
if(T.netHandlers&&!T.netHandlers.__shbLE){const o2=T.netHandlers.error;T.netHandlers.error=function(m){try{const E=window.__shabuLoot?.end,P=E&&E.pend;if(P&&m&&m.req==='lootPick'){E.pend=null;E.err=(E.err||0)+1;E.next=now()+300;if(E.err>60){E.ni++;E.err=0;window.__shabuLoot.say?.('🎁 เซิร์ฟไม่ให้เก็บ '+nm(P.id)+' ('+(m.code||m.text||'?')+') → ข้าม')}}}catch(x){}return o2?.apply(this,arguments)};T.netHandlers.__shbLE=1}
L.say=say;
const netTick=E=>{
 if(E.ni==null)E.ni=0;
 if(E.ni>=E.plan.length||now()-E.at>55000){if(!E.pend&&now()>(E.next||0)||now()-E.at>55000){E.done=true;say('🎁 เก็บแล้ว: '+(E.picked.join(', ')||'-'))}return}
 if(E.pend){if(now()-E.pend.at<1500)return; // รอผลจากเซิร์ฟก่อน ห้ามส่งซ้ำ
  E.pend.tries=(E.pend.tries||0)+1;const P=E.pend;E.pend=null;E.lastTries=P.tries;if(P.tries>8){E.ni++;say('🎁 เซิร์ฟไม่ตอบ '+nm(P.id)+' → ข้าม');return}}
 const open=[...document.querySelectorAll('.cg-pick, .cg-cellpick')].some(vis);if(!open||now()<(E.next||0))return;
 const it=lpOf(E);const tries=E.lastSlot===it.slot&&E.lastTries?E.lastTries:0;
 E.pend={slot:it.slot,id:it.id,at:now(),tries};try{T.net.send({t:'lootPick',id:E.lid,slot:it.slot})}catch(x){}
 E.next=now()+Math.max(900,500*Math.min(5,E.rows||1)+300); // คูลดาวน์หลังได้ของ (error/ไม่ได้ จะตั้งใหม่เป็น 0.3 วิ)
 if(E.lastSlot!==it.slot){E.lastSlot=it.slot;E.lastTries=0;E.pend.tries=0;say('🎁 เก็บช่อง '+(it.slot+1)+' '+nm(it.id))}};
const tick=()=>{const E=L.end;if(L.dead||!E||E.done)return;
 if(E.lid!=null){const na=document.querySelector('[data-testid=lr-need-all]');if(vis(na))press(na);netTick(E);return}
 if(now()-E.at>55000||E.i>=E.plan.length){E.done=true;say('🎁 เก็บแล้ว: '+(E.picked.join(', ')||'-'));return}
 const na=document.querySelector('[data-testid=lr-need-all]');if(vis(na)){press(na);return} // เล่นหลายคน: ทอยต้องการทั้งหมด
 const roll=document.querySelector('[data-testid=lootroll]');if(roll)for(const b of roll.querySelectorAll('button.lr-btn.need'))if(vis(b)&&!b.closest('.lr-all'))press(b);
 const picks=[...document.querySelectorAll('.cg-pick, .cg-cellpick')].filter(vis);if(!picks.length)return; // ยัง "รอสักครู่..."
 // เวลาเก็บมีจำกัด (~12 วิ) → กดชิ้นต่อไปทุก 0.55 วิ ไม่ต้องรอยืนยัน
 if(now()-E.last<550)return;
 const it=E.plan[E.i],key=it.slot,k=iconKey(it.id);E.i++;
 let b=btnForSlot(key);if(b&&E.used.has(b))b=null;if(!b)b=picks.find(p=>!E.used.has(p)&&k&&(p.parentElement?.innerHTML||'').includes('/'+k+'.'));
 if(!b){say('🎁 หาปุ่ม '+nm(it.id)+' ไม่เจอ ข้าม');return}
 E.used.add(b);E.last=now();press(b);E.picked.push(nm(it.id));say('🎁 เก็บ '+nm(it.id)+(rank(it.id)<99?' ⭐':''))};
L.iv=hub.id++;hub.t.set(L.iv,{every:150,at:performance.now()+400,fn:()=>{try{tick()}catch(x){}}});
})();
// ===== v3.0: Napalm/สว่าน ล็อคเป้า+หันหน้าก่อนกด · เฟส 1 กระจายป้อมทุกเสา · ซ่อน UI เมื่อต่อจอย =====
(function(){
const F=window.__shabuF,A=window.__shabuA,T=window.__12t,g=T.game,hub=window.__hub;
const hs=ms=>new Promise(r=>hub.t.set(hub.id++,{fn:r,at:performance.now()+ms}));
// Napalm = กระสุนยิงใส่เป้าที่ล็อค, สว่าน = พุ่งไปทางเป้าที่ล็อค → ต้องล็อคตัวที่ติดตัวอยู่ + หันหน้าเข้าหาก่อน
if(F&&!F.__origCast){F.__origCast=F.cast;
 const near=()=>{const p=g.me.root.position;let best=null;for(const a of g.actors.values()){if(!a||a.kind!=='monster'||!(a.hp>0)||!a.root)continue;if(a.ownerId===g.me.id)continue;if(/SnowMupo|FireGod/i.test(a.type||''))continue;const q=a.root.position;if(Math.abs(q.y-p.y)>1.5)continue;const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<4&&(!best||d<best.d))best={a,d}}return best};
 const tid=()=>{const t=g.target;return t?.id??t};
 const sp=t=>document.dispatchEvent(new KeyboardEvent(t,{key:' ',code:'Space',keyCode:32,which:32,bubbles:true,cancelable:true}));
 F.cast=async(c,why)=>{if(!/mol_napalm5|mol_megaDrill5|mol_chopper3/.test(c)||!window.__stairStepTo)return F.__origCast(c,why);const t=near();if(!t)return F.__origCast(c,why);
  const was=F.on;F.on=false;A.pauseUntil=Math.max(A.pauseUntil,Date.now()+1500);let n=0;
  // ระยะจากจุดกลางมอน: สว่าน 0.7–1.2 (ยืน 0.95) · Napalm 1.1–2.4 (ยืน 1.5) — ชิดเกินสว่าน/กระสุนเลยตัวมอนไป
  const C=/napalm/.test(c)?{lo:1.1,hi:2.4,stand:1.5}:/chopper/.test(c)?{lo:0,hi:3.2,stand:1.8}:{lo:0.7,hi:1.2,stand:0.95};
  try{while(tid()!==t.a.id&&n<4){n++;sp('keydown');await hs(60);sp('keyup');await hs(200)}
   const p=g.me.root.position,q=t.a.root.position,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||1;
   if(d>C.hi||d<C.lo)await window.__stairStepTo(q.x-dx/d*C.stand,q.z-dz/d*C.stand,400);
   else{const ry=g.me.root.rotation?.y,a0=Math.atan2(dx,dz);if(ry!=null&&Math.abs(((a0-ry+Math.PI*3)%(Math.PI*2))-Math.PI)>0.8)await window.__stairStepTo(q.x,q.z,120)}}finally{F.on=was}
  return F.__origCast(c,why)}}
// ห้องบอสเฟส 1: ป้อมมีจำกัด (~5) → เดินไปวางป้อมให้เสาที่ยังไม่มีป้อมคุม (ระยะ 12m) ก่อน เลือกเสาที่บอสอยู่ห่าง >14m แล้วค่อยไล่ทุบเสาเลือดน้อยสุด
if(window.__cryHub)hub.t.delete(window.__cryHub);window.__cryHub=hub.id++;
hub.t.set(window.__cryHub,{every:300,at:performance.now()+300,fn:()=>{try{const B=window.__boss;if(!B||B.dead)return;const acts=[...g.actors.values()].filter(a=>a&&a.root&&!(a.hp<=0));const cry=acts.filter(a=>/FrostCrystal/.test(a.type||''));if(!cry.length)return;
 const p=g.me.root.position,boss=acts.find(a=>/IceGod/.test(a.type||'')),tw=acts.filter(a=>a.ownerId===g.me.id&&/Gyro/i.test(a.type||''));
 const dd=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),bd=c=>boss?dd(c.root.position,boss.root.position):99,cov=c=>tw.filter(t=>dd(t.root.position,c.root.position)<12).length;
 let pool=cry.filter(c=>bd(c)>14);if(!pool.length)pool=cry;const minCov=Math.min(...pool.map(cov));
 const pick=minCov<1?pool.filter(c=>cov(c)===0).map(c=>({c,s:dd(c.root.position,p)-Math.min(20,bd(c))*.5})).sort((a,b)=>a.s-b.s)[0].c:pool.slice().sort((a,b)=>a.hp-b.hp)[0];
 if(B.tgt!==pick)B.tgt=pick}catch(e){}}});
// Chopper ทุกชั้น (รวมกวาง): Napalm+สว่านติดคูลทั้งคู่ + มีมอน ≤3.5m → ล็อค/หันหน้า แล้วพุ่ง (เลือด <45% ไม่พุ่ง, Papa ต้องเลือด ≥70%)
if(window.__chopHub)hub.t.delete(window.__chopHub);window.__chopHub=hub.id++;
hub.t.set(window.__chopHub,{every:300,at:performance.now()+300,fn:()=>{try{if(!F||!F.on||F.dead||F.busy()||g.me?.cls!=='mole'||g.place?.kind!=='mission')return;if(Date.now()<(window.__shabuHold||0))return;
 if([...g.actors.values()].some(a=>/IceGod/.test(a?.type||'')))return;const f=+((g.place?.map?.meta?.scene||'').match(/IceTower(\d+)$/)||[])[1]||0;if(!f||f===1||f===10)return;
 const R=F.isReady;if(R('mol_napalm5')||R('mol_megaDrill5')||!R('mol_chopper3'))return;const cb=g.me.combat;if(!cb||cb.hp/cb.mhp<0.45)return;
 const p=g.me.root.position;let t=null,td=9;for(const a of g.actors.values()){if(!a||a.kind!=='monster'||!(a.hp>0)||!a.root||a.ownerId===g.me.id||/SnowMupo|FireGod/i.test(a.type||''))continue;const q=a.root.position;if(Math.abs(q.y-p.y)>1.5)continue;const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<td){td=d;t=a}}
 if(!t||td>3.5)return;if(/IcePenguin3/.test(t.type||'')&&cb.hp/cb.mhp<0.7)return;if(Date.now()-(window.__chopAt||0)<2000)return;window.__chopAt=Date.now();F.cast('mol_chopper3','Chopper (Napalm+สว่านติดคูล) → '+(t.type||''))}catch(e){}}});
// Salve (70,000 Gil) แพงมาก → ยอมให้ใช้เฉพาะตอนเลือด ≤22% เท่านั้น
if(!T.net.__origSend){T.net.__origSend=T.net.send;T.net.send=function(m){try{if(m&&m.t==='use'){const it=(g.char.bag||[])[m.slot];const cb=g.me?.combat;if(it&&it.id==='f_qhp1'&&cb&&cb.hp/cb.mhp>0.22){const S=window.__shabu;if(S?.uses?.f_qhp1)S.uses.f_qhp1--;const B=window.__boss;if(B?.uses?.f_qhp1)B.uses.f_qhp1--;return}}}catch(e){}return T.net.__origSend.apply(this,arguments)}}
// ห้องบอส: เขียว (Synchro) ใช้แล้ว + ป้อมติดคูล → Reload (รีเซ็ตคูล ป้อม/หุ่นถัง/Bunker/Mortar/เขียว ฯลฯ) ใช้ได้ตั้งแต่ช่วงตีคริสตัล
if(window.__rlHub)hub.t.delete(window.__rlHub);window.__rlHub=hub.id++;
hub.t.set(window.__rlHub,{every:400,at:performance.now()+400,fn:()=>{try{if(!F||g.place?.kind!=='mission'||g.me?.cls!=='mole')return;if(![...g.actors.values()].some(a=>a&&/IceGod/.test(a.type||'')&&a.hp>0))return;if(F.busy()||Date.now()<(window.__shabuHold||0))return;const cb=g.me.combat;if(!cb||!(cb.hp>0)||cb.mp<40)return;const R=F.isReady;
 if(R('mol_reload2')&&!R('mol_synchroMole2')&&!R('mol_autoGyroGun4')&&Date.now()-(window.__rlAt||0)>5000){window.__rlAt=Date.now();F.cast('mol_reload2','ห้องบอส: เขียว+ป้อมติดคูล → Reload')}}catch(e){}}});
// ต่อจอยอยู่ (เช่น MSI Claw) → ซ่อนกล่อง UI ไม่ให้บังการคุมด้วยจอย บอทยังทำงานปกติ
if(window.__padHub)hub.t.delete(window.__padHub);window.__padHub=hub.id++;
hub.t.set(window.__padHub,{every:1000,at:performance.now()+200,fn:()=>{try{const pad=[...(navigator.getGamepads?.()||[])].some(Boolean);let st=document.getElementById('shabu-hide');if(pad&&!st){st=document.createElement('style');st.id='shabu-hide';st.textContent='#shabu-ui{display:none!important}';document.head.appendChild(st)}else if(!pad&&st)st.remove()}catch(e){}}});
})();
// ป้อม = ดาเมจหลัก → ทุกชั้นต่อสู้ (2–9) คูลป้อมเสร็จ + มีมอนใกล้ ≤22m → วางทันที ถ้ามีป้อมตัวเองอยู่ใน 6m (วางซ้อนไม่ได้) → เดินหาจุดใหม่ห่างทุกป้อม ≥6.5m (เอียงไปทางมอน) แล้ววาง
(function(){
const T=window.__12t,g=T.game,hub=window.__hub,F=window.__shabuF,A=window.__shabuA,now=()=>Date.now();
const hs=ms=>new Promise(r=>hub.t.set(hub.id++,{fn:r,at:performance.now()+ms}));
const walkOk=(x,z,y)=>{const gr=g.place?.map?.grid;if(!gr)return true;const i=Math.floor((x-gr.x0)/gr.cell),j=Math.floor((z-gr.z0)/gr.cell);if(i<0||j<0||i>=gr.w||j>=gr.h)return false;const k=j*gr.w+i,N=gr.w*gr.h,L=gr.lower?gr.lower.length/N:0;const vs=[gr.data[k]];for(let l=0;l<L;l++)vs.push(gr.lower[l*N+k]);return vs.some(v=>v!=null&&!isNaN(v)&&Math.abs(v-y)<1.0)};
let moving=false;
if(window.__towerHub)hub.t.delete(window.__towerHub);window.__towerHub=hub.id++;
hub.t.set(window.__towerHub,{every:300,at:performance.now()+400,fn:async()=>{try{
 if(moving||!F||!F.on||F.dead||F.busy()||g.me?.cls!=='mole'||g.place?.kind!=='mission')return;
 if(now()<(window.__shabuHold||0)||now()<(A?.dodge?.until||0))return;
 const f=+((g.place?.map?.meta?.scene||'').match(/IceTower(\d+)$/)||[])[1]||0;if(f<2||f>9)return;
 if(!F.isReady('mol_autoGyroGun4'))return;const cb=g.me.combat;if(!cb||cb.mp<25||!(cb.hp>0))return;
 const p=g.me.root.position,acts=[...g.actors.values()].filter(a=>a&&a.root&&!(a.hp<=0));
 const mons=acts.filter(a=>a.kind==='monster'&&a.ownerId!==g.me.id&&!/SnowMupo|FireGod/i.test(a.type||'')&&Math.abs(a.root.position.y-p.y)<3).map(a=>({a,d:Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z)})).filter(m=>m.d<22).sort((x,y)=>x.d-y.d);
 if(!mons.length)return;
 const tw=acts.filter(a=>a.ownerId===g.me.id&&/Gyro/i.test(a.type||''));const near6=(x,z)=>tw.some(t=>Math.hypot(t.root.position.x-x,t.root.position.z-z)<6.5);
 if(!near6(p.x,p.z)){window.__towerN=(window.__towerN||0)+1;F.cast('mol_autoGyroGun4','วางป้อม (คูลเสร็จ วางทันที)');return}
 if(now()-(window.__towerMv||0)<2500)return;
 const e=mons[0].a.root.position,papa=/IcePenguin3/.test(mons[0].a.type||''),base=Math.atan2(e.z-p.z,e.x-p.x)+(papa?Math.PI:0);let best=null;
 for(const r of [7,8.5,10])for(const da of [0,.5,-.5,1,-1,1.6,-1.6,2.3,-2.3,3.1]){const x=p.x+Math.cos(base+da)*r,z=p.z+Math.sin(base+da)*r;if(!walkOk(x,z,p.y)||near6(x,z))continue;const de=Math.hypot(e.x-x,e.z-z);if(de<(papa?9:3))continue;const s=Math.abs(da)*2+r*.2+(de<4?3:0);if(!best||s<best.s)best={x,z,s}}
 if(!best||!window.__stairStepTo)return;window.__towerMv=now();moving=true;
 try{A.pauseUntil=Math.max(A.pauseUntil,now()+2200);A.log.push(new Date().toTimeString().slice(0,8)+' 🏗️ เดินหาที่วางป้อมใหม่ (ห่างป้อมเดิม ≥6.5m)');await window.__stairStepTo(best.x,best.z,1800)}finally{moving=false}
 const q=g.me.root.position;if(!near6(q.x,q.z)&&F.isReady('mol_autoGyroGun4')&&!F.busy()){window.__towerN=(window.__towerN||0)+1;F.cast('mol_autoGyroGun4','วางป้อม (จุดใหม่)')}
}catch(e){moving=false}}});
})();
// กิ้งก่า = ตัวตี: ดาเมจมาจากตีปกติ → ล็อคเป้าแล้วตีรัว ๆ เป็นหลัก
// สกิลที่ใช้: FatalStrike (บัฟ, บอทเดิมกดอยู่แล้ว) · Immunity (ยาเดิม) · LeftStride/RightStride · BloodBurn · MassShot ใช้ "หลบท่า" เท่านั้น (ไม่ใช้ ZeroShot)
// ห้องบอส: ยิงเฉพาะเสาคริสตัล ห้ามยิงบอส (ล็อคโดนบอส → กด Space เปลี่ยนเป้า ไม่กดตี) · เฟส 2 ไม่ยิงบอส ให้เทพไฟสู้
(function(){
const T=window.__12t,g=T.game,hub=window.__hub,F=window.__shabuF,H=T.netHandlers,now=()=>Date.now();
for(const k of ['__chmHub','__chmBossHub'])if(window[k]){hub.t.delete(window[k]);window[k]=null}
// กิ้งก่า = ตัวตี: ตัด Stride/ZeroShot (กดไม่ติดบ่อย ทำให้ค้างสถานะกดสกิลจนไม่ได้ตี) · สกิลกิ้งก่ากดได้เฉพาะตอนยืน/วิ่ง (ยกเว้น Immunity)
if(F&&!F.__noStride){F.__noStride=1;const os=F.cast;F.cast=(c,why)=>{if(/chm_(leftStride|rightStride|zeroShot)/.test(c))return Promise.resolve(false);if(/^chm_/.test(c)&&!/immunity/.test(c)&&!['standby','run'].includes(g.me?.state?.actionState))return Promise.resolve(false);return os(c,why)}}
if(F&&!F.__jumpGuard){F.__jumpGuard=1;const oj=F.cast;F.cast=(c,why)=>{if(window.__noJump&&/chm_(leftStride|rightStride|massShot|zeroShot)/.test(c))return Promise.resolve(false);return oj(c,why)}}
if(F&&!F.__clsGuard){F.__clsGuard=1;const oc=F.cast;F.cast=(c,why)=>{if(g.me?.cls==='chameleon'&&/^mol_/.test(c))return Promise.resolve(false);if(g.me?.cls==='mole'&&/^chm_/.test(c))return Promise.resolve(false);return oc(c,why)}}
/* ระหว่างร่ายสกิล (บัฟ/อิมมูล/BloodBurn) หยุดตัวกดตีชั่วคราว ไม่งั้นเกมไม่รับปุ่ม */if(F&&!F.__pauseWrap){F.__pauseWrap=1;const op=F.cast;F.cast=async(c,why)=>{if(g.me?.cls==='chameleon')window.__atkPauseUntil=Date.now()+1600;try{return await op(c,why)}finally{if(!window.__strideBusy)window.__atkPauseUntil=0}}}
/* ชั้น 7 ห้องปาป้าแพนกวิ้น: ใช้ ZeroShot (+100 dmg ระยะประชิด ≤6m) ทุกครั้งที่พร้อม */if(window.__zsHub)window.__hub.t.delete(window.__zsHub);window.__zsHub=window.__hub.id++;window.__hub.t.set(window.__zsHub,{every:200,at:performance.now()+200,fn:()=>{try{const now=()=>Date.now(),hub=window.__hub;const keyEv=(type,d)=>document.dispatchEvent(new KeyboardEvent(type,{key:d,code:'Digit'+d,keyCode:48+ +d,which:48+ +d,bubbles:true,cancelable:true}));if(g.me?.cls!=='chameleon'||!/IceTower7$/.test(g.place?.scene||'')||window.__strideBusy||window.__zsBusy)return;if(!F||!F.on||F.dead)return;const t=g.target&&g.actors.get(g.target.id??g.target);if(!t||!(t.hp>0)||!/IcePenguin3/.test(t.type||''))return;const p=g.me.root.position,d=Math.hypot(t.root.position.x-p.x,t.root.position.z-p.z);if(d>6)return;const cb=g.me.combat;if(!cb||cb.mp<35)return;const S=[...document.querySelectorAll('.cmdbar .cmdslot[data-cmd]')];const i=S.findIndex(e=>e.dataset.cmd==='chm_zeroShot5');if(i<0)return;const el=S[i];if(parseFloat((el.querySelector('.cd')?.textContent||'').trim())>0||el.classList.contains('inactive'))return;window.__zsBusy=true;window.__atkPauseUntil=now()+1400;(async()=>{try{const sl=ms=>new Promise(r=>setTimeout(r,ms));const t1=now();while(now()-t1<1000&&g.me.state?.actionState==='attack')await sl(50);await sl(60);const dg=i<9?String(i+1):'0';keyEv('keydown',dg);setTimeout(()=>keyEv('keyup',dg),80);let ok=false;const t2=now();while(now()-t2<800){await sl(100);if(parseFloat((el.querySelector('.cd')?.textContent||'').trim())>0){ok=true;break}}const A=window.__shabuA;if(ok&&A)A.log.push(new Date().toTimeString().slice(0,8)+' 💥 ZeroShot ใส่ Papa Penguin')}catch(e){}finally{window.__atkPauseUntil=0;window.__zsBusy=false}})()}catch(e){}}});
/* กิ้งก่า ห้องบอสเฟส 1: ยิงเสาที่อยู่ในระยะยิง (≤12.5m) ก่อน — เดิมล็อคเสาไกล 20m+ ที่บอทตุ่นเลือกไว้วางป้อม เลยยืนยิงไม่ถึง */if(window.__cryNearHub)window.__hub.t.delete(window.__cryNearHub);window.__cryNearHub=window.__hub.id++;window.__hub.t.set(window.__cryNearHub,{every:300,at:performance.now()+300,fn:()=>{try{if(g.me?.cls!=='chameleon'||g.place?.kind!=='mission')return;const acts=[...g.actors.values()].filter(a=>a&&a.root&&a.hp>0);const cry=acts.filter(a=>/FrostCrystal/.test(a.type||''));if(!cry.length)return;const boss=acts.find(a=>/IceGod/.test(a.type||''));const p=g.me.root.position,dd=a=>Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z);const bd=a=>boss?Math.hypot(a.root.position.x-boss.root.position.x,a.root.position.z-boss.root.position.z):99;const t=g.target&&g.actors.get(g.target.id??g.target);const near=cry.filter(c=>dd(c)<=12.5).sort((a,b)=>(bd(a)<6?1:0)-(bd(b)<6?1:0)||a.hp-b.hp);if(near.length&&(!t||!/FrostCrystal/.test(t.type||'')||dd(t)>13.5)&&near[0]!==t){g.target=near[0];const B=window.__boss;if(B)B.tgt=near[0]}}catch(e){}}});
/* กิ้งก่า: นับว่ายิงโดนจากข้อความ dmg ของเซิร์ฟ (โดนโล่ dmg 0 ก็นับ) — ตีเป้า 1.5 วิแล้วไม่โดนเลย = ติดกำแพง/หิน → เดินเข้าไปยิงใกล้ ~2m (ห้องแพนกวิ้นแคบ) */(function(){const T=window.__12t,H=T.netHandlers,hub=window.__hub,now=()=>Date.now();window.__hitAt=window.__hitAt||{};if(!H.__hitHook){H.__hitHook=1;const o=H.dmg;H.dmg=function(m){try{if(m&&m.by===g.me?.id&&m.id!==g.me?.id)window.__hitAt[m.id]=now()}catch(e){}return o.apply(this,arguments)}}
if(window.__closeHub)hub.t.delete(window.__closeHub);window.__closeHub=hub.id++;const S={id:null,since:0};hub.t.set(window.__closeHub,{every:200,at:performance.now()+300,fn:()=>{try{if(g.me?.cls!=='chameleon'||g.place?.kind!=='mission')return;if(!F||!F.on||F.dead)return;const f=+((g.place?.map?.meta?.scene||'').match(/IceTower(\d+)$/)||[])[1]||0;if(!f||f===1||f===2||f===10)return;if([...g.actors.values()].some(a=>a&&/IceGod/.test(a.type||'')&&a.hp>0))return;const t=g.target&&g.actors.get(g.target.id??g.target);if(!t||!(t.hp>0)||!t.root||t.kind!=='monster'){S.id=null;return}const p=g.me.root.position,q=t.root.position,d=Math.hypot(q.x-p.x,q.z-p.z);if(d>20||Math.abs(q.y-p.y)>3)return;if(S.id!==t.id){S.id=t.id;S.since=now();return}const last=Math.max(window.__hitAt[t.id]||0,S.since);if(now()-last<1500)return;if(now()-(window.__closeAt||0)<1300||!window.__stairStepTo||window.__navS?.busy||window.__strideBusy)return;if(d<2.2){S.since=now();return}window.__closeAt=now();/* ทางตรงไปเป้ามีหลุม/ขอบสูงต่ำ (เช่นวงกลมกลางห้องชั้น 3 ที่ยิงทะลุไม่ได้) → เดินอ้อมด้วย A* แทนเดินตรง */const gr=g.place?.map?.grid;const ok=(x,z)=>{if(!gr)return true;const i=Math.floor((x-gr.x0)/gr.cell),j=Math.floor((z-gr.z0)/gr.cell);if(i<0||j<0||i>=gr.w||j>=gr.h)return false;const kk=j*gr.w+i,N=gr.w*gr.h,L=gr.lower?gr.lower.length/N:0;const vs=[gr.data[kk]];for(let l=0;l<L;l++)vs.push(gr.lower[l*N+kk]);return vs.some(v=>v!=null&&!isNaN(v)&&Math.abs(v-p.y)<0.8)};let straight=true;for(let s=1;s<=10;s++){const f2=s/10;if(!ok(p.x+(q.x-p.x)*f2,p.z+(q.z-p.z)*f2)){straight=false;break}}if(!straight&&window.__nav){window.__closeAt=now()+2500;const A0=window.__shabuA;if(A0){A0.pauseUntil=Math.max(A0.pauseUntil||0,now()+8000);A0.log.push(new Date().toTimeString().slice(0,8)+' 🎯 ยิงไม่โดน '+(t.type||'')+' + ทางตรงมีหลุม/ขอบ → เดินอ้อมไปหา ('+d.toFixed(1)+'m)')}window.__atkPauseUntil=now()+1500;window.__nav(q.x,q.y,q.z,'อ้อมไปยิงใกล้').finally(()=>{if(A0)A0.pauseUntil=now()+200;S.since=now()});return}const k=Math.max(0,(d-1.8)/d);window.__atkPauseUntil=now()+1100;const A=window.__shabuA;if(A){A.pauseUntil=Math.max(A.pauseUntil||0,now()+1200);if(!S.logAt||now()-S.logAt>4000){S.logAt=now();A.log.push(new Date().toTimeString().slice(0,8)+' 🎯 ยิงไม่โดน '+(t.type||'')+' → เดินเข้าไปยิงใกล้ ('+d.toFixed(1)+'m)')}}window.__stairStepTo(p.x+(q.x-p.x)*k,p.z+(q.z-p.z)*k,1000);S.since=now()-700}catch(e){}}})})();
/* กิ้งก่า ชั้น 4/5/7/8 (ไล่ IceDemon/ปาป้า): เมินแพนกวิ้นธรรมดา ไม่ล็อค ไม่ตี วิ่งผ่านไปเลย (ปาป้า IcePenguin3 ยังตี) */(function(){const SKIP=[4,5,7,8];const fl=()=>+((g.place?.map?.meta?.scene||'').match(/IceTower(\d+)$/)||[])[1]||0;const isPeng=a=>/IcePenguin[12]$/.test(a?.type||'');window.__skipPeng=a=>{if(g.me?.cls!=='chameleon'||!a)return false;const f=fl(),t=a.type||'';if(SKIP.includes(f)&&isPeng(a))return true;/* ชั้น 8 วิ่งไปประตู/IceDemon: เมินปาป้ากับ FrostTower ด้วย */if(f===8&&/IcePenguin3$|FrostTower/.test(t))return true;return false};if(F&&!F.__want8){F.__want8=1;const o8=F.want;F.want=(m,f)=>{try{if(g.me?.cls==='chameleon'&&f===8&&/IcePenguin3|Papa|FrostTower|Frost Tower/i.test((m.a?.type||'')+' '+(m.n||'')))return false}catch(e){}return o8(m,f)}}if(F&&!F.__wantSkipP){F.__wantSkipP=1;const ow=F.want;F.want=(m,f)=>{try{if(g.me?.cls==='chameleon'&&SKIP.includes(f)&&/IcePenguin[12]|Ice Penguin|Frost Penguin/i.test((m.a?.type||'')+' '+(m.n||'')))return false}catch(e){}return ow(m,f)}}if(window.__skipPHub)window.__hub.t.delete(window.__skipPHub);window.__skipPHub=window.__hub.id++;window.__hub.t.set(window.__skipPHub,{every:150,at:performance.now()+150,fn:()=>{try{const t=g.target&&g.actors.get(g.target.id??g.target);if(t&&window.__skipPeng(t))g.target=null}catch(e){}}})})();
/* กิ้งก่า ห้องกวาง (ชั้น 6): Frost Penguin ตัวเดียวคอยล็อคขา → ล็อคฆ่ามันก่อนกวาง */if(window.__f6pHub)window.__hub.t.delete(window.__f6pHub);window.__f6pHub=window.__hub.id++;window.__hub.t.set(window.__f6pHub,{every:200,at:performance.now()+200,fn:()=>{try{if(g.me?.cls!=='chameleon'||!/IceTower6$/.test(g.place?.map?.meta?.scene||''))return;const p=g.me.root.position;const fp=[...g.actors.values()].filter(a=>a&&a.root&&a.hp>0&&/IcePenguin2$/.test(a.type||'')&&Math.abs(a.root.position.y-p.y)<3).sort((a,b)=>Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z)-Math.hypot(b.root.position.x-p.x,b.root.position.z-p.z))[0];if(!fp)return;const t=g.target&&g.actors.get(g.target.id??g.target);if(t!==fp){g.target=fp;const A=window.__shabuA;if(A&&Date.now()-(window.__f6pLog||0)>5000){window.__f6pLog=Date.now();A.log.push(new Date().toTimeString().slice(0,8)+' 🎯 ห้องกวาง: ฆ่า Frost Penguin (ตัวล็อคขา) ก่อน')}}}catch(e){}}});
/* กิ้งก่า ชั้น 8: กดอิมมูลตั้งแต่เข้าชั้น ไม่ต้องรอโดนสโลก่อน แล้ววิ่งไปประตู/IceDemon */{const now=()=>Date.now(),hub=window.__hub;const fl=()=>+((g.place?.map?.meta?.scene||'').match(/IceTower(\d+)$/)||[])[1]||0;const keyEv=(type,d)=>document.dispatchEvent(new KeyboardEvent(type,{key:d,code:'Digit'+d,keyCode:48+ +d,which:48+ +d,bubbles:true,cancelable:true}));const S={sc:'',done:0};if(window.__immHub)hub.t.delete(window.__immHub);window.__immHub=hub.id++;hub.t.set(window.__immHub,{every:300,at:performance.now()+300,fn:()=>{try{if(g.me?.cls!=='chameleon'||g.place?.kind!=='mission')return;const sc=g.place?.map?.meta?.scene||'';if(sc!==S.sc){S.sc=sc;S.at=now();S.done=0}if(S.done||fl()!==8||now()-S.at<1500||now()-S.at>20000)return;if(window.__strideBusy||window.__bdBusy)return;const SL=[...document.querySelectorAll('.cmdbar .cmdslot[data-cmd]')];const i=SL.findIndex(e=>e.dataset.cmd==='chm_immunity2');if(i<0)return;const e=SL[i];if(parseFloat((e.querySelector('.cd')?.textContent||'').trim())>0||e.classList.contains('inactive')){S.done=1;return}const dg=i<9?String(i+1):'0';window.__atkPauseUntil=now()+700;keyEv('keydown',dg);setTimeout(()=>keyEv('keyup',dg),70);setTimeout(()=>{if(parseFloat((e.querySelector('.cd')?.textContent||'').trim())>0){S.done=1;const A=window.__shabuA;if(A)A.log.push(new Date().toTimeString().slice(0,8)+' 🛡️ ชั้น 8: กดอิมมูลตั้งแต่ต้น (กันสโล) แล้ววิ่งเลย')}},500)}catch(x){}}})}
/* กิ้งก่า: ระหว่างนำทาง (A*) กันทุกตัวกดตี รวมบอทหลัก — ไม่งั้นท่าตีตรึงตัวไว้ เดินไม่ไป */(function(){if(window.__atkGate)return;window.__atkGate=1;document.addEventListener('pointerdown',e=>{try{const t=e.target;if(!t||!t.closest||!t.closest('.tc-attack'))return;if(g.me?.cls!=='chameleon')return;if(window.__navS?.busy&&![...g.actors.values()].some(a=>a&&/IceGod/.test(a.type||'')&&a.hp>0)){e.stopImmediatePropagation();e.preventDefault()}}catch(x){}},true)})();
/* กิ้งก่า ห้องบอส: บอสร่ายท่าใส่เรา/จุดตกใกล้ตัว → กด MassShot (หน่วง 0.65 วิ ให้ตรงจังหวะท่าลง) ถ้าติดคูล → วนซ้าย/ขวาหลบทันที (กดตรงไม่ผ่าน F.cast เพราะตอนตีค้างเกมไม่รับ) */(function(){const T=window.__12t,H=T.netHandlers,now=()=>Date.now();const keyEv=(type,d)=>document.dispatchEvent(new KeyboardEvent(type,{key:d,code:'Digit'+d,keyCode:48+ +d,which:48+ +d,bubbles:true,cancelable:true}));const slot=c=>{const S=[...document.querySelectorAll('.cmdbar .cmdslot[data-cmd]')];const i=S.findIndex(e=>e.dataset.cmd===c);if(i<0)return null;const e=S[i];return {i,e,ready:!(parseFloat((e.querySelector('.cd')?.textContent||'').trim())>0)&&!e.classList.contains('inactive')}};const sl=ms=>new Promise(r=>setTimeout(r,ms));
const press=async(c)=>{const s=slot(c);if(!s||!s.ready)return false;/* หยุดตีแค่ตอนกดหลบ ไม่หยุดระหว่างรอจังหวะ (เดิมหยุดตีเกือบตลอดเลยไม่ทุบเสา) */window.__atkPauseUntil=window.__bdPauseUntil=Date.now()+450;const dg=s.i<9?String(s.i+1):'0';keyEv('keydown',dg);setTimeout(()=>keyEv('keyup',dg),70);for(let k=0;k<6;k++){await sl(80);if(parseFloat((s.e.querySelector('.cd')?.textContent||'').trim())>0)return true}const r=s.e.getBoundingClientRect(),o={bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2,pointerId:1,pointerType:'mouse',button:0};s.e.dispatchEvent(new PointerEvent('pointerdown',o));await sl(60);s.e.dispatchEvent(new PointerEvent('pointerup',o));s.e.dispatchEvent(new MouseEvent('click',o));for(let k=0;k<5;k++){await sl(80);if(parseFloat((s.e.querySelector('.cd')?.textContent||'').trim())>0)return true}return false};
window.__bdGap=window.__bdGap||{frozenBlast:1000,frozenBlade:2000};window.__bdWind=window.__bdWind||{};window.__bossDodge=async(m,a)=>{if(window.__bdBusy)return;const s0=m.start||{};const p=g.me.root.position,q=a.root.position,d=Math.hypot(q.x-p.x,q.z-p.z);let ip=null;if(Array.isArray(s0.pos)&&Array.isArray(s0.dir))ip={x:s0.pos[0]+s0.dir[0],z:s0.pos[2]+s0.dir[2]};const di=ip?Math.hypot(ip.x-p.x,ip.z-p.z):99;const danger=s0.tid===g.me.id||di<5.5||d<7.5;if(!danger)return;window.__bdBusy=true;const t0=now();try{const A=window.__shabuA;const lg=s=>{if(A)A.log.push(new Date().toTimeString().slice(0,8)+' 🛡️ '+s)};/* MassShot เก็บไว้หลบท่าแรง (frozenBlade ~1700 dmg) กดตอนใกล้ท่าลง (เรียนรู้ช่วงร่าย→ลงของแต่ละท่า) · ท่าเบาใช้วนซ้าย/ขวา */const ms=slot('chm_massShot1');const big=/frozenBlade|pillar|Storm|absolute/i.test(m.a||'');const stAny=['chm_leftStride2','chm_rightStride2'].map(slot).some(x=>x&&x.ready);if(ms&&ms.ready&&!window.__noJump&&(big||!stAny)){const gap=window.__bdGap[m.a]??1000;const w=t0+Math.max(500,gap-350)-now();if(w>0)await sl(w);if(await press('chm_massShot1')){lg('MassShot หลบ '+m.a+' (หน่วง '+(now()-t0)+'ms)');return}}if(window.__strideBusy&&window.__strideBusy!=='boss')return;const st=['chm_leftStride2','chm_rightStride2'].map(slot).filter(x=>x&&x.ready);if(st.length&&!(st[0].e.dataset.cmd==='chm_rightStride2'&&g.me.combat.mp<6)){const prevSB=window.__strideBusy;window.__strideBusy=true;try{const t1=now();while(now()-t1<250&&g.me.state?.actionState==='attack')await sl(40);if(await press(st[0].e.dataset.cmd)){window.__strideAt=now();lg(st[0].e.dataset.cmd.slice(4,-1)+' หลบ '+m.a)}}finally{window.__strideBusy=prevSB==='boss'?'boss':false}}}catch(e){}finally{window.__atkPauseUntil=0;window.__bdBusy=false}};
/* ห้องบอส: ปิดวนซ้าย/ขวาแบบกดตามจังหวะ เก็บไว้หลบท่าบอสอย่างเดียว */if(!H.__bdGapHook){H.__bdGapHook=1;const og=H.act;H.act=function(m){try{const a=g.actors.get(m?.id);if(a&&/IceGod/.test(a.type||'')&&m.a){if(/_fire$/.test(m.a)){const b=m.a.replace(/_fire$/,'');const w=window.__bdWind[b];if(w&&now()-w<4000){const gp=now()-w;window.__bdGap[b]=Math.round((window.__bdGap[b]??gp)*0.6+gp*0.4)}}else window.__bdWind[m.a]=now()}}catch(e){}return og.apply(this,arguments)}}if(window.__p1Hub)window.__hub.t.delete(window.__p1Hub);window.__p1Hub=window.__hub.id++;window.__hub.t.set(window.__p1Hub,{every:300,at:performance.now()+300,fn:()=>{try{const inP1=g.me?.cls==='chameleon'&&[...g.actors.values()].some(x=>x&&/IceGod/.test(x.type||'')&&x.hp>0);if(inP1){if(!window.__strideBusy)window.__strideBusy='boss'}else if(window.__strideBusy==='boss')window.__strideBusy=false}catch(e){}}});if(!H.__bdHook){H.__bdHook=1;const o=H.act;H.act=function(m){try{if(g.me?.cls==='chameleon'&&g.place?.kind==='mission'){const a=g.actors.get(m?.id);if(a&&/IceGod/.test(a.type||'')&&a.root&&!/^(dead|ko|walk|run|idle)/i.test(m.a||'')&&!/_hit$|_end$|_fire$/i.test(m.a||'')&&window.__bossDodge)window.__bossDodge(m,a)}}catch(e){}return o.apply(this,arguments)}}
const oo=window.__chmOnAct;if(oo&&!oo.__bdWrap){window.__chmOnAct=function(m){try{const a=g.actors.get(m?.id);if(a&&/IceGod/.test(a.type||''))return}catch(e){}return oo.apply(this,arguments)};window.__chmOnAct.__bdWrap=1}})();
/* ชั้น 3 คริสตัล: บอทชอบหยุดห่างคริสตัล >2m (ระยะกดได้แค่ 2m) เลยร่ายไม่ขึ้น → เดินชิด 1m แล้วส่ง useIcon เอง */if(window.__f3uHub)window.__hub.t.delete(window.__f3uHub);window.__f3uHub=window.__hub.id++;{const tried={};window.__hub.t.set(window.__f3uHub,{every:500,at:performance.now()+500,fn:()=>{try{const now=()=>Date.now(),hub=window.__hub,T=window.__12t;if(!/IceTower3$/.test(g.place?.map?.meta?.scene||''))return;const c=(window.__shabuHUD||{}).crystal;if(c&&c.n>=c.of)return;const p=g.me?.root?.position;if(!p)return;const L=g.place.map.meta.interactables||[];let best=null;L.forEach((x,i)=>{if(!/FrostCrystal/.test(x.name))return;const d=Math.hypot(x.pos[0]-p.x,x.pos[2]-p.z);if(!best||d<best.d)best={x,i,d}});if(!best||best.d>7)return;if(!/ร่ายคริสตัล|ไปประตู\/จุด/.test((window.__shabuA?.log.at(-1)||'')))return;if(now()-(tried[best.i]||0)<1500)return;tried[best.i]=now();if(best.d>1.8&&window.__stairStepTo){const dx=p.x-best.x.pos[0],dz=p.z-best.x.pos[2],l=Math.hypot(dx,dz)||1;window.__stairStepTo(best.x.pos[0]+dx/l*1,best.x.pos[2]+dz/l*1,1200);hub.t.set(hub.id++,{fn:()=>T.net.send({t:'useIcon',i:best.i}),at:performance.now()+1300})}else T.net.send({t:'useIcon',i:best.i})}catch(e){}}})}
window.__chmN=window.__chmN||{};
const space=()=>{const ev=t=>document.dispatchEvent(new KeyboardEvent(t,{key:' ',code:'Space',keyCode:32,which:32,bubbles:true,cancelable:true}));ev('keydown');hub.t.set(hub.id++,{fn:()=>ev('keyup'),at:performance.now()+60})};
const cast=(c,why)=>{window.__chmAt=now();window.__chmN[c]=(window.__chmN[c]||0)+1;F.cast(c,why)};
const inBoss=()=>[...g.actors.values()].some(a=>a&&/IceGod/.test(a.type||'')&&a.hp>0);
// กิ้งก่าชั้น 7: Papa Penguin คือเป้าที่ต้องฆ่าเปิดประตู (บอทเดิมของตุ่นสั่งไม่ไล่ตีในชั้น 7)
if(F&&!F.__want7){F.__want7=F.want;F.want=(m,f)=>{if(f===7&&g.me?.cls==='chameleon'&&/IcePenguin3|Papa/i.test(m.n||m.a?.type||'')&&Math.abs(m.dy)<3)return true;return F.__want7(m,f)}}
// IceDemon ยิงได้จริงเฉพาะระดับเดียวกันและไม่มีประตู/กำแพงกั้น
window.__demonOk=a=>{try{const V=T.THREE.Vector3,p=g.me.root.position,q=a.root.position;if(Math.abs(q.y-p.y)>1.2)return false;const A=new V(p.x,p.y+1.2,p.z),B=new V(q.x,q.y+1.2,q.z),h=g.place.map.linecast(A,B);return !(h&&h.distance!=null&&h.distance<A.distanceTo(B)-1)}catch(e){return true}};
if(F&&!F.__wantD){F.__wantD=F.want;F.want=(m,f)=>{if(g.me?.cls==='chameleon'&&(f===4||f===5||f===7||f===8)&&/IceDemon/i.test(m.n||'')&&!window.__demonOk(m.a))return false;return F.__wantD(m,f)}}
// MassShot หลบท่า: มอนใหญ่/บอส ร่ายท่าใส่เรา หรือร่ายท่าใกล้เรา ≤7m
if(!H.__chmDodge){H.__chmDodge=1;const o=H.act;H.act=function(m){try{window.__chmOnAct&&window.__chmOnAct(m)}catch(e){}return o.apply(this,arguments)}}
window.__chmOnAct=m=>{if(g.me?.cls!=='chameleon'||g.place?.kind!=='mission'||!F||F.dead)return;const a=g.actors.get(m?.id);if(!a||a.kind!=='monster'||!a.root)return;
 const big=(a.maxHp??0)>=3000||/IceGod|IceDemon|IceGuardian|Penguin3/.test(a.type||'');if(!big)return;if(/^(dead|ko|walk|run|idle|nAttack|attack)/i.test(m.a||'')||/_hit$|_end$/i.test(m.a||'')||/FrostTower|Crystal|SnowMupo|IceGod/i.test(a.type||'')/* บอสใช้ __bossDodge แทน */||/escape/i.test(m.a||''))return;
 const p=g.me.root.position,q=a.root.position,d=Math.hypot(q.x-p.x,q.z-p.z),s0=m.start||{};let near=d<=7||s0.tid===g.me.id;
 if(Array.isArray(s0.pos)&&Array.isArray(s0.dir)){const ix=s0.pos[0]+s0.dir[0],iz=s0.pos[2]+s0.dir[2];if(Math.hypot(ix-p.x,iz-p.z)<5)near=true}
 if(!near||!F.isReady('chm_massShot1')||window.__noJump)return;if(now()-(window.__dodgeQ||0)<1500)return;window.__dodgeQ=now();/* หน่วง 0.65 วิ: กดเร็วไปจะตกพื้นตอนท่าลงพอดี */hub.t.set(hub.id++,{at:performance.now()+(window.__dodgeDelay??650),fn:()=>{try{if(!F.isReady('chm_massShot1'))return;window.__chmDodgeN=(window.__chmDodgeN||0)+1;cast('chm_massShot1','MassShot หลบ (หน่วง 0.65 วิ) '+(a.type||'')+' '+m.a)}catch(e){}}})};
// นอกห้องบอส: Stride / BloodBurn
window.__chmHub=hub.id++;hub.t.set(window.__chmHub,{every:250,at:performance.now()+300,fn:()=>{try{
 if(!F||!F.on||F.dead||F.busy()||g.me?.cls!=='chameleon'||g.place?.kind!=='mission'||g.mState==='allhold'||inBoss())return;
 if(now()-(window.__chmAt||0)<900)return;const cb=g.me.combat;if(!cb||!(cb.hp>0))return;const R=F.isReady,p=g.me.root.position;if(window.__chmHold&&!(R('chm_bloodBurn2')&&(cb.mp/cb.mmp<0.3)))return;
 if(R('chm_bloodBurn2')&&cb.hp/cb.mhp>0.6&&cb.hp>200&&(cb.mp/cb.mmp<0.3||(cb.sp??100)<25))return cast('chm_bloodBurn2','BloodBurn (MP '+cb.mp+' SP '+cb.sp+')');
 const tid=g.target?.id??g.target,t=tid!=null&&g.actors.get(tid);if(!t||!t.root||!(t.hp>0)||t.kind!=='monster')return;
 const d=Math.hypot(t.root.position.x-p.x,t.root.position.z-p.z);
 if(!window.__noJump&&d<=15&&R('chm_rightStride2')&&cb.mp>=6)return cast('chm_rightStride2','RightStride ('+d.toFixed(1)+'m)');
}catch(e){}}});
// ห้องบอส: ยิงเฉพาะคริสตัล
let atkN=0,atkAt=0,lkAt=0;
const press=()=>{const b=document.querySelector('.tc-attack');if(!b||now()-atkAt<260||now()<(window.__bdPauseUntil||0))return;atkAt=now();const o={bubbles:true,cancelable:true,pointerId:7400+atkN++%50,pointerType:'touch',isPrimary:false,button:0,clientX:1,clientY:1};b.setPointerCapture=()=>{};b.dispatchEvent(new PointerEvent('pointerdown',o));hub.t.set(hub.id++,{fn:()=>b.dispatchEvent(new PointerEvent('pointerup',o)),at:performance.now()+100})};
window.__chmBossN=window.__chmBossN||{};
window.__chmBossHub=hub.id++;hub.t.set(window.__chmBossHub,{every:200,at:performance.now()+300,fn:()=>{try{
 if(g.me?.cls!=='chameleon'||g.place?.kind!=='mission'||!F||F.dead||!inBoss())return;
 const cb=g.me.combat;if(!cb||!(cb.hp>0)||g.mState==='allhold'||now()<(window.__shabuHold||0))return;
 const acts=[...g.actors.values()].filter(a=>a&&a.root&&a.hp>0),boss=acts.find(a=>/IceGod/.test(a.type||'')),cry=acts.filter(a=>/FrostCrystal/.test(a.type||''));
 // เฟส 2 (เทพไฟมาแล้ว): ช่วยเทพไฟยิงบอส ยืนห่าง 9–13.5m (ระยะยิงจริง ~14m)
 if(!cry.length){if(!boss)return;const p=g.me.root.position,db=Math.hypot(boss.root.position.x-p.x,boss.root.position.z-p.z),tid=g.target?.id??g.target;if(tid!==boss.id){g.target=boss;return}const R=F.isReady;if(!F.busy()&&now()-(window.__chmAt||0)>900&&db<=20&&R('chm_fatalStrike4')&&g.me.state?.actionState!=='attack')return cast('chm_fatalStrike4','FatalStrike (บอส เฟส 2)');/* ตอนติดท่าตีเกมไม่รับปุ่มสกิล → ไม่ต้องลองกด ตีต่อเลย (เดิมพยายามกดทุก 0.9 วิ ตีบอสได้ครึ่งเดียว) *//* ระยะยิงกิ้งก่า ~14m: ยืนห่างบอส 9–13.5m (คุมตำแหน่งเอง หยุดคำสั่งเดินบอทบอส ยกเว้นหลบท่า) แล้วยิงรัว */const BB=window.__boss;if(BB)BB.moveAt=now();if(now()<(BB?.pauseUntil||0))return;if((db>13.5||db<9)&&window.__stairStepTo&&now()-(window.__p2Mv||0)>900){window.__p2Mv=now();const bp=boss.root.position;let dx=p.x-bp.x,dz=p.z-bp.z;const l=Math.hypot(dx,dz)||1;window.__stairStepTo(bp.x+dx/l*11.5,bp.z+dz/l*11.5,900);return}/* เสาที่แตกแล้ว (ฐานหิน) บังแนวยิง → ธนูติดหิน: เช็คว่ามีฐานเสาขวางเส้นเรา→บอสไหม ถ้าขวางให้เดินวนรอบบอสหามุมที่โล่ง */{const bp=boss.root.position,sx=bp.x-p.x,sz=bp.z-p.z,L2=sx*sx+sz*sz||1;const rocks=[...g.actors.values()].filter(a=>a&&/FrostCrystal/.test(a.type||'')&&a.root).map(a=>a.root.position);const blocked=(x,z)=>{const ux=bp.x-x,uz=bp.z-z,l2=ux*ux+uz*uz||1;return rocks.some(r=>{const t=((r.x-x)*ux+(r.z-z)*uz)/l2;if(t<=0.05||t>=0.97)return false;return Math.hypot(x+ux*t-r.x,z+uz*t-r.z)<1.7})};
 if(blocked(p.x,p.z)){if(window.__stairStepTo&&now()-(window.__p2Los||0)>1300){const gr=g.place?.map?.grid,ok=(x,z)=>{if(!gr)return true;const i=Math.floor((x-gr.x0)/gr.cell),j=Math.floor((z-gr.z0)/gr.cell);if(i<0||j<0||i>=gr.w||j>=gr.h)return false;const v=gr.data[j*gr.w+i];return v!=null&&!isNaN(v)&&Math.abs(v-p.y)<1.2};const a0=Math.atan2(p.z-bp.z,p.x-bp.x);for(const da of [0.35,-0.35,0.7,-0.7,1.05,-1.05,1.4,-1.4,1.9,-1.9,2.5,-2.5]){const x=bp.x+Math.cos(a0+da)*11.5,z=bp.z+Math.sin(a0+da)*11.5;if(ok(x,z)&&!blocked(x,z)){window.__p2Los=now();const A=window.__shabuA;if(A)A.log.push(new Date().toTimeString().slice(0,8)+' 🪨 ฐานเสาบังยิงบอส → วนไปมุมที่โล่ง');window.__stairStepTo(x,z,1200);break}}}return}}
 if(db<=14.5)press();return}
 const B=window.__boss,p=g.me.root.position,dd=a=>Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z);
 if(B&&now()<(B.rootUntil||0)){const ice=[...g.actors.values()].filter(a=>a&&a.root&&a!==g.me&&a.kind!=='player'&&!/IceGod|FireGod|FrostCrystal/.test(a.type||'')&&Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z)<3&&!(a.hp<=0));const RS=window.__rootSeen||(window.__rootSeen={});ice.forEach(a=>RS['actor:'+(a.type||a.name)+':'+a.kind]=1);const t=ice[0];if(t&&(g.target?.id??g.target)!==t.id){try{g.target=t}catch(e){}}press();return}
 if(B&&now()<B.pauseUntil)return; /* กำลังหลบท่าบอส → ห้ามเดินกลับเข้าเสา/ห้ามกดตี (เดิมเดินทับคำสั่งหลบ เลยโดนเต็ม ๆ) */
 const tid=g.target?.id??g.target,cur=cry.find(c=>c.id===tid);
 if(!cur){const want=(B&&B.tgt&&cry.includes(B.tgt))?B.tgt:cry.slice().sort((x,y)=>dd(x)-dd(y))[0];g.target=want;return} // ล็อคโดนบอส/ไม่มีเป้า → เปลี่ยนเป้า ไม่ตี
 const d=dd(cur),db=boss?dd(boss):99,R=F.isReady;
 // กิ้งก่ายิงไกลได้ → ห้ามยืนใกล้บอส: บอส <9m ไม่ตี เดินถอยให้ห่างก่อน · ยืนยิงเสาในระยะ 12m (หยุดคำสั่งเดินของบอทบอส) ไกลกว่านั้นเดินเข้า 10m
 if(boss&&db<5){if(window.__stairStepTo&&now()-(window.__chmAway||0)>900){window.__chmAway=now();const bp=boss.root.position;let dx=p.x-bp.x,dz=p.z-bp.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;if(B)B.moveAt=now()+1200;window.__stairStepTo(p.x+dx*(16-db),p.z+dz*(16-db),1100)}return}
 if(!F.busy()&&now()-(window.__chmAt||0)>900){
  if(R('chm_bloodBurn2')&&cb.hp/cb.mhp>0.6&&(cb.mp/cb.mmp<0.3||(cb.sp??100)<25))return cast('chm_bloodBurn2','BloodBurn');
  if(d<=20&&R('chm_fatalStrike4')&&g.me.state?.actionState!=='attack')return cast('chm_fatalStrike4','FatalStrike (เสา)');
  if(d<=15&&db>5&&R('chm_rightStride2'))return cast('chm_rightStride2','RightStride (เสา)');
  if(d<=15&&db>5&&R('chm_leftStride2'))return cast('chm_leftStride2','LeftStride (เสา)');
 }
 if(d<=12&&B)B.moveAt=now();if(d>12&&window.__stairStepTo&&now()-(window.__cbApp||0)>1000){window.__cbApp=now();const q=cur.root.position,k=(d-10)/d;if(B)B.moveAt=now()+800;window.__stairStepTo(p.x+(q.x-p.x)*k,p.z+(q.z-p.z)*k,900);return}if(d<=21)press();
}catch(e){}}});
})();
// กิ้งก่า: ตัวกดตีรัวของเราเอง (ไม่ติดดีเลย์ 1.3 วิหลังกดสกิลแบบของเดิม) · ชั้น 2 โฟกัส FrostTower ทีละต้น (เลือดน้อยสุดในระยะ 21m)
(function(){
const T=window.__12t,g=T.game,hub=window.__hub,F=window.__shabuF,now=()=>Date.now();
let atkN=0,atkAt=0,lkAt=0,lkTry=0,lkFor=null;const V=T.THREE.Vector3;const losFrom=(x,y,z,t)=>{try{const q=t.root.position,a=new V(x,y+1.2,z),b=new V(q.x,q.y+1,q.z),d=a.distanceTo(b),h=g.place.map.linecast(a,b);return !(h&&h.distance!=null&&h.distance<d-0.8)}catch(e){return true}};const gridOk=(x,z,y)=>{const gr=g.place?.map?.grid;if(!gr)return true;const i=Math.floor((x-gr.x0)/gr.cell),j=Math.floor((z-gr.z0)/gr.cell);if(i<0||j<0||i>=gr.w||j>=gr.h)return false;const k=j*gr.w+i,N=gr.w*gr.h,L=gr.lower?gr.lower.length/N:0;const vs=[gr.data[k]];for(let l=0;l<L;l++)vs.push(gr.lower[l*N+k]);return vs.some(v=>v!=null&&!isNaN(v)&&Math.abs(v-y)<1)};const fixLos=(t,p)=>{const A=window.__shabuA;if(!window.__stairStepTo||now()-(window.__losMv||0)<1600||window.__navS?.busy)return true;const q=t.root.position;let best=null;for(const r of [6,9,12])for(let k=0;k<16;k++){const an=k*Math.PI/8,x=q.x+Math.cos(an)*r,z=q.z+Math.sin(an)*r;if(!gridOk(x,z,p.y))continue;if(!losFrom(x,p.y,z,t))continue;if(!losFrom(p.x,p.y,p.z,{root:{position:{x,y:p.y-0.2,z}}}))continue;const s=Math.hypot(x-p.x,z-p.z);if(!best||s<best.s)best={x,z,s}}if(!best)return false;window.__losMv=now();if(A){A.pauseUntil=Math.max(A.pauseUntil,now()+1700);A.log.push(new Date().toTimeString().slice(0,8)+' 👁️ ยิงติดกำแพง → ย้ายไปจุดที่เห็นเป้า ('+best.s.toFixed(0)+'m)')}window.__stairStepTo(best.x,best.z,1600);return true};
const press=()=>{const b=document.querySelector('.tc-attack');if(!b||now()-atkAt<240||now()<(window.__atkPauseUntil||0))return;atkAt=now();const o={bubbles:true,cancelable:true,pointerId:7500+atkN++%50,pointerType:'touch',isPrimary:false,button:0,clientX:1,clientY:1};b.setPointerCapture=()=>{};b.dispatchEvent(new PointerEvent('pointerdown',o));hub.t.set(hub.id++,{fn:()=>b.dispatchEvent(new PointerEvent('pointerup',o)),at:performance.now()+90})};
const space=()=>{const ev=t=>document.dispatchEvent(new KeyboardEvent(t,{key:' ',code:'Space',keyCode:32,which:32,bubbles:true,cancelable:true}));ev('keydown');hub.t.set(hub.id++,{fn:()=>ev('keyup'),at:performance.now()+60})};
/* กิ้งก่าล้ม (KO) → พอลุกได้กดสกิลกระโดด Stride ทันที (กระโดดแล้วปาป้าถอยให้เดิน) · จดสถานะท่าทางที่เจอไว้ที่ window.__asSeen เผื่อตรวจ */
if(window.__chmKoHub)hub.t.delete(window.__chmKoHub);window.__chmKoHub=hub.id++;
hub.t.set(window.__chmKoHub,{every:150,at:performance.now()+300,fn:()=>{try{const g=window.__12t?.game,m=g?.me;if(!m||m.cls!=='chameleon'||g.place?.kind!=='mission'||!F||!F.on)return;const as=String(m.state?.actionState||'');(window.__asSeen||(window.__asSeen={}))[as]=1;
 const down=/down|knock|fall|faint|^ko|lying|getup|stun/i.test(as)||(m.mko>0&&m.ko>=m.mko);const K=window.__chmKo||(window.__chmKo={});
 if(down){if(!K.down){K.down=1;K.at=now()}return}
 if(K.down&&now()-K.at<6000&&now()-(K.jAt||0)>700){const R=F.isReady;K.side=-(K.side||-1);const c=K.side>0?'chm_leftStride2':'chm_rightStride2',c2=K.side>0?'chm_rightStride2':'chm_leftStride2';const ok=R&&(R('chm_massShot2')?'chm_massShot2':R('chm_massShot1')?'chm_massShot1':R(c)?c:R(c2)?c2:null); /* โดด = MassShot ก่อน · ติดคูลค่อยวนซ้าย/ขวา */K.jAt=now();if(ok){K.down=0;F.cast(ok,'ล้มแล้วลุก → '+(ok.includes('mass')?'โดด MassShot':'วนหลบ'));const A=window.__shabuA;if(A)A.log.push(new Date().toTimeString().slice(0,8)+' 🦘 ล้ม → ลุกแล้ว'+(ok.includes('mass')?'โดด MassShot':'วน'+(ok.includes('left')?'ซ้าย':'ขวา')));return}}
 if(K.down&&now()-K.at>=6000)K.down=0}catch(e){}}});
if(window.__chmAtkHub)hub.t.delete(window.__chmAtkHub);window.__chmAtkHub=hub.id++;
hub.t.set(window.__chmAtkHub,{every:120,at:performance.now()+200,fn:()=>{try{
 if(g.me?.cls!=='chameleon'||g.place?.kind!=='mission'||!F||!F.on||F.dead||g.mState==='allhold')return;
 if(now()<(window.__shabuHold||0))return;if(window.__navS?.busy)return;/* กำลังนำทาง → ห้ามตี (ท่าตีทำให้ยืนนิ่ง นำทาง 'ติด → วางทางใหม่' วนไม่จบ) */const cb=g.me.combat;if(!cb||!(cb.hp>0))return;
 const acts=[...g.actors.values()];if(acts.some(a=>a&&/IceGod/.test(a.type||'')&&a.hp>0))return;
 const f=+((g.place?.map?.meta?.scene||'').match(/IceTower(\d+)$/)||[])[1]||0;if(!f||f===1||f===10)return;
 const p=g.me.root.position,dd=a=>Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z);
 const mons=acts.filter(a=>a&&a.kind==='monster'&&a.root&&a.hp>0&&a.ownerId!==g.me.id&&!/SnowMupo|FireGod/i.test(a.type||'')&&Math.abs(a.root.position.y-p.y)<3&&!(window.__skipPeng&&window.__skipPeng(a))/* ชั้นไล่ IceDemon: เมินแพนกวิ้นธรรมดา */);
 // ชั้นประตู: IceDemon หลังประตูที่ยังไม่เปิด/คนละระดับ ยิงไม่เข้า → ไม่ล็อค ให้บอทไปเปิดประตูก่อน
 if([4,5,7,8].includes(f)){for(let i=mons.length-1;i>=0;i--)if(/IceDemon/.test(mons[i].type||'')&&window.__demonOk&&!window.__demonOk(mons[i]))mons.splice(i,1)}
 let want=null;
 // ชั้น 7: ต้องฆ่า Papa Penguin (IcePenguin3) ครบ 3 ตัวก่อนประตูจะเปิด → ล็อค Papa ตัวใกล้สุด
 if(f===7){const pp=mons.filter(a=>/IcePenguin3/.test(a.type||'')&&dd(a)<=25).sort((x,y)=>dd(x)-dd(y));if(pp.length)want=pp[0];else{/* Papa อยู่ต่างชั้น → นำทางลงไปหา */const fp=acts.filter(a=>a&&a.root&&a.hp>0&&/IcePenguin3/.test(a.type||'')).sort((x,y)=>dd(x)-dd(y))[0];if(fp&&window.__nav&&!window.__navS?.busy&&now()-(window.__papaNav||0)>5000){window.__papaNav=now();const A5=window.__shabuA,q=fp.root.position;if(A5){A5.pauseUntil=now()+15000;A5.log.push(new Date().toTimeString().slice(0,8)+' 🧭 Papa Penguin อยู่ต่างชั้น ('+(q.y-p.y).toFixed(0)+'m) → นำทางไปหา')}window.__nav(q.x,q.y,q.z,'ไปหา Papa Penguin').finally(()=>{if(A5)A5.pauseUntil=now()+200});return}}}
 // ชั้น 2: ล็อคเสาแล้วยืนยิงรัว ไกลเกิน 14m เดินเข้าไป 10m ก่อน (ระหว่างยิงหยุดคำสั่งเดินของบอท) · ปิดสกิลโดด/หลบ
 window.__noJump=(f===2);if(f===2){const A2=window.__shabuA;const tw=mons.filter(a=>/FrostTower/.test(a.type||'')&&dd(a)<=35).sort((a,b)=>(dd(a)<=11?0:1)-(dd(b)<=11?0:1)||a.hp-b.hp||dd(a)-dd(b));if(tw.length){const w=tw[0],dw=dd(w);if(dw>11){if(window.__stairStepTo&&now()-(window.__chmApp||0)>1200&&!window.__navS?.busy){window.__chmApp=now();const q=w.root.position,k=(dw-8.5)/dw;if(A2)A2.pauseUntil=Math.max(A2.pauseUntil,now()+1300);window.__stairStepTo(p.x+(q.x-p.x)*k,p.z+(q.z-p.z)*k,1200)}return}if(A2)A2.pauseUntil=Math.max(A2.pauseUntil,now()+600);const tid2=g.target?.id??g.target;if(tid2!==w.id){g.target=w;return}if(!losFrom(p.x,p.y,p.z,w)){fixLos(w,p);return}const HB=window.__f2hit||(window.__f2hit={});if(HB.id!==w.id||w.hp<HB.hp-1){HB.id=w.id;HB.hp=w.hp;HB.at=now()}else if(now()-HB.at>2500&&window.__stairStepTo&&now()-(window.__chmApp||0)>1500){window.__chmApp=now();HB.at=now();const q=w.root.position;const ang=Math.atan2(p.z-q.z,p.x-q.x)+(Math.random()<.5?.8:-.8);const r=Math.max(3,dw-5);if(A2)A2.pauseUntil=Math.max(A2.pauseUntil,now()+1500);window.__stairStepTo(q.x+Math.cos(ang)*r,q.z+Math.sin(ang)*r,1400);return}press();return}}
 const tid=g.target?.id??g.target;let cur=mons.find(a=>a.id===tid);if(!cur&&tid!=null){const tt=g.actors.get(tid);if(tt&&/IceDemon/.test(tt.type||'')){g.target=null}}
 if(want&&cur!==want){g.target=want;return}
 if(!cur){const n=mons.filter(a=>dd(a)<=20).sort((x,y)=>dd(x)-dd(y));if(n.length){g.target=n[0]}const nm=mons.filter(a=>dd(a)<=28).sort((x,y)=>dd(x)-dd(y))[0];const A=window.__shabuA;if(nm&&dd(nm)>11&&Math.abs(nm.root.position.y-p.y)<0.8&&!/ไปประตู|นำทาง|ทางออก/.test((A?.log.at(-1)||''))&&window.__stairStepTo&&A&&now()-(window.__chmApp||0)>1500&&!window.__navS?.busy){window.__chmApp=now();const q=nm.root.position,d=dd(nm),k=(d-9)/d;A.pauseUntil=Math.max(A.pauseUntil,now()+1300);window.__stairStepTo(p.x+(q.x-p.x)*k,p.z+(q.z-p.z)*k,1200)}return}
 const lw=(window.__shabuA?.log.at(-1)||'').slice(9);if(/^(ไปประตู|ไปทางออก|ชั้น \d|🧭|ไปทุบ|เดินตรง|IceDemon (ต่างระดับ|อยู่อีกระดับ)|ไปหา|ข้ามบทพูด|ร่ายคริสตัล)/.test(lw)){/* ยืนนิ่งเกิน 2.5 วิ = เดินไม่ไปแล้ว → ปลดให้ตีได้ */const mv=g.me.state?.actionState==='run';if(mv)window.__holdStill=0;else if(!window.__holdStill)window.__holdStill=now();if(mv||now()-window.__holdStill<2500){window.__chmHold=1;return}}else window.__holdStill=0;window.__chmHold=0; // กำลังเดินไปประตู/ทางออก → ห้ามตี (ท่าตีกิ้งก่าทำให้ยืนนิ่ง เดินไม่ไป)
 // ระยะยิงจริงประมาณ 14m (เป้าไกลเกิน 11m เดินเข้า 8.5m) · ยิง 3 วิเลือดเป้าไม่ลด = โดนขอบ/กำแพงบัง → นำทาง A* ไปหาเป้า
 if(dd(cur)>11){const A3=window.__shabuA;if(window.__stairStepTo&&now()-(window.__chmApp||0)>900&&!window.__navS?.busy){window.__chmApp=now();const q=cur.root.position,d=dd(cur),k=(d-8.5)/d;if(A3)A3.pauseUntil=Math.max(A3.pauseUntil,now()+1100);window.__stairStepTo(p.x+(q.x-p.x)*k,p.z+(q.z-p.z)*k,1000)}return}
 {const NH=window.__nh||(window.__nh={});if(NH.id!==cur.id||cur.hp<NH.hp-1||(window.__hitAt?.[cur.id]||0)>NH.at/* โดนจริง (รวมโดนโล่) */){NH.id=cur.id;NH.hp=cur.hp;NH.at=now()}else if(now()-NH.at>3000&&window.__nav&&!window.__navS?.busy&&now()-(window.__nhNav||0)>4000){window.__nhNav=now();NH.at=now();const A4=window.__shabuA,q=cur.root.position;if(A4){A4.pauseUntil=now()+12000;A4.log.push(new Date().toTimeString().slice(0,8)+' 🧭 ยิง 3 วิไม่เข้า (กำแพง/ขอบบัง) → นำทางไปหา '+(cur.type||''))}window.__nav(q.x,q.y,q.z,'ไปหาเป้าหลังกำแพง').finally(()=>{if(A4)A4.pauseUntil=now()+200});return}}
 if(dd(cur)<=21&&!losFrom(p.x,p.y,p.z,cur)){const alt=mons.filter(m=>m!==cur&&dd(m)<=20&&losFrom(p.x,p.y,p.z,m)).sort((x,y)=>dd(x)-dd(y))[0];if(alt){g.target=alt;return}fixLos(cur,p);return}
 if(dd(cur)<=21)press();
}catch(e){}}});
})();
// ชั้น 3: ลำดับไอคอนคริสตัลบางรอบไม่ตรง → บอทยืนร่ายที่ต้นที่ใช้แล้ววนไม่จบ
// จำต้นที่ใช้แล้ว (ตัวนับขึ้นตอนยืนใกล้ต้นไหน / ร่าย 3 รอบตัวนับไม่ขึ้น) แล้วเปลี่ยนการเดินไปไอคอน → เดินไปต้นที่ยังไม่ใช้ที่ใกล้สุดแทน
(function(){
const T=window.__12t,g=T.game,hub=window.__hub;
const S={used:new Set,lastN:-1,sc:'',casts:{},tgt:null};window.__f3=S;
const crystals=()=>(g.place?.map?.meta?.interactables||[]).filter(i=>/FrostCrystal/.test(i.name));
if(!window.__f3Cap){window.__f3Cap=1;document.addEventListener('pointerdown',e=>{try{const w=e.target?.dataset?.walk;if(!w||!/^icon:/.test(w))return;if(!/IceTower3$/.test(g.place?.map?.meta?.scene||''))return;const t=window.__f3?.tgt;if(!t)return;const id='f3'+Date.now();g.actors.set(id,{id,root:{position:{x:t.pos[0],y:t.pos[1],z:t.pos[2]}}});e.target.dataset.walk='point:'+id;hub.t.set(hub.id++,{fn:()=>g.actors.delete(id),at:performance.now()+200})}catch(x){}},true)}
if(window.__f3Hub)hub.t.delete(window.__f3Hub);window.__f3Hub=hub.id++;
hub.t.set(window.__f3Hub,{every:400,at:performance.now()+400,fn:()=>{try{
 const sc=g.place?.map?.meta?.scene||'';if(!/IceTower3$/.test(sc)){if(S.sc){S.sc='';S.used.clear();S.casts={};S.lastN=-1;S.tgt=null}return}
 if(S.sc!==sc){S.sc=sc;S.used.clear();S.casts={};S.lastN=-1}
 const A=window.__shabuA,c=(window.__shabuHUD||{}).crystal,p=g.me?.root?.position;if(!A||!p)return;
 const cr=crystals().map(i=>({i,d:Math.hypot(i.pos[0]-p.x,i.pos[2]-p.z)})).sort((a,b)=>a.d-b.d);
 const near=cr[0]&&cr[0].d<3.5?cr[0].i.name:null,n=c?c.n:0;
 if(n>S.lastN){if(S.lastN>=0&&near)S.used.add(near);S.lastN=n;S.casts={}}
 const last=A.log.at(-1)||'';
 if(near&&/ร่ายคริสตัล/.test(last)&&S.lastLog!==last){S.lastLog=last;const k=near+'@'+n;S.casts[k]=(S.casts[k]||0)+1;if(S.casts[k]>=3&&!S.used.has(near)){S.used.add(near);A.log.push(new Date().toTimeString().slice(0,8)+' 💎 '+near+' ร่าย 3 รอบไม่ขึ้น → เปลี่ยนต้น')}}
 if(c&&n>=c.of){S.tgt=null;return}
 const nxt=cr.find(x=>!S.used.has(x.i.name));S.tgt=S.used.size?nxt?.i||null:null; // ยังไม่เคยพลาด = ปล่อยใช้ลำดับเดิมของบอท
}catch(e){}}});
})();
// กิ้งก่า: วนซ้าย/วนขวา (Left/RightStride) ช่วยย้ายมุมตอนยิงติดกำแพง → กดทุกครั้งที่คูลเสร็จ สลับซ้าย-ขวา เว้นช่วง 3 วิ (คูลนับแยกกัน)
// กดปุ่มตรง (ไม่ผ่านตัวเช็ค "กดติดไหม" ที่ทำให้ค้างสถานะกดสกิล) · ไม่กดตอนเดินไปประตู/ชั้น 2/บอสใกล้ <12m
(function(){
const T=window.__12t,g=T.game,hub=window.__hub,F=window.__shabuF,now=()=>Date.now();
const keyEv=(type,d)=>document.dispatchEvent(new KeyboardEvent(type,{key:d,code:'Digit'+d,keyCode:48+ +d,which:48+ +d,bubbles:true,cancelable:true}));
const slot=c=>{const s=[...document.querySelectorAll('.cmdbar .cmdslot[data-cmd]')];const i=s.findIndex(e=>e.dataset.cmd===c);if(i<0)return null;const e=s[i];const cd=parseFloat((e.querySelector('.cd')?.textContent||'').trim());return {i,ready:!(cd>0)&&!e.classList.contains('inactive')}};
let turn=0;
if(window.__strideHub)hub.t.delete(window.__strideHub);window.__strideHub=hub.id++;
hub.t.set(window.__strideHub,{every:250,at:performance.now()+300,fn:()=>{try{
 if(g.me?.cls!=='chameleon'||g.place?.kind!=='mission'||!F||!(F.on||window.__boss&&!window.__boss.dead&&[...g.actors.values()].some(x=>x&&/IceGod/.test(x.type||'')&&x.hp>0))/* ห้องบอส: บอทบอสปิด F.on แต่ยังต้องวน */||F.dead||g.mState==='allhold')return;
 const inB=[...g.actors.values()].some(a=>a&&/IceGod/.test(a.type||'')&&a.hp>0);if(window.__noJump||(window.__chmHold&&!inB))return;if(now()<(window.__shabuHold||0))return;
 if(now()-(window.__strideAt||0)<3000)return;
 const st=g.me.state?.actionState;if(!['standby','run','attack'].includes(st))return;
 const cb=g.me.combat;if(!cb||!(cb.hp>0))return;
 const t=g.target&&g.actors.get(g.target.id??g.target);if(!t||!(t.hp>0)||!t.root||t.kind==='player'||t.kind==='npc')return;
 const p=g.me.root.position,d=Math.hypot(t.root.position.x-p.x,t.root.position.z-p.z);if(d>24)return;
 const b=[...g.actors.values()].find(a=>a&&/IceGod/.test(a.type||'')&&a.hp>0);if(b&&Math.hypot(b.root.position.x-p.x,b.root.position.z-p.z)<7)return;
 const order=turn%2?['chm_rightStride2','chm_leftStride2']:['chm_leftStride2','chm_rightStride2'];
 /* หยุดตีชั่วคราว รอท่าตีจบ แล้วกดวน (ตอนตีค้างเกมไม่รับปุ่มสกิล) + เช็คคูลดาวน์ว่าติดจริง */if(window.__strideBusy)return;/* แถบสกิลถูกสลับไปหน้าอื่น (ยา/อีโมต) → กด Tab กลับหน้าสกิล */if(!slot('chm_leftStride2')&&!slot('chm_rightStride2')){if(now()-(window.__tabAt||0)>1500){window.__tabAt=now();const ev=t=>document.dispatchEvent(new KeyboardEvent(t,{key:'Tab',code:'Tab',keyCode:9,which:9,bubbles:true,cancelable:true}));ev('keydown');setTimeout(()=>ev('keyup'),60)}return}for(const c of order){const s=slot(c);if(!s||!s.ready)continue;if(c==='chm_rightStride2'&&cb.mp<6)continue;window.__strideBusy=true;window.__strideAt=now();window.__atkPauseUntil=now()+1400;turn++;(async()=>{try{const sl=ms=>new Promise(r=>setTimeout(r,ms));const t1=now();while(now()-t1<1000&&g.me.state?.actionState==='attack')await sl(50);await sl(60);const el=[...document.querySelectorAll('.cmdbar .cmdslot[data-cmd]')][s.i];const dg=s.i<9?String(s.i+1):'0';keyEv('keydown',dg);setTimeout(()=>keyEv('keyup',dg),80);let ok=false;const t2=now();while(now()-t2<700){await sl(100);if(parseFloat((el.querySelector('.cd')?.textContent||'').trim())>0){ok=true;break}}if(!ok){const r=el.getBoundingClientRect();const o={bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2,pointerId:1,pointerType:'mouse',button:0};el.dispatchEvent(new PointerEvent('pointerdown',o));await sl(70);el.dispatchEvent(new PointerEvent('pointerup',o));el.dispatchEvent(new MouseEvent('click',o));const t3=now();while(now()-t3<600){await sl(100);if(parseFloat((el.querySelector('.cd')?.textContent||'').trim())>0){ok=true;break}}}const A=window.__shabuA;if(ok){window.__strideN++;if(A)A.log.push(new Date().toTimeString().slice(0,8)+' 🔄 '+c.slice(4,-1)+' (วนหามุมยิง)')}else{window.__strideAt=now()-2000;window.__strideFail=(window.__strideFail||0)+1}}catch(e){}finally{window.__atkPauseUntil=0;window.__strideBusy=false}})();return}
}catch(e){}}});
})();
// อ่านความคืบหน้าภารกิจจากกล่องภารกิจบนจอ (กันกรณีฉีดบอทกลางด่านแล้วไม่รู้ว่าเปิดประตูไปกี่บาน)
(function(){const hub=window.__hub;if(window.__qbHub)hub.t.delete(window.__qbHub);window.__qbHub=hub.id++;hub.t.set(window.__qbHub,{every:1000,at:performance.now()+100,fn:()=>{try{const H=window.__shabuHUD;if(!H)return;for(const e of document.querySelectorAll('.qb-obj')){const s=e.innerText||'';const m=s.match(/(\d+)\s*\/\s*(\d+)/);if(!m)continue;const key=/ประตู|gate/i.test(s)?'ice-gates':/คริสตัล|crystal/i.test(s)?'crystal':/ปีศาจ|demon/i.test(s)?'demon':null;if(!key)continue;const n=+m[1],of=+m[2];if(!H[key]||H[key].n!==n||H[key].of!==of)H[key]={n,of,at:Date.now()}}}catch(e){}}})})();
// ===== ลูปอัตโนมัติ: กลับเมือง → เช็คยา (>30 ทุกชนิด ยกเว้น Salve) → เดินไปหา Penne → คีห้อง 972 → เริ่มด่าน → วน =====
(function(){
const T=window.__12t,g=T.game,hub=window.__hub,now=()=>Date.now();
if(window.__loop){window.__loop.dead=true;hub.t.delete(window.__loop.iv)}
const P={on:true,dead:false,log:[],st:'idle',townAt:0,tries:0,last:'',runs:0,need:30,mission:972};window.__loop=P;
const say=s=>{if(P.last===s)return;P.last=s;const t=new Date().toTimeString().slice(0,8)+' 🔁 '+s;P.log.push(t);if(P.log.length>80)P.log.shift();const A=window.__shabuA;if(A?.log)A.log.push(t)};
const POTS={f_hpp5:'HP5',f_mpp5:'MP5',f_ton1:'Angel',f_ton2:'Resilient'};
const cnt=id=>(g.char?.bag||[]).reduce((a,b)=>a+(b&&b.id===id?(b.n||1):0),0);
const potsOk=()=>{const low=Object.keys(POTS).filter(k=>!(k==='f_mpp5'&&g.me?.cls==='chameleon')).filter(k=>cnt(k)<=P.need);return{ok:!low.length,low:low.map(k=>POTS[k]+' '+cnt(k))}};
const walkKey=k=>{const pl=document.querySelector('.am-view');if(!pl)return false;pl.setPointerCapture=()=>{};const el=document.createElement('i');el.dataset.walk=k;pl.appendChild(el);const o={bubbles:true,pointerId:9081,button:0,isPrimary:true,clientX:1,clientY:1};try{el.dispatchEvent(new PointerEvent('pointerdown',o));el.dispatchEvent(new PointerEvent('pointerup',o))}finally{el.remove()}return true};
const penne=()=>(g.place?.map?.meta?.npcs||[]).find(n=>n.name==='IcePenguin');
const distP=()=>{const n=penne(),p=g.me?.root?.position;if(!n||!p)return 99;return Math.hypot(n.pos[0]-p.x,n.pos[2]-p.z)};
const stop=(why)=>{P.on=false;P.st='stopped';P.stopAt=now();P.stopWhy=why;say('⛔ หยุดลูป: '+why+' (จะเช็คใหม่เองทุก 20 วิ)');try{document.title='⛔ '+why}catch(e){}};
P.start=()=>{P.on=true;P.st='idle';P.townAt=now();P.tries=0;say('เปิดลูป')};
P.stop=()=>{P.on=false;P.st='stopped';P.stopAt=0;say('ปิดลูป')};
const tick=()=>{if(P.dead)return;const kind=g.place?.kind;
 /* ลูปหยุดเพราะกุญแจหมด/ยาไม่พอ/คีห้องไม่ติด → ไม่ต้องรีโหลดหน้า: อยู่เมืองแล้วเช็คใหม่ทุก 20 วิ ของพร้อมเมื่อไหร่วนต่อเอง (ปิดเองด้วย P.stop() จะไม่กลับมาเปิด) */
 if(!P.on){if(P.st==='stopped'&&P.stopAt&&kind==='town'&&now()-P.stopAt>20000&&now()-(P.reAt||0)>20000){P.reAt=now();const keyOk=P.mission!==972||cnt('k_dun2')>0,c=potsOk();if(keyOk&&c.ok){P.stopAt=0;try{document.title='TailsX'}catch(e){}P.start();say('ของพร้อมแล้ว → วนต่อ')}}if(!P.on)return}
 if(kind==='mission'){if(P.st!=='inRun'){P.st='inRun';P.runs++;P.tries=0;say('เข้าด่านแล้ว (รอบที่ '+P.runs+')')}return}
 if(kind!=='town'||!g.me?.root)return;
 if(P.st==='inRun'||P.st==='idle'&&!P.townAt){P.st='town';P.townAt=now();say('กลับเมืองแล้ว รอเก็บของ/โหลด 10 วิ');return}
 if(P.st==='idle'){P.st='town'}
 if(now()-P.townAt<10000)return;
 if([...document.querySelectorAll('.cg-pick, .cg-cellpick, [data-testid=lootroll]')].some(e=>e.offsetParent))return; // ยังอยู่หน้าเก็บของ
 const r=g.room;
 if(P.st==='town'){const bag=(g.char?.bag||[]).filter(Boolean);if(!bag.length||Object.keys(POTS).every(k=>cnt(k)===0)&&now()-P.townAt<60000){say('รอโหลดกระเป๋า...');return}if(P.mission===972&&cnt('k_dun2')<1){return stop('ไม่มีกุญแจ Ice Shabu-Shabu (k_dun2) ในกระเป๋า')}const c=potsOk();if(!c.ok){if(!P.lowAt)P.lowAt=now();if(now()-P.lowAt<8000)return;P.lowAt=0;return stop('ยาไม่พอ ('+c.low.join(', ')+')')}P.lowAt=0;say('ยาพอ ('+Object.keys(POTS).filter(k=>!(k==='f_mpp5'&&g.me?.cls==='chameleon')).map(k=>POTS[k]+' '+cnt(k)).join(', ')+') → ไปหา Penne');P.st='walk';P.walkAt=now();P.wk=0}
 if(P.st==='walk'){if(!penne()){say('ไม่เจอ Penne ในฉากนี้ ('+(g.place?.scene)+') → คีห้องเลย');P.st='create';return}
  if(distP()<4||now()-P.walkAt>40000){P.st='create';P.cAt=0;return}
  if(now()-(P.wk||0)>2500){P.wk=now();walkKey('npc:IcePenguin');say('เดินไปหา Penne ('+distP().toFixed(0)+'m)')}return}
 if(P.st==='create'){if(r&&r.mission===P.mission&&r.state==='open'){P.st='start';P.sAt=0;return}
  if(r&&r.mission!==P.mission){T.net.send({t:'mLeave'});return}
  if(now()-(P.cAt||0)>4000){P.cAt=now();P.tries++;if(P.tries>5)return stop('คีห้องไม่ได้');T.net.send({t:'mCreate',mission:P.mission,loot:0,priv:true});say('คีห้อง '+P.mission+' (ส่วนตัว)')}return}
 if(P.st==='start'){if(!r){P.st='create';return}if(r.state!=='open')return;
  if(now()-(P.sAt||0)>5000){P.sAt=now();P.tries++;if(P.tries>8)return stop('กดเริ่มด่านไม่ติด');T.net.send({t:'mStart'});say('กดเริ่มด่าน')}return}
};
P.iv=hub.id++;hub.t.set(P.iv,{every:1000,at:performance.now()+1000,fn:()=>{try{tick()}catch(e){say('err '+e.message)}}});
say('ระบบลูปพร้อม');
})();
    }
    const live = () => window.__shabuA && !window.__shabuA.dead;
    const mmss = ms => Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');
    const PRICE = { f_ton2: 4000, f_ton1: 3000, f_hpp5: 800, f_mpp5: 800, f_qhp1: 70000 };
    MODS.push({
      id: 'shabu', tab: 'ชาบู', title: 'ชาบู ตุ่น/กิ้งก่า (Frozen Tower 972)',
      def: {},
      blank: () => ({ runs: 0 }),
      settings: () => `<div style="color:#9ab;font-size:11px">ใช้ได้กับตุ่นและกิ้งก่า (บอทดูอาชีพเอง) · กด ▶ เริ่ม เปิดค้างไว้ แล้วคีห้อง/กดเริ่มด่านชาบูเอง (ต้องมีบัตร) พอเข้าด่าน บอทเล่นเองชั้น 1–9 ถึงห้องพักชั้น 10 แล้วเดินเข้าห้องบอสเอง (เฟส 1 ทุบคริสตัล 6 ต้น / เฟส 2 ยืนไกลวางป้อมให้เทพไฟสู้) · ตาต่อไปเข้าด่านใหม่บอทเริ่มเองอีก · ต้องมีสกิลตุ่นครบบนแถบลัด และยา Salve / HP5 / MP5 / Angel / Resilient / อาหาร ในกระเป๋า</div>`,
      attach(c) { if (!ctx) ctx = c; },
      start(c) {
        ctx = c;
        if (!window.__12t?.renderer) return 'รอเกมโหลดก่อน';
        if (!live()) engine();
        const A = window.__shabuA, F = window.__shabuF, S = window.__shabu;
        if (A) { A.on = true; A.pauseUntil = 0; A.restAt = 0; } if (F) F.on = true; if (S) S.on = true;
        return null;
      },
      async step() {
        const A = window.__shabuA, g = C.G();
        const sc = g?.place?.map?.meta?.scene || '', m = sc.match(/IceTower(\d+)$/);
        if (!m) C.say('รอเข้าด่านชาบู… (คีห้อง/กดเริ่มเองได้เลย)');
        else if (+m[1] === 10) C.say('✅ ถึงห้องพักชั้น 10 แล้ว รอคนมาเล่นต่อ');
        else C.say(`ชั้น ${m[1]}/10 · ${(A?.log?.at(-1) || '').slice(9)}`);
        await C.sleep(1000);
      },
      onStop() { try { window.__shabuStop && window.__shabuStop(); if (window.__boss) { window.__boss.dead = true; for (const k of ['iv','ui','ent']) if (window.__boss[k]) window.__hub.t.delete(window.__boss[k]); } if (window.__loop) { window.__loop.dead = true; window.__hub.t.delete(window.__loop.iv); } for (const k of ['__cryHub','__padHub','__chopHub','__towerHub','__rlHub','__chmHub','__chmBossHub','__qbHub','__chmAtkHub','__f3Hub','__strideHub','__zsHub','__f3uHub','__cryNearHub','__closeHub','__skipPHub','__f6pHub','__immHub','__p1Hub']) if (window[k]) { window.__hub.t.delete(window[k]); window[k] = null; } document.getElementById('shabu-hide')?.remove(); } catch (e) {} },
      info() {
        const A = window.__shabuA, S = window.__shabu;
        if (!A) return 'ยังไม่เริ่ม';
        const u = S?.uses || {}, tot = Object.entries(u).reduce((a, [k, v]) => a + v * (PRICE[k] || 0), 0), ns = tot - (u.f_qhp1 || 0) * PRICE.f_qhp1;
        let runs = []; try { runs = JSON.parse(localStorage.getItem('shabu.runs') || '[]'); } catch (e) {}
        let h = []; try { h = JSON.parse(localStorage.getItem('shabu.hist') || '[]'); } catch (e) {}
        const W = h.filter(r => r.res === 'win').length, Lz = h.length - W, D = h.reduce((a, r) => a + (r.d || 0), 0);
        const stat = h.length ? `<b>ลงไป ${h.length} ตา · ชนะ ${W} · แพ้ ${Lz} (${Math.round(W / h.length * 100)}%) · ตายรวม ${D} ครั้ง</b><br>`
          + h.slice(-6).reverse().map(r => `${r.res === 'win' ? '✅' : '❌'} ${mmss(r.ms)} · ถึงชั้น ${r.fl}${r.d ? ` · ตาย ${r.d} (ชั้น ${r.dfl.join(',')})` : ''}${r.why ? ' · ' + C.esc(r.why) : ''}`).join('<br>') + '<br>' : '';
        return stat + (A.runStart ? `เวลาตานี้: ${mmss((A.runEnd || Date.now()) - A.runStart)}${A.runEnd ? ' ✓' : ''}<br>` : '')
          + (runs.length ? `ตาล่าสุด: ${runs.slice(-5).map(r => mmss(r.ms)).join(', ')}<br>` : '')
          + `ค่ายาตานี้: ${tot.toLocaleString()} Gil · ไม่นับ Salve ${ns.toLocaleString()}`;
      },
      mini: () => { const sc = C.G()?.place?.map?.meta?.scene || '', m = sc.match(/IceTower(\d+)$/); return m ? `ชาบู ชั้น ${m[1]}` : 'ชาบู รอเข้าด่าน'; },
    });
  })();
  // =====================================================================
  //  เปลือก: กล่องบอท + เลือกด่าน + ตัวรันโมดูล (ทำงานทีละโมดูล, error ไม่ลามข้ามโมดูล)
  // =====================================================================
  const OLD = { __s13Bot: 'ขาย 13/6', __f15Bot: 'แร่ 15/6', __tbBot: 'ป้อม 1/5', __swBot: 'ลูกน้องเปลี่ยนตัว', __bladeFarm: 'Broken Blade', __txLeader: 'ปาร์ตี้', __boBot: 'เปิดกล่อง' };
  const oldBots = () => Object.keys(OLD).filter(k => window[k]).map(k => OLD[k]);
  const modById = id => MODS.find(m => m.id === id) || MODS[0];
  const cfgCache = {}, stCache = {};
  const cfgOf = m => cfgCache[m.id] ||= Object.assign(JSON.parse(JSON.stringify(m.def || {})), C.lsJ('cfg.' + m.id, {}));
  const stOf = m => stCache[m.id] ||= Object.assign({ ms: 0, resumes: 0 }, m.blank(), C.lsJ('st.' + m.id, {}));
  const saveCfg = m => C.ls('cfg.' + m.id, JSON.stringify(cfgOf(m)));
  const saveSt = m => C.ls('st.' + m.id, JSON.stringify(stOf(m)));
  let gcfg = Object.assign({ resume: 3 }, C.lsJ('global', {}));
  C.resumeSec = Math.max(1, Math.min(60, +gcfg.resume || 3));

  let cur = modById(C.ls('cur') || 'f156');
  let on = false, runToken = 0, stopArm = 0;
  const ctxOf = m => ({
    get cfg() { return cfgOf(m); },
    saveCfg: () => saveCfg(m),
    get st() { return stOf(m); },
    save: () => saveSt(m),
    ms: () => stOf(m).ms,
    stop: msg => stopBot(msg),
  });
  C.onResume = () => { stOf(cur).resumes++; saveSt(cur); };

  async function startBot() {
    if (on) return;
    const old = oldBots();
    if (old.length) { C.say(`⚠ ปิดบอทตัวเดี่ยวใน Tampermonkey ก่อน: ${old.join(', ')} (เปิดซ้อนกันจะแย่งกันกด)`); return; }
    if (!C.G()?.place) { C.say('รอเกมโหลดก่อน'); return; }
    const m = cur, ctx = ctxOf(m);
    const err = m.start(ctx);
    if (err) { C.say(err); return; }
    on = true; C.ls('on', '1'); C.curId = m.id;
    const my = ++runToken;
    aliveFn = () => on && runToken === my;
    C.say('เริ่ม ' + m.title);
    let errs = 0;
    while (C.alive()) {
      try { await m.step(ctx); errs = 0; }
      catch (e) {
        errs++; console.error('[TailsX บอทรวม]', m.id, e);
        C.say(`error (${errs}/6): ${e.message}`);
        if (errs >= 6) { stopBot(`⚠ ${m.title} error ซ้ำหลายครั้ง บอทหยุดเฉพาะด่านนี้: ${e.message}`); break; }
        await C.sleep(1500);
      }
      await C.sleep(400);
    }
  }
  function stopBot(msg) {
    if (!on) { if (msg) C.say(msg); return; }
    on = false; C.ls('on', '0'); runToken++;
    try { cur.onStop?.(); } catch (e) {}
    C.keyW(false);
    C.say(msg || 'หยุดแล้ว');
  }
  // เวลาบอท
  let lastT = Date.now();
  setInterval(() => { const now = Date.now(), dt = now - lastT; lastT = now; if (on && C.G()?.place) { stOf(cur).ms += Math.min(dt, 5000); saveSt(cur); } }, 1000);

  // ---------- หน้าต่าง ----------
  const css = document.createElement('style');
  css.textContent = `
  #aio-bot{position:fixed;right:8px;top:120px;z-index:99999;background:rgba(14,18,24,.93);color:#e6eef5;font:12px/1.45 sans-serif;padding:8px 10px;border-radius:9px;border:1px solid #4a7a9a;width:286px;user-select:none;max-height:82vh;overflow:auto;box-shadow:0 2px 10px #0007}
  #aio-bot button{font:inherit;cursor:pointer}
  #aio-bot input,#aio-bot select{background:#1c2630;color:#e6eef5;border:1px solid #4a7a9a;border-radius:4px;padding:1px 4px;font:inherit}
  #aio-bot .hd{display:flex;align-items:center;gap:6px}
  #aio-bot .ttl{cursor:move;touch-action:none;font-weight:bold;flex:1;white-space:nowrap;padding:2px 0}
  #aio-bot .mn{background:#1c2630;color:#e6eef5;border:1px solid #4a7a9a;border-radius:4px;padding:0 7px;font-size:13px;line-height:18px}
  #aio-bot .tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin:6px 0}
  #aio-bot .tabs button{background:#1c2630;color:#cfe;border:1px solid #35566b;border-radius:5px;padding:3px 0}
  #aio-bot .tabs button.cur{background:#2a7a9a;color:#fff;border-color:#7fd3ff;font-weight:bold}
  #aio-bot .roles{display:flex;gap:3px;margin-bottom:5px}
  #aio-bot .roles button{flex:1;background:#1c2630;color:#cfe;border:1px solid #35566b;border-radius:5px;padding:2px 0;font-size:11px}
  #aio-bot .roles button.cur{background:#3a6a3a;color:#fff;border-color:#8d8}
  #aio-bot .go{width:100%;padding:5px;margin-bottom:6px;border:0;border-radius:6px;color:#fff;font-weight:bold}
  #aio-bot .st{color:#7fd3ff;margin-top:4px}
  #aio-bot .lnk a{color:#9ab;cursor:pointer;font-size:11px}
  #aio-bot .cfg{display:none;margin-top:6px;padding-top:6px;border-top:1px solid #4a7a9a}
  #aio-bot .warn{color:#fb8;font-size:11px;margin-top:3px}
  #aio-bot .info button{background:#1c2630;color:#e6eef5;border:1px solid #4a7a9a;border-radius:4px;padding:1px 6px;margin-top:3px}`;
  document.head.appendChild(css);
  const box = document.createElement('div');
  box.id = 'aio-bot';
  box.innerHTML = `<div class="hd"><span class="ttl" title="ลากเพื่อย้าย">⠿ TailsX ชาบู (ตุ่น/กิ้งก่า) <span style="color:#9ab;font-weight:normal">v${VERSION}</span></span><span class="mini" style="display:none;white-space:nowrap;font-size:11px;cursor:pointer"></span><button class="mn">–</button></div>
  <div class="body">
    <div class="tabs">${MODS.map(m => `<button data-tab="${m.id}">${m.tab}</button>`).join('')}</div>
    <div class="mt" style="font-weight:bold;margin-bottom:3px"></div>
    <div class="roles"></div>
    <button class="go"></button>
    <div class="info"></div>
    <div class="st"></div>
    <div class="warn"></div>
    <div class="lnk" style="margin-top:4px"><a data-l="cfg">⚙ ตั้งค่า</a> · <a data-l="skip">ข้ามไปขั้นถัดไป</a> · <a data-l="rst">ล้างสถิติ</a></div>
    <div class="cfg"><div class="mcfg"></div>
      <div style="margin-top:6px;padding-top:4px;border-top:1px dashed #35566b">ทุกด่าน: <label>โดนแตะจอแล้วให้ออโต้ทำต่อใน <input class="gres" type="number" min="1" max="60" style="width:40px"> วิ</label></div>
    </div>
  </div>`;
  const mount = () => { if (!document.getElementById('aio-bot')) window.__txL().appendChild(box); };
  mount(); setInterval(mount, 3000);
  const q = s => box.querySelector(s);

  // ย่อ/ขยาย + ลาก (จำค่า)
  let mini = C.ls('minV') == null ? innerWidth < 900 : C.ls('minV') === '1';
  const clampPos = () => { const r = box.getBoundingClientRect(); if (box.style.left) { box.style.left = Math.max(0, Math.min(innerWidth - r.width, parseFloat(box.style.left))) + 'px'; box.style.top = Math.max(0, Math.min(innerHeight - Math.min(r.height, 40), parseFloat(box.style.top))) + 'px'; } };
  const applyMini = () => { q('.body').style.display = mini ? 'none' : ''; q('.mini').style.display = mini ? '' : 'none'; q('.mn').textContent = mini ? '＋' : '–'; box.style.width = mini ? 'auto' : '286px'; box.style.padding = mini ? '3px 6px' : '8px 10px'; box.style.overflow = mini ? 'visible' : 'auto'; clampPos(); };
  q('.mini').onclick = () => { mini = false; C.ls('minV', '0'); applyMini(); };
  q('.mn').onclick = e => { e.stopPropagation(); mini = !mini; C.ls('minV', mini ? '1' : '0'); applyMini(); };
  try { const pos = C.lsJ('pos', null); if (pos) { box.style.right = 'auto'; box.style.left = pos.x + 'px'; box.style.top = pos.y + 'px'; } } catch (e) {}
  addEventListener('resize', clampPos);
  { const h = q('.ttl'); let d = null;
    h.addEventListener('pointerdown', e => { const r = box.getBoundingClientRect(); d = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId }; h.setPointerCapture?.(e.pointerId); e.preventDefault(); e.stopPropagation(); });
    h.addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; box.style.right = 'auto'; box.style.left = (e.clientX - d.dx) + 'px'; box.style.top = (e.clientY - d.dy) + 'px'; clampPos(); e.stopPropagation(); });
    const end = e => { if (!d) return; d = null; C.ls('pos', JSON.stringify({ x: parseFloat(box.style.left) || 0, y: parseFloat(box.style.top) || 0 })); e.stopPropagation(); };
    h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end); }
  ['pointerdown', 'mousedown', 'touchstart', 'wheel'].forEach(t => box.addEventListener(t, e => e.stopPropagation(), { passive: true }));
  ['keydown', 'keyup', 'keypress'].forEach(t => box.addEventListener(t, e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) e.stopPropagation(); }));

  // เลือกด่าน / บทบาท / ตั้งค่า
  function renderMod() {
    box.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('cur', b.dataset.tab === cur.id));
    q('.mt').textContent = cur.title;
    const c = cfgOf(cur);
    try { cur.attach?.(ctxOf(cur)); } catch (e) {}
    q('.roles').innerHTML = (cur.roles || []).map(([id, lb]) => `<button data-role="${id}" class="${c.role === id ? 'cur' : ''}">${lb}</button>`).join('');
    q('.roles').style.display = cur.roles ? '' : 'none';
    q('.mcfg').innerHTML = cur.settings(c) || '';
    bindCfg();
    lastInfo = '';
  }
  function bindCfg() {
    const m = cur, c = cfgOf(m);
    q('.mcfg').querySelectorAll('[data-c]').forEach(el => {
      const k = el.dataset.c; el.value = c[k] ?? '';
      el.onchange = () => { c[k] = el.type === 'number' ? +el.value : el.value; saveCfg(m); };
    });
    q('.mcfg').querySelectorAll('[data-cb]').forEach(el => { const k = el.dataset.cb; el.checked = !!c[k]; el.onchange = () => { c[k] = el.checked; saveCfg(m); }; });
    q('.mcfg').querySelectorAll('[data-keep]').forEach(el => { el.onchange = () => { c.keep = [...q('.mcfg').querySelectorAll('[data-keep]:checked')].map(x => x.dataset.keep); saveCfg(m); }; });
  }
  box.addEventListener('click', e => {
    const t = e.target.closest('[data-tab],[data-role],[data-l],[data-act]'); if (!t) return;
    if (t.dataset.tab) {
      if (t.dataset.tab === cur.id) return;
      if (on && !confirm('บอทกำลังทำงาน เปลี่ยนด่านจะหยุดบอทก่อน ตกลงไหม?')) return;
      stopBot('เปลี่ยนด่าน');
      cur = modById(t.dataset.tab); C.ls('cur', cur.id); renderMod();
    } else if (t.dataset.role) {
      if (on) { C.say('หยุดบอทก่อนเปลี่ยนบทบาท'); return; }
      cfgOf(cur).role = t.dataset.role; saveCfg(cur); renderMod();
    } else if (t.dataset.l === 'cfg') { const el = q('.cfg'); el.style.display = el.style.display === 'block' ? 'none' : 'block'; }
    else if (t.dataset.l === 'skip') { if (cur.skip) C.say('ข้ามไป: ' + cur.skip()); else C.say('ด่านนี้ไม่มีขั้นให้ข้าม'); }
    else if (t.dataset.l === 'rst') { if (confirm(`ล้างสถิติ ${cur.title}?`)) { stCache[cur.id] = Object.assign({ ms: 0, resumes: 0 }, cur.blank()); saveSt(cur); } }
    else if (t.dataset.act) cur.act?.(t.dataset.act);
  });
  q('.gres').value = C.resumeSec;
  q('.gres').onchange = e => { C.resumeSec = Math.max(1, Math.min(60, +e.target.value || 3)); e.target.value = C.resumeSec; gcfg.resume = C.resumeSec; C.ls('global', JSON.stringify(gcfg)); };
  // ปุ่มเริ่ม/หยุด: กันเผลอแตะ ต้องแตะ "หยุด" ซ้ำภายใน 2 วิ
  q('.go').onclick = () => {
    if (!on) { startBot(); return; }
    if (Date.now() - stopArm > 2000) { stopArm = Date.now(); return; }
    stopArm = 0; stopBot();
  };

  let lastInfo = '';
  setInterval(() => {
    const go = q('.go');
    go.textContent = on ? (Date.now() - stopArm < 2000 ? 'แตะอีกครั้งเพื่อหยุด' : '■ หยุด') : '▶ เริ่ม';
    go.style.background = on ? '#a33' : '#2a7a9a';
    const st = stOf(cur);
    let html = '';
    try { html = cur.info(ctxOf(cur)); } catch (e) { html = 'แสดงข้อมูลไม่ได้: ' + C.esc(e.message); }
    html = `เวลาบอท: ${C.hms(st.ms)} · ออโต้โดนขัดแล้วกู้คืน ${st.resumes} ครั้ง<br>` + html;
    if (html !== lastInfo) { q('.info').innerHTML = html; lastInfo = html; }
    q('.st').textContent = on ? C.status : (C.status || 'หยุดอยู่');
    const old = oldBots();
    q('.warn').textContent = old.length ? `⚠ เปิดบอทตัวเดี่ยวซ้อนอยู่: ${old.join(', ')} — ปิดใน Tampermonkey ก่อนใช้บอทรวม` : '';
    let mn = ''; try { mn = cur.mini?.() || ''; } catch (e) {}
    q('.mini').innerHTML = `<span style="color:${on ? '#5d5' : '#888'}">●</span> ${cur.tab} · ${on ? C.esc(mn) : 'หยุด'}`;
  }, 700);

  renderMod(); applyMini();
  // เปิดค้างไว้ก่อนรีเฟรช → เริ่มต่อเองเมื่อเกมโหลดเสร็จ
  if (C.ls('on') === '1') { C.ls('on', '0'); const t = setInterval(() => { if (C.G()?.place && C.G()?.char) { clearInterval(t); setTimeout(startBot, 1500); } }, 1000); }
})();
  };
  // ===================== โหมด nemesis: TailsX_Nemesis =====================
  MOD.nemesis = function () {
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

  const cfg = { on: ls('on') === '1', leader: ls('leader') || '', wing: ls('wing') !== '0', pots: ls('pots') !== '0', revive: ls('revive') !== '0', buff: ls('buff') !== '0', heal: ls('heal') !== '0', dodge: ls('dodge') !== '0', ret: ls('ret') || 'guild', mode: ls('mode') || 'follow', lobby: ls('lobby') || 'join', host: ls('host') || '', team: ls('team') || '', mis: ls('mis') || '947', atk: ls('atk') !== '0', pacify: ls('pacify') !== '0' };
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
    const LT = T.LOOT = { want: ['m_spm7'], on: true, lead: 300, gap: 90, span: 20000, log: [], got: 0, lost: 0, cur: null, errs: [] };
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
      setTimeout(() => fire(job), late ? 120 : LT.gap);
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
            const wait = Math.max(0, open - LT.lead);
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
          if (m.result === 2) { LT.got++; if (qi >= 0) j.q.splice(qi, 1); j.pauseUntil = Date.now() + 500 * Math.min(5, j.rows || 5) + 120; }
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
    const J = T.JOIN = { bl: new Map(), at: 0, joinedAt: 0, every: 1500, n: 0, busy: false, near: 2.6, walking: false };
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
      if (g.place.kind === 'mission') { J.joinedAt = 0; return; }
      if (T.LOOT?.busy?.()) return;
      const now = Date.now(), me = g.char?.name;
      // ห้องค้างในเครื่อง (เรากดออกเองแล้วแต่เกมยังจำห้องไว้) → ถ้าไม่มีที่นั่งเรา หรือนับถอยหลังค้างเกิน 3 วิ → เช็กกับเซิร์ฟ
      let rm = g.room && g.room.id !== J.ghost && g.room.players?.some(x => x.name === me) ? g.room : null;
      if (rm && rm.state !== 'open') { if (!J.cdAt || J.cdRoom !== rm.id) { J.cdAt = now; J.cdRoom = rm.id; } if (now - J.cdAt > 3000) { J.cdAt = now; try { const r = await net.request({ t: 'mList' }, ['mList']); const x = (r?.rooms || []).find(y => y.id === rm.id); if (!x || !x.players?.some(y => y.name === me)) { J.ghost = rm.id; rm = null; say('ออกจากห้องแล้ว → หาห้องใหม่'); } } catch (e) {} } }
      if (rm) {
        if (!mis().includes(Number(rm.mission))) { if (now - J.at > 3000) { J.at = now; net.send({ t: 'mLeave' }); say('ห้องนี้ไม่ใช่เนเมซิส → ออก'); } return; }
        if (!J.joinedAt) J.joinedAt = now;
        const seat = rm.players?.find(x => x.name === me);
        if (rm.state === 'open' && rm.players?.[0]?.name === me) {   // คนอื่นออกหมด เหลือเราเป็นเจ้าของ → ออกไปหาห้องใหม่
          if (now - J.at > 3000) { J.at = now; J.bl.set(rm.id, now); net.send({ t: 'mLeave' }); say('กลายเป็นเจ้าของห้อง → ออกไปหาห้องใหม่'); }
          return;
        }
        if (rm.state === 'open' && seat && !seat.ready && now - J.at > 3000) { J.at = now; net.send({ t: 'mReady', on: true }); say('เข้าห้องแล้ว → กดพร้อม'); return; }
        say(rm.state === 'open' ? `รอหัวห้อง ${rm.owner} กดเริ่ม (${rm.players?.length || '?'}/${rm.cap || '?'})` : 'ห้องกำลังนับถอยหลัง…');
        return;
      }
      J.joinedAt = 0;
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
      const rooms = (r?.rooms || []).filter(x => mis().includes(Number(x.mission)) && !x.priv && !x.locked && x.state === 'open' && (x.players?.length || 0) >= 1 && x.players.length < (x.cap || 12) && !J.bl.has(x.id))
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
    const sync = () => { box.querySelector('#tn-lead-box').style.display = cfg.lobby === 'leader' ? '' : 'none'; box.querySelector('#tn-mem-box').style.display = cfg.lobby === 'member' ? '' : 'none'; };
    lb.value = cfg.lobby; ms2.value = cfg.mis; tm.value = cfg.team; hs.value = cfg.host; sync();
    lb.addEventListener('change', () => { cfg.lobby = lb.value; ls('lobby', cfg.lobby); sync(); });
    ms2.addEventListener('change', () => { cfg.mis = ms2.value; ls('mis', cfg.mis); });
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
    box.querySelector('#tf-title').textContent = 'เนเมซิส · ' + (CN[cl] || cl || '?');
  }
  setInterval(draw, 700); draw();


})();
  };
  // ===================== โหมด sheep: TailsX_Follower_Sheep =====================
  MOD.sheep = function () {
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
  };
  try { MOD[mode](); } catch (e) { console.error('[TailsX] โหมด ' + mode + ' พัง', e); }
})();
