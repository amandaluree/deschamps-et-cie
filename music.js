// Soft piano music, synthesized live with Web Audio like the sound effects: no files, no licences.
// Three original pieces in the manner of 1890s Montmartre:
//   day    : "Valse de l'atelier", a gentle shop waltz
//   night  : "Le petit escalier", slow and spare, two chords rocking (the evenings upstairs)
//   winter : "Février", the same manner in a minor key (Act V)
// The game calls Music.mood(name) on every render; the music crossfades when the mood changes.
// Nothing plays until the player first taps (browsers require it), and it pauses when the app is hidden.
window.Music = (() => {
  let ctx = null, master = null, verb = null, on = localStorage.getItem('dc-music-v1') !== '0';
  let want = null, cur = null, timer = null, unlocked = false;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  // ---------------------------------------------------------------- the pieces
  // bars: [bass, [chord], [[beat, note, beats], ...melody]]. Notes are MIDI numbers (60 = middle C).
  const C = {
    F: [41, [57, 60, 65]], Dm: [38, [57, 62, 65]], Gm: [43, [58, 62, 67]], C7: [48, [58, 64, 67]],
    F7: [41, [57, 63, 65]], Bb: [46, [58, 62, 65]], Bbm: [46, [58, 61, 65]], D7: [38, [57, 60, 66]],
    Cmaj7: [48, [64, 67, 71]], Fmaj7: [41, [64, 69, 72]], Am7: [45, [60, 64, 67]], Dm7: [38, [60, 65, 69]], G7: [43, [59, 62, 65]],
    Am: [45, [60, 64, 71]], Fwin: [41, [60, 64, 69]], Dm9: [38, [60, 65, 69]], E7: [40, [59, 62, 68]],
  };
  const bar = (ch, mel = []) => [C[ch][0], C[ch][1], mel];
  const PIECES = {
    day: { bpm: 100, style: 'waltz', gap: 6, twice: true, bars: [
      bar('F', [[0, 72, 2], [2, 77, 1]]), bar('Dm', [[0, 74, 2], [2, 77, 1]]),
      bar('Gm', [[0, 79, 1.5], [1.5, 77, 0.5], [2, 74, 1]]), bar('C7', [[0, 76, 2], [2, 72, 1]]),
      bar('F', [[0, 72, 2], [2, 77, 1]]), bar('F7', [[0, 81, 2], [2, 79, 1]]),
      bar('Bb', [[0, 77, 1], [1, 74, 1], [2, 77, 1]]), bar('Bbm', [[0, 77, 3]]),
      bar('F', [[0, 72, 1], [1, 77, 1], [2, 81, 1]]), bar('D7', [[0, 84, 2], [2, 81, 1]]),
      bar('Gm', [[0, 79, 1.5], [1.5, 82, 0.5], [2, 79, 1]]), bar('Gm', [[0, 74, 3]]),
      bar('F', [[0, 72, 1], [1, 77, 1], [2, 81, 1]]), bar('C7', [[0, 79, 1.5], [1.5, 76, 0.5], [2, 70, 1]]),
      bar('F', [[0, 69, 3]]), bar('F'),
    ] },
    night: { bpm: 68, style: 'rock', gap: 4, bars: [
      bar('Cmaj7'), bar('Fmaj7'), bar('Cmaj7'), bar('Fmaj7'),
      bar('Cmaj7', [[1, 79, 1], [2, 83, 1]]), bar('Fmaj7', [[0, 81, 1], [1, 79, 1], [2, 76, 1]]),
      bar('Cmaj7', [[0, 74, 1], [1, 76, 1], [2, 79, 1]]), bar('Fmaj7', [[0, 72, 3]]),
      bar('Cmaj7', [[1, 79, 1], [2, 83, 1]]), bar('Fmaj7', [[0, 81, 1], [1, 79, 1], [2, 76, 1]]),
      bar('Am7', [[0, 74, 1], [1, 72, 1], [2, 71, 1]]), bar('Dm7', [[0, 69, 3]]),
      bar('G7', [[0, 71, 1], [1, 74, 1], [2, 77, 1]]), bar('Cmaj7', [[0, 76, 3]]),
      bar('Fmaj7', [[0, 77, 1], [1, 76, 1], [2, 72, 1]]), bar('Cmaj7', [[0, 72, 3]]), bar('Fmaj7'),
    ] },
    winter: { bpm: 60, style: 'rock', gap: 4, bars: [
      bar('Am'), bar('Fwin'),
      bar('Am', [[0, 76, 2], [2, 74, 1]]), bar('Fwin', [[0, 72, 3]]),
      bar('Dm9', [[0, 77, 1], [1, 76, 1], [2, 74, 1]]), bar('E7', [[0, 71, 3]]),
      bar('Am', [[0, 76, 1], [1, 79, 1], [2, 81, 1]]), bar('Fwin', [[0, 79, 2], [2, 76, 1]]),
      bar('Dm9', [[0, 74, 1], [1, 72, 1], [2, 71, 1]]), bar('E7', [[0, 68, 2], [2, 71, 1]]),
      bar('Am', [[0, 69, 3]]), bar('Am'),
    ] },
  };

  // turn a piece into timed notes: [beat, midi, beats, velocity]
  function score(p) {
    const ev = [], len = p.bars.length * 3;
    const pass = (off, shift, soft) => p.bars.forEach(([bass, chord, mel], i) => {
      const b = off + i * 3;
      if (p.style === 'waltz') {   // oom-pah-pah
        ev.push([b, bass, 1, 0.34 * soft]);
        chord.forEach(n => { ev.push([b + 1, n, 0.8, 0.16 * soft]); ev.push([b + 2, n, 0.8, 0.13 * soft]); });
      } else {                       // a low note held, then the chord on the second beat
        ev.push([b, bass, 3, 0.32 * soft]);
        chord.forEach(n => ev.push([b + 1, n, 2, 0.15 * soft]));
      }
      mel.forEach(([t, n, d]) => ev.push([b + t, n + shift, d, 0.42 * soft]));
    });
    pass(0, 0, 1);
    if (p.twice) pass(len, -12, 0.8);   // the waltz comes round again an octave lower, softer
    return { ev: ev.sort((a, b) => a[0] - b[0]), beats: len * (p.twice ? 2 : 1) + p.gap * 3 };
  }
  const SCORES = Object.fromEntries(Object.entries(PIECES).map(([k, p]) => [k, score(p)]));

  // ---------------------------------------------------------------- the piano
  function setup() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.45;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    // a small room: generated reverb
    verb = ctx.createConvolver();
    const n = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
    verb.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.32;
    master.connect(lp); lp.connect(ctx.destination); lp.connect(verb); verb.connect(wet); wet.connect(ctx.destination);
  }
  function note(bus, t, m, dur, vel) {
    const f = hz(m), tail = Math.max(1.2, Math.min(4, 3.6 - (m - 48) / 18));
    const g = ctx.createGain(), end = t + dur + 0.35;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel * 0.25, t + 0.012);
    g.gain.exponentialRampToValueAtTime(vel * 0.25 * Math.exp(-dur / tail * 2.2) + 0.0002, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    [[1, 'sine', 1], [2, 'triangle', 0.16], [3, 'sine', 0.05]].forEach(([k, type, amp]) => {
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.type = type; o.frequency.value = f * k; o.detune.value = (k === 1 ? 0 : 3); a.gain.value = amp;
      o.connect(a).connect(g); o.start(t); o.stop(end + 0.05);
    });
    g.connect(bus);
  }

  // ---------------------------------------------------------------- playing
  function start(name) {
    const sc = SCORES[name], spb = 60 / PIECES[name].bpm, bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 2.5);
    bus.connect(master);
    return { name, bus, sc, spb, t0: ctx.currentTime + 0.3, i: 0, loop: 0 };
  }
  function stop(p) {
    if (!p) return;
    const t = ctx.currentTime; p.bus.gain.cancelScheduledValues(t);
    p.bus.gain.setValueAtTime(Math.max(0.0001, p.bus.gain.value), t);
    p.bus.gain.exponentialRampToValueAtTime(0.0001, t + 2);
    setTimeout(() => p.bus.disconnect(), 2300);
  }
  function tick() {
    if (!cur) return;
    const ahead = ctx.currentTime + 0.8, p = cur, ev = p.sc.ev;
    for (;;) {
      if (p.i >= ev.length) { p.i = 0; p.loop++; }
      const [b, m, d, v] = ev[p.i], t = p.t0 + (p.loop * p.sc.beats + b) * p.spb;
      if (t > ahead) break;
      if (t > ctx.currentTime - 0.05) note(p.bus, t, m, d * p.spb, v);
      p.i++;
    }
  }
  function apply() {
    if (!ctx || !unlocked) return;
    const target = on && window.Sfx && Sfx.on && !document.hidden ? want : null;   // the bell's "all off" silences music too
    if ((cur && cur.name) === target) return;
    stop(cur); cur = target && SCORES[target] ? start(target) : null;
    if (cur && !timer) timer = setInterval(tick, 150);
    if (!cur && timer) { clearInterval(timer); timer = null; }
  }
  // iOS files Web Audio as "ambient", which the silent switch mutes: ask for "playback" instead.
  // Older iOS has no navigator.audioSession, so a moment of silent <audio> does the same job there.
  let sessionSet = false;
  function playThroughSilentSwitch() {
    if (sessionSet) return; sessionSet = true;
    try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch (e) {}
    try {
      const a = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=');
      a.setAttribute('playsinline', ''); a.volume = 0.01; const p = a.play(); if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  }
  // every tap until the audio is really running: iOS may refuse the first attempt
  function unlock() {
    if (!on || !(window.Sfx && Sfx.on)) return;
    try {
      playThroughSilentSwitch(); setup();
      if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.then) p.then(apply, () => {}); }
      unlocked = true; apply();
    } catch (e) {}
  }
  ['pointerdown', 'keydown', 'touchend', 'click'].forEach(e => document.addEventListener(e, unlock, { passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) { stop(cur); cur = null; if (timer) { clearInterval(timer); timer = null; } ctx.suspend(); }
    else { ctx.resume(); apply(); }
  });

  return {
    mood(name) { want = name; apply(); },
    get playing() { return cur ? cur.name : null; },
    get on() { return on; },
    set(v) { on = !!v; localStorage.setItem('dc-music-v1', on ? '1' : '0'); if (on) unlock(); apply(); },
  };
})();
