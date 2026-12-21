// Tiny WebAudio synth: paper, stamps, bells and locks. No audio files.
let ctx = null;
function ac() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); return ctx; }
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, a.currentTime + dur);
    g.gain.setValueAtTime(gain, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  } catch { /* sound is optional */ }
}
export const sfx = {
  paper: () => tone(620, 0.09, 'triangle', 0.05, 380),
  stamp: () => { tone(150, 0.12, 'square', 0.07, 70); setTimeout(() => tone(880, 0.08, 'sine', 0.05), 70); },
  keypad: () => tone(1040, 0.06, 'sine', 0.05),
  wrong: () => tone(220, 0.28, 'sawtooth', 0.06, 110),
  burn: () => tone(340, 0.4, 'triangle', 0.07, 90),
  bell: () => { tone(1560, 0.7, 'sine', 0.08); tone(2340, 0.5, 'sine', 0.04); },
  unlock: () => { tone(520, 0.1, 'square', 0.05); setTimeout(() => tone(780, 0.16, 'square', 0.05), 110); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.08), i * 140)),
};
