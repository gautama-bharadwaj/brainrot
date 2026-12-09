/* Hole Eater: drag a hole around a little town. Anything smaller than the hole falls in, and the hole grows. */
{
const { tone, chord, buzz, showMsg, hideMsg, setHud, mkCanvas, loop, fx, fxc, CONF, rng, load, save } = AA;
const CELL = 160, ROAD = 36, R0 = 13, GROW = .08, RMAX = 110;
/* Object tiers: footprint w x h (or radius r for round things), points, size badge shown when it becomes edible. */
const T = {
 cone:  {r:5,  pts:10},
 bin:   {r:6.5,pts:15},
 bush:  {r:8,  pts:20},
 bench: {w:18, h:7,  pts:30, say:'benches'},
 car:   {w:26, h:14, pts:60, say:'cars'},
 tree:  {r:18, pts:90, say:'trees'},
 van:   {w:44, h:19, pts:140, say:'vans'},
 house: {w:50, h:50, pts:350, say:'houses'},
 tower: {w:78, h:78, pts:1200, say:'towers'}};
for (const k in T) { const t = T[k]; t.s = t.r || Math.hypot(t.w, t.h) / 2; }
const SAY = Object.keys(T).filter(k => T[k].say).map(k => [T[k].s, T[k].say]);
const CARS = ['#2f6bff', '#ff3d7f', '#ffc21a', '#16a34a', '#9b5cff', '#11c5d9', '#ff7a1a', '#f4f4f8'];
const ROOF = ['#e5484d', '#9b5cff', '#2f6bff', '#ff7a1a', '#16a34a', '#d9467a'];

/* Level shape: grid of blocks between roads, time limit, and share of the town to eat. */
const spec = L => { const c = Math.min(6, 3 + ((L - 1) >> 1)); return { cols: c, rows: c + 1, time: 28 + c * 5, goal: Math.min(76, 47 + L * 3), towers: L >= 3 ? (L >= 6 ? 2 : 1) : 0 }; };

AA.games.hole = {
 name: 'Hole Eater',
 start(st) {
  const d = load('aa-hole', null); this.lvl = (d && d.lvl) || 1; this.best = (d && d.best) || {};
  this.k = mkCanvas(st); const c = this.k.c;
  /* Drag maps the finger to a fixed spot on screen: the hole heads for the town point under the finger plus the gap it had
     when the finger went down, so it never drifts away from the finger. Holding near the edge keeps the camera scrolling. */
  c.onpointerdown = e => { if (this.pid != null) return; try { c.setPointerCapture(e.pointerId); } catch (_) {} this.pid = e.pointerId; this.go(); this.grab(e); };
  c.onpointermove = e => { if (e.pointerId !== this.pid) return; const p = this.pt(e); this.fx = p[0]; this.fy = p[1]; };
  c.onpointerup = c.onpointercancel = e => { if (e.pointerId === this.pid) this.pid = null; };
  this.keys = {};
  this.kd = e => { const k = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', a: 'l', d: 'r', w: 'u', s: 'd' }[e.key]; if (k && AA.msg.hidden) { e.preventDefault(); this.keys[k] = e.type === 'keydown'; if (e.type === 'keydown') this.go(); } };
  addEventListener('keydown', this.kd); addEventListener('keyup', this.kd);
  this.mq = matchMedia('(prefers-color-scheme: dark)'); this.theme = () => { const m = getComputedStyle(st).backgroundColor.match(/\d+/g) || [255, 255, 255]; this.dark = (+m[0] * .3 + +m[1] * .59 + +m[2] * .11) < 110; };
  this.mq.addEventListener('change', this.theme); this.theme();
  this.restart(); loop(this);
 },
 stop() { cancelAnimationFrame(this.raf); this.k.ro.disconnect(); removeEventListener('keydown', this.kd); removeEventListener('keyup', this.kd); this.mq.removeEventListener('change', this.theme); clearTimeout(this.to); },
 go() { if (this.state === 'ready') { this.state = 'play'; tone(520, .08, 'triangle'); } },
 pt(e) { const b = this.k.c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; },
 scr() { const c = this.k.c, sc = this.sc || 1; return [c.W / 2 + (this.x - this.vx) * sc, c.H / 2 + (this.y - this.vy) * sc]; },
 grab(e) {
  const [x, y] = this.pt(e), [hx, hy] = this.scr(); this.fx = x; this.fy = y;
  /* touching on or near the hole grabs it right under the finger; otherwise keep the gap (drag anywhere) */
  const ox = hx - x, oy = hy - y, near = Math.hypot(ox, oy) < this.r * (this.sc || 1) + 36;
  this.ox = near ? 0 : ox; this.oy = near ? 0 : oy;
 },
 follow() {
  if (this.pid == null || this.state !== 'play') return; const c = this.k.c, sc = this.sc || 1;
  this.tx = this.vx + (this.fx + this.ox - c.W / 2) / sc; this.ty = this.vy + (this.fy + this.oy - c.H / 2) / sc; this.clampT();
 },
 clampT() { this.tx = Math.max(0, Math.min(this.WW, this.tx)); this.ty = Math.max(0, Math.min(this.WH, this.ty)); },

 gen() {
  const L = this.lvl, S = spec(L), R = rng(L * 4241 + 17), o = [], WW = S.cols * CELL + ROAD, WH = S.rows * CELL + ROAD;
  this.S = S; this.WW = WW; this.WH = WH; this.blocks = [];
  const free = (x, y, s) => x - s > 2 && y - s > 2 && x + s < WW - 2 && y + s < WH - 2 && o.every(q => Math.hypot(q.x - x, q.y - y) > (q.s + s) * .82);
  const add = (t, x, y, rot = 0, col) => { const s = T[t].s; if (!free(x, y, s)) return false; o.push({ t, x, y, s, rot, col, m: s * s, wob: 0 }); return true; };
  const scatter = (t, n, x0, y0, w, h, rot) => { for (let i = 0, k = 0; i < n && k < n * 12; k++) if (add(t, x0 + R() * w, y0 + R() * h, rot == null ? R() * 6.3 : rot, CARS[R() * 8 | 0])) i++; };
  /* pick which blocks hold towers: never the start block (bottom middle) */
  const cells = []; for (let j = 0; j < S.rows; j++) for (let i = 0; i < S.cols; i++) cells.push([i, j]);
  const startI = S.cols >> 1, startJ = S.rows - 2, far = cells.filter(([i, j]) => j < S.rows - 2);
  const towers = new Set(); while (towers.size < S.towers) { const c = far[R() * far.length | 0]; towers.add(c[0] + ',' + c[1]); }
  for (const [i, j] of cells) {
   const x0 = i * CELL + ROAD, y0 = j * CELL + ROAD, B = CELL - ROAD, near = Math.abs(i - startI) + Math.abs(j - startJ) <= 1;
   let kind = towers.has(i + ',' + j) ? 'tower' : near ? (R() < .5 ? 'park' : 'plaza') : ['park', 'houses', 'houses', 'plaza'][R() * 4 | 0];
   this.blocks.push({ x: x0, y: y0, w: B, h: B, kind });
   if (kind === 'tower') { add('tower', x0 + B / 2, y0 + B / 2, 0, ROOF[R() * 6 | 0]); for (const [a, b] of [[8, 8], [B - 8, 8], [8, B - 8], [B - 8, B - 8]]) add('cone', x0 + a, y0 + b); }
   else if (kind === 'houses') { const n = 2 + (R() * 3 | 0); [[30, 30], [B - 30, 30], [30, B - 30], [B - 30, B - 30]].sort(() => R() - .5).slice(0, n).forEach(([a, b]) => add('house', x0 + a, y0 + b, (R() * 4 | 0) * Math.PI / 2, ROOF[R() * 6 | 0])); scatter('bush', 4, x0 + 6, y0 + 6, B - 12, B - 12); scatter('bin', 3, x0 + 6, y0 + 6, B - 12, B - 12); }
   else if (kind === 'park') { scatter('tree', 2 + (R() * 3 | 0), x0 + 18, y0 + 18, B - 36, B - 36); scatter('bench', 2 + (R() * 2 | 0), x0 + 10, y0 + 10, B - 20, B - 20, R() < .5 ? 0 : Math.PI / 2); scatter('bush', 6, x0 + 8, y0 + 8, B - 16, B - 16); scatter('cone', 3, x0 + 6, y0 + 6, B - 12, B - 12); }
   else { scatter('car', 2 + (R() * 2 | 0), x0 + 14, y0 + 14, B - 28, B - 28, R() < .5 ? 0 : Math.PI / 2); scatter('van', R() < .5 ? 1 : 0, x0 + 24, y0 + 24, B - 48, B - 48, 0); scatter('bench', 2, x0 + 10, y0 + 10, B - 20, B - 20, 0); scatter('cone', 6, x0 + 6, y0 + 6, B - 12, B - 12); scatter('bin', 4, x0 + 6, y0 + 6, B - 12, B - 12); }
  }
  /* roads: parked and driving cars, vans, cones on the lanes */
  for (let i = 0; i <= S.cols; i++) { const x = i * CELL + ROAD / 2; for (let y = ROAD; y < WH - ROAD; y += 30) { const r = R(); if (r < .22) add('car', x + (R() < .5 ? -8 : 8), y, Math.PI / 2, CARS[R() * 8 | 0]); else if (r < .3 && L > 1) add('van', x, y + 10, Math.PI / 2, CARS[R() * 8 | 0]); else if (r < .55) add('cone', x + (R() - .5) * 26, y); } }
  for (let j = 0; j <= S.rows; j++) { const y = j * CELL + ROAD / 2; for (let x = ROAD; x < WW - ROAD; x += 30) { const r = R(); if (r < .22) add('car', x, y + (R() < .5 ? -8 : 8), 0, CARS[R() * 8 | 0]); else if (r < .3 && L > 1) add('van', x + 10, y, 0, CARS[R() * 8 | 0]); else if (r < .55) add('cone', x, y + (R() - .5) * 26); } }
  /* a starter trail of tiny things around the spawn point */
  const sx = startI * CELL + ROAD / 2 + CELL / 2, sy = (S.rows - 1) * CELL + ROAD / 2;
  this.sx = sx; this.sy = sy; for (let k = 0; k < 40; k++) { const a = R() * 6.3, d = 26 + R() * 90; add(R() < .6 ? 'cone' : 'bin', sx + Math.cos(a) * d, sy + Math.sin(a) * d * .5); }
  this.init = o; this.total = o.reduce((a, q) => a + q.m, 0);
 },
 restart() {
  clearTimeout(this.to); if (this.genL !== this.lvl) { this.gen(); this.genL = this.lvl; }
  this.objs = this.init.map(q => ({ ...q })); this.fall = []; this.pops = []; this.rings = [];
  this.x = this.tx = this.sx; this.y = this.ty = this.sy; this.r = R0; this.rv = R0; this.eaten = 0; this.score = 0; this.combo = 0; this.comboT = 0;
  this.left = this.S.time; this.t = 0; this.state = 'ready'; this.goalHit = false; this.cx = this.vx = this.x; this.cy = this.vy = this.y; this.sc = 0; this.pid = null; this.pulse = 0; this.said = new Set();
  for (const [s, w] of SAY) if (s <= R0) this.said.add(w);
  hideMsg(); setHud(`Level ${this.lvl}`);
 },
 prog() { return this.eaten / this.total * 100; },

 upd(dt) {
  this.t += dt; this.pulse = Math.max(0, this.pulse - dt * 3);
  this.pops = this.pops.filter(p => (p.l -= dt * 1.2) > 0); this.rings = this.rings.filter(p => (p.l -= dt * 1.6) > 0);
  this.r += (this.rv - this.r) * Math.min(1, dt * 6);
  for (const q of this.fall) {
   q.f += dt * (2.4 - Math.min(1.2, q.s / 60)); q.ox *= 1 - Math.min(1, dt * 4); q.oy *= 1 - Math.min(1, dt * 4); q.rot += dt * (3 + 60 / (q.s + 5)) * q.spin;
   if (q.f >= 1) this.swallow(q);
  }
  this.fall = this.fall.filter(q => q.f < 1);
  if (this.state === 'play' && !this.objs.length && !this.fall.length) return this.end();
  if (this.state !== 'play') return;
  this.left -= dt; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
  const v = 90 + this.r * 4, K = this.keys;
  this.follow();
  if (K.l || K.r || K.u || K.d) { this.tx = this.x + ((K.r ? 1 : 0) - (K.l ? 1 : 0)) * v * .25; this.ty = this.y + ((K.d ? 1 : 0) - (K.u ? 1 : 0)) * v * .25; this.clampT(); }
  /* cruise at v; when the finger gets well ahead, catch up at up to 1.4x that so the hole stays with it */
  const dx = this.tx - this.x, dy = this.ty - this.y, d = Math.hypot(dx, dy), st = Math.min(d, (this.pid == null ? v : Math.min(v * 1.4, Math.max(v, d * 5))) * dt);
  if (d > .01) { this.x += dx / d * st; this.y += dy / d * st; }
  const r = this.r;
  for (let i = this.objs.length - 1; i >= 0; i--) {
   const q = this.objs[i], dd = Math.hypot(q.x - this.x, q.y - this.y);
   if (dd > r + q.s) { q.wob = 0; continue; }
   if (q.s <= r * .96 && dd < r - q.s * .55) { this.objs.splice(i, 1); q.f = 0; q.ox = q.x - this.x; q.oy = q.y - this.y; q.spin = Math.random() < .5 ? -1 : 1; this.fall.push(q); }
   else q.wob = q.s > r * .96 ? 1 : 0;
  }
  if (this.left <= 0) { this.left = 0; this.end(); }
 },
 swallow(q) {
  this.eaten += q.m; this.rv = Math.min(RMAX, Math.sqrt(this.rv * this.rv + q.m * GROW));
  this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = .7;
  const mult = 1 + Math.min(4, Math.floor(this.combo / 4)) * .5, pts = Math.round(T[q.t].pts * mult); this.score += pts;
  if (q.s >= 9 || this.combo % 10 === 0) this.pops.push({ x: this.x + q.ox, y: this.y + q.oy - this.r * .3, t: '+' + pts + (mult > 1 ? ' ×' + mult : ''), l: 1, big: q.s > 30 });
  this.pulse = Math.min(1, .35 + q.s / 40);
  tone(Math.min(1400, 300 + this.combo * 40 + 900 / (q.s + 4)), .07 + q.s / 300, q.s > 30 ? 'square' : 'triangle', .045); buzz(q.s > 30 ? 30 : 6);
  if (q.s > 30) fx.burst(fxc.clientWidth / 2, fxc.clientHeight / 2, CONF, 18, 220);
  for (const [s, w] of SAY) if (!this.said.has(w) && s <= this.rv * .96) { this.said.add(w); this.rings.push({ t: 'Now eating ' + w + '!', l: 1.6 }); chord(440 + this.said.size * 40); }
  if (!this.goalHit && this.prog() >= this.S.goal && this.state === 'play') { this.goalHit = true; this.rings.push({ t: 'Goal reached! Keep eating', l: 1.8, c: '#16a34a' }); chord(523); buzz(40); }
 },
 stars() { const p = this.prog(), g = this.S.goal; return p >= 95 ? 3 : p >= (g + 95) / 2 ? 2 : p >= g ? 1 : 0; },
 end() {
  if (this.state !== 'play') return; this.state = 'over'; this.pid = null;
  const p = Math.floor(this.prog()), win = this.prog() >= this.S.goal;
  if (win) {
   const bonus = Math.round(this.left) * 250; this.score += bonus; const st = this.stars(), L = this.lvl, pb = this.score > (this.best[L] || 0);
   if (pb) this.best[L] = this.score; save('aa-hole', { lvl: Math.max(this.lvl + 1, (load('aa-hole', {}) || {}).lvl || 1), best: this.best });
   chord(392); setTimeout(() => chord(523), 250); buzz(60); fx.burst(fxc.clientWidth / 2, fxc.clientHeight * .35, CONF, 90, 420);
   this.to = setTimeout(() => showMsg('★'.repeat(st) + '☆'.repeat(3 - st), `Ate ${p}% of the town. Score ${this.score}${bonus ? ` (time bonus ${bonus})` : ''}. ${pb ? 'New best!' : 'Best ' + this.best[L]}`, 'Next level', () => { this.lvl++; this.restart(); }), 900);
  } else {
   tone(150, .4, 'sawtooth', .05); buzz(80);
   this.to = setTimeout(() => showMsg("Time's up", `You ate ${p}% of the town. Eat ${this.S.goal}% to clear the level. Grab the small stuff first, then go big.`, 'Try again', () => this.restart()), 600);
  }
 },

 /* ---------- drawing ---------- */
 draw() {
  const g = this.k.x, c = this.k.c, W = c.W, H = c.H; if (!W) return;
  const dk = this.dark, P = dk ? { out: '#120e24', grass: '#24503a', grass2: '#2b5c43', walk: '#3b335f', road: '#2a2348', line: '#ffd23f88', edge: '#4a4176' } : { out: '#7cc46a', grass: '#a6e07c', grass2: '#b5e78d', walk: '#fff3c4', road: '#cdc5ea', line: '#ffffffcc', edge: '#b3a9d9' };
  const tsc = Math.min(W, H) / Math.max(200, this.r * 12); this.sc = this.sc ? this.sc + (tsc - this.sc) * .06 : tsc; const sc = this.sc;
  /* camera: the hole moves freely until it is close to the screen edge, then the view scrolls with it */
  const vw = W / sc, vh = H / sc, m = Math.max(70, this.r * sc + 30), bx = Math.max(0, vw / 2 - m / sc), by = Math.max(0, vh / 2 - (m + 10) / sc);
  if (this.pid == null) { this.cx += (this.x - this.cx) * .04; this.cy += (this.y - this.cy) * .04; }
  this.cx = Math.max(this.x - bx, Math.min(this.x + bx, this.cx)); this.cy = Math.max(this.y - by, Math.min(this.y + by, this.cy));
  const cx = this.WW < vw ? this.WW / 2 : Math.max(vw / 2, Math.min(this.WW - vw / 2, this.cx)), cy = this.WH < vh ? this.WH / 2 : Math.max(vh / 2, Math.min(this.WH - vh / 2, this.cy)); this.vx = cx; this.vy = cy;
  g.fillStyle = P.out; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W / 2, H / 2); g.scale(sc, sc); g.translate(-cx, -cy);
  g.fillStyle = P.road; g.fillRect(0, 0, this.WW, this.WH);
  g.strokeStyle = P.line; g.lineWidth = 2; g.setLineDash([10, 12]); g.beginPath();
  for (let i = 0; i <= this.S.cols; i++) { const x = i * CELL + ROAD / 2; g.moveTo(x, 0); g.lineTo(x, this.WH); }
  for (let j = 0; j <= this.S.rows; j++) { const y = j * CELL + ROAD / 2; g.moveTo(0, y); g.lineTo(this.WW, y); }
  g.stroke(); g.setLineDash([]);
  for (const b of this.blocks) {
   g.fillStyle = P.edge; g.beginPath(); g.roundRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6, 12); g.fill();
   g.fillStyle = b.kind === 'park' || b.kind === 'houses' ? P.grass : P.walk; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 10); g.fill();
   if (b.kind === 'park') { g.fillStyle = P.grass2; g.beginPath(); g.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w * .36, b.h * .3, .5, 0, 7); g.fill(); }
   if (b.kind === 'houses') { g.fillStyle = P.walk; g.fillRect(b.x + b.w / 2 - 6, b.y, 12, b.h); }
  }
  /* hole */
  const r = this.r * (1 + this.pulse * .06), hx = this.x, hy = this.y;
  g.fillStyle = dk ? '#000' : '#1b1236'; g.beginPath(); g.arc(hx, hy, r, 0, 7); g.fill();
  const gr = g.createRadialGradient(hx, hy - r * .25, r * .1, hx, hy, r); gr.addColorStop(0, '#05030c'); gr.addColorStop(.75, '#1b1236'); gr.addColorStop(1, '#3d2c78'); g.fillStyle = gr; g.fill();
  g.save(); g.beginPath(); g.arc(hx, hy, r * .98, 0, 7); g.clip();
  for (const q of this.fall) { g.save(); const f = q.f, s = 1 - f * .65; g.translate(hx + q.ox, hy + q.oy + f * q.s * .6); g.scale(s, s); g.rotate(q.rot); g.globalAlpha = Math.max(0, 1 - f * .85); this.obj(g, q, false); g.restore(); }
  const sh = g.createLinearGradient(0, hy - r, 0, hy + r); sh.addColorStop(0, '#000a'); sh.addColorStop(.5, '#0000'); g.fillStyle = sh; g.fillRect(hx - r, hy - r, r * 2, r * 2);
  g.restore();
  g.lineWidth = Math.max(2.5, r * .1); g.strokeStyle = this.pulse ? `rgba(255,61,127,${.6 + this.pulse * .4})` : '#ff3d7f'; g.beginPath(); g.arc(hx, hy, r, 0, 7); g.stroke();
  g.lineWidth = Math.max(1.5, r * .04); g.strokeStyle = '#ffffff66'; g.beginPath(); g.arc(hx, hy, r * 1.06, Math.PI * 1.1, Math.PI * 1.6); g.stroke();
  /* standing objects, culled to the view */
  const x0 = cx - vw / 2 - 60, x1 = cx + vw / 2 + 60, y0 = cy - vh / 2 - 60, y1 = cy + vh / 2 + 60;
  for (const q of this.objs) if (q.x > x0 && q.x < x1 && q.y > y0 && q.y < y1) { g.save(); g.translate(q.x, q.y); g.rotate(q.rot + (q.wob ? Math.sin(this.t * 28 + q.x) * .05 : 0)); this.obj(g, q, true); g.restore(); }
  for (const p of this.pops) { g.globalAlpha = Math.min(1, p.l * 2); g.font = `${(p.big ? 22 : 15) / sc * (sc > 1.4 ? 1.2 : 1) | 0}px "Lilita One",sans-serif`; g.textAlign = 'center'; g.lineWidth = 3 / sc; g.strokeStyle = '#1b1236'; const yy = p.y - (1 - p.l) * 40 / sc; g.strokeText(p.t, p.x, yy); g.fillStyle = '#fff'; g.fillText(p.t, p.x, yy); g.globalAlpha = 1; }
  g.restore();
  this.hud(g, W, H);
 },
 hud(g, W, H) {
  const p = Math.min(100, this.prog()), goal = this.S.goal, bw = Math.min(W - 180, 280), bx = (W - bw) / 2, by = 14;
  g.fillStyle = '#1b1236dd'; g.beginPath(); g.roundRect(bx - 6, by - 6, bw + 12, 26, 13); g.fill();
  g.fillStyle = '#3a2f5e'; g.beginPath(); g.roundRect(bx, by, bw, 14, 7); g.fill();
  g.fillStyle = p >= goal ? '#16a34a' : '#ff3d7f'; g.beginPath(); g.roundRect(bx, by, Math.max(14, bw * p / 100), 14, 7); g.fill();
  g.fillStyle = '#ffd23f'; g.fillRect(bx + bw * goal / 100 - 1.5, by - 4, 3, 22);
  g.font = '800 11px Nunito,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(`${Math.floor(p)}% eaten · goal ${goal}%`, bx + bw / 2, by + 7.5);
  const s = Math.ceil(this.left), low = s <= 10 && this.state === 'play';
  g.fillStyle = low ? '#ff3d7f' : '#1b1236dd'; g.beginPath(); g.roundRect(10, 8, 56, 32, 12); g.fill();
  g.fillStyle = '#fff'; g.font = `${low ? 20 + Math.sin(this.t * 12) * 2 : 18}px "Lilita One",sans-serif`; g.fillText(`${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`, 38, 25);
  g.fillStyle = '#1b1236dd'; g.beginPath(); g.roundRect(W - 82, 8, 72, 32, 12); g.fill(); g.fillStyle = '#ffd23f'; g.font = '17px "Lilita One",sans-serif'; g.fillText(this.score, W - 46, 25);
  if (this.combo >= 4 && this.state === 'play') { g.font = '18px "Lilita One",sans-serif'; g.fillStyle = '#ffd23f'; g.strokeStyle = '#1b1236'; g.lineWidth = 4; const t = `Combo ×${this.combo}`; g.strokeText(t, W / 2, 58); g.fillText(t, W / 2, 58); }
  const rg = this.rings[0]; if (rg) { const a = Math.min(1, rg.l * 2), sz = 1 + Math.max(0, rg.l - 1.3) * 1.5; g.globalAlpha = a; g.font = `${24 * sz | 0}px "Lilita One",sans-serif`; g.lineWidth = 6; g.strokeStyle = '#1b1236'; g.strokeText(rg.t, W / 2, H * .3); g.fillStyle = rg.c || '#ffd23f'; g.fillText(rg.t, W / 2, H * .3); g.globalAlpha = 1; }
  if (this.state === 'ready') {
   const t = 'Drag anywhere to move the hole', t2 = `Eat ${goal}% of the town in ${this.S.time} seconds`, y = H * .62; g.font = '800 16px Nunito,sans-serif'; const w = g.measureText(t).width + 28;
   g.fillStyle = '#1b1236d9'; g.beginPath(); g.roundRect(W / 2 - w / 2, y - 8, w, 56, 18); g.fill(); g.fillStyle = '#fff'; g.fillText(t, W / 2, y + 10);
   g.font = '800 13px Nunito,sans-serif'; g.fillStyle = '#ffd23f'; g.fillText(t2, W / 2, y + 31);
   const hx = W / 2 + Math.sin(this.t * 3) * 50; g.fillStyle = '#ffffffdd'; g.beginPath(); g.arc(hx, y + 72, 11, 0, 7); g.fill();
  }
 },
 obj(g, q, shadow) {
  const t = T[q.t], dk = this.dark;
  if (shadow) { g.fillStyle = dk ? '#0006' : '#1b123630'; const ox = q.s * .12 + 1.5, oy = q.s * .16 + 2, cs = Math.cos(q.rot), sn = Math.sin(q.rot); g.save(); g.translate(ox * cs + oy * sn, oy * cs - ox * sn); if (t.r) { g.beginPath(); g.arc(0, 0, t.r, 0, 7); g.fill(); } else { g.beginPath(); g.roundRect(-t.w / 2, -t.h / 2, t.w, t.h, 3); g.fill(); } g.restore(); }
  const R = (x, y, w, h, rr, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, rr); g.fill(); }, C = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  switch (q.t) {
   case 'cone': C(0, 0, 5, '#ff7a1a'); C(0, 0, 3.4, '#fff'); C(0, 0, 2, '#ff7a1a'); break;
   case 'bin': C(0, 0, 6.5, dk ? '#4d5b70' : '#5d6f86'); C(0, 0, 5, dk ? '#6b7c94' : '#8193a9'); R(-3, -1, 6, 2, 1, '#2b3442'); break;
   case 'bush': C(-3, 1, 5, '#2e9a4c'); C(3, 1.5, 4.6, '#35a957'); C(0, -3, 4.8, '#43bd63'); C(-1, -4, 1.6, '#ffffff55'); break;
   case 'bench': R(-9, -3.5, 18, 7, 2, '#8a5530'); g.fillStyle = '#b07440'; for (let i = 0; i < 3; i++) g.fillRect(-8, -2.7 + i * 2.2, 16, 1.3); break;
   case 'car': R(-13, -7, 26, 14, 4, q.col); R(-4, -6, 10, 12, 3, '#ffffff55'); R(5, -6, 3, 12, 1, '#1b1236aa'); R(-9, -6, 3, 12, 1, '#1b123677'); C(12, -5, 1.4, '#fff6b0'); C(12, 5, 1.4, '#fff6b0'); break;
   case 'tree': C(0, 0, 18, '#1f8a43'); C(-5, -4, 11, '#2ea957'); C(6, 3, 9, '#27a050'); C(-6, -7, 4, '#ffffff33'); break;
   case 'van': R(-22, -9.5, 44, 19, 4, q.col); R(-21, -8.5, 30, 17, 3, '#ffffff4d'); R(12, -8.5, 6, 17, 2, '#1b1236aa'); g.fillStyle = '#1b123633'; g.fillRect(-18, -1, 26, 2); break;
   case 'house': { R(-25, -25, 50, 50, 3, q.col); g.fillStyle = '#0000002a'; g.fillRect(-25, 0, 50, 25); g.fillStyle = '#ffffff40'; g.fillRect(-25, -2, 50, 3); R(10, -20, 8, 10, 1, dk ? '#3a2f5e' : '#7a5a4a');
    if (dk) { g.fillStyle = '#ffd23f'; g.fillRect(-18, 8, 6, 5); g.fillRect(6, 8, 6, 5); } break; }
   case 'tower': { R(-39, -39, 78, 78, 4, dk ? '#2f2a55' : '#c7cfe6'); R(-35, -35, 70, 70, 3, dk ? '#3b3570' : '#e3e8f5'); g.fillStyle = dk ? '#ffd23f' : '#9fb0d6';
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if (i === 0 || j === 0 || i === 4 || j === 4) g.fillRect(-30 + i * 13, -30 + j * 13, 8, 8);
    C(0, 0, 15, q.col); C(0, 0, 11, dk ? '#3b3570' : '#e3e8f5'); g.fillStyle = q.col; g.font = '15px "Lilita One",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', 0, 1); break; }
  }
 }
};
}
