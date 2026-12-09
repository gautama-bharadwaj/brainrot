/* Bridge Builder: draw lines that turn into solid beams, tap Go, and the car drives across on real physics.
   Physics is position based: every body is a set of round particles, lines and cars are kept rigid by shape
   matching, and contacts push particles apart with friction. Steps are fixed (1/120 s) so replays are exact. */
{
const { tone, chord, buzz, showMsg, hideMsg, setHud, mkCanvas, loop, fx, fxc, CONF, load, save } = AA;
const DT = 1 / 120, IT = 6, G = 900, LR = 3.5, SP = 6, WR = 10, SPD = 95, MU = 1.2, VMAX = 9, WMAX = 2.2, WW = 400, WH = 640, BOT = 780;
const box = (x, y, w, h) => [x, y, x + w, y, x + w, y + h, x, y + h];
const cliff = (x0, x1, y) => box(x0, y, x1 - x0, BOT - y);
const spikesDown = (x0, x1, y, h = 14) => { const p = [x0, y]; for (let x = x0, n = Math.max(1, Math.round((x1 - x0) / 14)), w = (x1 - x0) / n, i = 0; i < n; i++, x += w) p.push(x + w / 2, y + h, x + w, y); p.push(x1, y - 6, x0, y - 6); return p; };
const spikes = (x0, x1, y, h = 14) => { const p = [x0, y]; for (let x = x0, n = Math.max(1, Math.round((x1 - x0) / 14)), w = (x1 - x0) / n, i = 0; i < n; i++, x += w) p.push(x + w / 2, y - h, x + w, y); p.push(x1, y + 6, x0, y + 6); return p; };
/* Car shape facing right, origin between the wheel centres: [x, y, radius, isWheel]. */
const CAR = [[-16, 0, WR, 1], [16, 0, WR, 1], [-20, -14, 5], [20, -12, 5], [-6, -24, 5], [8, -24, 5], [0, -6, 6]];

/* Levels. Each ships with a solution (sol: strokes of x,y points) that the tests replay to prove it can be won.
   ground/spikes: polygons. cars: {x, y: ground under the car, dir}. flags: {x, y} the car must reach (one per car).
   rocks: boulders that roll once you tap Go. plats: moving platforms {p, ax, ay, per}. btns: weight buttons {x, y, w, gate}.
   nod: rectangles where you can't draw. wait: the lines must fall into place before Go. bad: wrong answers the tests expect to fail. */
const LV = [
 { name: 'First bridge', tip: 'Draw a line across the gap, then tap Go',
   ground: [cliff(0, 140, 400), cliff(260, 400, 400)], cars: [{ x: 50, y: 400 }], flags: [{ x: 340, y: 400 }],
   sol: [[125, 393, 275, 393]] },
 { name: 'Downhill',
   ground: [cliff(0, 140, 360), cliff(270, 400, 460)], cars: [{ x: 50, y: 360 }], flags: [{ x: 350, y: 460 }],
   sol: [[138, 352, 290, 452]] },
 { name: 'Uphill',
   ground: [cliff(0, 150, 450), cliff(280, 400, 380)], cars: [{ x: 50, y: 450 }], flags: [{ x: 350, y: 380 }],
   sol: [[125, 444, 300, 366]] },
 { name: 'Drop it in', wait: 1, tip: 'No drawing near the gap. Draw higher and let it fall',
   ground: [cliff(0, 130, 420), cliff(270, 400, 420)], nod: [[100, 300, 200, 125]], cars: [{ x: 45, y: 420 }], flags: [{ x: 360, y: 420 }],
   sol: [[115, 280, 285, 280]], bad: [[[115, 413, 285, 413]], [[150, 280, 250, 280]]] },
 { name: 'Low clearance', tip: 'Spikes below and above. Keep it low',
   ground: [cliff(0, 400, 420), box(110, 290, 180, 48)], spikes: [spikes(140, 260, 420), spikesDown(112, 288, 338)], cars: [{ x: 45, y: 420 }], flags: [{ x: 360, y: 420 }],
   sol: [[110, 416, 140, 400, 260, 400, 290, 416]], bad: [[[110, 416, 140, 380, 260, 380, 290, 416]]] },
 { name: 'Two strokes', tip: 'Not enough ink for one long line',
   ground: [cliff(0, 100, 420), cliff(170, 270, 420), cliff(340, 400, 420)], cars: [{ x: 40, y: 420 }], flags: [{ x: 375, y: 420 }], ink: 220,
   sol: [[88, 413, 182, 413], [258, 413, 352, 413]], bad: [[[88, 413, 352, 413]]] },
 { name: 'Climb out',
   ground: [cliff(0, 400, 470), cliff(260, 400, 400), cliff(0, 20, 300)], cars: [{ x: 45, y: 470 }], flags: [{ x: 350, y: 400 }],
   sol: [[100, 466, 285, 382]] },
 { name: 'Drop zone',
   ground: [cliff(0, 120, 340), cliff(250, 400, 470)], spikes: [spikes(250, 320, 470)], cars: [{ x: 45, y: 340 }], flags: [{ x: 370, y: 470 }],
   sol: [[118, 330, 330, 456]] },
 { name: 'Boulder', tip: 'The boulder drops when you tap Go. Cover the hole',
   ground: [cliff(0, 400, 470), box(0, 300, 170, 24), box(230, 300, 170, 24)], rocks: [{ x: 200, y: 240, r: 16 }], cars: [{ x: 50, y: 470 }], flags: [{ x: 360, y: 470 }],
   sol: [[160, 293, 240, 293]] },
 { name: 'Down the well', wait: 1, tip: 'The button is at the bottom of the well. Order matters',
   ground: [cliff(0, 150, 440), cliff(210, 400, 440), cliff(150, 210, 560)], nod: [[140, 340, 80, 220]], btns: [{ x: 155, y: 560, w: 50, gate: box(300, 330, 22, 110) }], cars: [{ x: 40, y: 440 }], flags: [{ x: 365, y: 440 }],
   sol: [[166, 320, 194, 320], [132, 320, 228, 320]], bad: [[[132, 320, 228, 320], [166, 300, 194, 300]]] },
 { name: 'Reverse', tip: 'This car drives left',
   ground: [cliff(0, 130, 450), cliff(260, 400, 380)], cars: [{ x: 350, y: 380, dir: -1 }], flags: [{ x: 50, y: 450 }],
   sol: [[265, 372, 110, 433]] },
 { name: 'Double decker', tip: 'Two cars. Both must make it',
   ground: [box(0, 300, 140, 40), box(260, 300, 140, 40), cliff(0, 130, 520), cliff(270, 400, 520)], cars: [{ x: 45, y: 300 }, { x: 45, y: 520 }], flags: [{ x: 360, y: 300 }, { x: 360, y: 520 }],
   sol: [[125, 293, 275, 293], [115, 513, 285, 513]] },
 { name: 'Lift bridge', tip: 'The far side moves up and down',
   ground: [cliff(0, 140, 420)], plats: [{ p: box(250, 420, 150, 400), ay: 40, per: 5 }], cars: [{ x: 45, y: 420 }], flags: [{ x: 360, y: 420, p: 0 }],
   sol: [[120, 413, 280, 413]] },
 { name: 'No shortcuts', tip: 'You cannot draw in the striped zone',
   ground: [cliff(0, 120, 420), cliff(280, 400, 420)], nod: [[160, 395, 80, 50]], cars: [{ x: 45, y: 420 }], flags: [{ x: 360, y: 420 }],
   sol: [[105, 413, 156, 388, 244, 388, 295, 413]], bad: [[[105, 413, 295, 413]]] },
 { name: 'Long drop', tip: 'Spikes all the way down',
   ground: [cliff(0, 120, 300), cliff(120, 400, 480)], spikes: [spikes(130, 330, 480)], cars: [{ x: 45, y: 300 }], flags: [{ x: 370, y: 480 }],
   sol: [[112, 296, 350, 474]] },
 { name: 'Rockslide',
   ground: [cliff(0, 150, 470), cliff(250, 400, 470), box(0, 300, 175, 20), box(0, 280, 10, 20), [215, 320, 400, 250, 400, 270, 215, 340]], rocks: [{ x: 385, y: 226, r: 14 }], cars: [{ x: 45, y: 470 }], flags: [{ x: 360, y: 470 }],
   sol: [[160, 292, 235, 292], [130, 463, 270, 463]] },
 { name: 'Gatekeeper',
   ground: [cliff(0, 120, 400), cliff(240, 400, 400), cliff(120, 240, 520)], btns: [{ x: 155, y: 520, w: 50, gate: box(310, 290, 22, 110) }], cars: [{ x: 40, y: 400 }], flags: [{ x: 375, y: 400 }],
   sol: [[165, 500, 195, 500], [105, 393, 255, 393]] },
 { name: 'Over the wall',
   ground: [cliff(0, 400, 450), box(180, 380, 40, 70)], cars: [{ x: 45, y: 450 }], flags: [{ x: 360, y: 450 }],
   sol: [[75, 444, 200, 350, 325, 444]] },
 { name: 'Backwards and down',
   ground: [cliff(0, 150, 470), cliff(270, 400, 360)], spikes: [spikes(60, 150, 470)], cars: [{ x: 355, y: 360, dir: -1 }], flags: [{ x: 30, y: 470 }],
   sol: [[275, 352, 45, 458]] },
 { name: 'Crossroads', tip: 'Last one. Two cars, two ways',
   ground: [box(0, 300, 130, 40), box(270, 300, 130, 40), cliff(0, 110, 500), cliff(290, 400, 500)], spikes: [spikes(50, 100, 500, 10)], cars: [{ x: 45, y: 300 }, { x: 360, y: 500, dir: -1 }], flags: [{ x: 375, y: 300 }, { x: 25, y: 500 }],
   sol: [[115, 293, 285, 293], [320, 496, 30, 478]] }
];

/* ---------- geometry ---------- */
let UID = 0;
const poly = a => { const p = []; for (let i = 0; i < a.length; i += 2) p.push([a[i], a[i + 1]]); return p; };
function mkPoly(a, o = {}) {
 const p = poly(a); let ar = 0; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; ar += x1 * y2 - x2 * y1; }
 const cv = p.filter((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; return ((q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0])) * ar > 0; });
 return { id: 'P' + (++UID), base: p, p: p.map(q => q.slice()), cv0: cv, cv: cv.map(q => q.slice()), ox: 0, oy: 0, dx: 0, dy: 0, ...o, bb: null };
}
function bbox(P) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of P.p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } P.bb = [a, b, c, d]; }
function inside(P, x, y) { let c = false; const p = P.p; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
function nearest(P, x, y) {
 let bd = 1e18, bx = 0, by = 0; const p = P.p;
 for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [cx, cy] = p[(i + 1) % p.length], ex = cx - ax, ey = cy - ay, l = ex * ex + ey * ey; let t = l ? ((x - ax) * ex + (y - ay) * ey) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = ax + ex * t, qy = ay + ey * t, d = (x - qx) ** 2 + (y - qy) ** 2; if (d < bd) { bd = d; bx = qx; by = qy; } }
 return [bx, by, Math.sqrt(bd)];
}
/* signed gap between a circle and a polygon: [gap, nx, ny] with the normal pointing out of the polygon */
function polyGap(P, x, y, r) {
 const [qx, qy, d] = nearest(P, x, y), ins = inside(P, x, y);
 if (d < 1e-6) return [-r, 0, -1];
 return ins ? [-d - r, (qx - x) / d, (qy - y) / d] : [d - r, (x - qx) / d, (y - qy) / d];
}

AA.games.bridge = {
 name: 'Bridge Builder', LV,
 start(st) {
  const d = load('aa-bridge', null); this.max = (d && d.max) || 1; this.stars = (d && d.stars) || {}; this.lvl = Math.min(LV.length, (d && d.lvl) || 1);
  this.k = mkCanvas(st); const c = this.k.c;
  c.onpointerdown = e => { if (this.pid != null || !AA.msg.hidden) return; try { c.setPointerCapture(e.pointerId); } catch (_) {} this.pid = e.pointerId; this.penDown(...this.w(e)); };
  c.onpointermove = e => { if (e.pointerId === this.pid) this.penMove(...this.w(e)); };
  c.onpointerup = c.onpointercancel = e => { if (e.pointerId === this.pid) { this.pid = null; this.penUp(); } };
  const bar = document.createElement('div'); bar.className = 'fbar bbar';
  bar.innerHTML = '<button data-b="prev" aria-label="Previous level">‹</button><button data-b="undo">Undo</button><button data-b="go" class="go">Go!</button><button data-b="next" aria-label="Next level">›</button>';
  st.appendChild(bar); this.bar = bar;
  bar.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const k = b.dataset.b;
   if (k === 'go') this.go(); else if (k === 'undo') this.undo(); else if (k === 'prev' && this.lvl > 1) { this.lvl--; this.restart(); } else if (k === 'next' && this.lvl < Math.min(this.max, LV.length)) { this.lvl++; this.restart(); } };
  this.kd = e => { if (!AA.msg.hidden) return; if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); this.go(); } else if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); this.undo(); } };
  addEventListener('keydown', this.kd);
  this.mq = matchMedia('(prefers-color-scheme: dark)'); this.theme = () => { const m = getComputedStyle(st).backgroundColor.match(/\d+/g) || [255, 255, 255]; this.dark = (+m[0] * .3 + +m[1] * .59 + +m[2] * .11) < 110; };
  this.mq.addEventListener('change', this.theme); this.theme();
  this.restart(); loop(this);
 },
 stop() { cancelAnimationFrame(this.raf); this.k.ro.disconnect(); removeEventListener('keydown', this.kd); this.mq.removeEventListener('change', this.theme); clearTimeout(this.to); },
 restart() { this.strokes = []; this.reset(); },
 /* rebuild the level; strokes already drawn are put back where they were drawn */
 reset() {
  clearTimeout(this.to); hideMsg();
  const L = LV[this.lvl - 1]; this.L = L;
  this.polys = (L.ground || []).map(a => mkPoly(a)).concat((L.spikes || []).map(a => mkPoly(a, { deadly: 1 })));
  this.plats = (L.plats || []).map(o => { const P = mkPoly(o.p, { kin: 1, plat: o }); this.polys.push(P); return P; });
  this.btns = (L.btns || []).map(o => { const g = mkPoly(o.gate, { kin: 1, gate: 1 }); this.polys.push(g); const P = mkPoly(box(o.x, o.y - 6, o.w, 8), { btn: 1 }); this.polys.push(P); return { ...o, g, P, on: 0, open: 0 }; });
  this.polys.forEach(bbox); this.kt = 0; this.kin(); for (const P of this.polys) P.dx = P.dy = 0;
  this.bodies = []; this.cars = []; this.rocks = []; this.dust = [];
  (L.cars || []).forEach((o, i) => {
   const dir = o.dir || 1, b = this.body('car', CAR.map(([x, y, r, wh]) => ({ x: o.x + x * dir, y: o.y - WR + y, r, wheel: !!wh })));
   b.dir = dir; b.i = i; b.flag = L.flags[i]; b.col = ['#2f6bff', '#ff3d7f'][i % 2]; b.spin = 0; b.sq = 0; this.cars.push(b);
  });
  (L.rocks || []).forEach(o => { const b = this.body('rock', [{ x: o.x, y: o.y, r: o.r }]); b.rot = 0; this.rocks.push(b); });
  for (const b of this.bodies) this.pin(b, true);
  this.cur = null; this.t = 0; this.kt = 0; this.run = 0; this.state = 'draw'; this.still = 0; this.flip = 0; this.ft = 0; this.why = '';
  this.used = 0; for (const s of this.strokes) { this.used += (s.length - 1) * SP; this.line(s); }
  const sol = this.solInk(); this.ink = L.ink || Math.round(sol * 1.3 / 5) * 5; this.t3 = Math.round(sol * 1.06 + 6); this.t2 = Math.min(this.ink - 5, Math.round(sol * 1.18 + 10));
  setHud(`Level ${this.lvl}`); this.ui();
 },
 solInk() { let s = 0; for (const st of this.L.sol) { const p = this.resample(st); s += (p.length - 1) * SP; } return s; },
 resample(a) { const o = [[a[0], a[1]]]; for (let i = 2; i < a.length; i += 2) { let [x, y] = o[o.length - 1]; const tx = a[i], ty = a[i + 1]; let d = Math.hypot(tx - x, ty - y); while (d >= SP) { x += (tx - x) / d * SP; y += (ty - y) / d * SP; o.push([x, y]); d = Math.hypot(tx - x, ty - y); } } return o; },
 ui() {
  if (!this.bar) return; const q = k => this.bar.querySelector(`[data-b=${k}]`), dr = this.state === 'draw';
  q('go').disabled = !dr; q('undo').disabled = !dr || !this.strokes.length;
  q('prev').disabled = this.lvl <= 1; q('next').disabled = this.lvl >= Math.min(this.max, LV.length);
 },

 /* ---------- bodies ---------- */
 body(kind, ps) {
  const b = { kind, ps, pinned: false, ang: 0 };
  b.id = 'B' + (++UID); for (const p of ps) { p.id = ++UID; p.px = p.x; p.py = p.y; p.w = kind === 'line' ? .6 : kind === 'car' ? (p.wheel ? .15 : .6) : .03; p.w0 = p.w; p.b = b; }
  const n = ps.length; b.cx = ps.reduce((a, p) => a + p.x, 0) / n; b.cy = ps.reduce((a, p) => a + p.y, 0) / n;
  b.rest = ps.map(p => [p.x - b.cx, p.y - b.cy]); this.bodies.push(b); this.aabb(b); return b;
 },
 pin(b, on) { b.pinned = on; for (const p of b.ps) { p.w = on ? 0 : p.w0; p.px = p.x; p.py = p.y; } },
 line(pts) { const b = this.body('line', pts.map(([x, y]) => ({ x, y, r: LR }))); b.src = pts; return b; },
 aabb(b) { let a = 1e9, c = 1e9, d = -1e9, e = -1e9; for (const p of b.ps) { a = Math.min(a, p.x - p.r); c = Math.min(c, p.y - p.r); d = Math.max(d, p.x + p.r); e = Math.max(e, p.y + p.r); } b.bb = [a, c, d, e]; },

 /* ---------- drawing ---------- */
 w(e) { const r = this.k.c.getBoundingClientRect(), v = this.view; return [(e.clientX - r.left - v.ox) / v.s, (e.clientY - r.top - v.oy) / v.s]; },
 free(x, y) {
  if (x < LR || x > WW - LR || y < -60 || y > WH) return false;
  for (const P of this.polys) { const [a, b, c, d] = P.bb; if (x < a - 8 || x > c + 8 || y < b - 8 || y > d + 8) continue; if (polyGap(P, x, y, LR + 1)[0] < 0) return false; }
  for (const b of this.bodies) for (const p of b.ps) if (Math.hypot(p.x - x, p.y - y) < p.r + LR + 2) return false;
  for (const [nx, ny, nw, nh] of this.L.nod || []) if (x > nx - LR && x < nx + nw + LR && y > ny - LR && y < ny + nh + LR) return false;
  return true;
 },
 left() { return this.ink - this.used - (this.cur ? (this.cur.length - 1) * SP : 0); },
 /* nudge a point that is too close to the ground or a body out to the surface, so lines can hug the ground */
 fix(x, y) {
  for (let k = 0; k < 4; k++) {
   if (this.free(x, y)) return [x, y];
   let moved = false;
   for (const P of this.polys) { const [a, b, c, d] = P.bb; if (x < a - 8 || x > c + 8 || y < b - 8 || y > d + 8) continue; const [gap, nx, ny] = polyGap(P, x, y, LR + 1.2); if (gap < 0) { x -= nx * gap; y -= ny * gap; moved = true; } }
   for (const b of this.bodies) for (const p of b.ps) { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), m = p.r + LR + 2.2; if (d < m && d > 1e-6) { x += dx / d * (m - d); y += dy / d * (m - d); moved = true; } }
   if (!moved) return null;
  }
  return this.free(x, y) ? [x, y] : null;
 },
 penDown(x, y) { if (this.state !== 'draw' || this.left() < SP) return; const q = this.fix(x, y); if (q) { this.cur = [q]; tone(700, .04, 'sine', .03); } },
 penMove(x, y) {
  if (this.state !== 'draw') return;
  if (!this.cur) return this.penDown(x, y);
  const c = this.cur; let [lx, ly] = c[c.length - 1], d = Math.hypot(x - lx, y - ly), n = 0;
  while (d >= SP && this.left() >= SP) {
   const q = this.fix(lx + (x - lx) / d * SP, ly + (y - ly) / d * SP); if (!q) break;
   const s = Math.hypot(q[0] - lx, q[1] - ly); if (s < SP * .5) break; if (s > SP * 1.5) break;
   [lx, ly] = q; c.push(q); d = Math.hypot(x - lx, y - ly); n++;
  }
  if (n && c.length % 4 === 0) tone(500 + Math.min(600, c.length * 6), .025, 'sine', .02);
 },
 penUp() {
  const c = this.cur; this.cur = null; if (!c) return;
  if (c.length < 2) return;
  this.strokes.push(c); this.used += (c.length - 1) * SP; this.line(c); tone(380, .06, 'triangle', .04); buzz(8); this.ui();
 },
 /* draw a whole stroke from a flat x,y list, the same way a finger would (used by tests and the replay) */
 addStroke(a) { this.penDown(a[0], a[1]); for (let i = 2; i < a.length; i += 2) { const [lx, ly] = this.cur ? this.cur[this.cur.length - 1] : [a[i - 2], a[i - 1]], d = Math.hypot(a[i] - lx, a[i + 1] - ly); for (let k = 1; k <= Math.ceil(d / 2); k++) this.penMove(lx + (a[i] - lx) * k / Math.ceil(d / 2), ly + (a[i + 1] - ly) * k / Math.ceil(d / 2)); } this.penUp(); },
 undo() { if (this.state !== 'draw' || !this.strokes.length) return; this.strokes.pop(); tone(300, .06); this.reset(); },
 go() {
  if (this.state !== 'draw') return; if (this.cur) this.penUp();
  this.state = 'run'; this.run = 0; for (const b of this.bodies) if (b.kind !== 'line') this.pin(b, false);
  tone(523, .08, 'triangle'); setTimeout(() => tone(784, .1, 'triangle'), 90); buzz(15); this.ui();
 },

 /* ---------- physics ---------- */
 step() {
  this.t += DT;
  if (this.state !== 'draw') { this.run += DT; this.kt += DT; }
  this.kin();
  for (const B of this.btns) { B.open = Math.max(0, Math.min(1, B.open + (B.on ? 1.5 : -1.5) * DT)); B.on = 0; }
  const g = G * DT * DT;
  for (const b of this.bodies) {
   if (b.pinned) continue;
   for (const p of b.ps) { let vx = (p.x - p.px) * .9995, vy = (p.y - p.py) * .9995; const v = Math.hypot(vx, vy); if (v > VMAX) { vx *= VMAX / v; vy *= VMAX / v; } p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + g; }
  }
  for (const c of this.cars) {
   const [a, b] = c.ps; c.fx = (b.x - a.x) / 32; c.fy = (b.y - a.y) / 32;
   c.drive = this.state === 'run' && !c.done && !c.pinned; c.land = 0;
  }
  for (const b of this.bodies) this.aabb(b);
  this.cts = new Map();
  for (let it = 0; it < IT; it++) {
   this.first = it === 0;
   for (const b of this.bodies) if (!b.pinned) for (const p of b.ps) this.vsPolys(p);
   for (const b of this.bodies) if (b.kind === 'line' && !b.pinned) for (const P of this.polys) this.cornersVsLine(P, b);
   for (let i = 0; i < this.bodies.length; i++) for (let j = i + 1; j < this.bodies.length; j++) {
    const A = this.bodies[i], B = this.bodies[j]; if (A.pinned && B.pinned) continue;
    const a = A.bb, c = B.bb; if (a[0] > c[2] + 2 || c[0] > a[2] + 2 || a[1] > c[3] + 2 || c[1] > a[3] + 2) continue;
    if (A.kind === 'line' && B.kind === 'line') { this.ptsVsLine(A, B); this.ptsVsLine(B, A); }
    else if (B.kind === 'line') this.ptsVsLine(A, B);
    else if (A.kind === 'line') this.ptsVsLine(B, A);
    else for (const p of A.ps) for (const q of B.ps) this.pp(p, q);
   }
   for (const b of this.bodies) if (!b.pinned && b.ps.length > 1) this.match(b);
  }
  for (const b of this.bodies) if (!b.pinned) this.rigid(b);
  for (const c of this.cts.values()) this.friction(c);
  for (const b of this.bodies) if (!b.pinned && b.ps.length > 1) this.match(b);
  /* cap how fast a car can spin so bumps tip it but rarely flip it */
  for (const c of this.cars) if (!c.pinned) {
   let d = c.ang - (c.pang ?? c.ang); d = Math.atan2(Math.sin(d), Math.cos(d)); const m = WMAX * DT;
   if (Math.abs(d) > m) { this.rigid(c); const k = (d > 0 ? m : -m) - d, cs = Math.cos(k), sn = Math.sin(k); for (const p of c.ps) { const ox = p.x - c.mx, oy = p.y - c.my; p.x = c.mx + ox * cs - oy * sn; p.y = c.my + ox * sn + oy * cs; } c.ang += k; }
   c.pang = c.ang;
  }
  for (const r of this.rocks) { const p = r.ps[0]; r.rot += (p.x - p.px) / p.r; }
  for (const c of this.cars) { c.spin += ((c.ps[0].x - c.ps[0].px) * c.fx + (c.ps[0].y - c.ps[0].py) * c.fy) / WR * c.dir; c.sq = Math.max(c.land, c.sq * .9); }
  if (this.state === 'run') this.judge();
 },
 /* move platforms and gates; dx, dy is how far each moved this step (used for friction) */
 kin() {
  for (const P of this.polys) {
   let ox = 0, oy = 0;
   if (P.plat) { const s = Math.sin(this.kt * Math.PI * 2 / P.plat.per + (P.plat.ph || 0)); ox = (P.plat.ax || 0) * s; oy = (P.plat.ay || 0) * s; }
   if (P.gate) { const B = this.btns.find(o => o.g === P); oy = -B.open * (B.g.bb[3] - B.g.bb[1] + 4); }
   if (P.kin) { P.dx = ox - P.ox; P.dy = oy - P.oy; P.ox = ox; P.oy = oy; P.base.forEach((q, i) => { P.p[i][0] = q[0] + ox; P.p[i][1] = q[1] + oy; }); P.cv0.forEach((q, i) => { P.cv[i][0] = q[0] + ox; P.cv[i][1] = q[1] + oy; }); bbox(P); }
  }
 },
 /* rigid shape matching: best rotation of the rest shape onto the current particles */
 match(b) {
  const ps = b.ps, n = ps.length; let cx = 0, cy = 0; for (const p of ps) { cx += p.x; cy += p.y; } cx /= n; cy /= n;
  let A = 0, B = 0; for (let i = 0; i < n; i++) { const [rx, ry] = b.rest[i], qx = ps[i].x - cx, qy = ps[i].y - cy; A += rx * qy - ry * qx; B += rx * qx + ry * qy; }
  const t = Math.atan2(A, B), cs = Math.cos(t), sn = Math.sin(t); b.ang = t; b.cx = cx; b.cy = cy;
  for (let i = 0; i < n; i++) { const [rx, ry] = b.rest[i]; ps[i].x = cx + rx * cs - ry * sn; ps[i].y = cy + rx * sn + ry * cs; }
 },
 /* push particle p (and optionally others with weights) apart along n by pen, then apply friction or wheel drive */
 contact(p, nx, ny, pen, os, ws, kdx, kdy, other, key) {
  let W = p.w; for (let i = 0; i < os.length; i++) W += os[i].w * ws[i] * ws[i]; if (!W) return;
  const l = pen / W; p.x += nx * l * p.w; p.y += ny * l * p.w;
  for (let i = 0; i < os.length; i++) { const o = os[i], k = l * o.w * ws[i]; o.x -= nx * k; o.y -= ny * k; }
  const c = this.cts.get(key); if (c) { c.jn += l; c.nx = nx; c.ny = ny; c.p = p; c.os = os; c.ws = ws; } else this.cts.set(key, { p, nx, ny, jn: l, os, ws, kdx, kdy, other });
  if (this.first && p.b.kind === 'car' && pen > .4) p.b.land = Math.max(p.b.land, Math.min(1, pen / 3));
 },
 /* friction and wheel drive, once per step, as a rigid impulse on both bodies, capped by the normal push (Coulomb) */
 friction({ p, nx, ny, jn, os, ws, kdx, kdy, other }) {
  let rx = p.x - p.px - kdx, ry = p.y - p.py - kdy; for (let i = 0; i < os.length; i++) { rx -= (os[i].x - os[i].px) * ws[i]; ry -= (os[i].y - os[i].py) * ws[i]; }
  let tx = -ny, ty = nx; const A = p.w ? p.b : null, B = other && !other.pinned ? other : null, car = A && A.kind === 'car' ? A : B && B.kind === 'car' ? B : null;
  let want = 0, mu = (A && A.kind === 'rock') || (B && B.kind === 'rock') ? .04 : MU;
  if (car && car.drive && (p.wheel || (os.length === 1 && os[0].wheel))) {
   if (tx * car.fx + ty * car.fy < 0) { tx = -tx; ty = -ty; }
   const wheelIsP = !!p.wheel, up = wheelIsP ? -ny : ny;
   if (up > .25) { want = SPD * DT * (wheelIsP ? 1 : -1); mu = 1.1; }
  }
  /* the motor pushes the car at its centre of mass so it doesn't pop wheelies on every bump */
  const ax = want && A === car ? A.mx : p.x, ay = want && A === car ? A.my : p.y, bx = want && B === car ? B.mx : p.x, by = want && B === car ? B.my : p.y;
  const W = this.weff(A, ax, ay, tx, ty) + this.weff(B, bx, by, tx, ty); if (!W) return;
  let J = (want - (rx * tx + ry * ty)) / W; const lim = mu * jn; if (J > lim) J = lim; else if (J < -lim) J = -lim;
  this.push(A, ax, ay, tx * J, ty * J); this.push(B, bx, by, -tx * J, -ty * J);
 },
 rigid(b) { const n = b.ps.length; let cx = 0, cy = 0, M = 0; for (const p of b.ps) { const m = 1 / p.w0; cx += p.x * m; cy += p.y * m; M += m; } cx /= M; cy /= M; let I = 0; for (const p of b.ps) I += ((p.x - cx) ** 2 + (p.y - cy) ** 2) / p.w0; b.M = M; b.I = I + 1e-6; b.mx = cx; b.my = cy; b.n = n; },
 weff(b, x, y, tx, ty) { if (!b || b.pinned || !b.ps) return 0; if (b.n === 1) return b.ps[0].w; const c = (x - b.mx) * ty - (y - b.my) * tx; return 1 / b.M + c * c / b.I; },
 push(b, x, y, jx, jy) {
  if (!b || b.pinned || !b.ps) return; if (b.n === 1) { const p = b.ps[0]; p.x += jx * p.w; p.y += jy * p.w; return; }
  const dx = jx / b.M, dy = jy / b.M, dt = ((x - b.mx) * jy - (y - b.my) * jx) / b.I;
  for (const q of b.ps) { const ox = q.x - b.mx, oy = q.y - b.my; q.x += dx - dt * oy; q.y += dy + dt * ox; }
  b.mx += dx; b.my += dy;
 },
 vsPolys(p) {
  for (const P of this.polys) {
   const [a, b, c, d] = P.bb; if (p.x < a - p.r || p.x > c + p.r || p.y < b - p.r || p.y > d + p.r) continue;
   const [gap, nx, ny] = polyGap(P, p.x, p.y, p.r); if (gap >= 0) continue;
   if (P.btn) { if (p.b.kind !== 'car') this.btns.find(o => o.P === P).on = 1; }
   this.contact(p, nx, ny, -gap, [], [], P.dx, P.dy, null, p.id + ':' + P.id);
   if (p.b.kind === 'car' && P.deadly) this.fail('Popped on the spikes', p.b);
   if (p.wheel && this.state === 'run' && this.first && Math.random() < .08 && p.b.drive) this.dust.push({ x: p.x - p.b.fx * 6, y: p.y + p.r * .8, l: 1, vx: -p.b.fx * 20 + (Math.random() - .5) * 20, vy: -10 - Math.random() * 20 });
  }
 },
 cornersVsLine(P, L) {
  const [a, b, c, d] = P.bb, bb = L.bb; if (bb[0] > c || bb[2] < a || bb[1] > d || bb[3] < b) return;
  for (const [vx, vy] of P.cv) { if (vx < bb[0] || vx > bb[2] || vy < bb[1] || vy > bb[3]) continue; this.segs({ x: vx, y: vy, px: vx - P.dx, py: vy - P.dy, r: 0, w: 0, b: P, id: P.id + 'v' + vx + ',' + vy }, L); }
 },
 ptsVsLine(A, L) { const bb = L.bb; for (const p of A.ps) if (p.x + p.r > bb[0] && p.x - p.r < bb[2] && p.y + p.r > bb[1] && p.y - p.r < bb[3]) this.segs(p, L); },
 /* particle against the closest segment of a line body */
 segs(p, L) {
  const ps = L.ps; let best = null, bd = (p.r + LR) ** 2;
  for (let i = 0; i < ps.length - 1; i++) {
   const a = ps[i], c = ps[i + 1], ex = c.x - a.x, ey = c.y - a.y, l = ex * ex + ey * ey; let t = l ? ((p.x - a.x) * ex + (p.y - a.y) * ey) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
   const dx = p.x - a.x - ex * t, dy = p.y - a.y - ey * t, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [a, c, t, dx, dy]; }
  }
  if (!best) return; const [a, c, t, dx, dy] = best, d = Math.sqrt(bd) || 1e-6, pen = p.r + LR - d;
  this.contact(p, dx / d, dy / d, pen, [a, c], [1 - t, t], 0, 0, L, p.id + ':' + L.id);
  if (p.b.kind === 'rock' && this.state === 'run') { /* rocks thud on lines */ }
 },
 pp(p, q) {
  const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy), pen = p.r + q.r - d; if (pen <= 0 || d < 1e-6) return;
  if (this.state === 'run' && (p.b.kind === 'rock' && q.b.kind === 'car' || q.b.kind === 'rock' && p.b.kind === 'car')) this.fail('Flattened by a boulder', p.b.kind === 'car' ? p.b : q.b);
  this.contact(p, dx / d, dy / d, pen, [q], [1], 0, 0, q.b, p.id + ':' + q.id);
 },

 /* ---------- rules ---------- */
 judge() {
  let done = 0;
  for (const c of this.cars) {
   const f = c.flag, fy = f.y + (f.p != null ? this.plats[f.p].oy : 0);
   if (!c.done && c.dir * (c.cx - f.x) >= 0 && c.cy < fy && c.cy > fy - 90) { c.done = true; tone(880, .1, 'triangle'); buzz(20); }
   if (c.done) { done++; continue; }
   if (c.cy > WH + 60) this.fail('Fell into the gap', c);
   if (Math.cos(c.ang) < -.1) { c.flipT = (c.flipT || 0) + DT; if (c.flipT > 1) this.fail('Flipped over', c); } else c.flipT = 0;
   const v = Math.hypot(c.cx - (c.lx ?? c.cx), c.cy - (c.ly ?? c.cy)) / DT; c.lx = c.cx; c.ly = c.cy;
   c.still = v < 8 && this.run > .6 ? (c.still || 0) + DT : 0; if (c.still > 2.2) this.fail('Stuck! Try a smoother line', c);
  }
  if (this.state === 'run' && this.run > 30) this.fail('Out of time');
  if (this.state === 'run' && done === this.cars.length) this.win();
 },
 fail(why) {
  if (this.state !== 'run') return; this.state = 'fail'; this.why = why;
  tone(180, .3, 'sawtooth', .05); setTimeout(() => tone(120, .4, 'sawtooth', .05), 150); buzz(80); this.ui();
  this.to = setTimeout(() => showMsg(why, 'Your lines are still here. Undo or add more, then go again.', 'Try again', () => this.reset()), 1100);
 },
 starCount() { return this.used <= this.t3 ? 3 : this.used <= this.t2 ? 2 : 1; },
 win() {
  this.state = 'win'; const st = this.starCount(), L = this.lvl, best = Math.max(st, this.stars[L] || 0); this.stars[L] = best;
  this.max = Math.max(this.max, Math.min(LV.length, L + 1)); this.ui();
  save('aa-bridge', { lvl: Math.min(LV.length, L + 1), max: this.max, stars: this.stars });
  chord(523); setTimeout(() => chord(659), 220); buzz(50);
  const v = this.view, c = this.cars[0]; if (v) fx.burst(v.ox + c.cx * v.s, v.oy + c.cy * v.s - 20, CONF, 80, 380);
  const last = L >= LV.length, pct = Math.round(this.used / this.ink * 100);
  this.to = setTimeout(() => showMsg('★'.repeat(st) + '☆'.repeat(3 - st), `${last ? 'You beat every level! ' : ''}Used ${pct}% of the ink. ${st < 3 ? `Use ${this.t3} or less for 3 stars.` : 'Perfect!'}`, last ? 'Play again' : 'Next level', () => { if (!last) this.lvl++; this.restart(); }), 1000);
 },

 /* test helper: run the simulation for s seconds without rendering */
 sim(s) { for (let i = 0, n = Math.round(s / DT); i < n; i++) this.step(); return this.state; },
 upd(dt) { this.acc = Math.min(.1, (this.acc || 0) + dt); while (this.acc >= DT) { this.acc -= DT; this.step(); } this.dust = this.dust.filter(d => (d.l -= dt * 2) > 0); for (const d of this.dust) { d.x += d.vx * dt; d.y += d.vy * dt; } },

 /* ---------- rendering ---------- */
 draw() {
  const g = this.k.x, cv = this.k.c, W = cv.W, H = cv.H; if (!W) return;
  const dk = this.dark, top = 44, bot = 74, s = Math.min(W / WW, (H - top - bot) / (WH - 220)), ox = (W - WW * s) / 2, oy = top + (H - top - bot - (WH - 220) * s) / 2 - 220 * s + 20 * s;
  this.view = { s, ox, oy };
  const sky = g.createLinearGradient(0, 0, 0, H); if (dk) { sky.addColorStop(0, '#0d0a1e'); sky.addColorStop(1, '#221a48'); } else { sky.addColorStop(0, '#9fdcff'); sky.addColorStop(1, '#fff3c4'); }
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = dk ? '#ffffff10' : '#ffffff80'; for (const [x, y, r] of [[60, 120, 26], [92, 110, 34], [128, 122, 24], [300, 80, 22], [330, 70, 30], [362, 84, 20]]) { g.beginPath(); g.arc(ox + x * s, oy + y * s, r * s, 0, 7); g.fill(); }
  g.save(); g.translate(ox, oy); g.scale(s, s);
  if (ox > 0) { g.fillStyle = dk ? '#ffffff08' : '#1b123608'; g.fillRect(-ox / s, -999, ox / s, 3000); g.fillRect(WW, -999, ox / s, 3000); }
  for (const [x, y, w, h] of this.L.nod || []) {
   g.fillStyle = dk ? '#ff3d7f22' : '#ff3d7f1f'; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = '#ff3d7f66'; g.lineWidth = 3;
   for (let k = -h; k < w; k += 14) { g.beginPath(); g.moveTo(x + k, y + h); g.lineTo(x + k + h, y); g.stroke(); } g.restore(); g.strokeStyle = '#ff3d7f'; g.lineWidth = 2; g.setLineDash([6, 5]); g.strokeRect(x, y, w, h); g.setLineDash([]);
  }
  const path = P => { g.beginPath(); P.p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  for (const P of this.polys) {
   if (P.deadly) { path(P); g.fillStyle = dk ? '#c9cfdb' : '#9aa3b5'; g.fill(); g.strokeStyle = '#1b1236'; g.lineWidth = 1.5; g.stroke(); continue; }
   if (P.btn) { const B = this.btns.find(o => o.P === P), pr = B.open > .05; g.fillStyle = '#1b1236'; g.fillRect(B.x - 4, B.y - 2, B.w + 8, 4); g.fillStyle = pr ? '#16a34a' : '#ff3d7f'; g.beginPath(); g.roundRect(B.x, B.y - (pr ? 4 : 8), B.w, pr ? 4 : 8, 3); g.fill(); continue; }
   if (P.gate) { path(P); g.fillStyle = dk ? '#ffc21a' : '#ffc21a'; g.fill(); g.strokeStyle = '#1b1236'; g.lineWidth = 2.5; g.stroke(); const [a, b, c, d] = P.bb; g.fillStyle = '#1b1236'; for (let y = b + 8; y < d - 4; y += 18) g.fillRect(a + 3, y, c - a - 6, 6); continue; }
   if (P.plat) { path(P); g.fillStyle = '#9b5cff'; g.fill(); g.strokeStyle = '#1b1236'; g.lineWidth = 2.5; g.stroke(); const [a, b, c, d] = P.bb; g.fillStyle = '#ffffff55'; g.fillRect(a + 4, b + 4, c - a - 8, 3);
    if (d - b > 60) { g.save(); path(P); g.clip(); g.fillStyle = '#7c3aed'; for (let y = b + 22; y < d; y += 22) g.fillRect(a, y, c - a, 8); g.fillStyle = '#fff'; g.font = '20px "Lilita One",sans-serif'; g.textAlign = 'center'; g.fillText('⇕', (a + c) / 2, b + 40); g.restore(); } continue; }
   path(P); g.fillStyle = dk ? '#6a4f9e' : '#8a5530'; g.fill();
   g.save(); g.clip(); g.fillStyle = dk ? '#00000026' : '#00000014'; const [a, b, c, d] = P.bb; for (let y = b + 22; y < d; y += 26) for (let x = a + ((y / 26 | 0) % 2) * 20; x < c; x += 40) { g.beginPath(); g.ellipse(x, y, 9, 4, 0, 0, 7); g.fill(); } g.restore();
   g.lineCap = 'round'; for (let i = 0; i < P.p.length; i++) { const [x1, y1] = P.p[i], [x2, y2] = P.p[(i + 1) % P.p.length], l = Math.hypot(x2 - x1, y2 - y1); if (l < 1) continue; const ny = -(x2 - x1) / l; const nx = (y2 - y1) / l;
    const ar = this.area(P); if ((ar > 0 ? -ny : ny) < .5) continue; g.strokeStyle = dk ? '#2ea957' : '#16a34a'; g.lineWidth = 7; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = dk ? '#43bd63' : '#43c463'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x1, y1 - 2); g.lineTo(x2, y2 - 2); g.stroke(); }
  }
  for (const c of this.cars) this.drawFlag(g, c.flag, c.col, c.done, c.flag.p != null ? this.plats[c.flag.p].oy : 0);
  for (const d of this.dust) { g.globalAlpha = d.l * .6; g.fillStyle = dk ? '#cdc5ea' : '#c8a27a'; g.beginPath(); g.arc(d.x, d.y, 3 + (1 - d.l) * 6, 0, 7); g.fill(); } g.globalAlpha = 1;
  for (const b of this.bodies) if (b.kind === 'line') this.drawLine(g, b.ps.map(p => [p.x, p.y]), dk);
  if (this.cur) this.drawLine(g, this.cur, dk, true);
  for (const r of this.rocks) { const p = r.ps[0]; g.save(); g.translate(p.x, p.y); g.rotate(r.rot); g.fillStyle = dk ? '#8f8aa8' : '#7d7890'; g.strokeStyle = '#1b1236'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.stroke(); g.strokeStyle = '#1b123688'; g.lineWidth = 2; g.beginPath(); g.moveTo(-p.r * .5, -p.r * .2); g.lineTo(0, p.r * .1); g.lineTo(p.r * .3, -p.r * .5); g.moveTo(0, p.r * .1); g.lineTo(p.r * .2, p.r * .6); g.stroke(); g.fillStyle = '#ffffff40'; g.beginPath(); g.arc(-p.r * .35, -p.r * .4, p.r * .25, 0, 7); g.fill(); g.restore(); }
  for (const c of this.cars) this.drawCar(g, c);
  g.restore();
  this.hud(g, W, H);
 },
 area(P) { if (P.ar == null) { let a = 0; const p = P.base; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; a += x1 * y2 - x2 * y1; } P.ar = a; } return P.ar; },
 drawLine(g, pts, dk, live) {
  if (!pts.length) return; g.lineCap = g.lineJoin = 'round';
  const tr = () => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (pts.length === 1) g.lineTo(pts[0][0] + .1, pts[0][1]); };
  tr(); g.strokeStyle = '#1b1236'; g.lineWidth = LR * 2 + 3; g.stroke();
  tr(); g.strokeStyle = live ? '#ff7aa8' : '#ff3d7f'; g.lineWidth = LR * 2 - .5; g.stroke();
  tr(); g.strokeStyle = '#ffffff55'; g.lineWidth = 1.2; g.save(); g.translate(0, -1.2); g.stroke(); g.restore();
 },
 drawFlag(g, f, col, done, oy = 0) {
  g.save(); g.translate(f.x, f.y + oy); g.strokeStyle = '#1b1236'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -54); g.stroke();
  const wv = Math.sin(this.t * 6) * 2; g.fillStyle = done ? '#16a34a' : col; g.beginPath(); g.moveTo(0, -54); g.quadraticCurveTo(14, -52 + wv, 28, -46 + wv); g.lineTo(0, -36); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#ffc21a'; g.beginPath(); g.arc(0, -56, 4, 0, 7); g.fill(); g.stroke(); g.restore();
 },
 drawCar(g, c) {
  const n = c.ps.length; let cx = 0, cy = 0; for (const p of c.ps) { cx += p.x; cy += p.y; } cx /= n; cy /= n;
  const rc = c.rest, dir = c.dir, sq = c.sq * .12;
  g.save(); g.translate(cx, cy); g.rotate(c.ang);
  const wy = rc[0][1], bx = (rc[0][0] + rc[1][0]) / 2;
  g.save(); g.translate(bx, wy); g.scale(dir * (1 + sq), 1 - sq);
  g.fillStyle = c.col; g.strokeStyle = '#1b1236'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(-24, -4); g.lineTo(-24, -15); g.lineTo(-12, -16); g.lineTo(-6, -29); g.lineTo(12, -29); g.lineTo(18, -16); g.lineTo(25, -14); g.lineTo(25, -4); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = this.dark ? '#cfe8ff' : '#dff3ff'; g.beginPath(); g.moveTo(-3, -26); g.lineTo(10, -26); g.lineTo(14, -17); g.lineTo(-7, -17); g.closePath(); g.fill(); g.lineWidth = 1.5; g.stroke();
  g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(23, -10, 2.4, 0, 7); g.fill(); g.fillStyle = '#ff3d7f'; g.fillRect(-24, -12, 3, 4);
  if (this.state === 'fail' && !c.done && this.why) { g.strokeStyle = '#1b1236'; g.lineWidth = 2; g.beginPath(); g.moveTo(1, -24); g.lineTo(5, -20); g.moveTo(5, -24); g.lineTo(1, -20); g.stroke(); }
  g.restore();
  for (let i = 0; i < 2; i++) { const [x, y] = rc[i]; g.save(); g.translate(x, y); g.rotate(c.spin); g.fillStyle = '#1b1236'; g.beginPath(); g.arc(0, 0, WR, 0, 7); g.fill(); g.fillStyle = '#c7cbd6'; g.beginPath(); g.arc(0, 0, WR * .5, 0, 7); g.fill(); g.strokeStyle = '#1b1236'; g.lineWidth = 2; g.beginPath(); g.moveTo(-WR * .5, 0); g.lineTo(WR * .5, 0); g.moveTo(0, -WR * .5); g.lineTo(0, WR * .5); g.stroke(); g.restore(); }
  g.restore();
 },
 hud(g, W, H) {
  const ink = this.ink, left = Math.max(0, this.left()), bw = Math.min(W - 40, 300), bx = (W - bw) / 2, by = 14;
  g.fillStyle = '#1b1236dd'; g.beginPath(); g.roundRect(bx - 6, by - 6, bw + 12, 28, 14); g.fill();
  g.fillStyle = '#3a2f5e'; g.beginPath(); g.roundRect(bx, by, bw, 16, 8); g.fill();
  g.fillStyle = left < ink * .15 ? '#ff7a1a' : '#ff3d7f'; g.beginPath(); g.roundRect(bx, by, Math.max(16, bw * left / ink), 16, 8); g.fill();
  g.font = '13px "Lilita One",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const u = ink - left;
  for (const [t, k] of [[this.t3, 3], [this.t2, 2]]) { const x = bx + bw * (1 - t / ink), on = u <= t; g.fillStyle = '#1b1236'; g.fillRect(x - 1, by, 2, 16); const w = 13 * k + 8, lx = k === 3 ? x - 4 : x - w + 4; g.fillStyle = '#1b1236dd'; g.beginPath(); g.roundRect(lx, by + 18, w, 16, 8); g.fill(); g.fillStyle = on ? '#ffd23f' : '#7a7196'; g.font = '12px "Lilita One",sans-serif'; g.fillText('★'.repeat(k), lx + w / 2, by + 26.5); }
  g.textAlign = 'center';
  g.fillStyle = '#fff'; g.font = '800 11px Nunito,sans-serif'; g.fillText('INK', bx + 20, by + 8.5);
  const st = this.stars[this.lvl]; g.textAlign = 'left'; g.font = '800 13px Nunito,sans-serif'; g.fillStyle = this.dark ? '#fff4d6cc' : '#1b1236cc'; g.fillText(`${this.lvl}. ${this.L.name}`, 12, by + 50); if (st) { g.fillStyle = '#ffc21a'; g.fillText('★'.repeat(st), 16 + g.measureText(`${this.lvl}. ${this.L.name}`).width, by + 50); }
  if (this.state === 'draw' && !this.strokes.length && !this.cur) {
   const t = this.L.tip || 'Draw a path, then tap Go', y = H * .2; g.font = '800 15px Nunito,sans-serif'; g.textAlign = 'center'; const w = g.measureText(t).width + 28;
   g.fillStyle = '#1b1236d9'; g.beginPath(); g.roundRect(W / 2 - w / 2, y - 16, w, 32, 16); g.fill(); g.fillStyle = '#fff'; g.fillText(t, W / 2, y);
   if (this.lvl === 1) { /* first level only: a finger shows the swipe */
    const v = this.view, s1 = this.L.sol[0], k = (this.t * .6) % 1.3, e = Math.min(1, k), hx = v.ox + (s1[0] + (s1[2] - s1[0]) * e) * v.s, hy = v.oy + (s1[1] + (s1[3] - s1[1]) * e) * v.s;
    g.globalAlpha = k > 1 ? 1 - (k - 1) / .3 : 1; g.strokeStyle = '#ff3d7f88'; g.lineWidth = 7; g.lineCap = 'round'; g.setLineDash([2, 10]); g.beginPath(); g.moveTo(v.ox + s1[0] * v.s, v.oy + s1[1] * v.s); g.lineTo(hx, hy); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#ffffffee'; g.strokeStyle = '#1b1236'; g.lineWidth = 2.5; g.beginPath(); g.arc(hx, hy + 14, 11, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1;
   }
  }
 }
};
}
