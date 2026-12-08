/* Crowd Runner: steer through math gates, grab coins, dodge saws and spikes, clash with red crowds, then beat the boss:
   tap to hit it and drag out of the red zone before each slam lands.
   Stars compare the crowd you bring to the boss with the best possible route (par). Coins buy upgrades between runs. */
{
const { tone, chord, buzz, showMsg, hideMsg, setHud, mkCanvas, loop, fx, fxc, CONF, rng, load, save } = AA;
const ap = (op,c) => op.k==='+'?c+op.v:op.k==='-'?Math.max(0,c-op.v):op.k==='x'?c*op.v:Math.ceil(c/op.v);
const good = op => op.k==='+'||op.k==='x';
const opLabel = op => ({'+':'+','-':'−','x':'×','÷':'÷'})[op.k]+op.v;
const MAXD = 140, SP = 7.5, COIN = 5;
const UP = [{n:'Start crowd',cost:l=>Math.round(60*1.55**l/10)*10},{n:'Income',cost:l=>Math.round(90*1.65**l/10)*10}];
const starsOf = (n,par) => n>=par?3:n>=par*.65?2:1;
const starTxt = k => '★'.repeat(k)+'☆'.repeat(3-k);
function dude(g,x,y,s,col,hd){g.fillStyle=col;g.beginPath();g.ellipse(x,y-5*s,4.6*s,5.6*s,0,0,7);g.fill();g.fillStyle=hd;g.beginPath();g.arc(x,y-12.8*s,3.7*s,0,7);g.fill()}
function pill(g,x,y,t,bg,s=1){g.font=`${Math.max(10,18*s)|0}px "Lilita One",sans-serif`;const w=g.measureText(t).width+18*s,h=26*s;g.fillStyle=bg;g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,h/2);g.fill();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y+1)}
function form(m){const a=[];for(let i=0;i<m;i++){const r=Math.sqrt(i+.5)*SP,t=i*2.39996;a.push([r*Math.cos(t),r*Math.sin(t)*.55])}return a.sort((p,q)=>p[1]-q[1])}

AA.games.run = {
 name:'Crowd Runner', lvl:load('aa-run',1), RH:200, btns:[],
 sv:Object.assign({coins:0,up:[0,0],stars:{}},load('aa-run-x',{})),
 get crowd0(){return 5+4*this.sv.up[0]}, get inc(){return 1+.25*this.sv.up[1]}, get speed(){return 11+Math.min(this.lvl-1,12)*.4},
 keep(){save('aa-run-x',this.sv)},
 buy(i){const c=UP[i].cost(this.sv.up[i]);if(this.sv.coins<c){tone(150,.12,'sawtooth',.04);buzz(20);this.float('Need '+c,'#ff3d7f');return false}
  this.sv.coins-=c;this.sv.up[i]++;this.keep();AA.coins(4);buzz(10);if(i===0){this.n=this.crowd0;this.syncD()}this.float(i?'Income x'+this.inc:'+4 runners','#16a34a');this.hud();this.par=this.calcPar(this.crowd0);return true},
 hud(){const b=this.sv.stars[this.lvl];setHud(`Level ${this.lvl}${b?' '+starTxt(b):''}`)},
 start(st){this.k=mkCanvas(st);const c=this.k.c;
  c.onpointerdown=e=>{if(this.state==='ready'){const r=c.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,b=this.btns.find(b=>mx>b.x&&mx<b.x+b.w&&my>b.y&&my<b.y+b.h);if(b){this.buy(b.i);return}}
  try{c.setPointerCapture(e.pointerId)}catch(_){}this.px=e.clientX;this.drag=true;if(this.state==='ready'){this.state='run';this.n0=this.n}else if(this.state==='boss')this.hit()};
  c.onpointermove=e=>{if(!this.drag)return;this.x+=(e.clientX-this.px)/this.RH*1.2;this.px=e.clientX};
  c.onpointerup=c.onpointercancel=()=>this.drag=false;this.restart();loop(this)},
 stop(){cancelAnimationFrame(this.raf);this.k.ro.disconnect()},
 gen(){const L=this.lvl,Rn=rng(L*7919+3),Rc=rng(L*131+7);let c=5,z=16;const o=[],rows=6+Math.min(L,8);
  const mg=()=>Rn()<.35&&c<150?{k:'x',v:Rn()<.85?2:3}:{k:'+',v:5+Math.floor(Rn()*(8+c*.35))};
  const mb=()=>Rn()<.4&&c>12?{k:'÷',v:2}:{k:'-',v:3+Math.floor(Rn()*(4+c*.3))};
  for(let i=0;i<rows;i++){if(i&&Rc()<.75){const cx=(Rc()-.5)*1.4;for(let j=0;j<3;j++)o.push({t:'coin',z:z-15+j*1.4,x:cx})}const ops=[mg(),Rn()<.6?mb():mg()];if(Rn()<.5)ops.reverse();o.push({t:'g',z,ops});c=Math.max(ap(ops[0],c),ap(ops[1],c));
   if(i>0&&i<rows-1){const r=Rn();
    if(L>=2&&r<.42){if(Rn()<.55)o.push({t:'saw',z:z+8.5,x0:(Rn()-.5)*.5,amp:.55,sp:1.5+Rn()*1.5,ph:Rn()*6});else{const k=Rn()*3|0;o.push({t:'spk',z:z+8.5,x0:[-1,.08,-.42][k],x1:[-.08,1,.42][k]})}c=Math.round(c*.9)}
    else if(r<.85){const n=Math.max(2,Math.round(c*(.25+Rn()*.25)));o.push({t:'e',z:z+8.5,x:(Rn()-.5)*.8,n});c-=n}}
   z+=17}
  this.fin=z;const big=L%5===0,hp=Math.max(40,Math.round(c*(big?5:4)));o.push({t:'boss',z:z+14,hp,hp0:hp,big,arm:.3,ph:'idle',timer:0,auto:0,hurt:0,dead:null,zx:0,zw:big?.5:.42,
   wind:Math.max(.55,.85-L*.015),rest:Math.max(.45,1.15-L*.025)});this.objs=o.sort((a,b)=>a.z-b.z)},
 /* fewest runners a hazard must cost a crowd of n on a phone-width track (saws: averaged over the blade's sweep) */
 hazLoss(o,n){const m=Math.min(n,MAXD),RH=172,f=form(m).map(p=>p[0]/RH),mx=Math.max(0,1-Math.sqrt(m)*SP/RH*.95);
  const hits=(x,sx)=>f.filter(ox=>o.t==='saw'?Math.abs(x+ox-sx)<.17:(x+ox>o.x0&&x+ox<o.x1)).length;let best=m;
  for(let x=-mx;x<=mx+1e-9;x+=Math.max(.01,mx/40)){let h=0;if(o.t==='saw'){for(let k=0;k<=8;k++)h+=hits(x,o.x0+o.amp*Math.sin(k/9*Math.PI*2))/9}else h=hits(x,0);best=Math.min(best,h)}
  return best?Math.min(n,Math.max(1,Math.round(best*n/m))):0},
 /* par: the crowd a strong run brings to the boss (best gate every time, every enemy fought, hazards cost hazLoss) */
 calcPar(n){for(const o of this.objs){if(o.t==='g')n=Math.min(9999,Math.max(ap(o.ops[0],n),ap(o.ops[1],n)));else if(o.t==='saw'||o.t==='spk')n-=this.hazLoss(o,n);else if(o.t==='e')n-=o.n}return Math.max(1,n)},
 restart(){this.rid=(this.rid||0)+1;this.gen();this.z=0;this.x=0;this.n=this.n0=this.crowd0;this.par=this.calcPar(this.n);this.got=0;this.atBoss=0;this.dudes=[];this.pops=[];this.texts=[];this.hits=[];this.fightT=0;this.t=0;this.shake=0;this.boss=null;this.syncD(true);this.state='ready';hideMsg();this.hud()},
 syncD(quiet){const m=Math.min(this.n,MAXD),D=this.dudes;while(D.length<m)D.push({ox:(Math.random()-.5)*6,oy:(Math.random()-.5)*4});while(D.length>m){const d=D.pop();if(!quiet)this.pops.push({x:d.ox,y:d.oy,l:1,c:'#2f6bff'})}},
 float(t,col){this.texts.push({t,col,l:1})},
 sawX(o){return o.x0+o.amp*Math.sin(this.t*o.sp+o.ph)},
 hazard(o){const D=this.dudes,hit=[],sx=o.t==='saw'?this.sawX(o):0;
  D.forEach((d,i)=>{const xn=this.x+d.ox/this.RH;if(o.t==='saw'?Math.abs(xn-sx)<.17:(xn>o.x0&&xn<o.x1))hit.push(i)});
  if(!hit.length){this.float('Dodged!','#16a34a');tone(990,.08,'triangle');return}
  const kills=Math.min(this.n,Math.max(1,Math.round(hit.length*this.n/D.length)));
  for(let j=hit.length-1;j>=0;j--){const d=D[hit[j]];this.pops.push({x:d.ox,y:d.oy,l:1,c:'#ff3d7f'});D.splice(hit[j],1)}
  this.n-=kills;this.syncD(true);this.float('−'+kills,'#ff3d7f');tone(110,.18,'sawtooth',.05);buzz(30);this.shake=.6;if(this.n<=0)this.lose()},
 clash(f){const q=Math.min(this.n,f.n),D=this.dudes;f.n-=q;this.n-=q;
  for(let i=0;i<Math.min(q,40);i++){const d=D[D.length-1-(i%Math.max(1,D.length))]||{ox:0,oy:0};this.pops.push({x:d.ox,y:d.oy-8,l:1,c:i&1?'#ff3d7f':'#2f6bff'})}
  this.syncD(true);this.float('−'+q,'#ff3d7f');this.shake=.5;tone(160,.12,'square',.05);setTimeout(()=>tone(240,.08,'square',.04),60);buzz(25);
  if(this.n<=0){this.lostTo='crowd';this.lose()}else f.done=true},
 hit(){const o=this.boss;if(!o||o.hp<=0)return;const d=Math.max(1,Math.ceil(this.n/8));this.dmg(d);o.hurt=1;
  this.hits.push({x:(Math.random()-.5)*70,y:-80-Math.random()*90,t:'−'+d,l:1});tone(260+Math.random()*220,.05,'square',.04);buzz(6)},
 dmg(d){const o=this.boss;o.hp=Math.max(0,o.hp-d);if(o.hp<=0&&o.dead==null)this.bossDown()},
 /* the slam crushes 60% of the runners standing in the red zone; step out of it during the wind-up */
 slam(){const o=this.boss,D=this.dudes,hit=[];D.forEach((d,i)=>{if(Math.abs(this.x+d.ox/this.RH-o.zx)<o.zw)hit.push(i)});
  if(!hit.length){this.float('Dodged!','#16a34a');tone(990,.08,'triangle');this.shake=.4;return}
  const k=Math.min(this.n,Math.max(1,Math.round(hit.length*this.n/D.length*.6)));hit.length=Math.min(hit.length,Math.ceil(hit.length*.6));
  for(let j=hit.length-1;j>=0;j--){const d=D[hit[j]];this.pops.push({x:d.ox,y:d.oy,l:1,c:'#2f6bff'});D.splice(hit[j],1)}
  this.n-=k;this.syncD(true);this.shake=1;this.float('−'+k,'#ff3d7f');tone(80,.35,'sawtooth',.09);buzz(70);if(this.n<=0)this.lose()},
 bossDown(){this.state='over';this.boss.dead=0;chord(392);setTimeout(()=>chord(523),250);buzz(60);fx.burst(fxc.clientWidth/2,fxc.clientHeight*.3,CONF,110,460);save('aa-run',this.lvl+1);
  const k=starsOf(this.atBoss,this.par),S=this.sv,best=S.stars[this.lvl]||0,earn=Math.round((this.got+this.n)*this.inc*[1,1,1.5,2][k]);
  if(k>best)S.stars[this.lvl]=k;S.coins+=earn;this.keep();this.hud();this.earned=earn;this.stars=k;setTimeout(()=>AA.coins(8),500);
  const tip=k<3?` Best route brings ${this.par}.`:' Perfect route!';
  const rid=this.rid,big=this.boss.big;setTimeout(()=>rid===this.rid&&showMsg(`${starTxt(k)}  ${big?'Mega boss down!':'Boss down!'}`,`You reached the boss with ${this.atBoss}.${tip} ${this.n} survived, +${earn} coins.`,'Next level',()=>{this.lvl++;this.restart()}),1500)},
 upd(dt){this.t+=dt;this.shake=Math.max(0,this.shake-dt*2.5);const D=this.dudes,k=Math.min(1,dt*8);
  for(let i=0;i<D.length;i++){const r=Math.sqrt(i+.5)*SP,a=i*2.39996;D[i].ox+=(r*Math.cos(a)-D[i].ox)*k;D[i].oy+=(r*Math.sin(a)*.55-D[i].oy)*k}
  this.pops=this.pops.filter(p=>(p.l-=dt*2.5)>0);this.texts=this.texts.filter(p=>(p.l-=dt*.9)>0);this.hits=this.hits.filter(p=>(p.l-=dt*1.6)>0);
  const Rc=Math.sqrt(Math.min(this.n,MAXD))*SP,mx=Math.max(0,1-Rc/this.RH*.95);this.x=Math.max(-mx,Math.min(mx,this.x));
  const B=this.boss;if(B){B.hurt=Math.max(0,B.hurt-dt*6);if(B.dead!=null)B.dead+=dt}
  if(this.state==='run'){this.z+=dt*this.speed;
   for(const o of this.objs){if(o.done)continue;
    if(o.t==='e'&&o.z-this.z<14)o.x+=(this.x-o.x)*Math.min(1,dt*2.5);
    if(o.t==='g'&&this.z>=o.z){o.done=true;const s=this.x<0?0:1;o.pick=s;const op=o.ops[s];this.n=Math.min(9999,ap(op,this.n));this.float(opLabel(op),good(op)?'#2f6bff':'#ff3d7f');if(good(op)){tone(520,.08,'triangle');setTimeout(()=>tone(780,.12,'triangle'),70)}else tone(200,.15,'sawtooth',.04);buzz(15);this.syncD();if(this.n<=0)return this.lose()}
    if((o.t==='saw'||o.t==='spk')&&this.z>=o.z){o.done=true;this.hazard(o);if(this.state!=='run')return}
    if(o.t==='e'&&this.z>=o.z-2.2){this.clash(o);if(this.state!=='run')return;continue}
    if(o.t==='coin'&&this.z>=o.z){o.done=true;const Rc=Math.sqrt(Math.min(this.n,MAXD))*SP/this.RH+.1;if(Math.abs(this.x-o.x)<Rc){this.got+=COIN;tone(1500,.05,'square',.02)}else o.miss=true;continue}
    if(o.t==='boss'&&this.z>=o.z-6){this.atBoss=this.n;this.state='boss';this.boss=o;setHud('Tap to hit, drag to dodge');tone(110,.5,'sawtooth',.06);break}}}
  else if(this.state==='boss'){const o=this.boss;o.auto+=dt;while(o.auto>.25&&o.hp>0){o.auto-=.25;this.dmg(Math.ceil(this.n/25))}if(this.state!=='boss')return;
   o.timer-=dt;if(o.ph==='idle'&&o.timer<=0){o.ph='wind';o.timer=o.wind;const m=1-o.zw*.6;o.zx=Math.max(-m,Math.min(m,this.x))}
   if(o.ph==='wind'&&o.timer<=0){o.ph='slam';o.slamT=.3;this.slam();o.timer=o.rest*(o.hp/o.hp0<.4?.7:1)}
   if(o.ph==='slam'&&(o.slamT-=dt)<=0)o.ph='idle'}
  if(B){const tgt=B.ph==='wind'?-2.2:B.ph==='slam'?1.25:.25+Math.sin(this.t*3)*.12;B.arm+=(tgt-B.arm)*Math.min(1,dt*(B.ph==='slam'?28:B.ph==='wind'?9:5))}},
 lose(){this.state='over';buzz(80);tone(150,.4,'sawtooth',.05);const why=this.boss?'The boss crushed your crowd. Drag out of the red zone before each slam, and keep tapping.':this.lostTo==='crowd'?'Their crowd was bigger. Pick bigger gates before the clash.':'Pick bigger gates and dodge the saws.';this.lostTo=null;
  const rid=this.rid;setTimeout(()=>rid===this.rid&&showMsg('Wiped out',why+(this.sv.coins>=Math.min(UP[0].cost(this.sv.up[0]),UP[1].cost(this.sv.up[1]))?' You can afford an upgrade.':''),'Try again',()=>this.restart()),500)},
 draw(){const g=this.k.x,c=this.k.c,W=c.W,H=c.H;if(!W)return;const hy=H*.17,by=H*.8,K=9,RH=Math.min(W*.44,240);this.RH=RH;const cx=W/2,z=this.z;
  const P=(xn,d)=>{const s=K/(K+d);return[cx+xn*RH*s,hy+(by-hy)*s,s]};
  g.save();if(this.shake)g.translate((Math.random()-.5)*this.shake*12,(Math.random()-.5)*this.shake*12);
  let gr=g.createLinearGradient(0,0,0,hy);gr.addColorStop(0,'#6fd0ff');gr.addColorStop(1,'#d8f4ff');g.fillStyle=gr;g.fillRect(-20,-20,W+40,hy+21);g.fillStyle='#ffcf3d';g.fillRect(-20,hy,W+40,H-hy+20);
  const quad=(x1,x2,d0,d1,col)=>{const a=P(x1,d0),b=P(x2,d0),e=P(x2,d1),f=P(x1,d1);g.fillStyle=col;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(e[0],e[1]);g.lineTo(f[0],f[1]);g.fill()};
  const st0=Math.floor((z-5)/3);for(let k=st0;k*3<z+220;k++){const d0=Math.max(-5,k*3-z),d1=k*3+3-z;if(d1<=-5)continue;quad(-1.1,1.1,d0,d1,k&1?'#ff3d7f':'#fff');quad(-1,1,d0,d1,k&1?'#efeaff':'#e3dcfb')}
  const fd=this.fin-z;if(fd>-5&&fd<220)for(let r=0;r<2;r++)for(let i=0;i<8;i++)quad(-1+i*.25,-1+(i+1)*.25,fd+r*.7,fd+r*.7+.7,(i+r)&1?'#1b1236':'#fff');
  const B=this.boss||this.objs[this.objs.length-1];if((B.ph==='wind'||B.ph==='slam')&&this.state==='boss'){const a=B.ph==='slam'?.6:.3+.2*Math.abs(Math.sin(this.t*(12+20*(1-B.timer/B.wind))));quad(Math.max(-1,B.zx-B.zw),Math.min(1,B.zx+B.zw),-2,B.z-z-1,`rgba(255,40,80,${a})`)}
  const L=[[0,null]];for(const o of this.objs){const d=o.z-z;if(d<-4.5||d>220)continue;if((o.t==='e'||o.t==='coin')&&o.done)continue;L.push([d,o])}L.sort((a,b)=>b[0]-a[0]);
  for(const[d,o]of L){if(!o)this.drawCrowd(g,P);else if(o.t==='g')this.drawGate(g,P,o,d);else if(o.t==='e')this.drawFoe(g,P,o,d);else if(o.t==='coin')this.drawCoin(g,P,o,d);else if(o.t==='saw')this.drawSaw(g,P,o,d);else if(o.t==='spk')this.drawSpk(g,P,o,d,quad);else this.drawBoss(g,P,o,d)}
  g.restore();
  const bd=B.z-z;if(bd<70&&B.dead==null){const bw=Math.min(W*.7,340),bx=(W-bw)/2,byy=14;g.fillStyle='#1b1236cc';g.beginPath();g.roundRect(bx-8,byy-6,bw+16,34,10);g.fill();g.fillStyle='#3a2f5e';g.fillRect(bx+52,byy+4,bw-60,14);g.fillStyle='#ff3d7f';g.fillRect(bx+52,byy+4,(bw-60)*B.hp/B.hp0,14);g.fillStyle='#fff';g.font='16px "Lilita One",sans-serif';g.textAlign='left';g.textBaseline='middle';g.fillText(B.big?'MEGA':'BOSS',bx,byy+11)}
  this.btns=[];if(this.state==='ready'){pill(g,cx,H*.42,'Hold and drag to run','#1b1236cc',1.15);const hx=cx+Math.sin(this.t*3)*40;g.fillStyle='#ffffffdd';g.beginPath();g.arc(hx,H*.42+40,11,0,7);g.fill();
   pill(g,cx,H*.29,`Speed ${this.speed.toFixed(1)}  ·  3★: reach the boss with ${this.par}`,'#2f6bffdd',.8);
   const bw=Math.min(170,(W-36)/2),bh=58,y0=H*.56;UP.forEach((u,i)=>{const bx=i?cx+6:cx-6-bw,c0=u.cost(this.sv.up[i]),ok=this.sv.coins>=c0;this.btns.push({x:bx,y:y0,w:bw,h:bh,i});
    g.fillStyle=ok?'#16a34a':'#1b1236aa';g.beginPath();g.roundRect(bx,y0,bw,bh,14);g.fill();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
    g.font='16px "Lilita One",sans-serif';g.fillText(i?`Coins x${+(this.inc+.25).toFixed(2)}`:`Start with ${this.crowd0+4}`,bx+bw/2,y0+20);g.font='13px "Lilita One",sans-serif';g.fillText(`Upgrade: ${c0} coins`,bx+bw/2,y0+41)});
   pill(g,cx,y0-22,`You have ${this.sv.coins} coins`,'#1b1236cc',.85)}
  if(this.state==='run'||this.state==='boss'){g.font='16px "Lilita One",sans-serif';const t=`coins +${this.got}`,w=g.measureText(t).width+20;g.fillStyle='#1b1236aa';g.beginPath();g.roundRect(10,52,w,28,14);g.fill();g.fillStyle='#ffc21a';g.textAlign='left';g.textBaseline='middle';g.fillText(t,20,67)}
  if(this.state==='boss'){const s=1+Math.sin(this.t*12)*.06;pill(g,cx,H*.93,B.ph==='wind'?'MOVE! Get out of the red':'TAP to hit · DRAG to dodge',B.ph==='wind'?'#ff3d7f':'#1b1236cc',(B.ph==='wind'?1.15:1)*s)}},
 drawGate(g,P,o,d){const[xl,y,s]=P(-1,d),[xm]=P(0,d),[xr]=P(1,d),h=82*s,gp=4*s;
  o.ops.forEach((op,i)=>{const x0=i?xm+gp:xl,x1=i?xr:xm-gp,gd=good(op);g.globalAlpha=o.done?(o.pick===i?.45:.18):1;
   g.fillStyle=gd?'#2f6bff99':'#ff3d7f99';g.fillRect(x0,y-h,x1-x0,h);g.fillStyle=gd?'#2f6bff':'#ff3d7f';g.fillRect(x0,y-h,x1-x0,7*s);g.fillRect(x0,y-h,4*s,h);g.fillRect(x1-4*s,y-h,4*s,h);
   g.font=`${Math.max(9,32*s)|0}px "Lilita One",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=5*s;g.strokeStyle='#1b123655';g.strokeText(opLabel(op),(x0+x1)/2,y-h/2);g.fillStyle='#fff';g.fillText(opLabel(op),(x0+x1)/2,y-h/2)});g.globalAlpha=1},
 drawFoe(g,P,o,d){const[x,y,s]=P(o.x,d);const f=form(Math.min(o.n,MAXD));for(const[a,b]of f)dude(g,x+a*s,y+b*s,s,'#ff3d7f','#ff7aa6');const Rr=Math.sqrt(f.length)*SP*.55*s;pill(g,x,y-Rr-24*s,String(o.n),'#ff3d7f',Math.max(.5,s))},
 drawCoin(g,P,o,d){const[x,y,s]=P(o.x,d),r=Math.max(2,11*s),w=Math.abs(Math.cos(this.t*4+o.z));g.fillStyle='#b8860b';g.beginPath();g.ellipse(x,y-r*1.6,r*w+1,r,0,0,7);g.fill();g.fillStyle='#ffc21a';g.beginPath();g.ellipse(x,y-r*1.6,(r*w+1)*.78,r*.78,0,0,7);g.fill()},
 drawSaw(g,P,o,d){const[xl,y,s]=P(-1,d),[xr]=P(1,d),[x]=P(this.sawX(o),d),r=.17*this.RH*s;g.strokeStyle='#4b4466';g.lineWidth=6*s;g.beginPath();g.moveTo(xl,y);g.lineTo(xr,y);g.stroke();
  g.save();g.translate(x,y-r*.9);g.rotate(this.t*9);g.fillStyle='#cfd3de';g.beginPath();for(let i=0;i<28;i++){const a=i/28*Math.PI*2,rr=i&1?r*.82:r;g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}g.closePath();g.fill();g.strokeStyle='#6b7183';g.lineWidth=2*s;g.stroke();
  g.fillStyle='#ff3d7f';g.beginPath();g.arc(0,0,r*.28,0,7);g.fill();g.fillStyle='#6b7183';g.fillRect(-r*.6,-1.5*s,r*1.2,3*s);g.restore()},
 drawSpk(g,P,o,d,quad){quad(o.x0,o.x1,d,d+1.4,'#3b3355');const n=Math.max(2,Math.round((o.x1-o.x0)/.09));for(let row=0;row<2;row++){const dd=d+.35+row*.7;for(let i=0;i<n;i++){const xn=o.x0+(i+.5+row*.25)*(o.x1-o.x0)/n;if(xn>o.x1)continue;const[x,y,s]=P(xn,dd);g.fillStyle=row?'#b9bdca':'#e4e7ef';g.beginPath();g.moveTo(x-6*s,y);g.lineTo(x,y-18*s);g.lineTo(x+6*s,y);g.fill()}}},
 drawBoss(g,P,o,d){const[x,y,s]=P(0,d),b=s*(o.big?1.3:1),hurt=o.hurt>.5,body=hurt?'#ff9ab8':'#e0245e',dark='#8f1d44';
  g.save();g.translate(x,y);if(o.zx<0)g.scale(-1,1);if(o.dead!=null){g.rotate(-Math.min(1,o.dead*1.2)*1.45);g.globalAlpha=Math.max(0,1-Math.max(0,o.dead-1)*1.5)}
  g.fillStyle='#1b123633';g.beginPath();g.ellipse(0,0,70*b,16*b,0,0,7);g.fill();
  g.fillStyle=dark;g.fillRect(-40*b,-82*b,30*b,82*b);g.fillRect(10*b,-82*b,30*b,82*b);
  g.fillStyle=body;g.beginPath();g.roundRect(-58*b,-190*b,116*b,118*b,32*b);g.fill();
  g.fillStyle='#1b1236';g.fillRect(-58*b,-100*b,116*b,15*b);g.fillStyle='#ffc21a';g.fillRect(-10*b,-102*b,20*b,19*b);
  g.save();g.translate(-56*b,-170*b);g.rotate(.35);g.fillStyle=body;g.beginPath();g.roundRect(-14*b,0,24*b,78*b,12*b);g.fill();g.restore();
  g.fillStyle=body;g.beginPath();g.arc(0,-218*b,36*b,0,7);g.fill();
  g.fillStyle='#ffc21a';g.beginPath();g.moveTo(-30*b,-246*b);for(let i=0;i<=4;i++){g.lineTo(-30*b+i*15*b,(i&1?-252:-276)*b)}g.lineTo(30*b,-246*b);g.closePath();g.fill();
  for(const ex of[-13,13]){g.fillStyle='#fff';g.beginPath();g.arc(ex*b,-220*b,8*b,0,7);g.fill();g.fillStyle='#1b1236';g.beginPath();g.arc(ex*b,-218*b,4*b,0,7);g.fill()}
  g.strokeStyle='#1b1236';g.lineWidth=4*b;g.lineCap='round';g.beginPath();g.moveTo(-22*b,-236*b);g.lineTo(-5*b,-228*b);g.moveTo(22*b,-236*b);g.lineTo(5*b,-228*b);g.moveTo(-12*b,-200*b);g.quadraticCurveTo(0,-208*b,12*b,-200*b);g.stroke();
  g.save();g.translate(52*b,-170*b);g.rotate(o.arm);g.fillStyle=body;g.beginPath();g.roundRect(0,-12*b,72*b,24*b,12*b);g.fill();
  g.fillStyle='#7a4a1f';g.fillRect(60*b,-6*b,80*b,12*b);g.fillStyle='#5a3414';g.beginPath();g.arc(150*b,0,24*b,0,7);g.fill();g.fillStyle='#d9dce6';for(let i=0;i<8;i++){const a=i/8*Math.PI*2;g.beginPath();g.moveTo(150*b+Math.cos(a)*20*b,Math.sin(a)*20*b);g.lineTo(150*b+Math.cos(a+.2)*34*b,Math.sin(a+.2)*34*b);g.lineTo(150*b+Math.cos(a+.4)*20*b,Math.sin(a+.4)*20*b);g.fill()}g.restore();
  g.restore();
  for(const h of this.hits){g.globalAlpha=Math.min(1,h.l*2);g.font=`${26*s|0}px "Lilita One",sans-serif`;g.textAlign='center';g.lineWidth=4;g.strokeStyle='#1b1236';const yy=y+h.y*b-(1-h.l)*40;g.strokeText(h.t,x+h.x*b,yy);g.fillStyle='#fff';g.fillText(h.t,x+h.x*b,yy)}g.globalAlpha=1},
 drawCrowd(g,P){const[px,py]=P(this.x,0),run=this.state==='run',atk=this.state==='boss';const D=this.dudes.map((d,i)=>[d.ox,d.oy,i]).sort((a,b)=>a[1]-b[1]);
  g.fillStyle='#1b123622';g.beginPath();const Rc=Math.sqrt(Math.max(1,D.length))*SP;g.ellipse(px,py+2,Rc+6,(Rc+6)*.55,0,0,7);g.fill();
  for(const[a,b,i]of D)dude(g,px+a,py+b-(run?Math.abs(Math.sin(this.t*14+i))*2.5:atk?Math.abs(Math.sin(this.t*20+i*1.7))*5:0),1,'#2f6bff','#6d97ff');
  for(const p of this.pops){g.fillStyle=p.c;g.globalAlpha=p.l;for(let k=0;k<5;k++){const a=k*1.26+p.x;g.beginPath();g.arc(px+p.x+Math.cos(a)*(1-p.l)*16,py+p.y-6+Math.sin(a)*(1-p.l)*12,2.6*p.l+1,0,7);g.fill()}}g.globalAlpha=1;
  pill(g,px,py-Rc*.55-34,String(this.n),'#2f6bff');
  for(const t of this.texts){g.globalAlpha=Math.min(1,t.l*2);g.font='30px "Lilita One",sans-serif';g.textAlign='center';g.lineWidth=5;g.strokeStyle='#fff';const ty=py-Rc*.55-62-(1-t.l)*60;g.strokeText(t.t,px,ty);g.fillStyle=t.col;g.fillText(t.t,px,ty)}g.globalAlpha=1}
};
}
