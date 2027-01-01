// Kalkış istasyonu: hortum, vana, kablolar, giysi, tablet, geri sayım, kalkış. Terk edilmiş istasyonda aynı salon parça toplama yeridir. Uyku atlaması da burada.
import { kis, uz2, uz3 } from './geo.js';
import { kilitKur } from './kilit.js';
import { yeniTablet } from './tablet.js';
import { ariza, sars, suc, SISLER, MAKINELER } from './sistemler.js';

export const KABLO = { kirmizi: 'kalkan', mavi: 'oksijen', sari: 'kriyo' }, RENK = Object.keys(KABLO);
const kar = (r, L) => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r.bir() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hat = () => ({ kim: null, yuva: null, i: null });
/** Etiketler ve soketler her seferde karışır. ilk: öğretici; değilse işin yarısı hazır (yer ekibi yanlış da takmış olabilir). */
export function istKur(O, ilk) {
  const r = O.r, y = kar(r, [0, 1, 2]), k = kar(r, [0, 1, 2]), T = O.sefer.sayac;
  const S = O.s.ist = { mod: 'kalkis', t: ilk ? T.ilk : T.kisa, ilk: !!ilk, yer: { fuel: y[0], full: y[1], foul: y[2] }, soket: { kirmizi: k[0], mavi: k[1], sari: k[2] }, hat: { yakit: hat(), kirmizi: hat(), mavi: hat(), sari: hat() }, vana: false, giysi: {}, tablet: {}, kapi: 0, parca: [] };
  if (!ilk) { const H = kar(r, ['yakit', ...RENK]).slice(0, 2); for (const h of H) S.hat[h].yuva = h === 'yakit' ? S.yer[r.sans(.35) ? r.sec(['full', 'foul']) : 'fuel'] : S.soket[h]; S.hazir = H; if (!H.includes('yakit') && r.sans(.5)) S.vana = true; }
}
/** Bu hortumun takılı olduğu etiket: fuel | full | foul | null */
export const yakitEtiket = S => { const y = S.hat.yakit.yuva; return y == null ? null : Object.keys(S.yer).find(k => S.yer[k] === y); };
export const kabloDogru = (S, r) => S.hat[r].yuva === S.soket[r];
const Y = O => O.h.v.ist;
/** Yaşayan, bağlı oyuncular. */
export const canli = O => O.s.oy.filter(o => o.yer !== 'yok'), sag = O => canli(O).filter(o => !(o.olu > 0));

export function istAdaylar(O, o, ek) {
  const s = O.s, S = s.ist, I = Y(O); if (!S) return;
  if (S.mod === 'terk') { if (!o.hat) for (const p of S.parca) if (p.kim == null && !p.alindi) ek('parca_' + p.id, p.p, ['et_parca'], 1, 'push_button', () => { p.kim = o.i; o.hat = 'parca_' + p.id; O.de('parca_alindi', { p: p.p }); }, { erisim: 2.3, yakin: 1.4 }); return; }
  const h = o.hat;
  if (!h) {
    const Yk = S.hat.yakit; if (Yk.yuva == null && Yk.kim == null) ek('hat_yakit', I.hortum.p, ['et_hortum'], .8, 'push_button', () => tut(O, o, 'yakit'), { erisim: 2.4, yakin: 1.5 });
    for (const r of RENK) { const x = S.hat[r]; if (x.yuva == null && x.kim == null) ek('hat_' + r, I.kablo[r].p, ['et_kablo_al', { k: 'r_' + r }], .6, 'push_button', () => tut(O, o, r), { erisim: 2.2, yakin: 1.3 }); }
    for (const [k, x] of Object.entries(S.hat)) if (x.yuva != null) { const q = (k === 'yakit' ? I.yuva : I.soket)[x.yuva]; ek('cikar_' + k, q.p, [k === 'yakit' ? 'et_hortum_cikar' : 'et_kablo_cikar', { k: 'r_' + k }], 1, 'pull_lever', () => { x.yuva = null; tut(O, o, k); O.de('cikti', { k, p: q.p }); }, { erisim: 2.1, onem: -.03 }); }
  } else {
    const L = h === 'yakit' ? I.yuva : I.soket, dolu = new Set(Object.entries(S.hat).filter(([k, x]) => (k === 'yakit') === (h === 'yakit') && x.yuva != null).map(([, x]) => x.yuva));
    L.forEach((q, n) => { if (!dolu.has(n)) ek('tak_' + n, q.p, [h === 'yakit' ? 'et_hortum_tak' : 'et_kablo_tak'], 1, 'push_button', () => { const x = S.hat[h]; x.kim = null; x.yuva = n; x.i = o.i; o.hat = null; O.de('takildi', { k: h, p: q.p }); }, { erisim: 2.2, onem: .04 }); });
  }
  if (!S.vana) ek('vana', I.vana.p, ['et_vana'], 2.4, 'pull_lever', () => { S.vana = true; O.de('vana', { p: I.vana.p }); });
  if (!o.giysi) I.dolap.forEach((q, n) => { if (S.giysi[n] == null) ek('giysi_' + n, q.p, ['et_giysi_al'], 2, 'push_button', () => { S.giysi[n] = o.i; o.giysi = true; O.de('giyindi', { i: o.i }); }); });
  if (!o.tablet) I.tablet.forEach((q, n) => { if (S.tablet[n] == null) ek('tablet_' + n, q.p, ['et_tablet'], .5, 'push_button', () => { S.tablet[n] = o.i; o.tablet = yeniTablet(); O.de('tablet_alindi', { i: o.i }); }); });
}
const tut = (O, o, k) => { O.s.ist.hat[k].kim = o.i; o.hat = k; O.de('hat_aldi', { k }); };
/** Eldeki hortum, kablo ya da parça yere bırakılır. */
export function hatBirak(O, o, geri) {
  const h = o.hat; if (!h) return; o.hat = null; const S = O.s.ist; if (!S) return;
  if (h.startsWith('parca_')) { const p = S.parca.find(q => 'parca_' + q.id === h); if (p) { p.kim = null; if (o.yer === 'ist') p.p = [o.p[0], .45, o.p[2]]; } } else if (S.hat[h]) S.hat[h].kim = null;
  O.de('hat_birakti', { k: h, geri });
}
export function gemiyeBin(O, o) {
  const S = O.s.ist, h = o.hat; if (h?.startsWith('parca_')) { const p = S.parca.find(q => 'parca_' + q.id === h); p.alindi = true; p.kim = null; o.hat = null; S.say = (S.say ?? 0) + 1; O.s.govde = Math.min(100, O.s.govde + O.V.bolge.istasyon.kural.govde); O.de('parca_geldi', { n: S.say, i: o.i }); } else if (h) hatBirak(O, o, true);
  o.yer = 'ic'; o.p = [...O.h.v.istasyonlar.hava_kilidi.dur]; o.v = [0, 0, 0]; o.kul = null; o.govde = -Math.PI / 2; O.de('bindi', { i: o.i });
}
export function istasyonaGec(O, o) { O.elindekiniBirak(o); o.yer = 'ist'; o.p = [...Y(O).tunelAgzi]; o.v = [0, 0, 0]; o.kul = null; o.govde = Math.PI / 2; O.de('indi', { i: o.i }); }

export function istAdim(O, dt) {
  const s = O.s, S = s.ist; if (!S) return; const I = Y(O); let yak = false;
  for (const o of s.oy) if (o.yer === 'ist') { if (uz2(o.p, I.kapi.c) < 2.6) yak = true; if (o.p[0] < I.gemiX && !(o.olu > 0)) { gemiyeBin(O, o); continue; }
    if (o.hat && !o.hat.startsWith('parca_')) { const q = o.hat === 'yakit' ? I.hortum : I.kablo[o.hat]; if (uz3(o.p, q.cikis) > (o.hat === 'yakit' ? q.boy : I.kabloBoy)) { hatBirak(O, o, true); O.sersemlet(o, .7, 'cekti'); } } }
  for (const y of s.yolcu) if (y.yer === 'ist' && uz2(y.p, I.kapi.c) < 2.6) yak = true;
  const e = S.kapi; S.kapi = kis(S.kapi + (yak ? 1.8 : -1.2) * dt, 0, 1); O.h.istKapi.kapali = S.kapi < .5; if (e === 0 && S.kapi > 0) O.de('ist_kapi', { p: I.kapi.c });
  if (S.mod === 'terk') { S.t = Math.max(0, S.t - dt); return; }
  // geri sayım: herkes binince kısalır, herkes oturunca 6 sn
  const L = sag(O), T = O.sefer.sayac; if (!L.length) return; const bin = L.every(o => o.yer === 'ic'), otur = L.every(o => o.koltuk != null); if (bin && S.t > T.hepsiBindi) S.t = T.hepsiBindi; if (otur && S.t > T.hepsiOturdu) S.t = T.hepsiOturdu;
  const a = Math.ceil(S.t); S.t = Math.max(0, S.t - dt); const b = Math.ceil(S.t); if (a !== b && (b <= 10 || b === 60 || b === 30)) O.de('sayim', { n: b }); if (S.t <= 0) kalk(O);
}
/** Sayaç sıfır: istasyondaki hatalar gemiye işler, gemide olmayan ölür. */
function kalk(O) {
  const s = O.s, S = s.ist, y = yakitEtiket(S); s.evre = 'kalkis'; s.kalkis = { t: 0 }; s.gorev = null;
  s.yakit = y === 'fuel' && S.vana ? 'iyi' : y === 'foul' ? 'kirli' : 'az'; const i = S.hat.yakit.i;
  if (s.yakit !== 'iyi') { s.yakitNeden = y === 'foul' ? 'foul' : y === 'full' ? 'full' : y == null ? 'yok' : 'vana'; suc(O, 'sen', 'yakit_' + s.yakitNeden, { i }); }
  s.eksik = []; for (const r of RENK) if (!kabloDogru(S, r)) { const k = KABLO[r]; s.eksik.push(k); ariza(O, k, 'sigorta', null); suc(O, 'sen', S.hat[r].yuva == null ? 'kablo_yok' : 'kablo_yanlis', { k, i: S.hat[r].i }); }
  for (const o of s.oy) if (o.yer === 'ist' && !(o.olu > 0)) { o.hat = null; O.olum(o, 'istasyonda_kaldi'); suc(O, 'sen', 'istasyonda_kaldi', { i: o.i }); }
  s.kopan = O.r.sec(['isik', 'oks_makine', 'yercekimi', 'motor'].filter(k => !(s.sis[k] ?? s.mak[k]).bozuk)); s.ist = null; O.de('kalkis', { yakit: s.yakit, eksik: s.eksik }); O.evreGec('kalkis');
}
export function kalkisAdim(O, dt) {
  const s = O.s, K = s.kalkis, D = O.sefer.kalkis, e = K.t; K.t += dt; s.sarsinti = Math.max(s.sarsinti, K.t < 3 ? K.t / 3 : K.t > D.sure - 6 ? .3 : .75);
  if (e < D.kopma && K.t >= D.kopma) { sars(O, 1, 'koptu'); ariza(O, s.kopan, s.sis[s.kopan] ? 'kablo' : 'sikisti', null); O.de('koptu', { k: s.kopan, p: O.yer(s.kopan) }); }
  if (K.t >= D.sure) { s.kalkis = null; s.panelAcik = false; s.sis.yercekimi.acik = false; O.de('motor_sustu', {}); O.evreGec('yorunge'); }
}
/** Kalkışta geriye itilme (m/sn); yalnız bağlı olmayanlar. */
export const itis = O => { const K = O.s.kalkis, D = O.sefer.kalkis; return K ? D.itis * kis(K.t / 3, 0, 1) * kis((D.sure - K.t) / 4, 0, 1) : 0; };

// ---- terk edilmiş istasyon ----
export function yanas(O) { const s = O.s, K = O.V.bolge.istasyon.kural, I = Y(O), n = Math.min(I.parca.length, 3 + 2 * canli(O).length), L = kar(O.r, I.parca).slice(0, n); s.ist = { mod: 'terk', t: K.sure, sure: K.sure, kapi: 0, parca: L.map((p, id) => ({ id, p: [...p], kim: null })), hat: {}, giysi: {}, tablet: {}, say: 0 }; O.de('yanasti', {}); }
export function ayril(O) { const s = O.s; if (!s.ist) return; for (const o of s.oy) if (o.yer === 'ist' && !(o.olu > 0)) { o.hat = null; O.olum(o, 'istasyonda_kaldi'); suc(O, 'sen', 'istasyonda_kaldi', { i: o.i }); } for (const y of s.yolcu) if (y.yer === 'ist') { y.gitti = true; y.hal = 'uyur'; y.yer = undefined; } for (const o of s.oy) if (o.hat) o.hat = null; s.ist = null; O.de('ayrildik', {}); sars(O, .4, 'ayril'); }

// ---- uyku atlaması ----
export function uykuAdim(O, dt) {
  const s = O.s, U = s.uyku, D = O.sefer.uyku; U.t -= dt;
  if (U.hal === 'bekle') { const L = canli(O); if (L.length && (L.every(o => o.kapsul != null) || U.t <= 0)) { U.hal = 'gec'; U.t = D.gecis; for (const o of L) if (o.kapsul == null && !(o.olu > 0)) { O.olum(o, 'uyanik_kaldi'); suc(O, 'sen', 'uyanik_kaldi', { i: o.i }); } O.de('uyku_basladi', { yil: U.yil }); } return; }
  if (!U.gecti && U.t < D.gecis / 2) { U.gecti = true; s.ly = U.son; yillar(O); }
  if (U.t <= 0) { for (const o of s.oy) if (o.kapsul != null) { const k = O.h.kapsuller[o.kapsul - 1]; o.kapsul = null; o.p = [...k.dur]; o.v = [0, 0, 0]; } s.uyku = null; O.de('uyandik', { yil: U.yil, k: U.yip }); O.siradaki(); }
}
/** Yıllar geçti: yangınlar söner, uyurgezerler yatağına bırakılır, gemi kalıcı olarak biraz daha kötüdür. */
function yillar(O) {
  const s = O.s, L = O.V.deste.yipranma.filter(k => !s.yip.includes(k)), k = O.r.sec(L.length ? L : O.V.deste.yipranma); s.uyku.yip = k; s.yip.push(k); s.yangin = []; s.dokuntu = []; s.goktasi = null; s.firtina = null; s.kilit = null; s.motor.yan = false; s.isi = O.d.isi.bas; s.kriyoT = 10; s.sic = 20; s.oks = Math.max(s.oks, 60); s.pil = Math.max(s.pil, 55); s.bobin = true; s.eva = {}; s.yama = []; kilitKur(s); for (const o of s.oy) { o.ip = false; o.tabAc = false; } for (const e of s.esya.filter(e => e.dis)) O.esyaSil(e); s.temiz = Math.max(s.temiz, .85);
  for (const y of s.yolcu) if (y.hal !== 'uyur') { y.hal = 'uyur'; y.uyan = 0; y.isSay = 0; y.is = null; y.el = null; if (y.yabanci) y.gitti = true; else y.p = [...O.h.kapsuller[y.no - 1].p]; }
  for (const o of s.oy) o.kilavuz = null; for (const q of [...SISLER, ...MAKINELER]) { const x = s.sis[q] ?? s.mak[q]; if (x.gecici > 0) x.gecici = Math.min(x.gecici, 70); }
  if (!s.inek.yok) { s.inek.aclik = Math.max(s.inek.aclik, 48); if (s.inek.hal === 'ye' || s.inek.hal === 'cek') { s.inek.hal = 'saskin'; s.inek.t = 0; s.inek.hedef = null; s.inek.kopti = false; s.inek.yut = 0; } } for (const o of s.oy) o.cek = false;
}
