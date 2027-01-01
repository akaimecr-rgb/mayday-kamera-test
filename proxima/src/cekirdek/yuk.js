// YÜKLEME: rıhtımdaki yükü elle taşı, sürükle, at; kırmızı kapıdan geçen bant gemiye alır. Ne yüklediysen sefer o olur. Durum `s.ist.yuk`, seçilen `s.yukL`. Sayılar veri/yuk.json.
import { it, kis, uz2 } from './geo.js';
import { suc } from './sistemler.js';

const D = O => O.V.yuk;
export const yukTur = y => (y.tur === 'yolcu' ? 'yolcu' : y.tur);
export const yukPuan = (O, y) => (y.huy && D(O).huyPuan[y.huy]) || D(O).tur[y.tur].puan;
/** Dolu yer sayısı. */
export const doluYer = O => (O.s.yukL ?? []).reduce((a, y) => a + (y.kendi ? 0 : D(O).tur[y.tur].yer), 0);
export function yukKur(O) {
  const s = O.s, R = s.deste.rihtim, r = O.r, K = [...D(O).yerler]; for (let i = K.length - 1; i > 0; i--) { const j = Math.floor(r.bir() * (i + 1)); [K[i], K[j]] = [K[j], K[i]]; } const F = O.h.v.ist.fidan.p, L = [{ id: 'agac', tur: 'agac', p: [F[0], .46, F[2]] }], ek = x => { const q = K.pop(); if (q) L.push({ ...x, p: [q[0], 0, q[1]] }); };
  for (const h of R.hayvan) ek({ id: h, tur: h }); for (const y of R.yolcu) ek({ id: 'yolcu' + y.no, tur: 'yolcu', no: y.no, huy: y.huy }); R.mal.forEach((m, i) => ek({ id: m + i, tur: m })); for (const y of L) Object.assign(y, { kim: null, v: null, yaw: Math.round(r.ara(-3, 3) * 10) / 10 }); s.ist.yuk = L; s.yukL = [];
  for (const y of s.yolcu) if (R.yolcu.some(q => q.no === y.no)) { y.gitti = true; y.rihtim = true; } s.deste.hayvan = []; Object.assign(s.inek, { yok: true, p: [0, -50, 0], aclik: 0 });
}
const bul = (O, id) => O.s.ist?.yuk.find(y => y.id === id);
/** Elindeki yük (salonda). */
export const eldeki = (O, o) => (o.hat?.startsWith('y_') ? bul(O, o.hat.slice(2)) : null);
/** Yükün yürüyüşe etkisi: ağır yük yavaştır; yanında arkadaşın varsa birlikte itersiniz. */
export function yukHiz(O, o) { const y = eldeki(O, o); if (!y) return 1; const k = D(O).tur[y.tur].kg; return k === 2 && O.s.oy.some(q => q !== o && q.yer === 'ist' && uz2(q.p, o.p) < 2.3 && !q.hat) ? D(O).ikiHiz : D(O).hiz[k]; }
export function yukAdaylar(O, o, ek) {
  const S = O.s.ist; if (o.hat) return; for (const y of S.yuk) if (y.kim == null && uz2(y.p, o.p) < 3) { const T = D(O).tur[y.tur], a = y.tur === 'agac'; ek('yuk_' + y.id, [y.p[0], y.p[1] + (a ? .2 : .6), y.p[2]], a ? ['et_fidan_kaldir'] : ['et_yuk', { k: 'yk_' + y.tur, q: y.huy ? 'h_' + y.huy : '', n: T.yer }], T.kg === 2 ? .9 : .4, 'push_button', () => { if (y.kim != null) return; y.kim = o.i; y.v = null; o.hat = 'y_' + y.id; y.kacT = y.tur === 'maymun' ? O.r.ara(4, 7) : null; O.de('hat_aldi', { k: y.id, tur: y.tur }); }, { erisim: 2.5, yakin: 1.6, enAz: .75, onem: a ? .05 : 0 }); }
}
/** Bırak (guc 0) ya da at. */
export function yukBirak(O, o, guc = 0) {
  const y = eldeki(O, o); o.hat = null; if (!y) return; y.kim = null; const k = D(O).at[D(O).tur[y.tur].kg], c = Math.cos(o.pitch), h = guc ? (3 + 7 * guc) * k : .6, d = [-Math.sin(o.yaw), -Math.cos(o.yaw)]; y.p = [o.p[0] + d[0] * .8, guc ? .9 : .25, o.p[2] + d[1] * .8]; y.v = [d[0] * h * c + o.v[0], guc ? 1.2 + Math.sin(o.pitch) * h + 1.6 * k : 0, d[1] * h * c + o.v[2]]; y.atan = o.i; O.de(guc ? 'firlatti' : 'birakti', { i: o.i, id: y.id, tur: y.tur });
}
/** Banda ulaştı: gemiye girer ya da yer yoksa geri gelir. */
function yukle(O, y, i, kendi) {
  const s = O.s, T = D(O).tur[y.tur], S = s.ist; if (!kendi && y.tur !== 'agac' && doluYer(O) + T.yer > D(O).sinir) { y.v = [3.4, 2, O.r.ara(-1, 1)]; y.p = [20.9, .6, -2]; O.de('yuk_dolu', { i }); O.mesaj('yu_dolu'); return false; }
  S.yuk.splice(S.yuk.indexOf(y), 1); if (y.tur === 'agac') { s.fidan.hal = 'esya'; O.esyaEkle({ id: 'fidan', tur: 'fidan', p: [2.6, .6, -2.2], havada: true }); O.mesaj('fi_gemide'); } else { s.yukL.push({ id: y.id, tur: y.tur, no: y.no, huy: y.huy, i: i ?? null, ...(kendi ? { kendi: 1 } : {}) }); if (y.tur === 'yolcu') { const q = s.yolcu[y.no - 1]; q.gitti = false; q.rihtim = false; } const V = D(O).ver[y.tur]; if (V) O.ganimet(y.tur, V, i); } O.de('yuklendi', { id: y.id, tur: y.tur, huy: y.huy ?? null, i: i ?? null, dolu: doluYer(O) }); return true;
}
/** İnek her seferde gelir: yüklemeyi unutursan kalkıştan hemen önce kendi yürür, biner. Yer kaplamaz, puanı yoktur, belası vardır. */
function inekYuru(O, y, dt) {
  const S = O.s.ist, I = O.h.v.ist, a = y.p[0] > I.sinir[0] + 1 && Math.abs(y.p[2] + 2) > .6 && y.p[0] > I.tunelX + 2.6 ? [I.tunelX + 2.4, -2] : [I.tunelX - .6, -2], dx = a[0] - y.p[0], dz = a[1] - y.p[2], u = Math.hypot(dx, dz) || 1, k = Math.min(u, Math.max(1.8, (Math.hypot(y.p[0] - I.tunelX, y.p[2] + 2) + 2) / Math.max(.3, S.t - .8)) * dt) / u; if (!y.yuru) { y.yuru = 1; y.v = null; O.de('inek_yuruyor', { p: [...y.p] }); }
  y.p = [y.p[0] + dx * k, 0, y.p[2] + dz * k]; y.yaw = Math.atan2(dx, dz); if (y.p[0] < I.tunelX) inekBindi(O, y);
}
function inekBindi(O, y) { yukle(O, y, null, true); O.de('inek_bindi', {}); O.mesaj('yu_inek_kendi'); }
export function yukAdim(O, dt) {
  const S = O.s.ist, I = O.h.v.ist; for (const y of [...S.yuk]) {
    if (y.tur === 'inek' && y.kim == null && S.t < D(O).inekYuru) { inekYuru(O, y, dt); continue; }
    if (y.kim != null) { const o = O.s.oy[y.kim]; if (!o || o.yer !== 'ist' || o.hat !== 'y_' + y.id || o.olu > 0) { y.kim = null; y.v = [0, 0, 0]; if (o?.hat === 'y_' + y.id) o.hat = null; continue; } const T = D(O).tur[y.tur], g = o.govde, ck = y.tur === 'inek' ? -.75 : 0, u = ck ? 2 : T.kg === 2 ? 1.5 : .5; /* inek yanda yularla yürür, kapsül önden itilir */ y.p = [o.p[0] + Math.sin(g + ck) * u, T.kg === 2 ? 0 : .55, o.p[2] + Math.cos(g + ck) * u]; y.yaw = g;
      if (y.kacT != null && (y.kacT -= dt) <= 0) { o.hat = null; y.kim = null; y.v = [O.r.ara(-2.5, 2.5), 3.4, O.r.ara(-2.5, 2.5)]; O.de('yuk_kacti', { id: y.id, i: o.i, p: [...y.p] }); O.mesaj('yu_maymun'); continue; }
      if (o.p[0] < I.tunelX - 1.2) { o.hat = null; y.kim = null; if (!yukle(O, y, o.i)) O.sersemlet(o, .5, 'cekti'); } continue; }
    if (!y.v) continue; y.v[1] -= 9.8 * dt; for (let k = 0; k < 3; k++) y.p[k] += y.v[k] * dt; if (it(y.p, .38, O.h.istKutular, true, y.p[1] + .1, y.p[1] + .6)) { y.v[0] *= .5; y.v[2] *= .5; } const tun = y.p[0] < I.tunelX; y.p[0] = kis(y.p[0], I.sinir[0], I.sinir[1] - .5); y.p[2] = tun ? kis(y.p[2], -2.7, -1.3) : kis(y.p[2], I.sinir[2] + .5, I.sinir[3] - .5);
    if (y.p[1] <= 0) { y.p[1] = 0; if (y.v[1] < -2.5) { O.de('carpma', { id: y.id, tur: y.tur, hiz: -y.v[1], p: [...y.p] }); y.v[1] *= -.3; } else y.v[1] = 0; const k = Math.exp(-dt * 3.4); y.v[0] *= k; y.v[2] *= k; } if (tun) { yukle(O, y, y.atan); continue; } if (y.p[1] === 0 && Math.hypot(...y.v) < .15) y.v = null;
  }
}
/** Kalkış: yüklenenler geminin gerçeği olur. */
export function yukKalkis(O) {
  const s = O.s, kal = s.ist?.yuk.find(y => y.tur === 'inek'); if (kal) inekBindi(O, kal); const L = s.yukL, ad = L.filter(y => ['inek', 'tavuk', 'maymun', 'kedi', 'kopek'].includes(y.tur)).map(y => y.tur); s.deste.hayvan = ad; if (ad.includes('inek')) Object.assign(s.inek, { yok: false, p: [...O.h.v.ahirBolme.yer], hal: 'ahir', t: 0, aclik: 30 }); O.hm?.hayvanKur(O, ad); for (const h of ad) O.gor('hayvan', h); s.yolcuBas = O.kalanYolcu(); if (!ad.some(h => h !== 'inek' || !L.some(y => y.kendi)) && L.filter(y => !y.kendi).length < 4) suc(O, 'sen', 'bos_kalkis');
}
/** Sefer sonunda teslim edilen yük: {puan, top, hayvan, yolcu}. */
export function teslim(O) { const s = O.s, T = D(O).tur, L = s.yukL ?? []; let p = 0, top = T.agac.puan; if (s.dikildi === 'fidan') p += T.agac.puan; const say = { yolcu: 0, hayvan: 0 }; for (const y of s.yolcu) { if (y.yabanci) continue; const k = L.find(q => q.no === y.no), pu = k ? yukPuan(O, k) : T.yolcu.puan; if (!k && y.no > D(O).gemide && s.yukL) continue; top += pu; if (!y.gitti) { p += pu; say.yolcu++; } } for (const y of L) if (T[y.tur].puan && y.tur !== 'yolcu' && !y.kendi) { const q = y.tur === 'inek' ? !s.inek.yok && !s.inek.disarida : y.tur === 'tohum' ? s.atilan !== 'kargo' : (s.hayvan ?? []).some(h => h.tur === y.tur && h.hal !== 'dis'); top += T[y.tur].puan; if (q) { p += T[y.tur].puan; if (y.tur !== 'tohum') say.hayvan++; } } return { puan: p, top, ...say }; }
