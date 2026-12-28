// Porta de window.BzSfx (js/app.js do www): sons gerados com Web Audio, sem ficheiros. Mesmas chaves (bz_sfx, bz_sfx_vol).
// nota: [frequência Hz, início s, duração s, ganho, tipo, frequência final]
const SEQ = {
  tap: [[1700, 0, 0.035, 0.045, 'sine']],
  pop: [[520, 0, 0.07, 0.09, 'sine', 820]],
  close: [[700, 0, 0.07, 0.07, 'sine', 430]],
  like: [[640, 0, 0.08, 0.13, 'sine', 960], [1280, 0.07, 0.15, 0.09, 'sine']],
  unlike: [[520, 0, 0.08, 0.07, 'sine', 360]],
  cart: [[880, 0, 0.07, 0.12, 'sine'], [1175, 0.08, 0.07, 0.12, 'sine'], [1760, 0.17, 0.22, 0.1, 'sine']],
  ok: [[784, 0, 0.1, 0.11, 'sine'], [1047, 0.1, 0.2, 0.11, 'sine']],
  warn: [[466, 0, 0.09, 0.1, 'triangle'], [466, 0.13, 0.1, 0.1, 'triangle']],
  err: [[330, 0, 0.13, 0.11, 'triangle', 262], [247, 0.13, 0.2, 0.11, 'triangle', 196]],
  send: [[700, 0, 0.07, 0.1, 'sine', 1150]],
  msg: [[880, 0, 0.07, 0.12, 'sine'], [1318, 0.07, 0.13, 0.09, 'sine']],
  notif: [[988, 0, 0.09, 0.11, 'sine'], [1319, 0.1, 0.18, 0.11, 'sine']],
  follow: [[587, 0, 0.08, 0.11, 'sine'], [880, 0.08, 0.08, 0.11, 'sine'], [1175, 0.16, 0.16, 0.1, 'sine']],
  info: [[880, 0, 0.09, 0.09, 'sine', 988]],
};
const GAP = { tap: 120, pop: 250, close: 250, like: 160, unlike: 160, cart: 500, ok: 500, warn: 500, err: 500, send: 250, msg: 500, notif: 700, follow: 400, info: 500 };
const NIVEIS = { low: 0.28, mid: 0.5, high: 0.85 };
let ctx = null, mestre = null, ultimo = {}, ultimoQualquer = 0;

const ler = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
export const sonsLigados = () => ler('bz_sfx') !== '0';
export const volumeSons = () => (NIVEIS[ler('bz_sfx_vol')] ? ler('bz_sfx_vol') : 'mid');

function preparar() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  mestre = ctx.createGain(); mestre.gain.value = NIVEIS[volumeSons()];
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.5;
  const comp = ctx.createDynamicsCompressor();
  try { comp.threshold.value = -18; comp.knee.value = 24; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18; } catch {}
  mestre.connect(lp); lp.connect(comp); comp.connect(ctx.destination);
  return ctx;
}
// O áudio só arranca depois de um toque: chamado no primeiro pointerdown/tecla.
export function desbloquearSons() { try { if (preparar() && ctx.state === 'suspended') ctx.resume(); } catch {} }

function nota(freq, fim, t, dur, ganho, tipo, subida) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo; o.frequency.setValueAtTime(freq, t);
  if (fim) o.frequency.exponentialRampToValueAtTime(fim, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(ganho, t + subida); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(mestre); o.start(t); o.stop(t + dur + 0.03);
}

export function tocar(k) {
  if (typeof window === 'undefined' || !SEQ[k] || !sonsLigados() || document.hidden) return;
  const agora = Date.now();
  if (ultimo[k] && agora - ultimo[k] < GAP[k]) return;
  if (k === 'ok' && agora - ultimoQualquer < 700) return;
  if (k === 'tap' && agora - ultimoQualquer < 300) return;
  try {
    if (!preparar()) return;
    if (ctx.state === 'suspended') ctx.resume();
    ultimo[k] = agora; ultimoQualquer = agora;
    for (const [f, ini, dur, ganho, tipo, fim] of SEQ[k]) {
      const t = ctx.currentTime + ini;
      nota(f, fim, t, dur, ganho, tipo, 0.012);
      if (tipo !== 'triangle' && f < 2400) nota(f * 2, fim ? fim * 2 : 0, t, dur * 0.7, ganho * 0.16, 'sine', 0.01);
    }
  } catch {}
}
export function ligarSons(v) { gravar('bz_sfx', v ? '1' : '0'); if (v) { desbloquearSons(); tocar('notif'); } }
export function definirVolume(n) {
  if (!NIVEIS[n]) return;
  gravar('bz_sfx_vol', n);
  if (mestre) mestre.gain.value = NIVEIS[n];
  desbloquearSons(); ultimo = {}; ultimoQualquer = 0; tocar('ok');
}
