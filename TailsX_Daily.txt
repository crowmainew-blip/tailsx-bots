// ==UserScript==
// @name         TailsX รายวัน (เช็คอิน · ออนไลน์ · แลกจิล · มินิเกม)
// @namespace    tailsx-daily
// @version      1.2
// @description  ทำเองวันละรอบ: เช็คอินรายวัน → รับรางวัลออนไลน์ → แลกเหรียญออนไลน์เป็น +100 Jil แล้วกดใช้ → จับคู่การ์ด 3 ตา → ตีตุ่นมูโปะ 3 ตา · ทำตอนอยู่ในเมือง พักบอทหลักให้ระหว่างทำ แล้วเปิดกลับ
// @match        https://play.tailsxlab.com/*
// @grant        none
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_Daily.user.js
// @downloadURL  https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_Daily.user.js
// ==/UserScript==
(function __txDaily() {
  // ===== TailsX 📅 รายวัน =====
  // ใช้ได้ทั้งเดี่ยวๆ และรันคู่กับบอทอื่นในจอเดียวกัน (ชาบู · บอทรวม · เนเมซิส · ตกปลา ฯลฯ)
  const T = window.__12t;
  if (!(T?.net && T?.netHandlers && T?.game?.char)) { setTimeout(__txDaily, 1500); return; }
  if (window.__txDailyOn) return;
  window.__txDailyOn = 1;

  const G = () => T.game;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const vis = el => !!el && el.isConnected && el.offsetParent !== null;
  const now = () => Date.now();

  const S = window.__txDailyBot = {
    busy: false,
    status: 'รอ',
    log: [],
    nextTry: 0,
    auto: localStorage.getItem('tx.daily.auto') !== '0',
  };
  const say = s => {
    S.status = s;
    S.log.push(new Date().toTimeString().slice(0, 8) + ' ' + s);
    S.log = S.log.slice(-40);
    try { console.log('[TailsX รายวัน]', s); } catch (e) {}
    draw();
  };

  // ---------- ฟังข้อความจากเซิร์ฟเวอร์ (มินิเกม) ----------
  const waits = [];
  const last = {};
  for (const k of ['mgStart', 'mgFlip', 'mgResult', 'mgEnd', 'mgInfo', 'inv', 'itemNotice', 'error']) {
    const f = T.netHandlers[k];
    if (typeof f !== 'function' || f.__txd) continue;
    const w = function (m) {
      last[k] = m;
      for (const x of waits.slice()) {
        if (x.k === k && (!x.f || x.f(m))) { waits.splice(waits.indexOf(x), 1); x.r(m); }
      }
      return f.apply(this, arguments);
    };
    w.__txd = 1;
    T.netHandlers[k] = w;
  }
  const wait = (k, ms = 5000, f) => new Promise(r => {
    const x = { k, f, r };
    waits.push(x);
    setTimeout(() => { const i = waits.indexOf(x); if (i >= 0) { waits.splice(i, 1); r(null); } }, ms);
  });
  const req = (m, types, ms = 7000) => Promise.race([
    T.net.request(m, types),
    new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)),
  ]);

  // ---------- บันทึกว่าวันนี้ทำอะไรไปแล้ว (แยกตามบัญชี · รีเซ็ตเที่ยงคืนไทยตามเซิร์ฟ) ----------
  let today = '';
  const acct = () => String(G()?.account?.id ?? G()?.account ?? G()?.char?.name ?? '?');
  const dkey = () => 'tx.daily.' + acct();
  const getDone = () => {
    try {
      const o = JSON.parse(localStorage.getItem(dkey()) || '{}');
      return o.day === today ? o : { day: today };
    } catch (e) { return { day: today }; }
  };
  const setDone = (k, v = 1) => {
    const o = getDone();
    o[k] = v;
    try { localStorage.setItem(dkey(), JSON.stringify(o)); } catch (e) {}
  };

  // ---------- เงื่อนไขที่ทำได้: อยู่ในเมือง ไม่อยู่ในห้องด่าน ไม่ตาย ----------
  const inTown = () => {
    const g = G();
    const pl = g?.place;
    if (!pl || pl.kind === 'mission' || pl.ready === false) return false;
    if (g.room) return false;
    if ((g.me?.hp ?? 1) <= 0) return false;
    if (window.__txMailSt?.busy || window.__txTaskSt?.busy) return false; // Hub กำลังเดินส่งจดหมาย/ทำงานสั่งอยู่ (เดิมเช็ค __txMailRun ซึ่งมีตลอดเวลาที่ใช้ Hub → ไม่เคยทำงาน)
    return true;
  };

  // ---------- พักบอทหลักระหว่างเล่นมินิเกม แล้วเปิดกลับ ----------
  const botButtons = () => {
    const set = new Set();
    for (const sel of ['#aio-bot .go', '#tf-go']) {
      const b = document.querySelector(sel);
      if (b) set.add(b);
    }
    // ปุ่มเริ่ม/หยุดของบอทชาบู / ชาบูออโต้ (ปุ่ม .go ในแผงบอท)
    for (const b of document.querySelectorAll('button.go')) set.add(b);
    return [...set].filter(b => vis(b) && /หยุด/.test(b.textContent || ''));
  };
  async function pauseBots() {
    const p = botButtons();
    for (const b of p) {
      b.click(); await sleep(250);
      if (/หยุด/.test(b.textContent || '')) { b.click(); await sleep(250); } // บางตัวต้องแตะซ้ำ
    }
    if (p.length) await sleep(2500);
    return p;
  }
  async function resumeBots(p) {
    for (const b of p) {
      if (!/หยุด/.test(b.textContent || '')) { b.click(); await sleep(500); }
    }
  }

  // ---------- หน้าต่างรางวัลของเกม ----------
  const tabBtn = re => [...document.querySelectorAll('button.rh-tab')].find(b => re.test(b.textContent || ''));
  const btnText = re => [...document.querySelectorAll('button')].find(b => vis(b) && re.test((b.textContent || '').trim()));
  async function openTab(re) {
    if (!tabBtn(re)) {
      const open = [...document.querySelectorAll('button,div,span')].find(e => vis(e) && (e.textContent || '').trim() === 'รางวัล');
      if (open) { open.click(); await sleep(1500); }
    }
    for (let i = 0; i < 6 && !vis(tabBtn(re)); i++) {
      const nx = document.querySelector('button.rh-arrow.next');
      if (!nx) break;
      nx.click(); await sleep(300);
    }
    const t = tabBtn(re);
    if (!t) return false;
    t.click(); await sleep(1200);
    return true;
  }
  async function closePanel() {
    for (let i = 0; i < 3; i++) {
      const x = [...document.querySelectorAll('button.jw-close')].find(vis);
      if (!x) return;
      x.click(); await sleep(600);
    }
  }
  const leftToday = () => {
    const m = (document.querySelector('.mg-panel')?.innerText || '').match(/เหลือวันนี้\s*(\d+)\s*\/\s*(\d+)/);
    return m ? +m[1] : null;
  };
  async function startButton(ms = 12000) {
    const t0 = now();
    while (now() - t0 < ms) {
      if (leftToday() === 0) return null;
      const b = [...document.querySelectorAll('.mg-panel button')].find(b => vis(b) && (b.textContent || '').trim() === 'เริ่มเล่น');
      if (b && !b.disabled) return b;
      await sleep(300);
    }
    return null;
  }
  const rewardTxt = r => {
    const w = r?.reward;
    if (!w) return '';
    if (w.kind === 'gil') return `Gil +${(w.n || 0).toLocaleString()}`;
    if (w.kind === 'jil') return `Jil +${(w.n || 0).toLocaleString()}`;
    const it = G()?.world?.items?.[w.item];
    return `${(it && (it.name || it.name_en)) || w.item} ×${w.n}${w.rare ? ' ⭐' : ''}`;
  };

  // ---------- มินิเกม: จับคู่การ์ด (จำหน้าการ์ด เปิดคู่ที่รู้ก่อน) ----------
  async function playMemory() {
    const st = await startButton();
    if (!st) return null;
    const pS = wait('mgStart', 6000);
    st.click();
    const s = await pS;
    if (!s) return null;
    await sleep(500);
    const n = s.cards || 16;
    const faces = {}, matched = new Set();
    const flip = async i => {
      const p = wait('mgFlip', 5000, m => m.index === i);
      document.querySelector(`button.mg-card[data-index="${i}"]`)?.click();
      const r = await p;
      if (r) { faces[i] = r.face; for (const j of r.matched || []) matched.add(j); }
      return r;
    };
    const pR = wait('mgResult', (s.ms || 90000) + 15000, m => m.game === 'memory');
    for (let g = 0; g < 40 && matched.size < n; g++) {
      const by = {};
      for (const [i, f] of Object.entries(faces)) if (!matched.has(+i)) (by[f] = by[f] || []).push(+i);
      const pair = Object.values(by).find(a => a.length >= 2);
      if (pair) {
        await flip(pair[0]); await sleep(300); await flip(pair[1]);
      } else {
        const unk = [...Array(n).keys()].filter(i => !(i in faces));
        if (!unk.length) break;
        const a = unk[0];
        await flip(a); await sleep(300);
        const m = Object.entries(faces).find(([i, f]) => +i !== a && f === faces[a] && !matched.has(+i));
        const b = m ? +m[0] : unk[1];
        if (b == null) break;
        await flip(b);
      }
      await sleep(850);
    }
    return await pR;
  }

  // ---------- มินิเกม: ตีตุ่นมูโปะ (ตี ตุ่น · มูโปะ · มูโปะทอง · ไม่ตีระเบิด) ----------
  async function playWhack() {
    const st = await startButton();
    if (!st) return null;
    const pS = wait('mgStart', 6000, m => m.game === 'whack');
    const pR = wait('mgResult', 70000, m => m.game === 'whack');
    const pE = wait('mgEnd', 70000, m => m.game === 'whack');
    st.click();
    const s = await pS;
    if (!s) return null;
    let done = null;
    pR.then(r => { if (r) done = r; });
    pE.then(async r => { if (!r) return; await sleep(2500); if (!done) done = { end: r }; });
    const t0 = now();
    const until = (s.lead || 3000) + (s.dur || 30000) + 8000;
    while (!done && now() - t0 < until) {
      const holes = [...document.querySelectorAll('button.mg-hole')];
      // มูโปะทองก่อน (+3)
      holes.sort((a, b) => (/ทอง/.test(b.getAttribute('aria-label') || '') ? 1 : 0) - (/ทอง/.test(a.getAttribute('aria-label') || '') ? 1 : 0));
      for (const h of holes) {
        const l = (h.getAttribute('aria-label') || '').replace(/^หลุม\s*\d+:?\s*/, '');
        if (!l || l === 'ว่าง' || /ระเบิด/.test(l) || h.__txHit || h.disabled) continue;
        h.click();
        h.__txHit = 1;
        setTimeout(() => { h.__txHit = 0; }, 350);
      }
      await sleep(30);
    }
    if (!done) done = await Promise.race([pR, sleep(5000).then(() => null)]);
    return done?.end ? null : done;
  }

  // ---------- งานหลัก ----------
  async function runDaily(manual) {
    if (S.busy) return;
    if (!inTown()) { if (manual) say('ต้องอยู่ในเมือง (ไม่อยู่ในด่าน/ห้อง) ก่อน'); return; }
    S.busy = true;
    let paused = [];
    let didPanel = false;
    try {
      // 1) ข้อมูลรายวันจากเซิร์ฟ
      let d;
      try { d = await req({ t: 'dailyGet' }, ['daily']); } catch (e) { say('อ่านข้อมูลรายวันไม่ได้'); return; }
      today = String(d?.day ?? new Date().toDateString());
      S.resetAt = (d?.resetAt || 0) * 1000;
      const done = getDone();

      // 2) เช็คอินรายวัน (ถ้าวันนั้นมี Jil แต่ยังไม่ผ่านเงื่อนไขรับ Jil → ไม่กด จะได้ไม่เสีย Jil วันนั้น)
      const ck = d?.checkin;
      if (ck?.enabled && ck.available) {
        const jil = ck.rewards?.[ck.next - 1]?.jil ?? 0;
        if (jil > 0 && ck.jilGate?.ok === false) {
          if (!done.ckWarn) { say(`เช็คอินวันที่ ${ck.next} มี ${jil} Jil แต่ยังไม่ผ่านเงื่อนไขรับ Jil (เลเวล ${ck.jilGate.lv}+ · เล่น ${ck.jilGate.days} วัน) → ข้ามไว้ก่อน`); setDone('ckWarn'); }
        } else {
          try {
            const r = await req({ t: 'dailyClaim' }, ['dailyClaim', 'dailyErr', 'error'], 8000);
            if (r?.t === 'dailyClaim') say(`✅ เช็คอินวันที่ ${r.index}${r.jil ? ` · +${r.jil.toLocaleString()} Jil` : ''}`);
          } catch (e) {}
        }
      }

      // 3) รับรางวัลออนไลน์ทุกขั้นที่ถึงเวลาแล้ว
      for (let i = 0; i < 6; i++) {
        const o = d?.online;
        if (!(o?.enabled && !o.locked && o.available && o.next)) break;
        try {
          const r = await req({ t: 'onlineClaim', tier: o.next }, ['onlineClaim', 'dailyErr', 'error'], 8000);
          if (r?.t === 'onlineClaim') say(`✅ รับรางวัลออนไลน์ขั้น ${r.tier} · เหรียญ ×${r.n}`);
        } catch (e) { break; }
        await sleep(1200);
        try { d = await req({ t: 'dailyGet' }, ['daily']); } catch (e) { break; }
      }

      // 4) แลกเหรียญออนไลน์ → +100 Jil (วันละครั้ง)
      if (!getDone().jil) {
        const coins = (G().char.bag || []).filter(x => x && x.id === 'f_onc1').reduce((a, x) => a + (x.n || 1), 0);
        let ent = null;
        try {
          const cs = await req({ t: 'coinShop', open: true }, ['coinShop'], 8000);
          ent = (cs?.lists || []).flatMap(l => l.entries || []).find(e => e.out?.id === 'f_jil1');
        } catch (e) {}
        const need = ent?.inputs?.[0]?.n ?? 15;
        if (!ent) {
          // ไม่มีรายการแลก
        } else if (ent.daily && ent.usedDay >= ent.daily) {
          setDone('jil');
        } else if (coins >= need) {
          T.net.send({ t: 'xchg', entry: ent.id, ver: ent.ver, count: 1, panel: true });
          await wait('inv', 5000);
          await sleep(800);
          say(`✅ แลกเหรียญ ${need} → +100 Jil`);
          setDone('jil');
        } else {
          const sec = d?.online?.seconds || 0;
          S.jilWait = Math.max(0, 7200 - sec);
        }
      }

      // 5) กดใช้ +100 Jil ที่มีในกระเป๋า
      for (let k = 0; k < 10; k++) {
        const s = (G().char.bag || []).findIndex(x => x && x.id === 'f_jil1');
        if (s < 0) break;
        const j0 = G().char.jil ?? 0;
        T.net.send({ t: 'use', slot: s, target: null });
        await wait('inv', 5000);
        await sleep(500);
        say(`✅ ใช้ +100 Jil · Jil ${j0.toLocaleString()} → ${(G().char.jil ?? 0).toLocaleString()}`);
      }

      // 6) มินิเกม (ต้องเปิดหน้าต่างเกม → พักบอทหลักก่อน)
      const dn = getDone();
      if (!dn.memory || !dn.whack) {
        paused = await pauseBots();
        if (paused.length) say('พักบอทหลักไว้ก่อน แล้วเล่นมินิเกม');
        if (!inTown()) { say('ออกจากเมืองไปแล้ว ไว้ทำรอบหน้า'); return; }
        didPanel = true;
        if (!dn.memory && await openTab(/จับคู่/)) {
          for (let i = 0; i < 3; i++) {
            if (leftToday() === 0) break;
            const r = await playMemory();
            if (!r) break;
            say(`🃏 จับคู่การ์ด: ${r.tier} (${r.score} ตา) → ${rewardTxt(r)}`);
            await sleep(1500);
          }
          if (leftToday() === 0) setDone('memory');
        }
        if (!getDone().whack && await openTab(/ตีตุ่น/)) {
          for (let i = 0; i < 3; i++) {
            if (leftToday() === 0) break;
            const r = await playWhack();
            if (!r) { await sleep(1500); continue; }
            say(`🔨 ตีตุ่น: ${r.tier} (${r.score} แต้ม) → ${rewardTxt(r)}`);
            await sleep(1500);
          }
          if (leftToday() === 0) setDone('whack');
        }
      }
      const f = getDone();
      if (f.jil && f.memory && f.whack) say('✅ รายวันครบแล้ว');
      else if (!f.jil && S.jilWait) say(`⏳ ที่เหลือ: แลกจิล (ออนไลน์อีก ${Math.ceil(S.jilWait / 60)} นาที)`);
    } catch (e) {
      say('💥 ' + (e.message || e));
    } finally {
      if (didPanel) { try { await closePanel(); } catch (e) {} }
      await resumeBots(paused);
      S.busy = false;
      S.nextTry = now() + 5 * 60000;
      draw();
    }
  }

  // ---------- ตัวตั้งเวลา: เช็กทุก 1 นาที ----------
  const allDone = () => { const f = getDone(); return f.jil && f.memory && f.whack; };
  setInterval(() => {
    if (!S.auto || S.busy || now() < S.nextTry) return;
    if (today && S.resetAt && now() > S.resetAt + 60000) today = ''; // ข้ามเที่ยงคืนแล้ว → วันใหม่
    if (today && allDone()) return;
    if (!inTown()) return;
    runDaily(false);
  }, 60000);
  setTimeout(() => { if (S.auto) runDaily(false); }, 30000);
  try { T.events?.on?.('onlineReady', () => { if (S.auto) { S.nextTry = 0; setTimeout(() => runDaily(false), 5000); } }); } catch (e) {}

  // ---------- ปุ่มเล็กบนจอ ----------
  const box = document.createElement('div');
  box.id = 'tx-daily';
  box.style.cssText = 'position:fixed;left:8px;bottom:150px;z-index:9999;font:12px/1.4 "Leelawadee UI",Tahoma,sans-serif;color:#eee;background:rgba(20,26,36,.88);border:1px solid #3a4a62;border-radius:9px;padding:5px 8px;max-width:260px;pointer-events:auto';
  box.innerHTML = `
    <div style="display:flex;gap:6px;align-items:center">
      <b style="cursor:pointer" class="tt">📅 รายวัน</b>
      <button class="run" style="font:inherit;background:#2a7a9a;color:#fff;border:0;border-radius:6px;padding:2px 8px;cursor:pointer">ทำตอนนี้</button>
      <label style="cursor:pointer;white-space:nowrap"><input type="checkbox" class="au"> ออโต้</label>
      <button class="x" title="ปิดไว้จนถึงวันพรุ่งนี้" style="display:none;font:inherit;background:none;color:#aab;border:0;cursor:pointer;margin-left:auto;padding:0 2px">✕</button>
    </div>
    <div class="st" style="color:#aab;margin-top:3px"></div>`;
  const q = s => box.querySelector(s);
  // ปุ่ม ✕ ขึ้นเฉพาะตอนรายวันครบแล้ว · กดแล้วซ่อนกล่องจนถึงวันใหม่ (ออโต้ยังทำงานเบื้องหลังตามปกติ)
  const hideKey = () => 'tx.daily.hide.' + acct();
  const hiddenToday = () => !!today && localStorage.getItem(hideKey()) === today;
  function draw() {
    if (!box.isConnected) return;
    const full = !!today && allDone();
    box.style.display = full && hiddenToday() ? 'none' : '';
    q('.x').style.display = full ? '' : 'none';
    q('.au').checked = S.auto;
    q('.run').disabled = S.busy;
    q('.run').textContent = S.busy ? 'กำลังทำ…' : 'ทำตอนนี้';
    const f = getDone();
    const marks = today ? `${f.jil ? '✅' : '⬜'}จิล ${f.memory ? '✅' : '⬜'}การ์ด ${f.whack ? '✅' : '⬜'}ตีตุ่น` : '';
    q('.st').textContent = (marks ? marks + ' · ' : '') + S.status;
  }
  q('.run').onclick = () => { S.nextTry = 0; runDaily(true); };
  q('.x').onclick = () => { if (today && allDone()) { localStorage.setItem(hideKey(), today); draw(); } };
  q('.au').onchange = e => {
    S.auto = e.target.checked;
    localStorage.setItem('tx.daily.auto', S.auto ? '1' : '0');
    draw();
  };
  q('.tt').onclick = () => { q('.st').style.display = q('.st').style.display === 'none' ? '' : 'none'; };
  const mount = () => { if (!box.isConnected && document.body) document.body.appendChild(box); draw(); };
  mount();
  setInterval(mount, 5000);
  S.run = () => runDaily(true);
})();
