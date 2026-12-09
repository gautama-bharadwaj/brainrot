/* Bridge Builder level check. Run from the repo root: node tests/bridge.js
   Needs Playwright with Chromium. For every level it replays the stored solution (must win with 3 stars,
   both after the lines settle and when Go is tapped at once, unless the level is marked wait), taps Go with no lines and with the level's known wrong answers (must fail), and replays
   slightly shifted solutions (most must still win). Then it draws level 1 with the mouse in light and dark mode. */
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const p = await b.newPage({ viewport: { width: 390, height: 780 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url + '#bridge'); await p.waitForTimeout(300);
  const rows = await p.evaluate(() => {
    const G = AA.games.bridge; cancelAnimationFrame(G.raf); AA.sound = false; const R = AA.rng(7), out = [];
    const play = (L, strokes, settle) => { G.lvl = L; G.restart(); for (const s of strokes) { G.addStroke(s); G.sim(.5); } G.sim(settle); G.go(); G.sim(32); clearTimeout(G.to); AA.hideMsg(); return G.state === 'win' ? 'win' : G.why; };
    for (let L = 1; L <= G.LV.length; L++) {
      const lv = G.LV[L - 1], a = play(L, lv.sol, .6), stars = G.starCount(), a0 = play(L, lv.sol, 0), none = play(L, [], .6);
      const wrong = (lv.bad || []).map(st => play(L, st, .6)); let jit = 0; for (let k = 0; k < 6; k++) { const dx = (R() - .5) * 8, dy = (R() - .5) * 4; if (play(L, lv.sol.map(s => s.map((v, i) => v + (i % 2 ? dy : dx))), R()) === 'win') jit++; }
      out.push({ L, name: lv.name, wait: !!lv.wait, ok: a === 'win' && (a0 === 'win' || lv.wait) && stars === 3 && none !== 'win' && wrong.every(w => w !== 'win') && jit >= 3, wrong, a, a0, stars, none, jit });
    }
    return out;
  });
  for (const r of rows) { console.log(`${r.ok ? 'ok ' : 'BAD'} ${r.L} ${r.name}: solution ${r.a} (${r.stars}★), instant go ${r.a0}${r.wait ? ' (needs lines to fall first)' : ''}, no lines: ${r.none}${r.wrong.length ? ', wrong answers: ' + r.wrong.join(' / ') : ''}, shifted ${r.jit}/6`); if (!r.ok) bad++; }
  for (const scheme of ['light', 'dark']) {
    const q = await b.newPage({ viewport: { width: 390, height: 780 }, colorScheme: scheme }); q.on('pageerror', e => errs.push(e.message));
    await q.goto(url + '#bridge'); await q.evaluate(() => localStorage.removeItem('aa-bridge')); await q.reload(); await q.waitForTimeout(400);
    const v = await q.evaluate(() => { const G = AA.games.bridge, r = G.k.c.getBoundingClientRect(); return { ...G.view, left: r.left, top: r.top }; });
    const P = (x, y) => [v.left + v.ox + x * v.s, v.top + v.oy + y * v.s];
    await q.mouse.move(...P(118, 392)); await q.mouse.down(); for (let x = 118; x <= 282; x += 8) await q.mouse.move(...P(x, 392)); await q.mouse.up();
    await q.click('[data-b=go]'); await q.waitForTimeout(5500);
    const st = await q.evaluate(() => [AA.games.bridge.state, !document.querySelector('#msg').hidden, JSON.parse(localStorage.getItem('aa-bridge') || '{}').max]);
    const ok = st[0] === 'win' && st[1] && st[2] === 2; if (!ok) bad++;
    console.log(`${ok ? 'ok ' : 'BAD'} mouse draw level 1 (${scheme}): ${st.join(', ')}`); await q.close();
  }
  if (errs.length) { bad++; console.log('page errors:', errs); }
  console.log(bad ? `${bad} problem(s)` : 'all good'); await b.close(); process.exit(bad ? 1 : 0);
})();
