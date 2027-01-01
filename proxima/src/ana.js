// Giriş noktası: menüler, girdi, sabit adımlı döngü, seyir defteri, sonuç ekranı. #video modunda src/video.js devralır.
import { Vector3 } from 'three';
import { Oyun } from './cekirdek/oyun.js';
import { Harita } from './cekirdek/harita.js';
import { Sahne } from './gorunum/sahne.js';
import { Fizik } from './gorunum/fizik.js';
import { Arayuz, m, metinEkle } from './gorunum/arayuz.js';
import { gunTohumu, kartlar } from './cekirdek/deste.js';
import { Ses } from './gorunum/ses.js';
import { Sesler } from './gorunum/sesler.js';
import { json } from './gorunum/yukle.js';
import { Cok, adresKodu } from './cok.js';
import * as hayvanM from './cekirdek/hayvan/index.js';
import * as hayvanG from './gorunum/hayvan/index.js';
import * as ucusG from './gorunum/ucus/index.js';
let evaG = null;
import { HAYVAN_METIN, HAYVAN_SOZ } from './metin-hayvan.js';
import * as ucusM from './cekirdek/ucus/index.js';
import * as evaM from './cekirdek/eva/index.js';
import { AKIS } from './metin-akis.js';
import { UCUS_METIN } from './metin-ucus.js';
import { EKRAN } from './metin-ekran.js';
import { EVA_METIN } from './metin-eva.js';
import { RENKLER, RENK_ACIK, RENK_ESIK } from './ag/oda.js';
import { KOMUT, SAYFA } from './cekirdek/tablet.js';
import { hedef } from './cekirdek/hedef.js';
import { haritaUy } from './cekirdek/gelisim.js';

const DEFTER = 'proxima.defter', AYAR = 'proxima.ayar', VIDEO = /^#video/.test(location.hash), TEST = /^#test/.test(location.hash), ADIM = 1 / 60;
const oku = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, koy = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* gizli pencere */ } };
const ay = { dil: 'en', ses: .8, muzik: .6, hassas: 1, ters: false, kalite: 'oto', sarsinti: true, fps: true, fov: 80, sallanti: true, mik: 'acik', konusma: 1, bagirma: true, tulum: 0, ...(oku(AYAR) ?? {}) };
const tuval = document.getElementById('c'), S = new Sahne(tuval, VIDEO ? 'yuksek' : ay.kalite === 'oto' ? ay.otoSon ?? 'orta' : ay.kalite), A = new Arayuz(), ses = new Ses(), sesler = new Sesler(ses); A.dil(ay.dil); A.ad = i => adi(i); ses.duzey.ana = ay.ses; ses.duzey.muzik = ay.muzik;
const kamAyar = () => { S.kam.fps = ay.fps; S.kam.fovF = Math.max(65, Math.min(100, ay.fov)); S.kam.sallanti = ay.sallanti; }; kamAyar();
let V, O = null, F = null, durum = 'yukle', kilit = false, bir = 0, son = 0; const tus = {}, kenar = {}; let yaw = 0, pitch = 0;
const P0 = [0, 0, 0], Pr = [0, 0, 0];
/* ---- tablet: basınca hemen açılır (yerel), kararı ev sahibi verir ---- */
const TB = { ac: false, sayfa: 0, t: 0, sira: [] }, tbK = k => TB.sira.push(KOMUT.indexOf(k));
function tabletCevir(ac = !TB.ac) { const o = kisi(); if (ac === TB.ac) return; if (ac && !o.tablet) { A.soz(O.s.evre === 'istasyon' ? 'r_tablet_ist' : 'r_tablet_yok', {}, 3); return; } TB.ac = ac; TB.t = performance.now(); tbK(ac ? 'ac' : 'kapat'); if (ses.c) ses.cal('tablet_ac', ac ? .8 : .45); if (ac) { const im = S.tabG.im, h = hedef(O, o)?.tab; im.x = 320; im.y = 250; if (h) { TB.sayfa = SAYFA.indexOf(h); tbK('sayfa' + TB.sayfa); } } }
function tabletKare(o) { if (performance.now() - TB.t > 700 && TB.ac !== !!o.tabAc) TB.ac = !!o.tabAc; }
function tabletTik() { const kod = S.tabG.tikla(); if (!kod) return; const k = KOMUT[kod]; if (k.startsWith('sayfa')) TB.sayfa = +k[5]; tbK(k); if (ses.c) ses.cal('tablet_dugme', .8); }

/* ---- seyir defteri: görülen kartlar, rekor, açılan tulum renkleri ---- */
const defter = () => ({ gordu: {}, rekor: null, sefer: 0, ogrendi: false, ...(oku(DEFTER) ?? {}) }), kartSay = d => Object.keys(d.gordu).filter(k => !k.startsWith('huy:yabanci')).length, renkAcik = () => { const n = kartSay(defter()); return RENK_ACIK + RENK_ESIK.filter(e => n >= e).length; };
function deftereYaz(son) { if (!O || O.s.evre === 'istasyon' && !son) return 0; const d = defter(), once = kartSay(d); for (const k in O.s.gordu) d.gordu[k] ??= 1; if (O.s.rota?.yol.length) d.ogrendi = true; if (son) { d.sefer++; d.sonRekor = d.rekor; if (d.rekor == null || O.s.ly < d.rekor) d.rekor = Math.round(O.s.ly * 100) / 100; } koy(DEFTER, d); return kartSay(d) - once; }
const C = new Cok({ A, S, ses, ay, renkAcik, ayarKoy: () => koy(AYAR, ay), anaMenu: x => anaMenu(x), basla: a => basla(a), misafirKur: (a, oy) => basla(a, oy) }), adi = i => { const a = C.adi(i); return a && a !== '?' ? a : m('tb_oyuncu', { n: (i ?? 0) + 1 }); }, kisi = () => O.s.oy[C.ben];
/** misafir: kurallar ev sahibinde çalışır; burada fizik kurulmaz, durum ağdan gelir. */
function kur(a, misafir) { F?.yok(); F = null; S.sifirla(); O = new Oyun(V, a); TB.ac = false; TB.sira.length = 0; if (!misafir) { F = new Fizik(O, S.fizikBoy()); susEkle(O); } S.benI = C.ben; S.renkler = C.oynuyor ? C.renkler() : [RENKLER[ay.tulum < renkAcik() ? ay.tulum : 0]]; pitch = -.08; const o = kisi(); yaw = o.yaw; for (let i = 0; i < 3; i++) P0[i] = o.p[i]; bir = 0; return O; }
/** Yalnız süs: yerçekimi gidince uçuşan ufak tefek (kuralları etkilemez). */
function susEkle(O) { const L = [['elma', -2.2, .8, 6.9], ['elma', -2.5, .8, 7.3], ['tabak', -2.2, .85, 7], ['kupa', -4.5, 1, 5.5], ['terlik', 1.8, .1, -11.6], ['kupa', -.4, 1.1, -28], ['kutu', 4.2, .3, -26], ['kova', 4.2, .2, 25.9 + 1], ['kutu', -4.2, .3, 10.9], ['tornavida', 4.4, 1, 36.3], ['elma', 3.6, .1, 16.6], ['terlik', -1.8, .1, -9]]; L.forEach(([t, ...p], i) => O.esyaEkle({ id: 'sus_' + i, tur: t, p })); }

/* ---- olaylar → söz ---- */
const SOZ = { inek_yuttu: null, bant_aciliyor: e => [e.tur === 'bant' ? 'o_bant_ac' : 'o_el_ac', { k: e.k }, 1], salterler_atti: e => baskaSuc() ?? [e.pil ? 'o_pil_bitti' : 'o_asiri_yuk', {}, 3], motor_yandi: () => baskaSuc() ?? ['o_motor_uzun' + (O.s.suc.liste.at(-1)?.kim === 'yolcu' ? '_y' : ''), {}, 3], goktasi_gecti: () => ['o_goktasi_gecti', {}, 1], goktasi_carpti: () => ['o_goktasi', {}, 2], goktasi_kalkan: () => ['o_goktasi_kalkan', {}, 1], firtina_bitti: () => ['o_firtina_bitti', {}, 1], cekis_kazandi: () => ['o_cekis', {}, 1], yolcu_yatti: e => ['o_yatti', { no: e.no }, 1], inek_elden_yedi: () => ['o_elden', {}, 1], sus: () => ['o_sus', {}, 2], isi_uyari: () => ['o_isi', {}, 2], oksijen_az: () => ['o_oks', {}, 3], hava_az: () => ['o_havaaz', {}, 3], asiri_yuk: () => ['o_asiri', {}, 3], inek_doydu: () => ['o_inek_doydu', {}, 0],
  oldu: e => (C.baskasi(e.i) ? ['o_oldu', { ad: adi(e.i) }, 4] : (A.oldun(e.neden), null)), yolcudan_uyandi: e => { const x = { ad: adi(e.i), no: e.no, n: e.kalan, neden: '' }; if (C.baskasi(e.i)) return ['o_uyandi', x, 5]; x.neden = A.olumNeden(); A.olN = null; A.sozT = 0; return ['olk_uyandim', x, 8]; }, ayrildi: e => ['o_ayrildi', { ad: adi(e.i) }, 3], geldi: e => (C.baskasi(e.i) ? ['o_geldi', { ad: adi(e.i) }, 2] : null), kapti: e => (C.oynuyor && e.kimden === C.ben ? ['o_kapti', { ad: adi(e.i), k: e.tur }, 4] : null), bagirdi: e => (C.baskasi(e.i) ? null : ['o_bagirma', {}, 1]),
  acikti: e => (C.baskasi(e.i) ? null : ['o_acikti', {}, 3]), ac_kaldi: e => (C.baskasi(e.i) ? null : ['o_ac_kaldi', {}, 6]), yedi: e => (C.baskasi(e.i) ? ['o_ne_yedi', { ad: adi(e.i), n: O.s.depo.yemek }, 1] : null), uyandik: e => ['uy_uyandik', { k: m('yip_' + e.k) }, 5], yanlis_kol: e => ['o_yanlis_kol', { k: e.k, q: e.q }, 3], simsek: e => (e.ters ? ['o_simsek', {}, 3] : null), salter_atladi: e => ['o_salter_indirdi_', { k: e.k }, 0], tablet_kirildi: e => (e.i != null && !C.baskasi(e.i) ? ['o_tablet_kirildi', {}, 4] : null), tablet_dustu: () => ['o_tablet_dustu', {}, 4], tablet_az: () => ['o_tablet_az', {}, 1], ipsiz: () => ['o_ipsiz', {}, 6], kurtuldu: () => ['o_kurtuldu', {}, 5], verdi: e => (e.kime === C.ben ? ['o_verdi', { ad: adi(e.i), k: e.tur }, 3] : null), yakalandi: e => (C.oynuyor ? ['o_yakalandi', { ad: adi(e.i), b: adi(e.kim) }, 4] : null), savurdu: e => (e.i != null ? ['o_savurdu', { ad: C.baskasi(e.i) ? adi(e.i) : m('tb_sen') }, 5] : ['o_savurdu_', {}, 5]), kilit_zor: () => ['o_zor', {}, 7],
  hat_birakti: e => (e.geri && !C.baskasi(e.i) && O.s.evre === 'istasyon' ? ['o_cekti', {}, 2] : null) };
/** Son suçu başka bir oyuncu işlediyse adıyla söylenir. */
const baskaSuc = () => { const x = O.s.suc.liste.at(-1); return x?.kim === 'sen' && C.baskasi(x.i) ? [C.suc(x), {}, 3] : null; }, KISISEL = new Set(['red', 'hava_az', 'ip_gerildi', 'sus', 'disari', 'iceri', 'yanlis_kol', 'bindi', 'indi', 'kapsule_girdi', 'oturdu', 'tablet_bip', 'tablet_ac', 'tablet_az', 'tablet_dustu', 'tablet_alindi', 'ipsiz', 'kurtuldu', 'ip_takildi', 'ip_cozuldu']);
const SUCSOZ = new Set(['kapi_acik', 'kapi_yolcu', 'ac_birakti', 'kahve', 'uyandirdi', 'salteri_kapatmadi', 'hava_bitti', 'kol_soktu', 'salter_indirdi', 'hava_kilidi', 'reaktor', 'motor_yakti', 'kablo_yedi', 'kaydi', 'bant', 'vakum']);
function olaylar(L) {
  for (const e of L) {
    S.olay(O, e); sesler.olay(O, e, C.ben); const yad = C.baskasi(e.i); if (e.tip === 'hayvan') { V.hayvanG?.hayvanOlay?.(e, ses); if (V.hayvanSoz?.has(e.ne)) A.soz('h_' + e.ne, { k: e.k }, 2); continue; }
    if (yad && KISISEL.has(e.tip)) continue;
    if (e.tip === 'mesaj') A.soz(e.k, e.x, 2); else if (e.tip === 'suc' && SUCSOZ.has(e.neden)) { if (e.kim === 'sen' && yad) A.soz(C.suc(e), {}, 2); else A.soz('o_' + e.neden, { k: e.k }, 2); } else if (e.tip === 'red') { if (e.m) A.soz(...e.m); else A.soz('r_' + e.neden, {}, 3); } else if (SOZ[e.tip]) { const x = SOZ[e.tip](e); if (x) A.soz(...x); }
    if (e.tip === 'evre' && e.e === 'yorunge') istHata(); if (e.tip === 'tablet_bip' && !yad && e.m) A.bip(m(...e.m), e.m[0]);
    if (e.tip === 'durak') { deftereYaz(); A.bolgeAdi(e.id); } if (e.tip === 'yola_cikti') A.bolgeAdi(e.id, `${m('tb_ly', { n: A.sayi(O.s.etap?.uzak ?? 0) })}${e.hava ? ', ' + m('hv_' + e.hava) : ''}`); if (e.tip === 'inis_basladi') { deftereYaz(); A.bolgeAdi('proxima', m('h_in_dumen')); } if (e.tip === 'ayak_basti' && !yad) { S.kam.ilk = true; yaw = Math.PI; pitch = -.02; A.perde(1); setTimeout(() => A.perde(0), 500); }
    if (e.tip === 'disari' || e.tip === 'iceri' || ['bindi', 'indi'].includes(e.tip) || e.tip === 'yolcudan_uyandi' && !yad) { A.perde(1); setTimeout(() => A.perde(0), 380); S.kam.ilk = true; if (e.tip === 'disari') { const q = kisi(), h = O.s.evre === 'durak' ? O.hedef(q)?.p : null; /* kapıdan çıkınca yüzün işe dönük */ yaw = h && Math.hypot(h[0] - q.p[0], h[2] - q.p[2]) > 3 ? Math.atan2(q.p[0] - h[0], q.p[2] - h[2]) : O.s.evre === 'durak' ? -Math.PI / 2 : Math.PI; pitch = 0; if (!e.ip) A.soz('o_ip_yok', {}, 3); } if (e.tip === 'iceri') { yaw = Math.PI / 2; pitch = -.05; } if (e.tip === 'bindi') { yaw = Math.PI / 2; pitch = -.08; } if (e.tip === 'indi') { yaw = -Math.PI / 2; pitch = -.05; } if (e.tip === 'yolcudan_uyandi') { yaw = kisi().govde + Math.PI; pitch = -.02; if (ay.fps) { S.fp.uyan(); A.maske(); } } }
    if (e.tip === 'oturdu' && !yad) { yaw = 0; pitch = -.04; } if (e.tip === 'kazandi' || e.tip === 'kaybetti') sonuc();
  }
}

/** İstasyondaki yanlışların sonucu, motor susunca söylenir. */
function istHata() { if (O.s.yakitNeden) A.soz(O.s.yakit === 'kirli' ? 'y_kirli' : 'y_az_' + O.s.yakitNeden, {}, 5); }

/* ---- döngü ---- */
/** Fare: sol basınca al/bırak; eli boşken baktığın işe de yarar. Sağ basılı: fırlatma gücü (0,55 sn'de dolar), bırakınca atar. */
const FR = { isle: false, sag: null, guc: null };
const gucu = () => (FR.sag == null ? null : Math.min(1, (performance.now() - FR.sag) / 550));
function firlatBas() { const o = kisi(), e = o.el && O.esya(o.el); if ((e ? e.tur !== 'sondurucu' : o.yer === 'dis' || o.hat?.startsWith('y_')) && !o.tabAc) FR.sag = performance.now(); else kenar.sag = true; }
function firlatBirak() { if (FR.sag == null) return; const k = gucu(); FR.sag = null; FR.guc = k < .2 ? .35 : .35 + .65 * k; kenar.sag = true; }
function girdi() { const o = kisi(), sec = kenar.KeyE && !o.el && !o.hedef && o.tutAday, g = { ileri: (tus.KeyW || tus.ArrowUp ? 1 : 0) - (tus.KeyS || tus.ArrowDown ? 1 : 0), yan: (tus.KeyD || tus.ArrowRight ? 1 : 0) - (tus.KeyA || tus.ArrowLeft ? 1 : 0), dikey: (tus.Space ? 1 : 0) - (tus.KeyC || tus.ControlLeft ? 1 : 0), kos: !!(tus.ShiftLeft || tus.ShiftRight), zipla: !!kenar.Space, kullan: !!tus.KeyE && !sec || FR.isle, tut: !!kenar.sol || !!sec, firlat: !!kenar.sag, kemer: !!kenar.KeyQ, bagir: C.bagir, tb: TB.sira.shift() ?? 0, yaw, pitch }; if (kenar.sag && FR.guc != null) g.guc = FR.guc; if (kenar.sag) FR.guc = null; if (sec) delete tus.KeyE; C.bagir = false; if (!S.kam.ilk) { const p = S.k.position, c = Math.cos(pitch); g.goz = [p.x, p.y, p.z]; g.bak = [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c]; } for (const k in kenar) delete kenar[k]; return g; }
function adim(g) {
  const o = kisi(), M = C.misafir; for (let i = 0; i < 3; i++) P0[i] = o.p[i]; if (M) { M.tik(g); ucusM.ucusTahmin(O, C.ben, g, ADIM); return; }
  const E = C.evNet; O.adim(ADIM, E ? E.girdiler(g) : [g]); if (!O.s.bitti) F.adim(ADIM); const L = O.olayAl(); E?.adimSonu(L); olaylar(L);
}
const TBI = { ad: i => (C.oynuyor ? C.adi(i) : null), renk: i => S.renkler[i], get ben() { return C.ben; } };
/** Oyun şu an akıyor mu: çok kişilikte menü ve sonuç ekranı seferi durdurmaz. */
const akiyor = () => durum === 'oyun' || C.oynuyor && ['dur', 'giris', 'son'].includes(durum);
function ilerlet(dt) { const en = C.oynuyor ? 15 : 5; bir = Math.min(bir + dt, ADIM * en); while (bir >= ADIM && akiyor()) { adim(durum === 'oyun' ? girdi() : { yaw, pitch }); bir -= ADIM; } }
function kare(t) {
  requestAnimationFrame(kare); if (elle) return; const dt = Math.max(0, Math.min(C.oynuyor ? .25 : .1, (t - son) / 1000 || 0)); son = t; if (!O) return; C.oda?.nabiz(dt);
  if (akiyor()) ilerlet(dt); const M = C.misafir; if (M?.hazir()) { if (!M.goruldu) { M.goruldu = true; S.kam.ilk = true; yaw = kisi().yaw; } olaylar(M.kare(t / 1000)); }
  const o = kisi(), ak = akiyor(), a = ak ? bir / ADIM : 1, h = M?.hata, b = M?.once ?? P0; for (let i = 0; i < 3; i++) { const d = o.p[i] - b[i]; Pr[i] = (Math.abs(d) > 1 ? o.p[i] : b[i] + d * a) + (h ? h[i] : 0); }
  C.kare(O, dt); haritaUy(O); const uy = O.s.uyku?.hal === 'gec' && durum !== 'menu' && durum !== 'son'; if (uy !== uyG) { uyG = uy; A.atla(uy ? O.s.uyku.yil : null); S.kam.ilk = true; }
  if (durum === 'menu') { menuKamera(dt); sesler.muzik('menu'); } else { S.serbest = false; tabletKare(o); S.bilgi = TBI; if (FR.sag != null && (!o.el && !o.hat && o.yer !== 'dis' || o.sersem > 0 || durum !== 'oyun')) FR.sag = null; S.fp.guc = FR.sag == null ? null : gucu(); if (ay.fps && ak && durum === 'oyun') cekBak(o, dt); S.guncelle(O, ak ? dt : 0, { p: Pr, yaw, pitch, sarsma: ay.sarsinti, sallanti: ay.sallanti, tablet: durum === 'oyun' ? TB : null }); if (durum === 'oyun') { A.tab = S.tabG.ac; A.guncelle(O, o, S.k, dt, innerWidth, innerHeight); if (C.oynuyor) C.etiketler(O, S.k, innerWidth, innerHeight); } if (durum === 'oyun' || C.oynuyor) { sesler.guncelle(O, o, S.k, dt); ucusG.ucusSes?.(O, ses, dt); evaG?.evaSes?.(O, ses, dt); } } S.ciz(); olcum(dt); otoOlc(dt);
}
/** Halat çekmeye başlayınca bakış yumuşakça ineğe döner; fareyi oynatan kendi bakar. */
let farT = 9; function cekBak(o, dt) { farT += dt; if (!o.cek || farT < .7) return; const n = O.s.inek, d = Math.atan2(-(n.p[0] - o.p[0]), -(n.p[2] - o.p[2])) - yaw, k = 1 - Math.exp(-dt * 3.5); yaw += Math.atan2(Math.sin(d), Math.cos(d)) * k; pitch += (-.16 - pitch) * k; }
/** Sekme arkadayken tarayıcı çizimi durdurur; sefer ötekiler için sürsün diye zamanı bir işçi verir. */
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' }))); let on = 0; w.onmessage = () => { const t = performance.now(), dt = Math.min(.25, (t - on) / 1000); on = t; if (!document.hidden || !C.oda || !O) return; C.oda.nabiz(dt); C.kon?.kare(C.oynuyor ? O : null, dt); if (!akiyor()) return; if (C.misafir) { C.misafir.girdiYolla(true); olaylar(C.misafir.kare(t / 1000)); } else ilerlet(dt); son = t; }; } catch { /* işçi yoksa arka planda yavaşlar */ }
/** Kare hızı sürekli düşükse çözünürlüğü kendiliğinden azaltır. */
/** İlk açılışta kaliteyi kendisi seçer: menü sahnesinin gerçek çizim süresini ölçer (GPU bitene kadar bekler), üç saniye içinde karar verir. */
const oto = { bitti: VIDEO || TEST || ay.kalite !== 'oto', L: [] };
function otoOlc(dt) { if (oto.bitti || document.hidden || durum !== 'menu') return; const sn = (performance.now() - (oto.bas ??= performance.now())) / 1000; void dt; if (sn < .4) return; const g = S.R.getContext(), b = new Uint8Array(4), a = performance.now(); S.ciz(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); oto.L.push(performance.now() - a); if ((sn < 3 || oto.L.length < 3) && oto.L.length < 60) return; oto.bitti = true; const L = oto.L.sort((a, b) => a - b), ms = L[L.length >> 1], k = ms < 6 ? 'yuksek' : ms < 19 ? 'orta' : 'dusuk'; ay.otoSon = k; koy(AYAR, ay); S.kalite(k); }
let elle = false, ol = 0, on = 0, uyG = false; function olcum(dt) { if (durum !== 'oyun' || !dt || document.hidden) return; ol += dt; on++; if (ol > 4) { const f = on / ol; if (f < 42 && S.oran > .6) { S.boyut(innerWidth, innerHeight, S.oran * .87); S.ciz(); /* boyut değişince tuval silinir: aynı karede yeniden çiz */ } ol = on = 0; } }
let mt = 0; const MO = new Vector3(-2.2, 1, -.6); function menuKamera(dt) { mt += dt; S.serbest = true; const k = S.k; k.fov = 52; k.updateProjectionMatrix(); k.position.set(1.7 + Math.sin(mt * .12) * .25, 1.4 + Math.sin(mt * .1) * .05, .2 + Math.sin(mt * .09) * .2); k.lookAt(-3.5, 1.05, .85); O.s.t += dt; S.elAnim = true; S.ben.oynat('panic'); S.isikOdak = MO; S.guncelle(O, dt); }

/* ---- menüler ---- */
function anaMenu(bos) { if (C.oda) C.birak(); durum = 'menu'; birak(); A.hud(false); A.ekip(null); A.sozSil(); A.atla(null); ses.c && ses.sus(); kur({ atla: 'gemi' }); sahneMenu(); if (bos === true) return; A.ekran(e => { e.h1(m('baslik')); e.p(m('alt'), 'kural'); e.dug(m('tek'), tekMenu, 'ana'); e.dug(m('kur'), () => C.kurEkrani()); e.dug(m('katil'), () => C.katilEkrani()); e.dug(m('defter'), () => defterEkrani(anaMenu)); e.dug(m('ayar'), () => ayarlar(anaMenu)); if (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches) e.p(m('telefon')); }); }
/** Yeni seferin ayarları: rastgele ya da günün seferi (UTC gününden tohum, herkese aynı). */
const seferAyar = gunluk => ({ tohum: gunluk ? gunTohumu() : Date.now() % 1e6 | 0, gunluk, ilk: !defter().ogrendi });
const lyYaz = x => A.sayi(x);
function tekMenu() { const d = defter(); A.ekran(e => { e.h2(m('tek')); e.dug(m('yeni_sefer'), () => basla(seferAyar(false)), 'ana'); e.dug(m('gun_seferi'), () => basla(seferAyar(true))); e.p(m('gun_alt'), 'kucuk'); if (d.rekor != null) e.p(m('rekor', { n: lyYaz(d.rekor) }), 'kural'); e.dug(m('geri'), () => anaMenu()); A.tuslar(e); }); }
function defterEkrani(geri) {
  const d = defter(), K = kartlar(V), AD = { durak: 'du_', gelisim: 'gel_', son: 'son_', hayvan: 'hy_', kusur: 'ku_', huy: 'h_', olay: 'oa_' }, top = Object.values(K).reduce((a, L) => a + L.length, 0), n = Object.entries(K).reduce((a, [t, L]) => a + L.filter(k => d.gordu[t + ':' + k]).length, 0), ac = renkAcik();
  A.ekran(e => { e.h2(m('defter')); e.p(m('defter_alt', { n, top })); if (d.rekor != null) e.p(m('rekor', { n: lyYaz(d.rekor) }), 'kural'); const G = e.el('div', 'defter'); for (const [t, L] of Object.entries(K)) { G.append(e.el('h3', '', `${m('df_' + t)} ${L.filter(k => d.gordu[t + ':' + k]).length}/${L.length}`)); const q = e.el('div', 'kartlar'); for (const k of L) { const g = d.gordu[t + ':' + k], x = e.el('span', g ? 'g' : '', g ? m(AD[t] + k) : '?'); if (!g) x.title = m('df_gorulmedi'); q.append(x); } G.append(q); } e.ek(G);
    e.p(m('tulum'), 'kucuk'); const rn = e.el('div', 'renkler'); RENKLER.forEach((r, i) => { const b = e.el('button', i === ay.tulum ? 's' : ''); b.style.setProperty('--r', r); b.disabled = i >= ac; b.setAttribute('aria-label', m('tulum') + ' ' + (i + 1)); b.onclick = () => { ay.tulum = i; koy(AYAR, ay); defterEkrani(geri); }; rn.append(b); }); e.ek(rn); const s = RENK_ESIK[ac - RENK_ACIK]; if (s) e.p(m('tulum_kilit', { n: s }), 'kucuk'); e.dug(m('geri'), () => geri(), 'ana'); });
}
function sahneMenu() { const s = O.s, n = s.inek; n.p = [-3.38, 0, -1]; n.yaw = -Math.PI / 2; n.hal = 'ye'; n.hedef = 'isik'; n.yut = 6; s.kapak.isik = true; const o = s.oy[0]; o.p = [-1.75, 0, -1.35]; o.govde = -1.35; s.sis.isik.bozuk = null; for (let i = 0; i < 3; i++) P0[i] = o.p[i]; O.olayAl(); n.t = 1; }
function ayarlar(geri) { A.ekran(e => { e.h2(m('ayar')); const g = e.el('div', 'izgara'), sat = (ad, x) => { const l = e.el('label', '', m(ad)); l.htmlFor = x.id = 'a_' + ad; g.append(l, x); }, kay = (ad, k, a, b, f) => { const i = document.createElement('input'); i.type = 'range'; i.min = a; i.max = b; i.step = .05; i.value = ay[k]; i.oninput = () => { ay[k] = +i.value; koy(AYAR, ay); f?.(); }; sat(ad, i); }, sec = (ad, k, L, f) => { const b = document.createElement('button'), y = () => { b.textContent = L.find(x => x[0] === ay[k])[1](); }; y(); b.onclick = () => { ay[k] = L[(L.findIndex(x => x[0] === ay[k]) + 1) % L.length][0]; koy(AYAR, ay); f?.(); y(); }; sat(ad, b); }, ak = [[true, () => m('acik')], [false, () => m('kapali')]];
  sec('a_dil', 'dil', [['en', () => 'English'], ['tr', () => 'Türkçe']], () => { A.dil(ay.dil); ayarlar(geri); }); kay('a_ses', 'ses', 0, 1, () => ses.ayar('ana', ay.ses)); kay('a_muzik', 'muzik', 0, 1, () => ses.ayar('muzik', ay.muzik)); kay('a_hassas', 'hassas', .2, 2.5); sec('a_ters', 'ters', ak); sec('a_kamera', 'fps', [[true, () => m('kam_1')], [false, () => m('kam_3')]], kamAyar); { const i = document.createElement('input'), b = () => `${ay.fov}°`; i.type = 'range'; i.min = 65; i.max = 100; i.step = 1; i.value = ay.fov; i.title = b(); i.oninput = () => { ay.fov = +i.value; i.title = b(); koy(AYAR, ay); kamAyar(); i.previousElementSibling.textContent = `${m('a_fov')} ${b()}`; }; sat('a_fov', i); i.previousElementSibling.textContent = `${m('a_fov')} ${b()}`; } sec('a_sallanti', 'sallanti', ak, kamAyar); sec('a_kalite', 'kalite', ['oto', 'dusuk', 'orta', 'yuksek'].map(k => [k, () => (k === 'oto' ? m('k_oto', { k: m('k_' + (ay.otoSon ?? 'orta')) }) : m('k_' + k))]), () => { S.kalite(ay.kalite === 'oto' ? ay.otoSon ?? 'orta' : ay.kalite); oto.bitti = ay.kalite !== 'oto'; }); sec('a_sarsinti', 'sarsinti', ak); sec('a_mik', 'mik', [['acik', () => m('mik_acik')], ['bas', () => m('mik_bas')], ['kapali', () => m('mik_kapali')]]); kay('a_konusma', 'konusma', 0, 1.5); sec('a_bagirma', 'bagirma', ak); e.ek(g); e.dug(m('geri'), geri, 'ana'); A.tuslar(e); }); }
/** misafirOy: verilirse bu bilgisayar misafirdir (oyuncu sayısı). hemen: "Bir daha" düğmesi; giriş ekranı atlanır. */
function basla(a, misafirOy, hemen) {
  S.elAnim = false; S.isikOdak = null; if (durum === 'oyun') birak(); A.atla(null); kur(misafirOy ? { ...a, oyuncu: misafirOy } : C.oynuyor ? { ...a, oyuncu: C.oda.k.length } : a, !!misafirOy); if (misafirOy) C.oda.sefer(O); else if (C.oynuyor) C.sefer(O, a); A.sozSil(); S.serbest = false; O.olayAl(); sonAyar = a; yaw = kisi().yaw; durum = 'giris'; A.hud(false); for (let i = 0; i < 3; i++) Pr[i] = P0[i]; for (let i = 0; i < 20; i++) S.guncelle(O, .05, { p: Pr, yaw, pitch }); S.kam.uz = 2.4; if (hemen) { oyna(); return; }
  A.ekran(e => { e.h2(m(a.gunluk ? 'gun_seferi' : 'yeni_sefer')); e.p(m('giris_alt'), 'kural'); cekilisYaz(e, O.s.deste); e.dug(m(misafirOy ? 'devam_tikla' : 'basla'), oyna, 'ana'); if (O.ilk || C.oynuyor) A.tuslar(e, C.oynuyor); });
}
let sonAyar = {}, sonucTekrar = () => {}; const hayvanAd = L => L.filter(h => h === 'inek' || V.hayvanM).map(h => m('hy_' + h)).join(', ');
function cekilisYaz(e, d) { const h = hayvanAd(d.hayvan); if (h) e.p(m('hayvanlar_', { a: h })); if (d.kusur) e.p(m('kusur_', { k: m('ku_' + d.kusur) })); }
function oyna() { ses.ac(); durum = 'oyun'; A.kapat(); A.hud(true); kilitle(); }
function dur() { if (durum !== 'oyun') return; durum = 'dur'; birak(); A.hud(false); if (!C.oynuyor) ses.c && ses.sus(); A.ekran(e => { e.h2(m(C.oynuyor ? 'oda_baslik' : 'durdu')); if (C.oynuyor) e.p(m('durmaz'), 'kucuk'); e.dug(m('surdur'), oyna, 'ana'); if (C.oynuyor) C.listeEkle(e); if (!C.oynuyor || C.ev) e.dug(m('bastan_yol'), birDaha); e.dug(m('ayar'), () => ayarlar(() => { durum = 'oyun'; dur(); })); e.dug(m(C.oynuyor ? 'oda_cik' : 'ana'), () => anaMenu()); }); }
/** Yeni sefer, menüsüz. Günün seferinde aynı tohum, yoksa yeni çekiliş. */
function birDaha() { basla(seferAyar(!!sonAyar.gunluk), 0, true); }
const suclar = (e, r) => A.suclar(e, r, C.oynuyor ? adi : null, C.ben);
/** Sonuç: kalan ışık yılı büyük, rekor, suçlular, bu seferin çekilişi. */
function sonuc() {
  if (durum === 'son' || durum === 'menu') return; durum = 'son'; birak(); ses.c && ses.sus(); A.hud(false); A.atla(null); const r = O.sonuc(), ac = renkAcik(), yeni = deftereYaz(true), d = defter(), rek = r.kazandi || d.sonRekor == null || r.ly < d.sonRekor, dk = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  sonucTekrar = () => A.ekran(e => {
    if (r.kazandi) { e.h1(m('son_' + r.son), 'sonAd'); e.p(m('son_' + r.son + '_', { n: r.kalan }), 'kural'); } else { e.h1(lyYaz(r.ly), 'lySon'); e.p(m('ly_kaldi'), 'kural'); e.p(m('kayip_' + r.neden)); }
    const Y_ = r.teslim; if (r.kazandi && Y_) e.p(m('r_yuk', { n: Y_.puan, top: Y_.top }), 'kural'); if (r.zincir?.length > 2) e.p(m('r_zincir', { k: r.zincir.map(x => A.halka(x)).join(' → ') }), 'kucuk'); e.p(rek ? m('rekor_yeni') : m('rekor', { n: lyYaz(d.rekor) }), rek ? 'kural' : 'kucuk');
    if (C.oynuyor && !C.ev) e.p(m('bekle_kuran'), 'kural'); else e.dug(m('tekrar_yol'), birDaha, 'ana'); { const q = e.el('div', 'satir'); for (const b of [e.dug(m('defter'), () => defterEkrani(sonucTekrar)), e.dug(m(C.oynuyor ? 'oda_cik' : 'ana'), () => anaMenu())]) q.append(b); e.ek(q); }
    e.sutun(); for (const k of r.kurtar.slice(0, 3)) e.p(m('r_kurtar', { a: k.i != null && C.oynuyor ? adi(k.i) : m('s_sen'), b: k.kim != null ? (C.oynuyor ? adi(k.kim) : m('s_sen')) : m('hy_' + k.tur), n: k.n }), 'kucuk');
    const F = r.fidan, ob = Object.entries(r.yiyen ?? {}).sort((a, b) => b[1] - a[1])[0]; e.p(m('r_agac', { k: F.oldu ? m('ag_oldu', { k: m('an_' + (F.neden ?? 'kuru')) }) : m('ag_' + F.evre) })); if (r.yol.length) e.p(m('r_yol', { k: r.yol.map(k => m('du_' + k)).join(', ') }), 'kucuk'); if (r.gel.length) e.p(m('r_bolumler', { k: r.gel.map(k => m('gel_' + k)).join(', ') }), 'kucuk'); if (C.oynuyor && ob) e.p(m('r_obur', { ad: adi(+ob[0]), n: ob[1] }), 'kucuk');
    e.p(`${m('sure')} ${dk(r.sure)}, ${m('olum_say', { n: r.olum }).toLocaleLowerCase(ay.dil)}, ${m('govde').toLocaleLowerCase(ay.dil)} ${Math.max(0, r.govde)}`, 'kucuk'); suclar(e, r); if (yeni > 0) e.p(m('gorulen', { n: yeni }), 'kural'); if (renkAcik() > ac) e.p(m('yeni_renk'), 'kural');
  }); setTimeout(() => durum === 'son' && sonucTekrar(), r.kazandi ? 1600 : 1100);
}

/* ---- girdi ---- */
let kilitsiz = false; async function kilitle() { try { await tuval.requestPointerLock(); } catch { kilitsiz = true; } } function birak() { if (document.pointerLockElement) document.exitPointerLock(); for (const k in tus) delete tus[k]; FR.isle = false; FR.sag = null; }
document.addEventListener('pointerlockchange', () => { kilit = document.pointerLockElement === tuval; if (kilit && durum !== 'oyun') { document.exitPointerLock(); return; } if (kilit) kilitsiz = false; else if (durum === 'oyun' && !kilitsiz && !TEST) dur(); });
addEventListener('pointerdown', () => { if (!VIDEO && !ses.c) ses.ac(); });
addEventListener('keydown', e => { if (durum !== 'oyun') return; if (['Space', 'Tab', 'ControlLeft', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code) || e.code.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; tus[e.code] = kenar[e.code] = true; if (e.code === 'Tab') { tabletCevir(); return; } if (TB.ac && /^Digit[1-6]$/.test(e.code)) { TB.sayfa = +e.code[5] - 1; tbK('sayfa' + TB.sayfa); return; } if (e.code === 'KeyV') { ay.fps = !ay.fps; koy(AYAR, ay); kamAyar(); S.kam.ilk = true; } if (e.code === 'KeyT' && C.kon) C.kon.bas = true; if (e.code === 'KeyM' && C.kon) { ay.mik = ay.mik === 'kapali' ? 'acik' : 'kapali'; koy(AYAR, ay); A.soz(ay.mik === 'kapali' ? 'mik_kapali_' : 'mik_var', {}, 4); } if (e.code === 'KeyP' || e.code === 'Escape') dur(); });
addEventListener('keyup', e => { delete tus[e.code]; if (e.code === 'KeyT' && C.kon) C.kon.bas = false; }); addEventListener('blur', () => { if (C.kon) C.kon.bas = false; for (const k in tus) delete tus[k]; if (durum === 'oyun' && !TEST) dur(); }); addEventListener('contextmenu', e => e.preventDefault());
tuval.addEventListener('mousedown', e => { if (durum !== 'oyun') return; if (!kilit && !kilitsiz) return void kilitle(); if (TB.ac) { if (e.button === 0) tabletTik(); if (e.button === 2) TB.bak = true; return; } if (e.button === 0) { const o = kisi(); if (o.yer !== 'dis' && !o.el && !o.hat && !o.tasi && !o.tutAday && o.hedef) FR.isle = true; else kenar.sol = true; } if (e.button === 2) firlatBas(); });
addEventListener('mouseup', e => { if (e.button === 2) { TB.bak = false; firlatBirak(); } if (e.button === 0) FR.isle = false; });
addEventListener('mousemove', e => { if (durum !== 'oyun' || !(kilit || (kilitsiz && e.buttons))) return; const h = .0022 * ay.hassas, sn = x => Math.max(-160, Math.min(160, x)); if (TB.ac && !TB.bak) { const im = S.tabG.im, k = 1.05 * ay.hassas * 720 / Math.max(500, innerHeight); im.x += sn(e.movementX) * k; im.y += sn(e.movementY) * k; return; } farT = 0; yaw -= sn(e.movementX) * h; pitch = Math.max(-1.35, Math.min(1.3, pitch - sn(e.movementY) * h * (ay.ters ? -1 : 1))); });
addEventListener('resize', () => { if (!VIDEO) S.boyut(innerWidth, innerHeight); });

/* ---- açılış ---- */
const hazir = (async () => {
  if (!VIDEO) A.ekran(e => { e.h1(m('baslik')); e.p(m('yukleniyor')); const y = e.el('div'); y.id = 'yuk'; y.innerHTML = '<i></i>'; e.ek(y); });
  const VR = ['harita', 'denge', 'sefer', 'bolge', 'olay', 'deste', 'istasyon', 'rota', 'gelisim', 'eva', 'yuk'], [carpisma, gelModel, inis, ...L] = await Promise.all([json('modeller/carpisma.json'), json('modeller/gelisim.json'), json('modeller/inis.json'), ...VR.map(k => json(`src/veri/${k}.json`))]); V = { ...Object.fromEntries(VR.map((k, i) => [k, L[i]])), carpisma, gelModel, inis, hayvanM, ucusM, evaM, hayvanG, hayvanSoz: HAYVAN_SOZ }; for (const x of [HAYVAN_METIN, EVA_METIN, UCUS_METIN, EKRAN, AKIS]) metinEkle(x); const harita = V.harita;
  await Promise.all([Fizik.yukle(), ses.kur(), S.yukle(new Harita(harita, carpisma, V.istasyon), x => { const y = document.querySelector('#yuk i'); if (y) y.style.width = x * 100 + '%'; })]); S.boyut(innerWidth, innerHeight); S.kur = kur; await hayvanG.hayvanGorunumKur(S); S.hayvanCiz = hayvanG.hayvanCiz; S.hayvanGlb = hayvanG.hayvanGlb; ucusG.ucusGorunumKur(S); S.ucusCiz = ucusG.ucusCiz; evaG = await import('./gorunum/eva/index.js').catch(() => null); if (evaG) { await evaG.evaGorunumKur(S); S.evaCiz = evaG.evaCiz; } if (!VIDEO) try { await Promise.all([S.R.compileAsync(S.ic, S.k), S.R.compileAsync(S.dis, S.k), S.R.compileAsync(S.ist, S.k)]); } catch { /* ilk karede derlenir */ }
})();
if (VIDEO) { const { videoKur } = await import('./video.js'); window.__proxima = videoKur({ S, A, hazir, kur, get O() { return O; }, get F() { return F; }, V: () => V }); }
else hazir.then(() => { anaMenu(); if (adresKodu()) C.katilEkrani(adresKodu()); addEventListener('hashchange', () => { if (adresKodu() && !C.oda) { anaMenu(); C.katilEkrani(adresKodu()); } }); requestAnimationFrame(kare); if (TEST) window.__t = { TB, FR, kamAyar, firlatBas, firlatBirak, tabletCevir, tabletTik, tbK, oto, S, A, ay, C, ses, tekMenu, basla, oyna, anaMenu, ayarlar, dur, adim, tus, kenar, birDaha, defterEkrani, deftereYaz, sonuc, get V() { return V; }, get O() { return O; }, get F() { return F; }, get durum() { return durum; }, bak(y, p) { yaw = y; pitch = p; }, kilitsiz() { kilitsiz = true; }, elle(x) { elle = x; }, goster(n = 8, dt = 1 / 30, sayfa = true) { const o = kisi(); yaw = o.yaw; pitch = o.pitch; for (let i = 0; i < n; i++) { S.serbest = false; S.bilgi = TBI; S.guncelle(O, dt, { p: o.p, yaw, pitch, sallanti: ay.sallanti, tablet: TB }); } if (sayfa) A.tab = S.tabG.ac, A.guncelle(O, o, S.k, .3, innerWidth, innerHeight); S.ciz(); } }; });
