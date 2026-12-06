/* Ball Sort: tap a tube, tap another; matching top balls pour over together. */
{
const { tone, chord, buzz, showMsg, hideMsg, setHud, fx, shuffle, fxc, CONF } = AA;
const COLS = ['#ff3d7f','#2f6bff','#ffc21a','#16a34a','#9b5cff','#11c5d9','#ff7a1a','#8a5a2b','#e8e8ee'];
const full = t => t.length === 4 && t.every(c => c === t[0]);
AA.games.sort = {
 name:'Ball Sort', lvl:1,
 start(st){this.st=st;st.onclick=e=>{const t=e.target.closest('[data-i]');if(t)return this.tap(+t.dataset.i);const b=e.target.closest('[data-a]');if(b&&!b.disabled)this[b.dataset.a]()};this.ro=new ResizeObserver(()=>this.T&&this.render());this.ro.observe(st);if(this.initL!==this.lvl)this.gen();else this.restart()},
 stop(){this.st.onclick=null;this.ro.disconnect()},
 gen(){const n=Math.min(3+this.lvl,9);let T;do{const a=[];for(let c=0;c<n;c++)for(let k=0;k<4;k++)a.push(c);shuffle(a);T=[];for(let i=0;i<n;i++)T.push(a.slice(i*4,i*4+4))}while(T.some(full));T.push([],[]);this.init=T;this.initL=this.lvl;this.restart()},
 restart(){this.T=this.init.map(t=>t.slice());this.hist=[];this.sel=-1;this.added=false;this.last=-1;this.shake=-1;this.won=false;hideMsg();setHud(`Level ${this.lvl}`);this.render()},
 undo(){if(!this.hist.length||this.won)return;const h=this.hist.pop();this.T=h.T;this.added=h.a;this.sel=-1;this.last=-1;tone(300,.05);this.render()},
 addTube(){if(this.added||this.won)return;this.hist.push({T:this.T.map(t=>t.slice()),a:this.added});this.T.push([]);this.added=true;tone(400,.06);this.render()},
 tap(i){if(this.won)return;const T=this.T;this.last=-1;let done=false;
  if(this.sel<0){if(T[i].length&&!full(T[i])){this.sel=i;tone(620,.05)}else{this.shake=i;tone(160,.08,'square',.04)}}
  else if(this.sel===i){this.sel=-1;tone(420,.04)}
  else{const a=T[this.sel],b=T[i],c=a[a.length-1];
   if(b.length<4&&(!b.length||b[b.length-1]===c)){this.hist.push({T:T.map(t=>t.slice()),a:this.added});let m=0;while(a.length&&a[a.length-1]===c&&b.length<4){b.push(a.pop());m++}this.moved=m;this.last=i;this.sel=-1;tone(700+m*90,.07,'triangle');buzz(10);done=full(b)}
   else if(b.length&&!full(b)){this.sel=i;tone(620,.05)}else{this.shake=i;this.sel=-1;tone(160,.08,'square',.04)}}
  this.render();
  if(done){const el=this.st.querySelector(`[data-i="${i}"]`);if(el){const[x,y]=fx.rect(el);fx.burst(x,y,[COLS[T[i][0]],'#fff'],26,220)}chord(660)}
  if(T.every(t=>!t.length||full(t))){this.won=true;const mv=this.hist.length;setTimeout(()=>{fx.burst(fxc.clientWidth/2,fxc.clientHeight*.4,CONF,90,420);buzz(40);showMsg('Sorted!',`Level ${this.lvl} in ${mv} moves.`,'Next level',()=>{this.lvl++;this.gen()})},450)}},
 render(){const st=this.st,W=st.clientWidth,H=st.clientHeight,n=this.T.length;let best=0,br=1;for(let r=1;r<=3;r++){const per=Math.ceil(n/r),b=Math.min((W-24)/per-22,(H-100)/r/5.7-4,48);if(b>best){best=b;br=r}}const b=Math.max(16,Math.floor(best)),per=Math.ceil(n/br);
  st.innerHTML=`<div class="bs"><div class="tubes" style="--b:${b}px;max-width:${per*(b+22)}px">${this.T.map((t,i)=>`<button class="tube${i===this.sel?' sel':''}${full(t)?' full':''}${this.shake===i?' shake':''}" data-i="${i}" aria-label="Tube ${i+1}">${t.map((c,j)=>`<i class="${i===this.sel&&j===t.length-1?'up':''}${this.last===i&&j>=t.length-this.moved?' pop':''}" style="--c:${COLS[c]};--lift:${4-t.length}"></i>`).join('')}</button>`).join('')}</div><div class="bsbar"><button data-a="undo"${this.hist.length?'':' disabled'}>Undo</button><button data-a="addTube"${this.added?' disabled':''}>+ Empty tube</button></div></div>`;this.shake=-1}
};
}
