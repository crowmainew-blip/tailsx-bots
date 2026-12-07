// ==UserScript==
// @name         TailsX เวลสัตว์เลี้ยง
// @namespace    tailsx-petlevel
// @version      1.0
// @description  2 ตัว: หัวหน้าพาเด็ก 1/1 → 1/5 (วางป้อม เด็กยืนนิ่ง) → 4/3 → 6/4 → 7/3 จนสัตว์เลี้ยงเวล 9 หรือเด็กเวล 70
// @match        https://play.tailsxlab.com/*
// @grant        none
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_PetLevel.user.js
// @downloadURL  https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_PetLevel.user.js
// ==/UserScript==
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
(function __txPet() {
  // ===== TailsX เวลสัตว์เลี้ยง (2 ตัว) — ตัวเด็กเวล 1 ใส่สัตว์เลี้ยง · หัวหน้าพา: 1/1 (ถึงเวล 5) → 1/5 วางป้อม เด็กยืนนิ่ง (ถึง 23) → 4/3 (ถึง 34) → 6/4 (ถึง 40) → 7/3 ยาว จนสัตว์เลี้ยงเวล 9 หรือเด็กเวล 70 =====
  const T12 = window.__12t;
  if (!(T12?.net && T12?.game?.char && window.__txNav)) { setTimeout(__txPet, 1000); return; }
  if (window.__txPetOn) return; window.__txPetOn = 1;
  const G = () => T12.game, N = () => window.__txNav.api;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const vis = el => el && el.isConnected && !el.classList.contains('hidden') && el.offsetParent !== null && !el.disabled;
  const $ = s => [...document.querySelectorAll(s)].find(vis);
  const byText = t => [...document.querySelectorAll('button, .gbtn, [role=button]')].find(b => vis(b) && (t.includes(b.innerText.trim()) || t.includes(b.getAttribute('aria-label') || '')));
  const press = el => { if (!el) return false; const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, pointerId: 1, pointerType: 'mouse', button: 0 }; for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) el.dispatchEvent(new (t.startsWith('pointer') ? PointerEvent : MouseEvent)(t, o)); return true; };
  const waitFor = async (fn, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = fn(); if (v) return v; await sleep(200); } return null; };
  const norm = s => (s || '').toLowerCase().replace(/[’‘'`]/g, '').replace(/\s+/g, ' ').trim();
  const LS = (k, v) => { try { k = 'txpet.' + k; if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const cfg = { on: LS('on') === '1', role: LS('role') || 'leader', kid: LS('kid') || '', leader: LS('leader') || '', kidLv: +LS('kidLv') || 1, lv15: +LS('lv15') || 5, lv43: +LS('lv43') || 23, lv64: +LS('lv64') || 34, lv73: +LS('lv73') || 40, maxLv: +LS('maxLv') || 70, petGoal: +LS('petGoal') || 9 };
  const st = { status: 'หยุดอยู่', runs: +LS('runs') || 0, mission: 0 };
  const say = s => { st.status = s; };
  const inGuild = () => /^G3[01]_/.test(G()?.place?.map?.meta?.scene || '');
  const codeFor = lv => (+lv >= cfg.lv73 ? 703 : +lv >= cfg.lv64 ? 604 : +lv >= cfg.lv43 ? 403 : +lv >= cfg.lv15 ? 105 : 101);
  const label = c => ({ 101: '1/1', 105: '1/5', 403: '4/3', 604: '6/4', 703: '7/3' }[c] || String(c));
  const QUIT_EARLY = { 101: 'lv15', 105: 'lv43' }; // ด่านพวกนี้ เด็กถึงเวลแล้วออกจากด่านทันที ไม่รอจบ
  const petLv = () => { const id = G()?.char?.equip?.pet?.id; return id ? (G().world?.items?.[id]?.petLv ?? 0) : 0; };
  const kidDone = () => (G()?.char?.level ?? 0) >= cfg.maxLv || (petLv() > 0 && petLv() >= cfg.petGoal);
  // ชื่อตัวเด็กหลายตัว คั่นด้วย , (เช่น ตุ่นระเบิด, แกะน้อย) — เลือกด่านตามเวลตัวที่ต่ำสุด ไม่เตะตัวที่เวลเกิน
  const kidNames = () => String(cfg.kid || '').split(/[,،\n]+/).map(x => x.trim().toLowerCase()).filter(Boolean);
  const kids = () => (G()?.room?.players || []).filter(p => p.slot !== 0 && p.team >= 0);
  const kidLvInRoom = () => { const ks = kids().filter(p => p.lv > 0); return ks.length ? Math.min(...ks.map(p => +p.lv)) : 0; };
  const setKidLv = lv => { if (lv && lv !== cfg.kidLv) { cfg.kidLv = lv; LS('kidLv', String(lv)); } };
  let apState = {}; try { T12.events?.on?.('autoplay', st2 => { apState = st2 || {}; }); } catch (e) {}
  let lastInvite = 0, invited = 0, retryAt = 0, lastAuto = 0, cdSince = 0, createdAt = 0, lastQuit = 0;

  // ---------- 1/5 หัวหน้า: วางป้อม Auto Gyro Gun (ยกมาจากบอท 1/5) ----------
  const key = (code, k) => { dispatchEvent(new KeyboardEvent('keydown', { code, key: k, bubbles: true })); setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', { code, key: k, bubbles: true })), 80); };
  const myPos = () => { const m = G()?.me; const r = (m?.controlled ?? m)?.root?.position; return r ? { x: r.x, z: r.z } : null; };
  const alive = () => cfg.on && G()?.place?.kind === 'mission';
  async function ensureMapView() { if (document.querySelector('.am-view')) return true; key('KeyM', 'm'); const ok = await waitFor(() => document.querySelector('.am-view'), 4000); await sleep(400); if (document.querySelector('.am-view')?.offsetParent) { key('KeyM', 'm'); await sleep(400); } return !!ok; }
  function walkPoint(x, z) { const g = G(); const pl = document.querySelector('.am-view'); if (!g || !pl) return false; const id = 'petw' + Date.now(); g.actors.set(id, { id, root: { position: { x, y: 0, z } } }); try { pl.setPointerCapture = () => {}; const el = document.createElement('i'); el.dataset.walk = 'point:' + id; pl.appendChild(el); const o = { bubbles: true, pointerId: 9080, button: 0, isPrimary: true, clientX: 1, clientY: 1 }; try { el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o)); } finally { el.remove(); } } finally { g.actors.delete(id); } return true; }
  async function walkTo(x, z, near = 1.0, timeout = 40000) {
    for (let a = 0; a < 3 && alive(); a++) {
      let p = myPos(); if (!p) return false; if (Math.hypot(p.x - x, p.z - z) <= near) return true;
      await ensureMapView(); walkPoint(x, z);
      const t0 = Date.now(); let last = p, lastMove = Date.now();
      while (alive() && Date.now() - t0 < timeout) { await sleep(250); p = myPos(); if (!p) return false; if (Math.hypot(p.x - x, p.z - z) <= near) return true; if (Math.hypot(p.x - last.x, p.z - last.z) > 0.3) { last = p; lastMove = Date.now(); } if (Date.now() - lastMove > 4000) break; }
    }
    const p = myPos(); return !!p && Math.hypot(p.x - x, p.z - z) <= near + 1.5;
  }
  const PER_SPOT = 3, SPOT_R = 12, SPACING = 5.9, TOWER_CD = 8, BUFF_LEFT = 18;
  const TOWER = 'mol_autoGyroGun', BUFF = 'mol_synchroMole', POTION = 'f_mpp';
  const TT = () => performance.now() / 1000, gme = () => G()?.me, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const mpNow = () => gme()?.combat?.mp ?? 0, nowG = () => gme()?.runtime?.ctx?.now?.() ?? 0;
  const buffLeft = () => { const s = gme()?.statuses?.synchroMole; return s ? s.until - nowG() : 0; };
  const actorsArr = () => [...(G()?.actors?.values() ?? [])];
  const isGun = a => /^AutoGyroGun\d$/.test(a?.type || '') && !a.dead && (a.hp ?? 1) > 0;
  const allGuns = () => actorsArr().filter(isGun).map(a => ({ a, x: a.root.position.x, z: a.root.position.z }));
  const myGuns = () => { const id = gme()?.id; return allGuns().filter(o => o.a.ownerId === id); };
  let spotsCache = null, spotsScene = null;
  function spots() { const p = G()?.place, sc = p?.map?.meta?.scene; if (spotsCache && spotsScene === sc) return spotsCache; const pts = p?.map?.meta?.points || {}; spotsCache = Object.entries(pts).filter(([k]) => /^SpawnPoint\d+$/.test(k)).map(([k, v]) => ({ name: k, x: v.pos[0], z: v.pos[2], bad: new Map(), skipUntil: 0 })); spotsScene = sc; return spotsCache; }
  const countAt = s => myGuns().filter(o => dist(o, s) <= SPOT_R).length;
  function walkable(x, z) { const gr = G()?.place?.map?.grid; if (!gr) return false; for (const [dx, dz] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) if (!Number.isFinite(gr.rawAt(x + dx, z + dz))) return false; return true; }
  function candidate(s) { const guns = allGuns(), t = TT(); for (const r of [0, 2.5, 4.5, 6.5, 8.5]) { const n = r === 0 ? 1 : 12; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = s.x + r * Math.cos(a), z = s.z + r * Math.sin(a); const k = Math.round(x) + ',' + Math.round(z); if ((s.bad.get(k) || 0) > t) continue; if (!walkable(x, z)) continue; if (guns.some(o => Math.hypot(o.x - x, o.z - z) < SPACING)) continue; return { x, z, key: k }; } } return null; }
  const slotsEl = () => [...document.querySelectorAll('.cmdslot[data-cmd]')];
  async function useCmd(prefix, back = TOWER) {
    let idx = -1;
    for (let k = 0; k < 4; k++) { idx = slotsEl().findIndex(s => s.dataset.cmd.startsWith(prefix)); if (idx >= 0) break; key('Tab', 'Tab'); await sleep(350); }
    if (idx < 0) return false;
    const d = (idx + 1) % 10; key('Digit' + d, String(d)); await sleep(300);
    if (back && !slotsEl().some(s => s.dataset.cmd.startsWith(back))) for (let k = 0; k < 3 && !slotsEl().some(s => s.dataset.cmd.startsWith(back)); k++) { key('Tab', 'Tab'); await sleep(350); }
    return true;
  }
  let lastBuffTry = 0, nextTower = 0, lastPot = 0;
  async function doPotion(min = 45) { if (mpNow() >= min || TT() - lastPot < 4) return; lastPot = TT(); say('MP ต่ำ กินยา'); if (!(await useCmd(POTION))) say('ไม่เจอขวดยา MP บนแถบลัด'); await sleep(700); }
  async function doBuff() { if (!myGuns().length || buffLeft() > BUFF_LEFT || TT() - lastBuffTry < 3) return; lastBuffTry = TT(); await useCmd(BUFF); await sleep(900); }
  async function towerStep() {
    if (G()?.me?.dead) return say('ตัวละครตาย');
    if (G()?.char?.cls !== 'mole') return say('1/5 ต้องใช้ตุ่นวางป้อม — เปลี่ยนหัวหน้าเป็นตุ่น');
    await doPotion(); await doBuff();
    const p = myPos(); if (!p) return;
    const list = spots().map(s => ({ s, n: countAt(s) })).filter(o => o.n < PER_SPOT && o.s.skipUntil < TT()).sort((a, b) => a.n - b.n || dist(p, a.s) - dist(p, b.s));
    if (!list.length) return say(`ป้อมครบทุกจุด · เด็กเวล ${cfg.kidLv}/${cfg.lv43}`);
    const s = list[0].s, c = candidate(s);
    if (!c) { s.skipUntil = TT() + 25; return say(`${s.name}: ไม่มีที่ว่างวางป้อม ข้ามไปก่อน`); }
    say(`1/5 เดินไป ${s.name} (มี ${list[0].n}/${PER_SPOT}) · เด็กเวล ${cfg.kidLv}`);
    if (!(await walkTo(c.x, c.z, 1.0))) { s.bad.set(c.key, TT() + 60); return; }
    while (alive() && TT() < nextTower) { say(`รอคูลดาวน์ป้อม ${(nextTower - TT()).toFixed(0)} วิ`); await doBuff(); await sleep(300); }
    if (!alive()) return;
    if (mpNow() < 20) await doPotion();
    const before = myGuns().length; say(`วางป้อมที่ ${s.name}`);
    await useCmd(TOWER, null);
    const t0 = TT(); let ok = false; while (TT() - t0 < 4) { await sleep(250); if (myGuns().length > before) { ok = true; break; } }
    if (ok) nextTower = TT() + TOWER_CD; else { s.bad.set(c.key, TT() + 45); nextTower = TT() + 1.5; }
  }

  async function pressGuild() {
    const sc = G()?.place?.map?.meta?.scene, t0 = Date.now();
    while (Date.now() - t0 < 30000 && G()?.place?.map?.meta?.scene === sc) {
      const b = [...document.querySelectorAll('.cg-ret')].find(e => e.dataset.testid !== 'cg-camp' && e.isConnected);
      if (b) b.click(); else if (Date.now() - t0 > 4000) T12.net.send({ t: 'missionReturn', to: 'guild' });
      await sleep(700);
    }
  }
  async function inviteAll() {
    const btn = $('[data-testid=room-invite]'); if (!btn) return say('ไม่เจอปุ่มชวนเพื่อน');
    press(btn);
    const list = await waitFor(() => { const l = document.querySelector('[data-testid=ri-list]'); return l && (l.querySelector('[data-testid=ri-pick]') || l.querySelector('.trc-empty') && !/โหลด|Loading/.test(l.innerText)) ? l : null; }, 4000);
    let picked = 0; const names = kidNames(), want = names.join(', ');
    if (list) {
      await sleep(200);
      for (const lab of list.querySelectorAll('[data-testid=ri-pick]')) { const cb = lab.querySelector('input[type=checkbox]'); if (!cb || cb.disabled || cb.checked) continue; if (names.length && !names.some(n => (lab.innerText || '').toLowerCase().includes(n))) continue; cb.click(); picked++; }
      if (picked) { press($('[data-testid=ri-send]')); await waitFor(() => document.querySelector('[data-testid=ri-result]'), 4000); }
    }
    const result = document.querySelector('[data-testid=ri-result]')?.innerText || '';
    const tooSoon = /เพิ่ง|พึ่ง|กรุณารอ|รอสักครู่|รอก่อน|too soon|recently|wait/i.test(result);
    await sleep(300); press($('[data-testid=ri-cancel]') || byText(['ปิด', 'Close']));
    if (tooSoon) { retryAt = Date.now() + 5000; return say('เกมให้รอก่อนชวนใหม่'); }
    retryAt = 0; if (picked) invited = Math.max(invited, picked);
    say(picked ? `ชวนตัวเด็กแล้ว ${picked} ตัว` : (want ? `ไม่เจอ ${cfg.kid} ในเพื่อนออนไลน์` : 'ไม่มีเพื่อนออนไลน์ให้ชวน'));
  }
  async function cancelRoom(why) {
    say(why + ' → เตะเด็กออกก่อน แล้วยกเลิกห้อง สร้างใหม่');
    for (const k of kids()) { try { T12.net.send({ t: 'mKick', id: k.id }); } catch (e) {} await sleep(300); }
    await waitFor(() => !kids().length, 3000);
    const b = byText(['ยกเลิก', 'Cancel']); if (b) press(b);
    await waitFor(() => !G()?.room, 5000); await sleep(800);
  }
  async function createRoom() {
    if (!inGuild()) { say('ไม่ได้อยู่กิลด์ → เดินกลับกิลด์'); try { await N().closeUi(); await N().goGuild(); } catch (e) { say('เดินกลับกิลด์ไม่สำเร็จ: ' + (e.message || e)); await sleep(3000); } return; }
    const code = codeFor(cfg.kidLv), m = G()?.world?.missions?.[code] || {};
    const names = [m.name, m.name_en].filter(Boolean).map(norm);
    say(`เด็กเวล ${cfg.kidLv} → สร้างห้อง ${label(code)}`);
    if (!$('.mission-ui button.mrow')) {
      try { await N().goNpc('RedPanda', 2); } catch (e) {}
      N().talk('RedPanda');
      if (!(await waitFor(() => { const sk = $('button.talk-skip:not(.voted)') || $('button.talk-next'); if (sk) press(sk); return $('.mission-ui button.mrow'); }, 8000))) return say('กระดานแพนด้าแดงไม่ขึ้น ลองใหม่');
    }
    await sleep(500);
    const findRow = () => [...document.querySelectorAll('button.mrow')].find(b => vis(b) && names.some(n => norm(b.innerText).includes(n)));
    let row = findRow();
    if (!row) { const tab = [...document.querySelectorAll('.mission-ui button.captioned')].find(b => vis(b) && b.getAttribute('aria-label') === String(Math.floor(code / 100))); if (tab) { press(tab); await sleep(700); row = await waitFor(findRow, 3000); } }
    if (!row) return say(`ไม่เจอด่าน ${label(code)} ในกระดาน (หัวหน้าปลดล็อกหรือยัง?)`);
    if (!row.classList.contains('selected')) { press(row); await sleep(500); }
    for (let t = 1; t <= 4; t++) {
      const cr = await waitFor(() => byText(['สร้าง', 'Create']), 4000); if (!cr) return say('ไม่เจอปุ่มสร้างห้อง');
      press(cr); say(`สร้างห้อง ${label(code)}`);
      if (await waitFor(() => G()?.room?.state === 'open', 2500)) { lastInvite = 0; invited = 0; retryAt = 0; createdAt = Date.now(); st.mission = code; return; }
    }
  }
  async function roomStep() {
    const room = G().room; if (room.state !== 'open') return say('นับถอยหลังเข้าด่าน…');
    const ks = kids(), ready = ks.filter(p => p.ready).length, lv = kidLvInRoom();
    if (lv) { setKidLv(lv); const want = codeFor(lv), cur = +room.mission || st.mission; if (cur && want !== cur) return cancelRoom(`เด็กเวล ${lv} ต้องไป ${label(want)} แต่ห้องนี้ ${label(cur)}`); }
    if (ks.length && ready === ks.length && lv && (ks.length >= invited || Date.now() - lastInvite > 15000)) { const s = byText(['เริ่ม', 'Start']); if (s) { press(s); say(`เด็กเวล ${lv} READY → Start ${label(codeFor(lv))}`); await sleep(2000); } return; }
    const due = retryAt ? Date.now() >= retryAt : (invited === 0 ? Date.now() - createdAt > 2500 : Date.now() - lastInvite > 45000);
    if (cfg.kidLv >= cfg.maxLv) { cfg.on = false; LS('on', '0'); await cancelRoom('เด็กเวล ' + cfg.kidLv + ' ครบเป้าแล้ว'); return say(`✅ เด็กเวล ${cfg.kidLv} ครบเป้า → หยุด`); }
    if (!ks.length && Date.now() - createdAt > 10 * 60000) { cfg.on = false; LS('on', '0'); await cancelRoom('เด็กไม่เข้าห้อง 10 นาที'); return say('ตัวเด็กไม่เข้าห้อง 10 นาที (สัตว์เลี้ยงครบเวลแล้ว?) → หยุด'); }
    if (ks.length < Math.max(invited, 1) && due) { lastInvite = Date.now(); return inviteAll(); }
    say(`รอตัวเด็ก: ในห้อง ${ks.length} · READY ${ready}` + (lv ? ` · เวล ${lv}` : ''));
  }
  async function inMission(isLeader) {
    const sk = $('button.talk-skip'); if (sk && !sk.classList.contains('voted')) { press(sk); return say('กดข้ามบทพูด'); } if (sk) return;
    if ([...document.querySelectorAll('.cg-ret')].some(e => e.isConnected)) { say('จบด่าน → กดกลับกิลด์'); return pressGuild(); }
    const code = +G()?.place?.code || st.mission;
    if (isLeader) {
      try { const names = kidNames(); if (names.length) { const A = G()?.actors, arr = A instanceof Map ? [...A.values()] : Object.values(A || {}); const lvs = arr.filter(a => a?.kind === 'player' && names.includes((a.name || '').toLowerCase())).map(a => +(a.level ?? a.lv ?? 0)).filter(Boolean); if (lvs.length) setKidLv(Math.min(...lvs)); } } catch (e) {}
    }
    // เด็กถึงเวลของด่านถัดไปแล้ว (1/1 → 5 · 1/5 → 23) → ออกจากด่านทันที ทั้งหัวหน้าและเด็ก
    const qk = QUIT_EARLY[code], myLv = isLeader ? cfg.kidLv : (G()?.char?.level ?? 0);
    if (qk && myLv >= cfg[qk] && Date.now() - lastQuit > 5000) { lastQuit = Date.now(); say(`เด็กเวล ${myLv} ครบด่าน ${label(code)} → ออกจากด่าน`); try { T12.net.send({ t: 'town' }); } catch (e) {} return; }
    if (code === 101 || code === 105) {
      // เด็ก (และหัวหน้าใน 1/5) ต้องไม่เปิดออโต้ของเกม — ถ้าเปิดค้างอยู่ให้ปิด
      const au = document.querySelector('.ap-auto');
      if ((!isLeader || code === 105) && au?.classList.contains('on') && Date.now() - lastAuto > 3000) { lastAuto = Date.now(); au.click(); return say('ปิดออโต้ของเกม (ด่านนี้ต้องยืนนิ่ง/วางป้อมเอง)'); }
      if (!isLeader) return say(`ยืนนิ่งเก็บ EXP (${label(code)}) · เวล ${myLv}`);
      if (code === 105) return towerStep();
    }
    // เปิดออโต้ของเกม (ทั้งหัวหน้าและเด็ก): ปุ่มปิดอยู่ หรือออโต้โดนพัก (แตะจอ) → กดให้ทำงาน
    const auto = document.querySelector('.ap-auto');
    if (auto && (!auto.classList.contains('on') || apState.paused) && Date.now() - lastAuto > 3000) { lastAuto = Date.now(); auto.click(); return say(apState.paused ? 'ออโต้โดนพัก → กดให้ทำต่อ' : 'เปิดออโต้ในเกม'); }
    if (!auto) return say('หาปุ่มออโต้ของเกมไม่เจอ');
    say(isLeader ? `ออโต้กำลังสู้ ${label(st.mission || codeFor(cfg.kidLv))} รอจบด่าน…` : 'ออโต้กำลังสู้ รอจบด่าน…');
  }
  async function leaderStep() {
    const pl = G()?.place; if (!pl) return say('รอเกมโหลด…');
    if (pl.kind === 'mission') return inMission(true);
    const r = G().room; if (r && r.state !== 'open') cdSince ||= Date.now(); else cdSince = 0;
    if (r && (r.state === 'open' || Date.now() - cdSince < 20000)) return roomStep();
    return createRoom();
  }
  async function kidStep() {
    const pl = G()?.place; if (!pl) return say('รอเกมโหลด…');
    if (kidDone() && pl.kind !== 'mission') {
      if (G().room) { const c = byText(['ยกเลิก', 'Cancel']); if (c) press(c); else try { T12.net.send({ t: 'mLeave' }); } catch (e) {} await sleep(1500); }
      cfg.on = false; LS('on', '0');
      return say(`✅ ครบเป้าแล้ว (เวล ${G().char.level} · สัตว์เลี้ยงเวล ${petLv()}) → หยุด`);
    }
    if (pl.kind === 'mission') return inMission(false);
    { const r0 = G().room, myId = G()?.char?.id ?? G()?.me?.id, mine = r0?.players?.find(p => p.id === myId);
      if (r0 && r0.state === 'open' && mine && mine.slot === 0) { const c = byText(['ยกเลิก', 'Cancel']); if (c) { press(c); say('หัวหน้าออกจากห้องไปแล้ว → ออกจากห้อง รอเชิญใหม่'); await sleep(1500); return; } } }
    const ld = cfg.leader.trim().toLowerCase(), acc = $('[data-testid=ri-accept]');
    if (acc) { const txt = (acc.closest('.ri-popup')?.innerText || '').toLowerCase(); if (!ld || txt.includes(ld)) { press(acc); say('รับคำเชิญ'); await sleep(1500); return; } }
    const rb = byText(['พร้อม', 'Ready', 'READY!']) || [...document.querySelectorAll('.seat-badge')].find(b => vis(b) && b.tagName === 'BUTTON');
    if (rb) { press(rb); say('กดพร้อม'); await sleep(1500); return; }
    const room = G().room; if (room) return say(room.state === 'open' ? 'พร้อมแล้ว รอหัวหน้ากดเริ่ม' : 'ห้องกำลังนับถอยหลัง…');
    say(`รอคำเชิญจากหัวหน้า… (เวล ${G()?.char?.level ?? '?'})`);
  }
  // จบด่าน → กลับกิลด์ทันที (กดปุ่ม Guild ถ้าเห็น + ส่งคำสั่งกลับกิลด์ซ้ำทุก 2 วิ) ห้ามปล่อยให้เกมพากลับแคมป์
  let endAt = 0, lastRet = 0;
  try { T12.events?.on?.('missionEnd', () => { if (cfg.on) { endAt = Date.now(); say('จบด่าน → กลับกิลด์'); } }); } catch (e) {}
  setInterval(() => {
    try {
      if (!endAt) return;
      if (G()?.place?.kind !== 'mission' || Date.now() - endAt > 60000) { endAt = 0; return; }
      const b = [...document.querySelectorAll('.cg-ret')].find(e => e.dataset.testid !== 'cg-camp' && e.isConnected);
      if (b) b.click();
      if (Date.now() - endAt > 1500 && Date.now() - lastRet > 2000) { lastRet = Date.now(); T12.net.send({ t: 'missionReturn', to: 'guild' }); }
    } catch (e) {}
  }, 500);
  let busy = false, inMis = false;
  setInterval(async () => {
    try { const m = G()?.place?.kind === 'mission'; if (m && !inMis && cfg.on) { st.runs++; LS('runs', String(st.runs)); } inMis = m; } catch (e) {}
    if (!cfg.on || busy) return; busy = true;
    try { await (cfg.role === 'friend' ? kidStep() : leaderStep()); } catch (e) { say('error: ' + (e.message || e)); } finally { busy = false; }
  }, 1500);

  // ---- หน้าต่าง ----
  const box = document.createElement('div'); box.id = 'tx-pet';
  box.style.cssText = 'position:fixed;top:60px;right:12px;z-index:2147483645;width:250px;font:12px sans-serif;color:#eef;background:rgba(18,20,32,.92);border:1px solid #5a6;border-radius:8px;padding:6px 8px';
  const inp = (k, w, t = 'text') => `<input data-k="${k}" type="${t}" style="width:${w}px;font:11px sans-serif;background:#1b1b24;color:#fff;border:1px solid #445;border-radius:4px;padding:1px 3px">`;
  box.innerHTML = `<div style="font-weight:bold;cursor:move" data-h>🐾 TailsX เวลสัตว์เลี้ยง <span style="color:#9ab;font-weight:normal">v1.0</span> <span data-min style="float:right;cursor:pointer">–</span></div><div data-b>
    <div style="margin:4px 0"><select data-k="role" style="font:11px sans-serif;background:#222;color:#fff;border:1px solid #555;border-radius:4px"><option value="leader">หัวหน้า (สร้างห้อง+เชิญ+พาเวล)</option><option value="friend">ตัวเด็ก (มีสัตว์เลี้ยง · รับเชิญ+พร้อม)</option></select></div>
    <div data-r="leader" style="line-height:1.9">ชื่อตัวเด็ก ${inp('kid', 150)}<br><span style="color:#9ab;font-size:10px">หัวหน้าต้องเป็นตุ่น ใส่สกิลป้อม+บัฟ+ยา MP บนแถบลัด (ใช้ใน 1/5)</span><br>เวลเด็ก ${inp('kidLv', 34, 'number')} · หยุดที่เวล ${inp('maxLv', 34, 'number')}<br>1/5 ตั้งแต่ ${inp('lv15', 28, 'number')} · 4/3 ${inp('lv43', 28, 'number')} · 6/4 ${inp('lv64', 28, 'number')} · 7/3 ${inp('lv73', 28, 'number')}</div>
    <div data-r="friend" style="line-height:1.9">รับเชิญเฉพาะหัวหน้า ${inp('leader', 100)}<br>หยุดเมื่อสัตว์เลี้ยงเวล ${inp('petGoal', 30, 'number')} หรือตัวเวล ${inp('maxLv', 34, 'number')}<br>ออกด่านก่อน: 1/1 ที่เวล ${inp('lv15', 28, 'number')} · 1/5 ที่เวล ${inp('lv43', 28, 'number')}</div>
    <button data-go style="width:100%;margin:4px 0;padding:4px;border-radius:5px;border:1px solid #556;color:#fff;cursor:pointer"></button>
    <div data-s style="color:#cde"></div><div data-i style="color:#9ab;font-size:11px"></div></div>`;
  // ใส่ไว้ในเลเยอร์ gp-ring เดียวกับบอทตัวอื่น → ต่อจอย (MSI Claw) แล้วจอยยังเดินได้ปกติ หน้าต่างไม่บังการคุม
  window.__txL = window.__txL || (() => { let w = document.getElementById('tx-bot-layer'); if (!w || !w.isConnected) { w = document.createElement('div'); w.id = 'tx-bot-layer'; w.className = 'gp-ring'; w.style.cssText = 'display:contents;pointer-events:auto'; document.body.appendChild(w); } return w; });
  window.__txL().appendChild(box);
  setInterval(() => { try { if (!box.isConnected || box.parentNode?.id !== 'tx-bot-layer') window.__txL().appendChild(box); } catch (e) {} }, 3000);
  box.addEventListener('pointerdown', e => e.stopPropagation()); box.addEventListener('keydown', e => e.stopPropagation());
  box.querySelectorAll('[data-k]').forEach(el => { const k = el.dataset.k; el.value = cfg[k]; el.onchange = () => { cfg[k] = el.type === 'number' ? (+el.value || 0) : el.value; LS(k, String(cfg[k])); draw(); }; });
  box.querySelector('[data-go]').onclick = () => { cfg.on = !cfg.on; LS('on', cfg.on ? '1' : '0'); say(cfg.on ? 'เริ่ม…' : 'หยุดอยู่'); draw(); };
  box.querySelector('[data-min]').onclick = () => { const b = box.querySelector('[data-b]'); b.style.display = b.style.display === 'none' ? '' : 'none'; };
  { let d = null; box.querySelector('[data-h]').onpointerdown = e => { d = [e.clientX - box.offsetLeft, e.clientY - box.offsetTop]; }; window.addEventListener('pointermove', e => { if (d) { box.style.left = (e.clientX - d[0]) + 'px'; box.style.top = (e.clientY - d[1]) + 'px'; box.style.right = 'auto'; } }); window.addEventListener('pointerup', () => d = null); }
  function draw() {
    box.querySelectorAll('[data-r]').forEach(el => el.style.display = el.dataset.r === cfg.role ? '' : 'none');
    const go = box.querySelector('[data-go]'); go.textContent = cfg.on ? '■ หยุด' : '▶ เริ่ม'; go.style.background = cfg.on ? '#8a2a2a' : '#1f6b3a';
    box.querySelector('[data-s]').textContent = st.status;
    box.querySelector('[data-i]').textContent = cfg.role === 'friend' ? `เวลตัวนี้ ${G()?.char?.level ?? '?'} · สัตว์เลี้ยงเวล ${petLv() || '— (ยังไม่ใส่)'} · รอบ ${st.runs}` : `เวลเด็ก ${cfg.kidLv} → ${label(codeFor(cfg.kidLv))} · รอบ ${st.runs}`;
    const kl = box.querySelector('[data-k=kidLv]'); if (kl && document.activeElement !== kl) kl.value = cfg.kidLv;
  }
  setInterval(draw, 800); draw();
  window.__txPet = { cfg, st };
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
