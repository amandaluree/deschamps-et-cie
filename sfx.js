// Every sound is synthesized live with Web Audio: no files, no licences.
// The AudioContext is created lazily on the first tap (iOS rule).
window.Sfx = (() => {
  let ctx = null, on = localStorage.getItem('dc-sfx-v1') !== '0';
  const ac = () => (ctx ||= new (window.AudioContext || window.webkitAudioContext)());
  // iOS keeps a context made before the first tap muted: wake it on every tap
  ["pointerdown", "touchend"].forEach(e => document.addEventListener(e, () => { if (ctx && ctx.state !== "running") ctx.resume(); }, { passive: true }));
  function tone(freq, start, dur, gain = 0.2, type = 'sine') {
    const c = ac(), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, c.currentTime + start);
    g.gain.exponentialRampToValueAtTime(gain, c.currentTime + start + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
    o.connect(g).connect(c.destination); o.start(c.currentTime + start); o.stop(c.currentTime + start + dur + 0.05);
  }
  function noise(start, dur, gain = 0.15, freq = 1800) {
    const c = ac(), len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / len);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8; g.gain.value = gain;
    s.buffer = buf; s.connect(f).connect(g).connect(c.destination); s.start(c.currentTime + start);
  }
  const SOUNDS = {
    // the shop bell: "a prim ring"
    bell() { [0, 0.16].forEach(t => { tone(2093, t, 0.9, 0.12); tone(2637, t, 0.7, 0.06); tone(4186, t, 0.25, 0.03); }); },
    sweep() { noise(0, 0.22, 0.12, 2400); noise(0.26, 0.2, 0.1, 2000); },
    coin() { tone(1568, 0, 0.12, 0.1, 'triangle'); tone(2349, 0.07, 0.2, 0.08, 'triangle'); },
    tap() { tone(660, 0, 0.06, 0.05, 'triangle'); },
    knock() { tone(110, 0, 0.12, 0.3, 'triangle'); tone(110, 0.22, 0.12, 0.3, 'triangle'); },
    night() { tone(392, 0, 1.2, 0.05); tone(494, 0.3, 1.2, 0.04); tone(587, 0.6, 1.6, 0.04); },
  };
  return {
    play(name) { if (!on || !SOUNDS[name]) return; try { SOUNDS[name](); } catch (e) {} },
    get on() { return on; },
    toggle() { on = !on; localStorage.setItem('dc-sfx-v1', on ? '1' : '0'); return on; },
  };
})();
