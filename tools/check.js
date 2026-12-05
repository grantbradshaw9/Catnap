// CI sanity checks: every level has exactly one answer and is solvable by logic,
// and the bundled game never references anything on the internet.
const fs = require('fs');
const path = require('path');
const E = require('../web/js/engine.js');
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '../web/js/levels.js'), 'utf8'));
const levels = window.CATNAP_LEVELS;
let bad = 0;
levels.forEach((enc, i) => {
  const p = E.decode(enc);
  const sols = E.solveAll(p.n, p.reg, 2).length;
  const logic = E.logicSolve(p.n, p.reg, 6).solved;
  if (sols !== 1 || !logic) { bad++; console.error(`level ${i + 1}: ${sols} solutions, logic ${logic}`); }
});
for (const n of [5, 6, 7, 8, 9, 10]) {
  for (let s = 0; s < 20; s++) {
    const p = E.generate(n, s * 31 + n);
    if (!p || E.solveAll(n, p.reg, 2).length !== 1) { bad++; console.error(`generator failed for ${n}x${n} seed ${s}`); }
  }
}
const web = path.join(__dirname, '../web');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? walk(path.join(d, f.name)) : [path.join(d, f.name)]);
for (const f of walk(web).filter(f => /\.(html|css|js)$/.test(f))) {
  const hits = fs.readFileSync(f, 'utf8').match(/https?:\/\/[^\s"')]+/g) || [];
  const external = hits.filter(u => !u.startsWith('http://www.w3.org/'));
  if (external.length) { bad++; console.error(`${path.relative(web, f)} references ${external.join(', ')}`); }
}
console.log(`${levels.length} levels checked, ${bad} problem(s)`);
process.exit(bad ? 1 : 0);
