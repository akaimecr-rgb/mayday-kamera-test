// Dışarıda ortak montaj: büyük parça süzülür → yuvaya götürülür → biri tutup iter, biri cıvatalar. Tutan yoksa kayar, çok iten geri teper.
// Durum s.eva.montaj = {id, p: yuva, n: dışa yön, gan, faz: 'getir'|'hizala'|'bitti', u: yuvadan uzaklık 1..0, civ: [0..1 x4], tut, vinc}
import { art, bir, boy, cap, cik, ic, kis, orta, uz, yuvar } from './vek.js';
import { enYakin } from './cisim.js';
import { V, disarida, evaDurum, firlat, ganEkle, ganSal, ganYer, makara } from './durum.js';

export const montajGan = O => { const E = O.s.eva, M = E?.montaj; return M ? E.gan.find(n => n.id === M.gan) : null; };
/** Yuvanın gövdedeki yeri. Uzak parçalar kapının yakınındaki kızağa takılır, bitince raydan yerine gider. */
function yuva(O, id) {
  const H = O.h.v.dis, g = H.giris, on = id.startsWith('onar:'), ad = on ? id.slice(5) : id, q = (on ? H.yuzey?.[ad] ?? H.hedefler[ad] : O.V.gelModel?.[ad]?.dis?.p) ?? [5, 1, -17]; const y = kis(q[1], -1.5, .5), z = kis(q[2], -23.5, -15); const x = 5.3; return { p: yuvar([x + .3, y, z], 100), n: [1, 0, 0], uzak: uz(q, [x, y, z]) > 4, g };
}
/** Montajı başlatır: parça kapının önünde süzülür. id: gelişim adı ya da 'onar:<dış parça>'. */
export function evaMontaj(O, id, a = {}) {
  const E = evaDurum(O); if (E.montaj) { if (E.montaj.id === id) return E.montaj; geriVer(O); montajSil(O); } const Y = yuva(O, id), n = ganEkle(O, 'montaj', { b: true, kg: V(O).montaj.kg, ad: id }), g = Y.g; ganSal(O, n, [g[0] + 4.2, g[1] + 1.2, g[2] + 2.4], [0, 0, 0]); n.a = null;
  E.montaj = { id, p: Y.p, n: Y.n, uzak: Y.uzak, gan: n.id, faz: 'getir', u: 1, civ: [0, 0, 0, 0], tut: 0, vinc: false, kisi: a.kisi ?? null }; O.de('eva_montaj', { ne: 'basla', id, p: n.p }); O.mesaj('eva_montaj_basla', { k: montajAd(id) }); return E.montaj;
}
/** Yarım kalan onarımın parçası boşa gitmesin. */
const geriVer = O => { if (O.s.eva.montaj?.id.startsWith('onar:') && O.s.parca != null) O.s.parca++; };
export const montajAd = id => (id.startsWith('onar:') ? 'yd_' + id.slice(5) : 'gel_' + id);
export function montajSil(O) { const E = O.s.eva, n = montajGan(O); if (n) { E.gan.splice(E.gan.indexOf(n), 1); for (const o of O.s.oy) for (const k of ['tutu', 'sag']) if (o[k]?.t === 'gan' && o[k].id === n.id) o[k] = null; E.ip = E.ip.filter(x => !(x.b.t === 'gan' && x.b.id === n.id)); } E.montaj = null; }
/** Cıvatanın dünyadaki yeri. */
export const civataYer = (M, i) => art(M.p, [.15 + M.u * 1.4, i & 1 ? .85 : -.85, i & 2 ? .85 : -.85]);
export const montajTutan = (O, M = O.s.eva.montaj) => disarida(O).filter(o => !(o.sersem > 0) && [o.tutu, o.sag].some(r => r?.t === 'gan' && r.id === M.gan));
const bitenC = M => M.civ.filter(c => c >= 1).length;

export function montajAdaylar(O, o, ek) {
  const E = O.s.eva, M = E.montaj; if (!M || M.faz !== 'hizala' || M.u > .3) return; const D = V(O).montaj, t = o.el && O.esya(o.el)?.tur, baskasi = montajTutan(O).some(q => q !== o) || M.vinc || bitenC(M) >= 2;
  for (let i = 0; i < 4; i++) { if (M.civ[i] >= 1) continue; const p = civataYer(M, i); ek('eva_civ_' + i, p, [baskasi ? 'et_ev_civata' : 'et_ev_civata_tut'], 0, 'repair', null, { erisim: 2.5, yakin: 1, onem: .28, ...(baskasi ? { surekliYap: dt => {
    M.civ[i] = Math.min(1, M.civ[i] + dt / D.civata * (t === 'anahtar' ? D.anahtar : 1) * (M.vinc ? D.tekKat : 1)); o.kul = { id: 'eva_civ_' + i, t: Math.min(.99, M.civ[i]), sure: 1, tur: 'repair' }; // tutunmayan sıkarken kendi döner
    if (!o.tutu) { const r = cik(orta(o), p), y = cap(M.n, bir(r)); for (let k = 0; k < 3; k++) o.v[k] += (y[k] * .75 - o.v[k] * .9) * dt * 2; o.don = E.t; } if (M.civ[i] >= 1) { o.kul = null; o.basiliydi = true; O.de('eva_montaj', { ne: 'civata', i: o.i, n: bitenC(M), p }); } } } : {}) }); }
}
export function montajAdim(O, dt) {
  const E = O.s.eva, M = E.montaj; if (!M) return; const D = V(O).montaj, n = montajGan(O); if (!n) { E.montaj = null; return; } if (M.id.startsWith('onar:') && O.s.disIs && (O.s.disIs[M.id.slice(5)]?.tamam ?? true)) { geriVer(O); montajSil(O); return; } const yer = art(M.p, M.n, .15 + M.u * D.cik), T = montajTutan(O, M), P = disarida(O), tek = O.s.oy.filter(o => o.yer !== 'yok' && !(o.olu > 0)).length <= 1 || P.length === 1; M.tut = T.length;
  if (M.faz === 'getir') {
    n.sab = 0; const p = ganYer(O, n), d = uz(p, yer); if (uz(p, O.h.v.dis.giris) > 34 && !T.length) { ganSal(O, n, p, bir(cik(O.h.v.dis.giris, p)).map(x => x * .9)); n.a = null; } // kaybolmaz: makara ağı geri iter
    if (d < D.yakin && E.t > (M.bek ?? 0) && (T.length || E.ip.some(x => x.b.t === 'gan' && x.b.id === n.id))) { M.faz = 'hizala'; M.u = .9; E.ip = E.ip.filter(x => !(x.b.t === 'gan' && x.b.id === n.id)); O.de('eva_montaj', { ne: 'yuvada', p: yer }); O.mesaj(tek ? 'eva_montaj_tek' : 'eva_montaj_hizala'); } return;
  }
  // yuvanın önünde: itenler yaklaştırır, tutan yerinde tutar, kimse yoksa kayar
  const it = T.reduce((a, o) => a + kis(O._evaGir?.[o.i] ?? 0, -1, 1), 0), say = bitenC(M); M.vinc = tek; let h = -it * D.it; if (!T.length && say < 2) h += M.vinc ? 0 : D.kay * (1 + say * .0); if (M.vinc) h -= D.vinc; if (say >= 2) h = Math.min(h, 0) - .1; M.u = M.u + h * dt;
  if (M.u <= 0) { M.u = 0; if (-h > D.tep && say < 2) { M.u = .55; for (const o of T) firlat(O, o, M.n.map(x => x * D.geri), 'tepti', .35); O.de('eva_montaj', { ne: 'tepti', p: yer }); O.mesaj('eva_montaj_tepti'); } else if (!M.otur) { M.otur = true; O.de('eva_montaj', { ne: 'oturdu', p: yer }); } } else if (M.u > .2) M.otur = false;
  if (M.u > 1.05) { M.faz = 'getir'; M.bek = E.t + 2; M.civ = M.civ.map(c => (c >= 1 ? 1 : 0)); n.sab = 0; ganSal(O, n, yer, M.n.map(x => x * .45)); n.a = null; O.de('eva_montaj', { ne: 'kaydi', p: yer }); O.mesaj('eva_montaj_kaydi'); return; }
  n.sab = 1; const y2 = yuvar(art(M.p, M.n, .15 + M.u * D.cik), 100); if (uz(y2, n.p) > .005) n.p = y2; n.v = [0, 0, 0]; n.t0 = E.t; n.a = null;
  if (bitenC(M) >= 4) { const id = M.id, p = [...M.p], uzak = M.uzak; for (const o of T) { o.tutu = o.sag = null; } montajSil(O); E.monSon = { id, p, uzak, t: E.t }; O.de('eva_montaj', { ne: 'bitti', id, p, n: P.length }); O.mesaj('eva_montaj_bitti', { k: montajAd(id) }); O.gelisimTak?.(id); } void [boy, ic, makara];
}
// ---- enkazdan parça sökme: cıvataları aç, sonra çek; kopunca çekenler geri fırlar ----
export function sokAdaylar(O, o, ek) {
  const E = O.s.eva, D = V(O).montaj; for (const n of E.gan) { if (!n.sok) continue; const p = ganYer(O, n); if (uz(p, orta(o)) > 2.9) continue; const x = { erisim: 2.5, yakin: 1.7, onem: .2 };
    if (n.sok.c > 0) ek('eva_sok_' + n.id, p, ['et_ev_civata_ac', { n: n.sok.c }], D.sok / (o.el && O.esya(o.el)?.tur === 'anahtar' ? D.anahtar : 1), 'repair', () => { n.sok.c--; O.de('eva_montaj', { ne: 'civata', i: o.i, n: n.sok.c, p }); }, x);
    else ek('eva_kopar_' + n.id, p, ['et_ev_kopar'], 0, 'pull', null, { ...x, surekliYap: dt => { const Y = disarida(O).filter(q => q.kullan && q.hedef?.id === 'eva_kopar_' + n.id || q === o).length; n.sok.g = Math.min(1, (n.sok.g ?? 0) + dt / D.kopar * (1 + .5 * (Y - 1)) / Y); o.kul = { id: 'eva_kopar_' + n.id, t: n.sok.g, sure: 1, tur: 'repair' }; if (n.sok.g >= 1) kopar(O, n, p); } }); }
}
function kopar(O, n, p) { const D = V(O).montaj, e = enYakin(O, p, 2.5), y = e ? e.n : [-1, 0, 0]; n.sok = null; const Q = disarida(O).filter(q => q.hedef?.id === 'eva_kopar_' + n.id && q.kullan); ganSal(O, n, art(p, y, .5), y.map(x => x * 1.1)); for (const q of Q) { q.kul = null; q.basiliydi = true; firlat(O, q, y.map(x => x * D.firla + O.r.ara(-.5, .5)), 'kopti', .5); } O.de('eva_montaj', { ne: 'kopti', i: Q[0]?.i, n: Q.length, p }); O.mesaj(Q.length > 1 ? 'eva_koptu_iki' : 'eva_koptu'); }
