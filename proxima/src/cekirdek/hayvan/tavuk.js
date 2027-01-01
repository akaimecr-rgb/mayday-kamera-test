// Tavuk sürüsü: toplu gezer, sesten dağılır, yemi izler. Biri menfeze sıkışır (oksijen düşer), sürü oksijen makinesini tüyler, yumurta bırakır.
import { D, de, kl, gec, git, atla, bosYer, rastYer, yakinOy, yemBul, tur, belaBasla, belaBit, belaVar, kucakla, uz2, don, serbest, it, kis } from './ortak.js';
import { ariza, suc, yercekimsiz } from '../sistemler.js';
const T = D.tavuk, YEM = ['saman', 'elma'], MAK = [-3.1, 0, 43];

export const BELA = {
  sikis: { uygun: O => O.s.oks > 45, bas(O) { const o = yakinOy(O, tur(O, 'tavuk')[0].p) ?? O.s.oy[0], L = D.menfez.map((m, i) => i).filter(i => i !== O.hy.sonMenfez).sort((a, b) => uz2(D.menfez[a].p, o.p) - uz2(D.menfez[b].p, o.p)), i = O.r.sec(L.slice(0, 2)); O.hy.sonMenfez = i; const m = D.menfez[i], n = tur(O, 'tavuk').filter(serbest).sort((a, b) => uz2(a.p, m.p) - uz2(b.p, m.p))[0]; if (!n) return belaBit(O, 'tavuk'); O.hy.aktif.id = n.id; n.mz = i; n.yeri = [m.p[0] - Math.sign(m.p[0]) * .5, 0, m.p[2]]; gec(n, 'menfeze', 'run'); O.hy.suru.h = bosYer(O, [m.p[0] * .5, 0, m.p[2]]); O.hy.suru.t = 25; } },
  tuy: { uygun: O => !O.s.mak.oks_makine.bozuk && O.s.sis.oksijen.acik, bas(O, n) { O.hy.suru.h = [...MAK]; O.hy.suru.t = 120; O.hy.suru.tuy = 0; O.hy.suru.kos = 1; de(O, 'tavuk_sicaga', n, { k: 'oks_makine' }); } },
  yumurtla: { uygun: O => O.hy.yum.length < T.yumurtaEnCok - 1, bas(O) { const o = yakinOy(O, tur(O, 'tavuk')[0].p); O.hy.suru.h = rastYer(O, (o ?? O.s.oy[0]).p[2], 4); O.hy.suru.t = 30; O.hy.suru.kos = 1; O.hy.suru.yum = 3; } },
};
export const bela = (O, n, ne) => { belaBasla(O, n, ne); BELA[ne].bas(O, n); };

/** Sürünün ortak aklı: nereye gidiyoruz, yem var mı, makine tüylendi mi */
export function suruAdim(O, dt) {
  const S = O.hy.suru, L = tur(O, 'tavuk'), B = L.filter(serbest); if (!L.length) return; S.t -= dt; S.tok = Math.max(0, S.tok - dt); S.kork = Math.max(0, S.kork - dt);
  const m = S.m = [0, 0, 0]; for (const n of B) { m[0] += n.p[0] / B.length; m[2] += n.p[2] / B.length; } if (!B.length) return;
  if (yercekimsiz(O)) { S.yem = null; if (belaVar(O, 'tavuk')) belaBit(O, 'tavuk'); return; }
  // yem: elinde saman/elma olan oyuncunun peşine düşer, yerdekini gagalar
  const o = !S.kork && !S.tok && oyYem(O, m), e = !S.kork && !S.tok && yemBul(O, m, T.yem, YEM); S.yem = null;
  if (o) { S.h = bosYer(O, [o.p[0] + Math.sin(o.yaw) * 1.1, 0, o.p[2] + Math.cos(o.yaw) * 1.1]); S.t = 2; S.kos = 1; S.yem = 'oy'; if (!S.izT) { S.izT = 1; de(O, 'tavuk_iz', L[0], { p: [...m], i: o.i }); } birakBela(O); }
  else if (e) { S.h = [e.p[0], 0, e.p[2]]; S.t = 2; S.yem = 'yer'; if (uz2(m, e.p) < 1.6) { S.ye = (S.ye ?? 0) + dt; if (S.ye > T.yemSure) { S.ye = 0; O.esyaSil(e); S.tok = T.tok; O.hy.bekle.tavuk = Math.max(O.hy.bekle.tavuk, T.tok); de(O, 'tavuk_doydu', L[0], { p: [...m] }); } } birakBela(O); }
  else { S.izT = 0; if (S.t <= 0) { S.kos = 0; S.t = O.r.ara(14, 28); const y = yakinOy(O, m, 60); S.h = O.r.sans(.45) && y ? rastYer(O, y.p[2], 5) : rastYer(O, m[2], 7); } }
  if (belaVar(O, 'tavuk', 'tuy')) { const k = B.filter(n => uz2(n.p, MAK) < 2.4).length; if (k >= 3) { const e = S.tuy; S.tuy += dt; if (!e) de(O, 'tavuk_tuy_basladi', B[0], { p: [...MAK] }); if (S.tuy > T.tuySure) { S.tuy = 0; if (ariza(O, 'oks_makine', 'sikisti', 'tavuk', 'tavuk_tuyu')) de(O, 'tavuk_tuyledi', B[0], { p: [...MAK] }); S.t = 0; belaBit(O, 'tavuk'); } } if (O.hy.aktif?.t > 110) belaBit(O, 'tavuk'); }
  if (belaVar(O, 'tavuk', 'yumurtla') && uz2(m, S.h) < 2.6) { for (const n of B) if (S.yum > 0 && n.hal === 'suru') { S.yum--; yumurtla(O, n); } if (S.yum <= 0 || O.hy.aktif.t > 40) belaBit(O, 'tavuk'); }
  if ((S.yumT -= dt) <= 0) { S.yumT = O.r.ara(...T.yumurtaAra); const n = O.r.sec(B); if (n.hal === 'suru' && O.hy.yum.length < T.yumurtaEnCok) yumurtla(O, n); }
}
const oyYem = (O, m) => yakinOy(O, m, T.yem, o => o.el && YEM.includes(O.esya(o.el)?.tur));
const birakBela = O => { if (belaVar(O, 'tavuk', 'tuy') || belaVar(O, 'tavuk', 'yumurtla')) belaBit(O, 'tavuk'); };
const yumurtla = (O, n) => { gec(n, 'yumurtla', 'lay_egg', true); };
/** Ani ses, kedi, bağırma: uzak metre içindekiler dağılır */
export function dagil(O, p, uzak, neden) { let k = 0; for (const n of tur(O, 'tavuk')) if (serbest(n) && uz2(n.p, p) < uzak && n.hal !== 'panik') { k++; n.yeri = null; n.kac = [n.p[0] - p[0], n.p[2] - p[2]]; gec(n, 'panik', 'panic'); n.t = -O.r.ara(0, .35); } if (k) { O.hy.suru.kork = 6; O.hy.suru.t = O.r.ara(6, 9); O.hy.suru.h = rastYer(O, p[2], 9); if (belaVar(O, 'tavuk', 'tuy') || belaVar(O, 'tavuk', 'yumurtla')) belaBit(O, 'tavuk'); if (k > 1) de(O, 'tavuk_dagildi', null, { p: [...p], n: k, neden, tur: 'tavuk' }); } return k; }

export const HAL = {
  suru(O, n, dt) {
    const S = O.hy.suru, a = n.no * 2.4 + (S.tur ?? 0), r = S.yem === 'yer' ? .55 + n.no % 3 * .22 : .5 + n.no * .24; n.yeri ??= null;
    if (S.no !== n.sNo || S.yem === 'oy') { n.sNo = S.no; n.yeri = null; } n.uyku = Math.max(0, (n.uyku ?? 0) - dt);
    if (!n.yeri) { n.yeri = [kis(S.h[0] + Math.sin(a) * r, -4.4, 4.4), 0, S.h[2] + Math.cos(a) * r]; n.yeri = bosYer(O, n.yeri); n.bekle = S.yem || S.kos ? 0 : O.r.ara(0, 2.5); }
    if ((n.bekle -= dt) > 0) return; const u = uz2(n.p, n.yeri);
    if (u > .3) { if (git(O, n, n.yeri, u > 4 || S.kos && u > 1 ? T.surus : S.yem ? 1 : T.yuru, dt, .25)) kl(n, 'idle'); if (n.t > 30) { n.t = 0; n.yeri = null; } }
    else { if (S.yem === 'yer') { don(n, S.h, dt); kl(n, 'peck'); } else if (n.klip !== 'peck' && n.klip !== 'sleep') kl(n, S.tok > 60 && n.no % 2 ? 'sleep' : 'peck'); if (!S.yem && n.klip === 'peck' && n.t > 6) { n.t = O.r.ara(0, 3); n.yeri = bosYer(O, [kis(S.h[0] + O.r.ara(-1.6, 1.6), -4.4, 4.4), 0, S.h[2] + O.r.ara(-1.6, 1.6)]); n.bekle = O.r.ara(0, 3); } }
  },
  panik(O, n, dt) { if (n.t < .55) { kl(n, 'panic'); return; } if (!n.yeri) { const [x, z] = n.kac ?? [0, 0], m = Math.hypot(x, z) || 1, g = O.r.ara(3, 6.5); n.yeri = bosYer(O, [kis(n.p[0] + x / m * g + O.r.ara(-2, 2), -4, 4), 0, kis(n.p[2] + z / m * g + O.r.ara(-2.5, 2.5), -27, 45)]); } if (git(O, n, n.yeri, T.kos, dt, .3) || n.t > 5) { n.yeri = null; gec(n, 'suru', 'idle'); } },
  yumurtla(O, n) { if (!n.asama && n.t > 1.82) { n.asama = 1; const y = { id: 'yum' + ++O.s.sayac, p: [n.p[0] - Math.sin(n.yaw) * .075, 0, n.p[2] - Math.cos(n.yaw) * .075], k: 0, t: 0, i: O.s.t }; O.hy.yum.push(y); if (O.hy.yum.length > T.yumurtaEnCok) O.hy.yum.shift(); de(O, 'yumurta', n); } if (n.t > 3.6) { n.yeri = null; gec(n, 'suru', 'idle'); } },
  menfeze(O, n, dt) {
    if (n.t > 40) { gec(n, 'suru', 'idle'); belaBit(O, 'tavuk'); return; } const m = D.menfez[n.mz];
    if (git(O, n, n.yeri, T.surus, dt, .45)) { atla(O, n, m.p, .4, 'flap'); n.yaw = m.yon; gec(n, 'sikis'); de(O, 'tavuk_sikisti', n, { k: 'oksijen' }); suc(O, 'tavuk', 'tavuk_sikisti'); }
  },
  sikis(O, n, dt) { const m = D.menfez[n.mz]; n.p = [...m.p]; n.yaw = m.yon; kl(n, 'squeeze'); if (n.t > T.sikisUyar) O.s.oks = Math.max(0, O.s.oks - T.sikisOks * dt); if (n.t > T.sikisEnCok || yercekimsiz(O)) cikar(O, n); },
};
/** Menfezden fırlar */
export function cikar(O, n, o) { const m = D.menfez[n.mz], y = o ? Math.atan2(o.p[0] - m.p[0], o.p[2] - m.p[2]) : m.yon; n.p = [m.p[0] + Math.sin(m.yon) * .3, m.p[1], m.p[2]]; n.mz = null; n.yeri = null; n.v = [Math.sin(y) * 2.4, 2.6, Math.cos(y) * 2.4]; gec(n, yercekimsiz(O) ? 'uc' : 'ucus', 'flap'); de(O, 'tavuk_cikti', n, { i: o?.i ?? null }); belaBit(O, 'tavuk'); }
export const ayir = (O, dt) => { const L = tur(O, 'tavuk').filter(serbest); for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { const a = L[i], b = L[j], dx = a.p[0] - b.p[0], dz = a.p[2] - b.p[2], u = Math.hypot(dx, dz); if (u < .32 && a.p[1] < .1 && b.p[1] < .1) { const k = (.32 - u) * Math.min(1, dt * 6) / (u || 1), x = (dx || .01) * k, z = (dz || .01) * k; a.p[0] += x; a.p[2] += z; b.p[0] -= x; b.p[2] -= z; it(a.p, .14, O.h.kutular, true, .1, .4); it(b.p, .14, O.h.kutular, true, .1, .4); } } };

export function yumurtaAdim(O, dt) {
  for (const y of [...O.hy.yum]) { y.t += dt; if (y.k ? y.t > 25 : y.t > 160) { O.hy.yum.splice(O.hy.yum.indexOf(y), 1); continue; } if (yercekimsiz(O)) continue;
    for (const o of O.s.oy) if (o.yer === 'ic' && !(o.olu > 0) && !(o.sersem > 0) && o.p[1] < .1 && o.hiz > 1 && uz2(o.p, y.p) < .32) { if (y.k && !o.kosuyor) continue; y.k = 1; y.t = 0; O.sersemlet(o, 1.7, 'kaydi'); de(O, 'yumurta_kaydi', null, { p: [...y.p], i: o.i }); suc(O, 'tavuk', 'yumurta', { i: o.i }); break; } }
}
export function aday(O, n, o, e, ek) {
  if (n.hal === 'sikis') { ek('h_cikar_' + n.id, [n.p[0], n.p[1] + .1, n.p[2]], [e ? 'et_h_cikar_dolu' : 'et_h_cikar'], e ? 0 : T.cikar, e ? null : 'pull', e ? null : () => cikar(O, n, o), { erisim: 2.2, onem: .12, yakin: 1.3 }); return; }
  if (e?.tur === 'saman' || e?.tur === 'elma') return; if (e) ek('h_kis_' + n.id, [n.p[0], n.p[1] + .25, n.p[2]], ['et_h_kis'], .3, 'wave', () => dagil(O, n.p, 4, 'kis'), { onem: -.12 });
  else ek('h_kucak_' + n.id, [n.p[0], n.p[1] + .25, n.p[2]], ['et_h_kucak', { k: 'tavuk' }], T.kucak, 'push_button', () => kucakla(O, n, o), { onem: -.08 });
}
export const sorun = (O, n, ek) => { if (n.hal === 'sikis') ek(n, 74, 'so_h_sikisti'); };
