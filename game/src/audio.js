// Sounds, all synthesized with WebAudio — no audio files, no network.
// Every effect is a short oscillator blip; the context is created lazily on the
// first user gesture so browsers never block it.
let ctx = null;
let muted = false;

function ac() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol || 0.12, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  gather() {
    tone(520, 0.09, 'triangle', 0.1, 700);
  },
  chop() {
    tone(180, 0.07, 'square', 0.08, 120);
  },
  craft() {
    tone(440, 0.1, 'sine', 0.12);
    setTimeout(() => tone(660, 0.12, 'sine', 0.12), 90);
  },
  build() {
    tone(300, 0.1, 'triangle', 0.12, 420);
    setTimeout(() => tone(520, 0.14, 'triangle', 0.12), 110);
  },
  hit() {
    tone(140, 0.1, 'sawtooth', 0.12, 70);
  },
  hurt() {
    tone(300, 0.18, 'sawtooth', 0.14, 120);
  },
  eat() {
    tone(600, 0.08, 'sine', 0.1, 800);
    setTimeout(() => tone(700, 0.08, 'sine', 0.1, 900), 80);
  },
  drink() {
    tone(500, 0.1, 'sine', 0.1, 350);
  },
  fish() {
    tone(880, 0.12, 'sine', 0.12, 1200);
    setTimeout(() => tone(1100, 0.1, 'sine', 0.1), 100);
  },
  day() {
    [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'sine', 0.1), i * 110));
  },
  night() {
    [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.09), i * 130));
  },
  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'sine', 0.12), i * 130));
  },
  lose() {
    [400, 350, 300, 220].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'sawtooth', 0.1), i * 160));
  },
  click() {
    tone(700, 0.05, 'square', 0.06);
  },
  deny() {
    tone(200, 0.12, 'square', 0.08, 140);
  },
  wolf() {
    tone(180, 0.5, 'sawtooth', 0.07, 420);
  },
};

export function setMuted(m) {
  muted = !!m;
}
export function isMuted() {
  return muted;
}
