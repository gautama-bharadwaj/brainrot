/* Fish Shop: scrape the scales, slice along the dotted lines, sell to customers, buy upgrades. */
{
const { tone, chord, coins, buzz, setHud, hideMsg, mkCanvas, loop, fx, fxc, load, save } = AA;
const FL = 320, FH = 130, Z = 2;
const SPECIES = [
 {n:'Mackerel',   price:12,  cost:0,    body:'#3d6e8e', belly:'#e4ecf1', mark:'#1f3b52', pat:'wave',  flesh:'#efb59c', fat:null,      cuts:3},
 {n:'Sea Bream',  price:26,  cost:80,   body:'#e06f75', belly:'#fbe1d9', mark:'#b8434f', pat:'dots',  flesh:'#f8dccd', fat:null,      cuts:4},
 {n:'Salmon',     price:48,  cost:260,  body:'#8c9cad', belly:'#eef2f5', mark:'#3f4d5c', pat:'spots', flesh:'#ff8a5b', fat:'#ffd3bd', cuts:5},
 {n:'Tuna',       price:95,  cost:750,  body:'#26406b', belly:'#cfd8e4', mark:'#ffd23f', pat:'fins',  flesh:'#c42f43', fat:'#e06a78', cuts:6},
 {n:'Golden Puffer', price:240, cost:2200, body:'#f2c230', belly:'#fff4cc', mark:'#8a5a2b', pat:'spots', flesh:'#fff1e4', fat:null, cuts:4, risky:true}];
const KNIFE = [{n:'Kitchen knife',cost:0},{n:'Chef knife',cost:40},{n:'Santoku',cost:150},{n:'Yanagiba',cost:420},{n:'Damascus blade',cost:1100}];
const BRUSH = [{n:'Spoon',cost:0},{n:'Fish scaler',cost:35},{n:'Wire brush',cost:140},{n:'Power scaler',cost:450}];
const SKIN = ['#f1c7a1','#d9a173','#a86b45','#6b4129','#ffd9b8'], HAIR = ['#1b1236','#6b3a1f','#e0a83a','#c0392b','#9aa0ad','#ff3d7f'], SHIRT = ['#2f6bff','#16a34a','#9b5cff','#ff7a1a','#11c5d9'];

const FP = new Path2D();
FP.moveTo(8,68); FP.bezierCurveTo(40,8,170,6,250,48); FP.lineTo(312,10); FP.lineTo(298,65); FP.lineTo(312,120); FP.lineTo(250,82); FP.bezierCurveTo(170,124,40,122,8,68); FP.closePath();
const testG = document.createElement('canvas').getContext('2d');
const inFish = (x,y) => testG.isPointInPath(FP,x,y);
const off = () => { const c = document.createElement('canvas'); c.width = FL*Z; c.height = FH*Z; const g = c.getContext('2d'); g.scale(Z,Z); return [c,g]; };

function makeArt(sp){
  const [sk,g] = off(), R = AA.rng(sp.n.length*97);
  g.fillStyle = sp.mark; g.beginPath(); g.moveTo(112,30); g.lineTo(150,3); g.lineTo(208,32); g.fill();
  g.beginPath(); g.moveTo(150,104); g.lineTo(176,127); g.lineTo(200,100); g.fill();
  const gr = g.createLinearGradient(0,10,0,122); gr.addColorStop(0,sp.body); gr.addColorStop(.52,sp.body); gr.addColorStop(.7,sp.belly); gr.addColorStop(1,sp.belly);
  g.fillStyle = gr; g.fill(FP);
  g.save(); g.clip(FP);
  if (sp.pat==='wave'){ g.strokeStyle = sp.mark; g.lineWidth = 3; g.globalAlpha = .8; for (let r=0;r<4;r++){ g.beginPath(); for (let x=70;x<270;x+=4) g.lineTo(x, 26+r*9+Math.sin(x*.09+r)*4); g.stroke(); } g.globalAlpha = 1; }
  if (sp.pat==='dots'){ g.fillStyle = sp.mark; for (let i=0;i<70;i++){ g.beginPath(); g.arc(70+R()*190, 25+R()*45, 1.5+R()*1.5, 0, 7); g.fill(); } }
  if (sp.pat==='spots'){ g.fillStyle = sp.mark; for (let i=0;i<40;i++){ g.beginPath(); g.arc(70+R()*200, 22+R()*40, 2+R()*3, 0, 7); g.fill(); } }
  if (sp.pat==='fins'){ g.fillStyle = sp.mark; for (let i=0;i<5;i++){ const x=205+i*9; g.beginPath(); g.moveTo(x,42-i*1.2); g.lineTo(x+5,32-i*1.5); g.lineTo(x+8,44-i); g.fill(); g.beginPath(); g.moveTo(x,90+i*1.2); g.lineTo(x+5,100+i*1.5); g.lineTo(x+8,88+i); g.fill(); } }
  g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(150,36,110,10,0,0,7); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 3; g.beginPath(); g.arc(40,68,44,-.85,.85); g.stroke();
  g.restore();
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.stroke(FP);
  g.fillStyle = sp.mark; g.globalAlpha = .85; g.beginPath(); g.moveTo(96,76); g.lineTo(128,98); g.lineTo(100,92); g.fill(); g.globalAlpha = 1;
  g.fillStyle = '#fff'; g.beginPath(); g.arc(38,58,9,0,7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(40,58,5,0,7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(41.5,56,1.6,0,7); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(10,70); g.lineTo(24,74); g.stroke();
  const [fl,h] = off();
  h.save(); h.clip(FP);
  const fg = h.createLinearGradient(0,10,0,122); fg.addColorStop(0,sp.flesh); fg.addColorStop(.5,sp.flesh); fg.addColorStop(1,sp.fat||sp.flesh);
  h.fillStyle = fg; h.fillRect(0,0,FL,FH);
  if (sp.fat){ h.strokeStyle = sp.fat; h.lineWidth = 2.5; for (let y=20;y<120;y+=11){ h.beginPath(); h.moveTo(0,y); h.lineTo(FL,y+6); h.stroke(); } }
  h.fillStyle = '#f7efe6'; h.fillRect(0,61,FL,7); h.fillStyle = 'rgba(0,0,0,.12)'; h.fillRect(0,0,FL,8);
  h.restore();
  return { sk, fl };
}
function makeScales(){
  const [c,g] = off();
  g.save(); g.clip(FP); g.beginPath(); g.rect(58,0,FL,FH); g.clip();
  g.fillStyle = 'rgba(214,222,232,.62)'; g.fillRect(0,0,FL,FH);
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.3;
  for (let y=4,r=0;y<FH;y+=8,r++) for (let x=58+(r&1)*6;x<300;x+=12){ g.beginPath(); g.arc(x,y,6,.15*Math.PI,.85*Math.PI); g.stroke(); }
  g.restore();
  return c;
}
const CELLS = []; for (let y=5;y<FH;y+=10) for (let x=62;x<298;x+=10) if (inFish(x,y)) CELLS.push([x,y]);

AA.games.fish = {
 name:'Fish Shop',
 start(st){
  this.st = st; this.S = Object.assign({money:0,knife:0,brush:0,own:[0],sp:0,sold:0}, load('aa-fish',{}));
  this.k = mkCanvas(st); const c = this.k.c;
  const bar = document.createElement('div'); bar.className = 'fbar'; bar.innerHTML = '<button data-f="shop">Shop and upgrades</button>'; st.appendChild(bar);
  this.panel = document.createElement('div'); this.panel.className = 'fshop'; this.panel.hidden = true; st.appendChild(this.panel);
  st.onclick = e => { const b = e.target.closest('[data-f]'); if (b && !b.disabled) this.act(b.dataset.f); };
  c.onpointerdown = e => { try{c.setPointerCapture(e.pointerId)}catch(_){} this.down = true; const p = this.pt(e); this.stroke = [p]; this.used = false; if (this.phase==='scale') this.scrape(p,p); };
  c.onpointermove = e => { if (!this.down) return; const p = this.pt(e), q = this.stroke[this.stroke.length-1]; this.stroke.push(p); this.trail.push({x:p.x,y:p.y,l:1}); if (this.phase==='scale') this.scrape(q,p); else if (this.phase==='cut' && !this.used) this.tryCut(false); };
  c.onpointerup = c.onpointercancel = () => { if (this.down && this.phase==='cut' && !this.used) this.tryCut(true); this.down = false; };
  this.trail = []; this.parts = []; this.texts = []; this.shown = this.S.money; this.t = 0;
  this.restart(); loop(this);
 },
 stop(){ cancelAnimationFrame(this.raf); this.k.ro.disconnect(); this.st.onclick = null; },
 restart(){ hideMsg(); this.panel.hidden = true; this.newFish(); },
 pt(e){ const r = this.k.c.getBoundingClientRect(); return { x:e.clientX-r.left, y:e.clientY-r.top }; },
 lay(){ const W = this.k.c.W, H = this.k.c.H, cy = H*.25, k = Math.min((W-28)/FL, (H*.4)/FH, 1.7), by = cy + (H-cy-64)/2 + 6;
  return { W, H, cy, k, X0: W/2-FL*k/2, Y0: by-FH*k/2 }; },
 newFish(){
  const S = this.S, sp = SPECIES[S.sp]; this.sp = sp; this.art = this.art && this.art.sp===sp ? this.art : { sp, ...makeArt(sp) };
  this.sc = makeScales(); this.scA = 1; this.cleared = new Set(); this.phase = 'scale';
  const n = sp.cuts; this.cuts = []; for (let i=0;i<n;i++) this.cuts.push({ x: 82 + (262-82)*i/(n-1), done:false, q:0 });
  this.off = new Array(n+1).fill(0); this.tgt = new Array(n+1).fill(0); this.slide = -1; this.sellT = 0; this.perf = 0; this.poison = false; this.price = 0;
  this.cust = { skin: SKIN[Math.random()*5|0], hair: HAIR[Math.random()*6|0], shirt: SHIRT[Math.random()*5|0], mood: 0, say: `${sp.n}, please!` };
  setHud(`$${S.money}`);
 },
 scrape(a,b){
  const L = this.lay(), r = 16 + this.S.brush*8, g = this.sc.getContext('2d');
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/6));
  g.globalCompositeOperation = 'destination-out';
  let hit = 0;
  for (let i=0;i<=steps;i++){
   const x = (a.x+(b.x-a.x)*i/steps - L.X0)/L.k, y = (a.y+(b.y-a.y)*i/steps - L.Y0)/L.k;
   if (x<0||x>FL||y<-10||y>FH+10) continue;
   g.beginPath(); g.arc(x,y,r,0,7); g.fill();
   CELLS.forEach((c,j) => { if (!this.cleared.has(j) && (c[0]-x)**2+(c[1]-y)**2 < r*r){ this.cleared.add(j); hit++; } });
  }
  g.globalCompositeOperation = 'source-over';
  if (hit){
   for (let i=0;i<Math.min(hit,6);i++) this.parts.push({ x:b.x, y:b.y, vx:(Math.random()-.5)*260, vy:-80-Math.random()*220, l:1, c: Math.random()<.5?'#e8eef5':'#b9c6d3', s:2+Math.random()*3 });
   if (this.t - (this.lastScr||0) > .04){ this.lastScr = this.t; tone(2400+Math.random()*1600,.025,'triangle',.018); }
  }
  if (this.cleared.size/CELLS.length > .9 && this.phase==='scale'){ this.phase = 'cut'; this.fadeSc = true; tone(880,.1,'triangle'); setTimeout(()=>tone(1320,.14,'triangle'),80); buzz(15); }
 },
 tryCut(final){
  const s = this.stroke; if (s.length < 2) return;
  const L = this.lay(), a = s[0], b = s[s.length-1], top = L.Y0+FH*L.k*.3, bot = L.Y0+FH*L.k*.75;
  const crossed = Math.min(a.y,b.y) < top && Math.max(a.y,b.y) > bot;
  if (!crossed){ if (final && Math.abs(b.y-a.y) > 40) this.whiff(); return; }
  if (Math.abs(b.x-a.x) > Math.abs(b.y-a.y)*.9) return;
  this.used = true;
  const my = L.Y0 + 65*L.k, t = (my-a.y)/(b.y-a.y), sx = a.x + (b.x-a.x)*t;
  let best = -1, bd = 1e9;
  this.cuts.forEach((c,j) => { if (c.done) return; const dx = Math.abs(sx - (L.X0 + (c.x + this.off[j])*L.k))/L.k; if (dx < bd){ bd = dx; best = j; } });
  if (best < 0) return;
  const tol = 9 + this.S.knife*4, c = this.cuts[best], px = L.X0 + (c.x+this.off[best])*L.k;
  if (bd > tol*2.6) return this.whiff();
  const sloppy = bd > tol;
  c.done = true; c.q = sloppy ? 0 : 1 - bd/tol;
  for (let i=0;i<this.off.length;i++){ let o = 0; this.cuts.forEach((q,j) => { if (q.done) o += i > j ? 7 : -7; }); this.tgt[i] = o; }
  for (let i=0;i<10;i++) this.parts.push({ x:px, y:L.Y0+FH*L.k*(.3+Math.random()*.4), vx:(Math.random()-.5)*200, vy:-60-Math.random()*200, l:1, c:this.sp.flesh, s:2+Math.random()*3 });
  tone(2600,.04,'square',.02); tone(170,.07,'square',.05); buzz(12);
  if (sloppy){ this.say('Sloppy', '#ff7a1a', px, L.Y0); if (this.sp.risky){ this.poison = true; this.say('Poison sac cut!', '#9b5cff', px, L.Y0-30); tone(120,.4,'sawtooth',.05); } }
  else if (bd <= Math.max(3, tol*.3)){ this.perf++; this.say('Perfect!', '#16a34a', px, L.Y0); tone(1046,.1,'triangle',.05); }
  else this.say('Nice', '#2f6bff', px, L.Y0);
  if (this.cuts.every(q => q.done)) setTimeout(() => this.sell(), 350);
 },
 whiff(){ this.used = true; tone(300,.05,'sine',.03); },
 say(t,col,x,y){ this.texts.push({ t, col, x, y, l:1 }); },
 sell(){
  const S = this.S, sp = this.sp, avg = this.cuts.reduce((s,c) => s + c.q, 0)/this.cuts.length;
  const price = this.poison ? 0 : Math.round(sp.price * (1 + S.knife*.15) * (.6 + .4*avg) * (1 + this.perf*.05));
  this.price = price; this.phase = 'sell'; S.money += price; S.sold++; save('aa-fish', S); setHud(`$${S.money}`);
  const L = this.lay();
  if (price){ this.cust.mood = 1; this.cust.say = this.perf === this.cuts.length ? `Flawless! +$${price}` : `Thanks! +$${price}`; fx.burst(L.W/2, L.Y0+FH*L.k/2, ['#ffc21a','#ffe07a','#fff'], 40, 320); coins(Math.ceil(price/15)); buzz(25); }
  else { this.cust.mood = -1; this.cust.say = 'I feel funny…'; tone(110,.5,'sawtooth',.05); buzz(80); }
  setTimeout(() => { if (this.phase === 'sell') this.newFish(); }, 1700);
 },
 act(f){
  const S = this.S;
  if (f === 'shop'){ this.panel.hidden = !this.panel.hidden; if (!this.panel.hidden) this.renderShop(); return; }
  if (f === 'close'){ this.panel.hidden = true; return; }
  const [kind, v] = f.split(':'); const i = +v;
  if (kind === 'sp'){ if (S.own.includes(i)){ S.sp = i; } else if (S.money >= SPECIES[i].cost){ S.money -= SPECIES[i].cost; S.own.push(i); S.sp = i; AA.chord(660); } else return; save('aa-fish', S); this.newFish(); }
  if (kind === 'knife' && S.knife < KNIFE.length-1 && S.money >= KNIFE[S.knife+1].cost){ S.money -= KNIFE[S.knife+1].cost; S.knife++; AA.chord(587); save('aa-fish', S); }
  if (kind === 'brush' && S.brush < BRUSH.length-1 && S.money >= BRUSH[S.brush+1].cost){ S.money -= BRUSH[S.brush+1].cost; S.brush++; AA.chord(587); save('aa-fish', S); }
  setHud(`$${S.money}`); this.renderShop();
 },
 renderShop(){
  const S = this.S, nk = KNIFE[S.knife+1], nb = BRUSH[S.brush+1];
  const row = (title, sub, btn, f, dis) => `<div class="frow"><div><b>${title}</b><small>${sub}</small></div><button data-f="${f}"${dis?' disabled':''}>${btn}</button></div>`;
  this.panel.innerHTML = `<div class="fhead"><b>Shop</b><span>$${S.money}</span><button data-f="close" aria-label="Close shop">Done</button></div>
   <h4>Tools</h4>
   ${nk ? row(`Knife: ${KNIFE[S.knife].n}`, `Upgrade to ${nk.n}: wider sweet spot, +15% price`, `$${nk.cost}`, 'knife:1', S.money < nk.cost) : row(`Knife: ${KNIFE[S.knife].n}`, 'Maxed out', 'Max', 'x', true)}
   ${nb ? row(`Scaler: ${BRUSH[S.brush].n}`, `Upgrade to ${nb.n}: scrape faster`, `$${nb.cost}`, 'brush:1', S.money < nb.cost) : row(`Scaler: ${BRUSH[S.brush].n}`, 'Maxed out', 'Max', 'x', true)}
   <h4>Fish</h4>
   ${SPECIES.map((sp,i) => { const own = S.own.includes(i); return row(sp.n, `Sells for about $${sp.price}${sp.risky ? ', one sloppy cut ruins it' : ''}`, own ? (S.sp === i ? 'Cutting' : 'Use') : `$${sp.cost}`, 'sp:'+i, own ? S.sp === i : S.money < sp.cost); }).join('')}
   <p class="fnote">${S.sold} fish sold so far.</p>`;
 },
 upd(dt){
  this.t += dt; const S = this.S;
  this.shown += (S.money - this.shown) * Math.min(1, dt*6); if (Math.abs(S.money - this.shown) < .5) this.shown = S.money;
  if (this.slide < 0) this.slide = Math.min(0, this.slide + dt*3.2);
  if (this.fadeSc){ this.scA -= dt*3; if (this.scA <= 0){ this.scA = 0; this.fadeSc = false; } }
  for (let i=0;i<this.off.length;i++) this.off[i] += ((this.tgt[i]||0) - this.off[i]) * Math.min(1, dt*12);
  if (this.phase === 'sell') this.sellT = Math.min(1, this.sellT + dt*1.1);
  for (const p of this.parts){ p.vy += 600*dt; p.x += p.vx*dt; p.y += p.vy*dt; p.l -= dt*1.4; }
  this.parts = this.parts.filter(p => p.l > 0);
  this.trail.forEach(p => p.l -= dt*5); this.trail = this.trail.filter(p => p.l > 0);
  this.texts.forEach(p => p.l -= dt*1.1); this.texts = this.texts.filter(p => p.l > 0);
 },
 draw(){
  const g = this.k.x, L = this.lay(), { W, H, cy, k } = L; if (!W) return;
  g.fillStyle = '#bfe8ec'; g.fillRect(0,0,W,cy);
  g.strokeStyle = '#a7d9de'; g.lineWidth = 2; for (let x=0;x<W;x+=34){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,cy); g.stroke(); } for (let y=0;y<cy;y+=34){ g.beginPath(); g.moveTo(0,y); g.lineTo(W,y); g.stroke(); }
  this.drawCust(g, W*.74, cy, Math.min(1.2, cy/110));
  g.fillStyle = '#8a5530'; g.fillRect(0,cy,W,H-cy); g.fillStyle = '#b5743f'; g.fillRect(0,cy,W,14);
  const bx = 10, bw = W-20, byy = cy+24, bh = H-cy-90;
  g.fillStyle = '#6e3f1f'; g.beginPath(); g.roundRect(bx, byy+6, bw, bh, 22); g.fill();
  g.fillStyle = '#ecc996'; g.beginPath(); g.roundRect(bx, byy, bw, bh, 22); g.fill();
  g.strokeStyle = '#d9ae73'; g.lineWidth = 2; for (let i=1;i<7;i++){ const y = byy + bh*i/7; g.beginPath(); g.moveTo(bx+18,y); g.bezierCurveTo(W*.35,y-6,W*.65,y+6,bx+bw-18,y); g.stroke(); }
  // money
  g.fillStyle = '#ffc21a'; g.beginPath(); g.arc(30,30,14,0,7); g.fill(); g.fillStyle = '#c98a00'; g.font = '16px "Lilita One",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$',30,31);
  g.fillStyle = '#1b1236'; g.textAlign = 'left'; g.font = '28px "Lilita One",sans-serif'; g.fillText(Math.round(this.shown).toLocaleString(), 52, 31);
  g.font = '800 13px Nunito,sans-serif'; g.fillStyle = '#1b1236aa'; g.fillText(`${this.sp.n} · ${KNIFE[this.S.knife].n}`, 16, 58);
  // fish
  const sl = this.slide*W, st = this.sellT, ease = st*st;
  const X0 = L.X0 + sl + ease*W*.15, Y0 = L.Y0 - ease*(L.Y0 - cy + FH*k*.5);
  g.save(); g.globalAlpha = 1 - ease;
  const bnd = [0, ...this.cuts.map(c => c.x), FL], A = this.art;
  g.fillStyle = 'rgba(60,30,10,.22)'; g.beginPath(); g.ellipse(X0+FL*k/2, Y0+FH*k*.92, FL*k*.45, 9*k, 0, 0, 7); g.fill();
  for (let i=0;i<bnd.length-1;i++){
   const a = bnd[i], b = bnd[i+1], dx = X0 + (a + this.off[i])*k, dw = (b-a)*k;
   g.drawImage(A.sk, a*Z, 0, (b-a)*Z, FH*Z, dx, Y0, dw, FH*k);
   if (i > 0 && this.cuts[i-1].done) g.drawImage(A.fl, a*Z, 0, 6*Z, FH*Z, dx, Y0, 6*k, FH*k);
   if (i < bnd.length-2 && this.cuts[i].done) g.drawImage(A.fl, (b-6)*Z, 0, 6*Z, FH*Z, dx+dw-6*k, Y0, 6*k, FH*k);
  }
  if (this.scA > 0){ g.globalAlpha = this.scA*(1-ease); g.drawImage(this.sc, 0, 0, FL*Z, FH*Z, X0, Y0, FL*k, FH*k); g.globalAlpha = 1-ease; }
  if (this.phase === 'cut') this.cuts.forEach((c,j) => { if (c.done) return; const x = X0 + (c.x + this.off[j])*k, y0 = Y0 + 2*k, y1 = Y0 + FH*k - 2*k;
   g.setLineDash([7,6]); g.lineDashOffset = -this.t*20; g.lineWidth = 5; g.strokeStyle = 'rgba(27,18,54,.35)'; g.beginPath(); g.moveTo(x,y0); g.lineTo(x,y1); g.stroke(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); g.setLineDash([]);
   g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x-7,y0-14); g.lineTo(x+7,y0-14); g.lineTo(x,y0-4); g.fill(); });
  g.restore();
  // trail, particles, texts
  if (this.trail.length > 1){ g.lineCap = 'round'; for (let i=1;i<this.trail.length;i++){ const p = this.trail[i], q = this.trail[i-1]; g.strokeStyle = this.phase==='cut' ? `rgba(255,255,255,${p.l})` : `rgba(200,220,235,${p.l*.6})`; g.lineWidth = (this.phase==='cut' ? 6 : 10)*p.l; g.beginPath(); g.moveTo(q.x,q.y); g.lineTo(p.x,p.y); g.stroke(); } }
  for (const p of this.parts){ g.globalAlpha = Math.max(0,p.l); g.fillStyle = p.c; g.beginPath(); g.arc(p.x,p.y,p.s,0,7); g.fill(); } g.globalAlpha = 1;
  for (const t of this.texts){ g.globalAlpha = Math.min(1,t.l*2); g.font = '24px "Lilita One",sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#fff'; const y = t.y - 12 - (1-t.l)*40; g.strokeText(t.t,t.x,y); g.fillStyle = t.col; g.fillText(t.t,t.x,y); } g.globalAlpha = 1;
  // prompt
  const py = byy + bh - 26; g.textAlign = 'center'; g.font = '800 15px Nunito,sans-serif'; g.fillStyle = '#6e3f1f';
  if (this.phase === 'scale'){ const pr = this.cleared.size/CELLS.length/.9, w = Math.min(220, W*.55); g.fillText('Scrub back and forth to scrape the scales', W/2, py-18); g.fillStyle = '#d9ae73'; g.beginPath(); g.roundRect(W/2-w/2, py-4, w, 10, 5); g.fill(); g.fillStyle = '#2f6bff'; g.beginPath(); g.roundRect(W/2-w/2, py-4, w*Math.min(1,pr), 10, 5); g.fill(); }
  else if (this.phase === 'cut') g.fillText(this.sp.risky ? 'Careful: one sloppy cut poisons it' : 'Swipe straight down along each dotted line', W/2, py);
 },
 drawCust(g,x,base,s){
  const c = this.cust, bob = Math.sin(this.t*3)*2*s, happy = c.mood > 0, sick = c.mood < 0;
  g.fillStyle = c.shirt; g.beginPath(); g.roundRect(x-30*s, base-44*s+bob, 60*s, 50*s, 20*s); g.fill();
  g.fillStyle = sick ? '#b6d98f' : c.skin; g.beginPath(); g.arc(x, base-66*s+bob, 23*s, 0, 7); g.fill();
  g.fillStyle = c.hair; g.beginPath(); g.arc(x, base-72*s+bob, 23*s, Math.PI, 0); g.fill();
  g.fillStyle = '#1b1236'; g.beginPath(); g.arc(x-8*s, base-64*s+bob, 2.6*s, 0, 7); g.arc(x+8*s, base-64*s+bob, 2.6*s, 0, 7); g.fill();
  g.strokeStyle = '#1b1236'; g.lineWidth = 2.4*s; g.beginPath(); if (happy) g.arc(x, base-58*s+bob, 7*s, .15*Math.PI, .85*Math.PI); else if (sick) { g.moveTo(x-7*s, base-52*s+bob); g.lineTo(x+7*s, base-55*s+bob); } else { g.moveTo(x-5*s, base-55*s+bob); g.lineTo(x+5*s, base-55*s+bob); } g.stroke();
  g.font = `800 ${Math.max(12,14*s)|0}px Nunito,sans-serif`; const tw = g.measureText(c.say).width + 22, bx = Math.max(8, x - 36*s - tw), by = base - 100*s;
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(bx, by, tw, 30*s, 12); g.fill(); g.beginPath(); g.moveTo(bx+tw-12, by+30*s-4); g.lineTo(bx+tw+8, by+34*s); g.lineTo(bx+tw-26, by+30*s-4); g.fill();
  g.fillStyle = happy ? '#16a34a' : sick ? '#9b5cff' : '#1b1236'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(c.say, bx+11, by+15*s);
 }
};
}
