// WebAudio tones only (tile tick, found chime, break thud). The game plays
// fully silent when audio is unavailable — sound is garnish, never a gate.
let ctx = null;

function audio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type = 'sine', vol = 0.06, when = 0) {
  const ac = audio();
  if (!ac) return;
  try {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ac.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
    o.connect(g).connect(ac.destination);
    o.start(ac.currentTime + when);
    o.stop(ac.currentTime + when + dur);
  } catch {
    // Silent-safe: a failed tone never breaks the game.
  }
}

export const sound = {
  tick() { tone(660, 0.07, 'triangle', 0.05); },
  start() { tone(523, 0.09, 'sine', 0.05); },
  found() {
    tone(523, 0.12, 'sine', 0.06);
    tone(659, 0.12, 'sine', 0.06, 0.1);
    tone(784, 0.2, 'sine', 0.06, 0.2);
  },
  break() { tone(140, 0.25, 'sawtooth', 0.05); },
  timeout() {
    tone(392, 0.15, 'sine', 0.05);
    tone(311, 0.25, 'sine', 0.05, 0.14);
  },
};
