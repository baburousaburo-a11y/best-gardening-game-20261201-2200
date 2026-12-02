// Tiny synthesised sounds (WebAudio oscillators, no audio files): a soft thud for the hoe,
// a plip for sowing, a splashy noise for watering, a bright chime for harvest and a coin
// ding for selling. Everything is guarded so a browser without audio just stays silent.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = null) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      const t0 = ac.currentTime + when;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(amp).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // A sound failing must never break the game.
    }
  }

  function noise(dur, gain, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const len = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buffer = ac.createBuffer(1, len, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const amp = ac.createGain();
      amp.gain.setValueAtTime(gain, ac.currentTime + when);
      amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      src.connect(filter).connect(amp).connect(ac.destination);
      src.start(ac.currentTime + when);
    } catch {
      // Silent is fine.
    }
  }

  return {
    till() { tone(120, 0.12, 'triangle', 0.12, 0, 70); noise(0.08, 0.05); },
    plant() { tone(520, 0.09, 'sine', 0.1, 0, 760); },
    water() { noise(0.28, 0.09); tone(300, 0.2, 'sine', 0.04, 0, 180); },
    harvest() { tone(660, 0.1, 'sine', 0.1); tone(880, 0.14, 'sine', 0.1, 0.08); },
    sell() { tone(988, 0.1, 'triangle', 0.1); tone(1319, 0.18, 'triangle', 0.1, 0.09); },
    weed() { noise(0.12, 0.08); tone(220, 0.1, 'sawtooth', 0.04, 0, 140); },
    error() { tone(160, 0.12, 'square', 0.05, 0, 110); },
    season() { tone(523, 0.12, 'sine', 0.09); tone(659, 0.12, 'sine', 0.09, 0.11); tone(784, 0.2, 'sine', 0.09, 0.22); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
  };
}
