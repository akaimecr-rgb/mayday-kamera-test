// Gemi gelişimi: durakta 3 yenilikten 1'i, kalıcı. Seçilir (oylama), yerine kurulur, bir de bela getirir. Sayılar veri/gelisim.json.
import { bitti } from './dis.js';
import { Rasgele } from './rasgele.js';
import { ariza, bozukMu, calisir, yanginCikar, yercekimsiz } from './sistemler.js';
import { delikAc } from './bolge.js';
import { oylamaAc } from './rota.js';

export const gelVar = (O, id) => !!O.s.gel?.[id];
const G = O => O.V.gelisim;
export const gelListe = O => Object.keys(G(O).liste);
/** Kurulum yeri: model json'undaki yer varsa o. */
export function gelYer(O, id) { const L = G(O).liste[id], M = O.V.gelModel?.[id]; const k = M?.kutu?.[0]; if (!M?.ic || !k || L.sabit) return { p: L.yer, dur: L.dur }; const c = k.c, y = Math.sign(c[0]) || 1, orta = Math.abs(c[0]) < 1; return { p: orta ? [c[0], 1.5, c[2] + k.h[2] * .5] : [c[0] - y * k.h[0] * .8, Math.min(1.35, c[1]), c[2]], dur: orta ? [0, 0, c[2] + (id === 'dumen_kilit' ? .75 : 0)] : [c[0] - y * (k.h[0] + .6), 0, c[2]] }; }
/** Kurulan parçanın çarpışma kutuları (tavandakiler ve dümenin üstündeki hariç). */
export const gelKutu = (O, id) => (O.V.gelModel?.[id]?.kutu ?? []).filter(k => k.c[1] - k.h[1] < 1 && Math.abs(k.c[0]) - k.h[0] > 1);
export function gelKur(O, hepsi) { const s = O.s; s.gel = {}; s.parca = 0; s.insa = null; s.gelSay = 0; s.gelT = {}; for (const k of hepsi ?? []) { s.gel[k] = 1; O.h.ekle(k, gelKutu(O, k)); } }
/** Misafir ve görüntü: haritayı duruma uydurur (kurulan kutular, atılan bölüm). */
export function haritaUy(O) { for (const k in O.s.gel ?? {}) O.h.ekle(k, gelKutu(O, k)); O.h.atik(O.s.atilan); }
/** Sıradaki yeniliğin kaç parça istediği. */
export function bedel(O) { const g = G(O), n = Math.min(4, Math.max(1, O.kisiSay())); return Math.round(g.bedel[Math.min(g.bedel.length - 1, O.s.gelSay)] * g.bedelKisi[n - 1]); }
/** Bu durakta sunulacak üç yenilik (tohumlu). İlkinde halka hep var. */
export function teklif(O) {
  const s = O.s, r = new Rasgele((s.tohum * 31 + s.gelSay * 977 + 5) >>> 0), L = gelListe(O).filter(k => !s.gel[k] && !(k === 'ahir_bolme' && (s.atilan === 'ahir' || s.inek.yok)) && !(k === 'mutfak' && s.atilan === 'yemek')), y = []; if (!s.gel.halka) y.push('halka'); else for (const k of ['sera', 'kalkan']) if (!s.gel[k] && s.gelSay === 1 + (k === 'kalkan' ? 1 : 0)) y.push(k);
  while (y.length < 3 && y.length < L.length) { const k = r.sec(L); if (!y.includes(k)) y.push(k); } return y;
}
export function gelisimAc(O) { const s = O.s; if (s.insa || s.oylama.gelisim || s.durak?.yapildi || s.parca < bedel(O)) return; s.durak.yapildi = true; delete s.oylama.rota; oylamaAc(O, 'gelisim', teklif(O)); O.mesaj('ge_sec'); }
export function gelSecildi(O, id) { const s = O.s; s.parca = Math.max(0, s.parca - bedel(O)); s.insa = { id, t: 0 }; if (O.M.eva.evaMontaj) { s.insa.dis = true; O.M.eva.evaMontaj(O, id, { kisi: O.kisiSay() }); } /* büyük parça dışarıda takılır */ O.mesaj('ge_kur', { k: 'gel_' + id }); O.de('gel_secildi', { id }); }
export function gelTamam(O, id) {
  const s = O.s; s.gel[id] = 1; s.gelSay++; s.insa = null; O.h.ekle(id, gelKutu(O, id)); O.gor('gelisim', id); O.de('gelisim', { id, p: gelYer(O, id).p, i: O.aktor }); O.mesaj('gs_' + id);
  if (id === 'halka') { s.sis.yercekimi.acik = true; O.s.sonSalter = { k: 'yercekimi', kim: 'sen', acik: true, i: O.aktor }; } if (id === 'zirh') s.govde = Math.min(100, s.govde + 20); if (id === 'ikinci_pil') s.pil += 20; if (id === 'sera') O.seraAc?.();
}
export function gelAdaylar(O, o, ek) {
  const s = O.s, B = s.insa, g = G(O); if (B && !B.dis) { const y = gelYer(O, B.id); ek('insa', y.p, ['et_insa', { k: 'gel_' + B.id }], 0, 'repair', null, { onem: .2, yakin: 2, erisim: 2.8, surekliYap: dt => { const n = s.oy.filter(q => q !== o && q.kul?.id === 'insa').length, e = B.t; B.t += dt / g.kur * (o.kahve > 0 ? 1.25 : 1) * (n ? .8 : 1); o.kul = { id: 'insa', t: Math.min(1, B.t), sure: 1, tur: 'repair' }; if ((e * 4 | 0) !== (B.t * 4 | 0)) O.de('insa', { p: y.p }); if (B.t >= 1 && s.insa === B) { o.kul = null; o.basiliydi = true; gelTamam(O, B.id); } } }); }
  if (s.parca > 0 && s.govde < 95 && !s.insa && o.yer === 'ic') { const p = O.h.v.istasyonlar.levha_al; ek('yamala', p.p, ['et_yamala', { n: s.parca, a: g.levhaGovde }], 3, 'repair', () => { if (s.parca < 1) return; s.parca--; s.govde = Math.min(100, s.govde + g.levhaGovde); O.de('yamalandi', { p: p.p }); }, { yakin: 1.4, erisim: 2.2, onem: -.02 }); }
}
/** Dışarıdaki ortak montaj bitti (eva modülü çağırır): yenilik ya da değişen dış parça. */
export function gelisimTak(O, id) { const s = O.s; if (id.startsWith('onar:')) { const k = id.slice(5); if (s.disIs[k] && !s.disIs[k].tamam) bitti(O, k); return; } if (s.insa?.id === id) gelTamam(O, id); }
/** Her yeniliğin küçük belası: yalnız yolda, kurulu olanlardan. */
const BELA = {
  sera: O => O.seraBocek?.(), kargo_kolu: O => { delikAc(O, 'gecit'); return true; }, mutfak: O => !yercekimsiz(O) && O.s.atilan !== 'yemek' && !!yanginCikar(O, [-3.2, 0, 5.4], 'gemi', 'bela_mutfak'),
  revir: O => !!O.yolcuKaldir('revir'), dumen_kilit: O => { const u = O.s.ucus; if (!u || u.dumen != null) return false; u.vx = (u.vx ?? 0) + (O.r.sans(.5) ? 3 : -3); return true; }, kubbe: O => !!delikAc(O, 'kopru'),
  ikinci_pil: O => O.s.pil > 90 && !!yanginCikar(O, [3.1, 0, 28.9], 'gemi', 'bela_pil'), cift_motor: O => calisir(O, 'motor') && !bozukMu(O, 'sogutucu') && O.s.isi > 60 && ariza(O, 'sogutucu', 'sikisti', 'gemi', 'bela_motor'),
};
export function gelAdim(O, dt) {
  const s = O.s, L = G(O).liste; if (s.evre !== 'yol' || s.baski > 3) return; for (const k in s.gel) { const b = L[k]?.bela; if (!b) continue; s.gelT[k] = (s.gelT[k] ?? O.r.ara(...b) * .6) - dt * (O.kisiSay() > 2 ? 1.2 : .85); if (s.gelT[k] > 0) continue; s.gelT[k] = O.r.ara(...b); if (BELA[k]?.(O)) { O.de('bela', { k }); O.mesaj('gb_' + k); return; } s.gelT[k] = 25; }
}
