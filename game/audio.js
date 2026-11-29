/* Ember Clash — synthesized sound effects and a small bass loop.
   Everything is WebAudio oscillators and filtered noise: no audio files,
   no network. Audio starts only after the first user gesture. */
'use strict';

const SoundFX = (function () {
  let ctx = null;
  let master = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch (e) {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noiseBurst(dur, vol, lowpass) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
  }

  // Short percussive thump: body of a landed hit.
  function hit(light) {
    noiseBurst(light ? 0.09 : 0.16, light ? 0.3 : 0.5, light ? 2400 : 900);
    tone(light ? 220 : 130, light ? 0.08 : 0.16, 'triangle', 0.35, 55);
  }

  function block() {
    tone(920, 0.07, 'square', 0.12, 640);
    noiseBurst(0.05, 0.12, 5200);
  }

  function swing() {
    noiseBurst(0.07, 0.12, 3200);
  }

  function jump() {
    tone(280, 0.12, 'sine', 0.12, 620);
  }

  function special() {
    tone(180, 0.35, 'sawtooth', 0.22, 980);
    noiseBurst(0.3, 0.2, 4200);
  }

  function ko() {
    tone(90, 0.7, 'sawtooth', 0.4, 32);
    noiseBurst(0.6, 0.5, 700);
  }

  function ui() {
    tone(660, 0.06, 'square', 0.1, 880);
  }

  function roundStart() {
    tone(440, 0.12, 'square', 0.16);
    setTimeout(function () { tone(660, 0.16, 'square', 0.18); }, 110);
  }

  // A slow, heavy bass pulse loop for the fight. Steps advance on a timer
  // so it keeps time without a scheduler thread of its own.
  const BASS_LINE = [55, 0, 55, 65.4, 0, 55, 49, 58.3];
  function musicTick() {
    if (!ctx || muted) return;
    const f = BASS_LINE[musicStep % BASS_LINE.length];
    musicStep++;
    if (f > 0) tone(f, 0.34, 'sawtooth', 0.07, f * 0.98);
  }

  function startMusic() {
    if (!ensureContext() || musicTimer) return;
    musicTimer = setInterval(musicTick, 190);
  }

  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.5;
    return muted;
  }

  function unlock() { ensureContext(); }

  return {
    unlock: unlock,
    hit: hit,
    block: block,
    swing: swing,
    jump: jump,
    special: special,
    ko: ko,
    ui: ui,
    roundStart: roundStart,
    startMusic: startMusic,
    stopMusic: stopMusic,
    toggleMute: toggleMute,
    isMuted: function () { return muted; }
  };
})();
