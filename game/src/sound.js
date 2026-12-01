// Synthesised WebAudio sounds for Embervale: no audio files, every effect is an
// oscillator or filtered noise burst. Created lazily on the first user gesture.
window.EV = window.EV || {};

EV._audio = null;

EV.initAudio = function initAudio() {
  if (EV._audio) {
    if (EV._audio.ctx.state === 'suspended') EV._audio.ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    EV._audio = { ctx: ctx, master: master };
  } catch (e) { EV._audio = null; }
};

EV._tone = function _tone(freq, dur, type, vol, slideTo) {
  if (!EV._audio) return;
  if (EV._S && EV._S.muted) return;
  const ctx = EV._audio.ctx;
  const t0 = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol || 0.2, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g);
  g.connect(EV._audio.master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
};

EV._noise = function _noise(dur, vol, freq) {
  if (!EV._audio) return;
  if (EV._S && EV._S.muted) return;
  const ctx = EV._audio.ctx;
  const t0 = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = freq || 1200;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol || 0.2, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(EV._audio.master);
  src.start(t0);
};

EV.soundChop = function soundChop(kind) {
  if (kind === 'rock') { EV._noise(0.09, 0.3, 900); EV._tone(140, 0.08, 'square', 0.12, 90); }
  else if (kind === 'bush') { EV._noise(0.12, 0.18, 2400); EV._tone(520, 0.1, 'sine', 0.12, 700); }
  else { EV._noise(0.08, 0.25, 1600); EV._tone(220, 0.09, 'triangle', 0.16, 130); }
};
EV.soundSwing = function soundSwing() { EV._noise(0.07, 0.1, 3000); };
EV.soundHit = function soundHit() { EV._tone(180, 0.12, 'square', 0.2, 70); EV._noise(0.1, 0.2, 800); };
EV.soundPickup = function soundPickup() { EV._tone(660, 0.09, 'sine', 0.16, 990); };
EV.soundBuild = function soundBuild() { EV._tone(330, 0.12, 'triangle', 0.2); setTimeout(function () { EV._tone(440, 0.14, 'triangle', 0.2); }, 90); };
EV.soundDeny = function soundDeny() { EV._tone(160, 0.16, 'square', 0.14, 110); };
EV.soundClick = function soundClick() { EV._tone(740, 0.05, 'sine', 0.12); };
EV.soundEat = function soundEat() { EV._tone(420, 0.08, 'sine', 0.16, 560); setTimeout(function () { EV._tone(520, 0.08, 'sine', 0.14, 640); }, 80); };
EV.soundCook = function soundCook() { EV._noise(0.25, 0.2, 2000); EV._tone(300, 0.2, 'sine', 0.14, 520); };
EV.soundHurt = function soundHurt() { EV._tone(220, 0.25, 'sawtooth', 0.2, 90); };
EV.soundGrowl = function soundGrowl() { EV._tone(85, 0.7, 'sawtooth', 0.16, 60); EV._tone(120, 0.6, 'square', 0.08, 70); };
EV.soundWolfDown = function soundWolfDown() { EV._tone(500, 0.1, 'triangle', 0.18, 760); setTimeout(function () { EV._tone(760, 0.16, 'triangle', 0.18, 980); }, 100); };
EV.soundMorning = function soundMorning() {
  const notes = [523, 659, 784, 1047];
  notes.forEach(function (f, i) { setTimeout(function () { EV._tone(f, 0.22, 'sine', 0.16); }, i * 110); });
};
EV.soundGameOver = function soundGameOver() {
  const notes = [392, 330, 262, 196];
  notes.forEach(function (f, i) { setTimeout(function () { EV._tone(f, 0.4, 'triangle', 0.18); }, i * 180); });
};
