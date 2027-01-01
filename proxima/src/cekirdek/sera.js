// Açlık, ortak yemek deposu, sera yatakları ve FİDAN (son ağaç). Durum: o.tok, s.depo, s.sera, s.fidan. Sayılar denge.json `aclik` `depo` `sera` `fidan`.
import { kis, uz2 } from './geo.js';
import { kayit, suc, yercekimsiz } from './sistemler.js';
import { al } from './oyuncu.js';

const ASKI = { p: [-4.5, .95, -22.7], dur: [-3.6, 0, -22.7] }; // köprüde, solda
const YATAK = [[3.9, .9, 26.9], [3.9, .9, 28.4], [3.9, .9, 29.9]], SFID = [3.9, .9, 25.9];
const M = O => O.V.gelModel?.sera ?? {};
/** Fidanın asıldığı yer: sera kurulunca sera. */
export const fidanYeri = O => (O.s.gel?.sera ? { p: M(O).fidan ?? SFID, dur: [(M(O).fidan ?? SFID)[0] - 1.15 * Math.sign((M(O).fidan ?? SFID)[0]), 0, (M(O).fidan ?? SFID)[2]] } : ASKI);
export const yatakYeri = (O, i) => (M(O).yatak ?? YATAK)[i];
/** Yatağın başında durulacak yer. */
export const yatakDur = (O, i) => { const p = yatakYeri(O, i), F = M(O).fidan; return [p[0] - 1.25 * Math.sign(p[0]), 0, p[2] + (F && Math.abs(p[2] - F[2]) < .5 ? .9 : 0)]; };
/** Yemek deposu: mutfak dolabı; mutfak atılırsa geçitteki sandık. */
export const depoYeri = O => (O.s.atilan === 'yemek' ? { p: [3.1, .9, -5.2], dur: [3.0, 0, -4.2] } : { p: [-4.25, 1.2, 8.6], dur: [-3.5, 0, 8.6] });
export function seraKur(O) {
  const s = O.s, n = Math.min(4, s.oy.length) - 1; s.depo = { yemek: O.d.depo.bas[n], elma: O.d.depo.elma }; s.tohumS = 1; s.suDepo = 2; s.sera = []; s.yiyen = {};
  s.fidan = { hal: 'salon', can: O.d.fidan.can, su: O.d.fidan.su, b: 0, evre: 0, yil: 0 }; for (const o of s.oy) o.tok = O.d.aclik.bas;
}
/** Test, menü, doğrudan başlatma: fidan askısında. */
export function fidanAs(O) { const F = O.s.fidan; for (const e of O.s.esya.filter(e => e.tur === 'fidan')) O.esyaSil(e); F.hal = 'askida'; F.acik = 0; }
export const fidanEvre = F => F.evre;
export function fidanYarala(O, n, kim, neden, i) {
  const s = O.s, F = s.fidan; if (F.hal === 'oldu' || F.hal === 'salon' || O.tahmin) return; F.can -= n; if (neden && n >= 5) { suc(O, kim ?? 'uzay', neden, { i }); O.de('fidan_yara', { kim, neden, i: i ?? null }); }
  if (F.can <= 0) { F.can = 0; F.hal = 'oldu'; F.neden = neden ?? F.dert ?? 'kuru'; for (const e of s.esya.filter(e => e.tur === 'fidan')) O.esyaSil(e); O.de('fidan_oldu', { neden: F.neden }); O.mesaj('fi_oldu'); }
}
const yemekVar = O => O.s.depo.yemek > 0;
export function ye(O, o, doyur, ne) { const A = O.d.aclik; o.tok = Math.min(100, o.tok + doyur * (O.s.gel.mutfak ? 1.35 : 1)); O.s.yiyen[o.i] = (O.s.yiyen[o.i] ?? 0) + 1; kayit(O, 'yedi', { k: ne }); O.de('yedi', { i: o.i, ne }); void A; }
export const YENIR = { elma: 18, yumurta: 30, sut_sisesi: 32, konserve: 45 };

export function seraAdaylar(O, o, ek) {
  const s = O.s, F = s.fidan, D = O.d, e = o.el && O.esya(o.el), t = e?.tur, Y = fidanYeri(O), dy = depoYeri(O); if (s.evre === 'istasyon' && o.yer !== 'ic') return;
  // yemek
  if (!e) ek('ye', dy.p, yemekVar(O) ? ['et_ye', { n: s.depo.yemek }] : ['et_ye_yok'], yemekVar(O) ? 2 : 0, yemekVar(O) ? 'drink' : null, yemekVar(O) ? () => { if (s.depo.yemek < 1) return; s.depo.yemek--; ye(O, o, D.aclik.doyur, 'konserve'); } : null, { yakin: 1.5, erisim: 2.2, onem: o.tok < 50 ? .06 : 0 });
  if (t && YENIR[t] && o.tok < 92) ek('ye_el', [o.p[0], o.p[1] + 1, o.p[2]], ['et_ye_el', { k: t }], 1.2, 'drink', () => { O.esyaSil(e); o.el = null; ye(O, o, YENIR[t], t); }, { onem: -.45, yakin: 9 });
  if (t && ['yumurta', 'sut_sisesi', 'konserve'].includes(t)) ek('depola', dy.p, ['et_depola', { k: t }], .6, 'push_button', () => { O.esyaSil(e); o.el = null; s.depo.yemek++; O.de('depoya', { p: dy.p }); }, { yakin: 1.5, erisim: 2.2, onem: .05 });
  if (!e && s.hayvan !== undefined && !s.inek.yok && s.inek.hal === 'ahir' && !yercekimsiz(O) && s.t > (s.inek.sutT ?? 0) && s.inek.aclik < 70) ek('sag', [s.inek.p[0], .7, s.inek.p[2]], ['et_sag'], 3, 'repair', () => { s.inek.sutT = s.t + D.hayvanYem.sut * (s.gel.ahir_bolme ? .55 : 1); al(O, o, O.esyaKoy('sut_sisesi', o.p)); O.de('sut', { i: o.i }); }, { erisim: 2.4, yakin: 1.7, onem: -.02 });
  // fidan
  if (t === 'fidan') { ek('fidan_as', Y.p, ['et_fidan_as'], 1, 'push_button', () => { O.esyaSil(e); o.el = null; F.hal = 'askida'; O.de('fidan_asildi', { p: Y.p }); }, { yakin: 2, erisim: 2.6, onem: .14 }); return; }
  if (F.hal === 'askida') {
    if (!e || t === 'kova') { if (F.su < 72 && !(s.atilacak || s.evre === 'varis')) ek('sula', Y.p, ['et_sula', { n: Math.round(F.su) }], 1.6, 'repair', () => { F.su = 100; F.bakan = o.i; O.de('sulandi', { p: Y.p, i: o.i }); }, { yakin: 1.6, erisim: 2.4, onem: .05 }); else if (!e) ek('fidan_al', Y.p, ['et_fidan_al'], .8, 'push_button', () => { F.hal = 'esya'; al(O, o, O.esyaEkle({ id: 'fidan', tur: 'fidan', p: [...Y.p] })); }, { yakin: 1.6, erisim: 2.4, onem: .05 }); if (!e && o.tok < 45 && F.evre > 0) ek('yaprak', [Y.p[0], Y.p[1] + .55, Y.p[2]], ['et_yaprak'], 2.2, 'drink', () => { ye(O, o, D.aclik.yaprak, 'yaprak'); fidanYarala(O, D.fidan.yaprakCan, 'sen', 'yaprak_yedi', o.i); }, { yakin: 1, erisim: 1.8, onem: -.12 }); }
  }
  if (F.hal === 'oldu' && s.tohumS > 0 && !e) ek('fidan_ek', Y.p, ['et_fidan_ek'], 3, 'repair', () => { s.tohumS--; Object.assign(F, { hal: 'askida', can: 70, su: 60, b: 0, evre: 0 }); O.de('fidan_ekildi', { p: Y.p }); O.mesaj('fi_yeni'); }, { yakin: 1.6, erisim: 2.4, onem: .06 });
  // yataklar
  s.sera.forEach((q, i) => { const p = yatakYeri(O, i), x = { yakin: 1.1, erisim: 2.2, onem: .02 }; if (e && t !== 'kova') return;
    if (q.bocek > 0) ek('yatak_' + i, p, ['et_bocek'], 0, 'repair', null, { ...x, onem: .08, surekliYap: dt => { q.bocek -= D.sera.bocek * dt; o.kul = { id: 'yatak_' + i, t: 1 - q.bocek, sure: 1, tur: 'repair' }; if (q.bocek <= 0) { q.bocek = 0; o.kul = null; o.basiliydi = true; O.de('bocek_bitti', { p }); } } });
    else if (!q.ek) ek('yatak_' + i, p, s.tohumS > 0 ? ['et_ek', { n: s.tohumS }] : ['et_ek_yok'], s.tohumS > 0 ? 1.8 : 0, s.tohumS > 0 ? 'repair' : null, s.tohumS > 0 ? () => { if (s.tohumS < 1) return; s.tohumS--; Object.assign(q, { ek: 1, b: 0, su: 45 }); O.de('ekildi', { p }); } : null, x);
    else if (q.b >= 1) ek('yatak_' + i, p, ['et_hasat'], 1.5, 'repair', () => { const n = D.sera.urun[Math.min(4, O.kisiSay()) - 1]; s.depo.yemek += n; s.depo.elma = Math.min(9, s.depo.elma + 1); Object.assign(q, { ek: 1, b: 0, su: Math.min(q.su, 45) }); O.de('hasat', { p, n, i: o.i }); O.mesaj('se_hasat', { n }); }, { ...x, onem: .06 }); // kök kalır, yeniden sürer
    else if (q.su < 60) ek('yatak_' + i, p, ['et_sula_y', { n: Math.round(q.su) }], 1.2, 'repair', () => { q.su = 100; O.de('sulandi', { p, i: o.i }); }, x); });
}
export function seraAc(O) { const s = O.s; if (s.sera.length) return; for (let i = 0; i < O.d.sera.yatak; i++) s.sera.push({ ek: 0, b: 0, su: 0, bocek: 0 }); s.tohumS += 2; }
/** Yeniliğin belası: böcek bir yatağa dadanır. */
export function seraBocek(O) { const L = O.s.sera.filter(q => q.ek && !q.bocek); if (!L.length) return false; O.r.sec(L).bocek = 1; return true; }

export function seraAdim(O, dt) {
  const s = O.s, D = O.d, A = D.aclik, f = D.fidan, F = s.fidan, yol = s.evre !== 'istasyon' && s.evre !== 'kalkis'; if (!yol && s.evre !== 'kalkis') return;
  for (const o of s.oy) { // açlık: yavaş; aç kalınca koşamaz, eli ağırlaşır, en sonunda canı gider
    if (o.yer === 'yok' || o.olu > 0) continue; o.tok ??= A.bas; const e = o.tok; o.tok = Math.max(0, o.tok - A.hiz * (o.kosuyor ? 1.35 : 1) * (o.yer === 'dis' ? 1.2 : 1) * dt); if (e >= A.ac && o.tok < A.ac) O.de('acikti', { i: o.i }); if (e > 0 && o.tok <= 0) O.de('ac_kaldi', { i: o.i }); if (o.tok <= 0) O.yarala(o, A.zarar * dt + D.olum.iyiles * 0, 'aclik');
  }
  if (F.hal === 'oldu' || F.hal === 'salon' || F.hal === 'dikili') return; const ask = F.hal === 'askida', e = ask ? null : s.esya.find(e => e.tur === 'fidan'); if (!ask && !e) { const o = s.oy.find(o => o.el === 'fidan'); if (!o) fidanYarala(O, 999, 'sen', 'fidan_kayip'); return; }
  const su0 = F.su; F.su = Math.max(0, F.su - f.suHiz * (O.kisiSay() < 2 ? O.d.tempo.yalniz.su : 1) * dt); if (su0 >= 25 && F.su < 25) { O.de('fidan_susadi', {}); O.mesaj('fi_su'); } F.dert = F.su <= 0 ? 'kuru' : s.sic < 2 ? 'soguk' : !ask && !e.el ? 'acikta' : !s.isikVar ? 'karanlik' : null;
  const z = (F.su <= 0 ? f.kuru : 0) + (s.sic < 2 ? f.soguk : 0) + (!ask && !e.el ? f.acikta : 0) + (e?.dis ? 4 : 0) + (!s.isikVar && !(e?.el) ? f.karanlik : 0); if (z) { F.t = (F.t ?? 0) + z * dt; if (F.t > 6) { F.t = 0; fidanYarala(O, 6, 'sen', F.dert === 'kuru' ? 'fidan_kuru' : F.dert === 'soguk' ? 'fidan_soguk' : 'fidan_acik'); } } else { F.t = 0; F.can = Math.min(100, F.can + f.iyiles * dt); }
  if (ask && F.su > 0 && s.isikVar && yol) fidanBuyut(O, f.buyu * (s.gel.sera ? f.seraKat : 1) * (F.su > 30 ? 1 : .5) * dt);
  for (const q of s.sera) { if (!q.ek) continue; q.su = Math.max(0, q.su - D.sera.su * dt); if (q.bocek > 0) { q.b = Math.max(0, q.b - .004 * dt); continue; } const b = q.b; if (q.su > 0 && s.isikVar) q.b = Math.min(1, q.b + dt / D.sera.buyu); if (b < 1 && q.b >= 1) { O.de('olgun', {}); O.mesaj('se_olgun'); } }
}
export function fidanBuyut(O, n) { const F = O.s.fidan; if (F.hal === 'oldu') return; F.b = kis(F.b + n, 0, 1); const E = O.d.fidan.evre; let k = 0; for (let i = 0; i < E.length; i++) if (F.b >= E[i]) k = i; if (k > F.evre) { F.evre = k; O.de('fidan_buyudu', { evre: k }); O.mesaj('fi_evre' + k); } }
/** Hayvan ya da uyurgezer fidanı ısırır. */
export function fidanIsir(O, kim) { const F = O.s.fidan; if (F.hal !== 'askida') return false; fidanYarala(O, O.d.fidan.isir, kim, 'fidan_yedi'); return true; }
export function seraSorunlar(O, ek) {
  const s = O.s, F = s.fidan, Y = fidanYeri(O), dy = depoYeri(O); if (F.hal === 'askida' && F.su < 25) ek('fidan_su', F.su <= 0 ? 72 : 46, Y.p, ['so_fidan_su']); if (F.hal === 'esya') { const e = s.esya.find(e => e.tur === 'fidan'); if (e && !e.el) ek('fidan_yerde', e.dis ? 92 : 71, e.p, [e.dis ? 'so_fidan_dis' : 'so_fidan_yerde']); }
  for (const o of s.oy) if (o.yer === 'ic' && !(o.olu > 0) && o.tok < O.d.aclik.ac) ek('ac_' + o.i, o.tok <= 0 ? 73 : 31, dy.p, ['so_ac', { i: o.i }], { ac: o.i }); s.sera.forEach((q, i) => { const p = yatakYeri(O, i); if (q.bocek > 0) ek('bocek_' + i, 48, p, ['so_bocek'], { yatak: i }); else if (q.ek && q.b >= 1) ek('hasat_' + i, 30, p, ['so_hasat'], { yatak: i }); else if (q.ek && q.su <= 0) ek('kuru_' + i, 29, p, ['so_yatak_kuru'], { yatak: i }); else if (!q.ek && s.tohumS > 0) ek('ek_' + i, 28, p, ['so_ek'], { yatak: i }); });
}
export { uz2 };
