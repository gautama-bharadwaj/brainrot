/* Menu and play-screen shell. */
{
const $ = s => document.querySelector(s);
const play = $('#play'), stage = $('#stage');
let cur = null;
function open(id){
  cur = AA.games[id]; if (!cur) return;
  play.hidden = false; document.body.classList.add('playing');
  $('#gname').textContent = cur.name; stage.innerHTML = ''; AA.hideMsg();
  if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  cur.start(stage);
}
function close(){
  if (cur) cur.stop(); cur = null;
  stage.innerHTML = ''; stage.onclick = null; AA.hideMsg(); AA.fx.p = [];
  play.hidden = true; document.body.classList.remove('playing');
  history.replaceState(null, '', location.pathname + location.search);
}
document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => open(b.dataset.g));
$('#back').onclick = close;
$('#again').onclick = () => { AA.tone(440,.05); cur && cur.restart(); };
const sb = $('#snd');
const paint = () => { sb.classList.toggle('off', !AA.sound); sb.setAttribute('aria-pressed', String(AA.sound)); };
paint();
sb.onclick = () => { AA.sound = !AA.sound; try { localStorage.setItem('aa-snd', AA.sound ? '1' : '0'); } catch (e) {} paint(); AA.tone(660,.06); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !play.hidden) close(); });
const h = location.hash.slice(1); if (AA.games[h]) open(h);
}
