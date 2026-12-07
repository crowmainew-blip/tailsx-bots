// ==UserScript==
// @name         TailsX ชาบู (ตุ่น/กิ้งก่า)
// @namespace    tailsx-shabu
// @version      3.37-shabu
// @description  บอทชาบู Frozen Tower 972 ตุ่น/กิ้งก่า (แยกจากบอทรวม)
// @match        https://play.tailsxlab.com/*
// @grant        none
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_Shabu.user.js
// @downloadURL  https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_Shabu.user.js
// ==/UserScript==
(function __shbBoot() {
// รอเกมโหลด+เลือกตัวละครเสร็จก่อน (ตัวจัดการสคริปต์รันตอนหน้าเว็บเพิ่งโหลด) · ใช้ window.setTimeout เพราะ setTimeout ในฟังก์ชันนี้ถูกประกาศทับด้านล่าง
if (!(window.__12t?.net && window.__12t?.netHandlers && window.__12t?.game?.char)) { window.setTimeout(__shbBoot, 1000); return; }
window.__txL=window.__txL||(()=>{let w=document.getElementById('tx-bot-layer');if(!w||!w.isConnected){w=document.createElement('div');w.id='tx-bot-layer';w.className='gp-ring';w.style.cssText='display:contents;pointer-events:auto';document.body.appendChild(w)}return w});
const __wt=(()=>{try{const m=new Map;let id=1;const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),20)'],{type:'text/javascript'})));w.onmessage=()=>{const n=performance.now();for(const[k,v]of m)if(n>=v.at){if(v.ev)v.at=n+v.ev;else m.delete(k);try{v.f(...v.a)}catch(e){}}};return{si:(f,t=0,...a)=>{if(typeof f!=='function')return window.setInterval(f,t);m.set(id,{f,a,at:performance.now()+(+t||0),ev:Math.max(+t||0,1)});return id++},st:(f,t=0,...a)=>{if(typeof f!=='function')return window.setTimeout(f,t);m.set(id,{f,a,at:performance.now()+(+t||0)});return id++},cl:i=>{m.delete(i)}}}catch(e){return null}})();
const setInterval=__wt?__wt.si:window.setInterval.bind(window),setTimeout=__wt?__wt.st:window.setTimeout.bind(window),clearInterval=__wt?__wt.cl:window.clearInterval.bind(window),clearTimeout=__wt?__wt.cl:window.clearTimeout.bind(window);
  'use strict';
  if (window.__aioBot) return; window.__aioBot = 1; // ลงบอทตระกูล AllInOne ได้ทีละตัว (บอทรวม/ชาบู/ลัคกี้)
  const VERSION = '3.37';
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
const walkPt=(x,z)=>{const g=G(),id='w3'+now()+Math.random();g.actors.set(id,{id,root:{position:{x,y:P3()?.y??0,z}}});try{walkKey('point:'+id)}finally{g.actors.delete(id)}};window.__shabuWalkPt=walkPt;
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
if(F&&!F.__noStride){F.__noStride=1;const os=F.cast;F.cast=(c,why)=>{if(/chm_massShot/.test(c)&&now()-(window.__lockDodgeNow||0)<400)return os(c,why);if(/chm_(leftStride|rightStride|zeroShot)/.test(c))return Promise.resolve(false);if(/^chm_/.test(c)&&!/immunity/.test(c)&&!['standby','run'].includes(g.me?.state?.actionState))return Promise.resolve(false);return os(c,why)}}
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
// ล็อคขาจากบอส: บอสล็อคแล้วจะล็อคซ้ำ → ตอนล็อคเหลือ ≤1 วิ กดโดดหลบ (MassShot) แล้วเดินวนออกด้านข้าง (สลับซ้าย/ขวา) ห่างบอส
if(window.__lockDodgeHub)hub.t.delete(window.__lockDodgeHub);window.__lockDodgeHub=hub.id++;hub.t.set(window.__lockDodgeHub,{every:100,at:performance.now()+500,fn:()=>{try{
 if(!F||!F.on||F.dead||g.me?.cls!=='chameleon'||g.place?.kind!=='mission'||window.__noLockDodge)return;
 const st=g.me.statuses||{},W=g.world?.status||{},nw=g.me.runtime?.ctx?.now?.();if(nw==null)return;
 let left=null,key=null;for(const k in st){const s=st[k];if(!s||s.until==null)continue;if(!(W[k]?.lock||/root|bind|snare|lock|chain|trap/i.test(k)))continue;const l=s.until-nw;if(l>0&&(left==null||l<left)){left=l;key=k}}
 if(left==null||left>1.05)return;
 const tag=key+':'+Math.round(st[key].until*10);if(window.__lockDodgeTag===tag)return;
 const p=g.me.root.position;let b=null,bd=1e9;for(const a of g.actors.values()){if(!a||a.kind!=='monster'||!(a.hp>0)||!a.root)continue;if(!((a.maxHp??0)>=3000||/IceGod|IceDemon|IceGuardian/.test(a.type||'')))continue;const d=Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z);if(d<bd){bd=d;b=a}}
 if(!b||bd>25)return;
 window.__lockDodgeTag=tag;window.__lockDodgeNow=now();window.__lockDodgeN=(window.__lockDodgeN||0)+1;
 if(F.isReady('chm_massShot1'))cast('chm_massShot1','โดดหลบ: ล็อคขาเหลือ '+left.toFixed(1)+' วิ ('+key+')');
 const q=b.root.position,dx=p.x-q.x,dz=p.z-q.z,l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l,sd=(window.__lockSide=-(window.__lockSide||1));
 const tx=p.x-uz*sd*5+ux*3,tz=p.z+ux*sd*5+uz*3;
 hub.t.set(hub.id++,{at:performance.now()+Math.max(0,left)*1000+150,fn:()=>{try{const A=window.__shabuA;if(A){A.dodge={until:now()+1600,x:tx,z:tz};A.pauseUntil=Math.max(A.pauseUntil||0,now()+1600)}(window.__stairStepTo?(x,z)=>window.__stairStepTo(x,z,1400):(window.__shabuWalkPt||(()=>{})))(tx,tz)}catch(e){}}});
}catch(e){}}});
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
