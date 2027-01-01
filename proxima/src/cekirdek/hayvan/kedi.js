// Kedi: sıcak makinenin üstüne yayılır (makine ısınır, bozulur); raftaki eşyayı sana baka baka iter; kucakta sabrı biter, tırmalar.
import { D, de, kl, gec, git, atla, bosYer, rastYer, yakinOy, kurban, yukle, kap, birak, eleVer, belaBasla, belaBit, belaVar, kucakla, uz2 } from './ortak.js';
import { ariza, dok, suc, yercekimsiz } from '../sistemler.js';
const K = D.kedi, calisan = (O, x) => { const s = O.s.sis[x.sis]; return s.acik && !s.bozuk && (x.k !== 'sogutucu' || !O.s.mak.sogutucu.bozuk) && (x.k !== 'motor' || O.s.motor.yan); };
/** En sıcak yer: motor yanıyorsa motor kumandası, yoksa çalışan bir makine */
const sicakSec = (O, n) => { const L = D.sicak.filter(x => calisan(O, x) && x.k !== n.sicak); return L.find(x => x.k === 'motor') ?? (L.length ? O.r.sec(L) : null); };
const sicak = n => D.sicak.find(x => x.k === n.sicak);

export const BELA = {
  yat: { uygun: (O, n) => sicakSec(O, n), bas(O, n) { n.sicak = sicakSec(O, n).k; n.donus = 0; gec(n, 'yat_git', 'walk'); de(O, 'kedi_sicaga', n, { k: n.sicak }); } },
  it: { uygun: O => itSec(O), bas(O, n) { const h = itSec(O); if (!h) return belaBit(O, 'kedi'); n.he = h.e ? h.e.id : O.esyaKoy('kupa', [h.p[0], h.p[1] - .84, h.p[2]], true).id; const o = kurban(O, n.p); yukle(O, o, .5); gec(n, 'it_git', 'walk'); } },
};
export const bela = (O, n, ne) => { belaBasla(O, n, ne); BELA[ne].bas(O, n); };
/** Yüksekte duran eşyanın altındaki kutu ve en yakın kenar: {m: kenara uzaklık, d: yön, ust: yüzey} */
export function kenar(O, p) {
  let b = null; for (const k of O.h.kutular) { const u = k.c[1] + k.h[1]; if (k.kapali === undefined && u > .4 && u < 2.3 && Math.abs(p[0] - k.c[0]) < k.h[0] && Math.abs(p[2] - k.c[2]) < k.h[2] && p[1] - u > -.06 && p[1] - u < .3 && (!b || u > b.u)) b = { k, u }; } if (!b) return null;
  let en = null; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = b.k, m = dx ? k.h[0] - (p[0] - k.c[0]) * dx : k.h[2] - (p[2] - k.c[2]) * dz, q = [p[0] + dx * (m + .4), 0, p[2] + dz * (m + .4)]; if (Math.abs(q[0]) > 4.7 || m > .75 || O.h.kutular.some(x => x !== k && x.kapali !== false && x.c[1] - x.h[1] < b.u - .1 && x.c[1] + x.h[1] > .1 && Math.abs(q[0] - x.c[0]) < x.h[0] && Math.abs(q[2] - x.c[2]) < x.h[2])) continue; if (!en || m < en.m) en = { m, d: [dx, dz], ust: b.u }; }
  return en;
}
function itSec(O) {
  if (yercekimsiz(O)) return null; const L = O.s.esya.filter(e => !e.el && !e.kemer && !e.havada && e.p[1] > .42 && e.p[1] < 2.3 && !['kutu', 'saman', 'sondurucu', 'kova'].includes(e.tur) && e.id !== O.hy.sonIt && !O.h.bolmede(e.p) && kenar(O, e.p)), D2 = L.filter(e => e.tur === 'kupa' && e.dolu); if (D2.length) return { e: O.r.sec(D2) };
  const S = D.kupa.filter(k => !O.s.oy.some(o => uz2(o.p, k.p) < K.kupaUzak)); if (S.length && O.r.sans(.6)) return { p: O.r.sec(S).p }; return L.length ? { e: O.r.sec(L) } : S.length ? { p: O.r.sec(S).p } : null;
}
export const HAL = {
  bos(O, n, dt) {
    if (!n.he2) { if (n.t < (n.sure ?? 4)) return; n.sure = O.r.ara(6, 16); const o = yakinOy(O, n.p, 40); n.he2 = rastYer(O, (o ?? n).p[2], 6); }
    if (git(O, n, n.he2, K.yuru, dt) || n.t > 24) { n.he2 = null; n.t = 0; kl(n, O.r.sec(['sit', 'sit', 'sleep', 'idle'])); }
  },
  yat_git(O, n, dt) { const x = sicak(n); if (n.t > 50) return bit(O, n); if (git(O, n, bosYer(O, x.p), K.yuru * 1.3, dt, .35)) { gec(n, 'yat', 'loaf'); atla(O, n, x.p, .55, 'run'); n.sogudu = 0; de(O, 'kedi_yatti', n, { k: x.k }); } },
  yat(O, n, dt) {
    const x = sicak(n), o = yakinOy(O, n.p, 5); n.bk = o?.i ?? null; kl(n, 'loaf'); n.yaw = x.yon; n.p = [...x.p];
    if (!calisan(O, x)) { n.sogudu += dt; if (n.sogudu > K.soguk) { const y = sicakSec(O, n); de(O, 'kedi_usudu', n); n.sic = 0; if (y) { n.sicak = y.k; gec(n, 'yat_git', 'walk'); } else bit(O, n); } return; } n.sogudu = 0;
    if (x.k !== 'motor' && O.s.motor.yan && calisan(O, D.sicak.find(q => q.k === 'motor')) && n.t > 4) { de(O, 'kedi_daha_sicak', n); n.sic = 0; n.sicak = 'motor'; gec(n, 'yat_git', 'walk'); return; }
    const e = n.sic; n.sic = Math.min(100, n.sic + 100 / K.isinma * dt); if (e < 55 && n.sic >= 55) de(O, 'kedi_isindi', n, { k: x.k });
    if (n.sic >= 100) { n.sic = 0; ariza(O, x.k, x.tip, 'kedi', 'kedi_yatti'); gec(n, 'kac', 'hiss', true); n.he2 = null; }
  },
  it_git(O, n, dt) {
    const e = O.esya(n.he), k = e && !e.el && !e.kemer && kenar(O, e.p); if (!k || n.t > 45) return bit(O, n); const ge = [e.p[0] - k.d[0] * .245, k.ust, e.p[2] - k.d[1] * .245];
    if (git(O, n, bosYer(O, [e.p[0] + k.d[0] * k.m, 0, e.p[2] + k.d[1] * k.m]), K.yuru * 1.3, dt, .4)) { gec(n, 'it_bekle', 'sit'); atla(O, n, ge, .5, 'run'); n.donY = Math.atan2(k.d[0], k.d[1]); de(O, 'kedi_masada', n, { k: e.tur }); }
  },
  it_bekle(O, n, dt) { // seyirci bekler: kimse görmüyorsa itmenin tadı yok
    const e = O.esya(n.he); if (!e || e.el || e.kemer) { de(O, 'kedi_kustu', n); return bit(O, n); } const o = yakinOy(O, n.p, K.seyirci); n.bk = o?.i ?? null; n.yaw += Math.atan2(Math.sin(n.donY - n.yaw), Math.cos(n.donY - n.yaw)) * Math.min(1, dt * 6); kl(n, 'sit');
    if (o ? (n.asama += dt) > 1.6 : n.t > K.bekle) { const k = kenar(O, e.p); if (!k) return bit(O, n); n.itD = k.d; n.itM = Math.max(0, k.m - .055); n.itB = [...n.p]; const bk = n.bk; kap(O, n, e); gec(n, 'it', 'push_item', true); n.bk = bk; n.yaw = n.donY; de(O, 'kedi_itiyor', n, { k: e.tur }); }
  },
  it(O, n) { // eşya kedinin önünde (görüntü: push_item 'itme' eğrisi); sonunda kenar kökten 0,30 m önde kalacak kadar kayar
    const a = Math.min(1, n.t / 3); n.p[0] = n.itB[0] + n.itD[0] * n.itM * a; n.p[2] = n.itB[2] + n.itD[1] * n.itM * a;
    if (n.el && n.t > 3.16) { const e = n.el, d = n.itD, q = [n.p[0] + d[0] * .42, n.p[1] + .05, n.p[2] + d[1] * .42], y = birak(O, n, [d[0] * .9, 0, d[1] * .9], q); O.hy.sonIt = y.id; de(O, 'kedi_itti', n, { k: e.tur }); suc(O, 'kedi', 'kedi_itti', { k: e.tur }); if (e.dolu) { y.dolu = false; n.dok = [q[0] + d[0] * .15, Math.max(.3, q[1] * .7), q[2] + d[1] * .15]; } }
    if (n.dok && n.t > 3.5) { dok(O, n.dok, 'kedi'); n.dok = null; }
    if (n.t > 5.2) bit(O, n);
  },
  kac(O, n, dt) { if (n.t < .8) return; n.he2 ??= rastYer(O, n.p[2], 9); if (git(O, n, n.he2, K.kos, dt, .4) || n.t > 8) { n.he2 = null; bit(O, n); } },
};
export const bit = (O, n) => { n.he = n.he2 = null; n.sicak = null; n.sic = 0; gec(n, 'bos', 'sit'); n.sure = 6; belaBit(O, 'kedi'); };
/** Kucakta: sabrı azalır, tıslar; true dönerse tırmalar. */
export function kucakta(O, n, o) { n.sabir ??= O.r.ara(...K.sabir); if (n.t > n.sabir - K.tislama && !n.asama) { n.asama = 1; kl(n, 'hiss', true); de(O, 'kedi_tisliyor', n, { i: o.i }); } return n.t > n.sabir; }
export function tirmala(O, n, o) { n.sabir = null; n.donus = 9; de(O, 'kedi_tirmaladi', n, { i: o.i }); O.sersemlet(o, .9, 'tirmaladi'); }
/** Yere bırakıldı: sıcak yeri yakınsa geri döner, uzağa götürmek gerekir. */
export function indi(O, n) { n.sabir = null; const x = sicak(n); if (x && belaVar(O, 'kedi', 'yat') && uz2(n.p, x.p) < K.geriDon && n.donus < 2 && calisan(O, x)) { n.donus++; de(O, 'kedi_donuyor', n); gec(n, 'yat_git', 'sit'); } else bit(O, n); }
export function aday(O, n, o, e, ek) {
  const p = [n.p[0], n.p[1] + .18, n.p[2]], g = { erisim: 2.4, onem: ['yat', 'it', 'it_bekle'].includes(n.hal) ? .1 : -.1 };
  if (n.hal === 'it') { if (n.el && !e) ek('h_kurtar_' + n.id, p, ['et_h_kurtar', { k: n.el.tur }], 0, 'push_button', () => { if (!n.el) return; eleVer(O, n, o); de(O, 'kedi_kustu', n, { i: o.i }); gec(n, 'kac', 'hiss', true); n.he2 = null; }, g); }
  else if (e) { if (n.hal === 'yat') ek('h_kov_' + n.id, p, ['et_h_kov'], .5, 'push_button', () => { tirmala(O, n, o); gec(n, 'kac', 'scratch'); n.he2 = null; }, g); }
  else ek('h_kucak_' + n.id, p, ['et_h_kedi'], K.kucak, 'push_button', () => kucakla(O, n, o), g);
}
export const sorun = (O, n, ek) => { if (n.hal === 'yat') ek(n, n.sic > 50 ? 64 : 44, 'so_h_kedi_yatti', { k: n.sicak }); else if (n.hal === 'it_bekle' || n.hal === 'it') ek(n, 43, 'so_h_kedi_itiyor'); };
