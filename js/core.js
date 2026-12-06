/* Shared helpers for every game: sound, haptics, messages, canvas, confetti. */
window.AA = (() => {
  const $ = s => document.querySelector(s);
  const stage = $('#stage'), hud = $('#hud'), msg = $('#msg'), fxc = $('#fx');
  let AC = null;
  const A = { stage, msg, fxc, games: {}, sound: true };
  try { A.sound = localStorage.getItem('aa-snd') !== '0'; } catch (e) {}

  A.setHud = t => { hud.textContent = t; };
  A.tone = (f, d = .08, type = 'sine', v = .07) => {
    if (!A.sound) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
      o.type = type; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02);
    } catch (e) {}
  };
  A.chord = base => [0, 4, 7, 12].forEach((s, i) => setTimeout(() => A.tone(base * 2 ** (s / 12), .18, 'triangle', .06), i * 70));
  A.coins = n => { for (let i = 0; i < Math.min(n, 8); i++) setTimeout(() => A.tone(1300 + i * 90, .06, 'square', .025), i * 55); };
  A.buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  A.showMsg = (t, s, b, fn) => {
    msg.innerHTML = '<div class="mcard"><h3></h3><p></p><button></button></div>';
    msg.querySelector('h3').textContent = t;
    msg.querySelector('p').textContent = s;
    const btn = msg.querySelector('button');
    btn.textContent = b;
    btn.onclick = () => { A.hideMsg(); fn(); };
    msg.hidden = false;
    setTimeout(() => btn.focus(), 50);
  };
  A.hideMsg = () => { msg.hidden = true; };
  A.rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  A.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  A.load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  A.save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  A.mkCanvas = st => {
    const c = document.createElement('canvas'); st.appendChild(c);
    const x = c.getContext('2d');
    const fit = () => {
      const r = st.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      c.width = Math.max(1, r.width * d); c.height = Math.max(1, r.height * d);
      c.style.width = r.width + 'px'; c.style.height = r.height + 'px';
      x.setTransform(d, 0, 0, d, 0, 0); c.W = r.width; c.H = r.height;
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(st);
    return { c, x, ro };
  };
  A.loop = o => {
    o.last = performance.now();
    const f = t => { const dt = Math.min(.033, (t - o.last) / 1000); o.last = t; o.upd(dt); o.draw(dt); o.raf = requestAnimationFrame(f); };
    o.raf = requestAnimationFrame(f);
  };

  /* confetti layer shared by all games */
  A.CONF = ['#ff3d7f', '#2f6bff', '#ffc21a', '#16a34a', '#9b5cff', '#11c5d9'];
  A.fx = {
    p: [], g: fxc.getContext('2d'), on: false,
    burst(x, y, cols, n = 40, sp = 300) {
      for (let i = 0; i < n; i++) this.p.push({ x, y, vx: (Math.random() - .5) * sp * 2, vy: -Math.random() * sp - sp * .25, life: 1, c: cols[i % cols.length], s: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - .5) * 12 });
      if (!this.on) { this.on = true; this.t = performance.now(); requestAnimationFrame(t => this.step(t)); }
    },
    rect(el) { const a = el.getBoundingClientRect(), b = fxc.getBoundingClientRect(); return [a.left - b.left + a.width / 2, a.top - b.top + a.height / 2]; },
    step(t) {
      const dt = Math.min(.033, (t - this.t) / 1000); this.t = t;
      const d = Math.min(devicePixelRatio || 1, 2), W = fxc.clientWidth, H = fxc.clientHeight;
      if (fxc.width !== Math.round(W * d)) { fxc.width = W * d; fxc.height = H * d; }
      const g = this.g; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
      this.p = this.p.filter(p => (p.life -= dt * .7) > 0 && p.y < H + 20);
      for (const p of this.p) {
        p.vy += 700 * dt; p.vx *= .99; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.min(1, p.life * 2);
        g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); g.restore();
      }
      if (this.p.length) requestAnimationFrame(t => this.step(t)); else { this.on = false; g.clearRect(0, 0, W, H); }
    }
  };
  return A;
})();
