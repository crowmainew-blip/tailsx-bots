// ==UserScript==
// @name         TailsX บอทรวม (All-in-One)
// @namespace    tailsx-aio
// @version      4.37
// @description  บอทรวมทุกด่านในกล่องเดียว: 1/5 · 4/2 · 8/2 · พาเวล · 13/6 · 15/6 · กล่อง · ลัคกี้ · ดึงของ · บันทึก + ระบบเดินข้ามแมพ
// @match        https://play.tailsxlab.com/*
// @grant        none
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_AllInOne.user.js
// @downloadURL  https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_AllInOne.user.js
// ==/UserScript==
(function () {
window.__txL=window.__txL||(()=>{let w=document.getElementById('tx-bot-layer');if(!w||!w.isConnected){w=document.createElement('div');w.id='tx-bot-layer';w.className='gp-ring';w.style.cssText='display:contents;pointer-events:auto';document.body.appendChild(w)}return w});
  'use strict';
  if (window.__aioBot) return; window.__aioBot = 1;
  const VERSION = '4.37';
  const MODS = [];
  // =====================================================================
  //  ส่วนกลาง (ใช้ร่วมกันทุกโมดูล) — แก้ให้น้อยที่สุด เพราะพังแล้วกระทบทุกด่าน
  // =====================================================================
  const C = {}; window.__txC = C; // ให้สมองบอท (Brain) เรียกใช้ได้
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
  C.alive = () => aliveFn() || !!window.__txForceAlive;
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
    // บางกระดาน (เช่นแคมป์เมืองน้ำแข็ง) โชว์ด่านแต่บอกว่า "บทนี้อยู่ที่ค่ายอื่น — คุย PilotMole บินไป" กดสร้างห้องไม่ได้ → ถือว่าไม่มีด่านที่นี่
    if (r && !r.classList.contains('selected')) { C.press(r); await C.sleep(600); }
    const elsewhere = () => /คุย PilotMole|PilotMole ในค่าย|บินไป \(มีค่าย/i.test(document.body.innerText || '');
    if (r && !C.inGuild() && elsewhere()) r = null;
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
  //  โมดูล: พาเวล 2 ตัว (หัวหน้า: กลับกิลด์ → สร้างห้องตามเวลตัวเด็ก → เชิญ → ออโต้ → จบกด Guild · เด็ก: รับเชิญ → พร้อม → จบกด Guild)
  //  เวลเด็ก 21–33 → 4/3 · 34–43 → 6/4 · 44+ → 8/2 (เช็คเวลเด็กจากในห้องทุกรอบ ถ้าด่านไม่ตรงยกเลิกห้องแล้วสร้างใหม่)
  // =====================================================================
  (function () {
    const { G, sleep, $, vis, press } = C;
    const byText = C.byText;
    const norm = s => (s || '').toLowerCase().replace(/[’‘'`]/g, '').replace(/\s+/g, ' ').trim();
    let ctx = null;
    const REINVITE_MS = 45000, FIRST_INVITE_MS = 2500, COOLDOWN_RETRY_MS = 5000, GRACE_MS = 15000;
    let lastInvite = 0, invited = 0, retryAt = 0, lastAutoPress = 0, cdSince = 0, createdAt = 0;
    const inGuildScene = () => /^G3[01]_/.test(G()?.place?.map?.meta?.scene || '');
    const codeFor = lv => { const c = ctx.cfg; lv = +lv || 0; return lv >= (+c.lv82 || 44) ? 802 : lv >= (+c.lv64 || 34) ? 604 : 403; };
    const label = code => ({ 403: '4/3', 604: '6/4', 802: '8/2' }[code] || String(code));
    const kidNames = () => String(ctx?.cfg?.kid || '').split(/[,،\n]+/).map(x => x.trim().toLowerCase()).filter(Boolean);
    const kids = () => (G()?.room?.players || []).filter(p => p.slot !== 0 && p.team >= 0);
    // เวลเด็กที่ต่ำสุดในห้อง (ถ้ามีหลายตัว เอาตัวต่ำสุดเป็นหลัก กันเลือกด่านเกินเวล)
    const kidLvInRoom = () => { const ks = kids().filter(p => p.lv > 0); return ks.length ? Math.min(...ks.map(p => +p.lv)) : 0; };

    async function inviteAll() {
      const btn = $('[data-testid=room-invite]');
      if (!btn) return C.say('ไม่เจอปุ่มชวนเพื่อน');
      press(btn);
      const list = await C.waitFor(() => { const l = document.querySelector('[data-testid=ri-list]'); return l && (l.querySelector('[data-testid=ri-pick]') || l.querySelector('.trc-empty') && !/โหลด|Loading/.test(l.innerText)) ? l : null; }, 4000);
      let picked = 0;
      const names = kidNames(), want = names.join(', ');
      if (list) {
        await sleep(200);
        for (const lab of list.querySelectorAll('[data-testid=ri-pick]')) {
          const cb = lab.querySelector('input[type=checkbox]'); if (!cb || cb.disabled || cb.checked) continue;
          if (names.length && !names.some(n => (lab.innerText || '').toLowerCase().includes(n))) continue;   // ตั้งชื่อเด็กไว้ → ชวนเฉพาะตัวที่ระบุ
          cb.click(); picked++;
        }
        if (picked) { press($('[data-testid=ri-send]')); await C.waitFor(() => document.querySelector('[data-testid=ri-result]'), 4000); }
      }
      const result = document.querySelector('[data-testid=ri-result]')?.innerText || '';
      const toast = [...document.querySelectorAll('.toast, [class*=toast], [class*=notice], [role=alert], [role=status]')].map(e => e.innerText).join(' ');
      const tooSoon = /เพิ่ง|พึ่ง|กรุณารอ|รอสักครู่|รอก่อน|too soon|recently|wait/i.test(result + ' ' + toast);
      await sleep(300);
      press($('[data-testid=ri-cancel]') || byText(['ปิด', 'Close']));
      if (tooSoon) { retryAt = Date.now() + COOLDOWN_RETRY_MS; C.say('เกมให้รอก่อนชวนใหม่ → ลองอีกใน 5 วิ'); return 0; }
      retryAt = 0;
      if (picked) invited = Math.max(invited, picked);
      C.say(picked ? `ชวนตัวเด็ก ${picked} ตัว${result ? ' — ' + result : ''}` : (want ? `ไม่เจอ ${ctx.cfg.kid} ในรายชื่อเพื่อนออนไลน์` : 'ยังไม่มีเพื่อนออนไลน์ให้ชวน'));
      return picked;
    }
    async function cancelRoom(why) {
      C.say(why + ' → เตะเด็กออกก่อน แล้วยกเลิกห้อง สร้างใหม่');
      for (const k of kids()) { C.send({ t: 'mKick', id: k.id }); await sleep(300); }
      await C.waitFor(() => !kids().length, 3000);
      const b = byText(['ยกเลิก', 'Cancel']); if (b) press(b); else C.send({ t: 'mLeave' });
      await C.waitFor(() => !G()?.room, 5000); await sleep(800);
    }
    async function createRoom() {
      if (!inGuildScene()) {
        if (window.__txNav) { C.say('ไม่ได้อยู่กิลด์ → เดินกลับกิลด์'); try { await C.closeAll(); await window.__txNav.api.goGuild(); } catch (e) { C.say('เดินกลับกิลด์ไม่สำเร็จ: ' + (e.message || e)); await sleep(3000); } return; }
        return C.say('ต้องอยู่ที่กิลด์ (กดกลับกิลด์ก่อน)');
      }
      const code = codeFor(ctx.cfg.kidLv);
      const m = G()?.world?.missions?.[code] || {};
      const names = [m.name, m.name_en].filter(Boolean).map(norm);
      C.say(`เด็กเวล ${ctx.cfg.kidLv || '?'} → สร้างห้อง ${label(code)} (${m.name_en || m.name || code})`);
      await C.closeAll();
      if (!(await C.talk('RedPanda', C.boardOpen))) { C.say('กระดานภารกิจไม่ขึ้น ลองใหม่'); return; }
      await sleep(600);
      const findRow = () => [...document.querySelectorAll('button.mrow')].find(b => vis(b) && names.some(n => norm(b.innerText).includes(n)));
      let row = findRow();
      if (!row) {
        const ch = String(Math.floor(code / 100));
        const tab = [...document.querySelectorAll('.mission-ui button.captioned')].find(b => vis(b) && b.getAttribute('aria-label') === ch);
        if (tab) { press(tab); await sleep(700); row = await C.waitFor(findRow, 3000); }
      }
      if (!row) return C.say(`ไม่เจอด่าน ${label(code)} ในกระดาน (หัวหน้าปลดล็อกหรือยัง?)`);
      if (!row.classList.contains('selected')) { press(row); await sleep(500); }
      for (let t = 1; t <= 4 && C.alive(); t++) {
        const create = await C.waitFor(() => byText(['สร้าง', 'Create']), 4000);
        if (!create) return C.say('ไม่เจอปุ่มสร้างห้อง');
        press(create); C.say(`สร้างห้อง ${label(code)}` + (t > 1 ? ` (ครั้งที่ ${t})` : ''));
        if (await C.waitFor(() => G()?.room?.state === 'open', 2500)) { lastInvite = 0; invited = 0; retryAt = 0; cdSince = 0; createdAt = Date.now(); ctx.st.mission = code; ctx.save(); return; }
      }
    }
    async function roomStep() {
      const room = G().room;
      if (room.state !== 'open') return C.say('นับถอยหลังเข้าด่าน…');
      const ks = kids(), ready = ks.filter(p => p.ready).length;
      // เช็คเวลเด็กทุกครั้งที่อยู่ในห้อง → ด่านต้องตรงเวล
      const lv = kidLvInRoom();
      if (lv) {
        if (+ctx.cfg.kidLv !== lv) { ctx.cfg.kidLv = lv; ctx.saveCfg(); C.ls('pwl.kidLv', String(lv)); }
        const want = codeFor(lv), cur = +room.mission || ctx.st.mission;
        if (cur && want !== cur) return cancelRoom(`เด็กเวล ${lv} ต้องไป ${label(want)} แต่ห้องนี้ ${label(cur)}`);
      }
      const allReady = ks.length > 0 && ready === ks.length;
      const sinceInvite = Date.now() - lastInvite;
      if (allReady && lv && (ks.length >= invited || sinceInvite > GRACE_MS)) {
        const st = byText(['เริ่ม', 'Start']);
        if (st) { press(st); C.say(`เด็กเวล ${lv} READY → Start ${label(codeFor(lv))}`); await sleep(2000); } else C.say('หาปุ่ม Start ไม่เจอ');
        return;
      }
      const due = retryAt ? Date.now() >= retryAt : (invited === 0 ? Date.now() - createdAt > FIRST_INVITE_MS : sinceInvite > REINVITE_MS);
      if (ks.length < Math.max(invited, 1) && due) { lastInvite = Date.now(); await inviteAll(); return; }
      C.say(`รอตัวเด็ก: ในห้อง ${ks.length}${invited ? '/' + invited : ''} · READY ${ready}` + (lv ? ` · เวล ${lv}` : ''));
    }
    async function endOrAuto(isLeader) {
      const skip = $('button.talk-skip');
      if (skip && !skip.classList.contains('voted')) { press(skip); C.say('กดข้ามบทพูด'); return; }
      if (skip) return;
      // จบด่าน → กด Guild (กลับกิลด์) ไม่ใช่กลับแคมป์ เพราะแต่ละด่านคนละแคมป์
      if ([...document.querySelectorAll('.cg-ret')].some(e => e.isConnected)) { C.say('จบด่าน → กดกลับกิลด์'); await C.pressGuild(); return; }
      if (C.fixPause()) return;
      if (isLeader) {
        // จดเวลเด็กระหว่างด่าน (เวลอัปในด่าน) จากตัวละครในฉาก
        try { const names = kidNames(); if (names.length) { const A = G()?.actors; const arr = A instanceof Map ? [...A.values()] : Object.values(A || {}); const lvs = arr.filter(a => a?.kind === 'player' && names.includes((a.name || '').toLowerCase())).map(a => +(a.level ?? a.lv ?? 0)).filter(Boolean); const lv = lvs.length ? Math.min(...lvs) : 0; if (lv && lv !== +ctx.cfg.kidLv) { ctx.cfg.kidLv = lv; ctx.saveCfg(); C.ls('pwl.kidLv', String(lv)); } } } catch (e) {}
      }
      // เปิดออโต้ของเกม (ทั้งหัวหน้าและเด็ก) — ปิดอยู่หรือโดนพักก็กดให้ทำงาน
      if (Date.now() - lastAutoPress > 3000 && C.setAuto(true)) { lastAutoPress = Date.now(); C.say('เปิดออโต้ในเกม'); return; }
      if (!C.apBtn()) return C.say('หาปุ่มออโต้ของเกมไม่เจอ');
      C.say(isLeader ? `ออโต้กำลังสู้ ${label(ctx.st.mission || codeFor(ctx.cfg.kidLv))} รอจบด่าน…` : 'ออโต้กำลังสู้ รอจบด่าน…');
    }
    async function leaderStep() {
      const g = G(), pl = g?.place;
      if (!g || !pl) return C.say('รอเกมโหลด…');
      if (pl.kind === 'mission') return endOrAuto(true);
      const r = g.room;
      if (r && r.state !== 'open') { cdSince ||= Date.now(); } else cdSince = 0;
      if (r && (r.state === 'open' || Date.now() - cdSince < 20000)) return roomStep();
      return createRoom();
    }
    async function kidStep() {
      const g = G(), pl = g?.place;
      if (!g || !pl) return C.say('รอเกมโหลด…');
      if (pl.kind === 'mission') return endOrAuto(false);
      { const r0 = g.room, myId = g.char?.id ?? g.me?.id, mine = r0?.players?.find(p => p.id === myId);
        if (r0 && r0.state === 'open' && mine && mine.slot === 0) { const c = byText(['ยกเลิก', 'Cancel']); if (c) { press(c); C.say('หัวหน้าออกจากห้องไปแล้ว → ออกจากห้อง รอเชิญใหม่'); await sleep(1500); return; } } }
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
      C.say(`รอคำเชิญจากหัวหน้า… (เวล ${g.char?.level ?? '?'})`);
    }
    // สถิติ
    let inMis = false;
    setInterval(() => { try { const g = G(); if (!g?.place || !ctx) return; const m = g.place.kind === 'mission'; if (m && !inMis && C.isCur('pwl')) { ctx.st.runs++; ctx.save(); } inMis = m; } catch (e) {} }, 1000);
    let endAt = 0, lastRet = 0;
    C.onMissionEnd(e => { if (e?.quiet || !ctx || !C.isCur('pwl')) return; endAt = Date.now(); if (e.ok) ctx.st.wins++; else ctx.st.losses++; ctx.save(); });
    // จบด่าน → กลับกิลด์ทันที (กดปุ่ม Guild + ส่งคำสั่งกลับกิลด์ซ้ำ) ไม่ปล่อยให้เกมพากลับแคมป์
    setInterval(() => {
      try {
        if (!endAt) return;
        if (G()?.place?.kind !== 'mission' || Date.now() - endAt > 60000 || !C.isCur('pwl')) { endAt = 0; return; }
        const b = [...document.querySelectorAll('.cg-ret')].find(e => e.dataset.testid !== 'cg-camp' && e.isConnected);
        if (b) b.click();
        if (Date.now() - endAt > 1500 && Date.now() - lastRet > 2000) { lastRet = Date.now(); C.send({ t: 'missionReturn', to: 'guild' }); }
      } catch (e) {}
    }, 500);

    MODS.push({
      id: 'pwl', tab: 'พาเวล', title: 'พาเวล 2 ตัว (4/3 → 6/4 → 8/2 ตามเวลเด็ก)',
      roles: [['leader', 'หัวหน้า (สร้างห้อง+เชิญ+ออโต้)'], ['friend', 'ตัวเด็ก (รับเชิญ+พร้อม)']],
      def: { role: 'leader', kid: '', leader: '', kidLv: 21, lv64: 34, lv82: 44, resume: 3 },
      blank: () => ({ runs: 0, wins: 0, losses: 0, mission: 0 }),
      settings: c => c.role === 'friend'
        ? `<label>รับเชิญเฉพาะหัวหน้าชื่อ <input data-c="leader" placeholder="ว่าง = รับทุกคน" style="width:110px"></label><div style="color:#9ab;font-size:11px">จบด่านกดกลับกิลด์เอง</div>`
        : `<label>ชื่อตัวเด็ก <input data-c="kid" placeholder="หลายตัวคั่นด้วย , · ว่าง = ชวนทุกคน" style="width:160px"></label><br><label>เวลเด็กล่าสุด <input data-c="kidLv" type="number" style="width:46px"></label> <span style="color:#9ab;font-size:11px">(อัปเดตเองจากในห้อง)</span><br><label>เวล <input data-c="lv64" type="number" style="width:40px"> ขึ้นไป → 6/4</label> · <label>เวล <input data-c="lv82" type="number" style="width:40px"> ขึ้นไป → 8/2</label><div style="color:#9ab;font-size:11px">ต่ำกว่านั้น → 4/3 · ทุกรอบกลับกิลด์แล้วคีใหม่</div>`,
      attach(c) { if (!ctx) ctx = c; const v = +C.ls('pwl.kidLv'); if (v && !(+c.cfg.kidLv > v)) c.cfg.kidLv = v; },
      start(c) { ctx = c; const v = +C.ls('pwl.kidLv'); if (v) c.cfg.kidLv = Math.max(+c.cfg.kidLv || 0, v); lastInvite = 0; invited = 0; retryAt = 0; cdSince = 0; return null; },
      step: () => ctx.cfg.role === 'friend' ? kidStep() : leaderStep(),
      info(c) {
        const st = c.st;
        return c.cfg.role === 'friend'
          ? `เวลตัวนี้: ${G()?.char?.level ?? '?'} · รอบ ${st.runs} · ชนะ/แพ้ ${st.wins}/${st.losses}`
          : `เวลเด็ก: ${c.cfg.kidLv || '?'} → ด่าน ${label(codeFor(c.cfg.kidLv))}<br>รอบ ${st.runs} · ชนะ/แพ้ ${st.wins}/${st.losses} · ${C.perH(st.runs, c.ms())} รอบ/ชม.`;
      },
      mini: () => ctx?.cfg.role === 'friend' ? 'เด็ก' : 'พาเวล ' + label(codeFor(ctx?.cfg.kidLv)),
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
        if (c.cfg.protect) bag().forEach(b => { if (b && b.id !== BOX && b.id[0] !== 'k' && (c.cfg.protectAll || !LOOT.includes(b.id))) protect[b.id] = (protect[b.id] || 0) + (b.n || 1); });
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
        // บอทอัตโนมัติตั้งเป้าตั๋วชาบูไว้ → ครบแล้วหยุดตรงนี้ (กล่องเปิดหมด + ขายขยะหมดแล้ว กระเป๋าสะอาด)
        { const goal = +window.__txLuckyGoal || 0; if (goal && keyCount('k_dun2') >= goal) { ctx.stop(`ได้ตั๋วชาบูครบ ${goal} ใบแล้ว (เปิดกล่อง+ขายขยะหมดแล้ว)`); return; } }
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
    // จังหวะเดียวกับเนเมซิส 0.50: กดตอนหน้าเก็บของเปิดพอดี (ช่องหน้าเริ่มก่อน 0.15 วิ) · รัวทุก 60ms (ช่องหน้า 40ms)
    const LT = { cur: null, log: [], got: 0, lost: 0, lead: 0, frontLead: 150, gap: 60, span: 20000 };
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
      setTimeout(() => fire(job), late ? 120 : (job.gap || LT.gap));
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
              const open = ((m.ok ? 7 : 5) + (Number(L.delay) || 0)) * 1000;
              const q = []; for (const x of pick) for (let k = 0; k < x.n && q.length < max; k++) q.push(x.slot);
              const front = Math.min(...q) <= 1; // ของอยู่ช่องหน้า = คนแย่งเยอะ → เริ่มก่อนนิดนึงแล้วรัวถี่ขึ้น
              const wait = Math.max(0, open - (front ? LT.frontLead : LT.lead) + Math.random() * 30);
              const job = LT.cur = { id: L.id, slots, q, tries: {}, pend: null, ids: pick.slice(0, max).map(x => x.id), res: {}, n: 0, done: false, t0: Date.now(), open, gap: front ? 40 : LT.gap, until: Date.now() + wait + LT.span, rows: Array.isArray(m.rows) ? m.rows.length : 5 };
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
            if (m.result === 2) { LT.got++; if (qi >= 0) j.q.splice(qi, 1); if (ctx) { ctx.st.got = (ctx.st.got || 0) + 1; ctx.save(); } j.pauseUntil = Date.now() + 600; j.gap = 120; say('✅ ได้ ' + nm(id)); } // ได้แล้ว: เว้น 0.6 วิ แล้วยิงชิ้นถัดไปทุก 0.12 วิ
            else { j.q = j.q.filter(s => s !== m.slot); j.pauseUntil = 0; LT.lost++; if (ctx) { ctx.st.lost = (ctx.st.lost || 0) + 1; ctx.save(); } say('😢 ' + nm(id) + ' โดนแย่ง'); } // โดนแย่ง = ช่องนั้นหมด → ข้ามไปช่องถัดไปทันที
            if (!j.q.length) j.done = true; else if (m.result !== 2) setTimeout(() => fire(j), 0);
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
window.__txWDcfg = window.__txWDcfg || { name: 'aio', on: () => localStorage.getItem('aio.on') === '1', stuckMin: 20 };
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
