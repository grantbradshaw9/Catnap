(function () {
  'use strict';
  const E = window.CatEngine, LEVELS = window.CATNAP_LEVELS;
  const VERSION = '1.1';
  const $ = id => document.getElementById(id);
  const CS = 100, PAD = 6;

  const COLORS = [['pink', '#F6A6C1'], ['peach', '#FFC49B'], ['yellow', '#F8E08E'], ['green', '#B5DE9A'], ['mint', '#8ED9C2'],
    ['blue', '#9CC8F2'], ['lavender', '#C3B3F0'], ['sand', '#E2CDB0'], ['coral', '#F28F84'], ['grey', '#C9CDD6']];
  const COATS = [
    { name: 'Ginger', coat: '#F4A259', stripe: '#D97B2B', belly: '#FBD3A6', eye: '#3A2A20', line: '#2B2238' },
    { name: 'Smoky', coat: '#A9AFBD', stripe: '#7E8597', belly: '#DADDE5', eye: '#2E3B2A', line: '#2B2238' },
    { name: 'Midnight', coat: '#3A3646', stripe: '#3A3646', belly: '#57526A', eye: '#F6D55C', line: '#15121D' },
    { name: 'Snowball', coat: '#FBF7F0', stripe: '#E5D8C4', belly: '#FFFFFF', eye: '#3A6EA5', line: '#2B2238' },
    { name: 'Butterscotch', coat: '#EFD8B0', stripe: '#D2AD74', belly: '#FAEEDB', eye: '#4A3520', line: '#2B2238' },
    { name: 'Cocoa', coat: '#8C6A54', stripe: '#5E4535', belly: '#C9A98F', eye: '#2E2A16', line: '#2B2238' },
    { name: 'Tuxedo', coat: '#2F2C3A', stripe: '#2F2C3A', belly: '#FFFFFF', eye: '#9BD86B', line: '#15121D', mask: '#FFFFFF' },
    { name: 'Calico', coat: '#FBF5EC', stripe: '#FBF5EC', belly: '#FFFFFF', eye: '#4A3520', line: '#2B2238', patch: '#F0A050', patch2: '#3A3646' },
    { name: 'Siamese', coat: '#F1E4CF', stripe: '#F1E4CF', belly: '#FFF7EA', eye: '#4D8FD6', line: '#2B2238', patch: '#6B4F3F', patch2: '#6B4F3F', mask: '#8A6A55' },
    { name: 'Silver', coat: '#D3D9E2', stripe: '#6F7A8A', belly: '#EEF1F5', eye: '#4E9A6A', line: '#2B2238' },
    { name: 'Strawberry', coat: '#F7A8BC', stripe: '#E77D9A', belly: '#FFD9E3', eye: '#5A2A3A', line: '#2B2238' },
    { name: 'Goldie', coat: '#F6CB4A', stripe: '#E0A21E', belly: '#FFE9A6', eye: '#3A2A10', line: '#2B2238' },
    { name: 'Galaxy', coat: '#433C8C', stripe: '#FFD66B', belly: '#6C63C7', eye: '#FFD66B', line: '#15121D', patch: '#7C5CC9', patch2: '#2B2766' }
  ];
  const SIZE_NAMES = { 5: 'Kittens', 6: 'Catnaps', 7: 'Cosy', 8: 'Snoozers', 9: 'Deep sleep', 10: 'Hibernation' };
  const DAILY_SIZE = [9, 7, 7, 8, 8, 9, 10]; // Sun..Sat
  const DIFFS = { hard: ['Hard', { tries: 4, harden: 120, maxLvl: 5 }], expert: ['Expert', { tries: 6, harden: 260, maxLvl: 6 }], fiendish: ['Fiendish', { tries: 8, harden: 600, maxLvl: 6 }] };
  const DAILY_OPTS = { tries: 6, harden: 300, maxLvl: 6 };
  const WIN_TITLES = ['Purrfect!', 'Sweet dreams!', 'Cat-tastic!', 'Meow-velous!', 'All tucked in!'];
  const coatStyle = k => {
    const c = COATS[k % COATS.length];
    return `--coat:${c.coat};--stripe:${c.stripe};--belly:${c.belly};--eye:${c.eye};--line:${c.line};--patch:${c.patch || 'transparent'};--patch2:${c.patch2 || 'transparent'};--mask:${c.mask || 'transparent'}`;
  };

  /* ---------- storage ---------- */
  const KEY = 'catnap.v1';
  const DEF_SET = { celebrate: true, hearts: true, conflicts: true, tapOrder: 'x', sound: true, haptics: true };
  function fill(s) {
    s = s || {};
    const o = Object.assign({ v: 1, levels: {}, daily: {}, saves: {}, free: 0, freeSize: 8, freeDiff: 'expert', trophies: {}, treat: { last: '', day: 0 }, bestStreak: 0 }, s,
      { settings: Object.assign({}, DEF_SET, s.settings || {}),
        stats: Object.assign({ solved: 0, flawless: 0, fast: 0, big: 0, bigFast: 0, close: 0, owl: 0, fiendish: 0, noHintRun: 0, bestNoHint: 0 }, s.stats || {}) });
    if (!DIFFS[o.freeDiff]) o.freeDiff = 'expert';
    return o;
  }
  let store;
  try { const raw = JSON.parse(localStorage.getItem(KEY)); store = fill(raw && raw.v === 1 ? raw : null); } catch (e) { store = fill(null); }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* storage unavailable */ } }

  /* ---------- small helpers ---------- */
  const pad2 = x => String(x).padStart(2, '0');
  const dateKey = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  const fmtTime = ms => { const s = Math.floor(ms / 1000); return s >= 3600 ? Math.floor(s / 3600) + ':' + pad2(Math.floor(s / 60) % 60) + ':' + pad2(s % 60) : Math.floor(s / 60) + ':' + pad2(s % 60); };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function shuffled(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const hexRgb = h => { const v = parseInt(h.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
  function streak() {
    const d = new Date(); let s = 0;
    if (!store.daily[dateKey(d)]) d.setDate(d.getDate() - 1);
    while (store.daily[dateKey(d)]) { s++; d.setDate(d.getDate() - 1); }
    return s;
  }
  const levelsDone = () => Object.keys(store.levels).length;
  const nextLevel = () => { for (let i = 0; i < LEVELS.length; i++) if (!store.levels[i]) return i; return -1; };

  /* ---------- colours for rooms: keep similar colours apart ---------- */
  function assignColors(n, reg, seed) {
    const r = E.rng(seed), adj = new Set();
    for (let c = 0; c < n * n; c++) {
      const x = c % n, y = (c / n) | 0;
      if (x < n - 1 && reg[c] !== reg[c + 1]) adj.add(Math.min(reg[c], reg[c + 1]) * 16 + Math.max(reg[c], reg[c + 1]));
      if (y < n - 1 && reg[c] !== reg[c + n]) adj.add(Math.min(reg[c], reg[c + n]) * 16 + Math.max(reg[c], reg[c + n]));
    }
    const rgb = COLORS.map(c => hexRgb(c[1]));
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    let best = null, bc = Infinity;
    const base = [...Array(COLORS.length).keys()];
    for (let t = 0; t < 400 && bc > 0; t++) {
      const p = shuffled(base, r).slice(0, n);
      let cost = 0;
      for (const k of adj) { const d = dist(rgb[p[k >> 4]], rgb[p[k & 15]]); if (d < 130) cost += (130 - d) ** 2; }
      if (cost < bc) { bc = cost; best = p; }
    }
    return best;
  }

  /* ---------- board drawing ---------- */
  let uid = 0;
  function boardStatic(n, reg, colorIdx) {
    const id = 'bc' + (uid++), S = n * CS;
    let patches = '', seams = '', grid = '';
    for (let c = 0; c < n * n; c++) {
      const x = (c % n) * CS, y = ((c / n) | 0) * CS;
      patches += `<rect x="${x}" y="${y}" width="${CS}" height="${CS}" fill="${COLORS[colorIdx[reg[c]]][1]}"/>`;
      if (c % n < n - 1 && reg[c] !== reg[c + 1]) seams += `M${x + CS} ${y}v${CS}`;
      if (((c / n) | 0) < n - 1 && reg[c] !== reg[c + n]) seams += `M${x} ${y + CS}h${CS}`;
    }
    for (let i = 1; i < n; i++) grid += `M${i * CS} 0V${S}M0 ${i * CS}H${S}`;
    return {
      viewBox: `${-PAD} ${-PAD} ${S + 2 * PAD} ${S + 2 * PAD}`,
      html: `<defs><clipPath id="${id}"><rect width="${S}" height="${S}" rx="16"/></clipPath></defs>` +
        `<g clip-path="url(#${id})">${patches}<path d="${grid}" stroke="#2B2238" stroke-opacity=".2" stroke-width="2"/></g>` +
        `<g class="g-hl"></g><g class="g-fx"></g>` +
        `<path d="${seams}" fill="none" stroke="#2B2238" stroke-width="7" stroke-linecap="round"/>` +
        `<rect width="${S}" height="${S}" rx="16" fill="none" stroke="#2B2238" stroke-width="10"/>` +
        `<g class="g-marks"></g>`
    };
  }
  function xMark(n, c, cls) {
    const x = (c % n) * CS, y = ((c / n) | 0) * CS;
    return `<path class="mk ${cls || ''}" d="M${x + 38} ${y + 38}L${x + 62} ${y + 62}M${x + 62} ${y + 38}L${x + 38} ${y + 62}" stroke="#2B2238" stroke-opacity=".62" stroke-width="7" stroke-linecap="round"/>`;
  }
  function catMark(n, c, coat, cls, delay) {
    const x = (c % n) * CS, y = ((c / n) | 0) * CS;
    return `<use class="catu ${cls || ''}" href="#cat" x="${x + 6}" y="${y + 6}" width="88" height="88" style="${coatStyle(coat)}${delay ? ';animation-delay:' + delay + 'ms' : ''}"/>`;
  }
  function miniBoard(el, n, reg, cats, xs, seed) {
    const st = boardStatic(n, reg, assignColors(n, reg, seed || 1));
    el.innerHTML = `<svg viewBox="${st.viewBox}">${st.html}</svg>`;
    const g = el.querySelector('.g-marks');
    g.innerHTML = (xs || []).map(c => xMark(n, c)).join('') + (cats || []).map(c => catMark(n, c, reg[c] + 1)).join('');
  }

  /* ---------- sound + haptics ---------- */
  let AC = null;
  function ac() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(f0, f1, dur, type, vol, delay) {
    const a = ac(); if (!a) return;
    const t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const SFX = {
    x() { tone(540, 480, 0.05, 'triangle', 0.05); },
    clear() { tone(420, 360, 0.05, 'triangle', 0.035); },
    cat(k) { const m = Math.pow(1.06, Math.min(12, (k || 1) - 1)); tone(640 * m, 1040 * m, 0.09, 'sine', 0.09); tone(1040 * m, 720 * m, 0.18, 'sine', 0.07, 0.08); },
    star(i) { const f = [988, 1175, 1397][i] || 1397; tone(f, f, 0.16, 'triangle', 0.08); tone(f * 1.5, f * 1.5, 0.22, 'sine', 0.04, 0.05); },
    ding() { tone(1319, 1319, 0.12, 'triangle', 0.07); tone(1760, 1760, 0.25, 'triangle', 0.07, 0.1); },
    fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.07, i * 0.08)); },
    coin() { tone(1568, 2093, 0.07, 'square', 0.025); },
    bad() { tone(190, 120, 0.22, 'square', 0.04); },
    hint() { tone(660, 660, 0.1, 'sine', 0.06); tone(880, 880, 0.14, 'sine', 0.06, 0.1); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.07, i * 0.11)); }
  };
  function sfx(k, a) { if (store.settings.sound) try { SFX[k](a); } catch (e) { /* audio blocked */ } }
  function buzz(kind) {
    if (!store.settings.haptics) return;
    try {
      if (window.CatnapNative && window.CatnapNative.haptic) window.CatnapNative.haptic(kind);
      else if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(kind === 'heavy' ? [30, 40, 30] : kind === 'medium' ? 16 : 6);
    } catch (e) { /* no vibration */ }
  }

  /* ---------- navigation ---------- */
  const stack = [];
  let current = null;
  function showScreen(name) {
    if (current === 'game' && name !== 'game') leaveGame();
    document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== 's-' + name; });
    current = name;
    if (name === 'home') renderHome();
    if (name === 'levels') renderLevels();
    if (name === 'free') renderFree();
    if (name === 'settings') renderSettings();
    if (name === 'howto') renderHowto();
    if (name === 'coll') renderColl();
    if (name === 'game') { sizeBoard(); startTimer(); }
  }
  function go(name) { if (stack[stack.length - 1] !== name) stack.push(name); showScreen(name); }
  function replaceTop(name) { stack[stack.length - 1] = name; showScreen(name); }
  window.appBack = function () {
    if (!$('overlay').hidden) {
      const kind = $('overlay').dataset.kind;
      closeSheet();
      if (kind === 'confirm' || kind === 'pop') return true;
    }
    if (stack.length > 1) { stack.pop(); showScreen(stack[stack.length - 1]); return true; }
    return false;
  };
  document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => window.appBack()));

  /* ---------- overlay sheet ---------- */
  function openSheet(kind, html, wire) {
    $('sheet').innerHTML = html;
    $('overlay').dataset.kind = kind;
    $('overlay').hidden = false;
    stopTimer();
    wire($('sheet'));
  }
  function closeSheet() {
    $('overlay').hidden = true;
    if (current === 'game' && G && !G.done && !(heartsOn() && G.hearts <= 0)) startTimer();
  }
  $('overlay').addEventListener('click', e => { if (e.target === $('overlay') && $('overlay').dataset.kind === 'confirm') closeSheet(); });

  /* ---------- home ---------- */
  function renderHome() {
    const i = nextLevel();
    if (i < 0) { $('continue-label').textContent = 'All ' + LEVELS.length + ' levels solved'; $('continue-sub').textContent = 'Try the daily puzzle or free play'; }
    else {
      const n = +LEVELS[i].split(':')[0];
      $('continue-label').textContent = (store.saves['L' + i] ? 'Continue level ' : 'Play level ') + (i + 1);
      $('continue-sub').textContent = n + '×' + n + ' · ' + SIZE_NAMES[n];
    }
    const today = dateKey(new Date()), n = DAILY_SIZE[new Date().getDay()], st = streak();
    const done = store.daily[today];
    $('daily-sub').innerHTML = done ? `Solved in ${fmtTime(done.t)}` + (st > 1 ? ` · <b>${st}-day streak</b>` : '')
      : `${n}×${n} today` + (st > 0 ? ` · <b>${st}-day streak</b>` : '');
    const d = levelsDone();
    renderHud();
    $('coll-sub').textContent = `${catsUnlocked()} of ${COATS.length} cats · ${Object.keys(store.trophies).length} trophies`;
    $('levels-sub').textContent = d + ' of ' + LEVELS.length + ' solved';
    $('levels-bar').style.width = (100 * d / LEVELS.length) + '%';
  }
  (function quilt() {
    const r = E.rng(42); let h = '';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 10; x++) {
      const col = COLORS[Math.floor(r() * COLORS.length)][1];
      h += `<rect x="${4 + x * 22.2}" y="${4 + y * 21}" width="20.4" height="19.2" rx="3" fill="${col}"/>`;
    }
    $('quilt').innerHTML = h;
  })();
  $('b-continue').addEventListener('click', () => { const i = nextLevel(); if (i < 0) go('levels'); else startLevel(i); });
  $('b-daily').addEventListener('click', startDaily);
  $('b-levels').addEventListener('click', () => go('levels'));
  $('b-free').addEventListener('click', () => go('free'));
  $('b-howto').addEventListener('click', () => go('howto'));
  $('b-settings').addEventListener('click', () => go('settings'));
  $('b-coll').addEventListener('click', () => go('coll'));
  $('b-hud').addEventListener('click', () => go('coll'));

  /* ---------- levels ---------- */
  function renderLevels() {
    const next = nextLevel();
    let html = '', i = 0;
    while (i < LEVELS.length) {
      const n = +LEVELS[i].split(':')[0];
      let j = i; while (j < LEVELS.length && +LEVELS[j].split(':')[0] === n) j++;
      let done = 0, tiles = '';
      for (let k = i; k < j; k++) {
        if (store.levels[k]) done++;
        const cls = store.levels[k] ? 'done' : k === next ? 'next' : '';
        const r = store.levels[k], sn = r ? (r.s || starsOf(r)) : 0;
        const st = r ? `<span class="lv-st">${'<i>★</i>'.repeat(sn)}${'★'.repeat(3 - sn)}</span>` : '';
        tiles += `<button class="lv ${cls} ${store.saves['L' + k] ? 'part' : ''}" data-l="${k}" aria-label="Level ${k + 1}${r ? ', ' + sn + ' stars' : ''}">${k + 1}${st}</button>`;
      }
      html += `<div class="lv-group"><div class="lv-head"><h3>${n}×${n} · ${SIZE_NAMES[n]}</h3><span>${done}/${j - i}</span></div><div class="lv-grid">${tiles}</div></div>`;
      i = j;
    }
    $('levels-list').innerHTML = html;
    $('levels-count').textContent = levelsDone() + '/' + LEVELS.length;
    const nb = $('levels-list').querySelector('.next');
    if (nb) nb.scrollIntoView({ block: 'center' });
  }
  $('levels-list').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) startLevel(+b.dataset.l); });

  /* ---------- free play ---------- */
  function renderFree() {
    $('free-size').innerHTML = [5, 6, 7, 8, 9, 10].map(n => `<button data-n="${n}" aria-pressed="${store.freeSize === n}">${n}×${n}</button>`).join('');
    $('free-diff').innerHTML = Object.keys(DIFFS).map(k => `<button data-d="${k}" aria-pressed="${store.freeDiff === k}">${DIFFS[k][0]}</button>`).join('');
    const p = E.generate(store.freeSize, 99 + store.freeSize);
    miniBoard($('free-preview'), p.n, p.reg, [], [], 7);
    const s = store.saves.F;
    $('b-free-resume').hidden = !s;
    if (s) $('b-free-resume').textContent = `Resume your ${s.e.split(':')[0]}×${s.e.split(':')[0]} puzzle`;
    $('free-count').textContent = store.free ? `${store.free} free-play puzzle${store.free === 1 ? '' : 's'} solved` : 'A fresh puzzle every time, made right on your phone.';
  }
  $('free-size').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) { store.freeSize = +b.dataset.n; persist(); renderFree(); } });
  $('free-diff').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) { store.freeDiff = b.dataset.d; persist(); renderFree(); } });
  $('b-free-start').addEventListener('click', () => startFree(false));
  $('b-free-resume').addEventListener('click', () => startFree(true));

  /* ---------- how to ---------- */
  let howDone = false;
  function renderHowto() {
    if (howDone) return; howDone = true;
    const p = E.decode(LEVELS[1]);
    miniBoard($('how-board'), p.n, p.reg, p.sol.map((c, r) => r * p.n + c), [], 3);
    miniBoard($('how-touch'), 3, [0, 0, 0, 0, 0, 0, 0, 0, 0], [4], [0, 1, 2, 3, 5, 6, 7, 8], 5);
  }

  /* ---------- settings ---------- */
  const SETTINGS = [
    ['celebrate', 'Celebrations', 'Cheers, sparkles, confetti and reward pop-ups.'],
    ['hearts', 'Hearts', 'A cat in the wrong spot costs one of three hearts. Off: a relaxed game where clashes are shown instead.'],
    ['conflicts', 'Show clashes', 'Tint cats that break a rule, and any row, column or room left with no free square.'],
    ['tapOrder', 'Tap to', 'Cross out: tap toggles ×, double-tap or hold for a cat. Place cat: tap toggles a cat, hold for ×.'],
    ['sound', 'Sounds', 'Soft taps and little mews.'],
    ['haptics', 'Vibration', 'A light tick on each move.']
  ];
  function renderSettings() {
    $('set-list').innerHTML = SETTINGS.map(([k, t, d]) => {
      const v = store.settings[k];
      const ctl = k === 'tapOrder' ? `<span class="pill">${v === 'x' ? 'Cross out' : 'Place cat'}</span>` : '<span class="sw"></span>';
      return `<button class="set" data-k="${k}" role="${k === 'tapOrder' ? 'button' : 'switch'}" aria-checked="${!!v}"><span><b>${t}</b><small>${d}</small></span>${ctl}</button>`;
    }).join('');
    const days = Object.keys(store.daily).length;
    $('stats').innerHTML = `<div class="stat"><b>${levelsDone()}</b><span>Levels</span></div><div class="stat"><b>${days}</b><span>Dailies</span></div><div class="stat"><b>${store.free}</b><span>Free play</span></div>`;
    $('ver').textContent = VERSION;
  }
  $('set-list').addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const k = b.dataset.k;
    store.settings[k] = k === 'tapOrder' ? (store.settings[k] === 'x' ? 'cat' : 'x') : !store.settings[k];
    persist(); renderSettings(); buzz('light');
  });
  let armT = null;
  $('b-reset').addEventListener('click', () => {
    const b = $('b-reset');
    if (!b.classList.contains('armed')) {
      b.classList.add('armed'); b.textContent = 'Tap again to erase all progress';
      clearTimeout(armT); armT = setTimeout(() => { b.classList.remove('armed'); b.textContent = 'Reset all progress'; }, 4000);
      return;
    }
    clearTimeout(armT);
    store = fill({ settings: store.settings }); store.fish = 0; persist();
    b.classList.remove('armed'); b.textContent = 'Progress erased';
    setTimeout(() => { b.textContent = 'Reset all progress'; }, 2000);
    renderSettings();
  });

  /* ================= REWARDS ================= */
  const CAT_UNLOCK = [0, 0, 0, 40, 100, 180, 280, 400, 550, 750, 1000, 1400, 2000];
  const RANKS = ['Kitten', 'Napper', 'Dozer', 'Snoozer', 'Dreamer', 'Night Owl', 'Moon Cat', 'Cat Whisperer', 'Grand Mouser', 'Legend'];
  const TREATS = [5, 10, 15, 20, 25, 30, 50];
  const PRAISE = ['Nice!', 'Great!', 'Purr-fect!', 'Amazing!', 'Paw-some!', 'Unstoppable!', 'Cat-tastic!', 'Legendary!'];
  const TROPHIES = [
    ['first', 'First nap', 'Solve your first puzzle', 'solved', 1],
    ['flawless', 'Flawless', 'Solve a puzzle with no mistakes and no hints', 'flawless', 1],
    ['zoomies', 'Zoomies', 'Solve a puzzle in under a minute', 'fast', 1],
    ['nine', 'Nine lives', 'Finish a puzzle on your last heart', 'close', 1],
    ['owl', 'Night owl', 'Solve a puzzle between midnight and 5 am', 'owl', 1],
    ['bigbed', 'Big bed', 'Solve a 10×10', 'big', 1],
    ['lightning', 'Lightning paws', 'Solve a 10×10 in under 5 minutes', 'bigFast', 1],
    ['daily1', 'Early bird', 'Solve a daily puzzle', 'dailies', 1],
    ['streak3', 'Three in a row', 'Keep a 3-day daily streak', 'bestStreak', 3],
    ['streak7', 'Week of naps', 'Keep a 7-day daily streak', 'bestStreak', 7],
    ['peek', 'No peeking', 'Solve 10 puzzles in a row without hints', 'bestNoHint', 10],
    ['fiendish', 'Fiendish!', 'Solve a Fiendish free-play puzzle', 'fiendish', 1],
    ['l10', 'Getting cosy', 'Solve 10 levels', 'levels', 10],
    ['l50', 'Cat nap pro', 'Solve 50 levels', 'levels', 50],
    ['l100', 'Century nap', 'Solve 100 levels', 'levels', 100],
    ['l250', 'Quarter of the way', 'Solve 250 levels', 'levels', 250],
    ['l500', 'Halfway home', 'Solve 500 levels', 'levels', 500],
    ['l1000', 'Every cat asleep', 'Solve all 1,000 levels', 'levels', 1000],
    ['stars100', 'Star gazer', 'Collect 100 stars', 'stars', 100],
    ['stars1000', 'Constellation', 'Collect 1,000 stars', 'stars', 1000],
    ['cats', 'Cat collector', 'Unlock every cat', 'cats', 13]
  ];
  const celebrate = () => store.settings.celebrate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const baseFish = n => 2 * n - 5;
  const starsOf = r => 1 + (r.m === 0 ? 1 : 0) + (r.h === 0 ? 1 : 0);
  const totalStars = () => Object.values(store.levels).reduce((a, r) => a + (r.s || starsOf(r)), 0);
  const catsUnlocked = (fish = store.fish) => CAT_UNLOCK.filter(t => fish >= t).length;
  const rankOf = L => RANKS[Math.min(RANKS.length - 1, Math.floor((L - 1) / 4))];
  function levelInfo(xp) {
    let L = 1, need = 60;
    while (xp >= need) { xp -= need; L++; need = 40 + 20 * L; }
    return { L, into: xp, need, pct: 100 * xp / need, rank: rankOf(L) };
  }
  // One-time: give earlier players fish for what they'd already solved.
  if (typeof store.fish !== 'number') {
    store.fish = 0;
    for (const i in store.levels) { const r = store.levels[i]; r.s = r.s || starsOf(r); store.fish += baseFish(+(LEVELS[i] || '8').split(':')[0]) + 3 * r.s; }
    for (const d in store.daily) store.fish += 2 * (baseFish(8) + 3 * starsOf(store.daily[d]));
    store.fish += store.free * 15;
    store.stats.solved = Object.keys(store.levels).length + Object.keys(store.daily).length + store.free;
    persist();
  }
  function statVals() {
    return Object.assign({}, store.stats, { levels: levelsDone(), dailies: Object.keys(store.daily).length, bestStreak: Math.max(store.bestStreak || 0, streak()), stars: totalStars(), cats: catsUnlocked() });
  }
  function newTrophies() {
    const v = statVals(), got = [];
    for (const t of TROPHIES) if (!store.trophies[t[0]] && (v[t[3]] || 0) >= t[4]) { store.trophies[t[0]] = dateKey(new Date()); got.push(t); }
    return got;
  }
  function addFish(amount) {
    const before = store.fish;
    store.fish += amount;
    const c0 = catsUnlocked(before), c1 = catsUnlocked();
    return { amount, before, l0: levelInfo(before).L, l1: levelInfo(store.fish).L, newCats: [...Array(c1 - c0).keys()].map(i => c0 + i) };
  }
  function rewardPops(g) {
    const pops = [];
    if (g.l1 > g.l0) {
      const newRank = rankOf(g.l1) !== rankOf(g.l0);
      pops.push({ html: `<div class="badge-big">${g.l1}</div><h2>Level up!</h2><p>${newRank ? `New rank: <b>${rankOf(g.l1)}</b>. ` : ''}You’re now level ${g.l1}.</p>`, btn: 'Awesome!' });
    }
    for (const k of g.newCats) pops.push({ html: `<svg class="art big" viewBox="0 0 100 100"><use href="#cat" style="${coatStyle(k)}"/></svg><h2>New cat unlocked!</h2><p><b>${COATS[k].name}</b> will start napping on your boards.</p>`, btn: 'Meow!' });
    return pops;
  }
  function runPops(list, done) {
    if (!list.length) { if (done) done(); return; }
    const p = list.shift();
    openSheet('pop', `<div class="pop">${p.html}</div><button class="btn primary" data-a="ok">${p.btn}</button>`, sh => {
      sh.querySelector('[data-a=ok]').onclick = () => { closeSheet(); runPops(list, done); };
    });
    sfx('fanfare'); buzz('medium'); confetti(80);
  }
  function renderHud() {
    const li = levelInfo(store.fish);
    $('hud-lvl').textContent = li.L;
    $('hud-rank').textContent = li.rank;
    $('hud-xpt').textContent = `${Math.floor(li.into)}/${li.need}`;
    $('hud-xp').style.width = li.pct + '%';
    $('hud-fish').textContent = store.fish.toLocaleString();
  }
  function renderColl() {
    const li = levelInfo(store.fish), v = statVals(), have = catsUnlocked();
    $('coll-fish').innerHTML = `<svg><use href="#i-fish"/></svg>${store.fish.toLocaleString()}`;
    $('coll-lvl').innerHTML = `<span class="lvl-badge">${li.L}</span><div><b>${li.rank}</b><small>${Math.floor(li.need - li.into)} fish to level ${li.L + 1} · ${v.stars} stars</small><span class="xpbar"><i style="width:${li.pct}%"></i></span></div>`;
    $('cats-h').textContent = `Cats · ${have} of ${COATS.length}`;
    $('cat-grid').innerHTML = COATS.map((c, k) => {
      const ok = k < have;
      return `<div class="catc ${ok ? '' : 'locked'}"><svg viewBox="0 0 100 100"><use href="#cat" style="${coatStyle(k)}"/></svg><b>${ok ? c.name : '???'}</b><small>${ok ? 'Unlocked' : CAT_UNLOCK[k].toLocaleString() + ' fish'}</small></div>`;
    }).join('');
    $('tro-h').textContent = `Trophies · ${Object.keys(store.trophies).length} of ${TROPHIES.length}`;
    $('tro-list').innerHTML = TROPHIES.map(t => {
      const got = !!store.trophies[t[0]], cur = Math.min(v[t[3]] || 0, t[4]);
      return `<div class="tro ${got ? 'got' : ''}"><span class="ic"><svg><use href="#i-trophy"/></svg></span><span><b>${t[1]}</b><small>${t[2]}</small></span><span class="pr">${got ? '✓' : t[4] > 1 ? cur + '/' + t[4] : ''}</span></div>`;
    }).join('');
  }
  function dailyTreat() {
    const now = new Date(), today = dateKey(now), y = new Date(); y.setDate(y.getDate() - 1);
    const t = store.treat || { last: '', day: 0 };
    if (t.last === today) return;
    const day = t.last === dateKey(y) ? (t.day % 7) + 1 : 1, amt = TREATS[day - 1];
    store.treat = { last: today, day };
    const g = addFish(amt);
    const tro = newTrophies();
    persist(); renderHome();
    if (!celebrate()) { tro.forEach(x => toast(x[1], x[2])); return; }
    const days = TREATS.map((v, i) => `<div class="tday ${i < day - 1 ? 'got' : ''} ${i === day - 1 ? 'now' : ''}">Day ${i + 1}<b>${v}</b></div>`).join('');
    runPops([{ html: `<svg class="art" viewBox="0 0 160 100"><use href="#sleeper" style="${coatStyle(day % catsUnlocked())}"/></svg><h2>Daily treat!</h2><p>${day > 1 ? `Day ${day} in a row! ` : 'Welcome back! '}Here’s <b>+${amt} fish</b>. Come back tomorrow for a bigger one.</p><div class="treats">${days}</div>`, btn: 'Yum!' }].concat(rewardPops(g)),
      () => { renderHome(); tro.forEach(x => toast(x[1], x[2])); });
  }

  /* toasts for trophies */
  const toastQ = [];
  let toastOn = false;
  function toast(title, sub) { toastQ.push([title, sub]); if (!toastOn) nextToast(); }
  function nextToast() {
    const t = toastQ.shift();
    if (!t) { toastOn = false; return; }
    toastOn = true;
    const el = document.createElement('div');
    el.className = 'ttoast';
    el.innerHTML = `<svg><use href="#i-trophy"/></svg><span><b>Trophy: ${esc(t[0])}</b><small>${esc(t[1])}</small></span>`;
    document.body.appendChild(el);
    sfx('ding'); buzz('light');
    setTimeout(() => el.classList.add('out'), 2600);
    setTimeout(() => { el.remove(); nextToast(); }, 2950);
  }

  /* confetti */
  let parts = [], raf = 0;
  function confetti(count) {
    if (!celebrate()) return;
    let cv = $('confetti');
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'confetti'; document.body.appendChild(cv); }
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    const cols = ['#FFD66B', '#F6A6C1', '#8ED9C2', '#9CC8F2', '#C3B3F0', '#FFC49B', '#FF6B8A', '#FFFFFF'];
    for (let i = 0; i < count; i++) {
      parts.push({ x: W * (0.15 + Math.random() * 0.7), y: H * (0.3 + Math.random() * 0.15), vx: (Math.random() - 0.5) * 10, vy: -7 - Math.random() * 10,
        a: Math.random() * 6, va: (Math.random() - 0.5) * 0.35, s: 6 + Math.random() * 6, c: cols[i % cols.length], k: i % 4, life: 0 });
    }
    const ctx = cv.getContext('2d');
    const star = (r) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, t = i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(t) * rr, Math.sin(t) * rr); } ctx.closePath(); ctx.fill(); };
    function step() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      parts = parts.filter(p => p.y < H + 40 && p.life < 260);
      for (const p of parts) {
        p.vy += 0.28; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.a += p.va; p.life++;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c;
        if (p.k === 0) ctx.fillRect(-p.s / 2, -p.s * 0.3, p.s, p.s * 0.6);
        else if (p.k === 1) { ctx.beginPath(); ctx.arc(0, 0, p.s * 0.4, 0, 7); ctx.fill(); }
        else if (p.k === 2) star(p.s * 0.7);
        else { ctx.beginPath(); ctx.ellipse(0, 0, p.s * 0.6, p.s * 0.35, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(p.s * 0.5, 0); ctx.lineTo(p.s, -p.s * 0.35); ctx.lineTo(p.s, p.s * 0.35); ctx.fill(); }
        ctx.restore();
      }
      if (parts.length) raf = requestAnimationFrame(step); else { raf = 0; ctx.clearRect(0, 0, W, H); }
    }
    if (!raf) raf = requestAnimationFrame(step);
  }

  /* cheers on the board */
  function cellCenter(c) {
    const w = $('board-wrap').getBoundingClientRect(), r = $('board').getBoundingClientRect(), k = r.width / (G.n * CS + 2 * PAD);
    return { x: r.left - w.left + (PAD + (c % G.n) * CS + CS / 2) * k, y: r.top - w.top + (PAD + Math.floor(c / G.n) * CS + CS / 2) * k };
  }
  function floatText(c, text, cls) {
    if (!celebrate()) return;
    const p = cellCenter(c), el = document.createElement('div'), W = $('board-wrap').clientWidth;
    el.className = 'float ' + (cls || '');
    el.textContent = text;
    el.style.left = Math.max(80, Math.min(W - 80, p.x)) + 'px'; el.style.top = p.y + 'px';
    $('fx').appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }
  function sparkle(c) {
    if (!celebrate()) return;
    const p = cellCenter(c);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2, d = 28 + Math.random() * 22, el = document.createElement('i');
      el.className = 'spark';
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
      el.style.setProperty('--dx', Math.cos(a) * d + 'px'); el.style.setProperty('--dy', Math.sin(a) * d + 'px');
      el.style.background = ['#FFD66B', '#FFFFFF', '#F6A6C1'][i % 3];
      $('fx').appendChild(el);
      setTimeout(() => el.remove(), 750);
    }
  }
  function sweep(c) {
    if (!celebrate()) return;
    const n = G.n, g = $('board').querySelector('.g-fx'), r = (c / n) | 0, k = c % n, cells = new Set();
    if (!g) return;
    for (let j = 0; j < n; j++) { cells.add(r * n + j); cells.add(j * n + k); }
    G.reg.forEach((x, i) => { if (x === G.reg[c]) cells.add(i); });
    let h = '';
    cells.forEach(i => { h += `<rect class="sweep" x="${(i % n) * CS}" y="${((i / n) | 0) * CS}" width="${CS}" height="${CS}" style="animation-delay:${(Math.abs((i % n) - k) + Math.abs(((i / n) | 0) - r)) * 35}ms"/>`; });
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    el.innerHTML = h; g.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }
  function banner(text, small) {
    if (!celebrate()) return;
    const el = document.createElement('div');
    el.className = 'banner' + (small ? ' small' : '');
    el.innerHTML = `<b>${esc(text)}</b>`;
    $('fx').appendChild(el);
    setTimeout(() => el.remove(), 1650);
  }

  /* ================= GAME ================= */
  let G = null;
  const heartsOn = () => store.settings.hearts && G && !G.noHearts;

  function makeGame(kind, key, title, meta, puzzle, seed, extra) {
    const n = puzzle.n, reg = puzzle.reg;
    const st = E.newState(n, reg);
    G = {
      kind, key, title, meta, n, reg, enc: E.encode(puzzle), seed,
      sol: puzzle.sol, solSet: new Set(puzzle.sol.map((c, r) => r * n + c)),
      peers: st.peers, U: st.U, colorIdx: assignColors(n, reg, seed),
      coats: (() => { const pool = shuffled([...Array(catsUnlocked()).keys()], E.rng(seed + 9)); return [...Array(n).keys()].map(i => pool[i % pool.length]); })(),
      combo: 0,
      cells: new Array(n * n).fill(0), hearts: 3, mistakes: 0, hints: 0, time: 0, noHearts: false,
      undo: [], done: false, fresh: -1, bad: -1, hint: null
    };
    Object.assign(G, extra || {});
    const s = store.saves[key];
    if (s && s.e === G.enc) {
      G.cells = s.c.split('').map(Number); G.hearts = s.h; G.mistakes = s.m; G.hints = s.k; G.time = s.t; G.noHearts = !!s.nh;
    }
    const b = boardStatic(n, reg, G.colorIdx);
    const svg = $('board');
    svg.setAttribute('viewBox', b.viewBox);
    svg.innerHTML = b.html;
    $('g-name').textContent = title;
    $('g-meta').textContent = meta;
    setMsg();
    go('game');
    render();
    if (heartsOn() && G.hearts <= 0) setTimeout(outOfHearts, 200);
  }
  function startLevel(i) {
    const p = E.decode(LEVELS[i]);
    makeGame('level', 'L' + i, 'Level ' + (i + 1), p.n + '×' + p.n + ' · ' + SIZE_NAMES[p.n], p, 1000 + i, { level: i });
  }
  function busy(fn) {
    openSheet('busy', `<svg class="art" viewBox="0 0 160 100"><use href="#sleeper" style="${coatStyle(4)}"/></svg><h2>Shuffling rooms…</h2><p>Building a puzzle with exactly one answer.</p>`, () => {});
    setTimeout(() => { try { fn(); } finally { if ($('overlay').dataset.kind === 'busy') closeSheet(); } }, 60);
  }
  function startDaily() {
    const d = new Date(), key = dateKey(d), n = DAILY_SIZE[d.getDay()];
    const seed = E.hashStr('catnap-daily-' + key);
    const s = store.saves['D' + key];
    if (!s) return busy(() => openDaily(d, key, n, seed, E.generate(n, seed, DAILY_OPTS)));
    openDaily(d, key, n, seed, E.decode(s.e));
  }
  function openDaily(d, key, n, seed, p) {
    makeGame('daily', 'D' + key, 'Daily puzzle', d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }) + ' · ' + n + '×' + n, p, seed, { date: key });
  }
  function startFree(resume) {
    const s = store.saves.F;
    let p, seed;
    if (resume && s) { p = E.decode(s.e); seed = s.sd || 5; }
    else {
      return busy(() => {
        delete store.saves.F;
        const sd = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
        openFree(E.generate(store.freeSize, sd, DIFFS[store.freeDiff][1]), sd, DIFFS[store.freeDiff][0]);
      });
    }
    openFree(p, seed, s.dl || '');
  }
  function openFree(p, seed, dl) {
    makeGame('free', 'F', 'Free play', p.n + '×' + p.n + (dl ? ' · ' + dl : ''), p, seed, { diffLabel: dl });
    if (stack[stack.length - 2] === 'game') stack.splice(stack.length - 2, 1);
  }

  function saveGame() {
    if (!G) return;
    if (G.done) { delete store.saves[G.key]; persist(); return; }
    const empty = G.cells.every(v => !v) && G.time < 3000 && G.hearts === 3;
    if (empty) delete store.saves[G.key];
    else store.saves[G.key] = { e: G.enc, c: G.cells.join(''), h: G.hearts, m: G.mistakes, k: G.hints, t: Math.round(G.time), nh: G.noHearts ? 1 : 0, sd: G.seed, dl: G.diffLabel };
    persist();
  }
  function leaveGame() { stopTimer(); saveGame(); }

  /* timer */
  let tick = null, lastT = 0;
  function advance() { const now = performance.now(); if (G && !G.done) G.time += now - lastT; lastT = now; }
  function startTimer() {
    if (tick || !G || G.done || current !== 'game' || !$('overlay').hidden || document.hidden) return;
    lastT = performance.now();
    tick = setInterval(() => { advance(); $('g-timer').textContent = fmtTime(G.time); }, 500);
  }
  function stopTimer() { if (tick) { advance(); clearInterval(tick); tick = null; } }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopTimer(); saveGame(); } else startTimer();
  });
  window.addEventListener('pagehide', () => { stopTimer(); saveGame(); });

  /* board sizing */
  function sizeBoard() {
    const w = $('board-wrap'), cs = getComputedStyle(w);
    const side = Math.floor(Math.min(w.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), w.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)));
    if (side > 0) { $('board').setAttribute('width', side); $('board').setAttribute('height', side); }
  }
  const ro = new ResizeObserver(() => { if (current === 'game') sizeBoard(); });
  ro.observe($('board-wrap'));

  /* derived state */
  function conflicts() {
    const n = G.n, bad = new Set(), dead = new Set();
    if (!store.settings.conflicts) return { bad, dead };
    const cats = []; G.cells.forEach((v, c) => { if (v === 2) cats.push(c); });
    for (let i = 0; i < cats.length; i++) for (let j = i + 1; j < cats.length; j++) {
      if (G.peers[cats[i]].includes(cats[j])) { bad.add(cats[i]); bad.add(cats[j]); }
    }
    for (const u of G.U) {
      if (u.cells.some(c => G.cells[c] === 2)) continue;
      if (u.cells.every(c => G.cells[c] === 1)) u.cells.forEach(c => dead.add(c));
    }
    return { bad, dead };
  }

  function render() {
    const n = G.n, { bad, dead } = conflicts();
    let marks = '', hl = '';
    const rect = (c, cls) => `<rect class="${cls}" x="${(c % n) * CS}" y="${((c / n) | 0) * CS}" width="${CS}" height="${CS}"/>`;
    dead.forEach(c => { hl += rect(c, 'dead'); });
    bad.forEach(c => { hl += rect(c, 'cf'); });
    if (G.hint) {
      G.hint.focus.forEach(c => { hl += rect(c, 'hl'); });
      G.hint.target.forEach(c => { hl += `<rect class="hl-t" x="${(c % n) * CS + 5}" y="${((c / n) | 0) * CS + 5}" width="${CS - 10}" height="${CS - 10}" rx="12"/>`; });
    }
    if (G.bad >= 0) hl += rect(G.bad, 'wrong');
    for (let c = 0; c < n * n; c++) {
      if (G.cells[c] === 1) marks += xMark(n, c);
    }
    let k = 0;
    for (let c = 0; c < n * n; c++) {
      if (G.cells[c] !== 2) continue;
      const cls = G.done ? 'hop' : c === G.fresh ? 'new' : '';
      marks += catMark(n, c, G.coats[G.reg[c]], cls, G.done ? 80 * k++ : 0);
    }
    if (G.bad >= 0 && G.badCat) marks += catMark(n, G.bad, G.coats[G.reg[G.bad]], 'bad');
    $('board').querySelector('.g-hl').innerHTML = hl;
    $('board').querySelector('.g-marks').innerHTML = marks;
    G.fresh = -1;
    // status
    const cats = G.cells.filter(v => v === 2).length;
    $('g-progress').textContent = `${cats} of ${n} cats`;
    $('g-timer').textContent = fmtTime(G.time);
    if (heartsOn()) {
      const hs = $('g-hearts');
      if (hs.children.length !== 3 || hs.querySelector('.off')) hs.innerHTML = '<svg><use href="#i-heart"/></svg>'.repeat(3);
      [...hs.children].forEach((s, i) => s.classList.toggle('lost', i >= G.hearts));
    } else $('g-hearts').innerHTML = '<span class="off">Relaxed</span>';
    $('t-undo').disabled = !G.undo.length || G.done;
  }

  function setMsg(text, cls) {
    const m = $('msg');
    m.className = 'msg' + (cls ? ' ' + cls : '');
    if (text) { m.textContent = text; return; }
    const tipFor = G && G.kind === 'level' && G.level < 3
      ? 'Tap to cross a square out, tap again to clear it. Double-tap or hold to place a cat.'
      : 'One cat per row, column and room. Cats can’t touch, even at corners.';
    m.textContent = tipFor;
  }

  /* moves */
  function pushUndo(snap) { G.undo.push(snap || G.cells.slice()); if (G.undo.length > 300) G.undo.shift(); }
  function clearHint() { if (G.hint) { G.hint = null; setMsg(); } }
  function placeCat(c) {
    if (heartsOn() && !G.solSet.has(c)) {
      G.hearts--; G.mistakes++; G.cells[c] = 1; G.bad = c; G.badCat = true; G.combo = 0;
      sfx('bad'); buzz('heavy'); floatText(c, 'Oops!', 'bad');
      const hs = $('g-hearts').children[G.hearts]; if (hs) { hs.classList.add('pop'); setTimeout(() => hs.classList.remove('pop'), 500); }
      setMsg(G.hearts > 0 ? 'Not a spot for a cat. ' + (G.hearts === 1 ? 'Last heart!' : G.hearts + ' hearts left.') : 'Out of hearts.', 'bad');
      setTimeout(() => { if (G && G.bad === c) { G.bad = -1; G.badCat = false; render(); } }, 650);
      if (G.hearts <= 0) setTimeout(outOfHearts, 700);
      return;
    }
    G.cells[c] = 2; G.fresh = c; buzz('medium');
    if (!G.solSet.has(c)) G.mistakes++;   // relaxed mode: counted quietly, shown at the end
    if (heartsOn()) {
      G.combo++;
      sfx('cat', G.combo);
      floatText(c, PRAISE[Math.min(PRAISE.length - 1, G.combo - 1)] + (G.combo >= 3 ? ' ×' + G.combo : ''), G.combo >= 3 ? 'big' : '');
    } else { sfx('cat', 1); floatText(c, '+1'); }
    sparkle(c); sweep(c);
    const cats = G.cells.filter(v => v === 2).length;
    if (cats === G.n - 1) setTimeout(() => banner('One more cat!', true), 380);
    else if (cats === Math.ceil(G.n / 2) && !G.half) { G.half = true; setTimeout(() => banner('Halfway there!', true), 380); }
  }
  // Cross-out mode: a tap toggles ×, and a quick second tap on the × it just made places a cat.
  // Tapping an × later always clears it. Place-cat mode: a tap toggles a cat.
  let lastX = { c: -1, t: 0 };
  const DOUBLE_MS = 330;
  function tap(c) {
    const v = G.cells[c], now = performance.now();
    if (store.settings.tapOrder === 'x') {
      if (v === 1 && lastX.c === c && now - lastX.t < DOUBLE_MS) {
        lastX = { c: -1, t: 0 };
        placeCat(c);              // same undo step as the × it replaces
      } else {
        pushUndo();
        if (v === 0) { G.cells[c] = 1; lastX = { c, t: now }; sfx('x'); buzz('light'); }
        else { G.cells[c] = 0; lastX = { c: -1, t: 0 }; sfx('clear'); buzz('light'); }
      }
    } else {
      pushUndo();
      if (v === 0) placeCat(c);
      else { G.cells[c] = 0; sfx('clear'); buzz('light'); }
    }
    commit();
  }
  function commit() { render(); saveGame(); checkWin(); }

  /* pointer input: tap, drag to mark, hold for a cat */
  let P = null;
  function cellAt(e) {
    const r = $('board').getBoundingClientRect(), S = G.n * CS + 2 * PAD, k = r.width / S;
    const x = (e.clientX - r.left) / k - PAD, y = (e.clientY - r.top) / k - PAD;
    if (x < 0 || y < 0 || x >= G.n * CS || y >= G.n * CS) return -1;
    return Math.floor(y / CS) * G.n + Math.floor(x / CS);
  }
  function dragApply(c) {
    const v = G.cells[c];
    if (P.mode === 'mark' && v === 0) { G.cells[c] = 1; P.changed = true; buzz('light'); }
    else if (P.mode === 'erase' && v === 1) { G.cells[c] = 0; P.changed = true; buzz('light'); }
  }
  $('board').addEventListener('pointerdown', e => {
    if (!G || G.done || (heartsOn() && G.hearts <= 0)) return;
    const c = cellAt(e); if (c < 0) return;
    e.preventDefault();
    try { $('board').setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    clearHint();
    P = { id: e.pointerId, start: c, last: c, moved: false, mode: null, snap: G.cells.slice(), changed: false, long: false };
    P.t = setTimeout(() => {
      if (!P || P.moved) return;
      P.long = true;
      if (store.settings.tapOrder === 'x') { if (G.cells[c] !== 2) { pushUndo(P.snap); placeCat(c); commit(); } }
      else if (G.cells[c] === 0) { pushUndo(P.snap); G.cells[c] = 1; sfx('x'); buzz('medium'); commit(); }
    }, 420);
  });
  $('board').addEventListener('pointermove', e => {
    if (!P || e.pointerId !== P.id) return;
    const c = cellAt(e); if (c < 0 || c === P.last || P.long) return;
    clearTimeout(P.t);
    if (!P.moved) { P.moved = true; P.mode = G.cells[P.start] === 1 ? 'erase' : 'mark'; dragApply(P.start); }
    const n = G.n, ax = P.last % n, ay = (P.last / n) | 0, bx = c % n, by = (c / n) | 0;
    const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let i = 1; i <= steps; i++) dragApply(Math.round(ay + (by - ay) * i / steps) * n + Math.round(ax + (bx - ax) * i / steps));
    P.last = c;
    render();
  });
  function endPointer(e, cancelled) {
    if (!P || e.pointerId !== P.id) return;
    clearTimeout(P.t);
    const p = P; P = null;
    if (p.long) return;
    if (p.moved) { if (p.changed) { pushUndo(p.snap); sfx('x'); commit(); } return; }
    if (!cancelled) tap(p.start);
  }
  $('board').addEventListener('pointerup', e => endPointer(e, false));
  $('board').addEventListener('pointercancel', e => endPointer(e, true));
  $('board').addEventListener('contextmenu', e => e.preventDefault());

  /* tools */
  $('t-undo').addEventListener('click', () => {
    if (!G || G.done || !G.undo.length) return;
    G.cells = G.undo.pop(); clearHint(); G.bad = -1; sfx('clear'); buzz('light'); render(); saveGame();
  });
  $('t-restart').addEventListener('click', () => {
    if (!G) return;
    openSheet('confirm', `<h2>Start over?</h2><p>This clears the board${heartsOn() ? ', refills your hearts' : ''} and resets the clock.</p>
      <button class="btn primary" data-a="yes">Start over</button><button class="btn ghost" data-a="no">Keep playing</button>`, sh => {
      sh.querySelector('[data-a=yes]').onclick = () => { restart(); closeSheet(); };
      sh.querySelector('[data-a=no]').onclick = closeSheet;
    });
  });
  function restart() {
    Object.assign(G, { cells: new Array(G.n * G.n).fill(0), hearts: 3, mistakes: 0, hints: 0, time: 0, noHearts: false, undo: [], done: false, hint: null, bad: -1 });
    setMsg(); render(); saveGame();
  }
  function outOfHearts() {
    if (!G || G.done || current !== 'game') return;
    openSheet('hearts', `<svg class="art" viewBox="0 0 160 100"><use href="#sleeper" style="${coatStyle(2)}"/></svg>
      <h2>Out of hearts</h2><p>That spot wasn’t right for a cat. Start fresh, or keep going without hearts.</p>
      <button class="btn primary" data-a="restart">Start over</button><button class="btn ghost" data-a="keep">Keep going without hearts</button>`, sh => {
      sh.querySelector('[data-a=restart]').onclick = () => { restart(); closeSheet(); };
      sh.querySelector('[data-a=keep]').onclick = () => { G.noHearts = true; setMsg(); render(); saveGame(); closeSheet(); };
    });
  }

  /* hints */
  const PLURAL = { row: 'rows', col: 'columns', reg: 'rooms' };
  function uname(u, cap) {
    const s = u.k === 'row' ? 'row ' + (u.i + 1) : u.k === 'col' ? 'column ' + (u.i + 1) : 'the ' + COLORS[G.colorIdx[u.i]][0] + ' room';
    return cap ? s[0].toUpperCase() + s.slice(1) : s;
  }
  $('t-hint').addEventListener('click', () => {
    if (!G || G.done || G.hint || (heartsOn() && G.hearts <= 0)) return;
    const n = G.n;
    let msg = '', focus = [], target = [];
    const wrongCat = G.cells.findIndex((v, c) => v === 2 && !G.solSet.has(c));
    const wrongX = G.cells.findIndex((v, c) => v === 1 && G.solSet.has(c));
    const lonely = G.cells.findIndex((v, c) => v === 2 && G.peers[c].some(p => G.cells[p] === 0));
    if (wrongCat >= 0) {
      target = [wrongCat];
      msg = 'The outlined cat is in the wrong spot.';
    } else if (wrongX >= 0) {
      target = [wrongX];
      msg = 'The outlined × is covering the square where a cat belongs.';
    } else if (lonely >= 0) {
      focus = [lonely];
      target = G.peers[lonely].filter(p => G.cells[p] === 0);
      msg = 'Cross out the outlined squares: each shares a row, column or room with this cat, or touches it.';
    } else {
      const s = E.newState(n, G.reg);
      G.cells.forEach((v, c) => { if (v === 2) E.applyStep(s, { place: c }); });
      G.cells.forEach((v, c) => { if (v === 1) s.cand[c] = 0; });
      const st = E.nextStep(s, 9);
      if (st) {
        focus = st.focus || [];
        target = st.place != null ? [st.place] : st.elim;
        if (st.tech === 'single') msg = uname(st.a, true) + ' has only one square left that can hold a cat. It’s outlined.';
        else if (st.tech === 'confine') msg = `Every open square in ${uname(st.a)} is in ${uname(st.b)}, so the outlined squares in ${uname(st.b)} can be crossed out.`;
        else if (st.tech === 'block') msg = `A cat in the outlined square would leave ${uname(st.a)} with nowhere to go. Cross it out.`;
        else if (st.tech === 'pigeon') msg = `The highlighted ${st.k} ${PLURAL[st.ak]} only fit into ${st.k} ${PLURAL[st.bk]}, so the outlined squares in those ${PLURAL[st.bk]} can be crossed out.`;
        else msg = 'Imagine a cat in the outlined square and follow it through: some row, column or room soon runs out of squares. Cross it out.';
      } else {
        const r = G.sol.findIndex((c, row) => G.cells[row * n + c] !== 2);
        target = [r * n + G.sol[r]];
        msg = 'A cat belongs in the outlined square.';
      }
    }
    G.hints++;
    G.hint = { focus, target };
    setMsg(msg, 'hint');
    sfx('hint'); buzz('medium');
    render(); saveGame();
  });

  /* win */
  function checkWin() {
    if (G.done) return;
    const cats = []; G.cells.forEach((v, c) => { if (v === 2) cats.push(c); });
    if (cats.length !== G.n || !cats.every(c => G.solSet.has(c))) return;
    stopTimer();
    G.done = true; G.hint = null;
    const n = G.n, res = { t: Math.round(G.time), m: G.mistakes, h: G.hints };
    res.s = starsOf(res);
    let fish = 0, best = false, extra = '';
    if (G.kind === 'level') {
      const prev = store.levels[G.level], prevS = prev ? (prev.s || starsOf(prev)) : 0;
      best = !!prev && res.t < prev.t;
      fish = !prev ? baseFish(n) + 3 * res.s : res.s > prevS ? 3 * (res.s - prevS) + 2 : 2;
      store.levels[G.level] = prev ? { t: Math.min(prev.t, res.t), m: Math.min(prev.m, res.m), h: Math.min(prev.h, res.h), s: Math.max(prevS, res.s) } : res;
    } else if (G.kind === 'daily') {
      const first = !store.daily[G.date];
      if (first) store.daily[G.date] = res;
      fish = first ? 2 * (baseFish(n) + 3 * res.s) : 2;
      const sk = streak(); store.bestStreak = Math.max(store.bestStreak || 0, sk);
      extra = sk > 1 ? `${sk}-day streak!` : 'Come back tomorrow for a new one.';
    } else { store.free++; fish = baseFish(n) + 3 * res.s; }
    const st = store.stats;
    st.solved++;
    if (res.m === 0 && res.h === 0) st.flawless++;
    if (res.t < 60000) st.fast++;
    if (n === 10) { st.big++; if (res.t < 300000) st.bigFast++; }
    if (heartsOn() && G.hearts === 1) st.close++;
    if (new Date().getHours() < 5) st.owl++;
    if (G.kind === 'free' && G.diffLabel === 'Fiendish') st.fiendish++;
    st.noHintRun = res.h === 0 ? st.noHintRun + 1 : 0;
    st.bestNoHint = Math.max(st.bestNoHint, st.noHintRun);
    const xp0 = levelInfo(store.fish), gain = addFish(fish), xp1 = levelInfo(store.fish);
    const trophies = newTrophies(), pops = rewardPops(gain);
    delete store.saves[G.key];
    persist();
    setMsg('All cats are tucked in.');
    render(); sfx('win'); buzz('heavy');
    confetti(170);
    banner(G.kind === 'level' ? 'Level ' + (G.level + 1) + ' done!' : G.kind === 'daily' ? 'Daily done!' : 'Solved!');
    const title = WIN_TITLES[(G.seed >>> 0) % WIN_TITLES.length];
    setTimeout(() => {
      if (!G || !G.done || current !== 'game') return;
      const g = G;
      const nextBtn = g.kind === 'level' && g.level < LEVELS.length - 1 ? `<button class="btn primary" data-a="next">Next level</button>`
        : g.kind === 'free' ? `<button class="btn primary" data-a="again">New puzzle</button>` : `<button class="btn primary" data-a="home">Done</button>`;
      const back = g.kind === 'level' ? '<button class="btn ghost" data-a="levels">All levels</button>' : g.kind === 'free' ? '<button class="btn ghost" data-a="home">Home</button>' : '';
      const labels = ['Solved', 'No mistakes', 'No hints'], earned = [true, res.m === 0, res.h === 0];
      const starsHtml = earned.map((on, i) => `<svg class="${on ? 'on' : ''}" style="animation-delay:${250 + i * 300}ms"><use href="#i-star"/></svg>`).join('');
      const leveled = gain.l1 > gain.l0;
      openSheet('win', `<h2>${esc(title)}</h2>
        <div class="stars3">${starsHtml}</div>
        <div class="star-l">${labels.map((l, i) => `<span class="${earned[i] ? 'on' : ''}">${l}</span>`).join('')}</div>
        <div class="row3"><div><b>${fmtTime(g.time)}</b><span>Time</span></div><div><b>${g.mistakes}</b><span>Mistakes</span></div><div><b>${g.hints}</b><span>Hints</span></div></div>
        <div class="gain"><svg><use href="#i-fish"/></svg><b id="gain-n">+0</b><span>fish</span></div>
        <div class="xp"><div class="xp-top"><span>Level ${xp1.L} · ${xp1.rank} ${leveled ? '<span class="lvlup">Level up!</span>' : ''}</span><span>${Math.floor(xp1.into)}/${xp1.need}</span></div><span class="xpbar"><i id="xp-fill" style="width:${leveled ? 0 : xp0.pct}%"></i></span></div>
        ${best ? '<p class="best">New best time!</p>' : extra ? `<p class="best">${esc(extra)}</p>` : ''}${nextBtn}${back}`, sh => {
        const on = (a, f) => { const b = sh.querySelector(`[data-a=${a}]`); if (b) b.onclick = () => { closeSheet(); runPops(pops, f); }; };
        on('next', () => { stack.pop(); startLevel(g.level + 1); });
        on('again', () => startFree(false));
        on('home', () => { stack.length = 1; showScreen('home'); });
        on('levels', () => { stack.length = 1; go('levels'); });
      });
      earned.forEach((on, i) => { if (on) setTimeout(() => { sfx('star', i); buzz('light'); }, 300 + i * 300); });
      const t0 = performance.now(), dur = 800, el = $('gain-n');
      let shown = -1;
      setTimeout(() => {
        $('xp-fill') && ($('xp-fill').style.width = xp1.pct + '%');
        (function count() {
          const k = Math.min(1, (performance.now() - t0 - 900) / dur);
          const v = Math.round(fish * Math.max(0, k));
          if (k >= 0 && el && v !== shown) { el.textContent = '+' + v; if (v % 2 === 0) sfx('coin'); shown = v; }
          if (k < 1 && document.body.contains(el)) requestAnimationFrame(count);
        })();
      }, 900);
      trophies.forEach((t, i) => setTimeout(() => toast(t[1], t[2]), 1600 + i * 200));
    }, celebrate() ? 1500 : 900);
  }

  /* boot */
  stack.push('home');
  showScreen('home');
  setTimeout(dailyTreat, 700);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && current === 'home' && $('overlay').hidden) dailyTreat(); });
  window.CatnapDebug = { get G() { return G; }, store: () => store };
})();
