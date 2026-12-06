// ==UserScript==
// @name         TailsX ตัวช่วยหลายจอ (ชื่อแท็บ + ปิดป๊อปอัปแพ็ก)
// @namespace    tailsx-tabstatus
// @version      1.2
// @description  ปิดป๊อปอัป "แพ็คประจำสัปดาห์" ให้เอง (กด ไม่แสดงในสัปดาห์นี้อีก) · โชว์ชื่อตัว · เลือด · ยาที่เหลือ บนชื่อแท็บ/หน้าต่าง ดูจากแถบงานได้ทุกจอ · ยาใกล้หมดขึ้น ⚠️ นำหน้า · หลุดเกมขึ้น ❌
// @match        https://play.tailsxlab.com/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_TabStatus.user.js
// @downloadURL  https://raw.githubusercontent.com/crowmainew-blip/tailsx-bots/main/TailsX_TabStatus.user.js
// ==/UserScript==
(function () {
  'use strict';
  if (window.__txTab) return; window.__txTab = 1;

  // ---------- ตั้งค่า (แก้ตัวเลขได้) ----------
  // ยาที่จะนับ: [รหัสของ, ชื่อย่อบนแท็บ, เตือนเมื่อเหลือน้อยกว่า]
  const POTS = [
    ['f_hpp5', 'HP', 20],    // HP Potion 5
    ['f_mpp5', 'MP', 20],    // MP Potion 5
    ['f_ton1', 'AT', 10],    // Angel Tonic
    ['f_ton2', 'RT', 5],     // Resilient Tonic
    ['f_qhp1', 'Sal', 5],    // HP Salve
    ['f_exl3', 'Life', 3],   // Life Elixir
  ];
  const SHOW_ZERO = false;   // false = ยาที่ไม่มีติดตัวเลย ไม่ต้องโชว์ (ยกเว้นตัวที่ตั้งเตือนไว้แล้วหมด)
  const EVERY = 1000;        // อัปเดตทุก 1 วิ

  const CLS = { sheep: '🐑', mole: '🐹', chameleon: '🦎', panda: '🐼', rabbit: '🐰', wolf: '🐺', whale: '🐋', cat: '🐱' };
  const G = () => window.__12t?.game;
  const vis = el => el && el.offsetParent !== null;
  const count = id => (G()?.char?.bag || []).reduce((a, b) => a + (b && b.id === id ? (b.n || 1) : 0), 0);
  // เคยมียานี้ติดตัวในรอบนี้ไหม (จะได้เตือนตอนหมด แต่ไม่เตือนยาที่ตัวนี้ไม่ได้ใช้)
  const seen = {};
  const origTitle = document.title;

  function status() {
    const g = G();
    // หลุดเกม: หน้าล็อกอินโผล่ (ช่องรหัสผ่าน) → ต้องล็อกอินเอง
    const pw = [...document.querySelectorAll('input[type=password]')].some(vis);
    if (pw || !g?.char) return { title: pw ? '❌ หลุด ต้องล็อกอิน' : '… กำลังโหลด', warn: pw };
    const c = g.me?.combat || g.char;
    const name = g.char.name || '?';
    const hp = c?.mhp ? Math.round(c.hp / c.mhp * 100) : null;
    const dead = !!(g.me && (g.me.dead || g.me.ghost || (g.me.hp != null && g.me.hp <= 0)));
    // เน็ตค้าง: อยู่ในเกมแต่ไม่ได้รับข้อมูลเกิน 15 วิ
    const rx = window.__12t?.net?.lastRx, lag = rx && performance.now() - rx > 15000; // lastRx นับแบบ performance.now()
    const warns = [], pots = [];
    for (const [id, lb, low] of POTS) {
      const n = count(id);
      if (n > 0) seen[id] = true;
      if (seen[id] && n < low) warns.push(lb + ' ' + n);
      if (n > 0 || SHOW_ZERO) pots.push(lb + ' ' + n);
    }
    const bag = g.char.bag, full = Array.isArray(bag) && bag.length && !bag.some(s => !s);
    if (full) warns.push('กระเป๋าเต็ม');
    const where = g.place?.kind === 'mission' ? (g.place.map?.meta?.scene || 'ในด่าน').replace(/^M?(\d+)_?/, '$1 ') : 'เมือง';
    const head = (dead ? '💀' : '') + (lag ? '📶ค้าง ' : '') + (warns.length ? '⚠️' + warns.join(' ') + ' | ' : '');
    const title = `${head}${CLS[g.char.cls] || ''}${name} ${hp != null ? hp + '%' : ''} | ${pots.join(' ') || 'ไม่มียา'} | ${where}`;
    return { title, warn: !!(warns.length || dead || lag) };
  }

  // ป๊อปอัป "แพ็คประจำสัปดาห์" เด้งตอนเข้าเกม/เที่ยงคืน แล้วบังบอท → กด "ไม่แสดงในสัปดาห์นี้อีก"
  const POPUP_BTN = /ไม่แสดงในสัปดาห์นี้อีก|Don.?t show (again )?this week/i;
  let popAt = 0;
  function closePackPopup() {
    if (Date.now() - popAt < 1500) return;
    // ปุ่มอาจเป็น button หรือ div ลายไม้ → เลือกตัวที่ข้อความสั้นสุด (ตัวปุ่มจริง ไม่ใช่กล่องที่ครอบ)
    const c = [...document.querySelectorAll('button, [role=button], .gbtn, div, span, a')]
      .filter(e => vis(e) && POPUP_BTN.test(e.textContent || '') && (e.textContent || '').trim().length < 40)
      .sort((x, y) => (x.textContent || '').length - (y.textContent || '').length);
    const b = c[0] && (c[0].closest('button, [role=button], .gbtn') || c[0]);
    if (b) { popAt = Date.now(); b.click(); }
  }

  setInterval(() => {
    try { closePackPopup(); } catch (e) {}
    try { const s = status(); if (document.title !== s.title) document.title = s.title; }
    catch (e) { /* เกมยังโหลดไม่เสร็จ */ }
  }, EVERY);

  // ใส่ไว้เผื่ออยากดูในคอนโซล
  window.__txTabStatus = () => status();
  void origTitle;
})();
