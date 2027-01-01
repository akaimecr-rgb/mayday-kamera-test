// Uyurgezer yolcular: kalkar, inandırıcı bir işe gider, yanlış şeye dokunur. Gürültü uyandırır, uyanan panikler.
import { uz2, kis } from './geo.js';
import { yuru, don } from './yuru.js';
import { fidanIsir, fidanYeri } from './sera.js';
import { isTaze } from './tempo.js';
import { ariza, calisir, dok, motorYak, onar, salter, suc, yercekimsiz } from './sistemler.js';

export function yolcuKur(O) { O.s.yolcu = O.h.kapsuller.map(k => ({ no: k.no, hal: 'uyur', p: [...k.p], yaw: k.p[0] > 0 ? -Math.PI / 2 : Math.PI / 2, t: 0, uyan: 0, is: null, hiz: 0, el: null, kalkti: 0, huy: O.s.deste.huy[k.no] ?? null })); for (const no of [13, 14]) O.s.yolcu.push({ no, yabanci: true, gitti: true, hal: 'uyur', p: [6.6, 0, -2], yaw: Math.PI / 2, t: 0, uyan: 0, is: null, hiz: 0, el: null, kalkti: 0, huy: null }); }
const huy = (O, y) => (y.huy && O.V.deste.huy[y.huy]) || {};
/** Ölü istasyondan biri gelir: hava kilidinden girer, uyurgezer gibi her şeye dokunur. */
export function yabanciGel(O) { const y = O.s.yolcu.find(q => q.yabanci && q.gitti); if (!y) return; Object.assign(y, { gitti: false, hal: 'yuru', p: [...O.h.v.istasyonlar.hava_kilidi.dur], t: 0, uyan: 0, isSay: 0, is: null, el: null, yol: null, yolT: 0 }); O.gor('huy', 'yabanci'); O.de('yabanci_bindi', { no: y.no, p: y.p }); }
const gec = (O, y, h) => { y.hal = h; y.t = 0; y.yol = null; y.yolT = 0; O.de('yolcu', { no: y.no, hal: h, p: y.p }); };
export const ayakta = O => O.s.yolcu.filter(y => y.hal !== 'uyur');

export function yolcuKaldir(O, neden) {
  const S = O.s, n = ayakta(O).length; if (n >= (S.sefer?.enCokYolcu ?? O.d.yolcu.enCok) || (n && neden !== 'ruya' && S.baski >= O.d.yolcu.baskiSinir)) return null;
  if (!S.sabit && neden !== 'ruya' && neden !== 'sicak' && S.t - (S.yolcuT ?? -999) < O.d.yolcu.ara[Math.min(4, O.kisiSay()) - 1]) return null; /* az kişiye nefes payı */ if (!S.sabit && neden !== 'ruya' && S.t - (O.tmp?.sonT.yolcu ?? -999) < 150 + 50 * (O.kisiSay() < 2)) return null; S.yolcuT = S.t;
  const L = S.yolcu.filter(y => y.hal === 'uyur' && !y.gitti), az = Math.min(...L.map(y => y.kalkti)), A_ = L.filter(y => y.kalkti === az), H_ = A_.filter(y => y.huy), y = O.r.sec(H_.length && O.r.sans(.75) ? H_ : A_); if (!y) return null;
  const hy = huy(O, y); if (y.huy) O.gor('huy', y.huy); if (hy.horla && !O._horla) { O._horla = 1; O.s.sefer.enCokYolcu++; const z = yolcuKaldir(O, 'ruya'); O.s.sefer.enCokYolcu--; O._horla = 0; if (z) O.mesaj('hu_horlayan', { no: y.no }); }
  y.kalkti++; y.uyan = 0; y.is = null; y.el = null; gec(O, y, 'kalk'); O.de('yolcu_kalkti', { no: y.no, neden, p: y.p }); return y;
}
const ISLER = {
  motor_kol: { yer: 'motor_kol', uygun: O => !O.s.mak.motor_kol.bozuk, yap(O) { const e = calisir(O, 'motor') && motorYak(O, true, 'yolcu'); if (O.r.sans(.6) || !e) ariza(O, 'motor_kol', 'sokuldu', 'yolcu', 'kol_soktu'); else suc(O, 'yolcu', 'motor_yakti'); O.de('yaramaz', { ne: e ? 'motor' : 'kol' }); } },
  pano: { yer: 'pano', uygun: O => ['yercekimi', 'oksijen', 'kriyo', 'isik'].some(k => O.s.sis[k].acik), yap(O, y) { let k = O.h.v.pano.sira[y.kol ?? 1]; y.kol = null; if (!O.s.sis[k]?.acik) k = ['yercekimi', 'oksijen', 'kriyo', 'isik'].find(k => O.s.sis[k].acik); if (!k) return; salter(O, k, false, 'yolcu'); suc(O, 'yolcu', 'salter_indirdi', { k }); O.de('yaramaz', { ne: 'pano', k }); } },
  hava_kilidi: { yer: 'hava_kilidi', uygun: O => !O.s.kilit && O.s.hk.ic > .9 && !O.s.hk.is && !O.s.hk.zor && O.s.evre !== 'varis' && O.s.oy.every(o => o.yer !== 'dis'), yap(O) { O.s.kilit = { hal: 'sayim', t: O.d.havaKilidi.geriSay }; suc(O, 'yolcu', 'hava_kilidi'); O.de('yaramaz', { ne: 'hava_kilidi' }); } },
  kahve: { yer: 'kahve', uygun: O => !yercekimsiz(O) && O.s.atilan !== 'yemek', yap(O, y) { y.el = 'kupa'; O.de('yaramaz', { ne: 'kahve', p: y.p }); } },
  dok: { yer: null, uygun: () => false, yap(O, y) { y.el = null; const p = O.h.v.istasyonlar[y.dokYer]?.p ?? O.h.panoKol(0); dok(O, p, 'yolcu'); O.de('yaramaz', { ne: 'dok' }); } },
  ahir_kapi: { yer: 'ahir_kapi', uygun: O => O.s.atilan !== 'ahir' && !O.s.kapi.ahir && (!O.s.inek.yok || O.s.hayvan?.length > 0), yap(O) { O.kapiAhir(true, 'yolcu'); O.de('yaramaz', { ne: 'ahir' }); } },
  fidan: { yer: null, nokta: O => fidanYeri(O).p, uygun: O => O.s.fidan.hal === 'askida' && O.s.fidan.evre > 0, yap(O) { if (fidanIsir(O, 'yolcu')) O.de('yaramaz', { ne: 'fidan' }); } },
  // iyi niyetli tamirci: bozuk bir şeye vurur, bir süre çalışır
  onar: { yer: null, nokta: (O, y) => O.yer(y.onarK ??= onarSec(O) ?? 'halka'), uygun: O => !!onarSec(O), yap(O, y) { const k = y.onarK; y.onarK = null; if (k && (O.s.sis[k] ?? O.s.mak[k])?.bozuk) { onar(O, k, 'vur', O.r.ara(70, 110)); if (O.s.sis[k]) O.s.sis[k].eskiTip = 'kablo'; O.de('yaramaz', { ne: 'onar', k }); O.mesaj('hu_tamirci', { no: y.no, k }); } } },
  // hırsız: aleti alır, kendi yatağının oraya götürür
  cal: { yer: null, nokta: (O, y) => (O.esya(y.calId ??= calSec(O)?.id) ?? { p: [0, 0, 0] }).p, uygun: O => !!calSec(O), yap(O, y) { const e = O.esya(y.calId); y.calId = null; if (!e || e.el || e.kemer) return; e.yolcu = y.no; y.tasi = e.id; O.de('yaramaz', { ne: 'cal', p: y.p }); O.mesaj('hu_hirsiz', { no: y.no, k: e.tur }); y.is = null; } },
  sakla: { yer: null, nokta: (O, y) => kapsulu(O, y).dur, uygun: () => false, yap(O, y) { const e = O.esya(y.tasi); y.tasi = null; if (e) { e.yolcu = null; e.v = [0, 0, 0]; e.havada = true; } } },
  reaktor: { yer: 'reaktor', uygun: O => !O.s.mak.reaktor.bozuk, yap(O) { ariza(O, 'reaktor', 'durdu', 'yolcu', 'reaktor'); O.de('yaramaz', { ne: 'reaktor' }); } },
};
/* fidan: uykuda yaprak yer */
const onarSec = O => ['oks_makine', 'oksijen', 'kriyo', 'halka', 'yercekimi', 'sogutucu', 'isik', 'motor'].find(k => (O.s.sis[k] ?? O.s.mak[k]).bozuk), calSec = O => O.s.esya.find(e => ['anahtar', 'bant', 'kablo_makara'].includes(e.tur) && !e.el && !e.kemer && !e.yolcu && e.p[1] < 2);
const duvarCek = p => [p[0] - Math.sign(p[0]) * (Math.abs(p[0]) > 3 ? 1.05 : 0), 0, p[2]];
const isYeri = (O, y) => ISLER[y.is].nokta ? duvarCek(ISLER[y.is].nokta(O, y)) : y.is === 'pano' ? (y.kol ??= O.r.sec([1, 1, 2, 3, 0]), O.h.panoDur(y.kol)) : y.is === 'dok' ? (O.h.v.istasyonlar[y.dokYer]?.dur ?? O.h.panoDur(1)) : O.h.v.istasyonlar[ISLER[y.is].yer].dur;
const isBak = (O, y) => ISLER[y.is].nokta ? ISLER[y.is].nokta(O, y) : y.is === 'pano' ? O.h.panoKol(y.kol ?? 1) : y.is === 'dok' ? (O.h.v.istasyonlar[y.dokYer]?.p ?? O.h.panoKol(1)) : O.h.v.istasyonlar[ISLER[y.is].yer].p;
function isSec(O, y) {
  if (y.tasi) { y.is = 'sakla'; return; } const hi = huy(O, y).is?.filter(k => ISLER[k].uygun(O) && isTaze(O, k)); if (hi?.length && !y.zorla && y.sonIs !== hi[0]) { y.is = O.r.sec(hi); return; }
  if (y.el === 'kupa') { y.is = 'dok'; y.dokYer = O.r.sec(['halka', 'oks_makine', 'sogutucu', 'pano']); return; }
  const nk = O.s.inek, zn = y.zorla || nk.yok || nk.disarida ? null : nk.hal === 'ahir' ? 'ahir_kapi' : 'hava_kilidi'; if (zn && O.r.sans(.33) && ISLER[zn].uygun(O) && isTaze(O, zn) && y.sonIs !== zn) { y.is = zn; return; } /* ineği çıkarır; inek dışarıdaysa kapıyı açar: zincir buradan uzar */
  const dolu = O.s.yolcu.map(q => q.is), L = Object.keys(ISLER).filter(k => k !== 'onar' && k !== 'cal' && (k !== 'fidan' || O.r.sans(.4)) && ISLER[k].uygun(O) && isTaze(O, k) && !dolu.includes(k) && k !== y.sonIs && !(O.s.sefer?.isYasak ?? []).includes(k)); y.is = y.zorla && ISLER[y.zorla]?.uygun(O) ? y.zorla : L.length ? O.r.sec(L) : null; y.zorla = null;
}
/** Davetsiz misafirin yatağı yok: hava kilidine götürülür, geldiği yere döner. */
const KAPI = O => ({ no: 13, p: [6.4, 0, -2], dur: O.h.v.istasyonlar.hava_kilidi.dur }); export const kapsulu = (O, y) => y.yabanci ? KAPI(O) : O.h.kapsuller[y.no - 1];
export function uyandir(O, y, kim, i) { if (y.hal === 'panik') return; suc(O, kim ?? 'sen', 'uyandirdi', { i }); y.panik = 0; y.is = null; for (const o of O.s.oy) if (o.kilavuz === y.no) o.kilavuz = null; gec(O, y, 'panik'); O.de('yolcu_uyandi', { no: y.no, p: y.p, kim: kim ?? 'sen' }); }
/** Gürültü: p noktasında, şiddet 0..1 */
export function gurultu(O, p, siddet, uzak = 5, kim = 'sen', i = O.aktor ?? null) { for (const y of O.s.yolcu) { if (y.hal === 'uyur' || y.hal === 'panik' || y.hal === 'yat') continue; const u = uz2(p, y.p); if (u < uzak) { y.uyan += siddet * (huy(O, y).uyan ?? 1) * (1 - u / uzak * .6); y.uyanKim = kim; y.uyanI = i; } } }

export function yolcuAdim(O, dt) {
  const s = O.s, D = O.d.yolcu, uc = yercekimsiz(O);
  for (const y of s.yolcu) {
    if (y.hal === 'uyur') continue; const HY = huy(O, y), yh = D.yuru * (HY.hiz ?? 1); y.t += dt; y.hiz = 0; y.uc = uc;
    const hy = uc && y.hal !== 'yat' && y.hal !== 'kalk' ? .75 + Math.sin(s.t * .9 + y.no) * .2 : 0; if (y.tasi) { const e = O.esya(y.tasi); if (!e || e.el || e.kemer) { y.tasi = null; if (e) e.yolcu = null; } else { e.p[0] = y.p[0] + Math.sin(y.yaw) * .35; e.p[1] = y.p[1] + .95; e.p[2] = y.p[2] + Math.cos(y.yaw) * .35; } } if (y.hal !== 'yat' && y.hal !== 'kalk') y.p[1] += (hy - y.p[1]) * Math.min(1, dt * (uc ? 1 : 5));
    // uyanma ölçeri
    if (y.hal !== 'panik' && y.hal !== 'yat') {
      for (const o of s.oy) if (o.yer === 'ic' && o.kosuyor && uz2(o.p, y.p) < D.kosUzak) { y.uyan += (o.kilavuz === y.no ? D.yonKos : D.kosUyan) * dt; y.uyanKim = 'sen'; y.uyanI = o.i; if (!y.sus) { y.sus = 6; O.de('sus', { no: y.no, i: o.i }); } }
      y.sus = Math.max(0, (y.sus ?? 0) - dt); if (s.kilit || s.yangin.some(f => uz2(f.p, y.p) < 6)) y.uyan += D.alarm * dt; y.uyan = Math.max(0, y.uyan - D.sakinles * dt);
      if (y.uyan >= 1) { uyandir(O, y, y.uyanKim, y.uyanI); continue; }
    }
    switch (y.hal) {
      case 'kalk': { const k = kapsulu(O, y), a = kis((y.t - 1.4) / (D.kalk - 1.4), 0, 1); y.p[0] = k.p[0] + (k.dur[0] - k.p[0]) * a; y.p[1] = k.p[1] * (1 - a); y.p[2] = k.p[2]; y.yaw = k.p[0] > 0 ? -Math.PI / 2 : Math.PI / 2; if (y.t > D.kalk) { isSec(O, y); gec(O, y, 'yuru'); } break; }
      case 'yuru': { if (!y.is) { isSec(O, y); if (!y.is) { y.t = 0; gec(O, y, 'bekle'); break; } } if (yuru(O, y, isYeri(O, y), uc ? D.yuzHiz : yh, dt, O.h.izInsan, .3)) gec(O, y, 'is'); break; }
      case 'is': { const tanim = ISLER[y.is]; const b = isBak(O, y); don(y, b, dt); { const dx = b[0] - y.p[0], dz = b[2] - y.p[2], u = Math.hypot(dx, dz), a = Math.min(1, dt * 3) * Math.max(0, u - .64) / (u || 1); y.p[0] += dx * a; y.p[2] += dz * a; } if (y.t > D.isSure) { const i = y.is; if (tanim.uygun(O) || i === 'dok') tanim.yap(O, y); y.sonIs = i; y.is = null; y.isSay = (y.isSay ?? 0) + 1; gec(O, y, 'bekle'); } break; }
      case 'bekle': if ((y.isSay ?? 0) >= (HY.isEnCok ?? D.isEnCok) && !y.el && !y.yabanci) break; /* yoruldu: olduğu yerde horlar */ if (s.baski >= D.baskiSinir && y.t < 45 && !y.el) break; if (y.t > (y.el ? 1.5 : D.bekle)) { isSec(O, y); if (y.is) gec(O, y, 'yuru'); else y.t = 0; } break;
      case 'yonlen': {
        const o = s.oy.find(o => o.kilavuz === y.no); if (!o) { gec(O, y, 'bekle'); break; }
        const kp = kapsulu(O, y); if (uz2(y.p, kp.dur) < 1.15 || uz2(o.p, kp.dur) < 1.0) { o.kilavuz = null; gec(O, y, 'yat'); y.bas = [...y.p]; break; }
        const q = [o.p[0] + Math.sin(o.govde) * .64, 0, o.p[2] + Math.cos(o.govde) * .64], dx = q[0] - y.p[0], dz = q[2] - y.p[2], m = Math.hypot(dx, dz), ad = 2.2 * dt; if (m > .03) { const a = Math.min(1, ad / m); y.p[0] += dx * a; y.p[2] += dz * a; y.hiz = Math.min(1.3, m * 6); } y.yaw += Math.atan2(Math.sin(o.govde - y.yaw), Math.cos(o.govde - y.yaw)) * Math.min(1, dt * 5);
        O.duvardan(y.p, .3); break;
      }
      case 'panik': {
        if (!y.is) { const L = ['pano', 'motor_kol', 'hava_kilidi', 'reaktor', 'ahir_kapi'].filter(k => ISLER[k].uygun(O) && k !== y.sonIs); L.sort((a, b) => uz2(O.h.v.istasyonlar[a]?.dur ?? O.h.panoDur(1), y.p) - uz2(O.h.v.istasyonlar[b]?.dur ?? O.h.panoDur(1), y.p)); y.is = L[0] ?? null; y.isT = 0; }
        if (y.is && yuru(O, y, isYeri(O, y), D.panikHiz * (uc ? .5 : 1), dt, O.h.izInsan, .35)) { y.isT += dt; don(y, isBak(O, y), dt, 12); if (y.isT > 1.2) { ISLER[y.is].yap(O, y); y.sonIs = y.is; y.is = null; y.panik++; } }
        if (y.t > D.panikSure || y.panik >= 2) { y.uyan = 0; y.is = null; gec(O, y, 'bekle'); y.t = -9; O.de('yolcu_bayildi', { no: y.no, p: y.p }); } break;
      }
      case 'yat': { const k = kapsulu(O, y), a = kis(y.t / D.yat, 0, 1), b = y.bas ?? y.p; y.p[0] = b[0] + (k.p[0] - b[0]) * a; y.p[2] = b[2] + (k.p[2] - b[2]) * a; y.p[1] = k.p[1] * a; y.yaw = k.p[0] > 0 ? -Math.PI / 2 : Math.PI / 2; if (y.t > D.yat) { y.uyan = 0; y.isSay = 0; y.el = null; y.p = [...k.p]; if (y.yabanci) y.gitti = true; gec(O, y, 'uyur'); s.yatirilan++; O.de('yolcu_yatti', { no: y.no }); } break; }
    }
  }
}
export function yonlendir(O, o, y) { if (!['yuru', 'is', 'bekle', 'yonlen'].includes(y.hal)) return false; o.kilavuz = y.no; y.is = null; gec(O, y, 'yonlen'); O.de('yonlendir', { no: y.no }); return true; }
