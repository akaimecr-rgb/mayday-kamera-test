// Hava kilidi: iç kapı, oda (basınç), dış kapı. Sıra kendiliğinden işler; iki kapı aynı anda açılmaz, yalnız ZORLA açar ve gemi emer. Oda gemi içiyle aynı koordinatta: x 5,3..8, z -4..0.
import { kis, uz2 } from './geo.js';
import { kayit, suc, sars, yercekimsiz } from './sistemler.js';

export const ODA = { x0: 5.3, x1: 8, z0: -4, z1: 0, tavan: 2.75, kz0: -2.9, kz1: -1.1, esik: 4.66 };
/** Yeni sefer: iç kapı açık durur, oda basınçlı. */
export const kilitKur = s => { s.hk = { ic: 1, dis: 0, bas: 1, is: null, zor: false, kim: null, i: null }; };
export const odada = o => o.yer === 'ic' && o.p[0] > 5.2;
export const odadakiler = O => O.s.oy.filter(o => odada(o) && !(o.olu > 0));
/** Kalkış öncesinde ve yanaşınca kilit salona bağlıdır, çalışmaz. */
export const kilitBagli = O => O.s.evre === 'istasyon' || O.s.evre === 'kalkis' || !!O.s.ist;
const disVar = O => O.s.oy.some(o => o.yer === 'dis' && !(o.olu > 0));

/** ne: 'dis' (boşalt, dışı aç) | 'ic' (doldur, içi aç) | 'zor' (ikisini birden aç). Dönen: oldu mu. */
export function kilitIste(O, ne, kim = 'sen') {
  const s = O.s, K = s.hk; if (kilitBagli(O)) { O.de('red', { neden: 'kilit_bagli' }); return false; }
  if (ne === 'dis' && !yercekimsiz(O) && !disVar(O)) { O.de('red', { neden: 'halka_donuyor' }); return false; } // halka dönerken kendiliğinden açılmaz; dışarıda biri varsa açılır
  if (ne === 'dis' && !K.zor && (K.is === 'dis' || K.dis > .9) || ne === 'ic' && !K.zor && !K.is && K.ic > .9) return false;
  if (s.kilit && ne !== 'zor') s.kilit = null; K.kim = kim; K.i = kim === 'sen' ? O.aktor ?? null : null;
  if (ne === 'zor') { K.zor = true; K.is = null; suc(O, kim, 'kilit_zorladi', { i: K.i }); sars(O, .5, 'kilit'); } else { K.zor = false; K.is = ne; }
  kayit(O, 'hk_' + ne, { kim }); O.de('kilit_' + ne, { p: O.yer('hava_kilidi') }); return true;
}
export function kilitAdim(O, dt) {
  const s = O.s, K = s.hk, D = O.d.kilit, e = { ic: K.ic, dis: K.dis, bas: K.bas }; if (!K) return;
  if (kilitBagli(O)) { K.ic = 1; K.dis = 0; K.bas = 1; K.is = null; K.zor = false; return; }
  if (K.zor) { K.ic = Math.min(1, K.ic + dt * 1.5); K.dis = Math.min(1, K.dis + dt * 1.5); K.bas = Math.max(.1, K.bas - dt); s.oks = Math.max(0, s.oks - D.hava * dt); s.govde -= D.govde * dt; s.sarsinti = Math.max(s.sarsinti, .3); esyaEm(O, dt); }
  else if (K.is === 'dis') { if (K.ic > 0) K.ic = Math.max(0, K.ic - dt / D.kapi); else if (K.bas > 0) K.bas = Math.max(0, K.bas - dt / D.basinc); else if ((K.dis = Math.min(1, K.dis + dt / D.kapi)) >= 1) K.is = null; }
  else if (K.is === 'ic') { if (K.dis > 0) K.dis = Math.max(0, K.dis - dt / D.kapi); else if (K.bas < 1) K.bas = Math.min(1, K.bas + dt / D.basinc); else if ((K.ic = Math.min(1, K.ic + dt / D.kapi)) >= 1) K.is = null; }
  if (e.dis === 0 && K.dis > 0) { O.de('kilit_kapi', { ne: 'dis', acik: true }); hayvanKacar(O, K.zor ? 9 : 4.5); } if (e.dis > 0 && K.dis === 0) O.de('kilit_kapi', { ne: 'dis', acik: false }); if (e.ic === 0 && K.ic > 0) O.de('kilit_kapi', { ne: 'ic', acik: true }); if (e.ic === 1 && K.ic < 1) O.de('kilit_kapi', { ne: 'ic', acik: false });
  if (e.bas !== K.bas && (e.bas === 1 || e.bas === 0)) O.de('kilit_basinc', { yon: K.bas < e.bas ? -1 : 1 });
  // giysisiz içerideyken boşaldı
  if (K.bas < .35) for (const o of odadakiler(O)) if (!o.giysi) { const kendi = K.kim === 'sen' && K.i === o.i; if (O.yarala(o, D.vakum * dt, 'vakum')) { kayit(O, 'vakum', { kim: K.kim ?? 'gemi', i: K.i, h: o.i }); suc(O, K.kim ?? 'sen', kendi ? 'vakum_kendi' : 'vakum', { i: K.i }); } }
}
/** Zorla açık kilide doğru emiş ivmesi (yalnız geçitte ve odada). */
export function emis(O, p) { const K = O.s.hk; if (!K?.zor || K.dis < .5 || K.ic < .5 || p[2] < -6 || p[2] > 2) return null; const G = O.d.kilit.emis, dx = Math.max(.5, 8.4 - p[0]), dz = p[0] < 5.4 ? -2 - p[2] : 0, u = Math.hypot(dx, dz) || 1, g = G * kis(1.25 - (5 - Math.min(5, p[0])) / 11, .3, 1.25) * (p[0] > 4.6 ? 1.7 : 1); return [dx / u * g, dz / u * g]; }
/** Dış kapı açılırken kilidin yanında başıboş süzülen hayvan da dışarı gider: önce inek. */
function hayvanKacar(O, R) { const s = O.s, n = s.inek, yk = p => uz2(p, [5, 0, -2]) < R; if (!n.yok && !n.disarida && n.hal !== 'cek' && (yk(n.p) || n.yuz?.faz === 'kilit' && uz2(n.p, [5, 0, -2]) < 14)) { O.hayvanDisari('inek'); return; } const h = (s.hayvan ?? []).find(h => !h.tas && h.hal !== 'dis' && yk(h.p)); if (h) O.hayvanDisari(h.id); }
function esyaEm(O, dt) { const s = O.s, K = s.hk; if (K.dis < .6 || (K.emT = (K.emT ?? 0) - dt) > 0) return; K.emT = .45; let en = null, eu = 6; for (const e of s.esya) if (!e.el && !e.kemer && !e.dis && !e.yolcu) { const u = uz2(e.p, [5, 0, -2]); if (u < eu) { eu = u; en = e; } } if (en) uzayaAt(O, en); }
/** Eşya dışarı uçar: artık dış uzayda, geminin yanında süzülür. */
export function uzayaAt(O, e) { const g = O.h.v.dis.giris; e.dis = true; e.havada = true; e.p = [g[0] + .5, g[1] + 1 + O.r.ara(-.3, .8), g[2] + O.r.ara(-.6, .6)]; e.v = [O.r.ara(.5, 1.4), O.r.ara(-.15, .3), O.r.ara(-.3, .3)]; O.de('uzaya', { id: e.id, tur: e.tur }); }
/** Gemi içindeki oyuncunun kilit bölgesindeki sınırı. true: bu bölge halletti, olağan duvar sınırı uygulanmaz. */
export function kilitSinir(O, o, once) {
  const K = O.s.hk, p = o.p, r = O.d.oyuncu.yaricap, E = ODA; if (!K || p[0] <= E.esik && once[0] <= E.esik) return false;
  const kz = [E.kz0 + r * .62, E.kz1 - r * .62], acik = K.ic > .6, dolu = once[0] <= 5.2 && O.s.oy.filter(q => q.i !== o.i && odada(q) && !(q.olu > 0)).length >= O.d.kilit.kisi;
  if (once[0] <= E.esik) { if (!acik || kilitBagli(O) || p[2] < kz[0] - .12 || p[2] > kz[1] + .12) return false; if (dolu) { if (!o.doluT || O.s.t - o.doluT > 3) { o.doluT = O.s.t; O.de('red', { neden: 'kilit_dolu', i: o.i }); } return false; } }
  if (p[0] < E.x0 + r) { // kapı eşiği
    if (!acik) { if (p[0] < 5.12) { p[0] = Math.min(p[0], E.esik); return false; } p[0] = E.x0 + r; p[2] = kis(p[2], E.z0 + r, E.z1 - r); } else { if (p[0] > E.esik || once[0] > E.esik) p[2] = kis(p[2], kz[0], kz[1]); }
  } else p[2] = kis(p[2], E.z0 + r, E.z1 - r);
  const cik = K.dis > .8 && p[2] > kz[0] - .1 && p[2] < kz[1] + .1; if (!cik) p[0] = Math.min(p[0], E.x1 - r); else if (p[0] > E.x1 && !O.tahmin) { O.disariCik(o); return true; }
  const T = E.tavan - O.d.oyuncu.boy; if (p[1] > T) { p[1] = T; if (o.v[1] > 0) o.v[1] *= -.2; }
  return true;
}
