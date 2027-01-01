// Yönetmen: istasyon → kalkış → yörünge (enkaz gemi) → 5 kez [YOL → DURAK] + arada uyku ve kırılma → iniş → varış. Görev listesi yok: ne yapılacağını `hedef.js` durumdan çıkarır.
import { kis, uz2 } from './geo.js';
import { ariza, bozukMu, calisir, firtinaGel, goktasiGel, motorYak, salter, sars, suc, yanginCikar } from './sistemler.js';
import { ayakta, kapsulu, yabanciGel, yolcuKaldir } from './yolcu.js';
import { inekAgiz } from './inek.js';
import { bolgeKurKural, delikAc, karistir, neKol } from './bolge.js';
import { evaAc, evaSec } from './dis.js';
import { istKur, sag } from './istasyon.js';
import { buradaki, hedefDurak, oylamaAc, oylamaAdim, rotaGit, rotaKur, rotaVar, secenekler } from './rota.js';
import { gelAdim, gelisimAc, gelKur, gelSecildi } from './gelisim.js';
import { fidanAs, fidanBuyut, seraAdim, seraKur, seraSorunlar } from './sera.js';
import { kirilmaAdim, kirilmaBasla, kirilmaSecildi } from './kirilma.js';
import { indi, varisAdim } from './inis.js';

export function olayYap(O, e) {
  const [ad, a, b, c] = e, s = O.s;
  switch (ad) {
    case 'ariza': return ariza(O, a, b ?? 'sigorta', c ?? null, c ? 'eski_gemi' : undefined);
    case 'uyan': { for (let i = 0; i < (a ?? 1); i++) { const y = yolcuKaldir(O, 'ruya'); if (y && b) y.zorla = b; } return; }
    case 'aclik': if (!s.inek.yok) s.inek.aclik = Math.max(s.inek.aclik, a); return;
    case 'goktasi': return goktasiGel(O); case 'firtina': return firtinaGel(O, a, b);
    case 'toz': s.temiz = Math.min(s.temiz, a); O.de(ad, {}); return;
    case 'dis_is': evaAc(O, a); return;
    case 'yangin': return yanginCikar(O, a ?? [0, 0, 40], null);
    case 'pil': s.pil = Math.min(s.pil, a); return; case 'yakit': s.yakitD = Math.max(0, s.yakitD + a); return;
    case 'delik': for (let i = 0; i < (a ?? 1); i++) delikAc(O, b); return;
    case 'kacak': if (!s.kilit) { s.kilit = { hal: 'kacak', t: 0 }; O.de('kilit_kacak', {}); } return;
    case 'kapi_kir': if (!s.kapi.ahir) O.kapiAhir(true, 'inek'); s.inek.kapiKim = 'sen'; return;
    case 'karart': for (const k in s.sis) if (k !== 'motor') s.sis[k].acik = false; O.de('salterler_atti', { kendi: true }); return;
    case 'mesaj': O.mesaj(a); return;
  }
}
// ---- yakıt, hız, motorun nedeni ----
/** Uçuş modülünün hız çarpanı: yenilikler, yakıtsız emekleme. */
export function hizKat(O) { const s = O.s, L = O.V.gelisim.liste; return (s.gel?.cift_motor ? L.cift_motor.hiz : 1) * (s.yakitD > 0 ? 1 : O.d.yakit.emekle) * (s.atilan ? 1.08 : 1) * (O.kisiSay() < 2 ? 1.06 : 1); }
function yakitAdim(O, dt) {
  const s = O.s, Y = O.d.yakit, L = O.V.gelisim.liste; if (!s.motor.yan || s.evre !== 'yol' && s.evre !== 'inis') return; const g = s.ucus?.gaz ?? .7, e = s.yakitD; s.yakitD = Math.max(0, s.yakitD - Y.yak * (g / .7) ** Y.us * (s.gel.cift_motor ? L.cift_motor.yakit : 1) * (s.gel.zirh ? L.zirh.yakit : 1) * dt);
  if (e >= 8 && s.yakitD < 8) O.mesaj('ya_az'); if (e > 0 && s.yakitD <= 0) { O.de('yakit_bitti', {}); O.mesaj('ya_bitti'); }
}
/** Motor neden durdu: [metin, alanlar] ya da null. Üst çizgi bunu yazar. */
export function motorNeden(O) {
  const s = O.s; if (s.motor.yan) return s.yakitD <= 0 ? ['mn_emekle'] : null; const x = s.sis.motor; if (s.oylama?.kirilma) return ['mn_fren']; if (x.bozuk) return [x.bozuk === 'kablo' ? (s.inek.hedef === 'motor' || s.inek.son === 'motor' ? 'mn_inek' : 'mn_kablo') : 'mn_sigorta']; if (s.mak.motor_kol.bozuk) return ['mn_kol']; if (s.isi >= O.d.isi.uyari) return ['mn_isi']; if (!x.acik) return ['mn_salter']; return ['mn_kapali'];
}
// ---- evreler ----
const evre = (O, e, bolge = null) => { const s = O.s; s.evre = e; s.doruk = false; s.kasten = []; s.evreT = 0; s.bolge = bolge; if (bolge) { bolgeKurKural(O); O.gor('bolge', bolge); } else { s.bkural = null; karistir(O, false); } O.de('evre', { e, bolge }); };
export function evreGec(O, e) {
  const s = O.s; if (e === 'kalkis') { evre(O, e); O.mesaj('k_ates'); return; }
  if (e === 'yorunge') { evre(O, e); O.mesaj('y_enkaz'); if (s.fidan.hal === 'salon') { s.fidan.hal = 'esya'; s.fidan.can = O.d.fidan.yedek; O.esyaEkle({ id: 'fidan', tur: 'fidan', p: [-2.2, 1, -1.5], havada: true }); O.mesaj('fi_atildi'); } if (s.kusur) { O.gor('kusur', s.kusur); if (s.kusur === 'ters_pano') karistir(O, false); } }
}
/** Bir etap başlar: hedef durağa uçuş. */
export function yolBasla(O, D, uzak) {
  const s = O.s; s.durak = null; s.bi = Math.min(5, s.rota.yol.length); evre(O, 'yol', D.hava); const n = O.kisiSay(), u = uzak ?? Math.max(.1, s.ly - D.ly); O.L = kartlar(O); s.sefer.enCokYolcu = Math.min(4, 1 + (s.bi >= 2) + (n > 2)); s.sefer.aclikKat = .55 + .08 * s.bi + .06 * n;
  s.etap = { no: s.bi, uzak: u, son: D.ly, id: D.id }; O.M.ucus.ucusKur(O, { uzak: u, tehlike: [D.id], durak: D.id, tohum: s.tohum * 13 + s.bi * 101, sure: Math.round(O.sefer.yol.sure * kis(u / .6, .55, 1.3) * (s.bi ? 1.06 : .58)) /* ilk etap kısa: dışarısı erken başlasın */, zor: kis(s.bi / 4, 0, 1) }); O.de('yola_cikti', { id: D.id, hava: D.hava }); O.mesaj('yo_cik', { k: 'du_' + D.id });
}
/** Etap başına destedeki kart: yolun belli yerinde, tek bir aksilik (kalabalıkta iki). */
function kartlar(O) { const s = O.s, A = O.sefer.yol.kartAra, L = s.deste.olay, n = O.kisiSay() > 2 ? 2 : 1, y = []; for (let i = 0; i < n; i++) { const ad = L[(s.bi * 2 + i) % L.length]; if (ad) y.push({ ad, yer: A[0] + (A[1] - A[0]) * O.r.bir() + i * .2 }); } return y; }
function durakBasla(O) {
  const s = O.s, D = rotaVar(O); motorYak(O, false, 'gemi'); s.sis.motor.acik = false; s.ucus = null; s.etap = null; evre(O, 'durak'); s.goktasi = null; s.firtina = null; s.durak = { id: D.id, t: 0, no: s.rota.yol.length }; O.gor('durak', D.id);
  if (s.sis.yercekimi.acik) { salter(O, 'yercekimi', false, 'gemi'); O.mesaj('du_halka'); } O.M.eva.evaKur(O, { id: D.id, tohum: s.tohum * 17 + s.bi * 7, tehlike: D.hava, zor: s.rota.yol.length - 1 }); O.de('durak', { id: D.id, no: s.durak.no }); O.mesaj('dg_' + D.id);
  if (s.durak.no === 2 + s.tohum % 2 && !s.inek.yok && s.atilan !== 'ahir' && s.inek.hal === 'ahir' && !s.gel.ahir_bolme) { O.kapiAhir(true, 'uzay'); Object.assign(s.inek, { p: [1.4, .2, -1.2], hal: 'saskin', t: 0 }); s.sefer.sonra.push({ t: 5, e: ['mesaj', 'hd_kapi'] }); }
  if (D.id === 'karadelik' && s.fren !== 'tamam') { s.fren = 'tamam'; } 
}
/** Sıradaki seçim: durağın ardından rota (ya da son durakta Proxima). */
function rotaSor(O) { const s = O.s, L = secenekler(O); if (s.sapanZorla) { oylamaAc(O, 'rota', [s.sapanZorla]); return; } oylamaAc(O, 'rota', L.length ? L : ['proxima']); }
function ayrildi(O) {
  const s = O.s, k = s.ayril.k, disi = s.oy.filter(o => o.yer === 'dis' && !(o.olu > 0)); for (const o of disi) { suc(O, 'sen', 'geride', { i: o.i }); O.olum(o, 'geride'); } const X = O.M.eva.evaBitir(O) ?? {}; if (s.durak?.id === 'karadelik') s.sapan = X.ozel?.includes('sapan') ? 1 : 0; if (X.ozel?.includes('pil')) s.pil = s.pilEn ?? 100; s.ayril = null; delete s.oylama.gelisim; s.disHayvan = (s.disHayvan ?? []).filter(h => { O.hayvanGitti?.(h.id); return false; });
  const no = s.rota.yol.length, U = O.sefer.ly.uyku[no]; s.siradaki = k; if (k !== 'proxima') rotaGit(O, k); if (U && !s.sapan) uykuBasla(O, U); else siradaki(O);
}
function uykuBasla(O, ly) { const s = O.s, son = Math.round((s.ly - ly) * 100) / 100; evre(O, 'uyku'); s.uyku = { hal: 'bekle', t: O.sefer.uyku.bekle, son, yil: Math.max(1, Math.round(ly / O.sefer.uyku.yilHiz)) }; O.mesaj('uy_gir'); }
/** Uyku bitti ya da uykusuz: yola devam. */
export function siradaki(O) {
  const s = O.s; if (s.siradaki === 'proxima') return inisBasla(O); const D = hedefDurak(O); s.siradaki = null; if (s.sapan) { s.sapan = 0; s.ly = Math.max(D.ly + .22, s.ly - .35); O.mesaj('yo_sapan'); } yolBasla(O, D); if (s.rota.yol.length === 3 && !s.fren) s.kirilT = 22;
}
export function sapanaGit(O) { const s = O.s, h = s.rota.hedef; s.rota.kat[h[0]][h[1]] = { id: 'karadelik', ly: hedefDurak(O).ly, hava: 'manyetik', odul: O.V.rota.durak.karadelik.odul }; yolBasla(O, hedefDurak(O), Math.max(.2, s.ly - hedefDurak(O).ly) * 1.1); }
function inisBasla(O) { const s = O.s, I = O.sefer.inis; s.durak = null; s.siradaki = null; evre(O, 'inis'); s.doruk = true; s.bi = 5; s.etap = { no: 5, uzak: I.uzak, son: 0, id: 'proxima', ly0: s.ly }; O.L = []; s.sis.motor.acik = true; motorYak(O, true, 'gemi'); O.M.ucus.ucusKur(O, { uzak: I.uzak, sure: I.sure, tehlike: ['inis'], inis: true, tohum: s.tohum * 13 + 77, fren: Math.round(kis(.45 + s.yakitD / 28 * .55, .45, 1) * (s.fren === 'eksik' ? .5 : 1) * 100) / 100 }); O.de('inis_basladi', {}); O.mesaj('in_basla'); }

export function seferKur(O, a) {
  const s = O.s, d = a.atla; Object.assign(s, { bi: 0, bolge: null, ly: O.sefer.ly.bas, uyku: null, ist: null, kalkis: null, durak: null, etap: null, ucus: null, atilan: null, fren: null, yakitD: O.d.yakit.bas, evreT: 0 }); s.sefer = { sonra: [], enCokYolcu: 0, aclikKat: .5, isYasak: [], kartN: 0 }; O.L = []; s.ye = { yasak: [] }; rotaKur(O); seraKur(O);
  if (d == null) { s.evre = 'istasyon'; gelKur(O); s.panelAcik = true; s.yakitD = 0; for (const k in s.sis) s.sis[k].acik = k !== 'yercekimi' && k !== 'kalkan' && k !== 'motor'; istKur(O, O.ilk); s.sefer.sonra.push({ t: 1.2, e: ['mesaj', O.ilk ? 'i_basla' : 'i_kisa'] }); return; }
  s.panelAcik = true; fidanAs(O); for (const k in s.sis) s.sis[k].acik = !['kalkan', 'motor'].includes(k);
  if (d === 'gemi') { gelKur(O, a.gel ?? ['halka', 'kalkan']); s.evre = 'yol'; s.sabit = true; s.sefer.enCokYolcu = a.enCokYolcu ?? 1; s.sefer.aclikKat = .9; if (a.bolge) { s.bolge = a.bolge; bolgeKurKural(O); } if (s.kusur === 'ters_pano') karistir(O, false); return; }
  gelKur(O, a.gel ?? (d === 'yorunge' ? [] : ['halka', 'sera', 'kalkan'].slice(0, typeof d === 'number' ? d : 3))); s.gelSay = Object.keys(s.gel).length; if (s.gel.sera) O.seraAc(); if (!s.gel.halka) { s.sis.yercekimi.acik = false; s.g = 0; }
  if (d === 'yorunge') { evreGec(O, 'yorunge'); return; }
  const n = d === 'inis' ? 5 : d; for (let i = 0; i < n; i++) { const L = secenekler(O); rotaGit(O, L[0]); rotaVar(O); } if (n > 3) s.fren = 'tamam'; s.parca = 0; if (d === 'inis') { s.ly = .3; inisBasla(O); return; } rotaGit(O, secenekler(O)[0]); if (a.durak) { Object.assign(hedefDurak(O), { id: a.durak, odul: O.V.rota.durak[a.durak].odul }); durakBasla(O); } else yolBasla(O, hedefDurak(O));
}
export function seferAdim(O, dt) {
  const s = O.s, S = s.sefer; if (s.bitti) return; s.evreT += dt; for (const x of [...S.sonra]) if ((x.t -= dt) <= 0) { S.sonra.splice(S.sonra.indexOf(x), 1); olayYap(O, x.e); } seraAdim(O, dt); if (s.sabit) return;
  oylamaAdim(O, dt, (tur, ne, k) => { void k; if (tur === 'rota') (s.ayril = { k: ne, t: O.sefer.durak.ayril }, O.mesaj('du_ayril')); else if (tur === 'gelisim') gelSecildi(O, ne); else kirilmaSecildi(O, ne); });
  yakitAdim(O, dt); gelAdim(O, dt); kirilmaAdim(O, dt); if (s.kirilT > 0 && (s.kirilT -= dt) <= 0) kirilmaBasla(O);
  if (s.evre === 'yol') uyanma(O, dt); const disi = s.oy.some(o => o.yer === 'dis' && !(o.olu > 0));
  if (s.evre === 'yol' && s.ucus && s.motor.yan && !s.oylama.kirilma && !s.atilacak && s.evreT > 30 && s.t - (s.canliT ?? 0) > O.sefer.yol.sakin[Math.min(3, O.kisiSay() - 1)]) kucukOlay(O);
  switch (s.evre) {
    case 'yorunge': if (s.evreT > 7) { rotaGit(O, 0); s.siradaki = 0; s.sis.motor.acik = true; siradaki(O); motorYak(O, true, 'gemi'); } break; /* ilk durak hep mezarlık, motor zaten çalışıyor */
    case 'yol': { const u = s.ucus, E = s.etap; if (!u) break; if (u.kalan <= 0) { durakBasla(O); break; } s.ly = Math.min(s.ly, E.son + u.kalan); const g = 1 - u.kalan / E.uzak; const c = O.L[0]; if (c && g > c.yer && s.baski < 2 + O.kisiSay() && !s.oylama.kirilma && !s.atilacak) { O.L.shift(); kartOyna(O, c.ad); } break; }
    case 'durak': {
      const D = s.durak, A = s.ayril; D.t += dt; gelisimAc(O); if (D.t > 15 && !s.oylama.rota && !A && !((s.insa?.dis || s.oylama.gelisim) && (s.eva?.t ?? 999) < (s.eva?.sure ?? 300) - 45)) rotaSor(O); if (D.id === 'istasyon' && !D.geldi && D.t > 130) { D.geldi = true; yabanciGel(O); O.mesaj('ter_yabanci'); }
      if (A) { A.t = Math.min(A.t, disi ? 99 : 2.5); const a = Math.ceil(A.t); A.t -= dt; if (disi && a !== Math.ceil(A.t) && a <= 15) O.de('ayril_sayim', { n: a }); if (A.t <= 0) ayrildi(O); } break; }
    case 'inis': { const u = s.ucus; if (!u) break; if (u.dumen != null) u.sonDumen = u.dumen; s.ly = Math.min(s.ly, Math.round((u.h ?? u.kalan / (u.uzak || 1)) * s.etap.ly0 * 1000) / 1000); if (!s.motor.yan && calisir(O, 'motor') && !s.sabitMotor) motorYak(O, true, 'gemi'); if (u.indi) indi(O, u.indi.guc ?? 0); break; }
    case 'varis': varisAdim(O, dt); break;
  }
}
/** Uzun sakinlikte yüklediklerinden biri küçük bir iş çıkarır. */
function kucukOlay(O) {
  const s = O.s, H = s.deste.hayvan, L = []; s.canliT = s.t; if (s.yolcu.some(y => y.hal === 'uyur' && !y.gitti)) L.push('yolcu', 'yolcu'); if (!s.inek.yok && !s.inek.disarida && !s.kapi.ahir && s.atilan !== 'ahir') L.push('inek'); for (const h of ['tavuk', 'maymun', 'kedi']) if (H.includes(h) && !s.sis.isik.bozuk) L.push(h); if (s.fidan.hal === 'askida' && s.fidan.su > 30 && O.kisiSay() > 1) L.push('fidan'); const k = O.r.sec(L.length ? L : ['yolcu']);
  if (k === 'yolcu') { yolcuKaldir(O, 'ruya'); return; } if (k === 'inek') { s.inek.kapiKim = 'inek'; O.kapiAhir(true, 'inek'); O.mesaj('ko_inek'); return; } if (k === 'fidan') { s.fidan.su = 24; O.de('fidan_susadi', {}); O.mesaj('ko_fidan'); return; }
  const a = k === 'kedi' || bozukMu(O, 'sogutucu') ? 'isik' : O.r.sec(['isik', 'sogutucu']); O.kaynak = k; ariza(O, a, a === 'isik' ? 'sigorta' : 'sikisti', null); O.kaynak = null; O.mesaj('ko_' + k);
}
/** Bela yükten doğar: ne kadar çok ve ne kadar huylu yolcu, o kadar sık uyanan. Kedi sakinleştirir. */
function uyanma(O, dt) { const s = O.s, L = s.yolcu.filter(y => !y.gitti), n = L.length, h = L.filter(y => y.huy).length; if (!n) return; s.uyanT = (s.uyanT ?? O.r.ara(45, 80)) - dt * (.35 + n * .035 + h * .07) * (s.deste.hayvan.includes('kedi') ? .8 : 1); if (s.uyanT > 0 || s.baski > 2 + O.kisiSay()) return; s.uyanT = O.d.yolcu.uyan[Math.min(4, O.kisiSay()) - 1] * O.r.ara(.8, 1.25); yolcuKaldir(O, 'ruya'); }
/** Destedeki kart açılır: bir aksilik, tek söz. Uymayan kart sessizce atlanır. */
export function kartOyna(O, ad) { const s = O.s, K = O.V.olay[ad]; if (!K || K.gerek && !s.deste.hayvan.includes(K.gerek) || K.gerek === 'inek' && s.inek.yok || K.gel && !s.gel[K.gel] || ad === 'yangin_mutfak' && s.atilan === 'yemek') return false; O.kaynak = 'kart'; O.gor('olay', ad); O.de('kart', { ad }); for (const e of K.olay) olayYap(O, e); O.kaynak = null; O.mesaj(K.mesaj); return true; }

// ---- çarpma: uçuş modülü çağırır ----
/** guc 0..1, yer: on | sag | sol | kic. Arızaların çoğu buradan doğar: yolumuzu kesen şey. */
export function ucusCarpti(O, guc, yer) {
  const s = O.s, r = O.r, Z = O.V.gelisim.liste, k = s.gel.zirh ? Z.zirh.zarar : 1; s.govde -= (1 + guc * 5) * k; s.carpma = (s.carpma ?? 0) + 1; s.sonCarpma = { t: s.t, guc, i: s.ucus?.dumen ?? null }; suc(O, s.ucus?.dumen != null ? 'sen' : 'uzay', s.ucus?.dumen != null ? 'carpti' : 'bos_dumen', { i: s.ucus?.dumen }); sars(O, kis(.3 + guc * .7, 0, 1), 'carpma'); O.kaynak = 'carpma';
  const ODA = { on: ['kopru', 'kriyo'], sag: ['gecit', 'yemek', 'ahir', 'enerji'], sol: ['kriyo', 'yemek', 'ahir', 'enerji'], kic: ['makine', 'enerji'] }[yer] ?? [null]; if (guc > .16 && r.sans((.1 + guc * .75) * k) && s.delik.length < 1 + O.kisiSay()) delikAc(O, r.sec(ODA));
  if (guc > .3 && r.sans((.3 + guc * .5) * k * (O.kisiSay() < 2 ? O.d.tempo.yalniz.ariza : 1))) { const L = ['motor', 'motor', 'kriyo', 'isik', 'oksijen', 'halka', 'sogutucu', 'motor_kol', 'kalkan'].filter(a => !bozukMu(O, a) && !(a === 'halka' && !s.gel.halka) && !(a === 'kalkan' && !s.gel.kalkan)); if (L.length) { const a = r.sec(L); ariza(O, a, s.sis[a] ? (r.sans(.5) ? 'kablo' : 'sigorta') : a === 'motor_kol' ? 'sokuldu' : 'sikisti', null); } }
  if (guc > .55 && r.sans(.3) && Object.values(s.disIs).filter(x => !x.tamam).length < 2) { const q = evaSec(O, ['levha', 'goze', 'anten', 'meme']); O.mesaj('ev_' + q); } O.kaynak = null;
}

// ---- açık sorunlar: HUD, tablet ve bot aynı listeyi kullanır ----
const pk = (O, k) => O.h.panoKol(O.h.v.pano.sira.indexOf(neKol(O, k))), YP = O => O.h.v.istasyonlar;
export function sorunlar(O) {
  const s = O.s, L = [], ek = (id, onem, p, m, x) => L.push({ id, onem, p, m, ...x }), I = YP(O), yol = s.evre === 'yol' || s.evre === 'inis'; if (['istasyon', 'kalkis', 'varis'].includes(s.evre) || s.uyku?.hal === 'gec') return L;
  if (s.motor.yan && s.isi > O.d.isi.uyari) ek('isi', 100, I.motor_kol.p, ['so_isi']);
  if (s.atilacak) ek('atilacak', 98, null, ['so_at', { k: s.atilacak.id, sn: Math.ceil(s.atilacak.t) }]);
  if (s.kilit) ek('kilit', 95, I.hava_kilidi.p, [s.kilit.hal === 'sayim' ? 'so_kilit' : 'so_kacak', { sn: Math.ceil(s.kilit.t) }]);
  if (s.hk?.zor) ek('kilit_zor', 97, I.hava_kilidi.p, ['so_zor']); for (const o of s.oy) if (o.yer === 'dis' && o.ucus && !(o.olu > 0)) ek('ucuyor_' + o.i, 89, I.hava_kilidi.p, ['so_ucuyor', { i: o.i }]);
  if (s.ayril && s.oy.some(o => o.yer === 'dis' && !(o.olu > 0))) ek('ayrilma', 93, null, ['so_ayril', { sn: Math.ceil(s.ayril.t) }]);
  for (const f of s.yangin) ek('yangin_' + f.id, 90, [f.p[0], .6, f.p[2]], ['so_yangin', { oda: f.oda }]);
  if (s.goktasi && !s.goktasi.kacti && !calisir(O, 'kalkan')) ek('goktasi', 88, I.kacis.p, ['so_goktasi', { sn: Math.ceil(s.goktasi.t) }]);
  if (s.asiri > 0) ek('asiri', 86, pk(O, 'isik'), ['so_asiri', { sn: Math.max(0, Math.ceil(O.d.enerji.asiriSure * (s.kusur === 'hassas' ? O.V.deste.kusur.hassas.sure : 1) - s.asiri)) }]);
  if (s.inek.hal === 'ye' || s.inek.hal === 'cek' || s.inek.hal === 'panel_ac') ek('inek_yiyor', 85, inekAgiz(s.inek), [s.inek.hedef === 'fidan' ? 'so_inek_fidan' : 'so_inek_yiyor', { k: s.inek.hedef }]);
  if (s.bolge === 'manyetik' && s.sis.kalkan.acik && !s.sis.kalkan.bozuk) ek('kalkan_ters', 84.5, pk(O, 'kalkan'), ['so_kalkan_ters']);
  for (const d of s.delik) ek('delik_' + d.id, 83, d.p, ['so_delik', { oda: O.h.oda(d.p[2]) }], { d: d.id });
  if (s.bolge === 'karanlik' && s.sic < 8) ek('soguk', s.sic < 2 ? 82 : 68, s.sis.motor.acik ? I.motor_kol.p : pk(O, 'motor'), ['so_soguk', { n: Math.round(s.sic) }]);
  const f = s.firtina; if (f && s.gel.kalkan && !calisir(O, 'kalkan')) ek('firtina', s.bobin ? 84 : 40, s.sis.kalkan.bozuk ? O.yer('kalkan') : pk(O, 'kalkan'), [f.t < 0 ? 'so_firtina_geliyor' : 'so_firtina', { sn: Math.ceil(-f.t) }]);
  for (const y of ayakta(O)) if (y.hal !== 'yat' && y.hal !== 'yonlen' && y.hal !== 'kalk') ek('yolcu_' + y.no, y.hal === 'panik' ? 60 : y.hal === 'is' ? 75 : y.yabanci ? 63 : 62, [y.p[0], y.p[1] + 1.2, y.p[2]], [y.yabanci ? 'so_yabanci' : y.hal === 'panik' ? 'so_panik' : 'so_yolcu', { no: y.no }], { no: y.no });
  for (const k of ['oksijen', 'yercekimi', 'isik', 'kriyo', 'kalkan', 'motor']) { const x = s.sis[k], on = { oksijen: 80, kriyo: 66, yercekimi: 64, isik: 45, kalkan: 38, motor: yol ? 79 : 36 }[k]; if (k === 'yercekimi' && !s.gel.halka || k === 'kalkan' && !s.gel.kalkan) continue; if (x.bozuk) ek('bozuk_' + k, on, O.yer(k), ['so_bozuk', { k }], { k }); else if (!x.acik && ['oksijen', 'yercekimi', 'kriyo', 'isik'].includes(k) && !(k === 'yercekimi' && (s.evre === 'durak' || s.evre === 'inis' || s.evre === 'uyku'))) ek('kapali_' + k, on - 1, pk(O, k), ['so_kapali', { k }], { k }); }
  for (const k of ['halka', 'oks_makine', 'sogutucu', 'motor_kol', 'reaktor']) if (s.mak[k].bozuk && !(k === 'halka' && !s.gel.halka)) ek('mak_' + k, { halka: 65, oks_makine: 81, sogutucu: 67, motor_kol: yol ? 78 : 35, reaktor: 70 }[k], O.yer(k), ['so_bozuk', { k }], { k });
  if (s.yakit === 'kirli' && s.panelAcik) ek('yakit', 35, I.reaktor.p, ['so_yakit_kirli']);
  if (s.temiz < .55 && Object.entries(s.disIs).some(([k, x]) => k.startsWith('panel') && !x.tamam)) ek('buz', 32, I.hava_kilidi.p, [s.bolge === 'buz' ? 'so_buz' : 'so_toz', { n: Math.round(s.temiz * 100) }]);
  for (const k of ['bobin', 'levha', 'goze', 'anten', 'meme']) if (s.disIs[k] && !s.disIs[k].tamam) ek('eva_' + k, s.evre === 'durak' ? 41 : 30, I.hava_kilidi.p, ['so_eva', { k: 'i_' + k }], { eva: k }); if ((s.yama?.length ?? 0) > 1 && !s.disIs.levha) ek('yama', 20, s.yama[0].p, ['so_yama', { n: s.yama.length }]);
  if (!s.inek.yok && s.atilan !== 'ahir') { if (['gezin', 'saskin', 'takip'].includes(s.inek.hal)) ek('inek_disarida', 50, inekAgiz(s.inek), ['so_inek']); else if (s.inek.hal === 'ahir' && s.kapi.ahir) ek('kapi_acik', 34, I.ahir_kapi.p, ['so_kapi']); else if (s.inek.hal === 'ahir' && s.inek.aclik > 80 && s.yemlik <= 0) ek('inek_ac', 47, I.saman.p, ['so_inek_ac']); } else if (!s.inek.yok && s.inek.aclik > 55) ek('inek_evsiz', 49, inekAgiz(s.inek), ['so_inek_evsiz']);
  if (s.parca > 0 && s.govde < 60 && !s.insa) ek('govde_yama', s.govde < 30 ? 69 : 39, I.levha_al.p, ['so_govde', { n: Math.round(s.govde) }]);
  seraSorunlar(O, ek); if (s.ucus) for (const x of O.M.ucus.ucusSorunlar(O) ?? []) L.push(x); for (const x of O.M.eva.evaSorunlar(O) ?? []) L.push(x);
  if (O.hm) L.push(...(O.hm.hayvanSorunlar(O) ?? [])); return L.sort((a, b) => b.onem - a.onem);
}
/** Bu arıza için elde uygun alet yoksa nereden alınacağı: {p, tur}. Elde varsa null. */
export function aletYeri(O, k, o = O.s.oy[0]) {
  const s = O.s, el = o.el && O.esya(o.el)?.tur, kem = o.kemer && O.esya(o.kemer)?.tur, var_ = L => L.includes(el) || L.includes(kem), I = YP(O), yakin = L => { let en = null, eu = 1e9; for (const e of s.esya) { if (e.el || e.kemer || e.dis || !L.includes(e.tur)) continue; const u = uz2(e.p, o.p); if (u < eu) { eu = u; en = { p: e.p, tur: e.tur }; } } return en; };
  if (k === 'yangin') return var_(['sondurucu']) ? null : yakin(['sondurucu']); if (k === 'delik') return el || var_(YAMA) ? null : yakin(YAMA);
  const x = s.sis[k] ?? s.mak[k]; if (!x?.bozuk || k === 'reaktor') return null;
  if (s.sis[k]) { if (x.bozuk === 'sigorta') return var_(['sigorta', 'bant']) ? null : { p: I.sigorta.p, tur: 'sigorta' }; if (x.kabloGeri) return null; return var_(['kablo_makara', 'bant']) ? null : yakin(['kablo_makara', 'bant']); }
  return var_(k === 'motor_kol' ? ['anahtar', 'bant'] : ['anahtar']) ? null : yakin(['anahtar']);
}
/** Deliği kapatan şeyler: bant ve tabak kalıcı, gerisi bir süre dayanır. */
export const YAMA = ['bant', 'tabak', 'terlik', 'elma', 'kutu', 'kova', 'kupa'];
export function bosKoltuk(O, o) { const K = O.h.v.ist.koltuk, n = [o.i, 0, 1, 2, 3].find(n => K[n] && !O.s.oy.some(q => q !== o && q.koltuk === n)); return n == null ? null : n; }
export function bosKapsul(O, o) { let en = null, eu = 1e9; for (const k of O.h.kapsuller) { if (O.s.oy.some(q => q.kapsul === k.no)) continue; const u = uz2(k.dur, o.p); if (u < eu) { eu = u; en = k; } } return en; }
export { buradaki, hedefDurak, kapsulu, fidanBuyut, sag };
