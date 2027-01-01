// Son: elle iniş (uçuş modülünün iniş hâli), kapı açılır, yürünür, fidan dikilir. Kimin kurtulduğuna göre son değişir.
import { it, kis, uz2 } from './geo.js';
import { sars, suc } from './sistemler.js';
import { fidanYarala } from './sera.js';

const YEDEK = { yaricap: 55, merkez: [0, 0, 20], cikis: [0, 0, -4], dikme: [0, 0, 30], kutular: [], kisi: [], hayvan: [] };
/** İniş alanı (modeller/inis.json): köken kapı rampasının ucu, gemi -Z'de, tepe +Z'de. */
export function alan(O) {
  const J = O.V.inis; if (!J) return YEDEK; if (J._a) return J._a; const B = ad => (J.boslar ?? []).filter(b => b.ad.startsWith(ad)).map(b => b.konum), A = { yaricap: J.yaricap, merkez: J.merkez, cikis: [0, 0, -4.6], dikme: J.dikme, yukseklik: J.yukseklik, gemi: J.zemin_gemi, gunes: J.gunes?.yon, kisi: B('Yer_kisi'), hayvan: B('Yer_hayvan'), kutular: [...(J.kutular ?? []).filter(k => !k.hareketli).map(k => ({ c: k.merkez, h: k.yari })), ...(J.kureler ?? []).filter(k => k.r > .3).map(k => ({ c: k.merkez, h: [k.r * .8, k.r, k.r * .8] }))] }; Object.defineProperty(J, '_a', { value: A }); return A;
}
/** Zemin yüksekliği: json'da ızgara varsa oradan. */
export function zemin(O, x, z) { const A = alan(O), G = A.gemi, g = A.yukseklik; if (G) { const r = G.rampa; if (z < r.z0) return G.y; if (z < r.z1 && Math.abs(x) < r.x[1]) return r.y0 + (r.y1 - r.y0) * (z - r.z0) / (r.z1 - r.z0); } if (!g) return 0; const a = kis((x - g.x0) / g.adim, 0, g.nx - 1.001), b = kis((z - g.z0) / g.adim, 0, g.nz - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, h = (i, j) => g.h[j * g.nx + i]; return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; }
/** Uçuş bitti: çarpışmanın şiddeti gemiden ve yolculardan alır, ama oyunu burada bitirmez. */
export function indi(O, guc) {
  const s = O.s, D = O.sefer.inis; s.evre = 'varis'; s.varisT = 0; s.motor.yan = false; if (s.ucus) s.ucus.dumen = null; s.ly = 0; s.inisGuc = Math.round(guc * 100) / 100; s.govde = Math.max(4, s.govde - guc * D.govdeZarar); s.bolge = null; s.ucusBitti = true;
  const n = Math.round(Math.max(0, guc - .35) * 7), L = s.yolcu.filter(y => !y.gitti && !y.yabanci); for (let i = 0; i < n && L.length > 1; i++) { const y = L.splice(Math.floor(O.r.bir() * L.length), 1)[0]; y.gitti = true; y.hal = 'uyur'; s.inisKayip = (s.inisKayip ?? 0) + 1; } if (n) suc(O, 'sen', 'sert_inis', { i: s.ucus?.sonDumen ?? null });
  for (const o of s.oy) { if (o.yer === 'dis') O.iceriGir(o, true); if (o.yer === 'ic' && o.koltuk == null && o.kapsul == null && guc > .3) O.sersemlet(o, 1.5, 'sarsildi'); } if (s.fidan.hal === 'esya' && !s.oy.some(o => o.el === 'fidan')) fidanYarala(O, 30 * guc, 'sen', 'fidan_acik');
  s.sis.yercekimi.acik = false; s.hk = { ic: 1, dis: 1, bas: 1, is: null, zor: false, kim: null, i: null }; sars(O, .5 + .5 * guc, 'inis'); O.de('yere_indi', { i: null, guc }); O.mesaj(guc < .25 ? 'in_yumusak' : guc < .6 ? 'in_orta' : 'in_sert');
}
export const gezegendeMi = O => O.s.evre === 'varis';
/** Kapıdan dışarı adım: gemi içi → gezegen. */
export function gezegeneCik(O, o) { const A = alan(O); o.yer = 'px'; o.p = [A.cikis[0] + (o.i % 2 ? .5 : -.3) * (O.s.oy.length > 1), zemin(O, A.cikis[0], A.cikis[2]), A.cikis[2]]; o.yaw = Math.PI; o.v = [0, 0, 0]; o.kul = null; for (const k of [o.el]) { const e = k && O.esya(k); if (e) e.px = true; } O.de('ayak_basti', { i: o.i, ilk: !O.s.ayak }); O.s.ayak = 1; }
export function pxSinir(O, o) {
  const A = alan(O), p = o.p, r = O.d.oyuncu.yaricap; it(p, r, A.kutular ?? [], true, p[1] + .3, p[1] + 1.2); const m = A.merkez ?? [0, 0, 0], u = uz2(p, m); if (u > A.yaricap - 1) { const k = (A.yaricap - 1) / u; p[0] = m[0] + (p[0] - m[0]) * k; p[2] = m[2] + (p[2] - m[2]) * k; } const y = zemin(O, p[0], p[2]); if (p[1] <= y || o.yerde && p[1] < y + .35) { p[1] = y; if (o.v[1] < 0) o.v[1] = 0; o.yerde = true; } else o.yerde = false;
  for (const q of O.s.oy) { if (q === o || q.yer !== 'px' || q.olu > 0) continue; const u = uz2(p, q.p), R = r * 1.84; if (u < R && u > .001) { p[0] += (p[0] - q.p[0]) / u * (R - u) / 2; p[2] += (p[2] - q.p[2]) / u * (R - u) / 2; } }
}
export function pxAdaylar(O, o, ek) {
  const s = O.s, A = alan(O), d = [A.dikme[0], zemin(O, A.dikme[0], A.dikme[2]) + .5, A.dikme[2]], e = o.el && O.esya(o.el), agac = s.fidan.hal !== 'oldu'; if (e?.tur === 'fidan') ek('dik', d, ['et_dik'], 3, 'repair', () => dikildi(O, o, 'fidan'), { yakin: 2.4, erisim: 3, onem: .2 }); else if (!agac) ek('dik', d, [s.tohumS > 0 ? 'et_dik_tohum' : 'et_dik_yok'], 3, 'repair', () => dikildi(O, o, s.tohumS > 0 ? 'tohum' : null), { yakin: 2.4, erisim: 3, onem: .2 }); else if (!s.dikildi) ek('dik_', d, ['et_dik_getir'], 0, null, null, { yakin: 2.4, erisim: 3 });
}
function dikildi(O, o, ne) { const s = O.s, e = o.el && O.esya(o.el); if (ne === 'fidan' && e) { O.esyaSil(e); o.el = null; s.fidan.hal = 'dikili'; } s.dikildi = ne ?? 'yok'; s.diken = o.i; O.de('dikildi', { ne: s.dikildi, i: o.i }); s.sonT = 7; s.son = sonSec(O); O.gor('son', s.son); }
export const SONLAR = ['orman', 'koy', 'inek', 'az', 'agacsiz', 'tohum', 'enkaz', 'yasli', 'surgun'];
/** Hangi son: önce fidan, sonra kim kaldı, sonra nasıl inildi. */
export function sonSec(O) {
  const s = O.s, n = O.kalanYolcu(), pay = n / Math.max(1, s.yolcuBas ?? 12), F = s.fidan, inek = !s.inek.yok && !s.disHayvan?.some(h => h.tur === 'inek'); if (s.dikildi === 'yok') return 'agacsiz'; if (s.dikildi === 'tohum') return 'tohum'; if (n <= 2 || pay <= .25) return inek ? 'inek' : 'az'; if ((s.inisGuc ?? 0) > .7) return 'enkaz'; if (Math.max(0, ...s.oy.map(o => o.yas ?? 0)) >= 25) return 'yasli'; if (pay >= .8 && F.evre >= 3) return 'orman'; if (inek && pay <= .6) return 'inek'; if (F.can < 35) return 'surgun'; return 'koy';
}
export function varisAdim(O, dt) {
  const s = O.s; if (s.evre !== 'varis') return; s.varisT += dt; s.hk.ic = s.hk.dis = s.hk.bas = 1; s.oks = Math.max(s.oks, 60); if (s.sonT != null) { s.sonT -= dt; if (s.sonT <= 0) O.kazan(); return; } if (s.varisT > 300) { s.dikildi = s.fidan.hal === 'oldu' ? 'yok' : 'fidan'; s.son = sonSec(O); O.kazan(); }
}
