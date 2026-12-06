/* Stack Tower: isometric stacker, overhang is sliced off, perfect drops grow the block. */
{
const { tone, buzz, showMsg, hideMsg, setHud, mkCanvas, loop, fx, fxc, msg } = AA;
const H0 = 20;
AA.games.stack = {
 name:'Stack Tower', best:0,
 start(st){this.k=mkCanvas(st);this.k.c.onpointerdown=()=>this.tap();this.kd=e=>{if(e.code==='Space'&&msg.hidden){e.preventDefault();this.tap()}};addEventListener('keydown',this.kd);this.best=+AA.load('aa-stack',0)||0;this.restart();loop(this)},
 stop(){cancelAnimationFrame(this.raf);this.k.ro.disconnect();removeEventListener('keydown',this.kd)},
 restart(){this.hue0=Math.random()*360;this.blocks=[{x:-50,z:-50,w:100,d:100,y:-500,h:500,hue:this.hue0}];this.score=0;this.combo=0;this.debris=[];this.rip=[];this.camY=0;this.over=false;this.flash=0;this.cur=this.spawn();hideMsg();setHud(`Best ${this.best}`)},
 spawn(){const p=this.blocks[this.blocks.length-1];return{x:p.x,z:p.z,w:p.w,d:p.d,y:p.y+p.h,h:H0,ax:this.blocks.length%2?'x':'z',t:0,hue:(this.hue0+this.blocks.length*8)%360}},
 tap(){if(this.over||!this.cur)return;const p=this.blocks[this.blocks.length-1],c=this.cur,ax=c.ax,sz=ax==='x'?'w':'d',dl=c[ax]-p[ax];
  if(Math.abs(dl)<4){c[ax]=p[ax];this.combo++;this.rip.push({b:{...c},l:1});tone(523*2**(Math.min(this.combo,15)/12),.18,'triangle',.07);buzz(12);this.flash=1;
   if(this.combo>=3){const gr=Math.min(8,100-c[sz]);c[sz]+=gr;c[ax]-=gr/2;fx.burst(fxc.clientWidth/2,fxc.clientHeight*.55,[`hsl(${c.hue},80%,65%)`,'#fff'],14,160)}}
  else{this.combo=0;const ov=c[sz]-Math.abs(dl);if(ov<=0){this.debris.push({...c,vy:0});this.cur=null;return this.end()}
   const cut={...c,vy:0};if(dl>0){c[sz]=ov;cut[ax]=p[ax]+p[sz];cut[sz]=dl}else{cut[ax]=c[ax];cut[sz]=-dl;c[ax]=p[ax];c[sz]=ov}this.debris.push(cut);tone(330,.07,'square',.04);buzz(8)}
  delete c.t;this.blocks.push(c);this.score++;this.cur=this.spawn()},
 end(){this.over=true;tone(140,.4,'sawtooth',.05);buzz(60);const nb=this.score>this.best;if(nb){this.best=this.score;AA.save('aa-stack',this.best)}
  setTimeout(()=>showMsg(`${this.score} blocks`,nb&&this.score?'New best!':`Best so far: ${this.best}`,'Play again',()=>this.restart()),700)},
 upd(dt){const c=this.cur;if(c){c.t+=dt*Math.min(1.7,.6+this.score*.022);const f=c.t%2,o=(f<1?f:2-f)*2-1,p=this.blocks[this.blocks.length-1];c[c.ax]=p[c.ax]+o*150}
  const top=this.blocks[this.blocks.length-1];this.camY+=(top.y+top.h-this.camY)*Math.min(1,dt*5);
  for(const d of this.debris){d.vy+=700*dt;d.y-=d.vy*dt}this.debris=this.debris.filter(d=>d.y>this.camY-900);this.rip=this.rip.filter(r=>(r.l-=dt*2)>0);this.flash=Math.max(0,this.flash-dt*3)},
 box(g,P,b,a=1){const{x,y,z,w,h,d,hue}=b,poly=(ps,col)=>{g.fillStyle=col;g.beginPath();ps.forEach((q,i)=>{const[sx,sy]=P(...q);i?g.lineTo(sx,sy):g.moveTo(sx,sy)});g.closePath();g.fill()};g.globalAlpha=a;
  poly([[x+w,y,z],[x+w,y,z+d],[x+w,y+h,z+d],[x+w,y+h,z]],`hsl(${hue},70%,50%)`);poly([[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]],`hsl(${hue},65%,40%)`);poly([[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+d],[x,y+h,z+d]],`hsl(${hue},78%,64%)`);g.globalAlpha=1},
 draw(){const g=this.k.x,c=this.k.c,W=c.W,H=c.H;if(!W)return;const S=Math.min(W,560)/420,cx=W/2,cy=H*.58,cam=this.camY;
  const P=(x,y,z)=>[cx+(x-z)*.866*S,cy+(x+z)*.5*S-(y-cam)*S];const hh=(this.hue0+this.score*8)%360;
  const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,`hsl(${hh},55%,22%)`);gr.addColorStop(1,`hsl(${(hh+50)%360},60%,12%)`);g.fillStyle=gr;g.fillRect(0,0,W,H);
  for(const b of this.blocks)if(b.y+b.h>cam-H/S-60)this.box(g,P,b);
  for(const r of this.rip){const b=r.b,e=(1-r.l)*14;g.strokeStyle=`rgba(255,255,255,${r.l})`;g.lineWidth=3;g.beginPath();[[b.x-e,b.z-e],[b.x+b.w+e,b.z-e],[b.x+b.w+e,b.z+b.d+e],[b.x-e,b.z+b.d+e]].forEach(([X,Z],i)=>{const[sx,sy]=P(X,b.y,Z);i?g.lineTo(sx,sy):g.moveTo(sx,sy)});g.closePath();g.stroke()}
  if(this.cur)this.box(g,P,this.cur);for(const d of this.debris)this.box(g,P,d,.9);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.font=`${Math.min(80,W*.18)|0}px "Lilita One",sans-serif`;g.fillText(this.score,cx,H*.13);
  if(this.combo>1){g.globalAlpha=.5+this.flash*.5;g.font='22px "Lilita One",sans-serif';g.fillStyle=`hsl(${hh},90%,75%)`;g.fillText(`Perfect ×${this.combo}`,cx,H*.13+52);g.globalAlpha=1}
  if(!this.score&&!this.over){g.font='800 16px Nunito,sans-serif';g.fillStyle='#ffffffcc';g.fillText('Tap anywhere to drop the block',cx,H*.92)}}
};
}
