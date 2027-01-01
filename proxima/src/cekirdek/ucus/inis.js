// Proxima'ya iniş: ışıklı hattı izle (sapınca ısınır), fren yakıtını saklayıp sonda kullan. u.h 1→0 yükseklik, u.v düşüş hızı (1 = olağan).
import { Rasgele } from '../rasgele.js';
import { A } from './ayar.js';
const C = (x, a, b) => Math.max(a, Math.min(b, x));
export function inisKur(u, e) { Object.assign(u, { tur: 'inis', h: 1, v: 1, fren: e.fren ?? 1, isi: 0, kop: 0, frende: false, rx: 0, ry: 0, rt: 3, indi: null, bant: 0 }); return u; }
/** Hedef çizgisinin h yüksekliğindeki yeri. */
export function inisHat(u, h) { const f = (u.tohum % 97) * .31, k = C(h * 1.35, 0, 1) * C((1 - h) * 9, 0, 1), t = (1 - h) * 6.283; return [(Math.sin(t * 2.3 + f) * 19 + Math.sin(t * 4.1 + f * 2) * 7) * k, (Math.sin(t * 1.9 + f * 1.7) * 10 + Math.sin(t * 3.7 + f) * 4) * k]; }
/** Atmosferin yakıcılığı 0..1 */
export const inisAtes = h => C((.97 - h) * 9, 0, 1) * C((h - .18) * 4, 0, 1);
export function inisAdim(O, u, g, dt, r) {
  if (u.indi) return; const I = A.inis, at = inisAtes(u.h), al = C((.5 - u.h) * 3, 0, 1); u.frende = false;
  const ister = (g.dikey > 0 || g.kos) && u.fren > 0; if (ister) { u.fren = Math.max(0, u.fren - dt / I.fren); u.frende = true; if (u.fren <= 0) O.de?.('ucus_fren_bitti', {}); }
  u.gaz = ister ? 1 : 0; u.v = C(u.v + (I.cek * (.8 + al * .5) - (ister ? I.itki * (.75 + .5 * C(u.v, 0, 1.4)) : 0)) * dt, I.az, I.en); u.hiz = u.v; u.h = Math.max(0, u.h - u.v / (u.sure * .9) * dt); u.kalan = u.uzak * u.h;
  u.rt -= dt; if (u.rt <= 0) { u.rt = r.ara(2.2, 5); const a = r.bir() * 6.283, k = r.ara(4, 10) * (.35 + .65 * Math.max(at, al * .8)); u.rx = Math.cos(a) * k; u.ry = Math.sin(a) * k * .7; } const s = Math.exp(-dt * .9); u.rx *= s; u.ry *= s;
  const [hx, hy] = inisHat(u, u.h), uz = Math.hypot(u.x - hx, u.y - hy); u.sap = uz; const d = C((uz - I.izin) / 20, 0, 1); u.isi = C(u.isi + (at * (.075 * d + .1 * Math.max(0, u.v - 1.05) + .012) - (.022 + (1 - at) * .05) * (d > .3 ? .4 : 1)) * dt, 0, 1);
  if (u.isi >= 1) { u.isi = .4; u.kop++; const yer = r.bir() < .5 ? 'sag' : 'sol'; u.rx += yer === 'sag' ? 14 : -14; O.de?.('ucus_kopma', { n: u.kop, yer }); O.ucusCarpti?.(.3 + .05 * u.kop, yer); u.carpN++; u.carpG = .5; u.carpY = yer; u.it = [yer === 'sag' ? -5 : 5, 2, 3]; }
  if (u.h <= 0) { const guc = C((u.v - I.son) / 1.15 + Math.max(0, uz - 8) / 70 + u.kop * .05 + Math.abs(u.yatis) * .15, 0, 1); u.indi = { guc: Math.round(guc * 100) / 100 }; u.hiz = 0; u.vx = u.vy = 0; u.carpN++; u.carpG = .3 + guc * .7; u.carpY = 'alt'; u.it = [0, 4 + 5 * guc, -4 * guc]; O.de?.('ucus_indi', u.indi); }
}
