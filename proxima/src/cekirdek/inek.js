// İnek: acıkır → açık kapıdan çıkar → çalışan bir panele gider → kapağı açar → kablo yer. Halat çekme ve yemle çekme.
import { uz2, kis } from './geo.js';
import { yuru, don } from './yuru.js';
import { ariza, calisir, kilitliSis, suc, yercekimsiz, SISLER } from './sistemler.js';
import { fidanIsir, fidanYeri } from './sera.js';

export function inekKur(O) { const y = O.h.v.ahirBolme.yer; O.s.inek = { p: [...y], yaw: -Math.PI / 2, hal: 'ahir', t: 0, aclik: 25, hedef: null, son: null, cekis: 0, asil: 0, asilT: 0, hiz: 0, kapiKim: null, kacti: null }; if (!O.s.deste.hayvan.includes('inek')) Object.assign(O.s.inek, { yok: true, p: [0, -50, 0], aclik: 0 }); }
const HL = { gec(n, h) { n.hal = h; n.t = 0; n.yol = null; n.yolT = 0; } };
export const inekHal = (O, h) => { HL.gec(O.s.inek, h); O.de('inek', { hal: h, p: O.s.inek.p }); };
/** Yemle çekilebilir mi: yakındaki, elinde saman/elma tutan oyuncu */
function yemci(O, uzak) { let en = null, eu = uzak; for (const o of O.s.oy) { if (o.yer !== 'ic' || !o.el || o.olu > 0) continue; const e = O.esya(o.el); if (e?.tur !== 'saman' && e?.tur !== 'elma') continue; const u = uz2(o.p, O.s.inek.p); if (u < eu) { eu = u; en = o; } } return en; }
export function panelSec(O) {
  const n = O.s.inek, F = O.s.fidan, L = SISLER.filter(k => !kilitliSis(O, k) && (calisir(O, k) || (k === 'kalkan' || k === 'motor') && !O.s.sis[k].bozuk)); if (F?.hal === 'askida' && F.evre > 0 && n.son !== 'fidan') L.push('fidan'); let en = null, eu = 1e9;
  for (const k of L) { let u = uz2(n.p, yer(O, k)); if (k === n.son) u += 40; if (k === 'fidan') u -= 4; else if (!O.s.sis[k].acik) u += 12; if (O.s.ye?.yasak?.includes(k)) u += 60; if (u < eu) { eu = u; en = k; } } return en;
}
const yer = (O, k) => (k === 'fidan' ? fidanYeri(O).p : O.h.v.paneller[k]);
export const inekDur = (O, k) => { const p = yer(O, k); return [p[0] - Math.sign(p[0]) * 1.62, 0, p[2]]; };
export const inekAgiz = n => [n.p[0] + Math.sin(n.yaw) * 1.15, n.p[1] + 1.15, n.p[2] + Math.cos(n.yaw) * 1.15];

export function inekAdim(O, dt) {
  const s = O.s, n = s.inek, D = O.d.inek; if (n.yok) return; n.t += dt; n.hiz = 0;
  n.aclik = kis(n.aclik + D.aclikHiz * (s.sefer?.aclikKat ?? 1) * (s.baski > 4 ? .3 : 1) * dt, 0, D.kudur);
  const icerde = O.h.bolmede(n.p, -.3), acikKapi = s.kapi.ahir, uc = yercekimsiz(O);
  if (uc) { // süzülür, hiçbir şey yapamaz
    if (n.hal === 'cek') { for (const o of s.oy) o.cek = false; }
    if (n.hal !== 'uc') { n.onceki = n.hal; if (n.hal === 'ye' || n.hal === 'cek') { n.son = n.hedef; n.hedef = null; n.kopti = false; n.yut = 0; n.cekis = 0; } inekHal(O, 'uc'); n.sur = [O.r.ara(-.12, .12), O.r.ara(-.12, .12)]; }
    n.p[1] += (1.0 + Math.sin(s.t * .6) * .25 - n.p[1]) * dt * .5; if (!icerde || true) { const x = n.p[0] + n.sur[0] * dt, z = n.p[2] + n.sur[1] * dt; const b = O.h.v.ahirBolme; if (icerde ? (x > b.x0 + .8 && x < 4.2 && z > b.z0 + .8 && z < b.z1 - .8) : Math.abs(x) < 3.6) { n.p[0] = x; n.p[2] = z; } else n.sur = n.sur.map(v => -v); }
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
      if (y) { inekHal(O, 'takip'); break; }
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
      if (n.cekis >= 1 && n.hedef === 'fidan') { O.de('cekis_kazandi', { k: 'fidan', p: n.p, i: o?.i }); for (const o of P) o.cek = false; n.aclik = Math.max(40, n.aclik - 12); bitirYeme(O); n.kus = 26; } else if (n.cekis >= 1) { s.sis[n.hedef].kabloGeri = true; O.de('cekis_kazandi', { k: n.hedef, p: n.p, i: o?.i }); for (const o of P) o.cek = false; if (!n.kopti) ariza(O, n.hedef, 'kablo', 'inek', 'kablo_yedi'); s.sis[n.hedef].kabloGeri = true; n.aclik = Math.max(40, n.aclik - 12); bitirYeme(O); n.kus = 26; }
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
function bitirYeme(O) { const n = O.s.inek; n.son = n.hedef; n.hedef = null; n.kopti = false; n.yut = 0; n.cekis = 0; inekHal(O, 'saskin'); }
export function cekBasla(O, o) { const n = O.s.inek, D = O.d.inek; if (n.hal !== 'ye' && n.hal !== 'cek') return false; o.cek = true; o.cekB = 0; o.v = [0, 0, 0]; if (n.hal === 'cek') { O.de('cek_katildi', { i: o.i, p: n.p }); return true; } n.cekis = D.cekBas; n.asil = false; n.asilT = 1.4; n.birak = 0; const y = n.yut; inekHal(O, 'cek'); n.yut = y; return true; }
