// 《长沙人生 · Changsha Life》零体积原生 Web Audio 轻快音效引擎（0 KB 外部资源，支持一键静音）
let ctx = null;
let muted = localStorage.getItem('cs_sfx_muted') === '1';

function getCtx() {
  if (muted) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.12, delay = 0) {
  const c = getCtx();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  isMuted: () => muted,
  toggleMute() {
    muted = !muted;
    localStorage.setItem('cs_sfx_muted', muted ? '1' : '0');
    if (!muted) this.click();
    return muted;
  },
  click() { tone(660, 0.055, 'triangle', 0.08); },
  coin() {
    tone(1046.5, 0.09, 'sine', 0.13, 0);
    tone(1318.5, 0.16, 'sine', 0.14, 0.07);
  },
  stamp() {
    tone(190, 0.07, 'triangle', 0.16, 0);
    tone(880, 0.12, 'sine', 0.11, 0.06);
    tone(1174.7, 0.18, 'sine', 0.11, 0.13);
  },
  metro() {
    tone(523.25, 0.18, 'sine', 0.11, 0);
    tone(659.25, 0.18, 'sine', 0.11, 0.16);
    tone(783.99, 0.34, 'sine', 0.13, 0.32);
  },
  fate() {
    [440, 554.37, 659.25, 880].forEach((f, i) => tone(f, 0.24, 'triangle', 0.12, i * 0.085));
  },
  pop() {
    tone(587.3, 0.08, 'sine', 0.10, 0);
    tone(880, 0.14, 'sine', 0.11, 0.06);
  }
};
