// İnek: acıkır → açık kapıdan çıkar → çalışan bir panele gider → kapağı açar → kablo yer. Halat çekme ve yemle çekme.
import { uz2, kis } from './geo.js';
import { yuru, don } from './yuru.js';
import { ariza, calisir, kilitliSis, suc, yercekimsiz, SISLER } from './sistemler.js';
import { fidanIsir, fidanYeri } from './sera.js';
import { yolcuKaldir } from './yolcu.js';

export function inekKur(O) { const y = O.h.v.ahirBolme.yer; O.s.inek = { p: [...y], yaw: -Math.PI / 2, hal: 'ahir', t: 0, aclik: 25, hedef: null, son: null, cekis: 0, asil: 0, asilT: 0, hiz: 0, kapiKim: null, kacti: null }; if (!O.s.deste.hayvan.includes('inek')) Object.assign(O.s.inek, { yok: true, p: [0, -50, 0], aclik: 0 }); }
const HL = { gec(n, h) { n.hal = h; n.t = 0; n.yol = null; n.yolT = 0; } };
export const inekHal = (O, h) => { HL.gec(O.s.inek, h); O.de('inek', { hal: h, p: O.s.inek.p }); };
/** Yemle çekilebilir mi: yakındaki, elinde saman/elma tutan oyuncu */
function yemci(O, uzak) { let en = null, eu = uzak; for (const o of O.s.oy) { if (o.yer !== 'ic' || !o.el || o.olu > 0) continue; const e = O.esya(o.el); if (e?.tur !== 'saman' && e?.tur !== 'elma') continue; const u = uz2(o.p, O.s.inek.p); if (u < eu) { eu = u; en = o; } } return en; }
export function panelSec(O, yan = O.s.inek.p) {
  const n = O.s.inek, F = O.s.fidan, L = SISLER.filter(k => !kilitliSis(O, k) && (calisir(O, k) || (k === 'kalkan' || k === 'motor') && !O.s.sis[k].bozuk)); if (F?.hal === 'askida' && F.evre > 0 && n.son !== 'fidan') L.push('fidan'); let en = null, eu = 1e9;
  for (const k of L) { let u = uz2(yan, yer(O, k)); if (k === n.son) u += 40; if (k === 'fidan') u -= 4; else if (!O.s.sis[k].acik) u += 12; if (O.s.ye?.yasak?.includes(k)) u += 60; if (u < eu) { eu = u; en = k; } } return en;
}
const yer = (O, k) => (k === 'fidan' ? fidanYeri(O).p : O.h.v.paneller[k]);
export const inekDur = (O, k) => { const p = yer(O, k); return [p[0] - Math.sign(p[0]) * 1.62, 0, p[2]]; };
export const inekAgiz = n => [n.p[0] + Math.sin(n.yaw) * 1.15, n.p[1] + 1.15, n.p[2] + Math.cos(n.yaw) * 1.15];

/** İnek bu gemide ve oynanabilir mi. */
export const inekVar = O => !O.s.inek.yok && !O.s.inek.disarida;
/** İNEK ANI: yönetmen (tempo.js) düzenli çağırır. Biçim sırayla değişir; ahırdaysa ya uyurgezer açar ya kendisi. Tok inek kablo yemez, köprüye gezmeye gider. */
export function inekAni(O) {
  const s = O.s, n = s.inek; if (!inekVar(O) || n.bic || s.gel?.ahir_bolme && n.hal === 'ahir' || ['ye', 'cek', 'panel_ac', 'takip'].includes(n.hal)) return false; const no = n.ani = (n.ani ?? 0) + 1, uc = yercekimsiz(O), F = s.fidan, tok = no > 1 && (s.yemlik > 0 || n.aclik < 30);
  const L = ['motor', 'kopru', F.hal === 'askida' && F.evre > 0 ? 'fidan' : 'yakin', 'motor']; n.bic = uc ? 'yuz' : tok ? 'kopru' : L[(no + 2) % 4]; if (n.bic === 'motor' && s.sis.motor.bozuk) n.bic = 'yakin'; if (!tok) n.aclik = Math.max(n.aclik, 88);
  n.bekT = 0; if (n.hal === 'ahir' && !s.kapi.ahir || uc && O.h.bolmede(n.p, -.3)) { const y = no % 2 ? yolcuKaldir(O, 'ruya') : null; if (y) { y.zorla = 'ahir_kapi'; n.bekT = uc ? O.sefer.tempo.acan[0] : O.sefer.tempo.acan[1]; } else n.bekT = 1.5; } return true;
}
/** Ahırdan çıkış: kapı açıldıysa hemen, açan olmazsa kendi yaslanır. */
function aniAdim(O, dt) {
  const s = O.s, n = s.inek, ice = O.h.bolmede(n.p, -.3); if (['ye', 'cek', 'panel_ac', 'takip'].includes(n.hal)) { n.bic = null; return; }
  if (ice && !s.kapi.ahir) { if ((n.bekT -= dt) > 0) return; O.kapiAhir(true, 'inek'); n.kapiKim = 'inek'; O.mesaj('ko_inek'); return; }
  const b = n.bic, uc = yercekimsiz(O); n.bic = null; n.kus = 0; n.dene = 0; if (ice) { n.kacti = n.kapiKim ?? 'sen'; n.kacT = s.t; if (n.kacti === 'yolcu') suc(O, 'yolcu', 'kapi_yolcu'); } O.de('inek_kacti', { kim: n.kacti ?? 'inek' });
  if (uc) { n.yuz = { faz: 'git', t: 0 }; return; } n.gez = null; n.hedef = null; n.son = null; inekHal(O, 'gezin'); if (b === 'motor' || b === 'fidan') n.hedef = b; else if (b === 'kopru') n.gez = [1.7, 0, -23.2]; else n.hedef = panelSec(O, oyuncuYeri(O)); if (n.hedef) O.de('inek_hedef', { k: n.hedef });
}
/** En yakındaki içerideki oyuncu (dümendeki önce). */
function oyuncuYeri(O) { const s = O.s, L = s.oy.filter(o => o.yer === 'ic' && !(o.olu > 0)), d = L.find(o => o.i === s.ucus?.dumen); return (d ?? L.sort((a, b) => uz2(a.p, s.inek.p) - uz2(b.p, s.inek.p))[0])?.p ?? [0, 0, -23]; }
/** Camın önündeki yol: [x (geldiği yan eksi), z]; dur: durup baktığı nokta. */
const CAM = { y: .38, yol: [[-2.1, -24.6], [-2.1, -26.6], [-.95, -26.85], [2.3, -26.75], [1.8, -24.4]], dur: 2, bekle: 5 };
/** Yerçekimsiz inek: bacak çırparak yüzer. Önce oyuncunun yanına, sonra en yakın panele; ağzı kabloya değince tutunur, yer. faz 'kilit': hava kilidinin önünde bekler. */
function yuzAdim(O, dt) {
  const s = O.s, n = s.inek, Y = n.yuz, H = O.d.inek.yuz; Y.t += dt; n.p[1] += ((Y.faz === 'panel' ? .35 : Y.faz === 'cam' ? CAM.y : .75) + Math.sin(s.t * .9) * .12 - n.p[1]) * dt * 1.2;
  if (Y.faz === 'git') { const p = oyuncuYeri(O), h = [kis(p[0], -1.6, 1.6), 0, Math.max(-24.4, Math.min(40, p[2]))]; if (yuru(O, n, h, H, dt, O.h.izInek, 2.3) || Y.t > 55) { const dm = s.oy[s.ucus?.dumen]; n.yuz = dm?.yer === 'ic' && !(dm.olu > 0) ? { faz: 'cam', t: 0, yon: n.p[0] < 0 ? 1 : -1, ad: 0 } : { faz: 'bak', t: 0 }; O.de('inek_geldi', { p: [...n.p] }); O.mesaj(n.yuz.faz === 'cam' ? 'ko_inek_cam' : 'ko_inek_yuzdu'); } return; }
  if (Y.faz === 'cam') { /* dümencinin camına girer: yandan süzülür, durup kaptana bakar, öbür yandan çıkar */
    const y = Y.yon, [x, z] = CAM.yol[Y.ad], h = [x * y, z], dx = h[0] - n.p[0], dz = h[1] - n.p[2], u = Math.hypot(dx, dz), bek = Y.ad === CAM.dur; if (u > .06) { const v = Math.min(u / dt, bek || Y.ad === CAM.dur + 1 ? .75 : 1.1); n.p[0] += dx / u * v * dt; n.p[2] += dz / u * v * dt; Y.bek = 0; } else if (!bek || (Y.bek = (Y.bek ?? 0) + dt) > CAM.bekle) Y.ad++;
    don(n, [n.p[0] + y, 0, n.p[2] + (bek && Y.bek > 0 ? .55 : .12)], dt, 1.6); if (Y.ad >= CAM.yol.length || s.ucus == null || Y.t > 30) { n.yol = null; n.yolT = 0; n.yuz = { faz: 'bak', t: 3 }; } return; }
  if (Y.faz === 'bak') { don(n, oyuncuYeri(O), dt, 2); if (Y.t > 5) { n.hedef = panelSec(O, n.p); n.yuz = n.hedef ? { faz: 'panel', t: 0 } : null; n.yol = null; n.yolT = 0; if (n.hedef) O.de('inek_hedef', { k: n.hedef }); } return; }
  if (Y.faz === 'panel') { if (!hedefUygun(O, n.hedef) || Y.t > 60) { n.hedef = null; n.yuz = null; return; } if (yuru(O, n, inekDur(O, n.hedef), H, dt, O.h.izInek, .3)) inekHal(O, 'panel_ac'); return; }
  if (Y.faz === 'kilit') { const h = [3.7, 0, -2]; if (yuru(O, n, h, H * 1.15, dt, O.h.izInek, .4)) don(n, [5, 0, -2], dt, 2); }
}
/** İnek hava kilidine yüzer (durakta yerçekimi durunca). */
export function inekKilide(O) { const n = O.s.inek; Object.assign(n, { bic: null, gez: null, hedef: null, yuz: { faz: 'kilit', t: 0 }, yol: null, yolT: 0 }); for (const o of O.s.oy) o.cek = false; if (['ye', 'cek', 'panel_ac', 'takip'].includes(n.hal)) inekHal(O, 'saskin'); O.de('inek_kacti', { kim: 'uzay' }); }

export function inekAdim(O, dt) {
  const s = O.s, n = s.inek, D = O.d.inek; if (n.yok) return; n.t += dt; n.hiz = 0;
  n.aclik = kis(n.aclik + D.aclikHiz * (s.sefer?.aclikKat ?? 1) * (s.baski > 4 ? .3 : 1) * dt, 0, D.kudur);
  const icerde = O.h.bolmede(n.p, -.3), acikKapi = s.kapi.ahir, uc = yercekimsiz(O);
  if (n.bic) aniAdim(O, dt);
  if (uc && n.yuz?.faz === 'panel' && ['saskin', 'takip', 'gezin'].includes(n.hal)) n.yuz = { faz: 'son', t: 0 }; if (!uc && n.yuz && !(n.yuz.faz === 'kilit' && s.evre === 'durak')) n.yuz = null; if (!uc && n.hal !== 'uc' && n.p[1] > 0) n.p[1] = Math.max(0, n.p[1] - 2 * dt);
  if (uc && !(n.yuz && ['panel_ac', 'ye', 'cek'].includes(n.hal))) { // kendi haline süzülür; yüzen inek (n.yuz) panele varınca yer
    if (n.hal === 'cek') { for (const o of s.oy) o.cek = false; }
    if (n.hal !== 'uc') { n.onceki = n.hal; if (n.hal === 'ye' || n.hal === 'cek') { n.son = n.hedef; n.hedef = null; n.kopti = false; n.yut = 0; n.cekis = 0; } inekHal(O, 'uc'); n.sur = [O.r.ara(-.12, .12), O.r.ara(-.12, .12)]; }
    if (n.yuz && n.yuz.faz !== 'son') { yuzAdim(O, dt); return; }
    n.p[1] += (1.0 + Math.sin(s.t * .6) * .25 - n.p[1]) * dt * .5; if (Math.abs(n.p[2] - 8) > 30) n.sur[1] = -Math.sign(n.p[2] - 8) * .1; { const x = n.p[0] + n.sur[0] * dt, z = n.p[2] + n.sur[1] * dt; const b = O.h.v.ahirBolme; if (icerde ? (x > b.x0 + .8 && x < 4.2 && z > b.z0 + .8 && z < b.z1 - .8) : Math.abs(x) < 3.6) { n.p[0] = x; n.p[2] = z; } else n.sur = n.sur.map(v => -v); }
    return;
  }
  if (n.hal === 'uc') { if (n.p[1] > .02) { n.v = (n.v ?? 0) + 6 * s.g * dt; n.p[1] = Math.max(0, n.p[1] - n.v * dt); return; } n.v = 0; n.p[1] = 0; O.de('inek_dustu', { p: n.p }); inekHal(O, n.onceki === 'ahir' && icerde ? 'ahir' : 'saskin'); return; }
  const y = yemci(O, n.hal === 'takip' ? D.takip + 2 : D.takip);
  switch (n.hal) {
    case 'ahir': {
      if (acikKapi && !s.gel?.ahir_bolme && n.aclik > D.cik && !y && s.yemlik <= 0) { n.kacti = n.kapiKim ?? 'sen'; if (s.t - (n.kacT ?? -99) > 45) suc(O, n.kacti, n.kacti === 'yolcu' ? 'kapi_yolcu' : 'kapi_acik', { i: n.kapiI }); n.kacT = s.t; O.de('inek_kacti', { kim: n.kacti }); inekHal(O, 'gezin'); break; }
      if (!acikKapi && n.aclik >= D.kudur) { n.kudurT = (n.kudurT ?? 0) + dt; if (n.kudurT > D.kudurBekle * (s.gel?.ahir_bolme ? 3 : 1)) { n.kudurT = 0; O.kapiAhir(true, 'inek'); suc(O, 'sen', 'ac_birakti'); O.de('inek_kapi_kirdi', {}); inekHal(O, 'gezin'); break; } } else n.kudurT = 0;
      if (s.yemlik > 0 && n.aclik > 20) { const p = O.h.v.istasyonlar.yemlik; if (yuru(O, n, [p.p[0] - 1.5, 0, p.p[2]], D.yuru, dt, O.h.izInek, .3)) { don(n, p.p, dt); n.yem = true; s.yemlik -= dt / 9; n.aclik = Math.max(0, n.aclik - D.yemDoyur / 9 * dt); if (s.yemlik <= 0) { s.yemlik = 0; n.yem = false; O.de('inek_doydu', {}); } } break; }
      n.yem = false; if (!y || !O.h.bolmede(y.p)) yuru(O, n, O.h.v.ahirBolme.yer, D.yuru * .7, dt, O.h.izInek, .35); if (n.t > 14 && n.aclik > D.cik) { n.t = 0; O.de('inek_boguruyor', { p: n.p }); } break;
    }
    case 'gezin': {
      if (y) { n.gez = null; inekHal(O, 'takip'); break; }
      if (n.gez) { if (yuru(O, n, n.gez, D.yuru * 1.3, dt, O.h.izInek, 1) || n.t > 70) { n.gez = null; n.kus = 24; inekHal(O, 'saskin'); O.de('inek_geldi', { p: [...n.p] }); O.mesaj('ko_inek_kopru'); } break; } /* tok inek: köprüye bakmaya gider */
      if (n.aclik < 30 || (icerde && s.yemlik > 0)) { inekHal(O, icerde ? 'ahir' : 'saskin'); break; }
      if (icerde && !acikKapi) { inekHal(O, 'ahir'); break; }
      if (!n.hedef || !hedefUygun(O, n.hedef)) { n.hedef = panelSec(O); n.yol = null; n.yolT = 0; if (!n.hedef) break; O.de('inek_hedef', { k: n.hedef }); }
      if (yuru(O, n, inekDur(O, n.hedef), n.aclik > 90 ? D.tiris * .7 : D.yuru, dt, O.h.izInek, .2)) inekHal(O, 'panel_ac'); break;
    }
    case 'panel_ac': don(n, yer(O, n.hedef), dt); if (y && n.t < 1) { inekHal(O, 'takip'); break; } if (n.t > D.kapakSure) { if (n.hedef !== 'fidan') { s.kapak[n.hedef] = true; O.de('kapak', { k: n.hedef }); } inekHal(O, 'ye'); } break;
    case 'ye': {
      don(n, yer(O, n.hedef), dt); n.yut = (n.t === 0 ? 0 : n.yut ?? 0) + dt;
      if (!n.kopti && n.yut > D.kopma) { n.kopti = true; if (n.hedef === 'fidan') fidanIsir(O, 'inek'); else ariza(O, n.hedef, 'kablo', 'inek', 'kablo_yedi'); } if (n.hedef === 'fidan' && (n.isT = (n.isT ?? 5) - dt) <= 0) { n.isT = 4; fidanIsir(O, 'inek'); }
      if (n.yut > D.yutma) { n.aclik = Math.max(0, n.aclik - D.kabloDoyur); O.de('inek_yuttu', { k: n.hedef }); bitirYeme(O); } break;
    }
    case 'cek': {
      // Bir ya da daha çok kişi asılır: her biri ineğin çevresinde kendi açısında durur, birlikte çeken daha hızlı çeker.
      const P = s.oy.filter(o => o.cek), o = P[0], A = O.d.inek;
      if (o) don(n, [P.reduce((a, o) => a + o.p[0], 0) / P.length, 0, P.reduce((a, o) => a + o.p[2], 0) / P.length], dt, 4);
      for (const o of P) { const dx = o.p[0] - n.p[0], dz = o.p[2] - n.p[2], u = Math.hypot(dx, dz) || 1, hd = 2.35 - (n.asil ? .12 : 0) + (n.cekis - .42) * .35, a = Math.min(1, dt * 4); o.p[0] += (n.p[0] + dx / u * hd - o.p[0]) * a; o.p[2] += (n.p[2] + dz / u * hd - o.p[2]) * a; O.duvardan(o.p, .34); o.cekB = o.kullan ? 0 : (o.cekB ?? 0) + dt; if (P.length > 1 && o.cekB > 3) o.cek = false; }
      n.asilT -= dt; if (n.asilT <= 0) { n.asil = !n.asil; n.asilT = n.asil ? D.asilSure : O.r.ara(...D.asilAra); if (n.asil) O.de('inek_asildi', { p: n.p }); }
      const tutan = P.filter(o => o.kullan).length, tut = tutan > 0; if (tut) n.birak = 0; else n.birak = (n.birak ?? 0) + dt;
      n.cekis += (tut ? (n.asil ? -D.cekKayip * (P.length > 1 ? A.ikiKayip * (.5 + .5 * tutan / P.length) : 1) : D.cekHiz * (1 + A.ikiHiz * (tutan - 1))) : -D.cekBos) * dt;
      if (n.cekis >= 1 && n.hedef === 'fidan') { O.de('cekis_kazandi', { k: 'fidan', p: n.p, i: o?.i }); for (const o of P) o.cek = false; n.aclik = Math.max(40, n.aclik - 12); n.kus = 26; bitirYeme(O, 1); } else if (n.cekis >= 1) { s.sis[n.hedef].kabloGeri = true; O.de('cekis_kazandi', { k: n.hedef, p: n.p, i: o?.i }); for (const o of P) o.cek = false; if (!n.kopti) ariza(O, n.hedef, 'kablo', 'inek', 'kablo_yedi'); s.sis[n.hedef].kabloGeri = true; n.aclik = Math.max(40, n.aclik - 12); n.kus = 26; bitirYeme(O, 1); }
      else if (n.cekis <= 0) { for (const o of P) { o.cek = false; O.sersemlet(o, 1.3, 'savruldu'); } O.de('cekis_kaybetti', { p: n.p }); inekHal(O, 'ye'); n.yut = Math.max(n.yut ?? 0, D.yutma - 4); n.t = .01; }
      else if (!o || n.birak > 3) { for (const o of P) o.cek = false; inekHal(O, 'ye'); n.t = .01; } break;
    }
    case 'saskin': if (y) { inekHal(O, 'takip'); break; } if (icerde) { inekHal(O, 'ahir'); break; } n.kus = Math.max(0, (n.kus ?? 0) - dt); if (!n.kus && n.t > D.sakin * (s.baski > 2 ? 3.5 : 1) && n.aclik > 45) inekHal(O, 'gezin'); break;
    case 'takip': {
      if (!y) { if (n.t > 1.5) inekHal(O, icerde ? 'ahir' : 'saskin'); break; } n.t = 0; const u = uz2(y.p, n.p);
      if (icerde && s.yemlik > 0) { inekHal(O, 'ahir'); break; }
      if (u > 1.75) { yuru(O, n, y.p, u > 4 ? D.tiris : D.yuru * 1.25, dt, O.h.izInek, 1.6); n.kap = 0; } else { don(n, y.p, dt); n.kap = (n.kap ?? 0) + dt; if (n.kap > 3.2) { n.kap = 0; const e = O.esya(y.el); O.esyaSil(e); y.el = null; n.aclik = Math.max(0, n.aclik - D.elDoyur); O.de('inek_elden_yedi', { p: n.p }); inekHal(O, icerde ? 'ahir' : 'saskin'); } } break;
    }
  }
}
const hedefUygun = (O, k) => (k === 'fidan' ? O.s.fidan.hal === 'askida' : !O.s.sis[k].bozuk);
/** Bir kabloyu yiyen inek uzun süre geviş getirir; ağzından alınan bir kez daha dener, sonra o da sakinleşir: aynı bela art arda gelmez. */
function bitirYeme(O, alindi) { const n = O.s.inek; n.dene = alindi ? (n.dene ?? 0) + 1 : 2; if (!O.s.sabit) n.kus = n.dene > 1 ? O.r.ara(...O.d.inek.gevis) : 40; if (n.dene > 1) n.dene = 0; n.son = n.hedef; n.hedef = null; n.kopti = false; n.yut = 0; n.cekis = 0; inekHal(O, 'saskin'); }
export function cekBasla(O, o) { const n = O.s.inek, D = O.d.inek; if (n.hal !== 'ye' && n.hal !== 'cek') return false; o.cek = true; o.cekB = 0; o.v = [0, 0, 0]; if (n.hal === 'cek') { O.de('cek_katildi', { i: o.i, p: n.p }); return true; } n.cekis = D.cekBas; n.asil = false; n.asilT = 1.4; n.birak = 0; const y = n.yut; inekHal(O, 'cek'); n.yut = y; return true; }
