// Kalkış istasyonu: yakıt hortumu, giysi, tablet, geri sayım, kalkış. Yükün kendisi `yuk.js`. Uyku atlaması da burada.
import { kis, uz2, uz3 } from './geo.js';
import { kilitKur } from './kilit.js';
import { yeniTablet } from './tablet.js';
import { ariza, sars, suc, SISLER, MAKINELER } from './sistemler.js';
import { fidanBuyut, fidanYarala } from './sera.js';
import { yukAdaylar, yukAdim, yukBirak, yukKalkis, yukKur } from './yuk.js';

export const RENK = ['kirmizi', 'mavi', 'sari'];
const kar = (r, L) => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r.bir() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hat = () => ({ kim: null, yuva: null, i: null });
/** Yakıt etiketleri her seferde karışır; kablolar takılı gelir (görüntü). ilk: uzun süre. */
export function istKur(O, ilk) {
  const r = O.r, y = kar(r, [0, 1, 2]), T = O.sefer.sayac; O.s.ist = { t: ilk ? T.ilk : T.kisa, ilk: !!ilk, yer: { fuel: y[0], full: y[1], foul: y[2] }, soket: { kirmizi: 0, mavi: 1, sari: 2 }, hat: { yakit: hat(), kirmizi: { ...hat(), yuva: 0 }, mavi: { ...hat(), yuva: 1 }, sari: { ...hat(), yuva: 2 } }, giysi: {}, tablet: {}, kapi: 0, yuk: [] }; yukKur(O);
}
/** Bu hortumun takılı olduğu etiket: fuel | full | foul | null */
export const yakitEtiket = S => { const y = S.hat.yakit.yuva; return y == null ? null : Object.keys(S.yer).find(k => S.yer[k] === y); };
const Y = O => O.h.v.ist;
/** Yaşayan, bağlı oyuncular. */
export const canli = O => O.s.oy.filter(o => o.yer !== 'yok'), sag = O => canli(O).filter(o => !(o.olu > 0));

export function istAdaylar(O, o, ek) {
  const s = O.s, S = s.ist, I = Y(O); if (!S) return;
  const h = o.hat;
  if (!h) {
    const Yk = S.hat.yakit; if (Yk.yuva == null && Yk.kim == null) ek('hat_yakit', I.hortum.p, ['et_hortum'], .8, 'push_button', () => tut(O, o, 'yakit'), { erisim: 2.4, yakin: 1.5 });
    if (Yk.yuva != null) { const q = I.yuva[Yk.yuva]; ek('cikar_yakit', q.p, ['et_hortum_cikar'], 1, 'pull_lever', () => { Yk.yuva = null; tut(O, o, 'yakit'); O.de('cikti', { k: 'yakit', p: q.p }); }, { erisim: 2.1, onem: -.03 }); }
    yukAdaylar(O, o, ek);
  } else if (h === 'yakit') I.yuva.forEach((q, n) => { ek('tak_' + n, q.p, ['et_hortum_tak'], 1, 'push_button', () => { const x = S.hat.yakit; x.kim = null; x.yuva = n; x.i = o.i; o.hat = null; O.de('takildi', { k: h, p: q.p }); O.de('vana', { p: I.vana.p }); }, { erisim: 2.2, onem: .04 }); });
  if (!o.giysi) I.dolap.forEach((q, n) => { if (S.giysi[n] == null) ek('giysi_' + n, q.p, ['et_giysi_al'], 2, 'push_button', () => { S.giysi[n] = o.i; o.giysi = true; O.de('giyindi', { i: o.i }); }); });
  if (!o.tablet) I.tablet.forEach((q, n) => { if (S.tablet[n] == null) ek('tablet_' + n, q.p, ['et_tablet'], .5, 'push_button', () => { S.tablet[n] = o.i; o.tablet = yeniTablet(); O.de('tablet_alindi', { i: o.i }); }); });
}
const tut = (O, o, k) => { O.s.ist.hat[k].kim = o.i; o.hat = k; O.de('hat_aldi', { k }); };
/** Eldeki hortum ya da yük bırakılır; guc verilirse yük atılır. */
export function hatBirak(O, o, geri, guc) {
  const h = o.hat; if (!h) return; if (h.startsWith('y_')) { yukBirak(O, o, guc ?? 0); return; } o.hat = null; const S = O.s.ist; if (!S) return;
  if (S.hat[h]) S.hat[h].kim = null;
  O.de('hat_birakti', { k: h, geri });
}
export function gemiyeBin(O, o) { if (o.hat) hatBirak(O, o, true); o.yer = 'ic'; o.p = [...O.h.v.istasyonlar.hava_kilidi.dur]; o.v = [0, 0, 0]; o.kul = null; o.govde = -Math.PI / 2; O.de('bindi', { i: o.i }); }
export function istasyonaGec(O, o) { O.elindekiniBirak(o); o.yer = 'ist'; o.p = [...Y(O).tunelAgzi]; o.v = [0, 0, 0]; o.kul = null; o.govde = Math.PI / 2; O.de('indi', { i: o.i }); }

export function istAdim(O, dt) {
  const s = O.s, S = s.ist; if (!S) return; const I = Y(O); let yak = false;
  for (const o of s.oy) if (o.yer === 'ist') { if (uz2(o.p, I.kapi.c) < 2.6) yak = true; if (o.p[0] < I.gemiX && !(o.olu > 0)) { gemiyeBin(O, o); continue; }
    if (o.hat === 'yakit') { const q = I.hortum; if (uz3(o.p, q.cikis) > q.boy) { hatBirak(O, o, true); O.sersemlet(o, .7, 'cekti'); } } }
  const e = S.kapi; S.kapi = kis(S.kapi + (yak ? 1.8 : -1.2) * dt, 0, 1); O.h.istKapi.kapali = S.kapi < .5; if (e === 0 && S.kapi > 0) O.de('ist_kapi', { p: I.kapi.c });
  for (const y of S.yuk) if ((y.v || y.yuru) && uz2(y.p, I.kapi.c) < 2.6 && y.p[0] > 20) S.kapi = Math.min(1, S.kapi + dt * 2); yukAdim(O, dt);
  // geri sayım: herkes binince kısalır, herkes oturunca 6 sn
  const L = sag(O), T = O.sefer.sayac; if (!L.length) return; const bin = L.every(o => o.yer === 'ic'), otur = L.every(o => o.koltuk != null); if (bin && S.t > T.hepsiBindi && L.every(o => o.giysi && o.tablet) && S.hat.yakit.yuva != null) S.t = T.hepsiBindi; if (otur && S.t > T.hepsiOturdu) S.t = T.hepsiOturdu;
  const a = Math.ceil(S.t); S.t = Math.max(0, S.t - dt); const b = Math.ceil(S.t); if (a !== b && (b <= 10 || b === 60 || b === 30)) O.de('sayim', { n: b }); if (S.t <= 0) kalk(O);
}
/** Sayaç sıfır: istasyondaki hatalar gemiye işler, gemide olmayan ölür. */
function kalk(O) {
  const s = O.s, S = s.ist, y = yakitEtiket(S); s.evre = 'kalkis'; s.kalkis = { t: 0 }; s.gorev = null;
  const iyi = y === 'fuel', Yk = O.d.yakit; s.yakit = y === 'foul' ? 'kirli' : 'iyi'; s.yakitD += iyi || y === 'foul' ? Yk.bas : Yk.az; const i = S.hat.yakit.i;
  if (!iyi) { s.yakitNeden = y === 'foul' ? 'foul' : y === 'full' ? 'full' : 'yok'; suc(O, 'sen', 'yakit_' + s.yakitNeden, { i }); }
  yukKalkis(O);
  for (const o of s.oy) if (o.yer === 'ist' && !(o.olu > 0)) { o.hat = null; O.olum(o, 'istasyonda_kaldi'); suc(O, 'sen', 'istasyonda_kaldi', { i: o.i }); }
  s.ist = null; O.de('kalkis', { yakit: s.yakit }); O.evreGec('kalkis');
}
export function kalkisAdim(O, dt) {
  const s = O.s, K = s.kalkis, D = O.sefer.kalkis, e = K.t; K.t += dt; s.sarsinti = Math.max(s.sarsinti, K.t < 3 ? K.t / 3 : K.t > D.sure - 6 ? .3 : .75);
  if (e < D.kopma && K.t >= D.kopma) { sars(O, 1, 'koptu'); O.de('koptu', { k: 'yercekimi', p: O.yer('halka') }); O.mesaj('k_koptu'); }
  if (K.t >= D.sure) { s.kalkis = null; s.sis.yercekimi.acik = false; O.evreGec('yorunge'); }
}
/** Kalkışta geriye itilme (m/sn); yalnız bağlı olmayanlar. */
export const itis = O => { const K = O.s.kalkis, D = O.sefer.kalkis; return K ? D.itis * kis(K.t / 3, 0, 1) * kis((D.sure - K.t) / 4, 0, 1) : 0; };

// ---- uyku atlaması ----
export function uykuAdim(O, dt) {
  const s = O.s, U = s.uyku, D = O.sefer.uyku; U.t -= dt;
  if (U.hal === 'bekle') { const L = canli(O); if (L.length && (L.every(o => o.kapsul != null) || U.t <= 0)) { U.hal = 'gec'; U.t = D.gecis; for (const o of L) if (o.kapsul == null && !(o.olu > 0)) { O.olum(o, 'uyanik_kaldi'); suc(O, 'sen', 'uyanik_kaldi', { i: o.i }); } O.de('uyku_basladi', { yil: U.yil }); } return; }
  if (!U.gecti && U.t < D.gecis / 2) { U.gecti = true; s.ly = U.son; yillar(O); for (const o of s.oy) o.tok = Math.min(o.tok, 46); if (s.fidan.hal === 'askida') { if (s.fidan.su < 35) fidanYarala(O, 26, 'sen', 'fidan_kuru'); s.fidan.su = Math.min(s.fidan.su, 22); fidanBuyut(O, .1); } for (const q of s.sera) if (q.ek) { q.b = Math.min(1, q.b + .5); q.su = 20; } }
  if (U.t <= 0) { for (const o of s.oy) if (o.kapsul != null) { const k = O.h.kapsuller[o.kapsul - 1]; o.kapsul = null; o.p = [...k.dur]; o.v = [0, 0, 0]; } s.uyku = null; O.de('uyandik', { yil: U.yil, k: U.yip }); O.siradaki(); }
}
/** Yıllar geçti: yangınlar söner, uyurgezerler yatağına bırakılır, gemi kalıcı olarak biraz daha kötüdür. */
function yillar(O) {
  const s = O.s, L = O.V.deste.yipranma.filter(k => !s.yip.includes(k)), k = O.r.sec(L.length ? L : O.V.deste.yipranma); s.uyku.yip = k; s.yip.push(k); s.yangin = []; s.dokuntu = []; s.goktasi = null; s.firtina = null; s.kilit = null; s.motor.yan = false; s.isi = O.d.isi.bas; s.kriyoT = 10; s.sic = 20; s.oks = Math.max(s.oks, 60); s.pil = Math.max(s.pil, 55); s.bobin = true; s.disIs = {}; s.yama = []; kilitKur(s); for (const o of s.oy) { o.ip = false; o.tabAc = false; } for (const e of s.esya.filter(e => e.dis)) O.esyaSil(e); s.temiz = Math.max(s.temiz, .85);
  for (const y of s.yolcu) if (y.hal !== 'uyur') { y.hal = 'uyur'; y.uyan = 0; y.isSay = 0; y.is = null; y.el = null; if (y.yabanci) y.gitti = true; else y.p = [...O.h.kapsuller[y.no - 1].p]; }
  for (const o of s.oy) o.kilavuz = null; for (const q of [...SISLER, ...MAKINELER]) { const x = s.sis[q] ?? s.mak[q]; if (x.gecici > 0) x.gecici = Math.min(x.gecici, 70); }
  if (!s.inek.yok) { s.inek.aclik = Math.max(s.inek.aclik, 48); if (s.inek.hal === 'ye' || s.inek.hal === 'cek') { s.inek.hal = 'saskin'; s.inek.t = 0; s.inek.hedef = null; s.inek.kopti = false; s.inek.yut = 0; } } for (const o of s.oy) o.cek = false;
}
