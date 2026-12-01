// Synthesized sound effects, no audio files: a cannon boom is filtered
// noise with a low thump, a splash is a short noise burst, a pickup is a
// two-note chime, a sinking ship is a falling tone. All original.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx !== null) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function noiseBuffer(duration) {
    const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * duration)), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function burst(duration, filterFreq, gainValue, when = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(duration);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t);
    src.stop(t + duration);
  }

  function tone(freqStart, freqEnd, duration, type, gainValue, when = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + duration);
  }

  return {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    cannon() {
      if (!ensure()) return;
      burst(0.35, 900, 0.9);
      tone(120, 40, 0.3, 'sine', 0.8);
    },
    enemyCannon() {
      if (!ensure()) return;
      burst(0.3, 700, 0.5);
      tone(100, 45, 0.25, 'sine', 0.4);
    },
    splash() {
      if (!ensure()) return;
      burst(0.25, 2400, 0.25);
    },
    hit() {
      if (!ensure()) return;
      tone(220, 70, 0.25, 'square', 0.25);
      burst(0.15, 500, 0.4);
    },
    sink() {
      if (!ensure()) return;
      tone(320, 60, 0.9, 'sawtooth', 0.3);
      burst(0.8, 600, 0.35, 0.1);
    },
    pickup() {
      if (!ensure()) return;
      tone(660, 660, 0.09, 'triangle', 0.3);
      tone(880, 880, 0.14, 'triangle', 0.3, 0.09);
    },
    waveClear() {
      if (!ensure()) return;
      tone(523, 523, 0.12, 'triangle', 0.3);
      tone(659, 659, 0.12, 'triangle', 0.3, 0.12);
      tone(784, 784, 0.22, 'triangle', 0.3, 0.24);
    },
    gameOver() {
      if (!ensure()) return;
      tone(392, 392, 0.25, 'triangle', 0.3);
      tone(311, 311, 0.25, 'triangle', 0.3, 0.25);
      tone(233, 180, 0.6, 'triangle', 0.3, 0.5);
    },
  };
}
