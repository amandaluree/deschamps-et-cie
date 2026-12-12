// Making garments by hand: six small dressmaking games, drawn in code on a canvas.
//   layout : lay the paper pattern pieces on the cloth, as tight as you can
//   cut    : run the shears along the chalk line
//   pin    : pin the seam as the cloth passes
//   sew    : by hand, follow the seam; on the machine (Act IV on), keep the treadle steady
//   press  : iron out the creases without scorching
//   fit    : at the mirror, find where the garment gaps and pin it
// Craft.play(steps, opts) opens the overlay and resolves with one score per step (0..1, or null if skipped).
window.Craft = (() => {
  let on = localStorage.getItem('dc-craft-v1') !== '0';
  const COL = { ink: '#30232D', aub: '#583249', vio: '#795782', mauve: '#C5A6B7', sage: '#85876C', ivory: '#F5EDDE', chalk: '#fbf7ef', paper: '#efe3c8', wood: '#7a5a43', wood2: '#694b37' };
  const CLOTH = { cotton: '#e6dcc6', wool: '#8d8580', silk: '#7d5a86', crepe: '#3b3238', brocade: '#b48d52', none: '#d9c7b4' };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sfx = n => { try { window.Sfx && Sfx.play(n); } catch (e) {} };

  // ---------------------------------------------------------------- the overlay
  let root = null;
  function overlay() {
    if (root) return root;
    root = document.createElement('div'); root.id = 'craft'; root.hidden = true;
    root.innerHTML = `<div class="craft-card"><div class="kicker craft-k"></div><h2 class="craft-t"></h2><p class="craft-i"></p>
      <div class="craft-stage"><canvas></canvas><div class="craft-verdict" hidden></div></div>
      <div class="craft-foot"><span class="craft-s"></span><button class="btn primary sm craft-done" hidden>Done</button><button class="btn ghost sm craft-skip">Skip</button></div></div>`;
    document.querySelector('.phone').appendChild(root);
    return root;
  }
  const VERDICT = q => q >= 0.85 ? 'Clean.' : q >= 0.6 ? 'Good.' : q >= 0.35 ? 'Passable.' : 'Rosa will have to fix that.';

  function play(steps, opts = {}) {
    const R = overlay(), cv = R.querySelector('canvas'), stage = R.querySelector('.craft-stage');
    const $ = s => R.querySelector(s);
    R.hidden = false; document.body.classList.add('crafting');
    const scores = [];
    return new Promise(resolve => {
      let i = 0, stop = null;
      const next = () => {
        if (stop) { stop(); stop = null; }
        if (i >= steps.length) { R.hidden = true; document.body.classList.remove('crafting'); resolve(scores); return; }
        const name = steps[i], G = GAMES[name === 'sew' && opts.machine ? 'machine' : name];
        $('.craft-k').textContent = `${opts.garment || 'A garment'}${opts.client ? ' for ' + opts.client : ''} · step ${opts.nums ? opts.nums[i] : (opts.from || 0) + i + 1} of ${opts.total || steps.length}`;
        $('.craft-t').textContent = G.title; $('.craft-i').textContent = G.help(opts);
        $('.craft-s').textContent = ''; $('.craft-done').hidden = true; $('.craft-verdict').hidden = true;
        // size the canvas to the phone
        const w = Math.min(stage.clientWidth || 340, 460), h = Math.round(Math.min(window.innerHeight * 0.5, 400, w * 1.05));
        const dpr = window.devicePixelRatio || 1;
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px';
        const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        let done = false;
        const finish = q => {
          if (done) return; done = true;
          const s = q == null ? null : clamp(q, 0, 1); scores.push(s); i++;
          if (s == null) { next(); return; }
          sfx(s >= 0.6 ? 'coin' : 'tap');
          const v = $('.craft-verdict'); v.textContent = VERDICT(s); v.hidden = false;
          setTimeout(next, 1100);
        };
        const ui = { status: t => { $('.craft-s').textContent = t; }, doneBtn: (show, fn) => { const b = $('.craft-done'); b.hidden = !show; b.onclick = fn; } };
        $('.craft-skip').onclick = () => finish(null);
        stop = G.run(cv, ctx, w, h, opts, finish, ui);
      };
      next();
    });
  }

  // ---------------------------------------------------------------- shared drawing
  function table(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, COL.wood); g.addColorStop(1, COL.wood2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 1;
    for (let y = 6; y < h; y += 13) { ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(w * .3, y + 3, w * .6, y - 3, w, y + 1); ctx.stroke(); }
  }
  function cloth(ctx, x, y, w, h, kind) {
    ctx.fillStyle = CLOTH[kind] || CLOTH.none; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1;
    for (let i = x; i < x + w; i += 4) { ctx.beginPath(); ctx.moveTo(i, y); ctx.lineTo(i, y + h); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(0,0,0,.05)';
    for (let j = y; j < y + h; j += 4) { ctx.beginPath(); ctx.moveTo(x, j); ctx.lineTo(x + w, j); ctx.stroke(); }
    if (kind === 'brocade') { ctx.fillStyle = 'rgba(255,240,200,.22)'; for (let i = x + 10; i < x + w; i += 26) for (let j = y + 10; j < y + h; j += 26) { ctx.beginPath(); ctx.arc(i + (j % 52 ? 13 : 0), j, 4, 0, 7); ctx.fill(); } }
  }
  const isDark = k => ['wool', 'silk', 'crepe'].includes(k);
  const chalkFor = k => isDark(k) ? COL.chalk : '#6d5a6a';
  function pos(cv, e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function bezier(p0, p1, p2, p3, n) {
    const pts = [];
    for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t;
      pts.push({ x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x, y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y }); }
    return pts;
  }
  function polyline(ctx, pts, from, to) { ctx.beginPath(); ctx.moveTo(pts[from].x, pts[from].y); for (let k = from + 1; k <= to; k++) ctx.lineTo(pts[k].x, pts[k].y); ctx.stroke(); }
  // follow-the-line tracking, shared by cut and sew: forward-only progress along sampled points
  function tracker(pts, tol) {
    const T = { idx: 0, acc: [], fast: 0, moves: 0, lastT: 0, last: null, active: false };
    T.start = p => { const q = pts[T.idx]; if (Math.hypot(p.x - q.x, p.y - q.y) < 44) { T.active = true; T.last = p; T.lastT = performance.now(); return true; } return false; };
    T.move = p => {
      if (!T.active) return 0;
      let best = -1, bd = 1e9;
      for (let k = T.idx; k < Math.min(pts.length, T.idx + 30); k++) { const d = Math.hypot(p.x - pts[k].x, p.y - pts[k].y); if (d < bd) { bd = d; best = k; } }
      const now = performance.now(), sp = Math.hypot(p.x - T.last.x, p.y - T.last.y) / Math.max(1, now - T.lastT) * 1000;
      T.last = p; T.lastT = now; T.moves++; if (sp > 900) T.fast++;
      if (bd > tol * 2.4) return 0;
      const step = best - T.idx;
      if (step > 0) { for (let s = 0; s < step; s++) T.acc.push(clamp(1 - bd / tol, 0, 1)); T.idx = best; }
      return step;
    };
    T.mean = () => T.acc.length ? T.acc.reduce((a, b) => a + b, 0) / T.acc.length : 0;
    return T;
  }

  // ---------------------------------------------------------------- the games
  const GAMES = {}, dbg = {};

  // 1. LAYOUT: pack the pattern pieces on the cloth, leaving as much cloth over as you can
  const PIECES = {
    skirt: [['Front', .28, .6], ['Back', .28, .6], ['Waistband', .5, .18], ['Facing', .22, .22]],
    wedding: [['Bodice', .26, .45], ['Skirt front', .3, .62], ['Skirt back', .3, .62], ['Sleeve', .2, .35], ['Sleeve', .2, .35]],
  };
  function bestExtent(ps, L) {   // bottom-left packing over every order of the pieces: a good target
    const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
    let best = 1e9; const st = 0.02;
    for (const order of perms(ps.map((_, i) => i))) {
      const placed = []; let ok = true;
      for (const i of order) {
        const [, w, h] = ps[i]; let spot = null;
        for (let x = 0; x <= L - w + 1e-9 && !spot; x += st) for (let y = 0; y <= 1 - h + 1e-9; y += st) {
          if (!placed.some(q => x < q.x + q.w - 1e-9 && x + w > q.x + 1e-9 && y < q.y + q.h - 1e-9 && y + h > q.y + 1e-9)) { spot = { x, y, w, h }; break; }
        }
        if (!spot) { ok = false; break; } placed.push(spot);
      }
      if (ok) best = Math.min(best, Math.max(...placed.map(q => q.x + q.w)));
    }
    return best;
  }
  GAMES.layout = {
    title: 'Lay out the pattern',
    help: () => 'Drag the paper pieces onto the cloth. Pack them tight: the less cloth you use, the more is left for the next order.',
    run(cv, ctx, W, H, o, finish, ui) {
      const set = PIECES[o.garmentId] || PIECES.skirt, kind = o.cloth || 'wool';
      const cy = 12, ch = Math.round(H * 0.46), u = ch, cx = 10, cw = W - 20, L = cw / u;
      const trayY = cy + ch + 16, ts = Math.min(0.66, (H - trayY - 8) / (u * .64), (W - 24 - 10 * set.length) / (u * set.reduce((s, p) => s + p[1], 0)));
      const ps = set.map(([n, w, h], i) => ({ n, w, h, x: null, y: null, i }));
      // tray homes
      let tx = 12; ps.forEach(p => { p.hx = tx; p.hy = trayY; tx += p.w * u * ts + 10; });
      const best = bestExtent(set, L), worst = set.reduce((s, p) => s + p[1], 0);
      let drag = null;
      const extent = () => Math.max(0, ...ps.filter(p => p.x != null).map(p => p.x + p.w));
      const rectOf = p => p.x != null ? { x: cx + p.x * u, y: cy + p.y * u, w: p.w * u, h: p.h * u } : { x: p.hx, y: p.hy, w: p.w * u * ts, h: p.h * u * ts };
      function draw() {
        table(ctx, W, H); cloth(ctx, cx, cy, cw, ch, kind);
        ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(cx, cy, cw, 3); ctx.fillRect(cx, cy + ch - 3, cw, 3);   // selvedges
        const e = extent();
        if (e > 0) { ctx.strokeStyle = chalkFor(kind); ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx + e * u, cy - 4); ctx.lineTo(cx + e * u, cy + ch + 4); ctx.stroke(); ctx.setLineDash([]); }
        for (const p of ps) {
          const r = drag && drag.p === p ? { x: drag.x, y: drag.y, w: p.w * u, h: p.h * u } : rectOf(p);
          ctx.fillStyle = COL.paper; ctx.globalAlpha = drag && drag.p === p ? .9 : 1; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalAlpha = 1;
          ctx.strokeStyle = '#9b8466'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1; ctx.strokeRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6); ctx.setLineDash([]);
          ctx.fillStyle = COL.ink; ctx.font = `${Math.max(9, Math.min(13, r.w / 6))}px Georgia`; ctx.textAlign = 'center'; ctx.fillText(p.n, r.x + r.w / 2, r.y + r.h / 2 + 4);
        }
        const left = ps.filter(p => p.x == null).length;
        ui.status(left ? `${left} piece${left > 1 ? 's' : ''} to place` : `Cloth used: ${Math.round(e / L * 100)}%`);
        ui.doneBtn(!left, () => finish(worst - best < 1e-6 ? 1 : (worst - extent()) / (worst - best)));
      }
      const fits = (p, x, y) => x >= -1e-9 && y >= -1e-9 && x + p.w <= L + 1e-9 && y + p.h <= 1 + 1e-9 &&
        !ps.some(q => q !== p && q.x != null && x < q.x + q.w - 1e-9 && x + p.w > q.x + 1e-9 && y < q.y + q.h - 1e-9 && y + p.h > q.y + 1e-9);
      const down = e => {
        const m = pos(cv, e);
        for (const p of [...ps].reverse()) { const r = rectOf(p); if (m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h) {
          const sc = p.x != null ? 1 : ts; drag = { p, dx: (m.x - r.x) / sc, dy: (m.y - r.y) / sc, x: m.x - (m.x - r.x) / sc, y: m.y - (m.y - r.y) / sc }; cv.setPointerCapture(e.pointerId); draw(); return; } }
      };
      const move = e => { if (!drag) return; const m = pos(cv, e); drag.x = m.x - drag.dx; drag.y = m.y - drag.dy; draw(); };
      const up = () => {
        if (!drag) return; const p = drag.p;
        const sx = Math.round((drag.x - cx) / u / 0.02) * 0.02, sy = Math.round((drag.y - cy) / u / 0.02) * 0.02;
        // nudge into the cloth if just over an edge
        const nx = clamp(sx, 0, L - p.w), ny = clamp(sy, 0, 1 - p.h);
        const near = Math.abs(nx - sx) < .12 && Math.abs(ny - sy) < .12;
        // dropped a little onto a neighbour: slide to the nearest free spot close by
        let spot = null;
        if (near) for (let r = 0; r <= 6 && !spot; r++) for (let ix = -r; ix <= r && !spot; ix++) for (let iy = -r; iy <= r && !spot; iy++) {
          if (Math.max(Math.abs(ix), Math.abs(iy)) !== r) continue;
          const x = +(nx + ix * .02).toFixed(2), y = +(ny + iy * .02).toFixed(2);
          if (fits(p, x, y)) spot = [x, y];
        }
        if (spot) { p.x = spot[0]; p.y = spot[1]; sfx('tap'); } else { p.x = p.y = null; }
        drag = null; draw();
      };
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      draw();
      return () => { cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); ui.doneBtn(false); };
    },
  };

  // 2. CUT: run the shears along the chalk line
  GAMES.cut = {
    title: 'Cut along the chalk',
    help: o => `Start at the ring and draw the shears along the chalk line.${o.cloth === 'silk' ? ' Silk forgives nothing: stay close.' : ' Stay close to the line.'}`,
    run(cv, ctx, W, H, o, finish, ui) {
      const kind = o.cloth || 'cotton', tol = kind === 'silk' ? 13 : 20;
      const seed = (o.seed || 1) % 3;
      const pts = bezier({ x: W * .14, y: H * .1 }, { x: W * (.75 - seed * .1), y: H * (.2 + seed * .05) }, { x: W * (.2 + seed * .12), y: H * .75 }, { x: W * .86, y: H * .9 }, 220);
      const T = tracker(pts, tol);
      let fin = false, sep = 0, raf = 0;
      function draw() {
        table(ctx, W, H); cloth(ctx, 8, 8, W - 16, H - 16, kind);
        ctx.strokeStyle = chalkFor(kind); ctx.lineWidth = 2; ctx.setLineDash([7, 5]); polyline(ctx, pts, T.idx, pts.length - 1); ctx.setLineDash([]);
        if (T.idx > 0) {
          ctx.save(); if (sep) ctx.translate(sep, -sep);
          ctx.strokeStyle = 'rgba(20,10,16,.85)'; ctx.lineWidth = 2.5; polyline(ctx, pts, 0, T.idx); ctx.restore();
        }
        const p = pts[T.idx];
        if (!T.active && !fin) { ctx.strokeStyle = COL.aub; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, 7); ctx.stroke(); }
        if (!fin) shears(ctx, p.x, p.y, T.idx > 1 ? Math.atan2(p.y - pts[T.idx - 2].y, p.x - pts[T.idx - 2].x) : 0.6);
        ui.status(`${Math.round(T.idx / (pts.length - 1) * 100)}% cut`);
      }
      const end = () => { fin = true; const t0 = performance.now(); const anim = () => { sep = Math.min(6, (performance.now() - t0) / 60); draw(); if (sep < 6) raf = requestAnimationFrame(anim); }; anim();
        finish(T.mean() * (1 - 0.3 * T.fast / Math.max(1, T.moves))); };
      const down = e => { if (fin) return; if (T.start(pos(cv, e))) cv.setPointerCapture(e.pointerId); draw(); };
      const move = e => { if (fin || !T.active) return; if (T.move(pos(cv, e)) > 0 && T.idx % 18 === 0) sfx('tap'); draw(); if (T.idx >= pts.length - 3) end(); };
      const up = () => { T.active = false; draw(); };
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      draw();
      return () => { cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); };
    },
  };
  function shears(ctx, x, y, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.strokeStyle = '#2b2b2e'; ctx.fillStyle = '#c9c4bb'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-30, -7); ctx.lineTo(-30, -3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-30, 7); ctx.lineTo(-30, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = COL.aub; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(-38, -8, 6, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(-38, 8, 6, 0, 7); ctx.stroke();
    ctx.restore();
  }

  // 3. PIN: tap as each chalk mark passes the pincushion
  GAMES.pin = {
    title: 'Pin the seam',
    help: () => 'The seam slides past. Tap as each chalk cross reaches the ring, and a pin goes in.',
    run(cv, ctx, W, H, o, finish, ui) {
      const kind = o.cloth || 'cotton', N = 8, speed = kind === 'silk' ? 150 : 120, gap = 92, zx = W * .28, sy = H * .5;
      const marks = Array.from({ length: N }, (_, k) => ({ x: W + 40 + k * gap, hit: null }));
      let raf = 0, last = performance.now(), wild = 0, over = false;
      function frame(now) {
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        marks.forEach(m => { m.x -= speed * dt; if (m.hit == null && m.x < zx - 34) m.hit = 0; });
        draw();
        if (!over && marks[N - 1].x < zx - 60) { over = true; const s = marks.reduce((a, m) => a + (m.hit || 0), 0) / N - wild * 0.05; finish(s); return; }
        raf = requestAnimationFrame(frame);
      }
      function draw() {
        table(ctx, W, H);
        const off = marks[0].x % 8;
        cloth(ctx, -8 + off, sy - 70, W + 16, 70, kind); cloth(ctx, -8 + off, sy, W + 16, 64, kind);
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(0, sy - 1, W, 2);
        ctx.strokeStyle = COL.aub; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(zx, sy, 26, 0, 7); ctx.stroke();
        for (const m of marks) {
          if (m.x < -20 || m.x > W + 20) continue;
          if (m.hit) { pinAt(ctx, m.x, sy); }
          else { ctx.strokeStyle = m.hit === 0 ? 'rgba(160,60,50,.8)' : chalkFor(kind); ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(m.x - 7, sy - 7); ctx.lineTo(m.x + 7, sy + 7); ctx.moveTo(m.x + 7, sy - 7); ctx.lineTo(m.x - 7, sy + 7); ctx.stroke(); }
        }
        ui.status(`${marks.filter(m => m.hit).length} of ${N} pinned`);
      }
      const down = () => {
        const m = marks.filter(m => m.hit == null).sort((a, b) => Math.abs(a.x - zx) - Math.abs(b.x - zx))[0];
        if (m && Math.abs(m.x - zx) < 30) { m.hit = clamp(1 - Math.abs(m.x - zx) / 34, 0.3, 1); sfx('tap'); } else wild++;
      };
      cv.addEventListener('pointerdown', down);
      raf = requestAnimationFrame(frame);
      return () => { cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', down); };
    },
  };
  function pinAt(ctx, x, y) {
    ctx.strokeStyle = '#b9b9bd'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - 4, y - 22); ctx.lineTo(x + 3, y + 18); ctx.stroke();
    ctx.fillStyle = '#f3efe6'; ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x - 4, y - 24, 4.5, 0, 7); ctx.fill(); ctx.stroke();
  }

  // 4a. SEW by hand: follow the seam; even stitches score best
  GAMES.sew = {
    title: 'Sew the seam',
    help: () => 'Start at the ring and draw the needle along the seam. Not too fast: small, even stitches.',
    run(cv, ctx, W, H, o, finish, ui) {
      const kind = o.cloth || 'cotton', tol = 16, pts = [];
      for (let k = 0; k <= 200; k++) { const t = k / 200; pts.push({ x: W * (.08 + .84 * t), y: H * (.5 + .16 * Math.sin(t * Math.PI * 2.2)) }); }
      const T = tracker(pts, tol), stitches = []; let fin = false, lastStitch = 0;
      function draw() {
        table(ctx, W, H); cloth(ctx, 8, 8, W - 16, H - 16, kind);
        ctx.strokeStyle = chalkFor(kind); ctx.lineWidth = 1.5; ctx.setLineDash([3, 6]); polyline(ctx, pts, 0, pts.length - 1); ctx.setLineDash([]);
        ctx.strokeStyle = isDark(kind) ? '#efe6d2' : COL.aub; ctx.lineWidth = 2;
        for (const s of stitches) { ctx.beginPath(); ctx.moveTo(s.x - 4, s.y - 3); ctx.lineTo(s.x + 4, s.y + 3); ctx.stroke(); }
        const p = pts[T.idx];
        if (!T.active && !fin) { ctx.strokeStyle = COL.aub; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, 7); ctx.stroke(); }
        if (!fin && T.last) { ctx.strokeStyle = '#d8d8dc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(T.last.x - 10, T.last.y + 14); ctx.lineTo(T.last.x + 4, T.last.y - 6); ctx.stroke(); }
        ui.status(`${stitches.length} stitches`);
      }
      const down = e => { if (fin) return; if (T.start(pos(cv, e))) cv.setPointerCapture(e.pointerId); draw(); };
      const move = e => {
        if (fin || !T.active) return; const m = pos(cv, e);
        if (T.move(m) > 0 && T.idx - lastStitch >= 5) { lastStitch = T.idx; stitches.push({ x: m.x, y: m.y }); if (stitches.length % 4 === 0) sfx('tap'); }
        draw();
        if (T.idx >= pts.length - 3) { fin = true; draw(); finish(T.mean() * (1 - 0.45 * T.fast / Math.max(1, T.moves))); }
      };
      const up = () => { T.active = false; draw(); };
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      draw();
      return () => { cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); };
    },
  };

  // 4b. SEW on the machine: hold to work the treadle; keep the speed in the band
  GAMES.machine = {
    title: 'The machine',
    help: () => 'Hold anywhere to work the treadle; let go to ease off. Keep the needle in the band. Too fast and the thread snaps.',
    run(cv, ctx, W, H, o, finish, ui) {
      const kind = o.cloth || 'cotton', lo = .4, hi = .76;
      let held = false, s = 0, fed = 0, inBand = 0, total = 0, over = 0, snaps = 0, pause = 0, phase = 0, raf = 0, last = performance.now(), fin = false;
      const stitches = [];
      function frame(now) {
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        if (pause > 0) { pause -= dt; s = 0; }
        else { s = clamp(s + (held ? 0.85 : -0.7) * dt, 0, 1.15); }   // a heavy flywheel: slow to speed up, slow to stop
        dbg.s = s;
        if (s > .95) { over += dt; if (over > .7) { snaps++; pause = 1; over = 0; s = 0; sfx('knock'); } } else over = 0;
        if (s > .05) { total += dt; if (s >= lo && s <= hi) inBand += dt; }
        const before = fed; fed += s * dt * .18; phase += s * dt * 40;
        if (Math.floor(fed * 60) > Math.floor(before * 60)) stitches.push(fed);
        draw();
        if (fed >= 1 && !fin) { fin = true; finish((total ? inBand / total : 0) - .15 * snaps); return; }
        raf = requestAnimationFrame(frame);
      }
      function draw() {
        table(ctx, W, H);
        const sy = H * .42, nx = W * .5;
        cloth(ctx, -10 - (fed * 600) % 8, sy - 50, W + 20, 100, kind);
        ctx.strokeStyle = isDark(kind) ? '#efe6d2' : COL.aub; ctx.lineWidth = 2;
        for (const f of stitches) { const x = nx - (fed - f) * 600; if (x < -10) continue; ctx.beginPath(); ctx.moveTo(x - 4, sy); ctx.lineTo(x + 4, sy); ctx.stroke(); }
        // the machine head
        ctx.fillStyle = '#1f1a1d'; ctx.fillRect(nx - 70, sy - 120, 140, 34); ctx.fillRect(nx + 40, sy - 120, 30, 80);
        ctx.fillStyle = '#b38b3c'; ctx.font = 'italic 12px Georgia'; ctx.textAlign = 'center'; ctx.fillText('Deschamps', nx - 12, sy - 99);
        const ny = sy - 30 + Math.sin(phase) * 12 * Math.min(1, s * 2);
        ctx.strokeStyle = '#ccc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(nx, sy - 86); ctx.lineTo(nx, ny); ctx.stroke();
        // the gauge
        const gx = W / 2, gy = H - 34, r = Math.min(90, W * .3);
        ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(gx, gy, r, Math.PI, 0); ctx.stroke();
        ctx.strokeStyle = COL.sage; ctx.beginPath(); ctx.arc(gx, gy, r, Math.PI + lo * Math.PI / 1.15, Math.PI + hi * Math.PI / 1.15); ctx.stroke();
        ctx.strokeStyle = '#b5655b'; ctx.beginPath(); ctx.arc(gx, gy, r, Math.PI + .95 * Math.PI / 1.15, 0); ctx.stroke();
        const a = Math.PI + clamp(s, 0, 1.15) * Math.PI / 1.15;
        ctx.strokeStyle = COL.ivory; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(a) * (r - 4), gy + Math.sin(a) * (r - 4)); ctx.stroke();
        if (pause > 0) { ctx.fillStyle = COL.ivory; ctx.font = '600 16px Georgia'; ctx.fillText('The thread snapped. Rethreading…', W / 2, H * .72); }
        ui.status(`${Math.round(fed * 100)}% sewn${snaps ? ` · ${snaps} snapped` : ''}`);
      }
      const down = e => { held = true; cv.setPointerCapture(e.pointerId); }, up = () => { held = false; };
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      raf = requestAnimationFrame(frame);
      return () => { cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); };
    },
  };

  // 5. PRESS: iron out the creases; keep moving or it scorches
  GAMES.press = {
    title: 'Press it',
    help: o => `Draw the iron over the creases. Keep it moving: linger and it scorches${o.cloth === 'crepe' ? ', and crepe marks if you so much as look at it' : ''}.`,
    run(cv, ctx, W, H, o, finish, ui) {
      const kind = o.cloth || 'cotton', cols = 12, rows = 8, gx = 16, gy = 16, gw = W - 32, gh = H - 32, cw = gw / cols, chh = gh / rows;
      const heatMax = kind === 'crepe' ? .7 : 1;
      const cells = Array.from({ length: cols * rows }, () => ({ w: .5 + Math.random() * .5, h: 0, burnt: false }));
      let iron = null, lastP = null, lastT = 0, speed = 0, raf = 0, last = performance.now(), time = 0, fin = false;
      function frame(now) {
        const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt;
        cells.forEach((c, k) => {
          const cx = gx + (k % cols + .5) * cw, cy = gy + (Math.floor(k / cols) + .5) * chh;
          const under = iron && Math.hypot(cx - iron.x, cy - iron.y) < 36;
          if (under) { const moving = speed > 50; c.w = Math.max(0, c.w - dt * (moving ? 2.4 : 1.2)); c.h += dt * (moving ? .25 : 1.5); }
          else c.h = Math.max(0, c.h - dt * .8);
          if (c.h > heatMax && !c.burnt) { c.burnt = true; sfx('tap'); }
        });
        speed *= .85;
        draw();
        const smooth = cells.filter(c => c.w < .15).length / cells.length, burnt = cells.filter(c => c.burnt).length;
        if (!fin && (smooth >= .92 || time > 18)) { fin = true; finish(smooth - burnt * .08); return; }
        raf = requestAnimationFrame(frame);
      }
      function draw() {
        table(ctx, W, H); cloth(ctx, gx, gy, gw, gh, kind);
        cells.forEach((c, k) => {
          const x = gx + (k % cols) * cw, y = gy + Math.floor(k / cols) * chh;
          if (c.w > .02) { ctx.strokeStyle = `rgba(0,0,0,${.35 * c.w})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 3, y + chh * .5); ctx.quadraticCurveTo(x + cw * .5, y + chh * (.2 + (k % 3) * .2), x + cw - 3, y + chh * .55); ctx.stroke(); }
          if (c.burnt) { ctx.fillStyle = 'rgba(110,60,20,.55)'; ctx.beginPath(); ctx.ellipse(x + cw / 2, y + chh / 2, cw * .55, chh * .45, 0, 0, 7); ctx.fill(); }
          else if (c.h > .4) { ctx.fillStyle = `rgba(200,90,40,${(c.h - .4) * .35})`; ctx.fillRect(x, y, cw, chh); }
        });
        if (iron) { ctx.save(); ctx.translate(iron.x, iron.y); ctx.fillStyle = '#2a2427'; ctx.beginPath(); ctx.moveTo(-26, 14); ctx.lineTo(26, 14); ctx.lineTo(20, -8); ctx.quadraticCurveTo(-10, -14, -26, 14); ctx.fill();
          ctx.strokeStyle = '#6b4f3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-12, -10); ctx.quadraticCurveTo(0, -26, 14, -8); ctx.stroke(); ctx.restore(); }
        const smooth = cells.filter(c => c.w < .15).length / cells.length;
        ui.status(`${Math.round(smooth * 100)}% pressed${cells.some(c => c.burnt) ? ' · scorched' : ''}`);
      }
      const down = e => { iron = pos(cv, e); lastP = iron; lastT = performance.now(); cv.setPointerCapture(e.pointerId); };
      const move = e => { if (!iron) return; const p = pos(cv, e), now = performance.now(); speed = Math.max(speed, Math.hypot(p.x - lastP.x, p.y - lastP.y) / Math.max(1, now - lastT) * 1000); lastP = p; lastT = now; iron = p; };
      const up = () => { iron = null; };
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      raf = requestAnimationFrame(frame);
      return () => { cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); };
    },
  };

  // 6. FIT: at the mirror, find where the garment gaps and pin it
  GAMES.fit = {
    title: 'The fitting',
    help: () => 'She stands at the mirror. Look for where the cloth gaps or pulls, and drag a pin from the cushion to that spot. Three to find.',
    run(cv, ctx, W, H, o, finish, ui) {
      const kind = o.cloth === 'silk' ? 'silk' : o.cloth === 'crepe' ? 'crepe' : 'none', cx = W * .46, top = H * .08, sc = Math.min(W / 300, H / 360);
      const SPOTS = [['left shoulder', -38, 38], ['right shoulder', 38, 38], ['left of the bust', -30, 80], ['right of the bust', 30, 80],
        ['left of the waist', -26, 128], ['right of the waist', 26, 128], ['the hip', 46, 175], ['the hem', -60, 300]];
      const order = SPOTS.map((s, k) => [Math.sin((o.seed || 1) * 99 + k * 7), s]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
      let round = 0; const scores = [], placed = []; let drag = null, fin = false;
      const P = (dx, dy) => ({ x: cx + dx * sc, y: top + dy * sc });
      const cush = { x: W - 34, y: H - 34 };
      function figure() {
        // dress form and the garment over it
        ctx.fillStyle = kind === 'none' ? '#cdb7a6' : CLOTH[kind];
        ctx.beginPath();
        const pts = [[0, 0], [-14, 6], [-44, 30], [-40, 60], [-34, 100], [-26, 130], [-42, 175], [-62, 240], [-80, 315], [80, 315], [62, 240], [42, 175], [26, 130], [34, 100], [40, 60], [44, 30], [14, 6]];
        const cur = order[round];
        pts.forEach(([x, y], k) => {
          let px = x, py = y;
          if (cur && !fin && Math.hypot(x - cur[1], y - cur[2]) < 30) px += Math.sign(x || 1) * 12;   // the gap: cloth bowing out
          const q = P(px, py); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
        });
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.2; ctx.stroke();
        // the waist seam and the buttons, so it reads as a dress
        const w1 = P(-26, 130), w2 = P(26, 130); ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.moveTo(w1.x, w1.y); ctx.quadraticCurveTo(cx, w1.y + 6, w2.x, w2.y); ctx.stroke();
        ctx.fillStyle = 'rgba(240,230,210,.8)'; for (let b = 20; b < 128; b += 16) { const q = P(0, b); ctx.beginPath(); ctx.arc(q.x, q.y, 2, 0, 7); ctx.fill(); }
        // neck and head of the dress form
        const n = P(0, -18); ctx.fillStyle = '#8a6f5d'; ctx.fillRect(n.x - 6, n.y, 12, 20 * sc); ctx.beginPath(); ctx.arc(n.x, n.y - 4, 10, 0, 7); ctx.fill();
        // folds at the gap
        if (cur && !fin) { const q = P(cur[1], cur[2]), dark = kind !== 'none'; ctx.lineWidth = 1.6;
          for (let k = -1; k <= 2; k++) { const y = q.y + k * 7 - 3;
            ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.moveTo(q.x - 12, y); ctx.quadraticCurveTo(q.x, y + 5, q.x + 12 * Math.sign(cur[1] || 1), y - 4); ctx.stroke();
            if (dark) { ctx.strokeStyle = 'rgba(255,240,230,.35)'; ctx.beginPath(); ctx.moveTo(q.x - 12, y - 2); ctx.quadraticCurveTo(q.x, y + 3, q.x + 12 * Math.sign(cur[1] || 1), y - 6); ctx.stroke(); } } }
      }
      function draw() {
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#e9dcc8'); g.addColorStop(1, '#d6c4ac'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = '#b08a4a'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, W - 70, H - 16);   // the mirror's frame
        figure();
        placed.forEach(p => pinAt(ctx, p.x, p.y + 20));
        ctx.fillStyle = '#7d2f3f'; ctx.beginPath(); ctx.arc(cush.x, cush.y, 20, 0, 7); ctx.fill();
        for (let k = 0; k < 5; k++) pinAt(ctx, cush.x - 10 + k * 5, cush.y - 2);
        if (drag) pinAt(ctx, drag.x, drag.y + 20);
        ui.status(fin ? '' : `${round} of 3 found`);
      }
      const down = e => { if (fin) return; drag = pos(cv, e); cv.setPointerCapture(e.pointerId); draw(); };   // a pin from the cushion, wherever you touch
      const move = e => { if (!drag) return; drag = pos(cv, e); draw(); };
      const up = () => {
        if (!drag || fin) return; const cur = order[round], q = P(cur[1], cur[2]), d = Math.hypot(drag.x - q.x, drag.y - q.y);
        const s = clamp(1 - (d - 14) / 70, 0, 1); scores.push(s); placed.push({ x: drag.x, y: drag.y }); sfx('tap'); drag = null; round++;
        if (round >= 3) { fin = true; draw(); finish(scores.reduce((a, b) => a + b, 0) / 3); return; }
        draw();
      };
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      draw();
      return () => { cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); };
    },
  };

  return {
    play,
    get on() { return on; },
    set(v) { on = !!v; localStorage.setItem('dc-craft-v1', on ? '1' : '0'); },
    games: Object.keys(GAMES),
    dbg,
  };
})();
