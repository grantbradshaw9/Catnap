/* Catnap puzzle engine: generation, uniqueness checking and a step-by-step
   logic solver (used both to grade puzzles and to give hints).
   Rules: one cat per row, per column and per coloured room; no two cats touch,
   not even diagonally. */
(function (root) {
  'use strict';

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function shuffle(a, r) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* ---------- geometry helpers (cached per size) ---------- */
  const geoCache = {};
  function geo(n) {
    if (geoCache[n]) return geoCache[n];
    const N = n * n, nb = [], orth = [];
    for (let c = 0; c < N; c++) {
      const r = (c / n) | 0, k = c % n, a = [], o = [];
      for (let dr = -1; dr <= 1; dr++) for (let dk = -1; dk <= 1; dk++) {
        if (!dr && !dk) continue;
        const rr = r + dr, kk = k + dk;
        if (rr < 0 || kk < 0 || rr >= n || kk >= n) continue;
        a.push(rr * n + kk);
        if (!dr || !dk) o.push(rr * n + kk);
      }
      nb.push(a); orth.push(o);
    }
    return (geoCache[n] = { N, nb, orth });
  }

  /* ---------- generation ---------- */
  function randomPlacement(n, r) {
    const cols = new Array(n), used = new Array(n).fill(false);
    (function bt(row) {
      if (row === n) return true;
      const order = shuffle([...Array(n).keys()], r);
      for (const c of order) {
        if (used[c] || (row > 0 && Math.abs(cols[row - 1] - c) < 2)) continue;
        used[c] = true; cols[row] = c;
        if (bt(row + 1)) return true;
        used[c] = false;
      }
      return false;
    })(0);
    return cols;
  }

  function growRegions(n, cols, r) {
    const { N, orth } = geo(n), reg = new Array(N).fill(-1);
    for (let i = 0; i < n; i++) reg[i * n + cols[i]] = i;
    const w = Array.from({ length: n }, () => 0.25 + r() * r() * 2.5);
    let left = N - n;
    while (left > 0) {
      const opts = [];
      let tot = 0;
      for (let c = 0; c < N; c++) {
        if (reg[c] !== -1) continue;
        for (const d of orth[c]) if (reg[d] !== -1) { opts.push([c, reg[d]]); tot += w[reg[d]]; }
      }
      let x = r() * tot, pick = opts[opts.length - 1];
      for (const o of opts) { x -= w[o[1]]; if (x <= 0) { pick = o; break; } }
      reg[pick[0]] = pick[1]; left--;
    }
    return reg;
  }

  // Finds up to `limit` solutions. Returns arrays of column-per-row.
  function solveAll(n, reg, limit) {
    const sols = [], cols = new Array(n);
    // regions present in rows >= r (to prune regions that can no longer be filled)
    const regRowsMask = new Array(n + 1).fill(0);
    for (let row = n - 1; row >= 0; row--) {
      let m = regRowsMask[row + 1];
      for (let c = 0; c < n; c++) m |= 1 << reg[row * n + c];
      regRowsMask[row] = m;
    }
    const all = (1 << n) - 1;
    (function bt(row, colMask, regMask, prev) {
      if (row === n) { sols.push(cols.slice()); return sols.length >= limit; }
      if (((regMask | regRowsMask[row]) & all) !== all) return false;
      for (let c = 0; c < n; c++) {
        if ((colMask >> c) & 1) continue;
        if (prev >= 0 && c >= prev - 1 && c <= prev + 1) continue;
        const g = reg[row * n + c];
        if ((regMask >> g) & 1) continue;
        cols[row] = c;
        if (bt(row + 1, colMask | (1 << c), regMask | (1 << g), c)) return true;
      }
      return false;
    })(0, 0, 0, -1);
    return sols;
  }

  function regionConnectedWithout(n, reg, cell) {
    const { orth } = geo(n), g = reg[cell], cells = [];
    for (let i = 0; i < reg.length; i++) if (reg[i] === g && i !== cell) cells.push(i);
    if (!cells.length) return false;
    const seen = new Set([cells[0]]), st = [cells[0]];
    while (st.length) {
      const c = st.pop();
      for (const d of orth[c]) if (d !== cell && reg[d] === g && !seen.has(d)) { seen.add(d); st.push(d); }
    }
    return seen.size === cells.length;
  }

  function makeUnique(n, reg, target, r) {
    const { orth } = geo(n);
    for (let iter = 0; iter < 400; iter++) {
      const sols = solveAll(n, reg, 2);
      if (sols.length === 1) return true;
      const alt = sols.find(s => s.some((c, i) => c !== target[i]));
      const moves = [];
      for (let row = 0; row < n; row++) {
        if (alt[row] === target[row]) continue;
        const cell = row * n + alt[row];
        if (!regionConnectedWithout(n, reg, cell)) continue;
        const seen = new Set();
        for (const d of orth[cell]) if (reg[d] !== reg[cell] && !seen.has(reg[d])) { seen.add(reg[d]); moves.push([cell, reg[d]]); }
      }
      if (!moves.length) return false;
      const m = moves[Math.floor(r() * moves.length)];
      reg[m[0]] = m[1];
    }
    return false;
  }

  /* ---------- logic solver ---------- */
  function units(n, reg) {
    const U = [];
    for (let i = 0; i < n; i++) U.push({ k: 'row', i, cells: [...Array(n).keys()].map(c => i * n + c) });
    for (let i = 0; i < n; i++) U.push({ k: 'col', i, cells: [...Array(n).keys()].map(r => r * n + i) });
    for (let i = 0; i < n; i++) U.push({ k: 'reg', i, cells: reg.map((g, c) => g === i ? c : -1).filter(c => c >= 0) });
    return U;
  }

  function newState(n, reg) {
    const { N } = geo(n);
    const U = units(n, reg);
    const peers = [];
    for (let c = 0; c < N; c++) {
      const s = new Set(geo(n).nb[c]);
      const r = (c / n) | 0, k = c % n;
      for (let j = 0; j < n; j++) { s.add(r * n + j); s.add(j * n + k); }
      for (let j = 0; j < N; j++) if (reg[j] === reg[c]) s.add(j);
      s.delete(c);
      peers.push([...s]);
    }
    return { n, reg, U, peers, cand: new Uint8Array(N).fill(1), cat: new Uint8Array(N) };
  }
  function cloneState(s) { return Object.assign({}, s, { cand: s.cand.slice(), cat: s.cat.slice() }); }

  function unitOf(s, kind, c) {
    const n = s.n;
    if (kind === 'row') return s.U[(c / n) | 0];
    if (kind === 'col') return s.U[n + (c % n)];
    return s.U[2 * n + s.reg[c]];
  }
  function openCands(s, u) {
    const out = [];
    for (const c of u.cells) { if (s.cat[c]) return null; if (s.cand[c]) out.push(c); }
    return out;
  }
  function applyStep(s, st) {
    if (st.place != null) { s.cat[st.place] = 1; s.cand[st.place] = 1; for (const p of s.peers[st.place]) s.cand[p] = 0; }
    if (st.elim) for (const c of st.elim) s.cand[c] = 0;
  }
  function broken(s) {
    for (const u of s.U) {
      let cats = 0, cands = 0;
      for (const c of u.cells) { if (s.cat[c]) cats++; else if (s.cand[c]) cands++; }
      if (cats > 1 || (cats === 0 && cands === 0)) return true;
    }
    return false;
  }
  const ref = u => ({ k: u.k, i: u.i });

  function findPeers(s) {
    const { N } = geo(s.n);
    for (let c = 0; c < N; c++) {
      if (!s.cat[c]) continue;
      const elim = s.peers[c].filter(p => s.cand[p] && !s.cat[p]);
      if (elim.length) return { tech: 'peers', lvl: 0, elim, focus: [c], cell: c };
    }
    return null;
  }
  function findSingle(s) {
    for (const u of s.U) {
      const o = openCands(s, u);
      if (o && o.length === 1) return { tech: 'single', lvl: 1, place: o[0], focus: u.cells, a: ref(u) };
    }
    return null;
  }
  function sameUnit(s, kind, cells) {
    const first = unitOf(s, kind, cells[0]);
    for (const c of cells) if (unitOf(s, kind, c) !== first) return null;
    return first;
  }
  function findConfine(s) {
    for (const u of s.U) {
      const o = openCands(s, u);
      if (!o || o.length < 2) continue;
      for (const kind of ['row', 'col', 'reg']) {
        if (kind === u.k) continue;
        const B = sameUnit(s, kind, o);
        if (!B) continue;
        const elim = B.cells.filter(c => s.cand[c] && !s.cat[c] && !o.includes(c));
        if (elim.length) return { tech: 'confine', lvl: 2, elim, focus: o, a: ref(u), b: ref(B) };
      }
    }
    return null;
  }
  function findBlock(s) {
    const { N } = geo(s.n);
    const open = s.U.map(u => [u, openCands(s, u)]).filter(x => x[1]);
    for (let c = 0; c < N; c++) {
      if (!s.cand[c] || s.cat[c]) continue;
      const blocked = new Set(s.peers[c]);
      for (const [u, o] of open) {
        if (o.includes(c)) continue;
        if (o.every(x => blocked.has(x))) return { tech: 'block', lvl: 3, elim: [c], focus: o, cell: c, a: ref(u) };
      }
    }
    return null;
  }
  function combos(arr, k, fn) {
    const pick = [];
    (function go(start) {
      if (pick.length === k) return fn(pick);
      for (let i = start; i < arr.length; i++) { pick.push(arr[i]); if (go(i + 1)) return true; pick.pop(); }
      return false;
    })(0);
  }
  function findPigeon(s) {
    const n = s.n;
    const groups = { row: [], col: [], reg: [] };
    for (const u of s.U) { const o = openCands(s, u); if (o) groups[u.k].push([u, o]); }
    let found = null;
    const pairs = [['reg', 'row'], ['reg', 'col'], ['row', 'reg'], ['col', 'reg']];
    for (let k = 2; k <= Math.min(4, n - 2) && !found; k++) {
      for (const [ak, bk] of pairs) {
        const A = groups[ak];
        if (A.length <= k) continue;
        combos(A, k, pick => {
          const Bs = new Set(), inA = new Set();
          for (const [, o] of pick) for (const c of o) { Bs.add(unitOf(s, bk, c)); inA.add(c); }
          if (Bs.size !== k) return false;
          const elim = [];
          for (const B of Bs) for (const c of B.cells) if (s.cand[c] && !s.cat[c] && !inA.has(c)) elim.push(c);
          if (!elim.length) return false;
          found = { tech: 'pigeon', lvl: k === 2 ? 4 : 5, k, elim, focus: [...inA], as: pick.map(p => ref(p[0])), bs: [...Bs].map(ref), ak, bk };
          return true;
        });
        if (found) break;
      }
    }
    return found;
  }
  function propagateBasic(s, depth) {
    for (let g = 0; g < 200; g++) {
      if (broken(s)) return false;
      const st = findSingle(s) || findConfine(s) || (depth > 0 ? findBlock(s) : null);
      if (!st) return true;
      applyStep(s, st);
    }
    return true;
  }
  function findDeep(s) {
    const { N } = geo(s.n);
    for (let c = 0; c < N; c++) {
      if (!s.cand[c] || s.cat[c]) continue;
      const t = cloneState(s);
      applyStep(t, { place: c });
      if (!propagateBasic(t, 1) || broken(t)) return { tech: 'deep', lvl: 6, elim: [c], focus: [c], cell: c };
    }
    return null;
  }
  const finders = [findSingle, findConfine, findBlock, findPigeon, findDeep];

  function nextStep(s, maxLvl) {
    const p = findPeers(s);
    if (p) return p;
    for (const f of finders) {
      const st = f(s);
      if (st && st.lvl <= maxLvl) return st;
      if (st) return null;
    }
    return null;
  }

  const EFFORT = { single: 0, confine: 1, block: 3, deep: 12 };
  function logicSolve(n, reg, maxLvl) {
    const s = newState(n, reg);
    let hardest = 0, effort = 0, stuck = 0, steps = 0;
    while (true) {
      let cats = 0;
      for (const v of s.cat) cats += v;
      if (cats === n) return { solved: true, hardest, effort, stuck, steps };
      const st = nextStep(s, maxLvl == null ? 9 : maxLvl);
      if (!st || broken(s)) return { solved: false, hardest, effort, stuck, steps };
      applyStep(s, st);
      steps++;
      hardest = Math.max(hardest, st.lvl);
      if (st.lvl >= 2) stuck++;
      effort += st.tech === 'pigeon' ? (st.k === 2 ? 5 : 8) : (EFFORT[st.tech] || 0);
    }
  }

  // Hill-climb: nudge room borders so the puzzle needs more (and harder) deductions,
  // keeping exactly one answer and keeping it solvable by logic alone.
  function harden(p, r, iters, maxLvl) {
    const n = p.n, reg = p.reg.slice(), { orth } = geo(n);
    const solCells = new Set(p.sol.map((c, i) => i * n + c));
    let best = logicSolve(n, reg, maxLvl);
    for (let it = 0; it < iters; it++) {
      const c = Math.floor(r() * n * n);
      if (solCells.has(c)) continue;
      const opts = [...new Set(orth[c].map(d => reg[d]).filter(g => g !== reg[c]))];
      if (!opts.length || !regionConnectedWithout(n, reg, c)) continue;
      const old = reg[c];
      reg[c] = opts[Math.floor(r() * opts.length)];
      let keep = false;
      if (solveAll(n, reg, 2).length === 1) {
        const res = logicSolve(n, reg, maxLvl);
        if (res.solved && res.effort >= best.effort) { best = res; keep = true; }
      }
      if (!keep) reg[c] = old;
    }
    return Object.assign({}, p, { reg, hardest: best.hardest, effort: best.effort, stuck: best.stuck });
  }

  // opts: maxLvl (hardest technique allowed), tries (keep the hardest of several), harden (climb steps)
  function generate(n, seed, opts) {
    opts = opts || {};
    const r = rng(seed), maxLvl = opts.maxLvl == null ? 6 : opts.maxLvl;
    let best = null;
    const tries = opts.tries || 1;
    for (let attempt = 0, got = 0; attempt < 300 && got < tries; attempt++) {
      const cols = randomPlacement(n, r);
      const reg = growRegions(n, cols, r);
      if (!makeUnique(n, reg, cols, r)) continue;
      const g = logicSolve(n, reg, maxLvl);
      if (!g.solved) continue;
      got++;
      const cand = { n, reg, sol: cols, hardest: g.hardest, effort: g.effort, stuck: g.stuck, seed };
      if (!best || cand.effort > best.effort) best = cand;
    }
    if (!best) return null;
    if (opts.harden) best = harden(best, r, opts.harden, maxLvl);
    best.score = best.effort;
    return best;
  }

  // Renumber regions top-left first so encodings are stable/compact.
  function normalize(p) {
    const map = {}, reg = [];
    let next = 0;
    for (const g of p.reg) { if (!(g in map)) map[g] = next++; reg.push(map[g]); }
    return Object.assign({}, p, { reg });
  }
  const ALPH = 'abcdefghij';
  function encode(p) { return p.n + ':' + p.reg.map(g => ALPH[g]).join(''); }
  function decode(str) {
    const [ns, body] = str.split(':');
    const n = +ns, reg = [...body].map(ch => ALPH.indexOf(ch));
    const sol = solveAll(n, reg, 1)[0];
    return { n, reg, sol };
  }

  const api = { rng, hashStr, generate, normalize, encode, decode, solveAll, newState, cloneState, applyStep, nextStep, logicSolve, geo, unitOf, broken };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CatEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
