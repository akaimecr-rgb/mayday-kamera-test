// Gemi sistemleri: enerji, yerçekimi, oksijen, ısı, kriyo, bant, yangın, fırtına, göktaşı, hava kilidi. Saf JS.
import { kis, uz2, uz3 } from './geo.js';

export const SISLER = ['isik', 'yercekimi', 'oksijen', 'kriyo', 'kalkan', 'motor'];
export const MAKINELER = ['reaktor', 'halka', 'oks_makine', 'sogutucu', 'motor_kol'];
export const MAK_SIS = { halka: 'yercekimi', oks_makine: 'oksijen', sogutucu: 'kriyo' };
const SIS_MAK = { yercekimi: 'halka', oksijen: 'oks_makine', kriyo: 'sogutucu' };

export function sistemKur(s, d) {
  s.sis = {}; for (const k of SISLER) s.sis[k] = { acik: k !== 'kalkan' && k !== 'motor', bozuk: null, gecici: 0, tur: null, kabloGeri: false, uyardi: false };
  s.mak = {}; for (const k of MAKINELER) s.mak[k] = { bozuk: null, gecici: 0, uyardi: false };
  Object.assign(s, { pil: d.enerji.pilBas, oks: 100, govde: d.govde.bas, isi: d.isi.bas, kriyoT: 10, kriyoSay: 0, g: 1, uretim: 0, yuk: 0, asiri: 0, temiz: 1, bobin: true, isikVar: true,
    motor: { yan: false, kim: null, t: 0 }, yangin: [], delik: [], dokuntu: [], sic: 20, panelAcik: true, yip: [], yakit: 'iyi', yakitD: 0, karisik: null, gevsek: 0, firtina: null, goktasi: null, kilit: null, sarsinti: 0, sonSalter: null });
}
export const calisir = (O, k) => { const s = O.s, x = s.sis[k], m = SIS_MAK[k]; return x.acik && !x.bozuk && !(m && s.mak[m].bozuk) && !(k === 'kalkan' && (!s.bobin || !s.gel?.kalkan)) && !(k === 'yercekimi' && !s.gel?.halka); };
/** Henüz takılmamış sistem: hangi yenilik açar (yoksa null). */
export const kilitliSis = (O, k) => (k === 'yercekimi' && !O.s.gel?.halka ? 'halka' : k === 'kalkan' && !O.s.gel?.kalkan ? 'kalkan' : null);
export const yercekimsiz = O => O.s.g < O.d.yercekimi.esik;

/** kim: 'sen' (mürettebat) | 'inek' | 'yolcu' | 'uzay'. Mürettebatsa bilgi.i hangi oyuncu olduğunu söyler (yoksa o an iş yapan). */
export function suc(O, kim, neden, bilgi) { if (O.tahmin) return; const u = O.s.suc, i = kim === 'sen' ? bilgi?.i ?? O.aktor ?? null : null; u[kim] = (u[kim] ?? 0) + 1; u.liste.push({ kim, neden, t: Math.round(O.s.bt), b: O.s.bi, i }); O.de('suc', { kim, neden, ...bilgi, i }); }

/** Son işlemler: kim, neyi. kim 'sen' = mürettebat (i: hangisi). h: başına gelen oyuncu. */
export function kayit(O, ne, x = {}) { if (O.tahmin) return; const kim = x.kim ?? 'sen', s = O.s; s.kayitNo = (s.kayitNo ?? 0) + 1; s.kayit = [{ no: s.kayitNo, t: Math.round(s.bt), ne, k: x.k ?? null, kim, i: x.i !== undefined ? x.i : kim === 'sen' ? O.aktor ?? null : null, h: x.h ?? null }, ...(s.kayit ?? [])].slice(0, 8); }
export function salter(O, k, acik, kim = 'sen') {
  const x = O.s.sis[k]; if (x.acik === acik) return; if (acik && kilitliSis(O, k)) { O.de('red', { neden: 'kilitli_' + k }); return; } x.acik = acik; O.s.sonSalter = { k, kim, acik, i: O.aktor ?? null }; kayit(O, acik ? 'ac' : 'kapat', { k, kim }); O.de('salter', { k, acik, kim, p: O.h.panoKol(O.h.v.pano.sira.indexOf(k)) });
}
/** Bir sistemi ya da makineyi bozar. tip: kablo | sigorta | sikisti | durdu | sokuldu */
export function ariza(O, k, tip, kim, neden, i) {
  const x = O.s.sis[k] ?? O.s.mak[k]; if (!x || x.bozuk) return false;
  x.bozuk = tip; x.gecici = 0; x.tur = null; x.uyardi = false; if (tip === 'kablo') x.kabloGeri = false;
  O.de('ariza', { k, tur: tip, kim, p: O.yer(k), kaynak: O.kaynak ?? kim ?? 'gemi' }); if (kim) suc(O, kim, neden ?? 'ariza', i != null ? { k, i } : { k }); return true;
}
export function onar(O, k, tur, sure = 0) {
  const x = O.s.sis[k] ?? O.s.mak[k]; x.bozuk = null; x.kac = sure ? (x.kac ?? 0) + 1 : 0; x.gecici = sure * x.kac * (O.kisiSay() < 2 ? O.d.tempo.yalniz.bant : 1); /* aynı şeye her geçici tamir bir öncekinden uzun dayanır: döngüye girmez */ x.tur = sure ? tur : null; x.i = O.aktor ?? null; x.uyardi = false; x.kabloGeri = false; O.s.tamir[tur] = (O.s.tamir[tur] ?? 0) + 1; O.de('onarildi', { k, tur, gecici: sure > 0, p: O.yer(k) });
}
export const bozukMu = (O, k) => !!(O.s.sis[k] ?? O.s.mak[k])?.bozuk;

export function sars(O, guc, neden) { O.s.sarsinti = Math.max(O.s.sarsinti, guc); O.de('sarsinti', { guc, neden }); O.sarsildi?.(guc); }

export function yanginCikar(O, p, kim, neden, i) {
  if (O.s.yangin.length >= O.d.yangin.sayi) return null; const y = { id: ++O.s.sayac, p: [p[0], 0, p[2]], b: O.d.yangin.bas, t: 0, oda: O.h.oda(p[2]) };
  O.s.yangin.push(y); O.de('yangin', { id: y.id, p: y.p }); if (kim) suc(O, kim, neden, { i }); return y;
}
export function motorYak(O, yan, kim = 'sen') {
  const m = O.s.motor; if (m.yan === yan) return true;
  if (yan && (!calisir(O, 'motor'))) { O.de('red', { neden: O.s.sis.motor.bozuk ? 'motor_bozuk' : 'motor_salter' }); return false; } if (yan && (O.s.evre === 'yorunge' || O.s.evre === 'durak' || O.s.oylama?.kirilma)) { O.de('red', { neden: O.s.oylama?.kirilma ? 'motor_fren' : 'motor_rota' }); return false; }
  m.yan = yan; m.kim = kim; m.i = O.aktor ?? null; m.t = 0; if (yan) O._motorB = true; kayit(O, yan ? 'motor_ac' : 'motor_kapa', { kim }); O.de(yan ? 'motor_basla' : 'motor_dur', { kim }); return true;
}
/** Kahve ya da su dökülür: elektrikli bir şeyin yanındaysa kısa devre, değilse kaygan yer. */
export function dok(O, p, kim, i) {
  const y = { id: ++O.s.sayac, p: [...p], t: O.d.kahve.omur, havada: yercekimsiz(O), kim }; let en = null, eu = O.d.kahve.panelUzak;
  for (const [k, q] of Object.entries(O.h.v.paneller)) { const u = uz3(p, q); if (u < eu) { eu = u; en = k; } }
  O.h.v.pano.sira.forEach((k, i) => { const u = uz3(p, O.h.panoKol(i)); if (u < eu) { eu = u; en = k; } });
  for (const m of ['halka', 'oks_makine', 'sogutucu']) { const u = uz3(p, O.yer(m)); if (u < eu) { eu = u; en = MAK_SIS[m]; } }
  O.de('dokuldu', { p: y.p, k: en }); O.tabletIslat?.(y.p);
  if (en && ariza(O, en, 'sigorta', kim, 'kahve', i)) { O.de('kisa_devre', { k: en, p: O.yer(en) }); return; }
  O.s.dokuntu.push(y);
}
export function goktasiGel(O) { if (O.s.goktasi) return false; O.s.goktasi = { t: O.d.goktasi.uyari * (O.s.disIs.anten && !O.s.disIs.anten.tamam ? O.d.eva.antenUyari : 1), kacti: false, yon: O.r.sans(.5) ? 1 : -1 }; O.de('goktasi_uyari', {}); return true; }
export function firtinaGel(O, sure, uyari = 25) { if (O.s.firtina) return false; if (O.s.disIs.anten && !O.s.disIs.anten.tamam) uyari *= O.d.eva.antenUyari; O.s.firtina = { t: -uyari, sure, ariza: O.d.firtina.arizaAra, korunan: 0 }; O.de('firtina_uyari', { uyari }); return true; }

export function sistemAdim(O, dt) {
  const s = O.s, d = O.d, E = d.enerji;
  // enerji
  const fir = s.firtina && s.firtina.t > 0;
  // kalıcı yıpranma (uyku atlamaları) ve geminin kusuru
  const yp = k => s.yip.reduce((a, x) => a + (x === k), 0), ku = O.V?.deste.kusur[s.kusur] ?? {}, bGun = s.panelAcik === false || s.evre === 'istasyon' ? 0 : s.bolge ? O.V.bolge[s.bolge].gunes : s.durak?.id === 'gunes' ? 1.5 : 1, GL = O.V.gelisim.liste, pilEn = (s.kusur === 'zayif_pil' ? ku.enCok : 100) - 12 * yp('pil') + (s.gel?.ikinci_pil ? GL.ikinci_pil.pil : 0), dunya = s.evre === 'istasyon' || s.evre === 'kalkis' || s.evre === 'varis'; /* gezegende yerçekimi ve hava bedava */
  s.uretim = (E.gunes + (s.gel?.gunes_kanadi ? GL.gunes_kanadi.guc : 0) - .8 * yp('panel') - (s.disIs.goze && !s.disIs.goze.tamam ? O.d.eva.gozeGuc : 0)) * s.temiz * bGun * (fir ? E.firtinaGunes : 1) + (s.mak.reaktor.bozuk ? 0 : E.reaktor - .4 * yp('reaktor')) + (dunya ? 12 : 0) + (O.kisiSay() < 2 ? O.d.tempo.yalniz.guc : 0); s.pilEn = pilEn;
  let y = 0; for (const k of SISLER) if (s.sis[k].acik && !s.sis[k].bozuk && (k !== 'motor' || s.motor.yan)) y += E.tuketim[k]; s.yuk = y;
  s.pil = kis(s.pil + (s.uretim - y) * E.pilHiz * dt, 0, Math.max(pilEn, s.pil > pilEn ? s.pil - dt : 0));
  if (y > E.sinir) { if (s.asiri === 0) O.de('asiri_yuk', {}); s.asiri += dt; } else s.asiri = Math.max(0, s.asiri - dt * 2);
  const bitik = s.pil <= 0 && y > s.uretim, at = bitik && s.pilSay && !s.sabit ? ['yercekimi', 'kriyo'].find(k => s.sis[k].acik && !s.sis[k].bozuk) : null;
  if (at) { s.pil = 8; s.pilSay++; salter(O, at, false, 'gemi'); O.de('yuk_atildi', { k: at }); O.mesaj('pil_atti', { k: at }); } /* pil ikinci kez biterse hepsi atmaz: gemi en çok yiyeni kendi kapatır, motor sürer */
  else if (s.asiri > E.asiriSure * (s.kusur === 'hassas' ? ku.sure : 1) || bitik) {
    const pil = s.pil <= 0; if (pil) s.pilSay = 1; for (const k of SISLER) s.sis[k].acik = false; s.asiri = 0; s.pil = Math.max(s.pil, 8); s.motor.yan = false; O.de('salterler_atti', { pil }); kayit(O, 'atti', { kim: s.sonSalter?.kim ?? 'gemi', i: s.sonSalter?.i ?? null });
    suc(O, s.sonSalter?.acik && s.sonSalter.kim === 'yolcu' ? 'yolcu' : 'sen', pil ? 'pil_bitti' : 'asiri_yuk', { i: s.sonSalter?.i });
  }
  s.isikVar = calisir(O, 'isik');
  // yerçekimi
  const eski = s.g, hedef = dunya || calisir(O, 'yercekimi') && !(s.gevsek > 0) ? 1 : 0; s.g = kis(s.g + (hedef ? d.yercekimi.cikis : -d.yercekimi.inis) * dt, 0, 1);
  const es = d.yercekimi.esik; if (eski >= es && s.g < es) { O.de('yercekimi_gitti', {}); s.yercekimiKayip = 0; } if (eski < es && s.g >= es) { O.de('yercekimi_geldi', {}); O.yercekimiGeldi?.(); }
  // geçici tamirler
  for (const k of [...SISLER, ...MAKINELER]) {
    const x = s.sis[k] ?? s.mak[k]; if (!(x.gecici > 0) || x.bozuk) continue; x.gecici -= dt;
    if (x.gecici < d.bant.uyari && !x.uyardi) { x.uyardi = true; O.de('bant_aciliyor', { k, tur: x.tur, p: O.yer(k) }); }
    if (x.gecici <= 0) { const t = x.tur; ariza(O, k, s.sis[k] ? (x.eskiTip ?? 'kablo') : 'sikisti', 'sen', t === 'bant' ? 'bant' : t === 'vur' ? 'vur' : 'el', x.i); O.de('bant_koptu', { k, tur: t, p: O.yer(k) }); }
  }
  // ısı ve motor
  const m = s.motor; if (m.yan) { m.t += dt; if (!calisir(O, 'motor')) { m.yan = false; O.de('motor_dur', {}); } }
  const sg = calisir(O, 'kriyo') || (!s.mak.sogutucu.bozuk && s.sis.kriyo.acik) ? d.isi.sogut : d.isi.sogutBozuk;
  const isiE = s.isi, sey = m.yan && (s.ucus?.gaz ?? .7) <= .76 && s.ucus?.tur !== 'inis'; s.isi = kis(s.isi + ((m.yan ? d.isi.motor * (s.ucus?.gaz ?? .7) ** 2 * (s.gel?.cift_motor ? GL.cift_motor.isi : 1) * (s.yakit === 'kirli' ? d.isi.kirli : 1) * (s.disIs.meme && !s.disIs.meme.tamam ? d.eva.memeIsi : 1) * (s.kusur === 'sicak_motor' ? ku.kat : 1) * (1 + .07 * yp('motor')) : 0) - (s.isi > d.isi.bas ? sg * (1 - .07 * yp('sogutma')) * Math.max(m.yan ? 0 : .5, (s.isi - d.isi.bas) / 40) : 0)) * dt, d.isi.bas - 2, sey ? Math.max(d.isi.seyir, isiE - .8 * dt) : 110); /* seyir gazında uyarıya varmaz: aşırı ısınma gazı zorlayanın işidir */
  if (isiE < d.isi.uyari && s.isi >= d.isi.uyari) O.de('isi_uyari', {});
  if (s.isi >= d.isi.yangin) {
    const kim = m.kim === 'yolcu' ? 'yolcu' : 'sen'; m.yan = false; s.isi = 88; O.de('motor_dur', {}); O.de('motor_yandi', {});
    yanginCikar(O, [O.r.ara(-1.5, 1.5), 0, O.r.ara(42.6, 43.8)], kim, 'motor_uzun', m.i); ariza(O, 'sogutucu', 'sikisti', null);
  }
  // kriyo
  const kr = calisir(O, 'kriyo'), K = d.kriyo; s.kriyoT = kis(s.kriyoT + (kr ? -K.sogu * (yercekimsiz(O) ? K.yercekimsizSogu : 1) : K.isin) * dt, 0, 100);
  if (s.kriyoT > K.esik) { s.kriyoSay -= dt; if (s.kriyoSay <= 0) { s.kriyoSay = K.aralik; O.yolcuKaldir?.('sicak'); } } else s.kriyoSay = Math.min(s.kriyoSay, 2);
  // yangın
  for (const f of [...s.yangin]) {
    f.t += dt; f.b = Math.min(d.yangin.enCok, f.b + (yercekimsiz(O) ? d.yangin.yercekimsizBuyu : d.yangin.buyu) * dt);
    if (f.b <= .1) { s.yangin.splice(s.yangin.indexOf(f), 1); O.de('yangin_sondu', { id: f.id, p: f.p }); continue; }
    const say = Math.floor(f.t / d.yangin.zarar); if (say > (f.say ?? 0)) { f.say = say; const L = yakinSistem(O, f.oda); if (L.length) ariza(O, O.r.sec(L), 'sigorta', null); else s.govde -= 3; if (say % 2 === 0) yanginCikar(O, [kis(f.p[0] + O.r.ara(-1.6, 1.6), -3.4, 3.4), 0, f.p[2] + O.r.ara(-1.6, 1.6)], null); }
  }
  // döküntüler
  for (const q of [...s.dokuntu]) { q.t -= dt; if (q.t <= 0) s.dokuntu.splice(s.dokuntu.indexOf(q), 1); }
  // oksijen
  let ok = calisir(O, 'oksijen') ? d.oksijen.art * (s.kusur === 'sizinti' ? ku.art : 1) * (1 - .12 * yp('oksijen')) : -d.oksijen.azal * (s.kusur === 'sizinti' ? ku.azal : 1); if (dunya) ok = Math.max(ok, .5); if (ok < 0 && O.kisiSay() < 2) ok *= O.d.tempo.yalniz.hava; ok -= d.delik.hava * s.delik.length * (O.kisiSay() < 2 ? O.d.tempo.yalniz.hava : 1) * (s.oy.some(o => o.yer === 'ic' && !(o.olu > 0)) ? 1 : .3); /* içeride kimse yokken kapılar kapalı, yavaş kaçar */ for (const f of s.yangin) ok -= d.oksijen.yangin * f.b; if (s.kilit?.hal === 'kacak') ok -= d.oksijen.kacak;
  const oE = s.oks; s.oks = kis(s.oks + ok * dt, 0, 100); if (oE >= 35 && s.oks < 35) O.de('oksijen_az', {});
  if (s.oks <= 0) O.havasiz(dt); else s.havasizT = 0;
  // hava kilidi şakası
  if (s.kilit?.hal === 'sayim') { s.kilit.t -= dt; if (s.kilit.t <= 0) { s.kilit.hal = 'kacak'; O.de('kilit_kacak', {}); } }
  // göktaşı
  if (s.goktasi) { const g = s.goktasi; g.t -= dt; if (g.t <= 0) {
    s.goktasi = null; s.sonGoktasi = g.kacti ? 'kacti' : calisir(O, 'kalkan') ? 'kalkan' : 'carpti';
    if (g.kacti) { O.de('goktasi_gecti', {}); sars(O, .25, 'kacis'); }
    else if (s.sonGoktasi === 'kalkan') { s.pil = Math.max(1, s.pil - d.goktasi.kalkanPil); O.de('goktasi_kalkan', {}); sars(O, .4, 'kalkan'); }
    else { s.govde -= d.goktasi.govde * (s.gel?.zirh ? GL.zirh.zarar : 1); O.de('goktasi_carpti', {}); suc(O, 'uzay', 'goktasi'); sars(O, 1, 'goktasi'); ariza(O, O.r.sec(['isik', 'yercekimi', 'kriyo', 'motor'].filter(k => !bozukMu(O, k) && !kilitliSis(O, k)).concat(O.s.gel?.halka ? ['halka'] : ['sogutucu'])), 'sigorta', null); }
  } }
  // güneş fırtınası
  if (s.firtina) { const f = s.firtina, e = f.t; f.t += dt; if (e <= 0 && f.t > 0) O.de('firtina_basladi', {});
    if (f.t > 0) { if (calisir(O, 'kalkan')) f.korunan += dt; else { s.govde -= d.firtina.govde * (s.gel?.kalkan ? 1 : .5) * dt; f.ariza -= dt * (s.gel?.kalkan ? 1 : .6); if (f.ariza <= 0) { f.ariza = d.firtina.arizaAra; const L = SISLER.filter(k => k !== 'kalkan' && !s.sis[k].bozuk); if (L.length) ariza(O, O.r.sec(L.filter(k => !kilitliSis(O, k))), 'sigorta', 'uzay', 'firtina'); O.yolcuKaldir?.('firtina'); } } }
    if (f.t >= f.sure) { s.firtina = null; s.firtinaSay = (s.firtinaSay ?? 0) + 1; O.de('firtina_bitti', { korunan: f.korunan / f.sure }); } }
  s.sarsinti = Math.max(0, s.sarsinti - dt * .8);
  // bölme kapıları: ışık hattı varken açık durur; kesilince kapanır, yaklaşınca elle (yavaş) açılır. Koşan çarpar.
  for (const k of O.h.kapilar) { const a = s.kapi[k.id] ?? 1; let h = 1; if (!s.isikVar || s.kusur === 'agir_kapi') { h = 0; for (const p of O.kisiler()) if (Math.abs(p[2] - k.z) < 2.5 && Math.abs(p[0]) < 2.6) { h = 1; break; } } const y = kis(a + (h ? (s.isikVar ? 1.6 * (s.kusur === 'agir_kapi' ? ku.hiz : 1) * (1 - .15 * yp('kapi')) : .75) : -1.5) * dt, 0, 1); s.kapi[k.id] = y; if ((a === 0 && y > 0) || (a === 1 && y < 1)) O.de('kapi', { id: k.id, z: k.z, acik: h }); }
  if (s.govde <= 0) O.bitir('govde');
}
export function yakinSistem(O, oda) {
  const L = []; for (const [k, p] of Object.entries(O.h.v.paneller)) if (O.h.oda(p[2]) === oda && !O.s.sis[k].bozuk && !kilitliSis(O, k)) L.push(k);
  for (const k of ['halka', 'oks_makine', 'sogutucu']) if (!(k === 'halka' && !O.s.gel?.halka) && O.h.oda(O.yer(k)[2]) === oda && !O.s.mak[k].bozuk) L.push(k); return L;
}
export { uz2 };
