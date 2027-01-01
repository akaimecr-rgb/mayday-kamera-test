// TEMPO: bela yönetmeni. Aynı anda tek acil iş; iş bitince nefes; aynı tür art arda gelmez; her etabın kendi baş belası, inek anı düzenli. Sayılar sefer.json `tempo`.
// Durum `O.tmp` (ağa gitmez). Durağan gemide (`s.sabit`: test, menü, video) kapalıdır.
import { yolcuKaldir, ayakta } from './yolcu.js';
import { inekAni, inekVar } from './inek.js';
import { gelBela } from './gelisim.js';
import { kartOyna } from './sefer.js';

const T = O => O.sefer.tempo;
/** Bu önemdeki iş "acil" sayılır (sorunlar() onem). Dümen uyarıları sayılmaz: dümencinin olağan işidir. */
export const ACIL = 75, acilMi = x => (x.ham ?? x.onem) >= ACIL && !/^(ucus|ucuyor|ayrilma)/.test(x.id);
export function tempoKur(O) { O.tmp = { nefes: 0, acil: 0, mesgul: 0, son: [], sonT: {}, sonB: 0, is: [], isT: {}, plan: [], kart: 0, inekT: null }; }
/** Olay → bela türü (yalnız bekleme sürelerini ve sırayı besler). */
const TUR = { yolcu_kalkti: () => 'yolcu', yabanci_bindi: () => 'yolcu', inek_kacti: () => 'inek', hayvan_disari: e => (e.tur === 'inek' ? 'inek' : 'hayvan'), kart: () => 'kart', bela: () => 'yenilik', isi_uyari: () => 'isi', firtina_uyari: () => 'uzay', goktasi_uyari: () => 'uzay', hayvan: e => (/caldi|basti|kapti|deli$|yatti|itiyor|sikisti|jokey$|rehine$|rodeo_kapi$|kovalamaca|kuyruk|pusu/.test(e.ne) ? 'hayvan' : null), fidan_susadi: () => 'bakim' };
export function tempoOlay(O, e) {
  const t = O.tmp; if (!t) return; if (e.tip === 'yaramaz') { t.is = [...t.is, e.ne].slice(-3); t.isT[e.ne] = O.s.t; return; } const k = TUR[e.tip]?.(e); if (!k) return;
  t.sonT[k] = O.s.t; t.sonB = O.s.t; if (k === 'inek') t.inekT = O.r.ara(...T(O).inekAra); if (t.son.at(-1) !== k) t.son = [...t.son, k].slice(-4); t.nefes = Math.max(t.nefes, T(O).ara);
}
/** Bu türden yeni bir bela şimdi gelebilir mi. */
export function izin(O, tur) {
  const s = O.s, t = O.tmp; if (s.sabit || !t) return true; if (s.evre !== 'yol' || s.oylama.kirilma || s.atilacak || s.evreT < 15) return false; if (t.nefes > 0 || t.acil > 0 && t.mesgul < T(O).ihmal) return false;
  if (s.t - (t.sonT[tur] ?? -999) < (T(O).bekle[tur] ?? 60) * (tur === 'yolcu' && O.kisiSay() < 2 ? 1.3 : 1)) return false; const L = t.son.slice(-2); return !(L.at(-1) === tur || L.includes(tur) && s.t - t.sonB < 90);
}
/** Yolcunun son yaptığı işler tekrar etmesin: başka yolcu da olsa. */
export const isTaze = (O, k) => { const t = O.tmp; if (!t || O.s.sabit) return true; const ad = { ahir_kapi: 'ahir', motor_kol: 'kol' }[k] ?? k; return !t.is.slice(-2).includes(ad) && O.s.t - (t.isT[ad] ?? -999) > (T(O).isBekle[k] ?? 150); };
/** sorunlar() her yarım saniyede bir bakılınca: kaç acil iş var, hangisi bağırır. Bağıran iş, çözülene ya da çok daha önemlisi çıkana dek değişmez. */
export function tempoBak(O, L) {
  const s = O.s, t = O.tmp, h = x => x.ham ?? x.onem, ust = L.filter(x => h(x) >= 82).sort((a, b) => h(b) - h(a)), e = ust.find(x => x.id === s.acil); s.acil = (e && h(ust[0]) < h(e) + 6 ? e : ust[0])?.id ?? null; if (t) t.acil = L.filter(acilMi).length;
}
/** Etabın belaları: kaç tane, yolun neresinde. Baş bela ortada (doruk), öncesi ve sonrası hafif. */
export function tempoPlan(O) {
  const s = O.s, t = O.tmp, b = s.bi, P = T(O), n = P.say[b] + (O.kisiSay() > 2 ? 1 : 0) - (O.kisiSay() < 2 && b ? 1 : 0), H = s.deste.hayvan.some(h => h !== 'inek'); let bas = P.bas[b]; if (bas === 'hayvan' && !H) bas = 'yolcu'; if (bas === 'inek' && !inekVar(O)) bas = 'kart'; s.etap.bas = bas;
  t.plan = Array.from({ length: n }, (_, i) => ({ g: .1 + .74 * (i + .5) / n, tur: i === Math.floor(n / 2) ? bas : null })); t.nefes = b ? O.r.ara(20, 35) : 0; t.ses = b && t.sesB !== b ? 9 : null; t.sesB = b;
}
/** Yükün ağırlığı kadar: çok ve huylu yolcu yolcu belası, hayvan hayvan belası getirir. */
function sec(O) {
  const s = O.s, Y = s.yolcu.filter(y => !y.gitti), w = { yolcu: Y.length * .06 + Y.filter(y => y.huy).length * .16, hayvan: s.g > .5 ? .9 * s.deste.hayvan.filter(h => h !== 'inek').length : 0, kart: 1, yenilik: .45 * Object.keys(s.gel).filter(k => O.V.gelisim.liste[k]?.bela).length, bakim: .5 }; let L = Object.keys(w).filter(k => w[k] > 0 && izin(O, k)); if (s.deste.hayvan.includes('kedi')) w.yolcu *= .8; const sira = [];
  while (L.length) { let r = O.r.bir() * L.reduce((a, k) => a + w[k], 0), k = L[0]; for (const q of L) if ((r -= w[q]) <= 0) { k = q; break; } sira.push(k); L = L.filter(q => q !== k); } return sira;
}
/** Belayı başlatır. Dönen: oldu mu. */
export function belaYap(O, tur) {
  const s = O.s, t = O.tmp; switch (tur) {
    case 'inek': return inekAni(O); case 'yolcu': return !!yolcuKaldir(O, 'ruya'); case 'yenilik': return gelBela(O);
    case 'hayvan': { const y = O.hy; if (!y || s.g < .5) return false; const H = Object.keys(y.bekle); if (!H.length) return false; t.h = (t.h ?? -1) + 1; for (let i = 0; i < H.length; i++) if (O.hm.hayvanSira?.(O, H[(t.h + i) % H.length])) return true; return false; }
    case 'kart': { const L = s.deste.olay; for (let i = 0; i < L.length; i++) { const ad = L[(t.kart + i) % L.length], K = O.V.olay[ad], y = K.olay.map(e => ({ uyan: 'yolcu', aclik: 'inek', kapi_kir: 'inek', goktasi: 'uzay', firtina: 'uzay', yakit: 'yakit', karart: 'salter' })[e[0]]).filter(Boolean); if (K.zor && s.bi < 2 || y.some(q => q === 'inek' || !izin(O, q)) || K.olay.some(e => e[0] === 'ariza' && (s.sis[e[1]] ?? s.mak[e[1]])?.bozuk)) continue; if (kartOyna(O, ad)) { t.kart = (t.kart + i + 1) % L.length; return true; } } return false; }
    case 'bakim': if (s.fidan.hal === 'askida' && s.fidan.su > 30) { s.fidan.su = 24; O.de('fidan_susadi', {}); O.mesaj('ko_fidan'); return true; } return false;
  } return false;
}
export function tempoAdim(O, dt) {
  const s = O.s, t = O.tmp, P = T(O); if (!t || s.sabit) return; if (!['yol', 'durak'].includes(s.evre)) { t.nefes = 0; return; } if (t.inekT != null) t.inekT -= dt;
  if (t.acil > 0) t.mesgul += dt; else { if (t.mesgul > 3) t.nefes = Math.max(t.nefes, O.r.ara(...P.nefes)); t.mesgul = 0; t.nefes = Math.max(0, t.nefes - dt); }
  if (s.evre !== 'yol' || !s.ucus) return; if (t.ses != null && (t.ses -= dt) <= 0) { t.ses = null; O.de('bas_bela', { k: s.etap.bas }); O.mesaj('bb_' + s.etap.bas); }
  if (!s.bi) { if (!t.ilk && s.evreT > P.ilk[0] && s.bt > P.ilk[1]) { t.ilk = 1; belaYap(O, 'inek'); } return; } /* ilk etap yalnız ineğin */
  if ((t.bakT = (t.bakT ?? 0) - dt) > 0) return; t.bakT = 1; if (t.inekT != null && t.inekT <= 0 && izin(O, 'inek')) { if (belaYap(O, 'inek')) return; t.inekT = 40; }
  const g = 1 - s.ucus.kalan / s.etap.uzak, q = t.plan[0]; if (q && g > .94) { t.plan = []; return; }
  const bos = s.motor.yan && s.t - (s.canliT ?? 0) > P.sakin[Math.min(3, O.kisiSay() - 1)]; if (!(q && g >= q.g) && !bos) return;
  if (q?.tur && g >= q.g && izin(O, q.tur) && belaYap(O, q.tur)) { t.plan.shift(); return; } for (const k of sec(O)) if (belaYap(O, k)) { if (q && g >= q.g) { if (q.tur) q.tur = null; else t.plan.shift(); } return; }
}
export { ayakta };
