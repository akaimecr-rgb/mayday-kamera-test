// Yapay pilot: birkaç dümen hareketini ileri doğru dener, en boş olanı seçer. Botlar ve dümen kilidi kullanır.
import { A } from './ayar.js';
import { bosluk, cekim } from './desen.js';
import { dumenAdim, parcalar } from './index.js';
import { inisHat } from './inis.js';
const YON = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.8, .8], [-.8, .8], [.8, -.8], [-.8, -.8]], K = [0, 0];
function dene(u, L, yon, sure, ufuk, R) {
  const q = { x: u.x, y: u.y, vx: u.vx, vy: u.vy, yatis: u.yatis, yunus: u.yunus, by: u.by, bp: u.bp }, dt = 1 / 11, V = Math.max(.25, u.hiz) * A.HIZ; const Ku = L.kuyu; let z = u.z, c = 0, t = 0, j = 0;
  while (t < ufuk) { if (Ku) cekim(Ku, z, q.x, q.y, K); const g = t < sure ? yon : YON[0]; dumenAdim(q, g[0], g[1], dt, Ku ? K : null); z += V * dt; t += dt; while (j < L.length && L[j].z < z - V * dt - 4) j++; for (let i = j; i < L.length && L[i].z < z + 4; i++) { const e = L[i], b = bosluk(e, q.x, q.y, 0, R); if (b < 4.5) c += (4.5 - b) * (b < 0 ? 14 : 3) * (1.6 - t / ufuk); } }
  return c + Math.hypot(q.x / 30, q.y / 18) ** 2 * 1.2 + (sure > 0 ? .25 + sure * .1 : 0) + (Math.abs(q.x) > A.sinir[0] - 6 ? 30 : 0) + (Math.abs(q.y) > A.sinir[1] - 4 ? 30 : 0);
}
/** Dümendeki botun basacağı tuşlar. acemi: geç karar, dar ufuk, arada yanlış. */
export function ucusBot(O, no = 0, acemi = false) {
  const u = O.s.ucus, h = (O._ucB ??= {}), b = (h[no] ??= { t: 0, g: [0, 0], n: 0 }), R = { yan: 0, ileri: 0, dikey: 0, kos: false }; if (!u) return R; const t = u.sn;
  if (t >= b.t || t < b.t - 2) {
    b.t = t + (acemi ? .5 : .15); b.n++;
    if (u.tur === 'inis') { const [hx, hy] = inisHat(u, Math.max(0, u.h - u.v * .012)), ek = acemi ? 1.15 : .95, f = (e, v) => { const k = e - v * ek; return Math.abs(k) < 1.5 ? 0 : Math.max(-1, Math.min(1, k / 7)); }; b.g = [f(hx - u.x, u.vx), f(hy - u.y, u.vy)]; b.d = u.v > (u.h < .1 ? .3 : u.isi > .6 ? .85 : acemi ? 1.15 : 1.02) ? 1 : 0; }
    else { const P = parcalar(O), ufuk = acemi ? 2.1 : 4.4, V = Math.max(.3, u.hiz) * A.HIZ, L = P.filter(e => e.z > u.z - 5 && e.z < u.z + V * ufuk + 60 && e.k !== 'delik').sort((a, b) => a.z - b.z), Ra = A.R * (O.yeni?.('gunes_kanadi') ? 1.15 : 1); let en = 1e9; if (!L.length) { b.g = Math.abs(u.x) > 14 ? [-Math.sign(u.x) * .5, 0] : Math.abs(u.y) > 9 ? [0, -Math.sign(u.y) * .5] : YON[0]; if (Math.abs(u.vx) + Math.abs(u.vy) > 6) b.g = YON[0]; } else { L.kuyu = P.some(e => e.k === 'kuyu') ? P : null; for (const y of YON) for (const s of y === YON[0] ? [0] : [.45, 1, 1.8, 2.8]) { const c = dene(u, L, y, s, ufuk, Ra); if (c < en) { en = c; b.g = y; } } } if (L.length && acemi && (b.n * 7919 + (u.tohum | 0)) % 11 === 0) { b.g = YON[1 + b.n % 8]; b.t = t + .9; } b.d = 0; }
  }
  R.yan = b.g[0]; R.ileri = b.g[1]; R.dikey = b.d; if (u.tur !== 'inis') R.dikey = u.gaz < (acemi ? .66 : .7) ? 1 : 0; return R;
}
