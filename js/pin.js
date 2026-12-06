/* Pull the Pin: ball physics, removable pins, gray balls take color by touch. */
{
const { tone, chord, buzz, showMsg, hideMsg, setHud, mkCanvas, loop, fx, load, save } = AA;
const R = 7;
const CUP = [[10,470,130,580],[390,470,270,580],[130,580,130,680],[270,580,270,680],[130,680,270,680]];
const LID = [120,575,300,575];
// helpers: chamber walls, horizontal pin with handle on a side, ball group resting on a pin
const C = (x0,x1,t,b) => [[x0,t,x0,b],[x1,t,x1,b]];
const PH = (x0,x1,y,s) => s === 'L' ? [x1+10,y,Math.max(16,x0-30),y] : [x0-10,y,Math.min(384,x1+30),y];
const BG = (x0,x1,y,n,g) => [x0+3,x1-3,y-11,n,g];

const PL = [
 {h:'Pull the pin. Fill the cup.', w:[[120,150,120,360],[280,150,280,360]], p:[[110,368,300,368]], b:[[123,277,357,24,0]]},
 {h:'Gray balls take color by touch.', w:[[130,60,130,370],[270,60,270,370]], p:[[280,205,95,205],[120,372,305,372]], b:[[133,267,194,16,0],[133,267,361,16,1]]},
 {h:'Mix them first, then drop.', w:[[30,60,30,232],[170,60,170,232],[230,60,230,232],[370,60,370,232],[30,250,150,330],[370,250,250,330],[150,330,150,440],[250,330,250,440]], p:[[180,236,16,236],[220,236,384,236],[140,447,290,447]], b:[[33,167,225,16,0],[233,367,225,16,1]]},
 {h:'Looks familiar. Is it?', w:[[130,60,130,370],[270,60,270,370]], p:[[280,205,95,205],[120,372,305,372]], b:[[133,267,194,16,1],[133,267,361,16,0]]},
 {h:'Three floors. One right order.', w:[[130,40,130,435],[270,40,270,435]], p:[[280,155,95,155],[120,292,305,292],[280,437,95,437]], b:[[133,267,144,12,0],[133,267,281,12,1],[133,267,426,12,1]]},
 // 6: lid
 {h:'The cup has a lid. Pull it last.', w:[...C(40,180,110,246),...C(220,360,110,246)], p:[PH(40,180,250,'L'),PH(220,360,250,'R'),LID], b:[BG(40,180,250,16,1),BG(220,360,250,16,0)]},
 // 7: split over a peak
 {h:'Split the stream.', w:[...C(150,250,50,196),[140,255,200,222],[200,222,260,255],...C(40,160,265,401),...C(240,360,265,401)], p:[PH(150,250,200,'L'),PH(40,160,405,'L'),PH(240,360,405,'R')], b:[BG(150,250,200,14,0),BG(40,160,405,10,1),BG(240,360,405,10,1)]},
 // 8: ramp across
 {h:'Ride the ramp.', w:[...C(260,370,50,186),[378,215,170,300],...C(40,190,310,431)], p:[PH(260,370,190,'R'),PH(40,190,435,'L')], b:[BG(260,370,190,14,0),BG(40,190,435,14,1)]},
 // 9: three chambers + lid
 {h:'Everything waits on the lid.', w:[...C(30,130,100,216),...C(150,250,40,171),...C(270,370,190,331)], p:[PH(30,130,220,'L'),[140,175,384,175],PH(270,370,335,'R'),LID], b:[BG(30,130,220,12,0),BG(150,250,175,12,1),BG(270,370,335,12,1)]},
 // 10: four tiers
 {h:'Four floors. Think top down.', w:C(130,270,20,446), p:[[280,130,95,130],[120,230,305,230],[280,330,95,330],[120,450,305,450]], b:[BG(130,270,130,12,1),BG(130,270,230,12,1),BG(130,270,330,10,0),BG(130,270,450,10,1)]},
 // 11: slanted pin + ramp
 {h:'Slide it over.', w:[[40,80,40,198],[170,80,170,232],[40,300,215,365],[200,375,200,455],[330,240,330,455],...C(220,320,80,196)], p:[[30,200,185,240],PH(220,320,200,'R'),PH(200,330,460,'R')], b:[[43,167,185,12,0],BG(220,320,200,10,1),BG(200,330,460,12,1)]},
 // 12: tiny color, big gray
 {h:'A little color goes a long way.', w:[...C(160,240,70,196),...C(60,340,215,326)], p:[PH(160,240,200,'L'),PH(60,340,330,'R')], b:[BG(160,240,200,6,0),BG(60,340,330,24,1)]},
 // 13: trap pin over a pit
 {h:'Not every pin needs pulling.', w:[...C(40,160,60,186),[30,240,30,420],[30,420,190,420],[190,330,190,420],[200,320,200,455],[340,240,340,455]], p:[PH(40,160,190,'R'),[215,300,25,228],PH(200,340,460,'R')], b:[BG(40,160,190,14,0),BG(200,340,460,14,1)]},
 // 14: two ramps
 {h:'The long way round.', w:[...C(270,370,40,146),[378,180,160,250],...C(40,140,60,196),[30,270,245,345],[200,360,200,455],[330,280,330,455]], p:[PH(270,370,150,'R'),PH(40,140,200,'L'),PH(200,330,460,'R')], b:[BG(270,370,150,12,0),BG(40,140,200,12,1),BG(200,330,460,12,1)]},
 // 15: split + lid finale
 {h:'Finale. You know the rules.', w:[...C(160,240,40,166),[140,225,200,195],[200,195,260,225],...C(40,160,235,371),...C(240,360,235,371)], p:[PH(160,240,170,'L'),PH(40,160,375,'L'),PH(240,360,375,'R'),LID], b:[BG(160,240,170,10,0),BG(40,160,375,14,1),BG(240,360,375,14,1)]}
];

function segHit(b,x1,y1,x2,y2,th){const dx=x2-x1,dy=y2-y1;let t=((b.x-x1)*dx+(b.y-y1)*dy)/(dx*dx+dy*dy);t=t<0?0:t>1?1:t;const px=x1+dx*t,py=y1+dy*t;let nx=b.x-px,ny=b.y-py;const d=Math.hypot(nx,ny),m=R+th;if(d<m&&d>1e-6){nx/=d;ny/=d;b.x=px+nx*m;b.y=py+ny*m;const vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=1.2*vn*nx;b.vy-=1.2*vn*ny}b.vx*=.995;b.vy*=.995}}
function segDist(x,y,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1;let t=((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy);t=Math.max(0,Math.min(1,t));return Math.hypot(x-x1-dx*t,y-y1-dy*t)}
const TOUCH=(2*R+2)**2;

AA.games.pin = {
 name:'Pull the Pin', lvl:Math.min(load('aa-pin',0),PL.length-1), levels:PL,
 start(st){this.k=mkCanvas(st);const cs=getComputedStyle(st);this.bg=cs.backgroundColor;this.ink=cs.color;this.k.c.onpointerdown=e=>this.tap(e);this.restart();loop(this)},
 stop(){cancelAnimationFrame(this.raf);this.k.ro.disconnect()},
 restart(){const L=PL[this.lvl];this.walls=CUP.concat(L.w);this.pins=L.p.map(([x1,y1,x2,y2])=>({x1,y1,x2,y2,len:Math.hypot(x2-x1,y2-y1),out:0,pulled:false}));this.balls=[];
  for(const[x0,x1,yb,n,gr]of L.b){const cols=Math.floor((x1-x0)/15);for(let k=0;k<n;k++){const col=k%cols,row=k/cols|0;this.balls.push({x:x0+8+col*15+(row&1)*3,y:yb-row*14.5,vx:0,vy:0,gray:!!gr,lock:false,pop:0})}}
  this.total=this.balls.length;this.target=Math.ceil(this.total*.85);this.endT=0;this.still=0;this.done=false;this.cupN=0;this.col=['#ff3d7f','#2f6bff','#16a34a','#ff7a1a','#9b5cff'][this.lvl%5];this.t=0;this.tf=this.tf||[1,0,0];hideMsg();setHud(`Level ${this.lvl+1} of ${PL.length}`)},
 pull(p){if(p.pulled)return;p.pulled=true;tone(880,.06,'square',.04);setTimeout(()=>tone(1320,.08,'triangle',.05),50);buzz(15)},
 tap(e){if(this.done)return;const r=this.k.c.getBoundingClientRect(),[S,ox,oy]=this.tf,wx=(e.clientX-r.left-ox)/S,wy=(e.clientY-r.top-oy)/S;let best=null,bd=1e9;
  for(const p of this.pins){if(p.pulled)continue;const dh=Math.hypot(wx-p.x2,wy-p.y2)-14,ds=segDist(wx,wy,p.x1,p.y1,p.x2,p.y2),d=Math.min(dh,ds);if(d<bd){bd=d;best=p}}
  if(best&&bd<28)this.pull(best)},
 upd(dt){this.t+=dt;const B=this.balls,n=B.length,h=dt/4;
  for(const p of this.pins)if(p.pulled&&p.out<1)p.out=Math.min(1,p.out+dt*2.6);
  for(let s=0;s<4;s++){
   for(const b of B){b.vy+=950*h;b.vx*=.9995;const sp=Math.hypot(b.vx,b.vy);if(sp>900){b.vx*=900/sp;b.vy*=900/sp}b.x+=b.vx*h;b.y+=b.vy*h}
   for(let i=0;i<n;i++){const a=B[i];for(let j=i+1;j<n;j++){const b=B[j],dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;if(d2>=TOUCH||d2<1e-6)continue;
     if(a.gray!==b.gray){const g=a.gray?a:b;if(!g.lock){g.gray=false;g.pop=1;tone(900+Math.random()*500,.05,'sine',.03)}}
     if(d2<4*R*R){const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,o=(2*R-d)/2;a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;const vn=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(vn<0){const J=-vn*.55;a.vx-=J*nx;a.vy-=J*ny;b.vx+=J*nx;b.vy+=J*ny}}}}
   for(const b of B){for(const w of this.walls)segHit(b,w[0],w[1],w[2],w[3],3);for(const p of this.pins)if(!p.pulled)segHit(b,p.x1,p.y1,p.x2,p.y2,4)}}
  let maxV=0,cupN=0,grayIn=false;for(const b of B){b.pop=Math.max(0,b.pop-dt*2.5);if(!b.lock&&b.x>130&&b.x<270&&b.y>590){b.lock=true;if(!b.gray)tone(500+Math.random()*300,.04,'triangle',.03)}if(b.lock){if(b.gray)grayIn=true;else cupN++}maxV=Math.max(maxV,Math.hypot(b.vx,b.vy))}
  this.balls=B.filter(b=>b.y<760);this.cupN=cupN;this.grayIn=grayIn;if(this.done)return;
  if(this.pins.every(p=>p.pulled)&&maxV<12)this.still+=dt;else this.still=0;
  if(!this.endT&&(grayIn||cupN>=this.target||this.still>1.2))this.endT=grayIn?.7:1.1;
  if(this.endT){this.endT-=dt;if(this.endT<=0){this.done=true;const last=this.lvl===PL.length-1;
   if(grayIn){this.result='fail';showMsg('Oops','A gray ball got into the cup.','Try again',()=>this.restart())}
   else if(cupN>=this.target){this.result='win';const[S,ox,oy]=this.tf;fx.burst(ox+200*S,oy+600*S,[this.col,'#ffc21a','#fff'],60);chord(523);buzz(30);save('aa-pin',last?0:this.lvl+1);
    showMsg(last?'All 15 cleared':'Cup filled!',`${cupN} of ${this.total} balls in the cup.`,last?'Play from level 1':'Next level',()=>{this.lvl=last?0:this.lvl+1;this.restart()})}
   else{this.result='fail';showMsg('Not quite','Only '+cupN+' made it. You need '+this.target+'.','Try again',()=>this.restart())}}}},
 draw(){const g=this.k.x,c=this.k.c,W=c.W,H=c.H;const S=Math.min(W/400,H/700)*.98,ox=(W-400*S)/2,oy=(H-700*S)/2;this.tf=[S,ox,oy];
  g.fillStyle=this.bg;g.fillRect(0,0,W,H);g.save();g.translate(ox,oy);g.scale(S,S);
  g.fillStyle='#2f6bff22';g.fillRect(130,580,140,100);
  g.lineCap='round';g.lineWidth=6;g.strokeStyle=this.ink;g.beginPath();for(const w of this.walls){g.moveTo(w[0],w[1]);g.lineTo(w[2],w[3])}g.stroke();
  for(const p of this.pins){const e=1-(1-p.out)**3,ux=(p.x2-p.x1)/p.len,uy=(p.y2-p.y1)/p.len,o=e*(p.len+120),x1=p.x1+ux*o,y1=p.y1+uy*o,x2=p.x2+ux*o,y2=p.y2+uy*o;g.globalAlpha=1-p.out*.6;
   if(!p.pulled){g.strokeStyle='#ffc21a55';g.lineWidth=3;g.beginPath();g.arc(x2+ux*11,y2+uy*11,16+Math.sin(this.t*5)*3,0,7);g.stroke()}
   g.strokeStyle='#7a5200';g.lineWidth=11;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.strokeStyle='#ffc21a';g.lineWidth=7;g.stroke();
   g.beginPath();g.arc(x2+ux*11,y2+uy*11,10,0,7);g.strokeStyle='#7a5200';g.lineWidth=8;g.stroke();g.strokeStyle='#ffc21a';g.lineWidth=4.5;g.stroke();g.globalAlpha=1}
  for(const b of this.balls){if(b.pop){g.strokeStyle=this.col;g.globalAlpha=b.pop;g.lineWidth=2;g.beginPath();g.arc(b.x,b.y,R+(1-b.pop)*10,0,7);g.stroke();g.globalAlpha=1}
   g.fillStyle=b.gray?'#a3a7b3':this.col;g.beginPath();g.arc(b.x,b.y,R,0,7);g.fill();g.fillStyle='#ffffff88';g.beginPath();g.arc(b.x-2.2,b.y-2.4,2.2,0,7);g.fill()}
  g.fillStyle=this.ink;g.textAlign='center';g.textBaseline='middle';g.font='18px "Lilita One",sans-serif';g.fillText(PL[this.lvl].h,200,18);
  g.font='800 15px Nunito,sans-serif';g.fillText(`${this.cupN} / ${this.target}`,200,694);g.restore()}
};
}
