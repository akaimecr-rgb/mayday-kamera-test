// Çekiliş: her sefer başında tohumdan inek + 1-2 hayvan, 1 gemi kusuru, olay kartları, 4-5 yolcu huyu. Rota `rota.js`te. Aynı tohum = aynı sefer.
import { Rasgele } from './rasgele.js';
import { SONLAR } from './inis.js';

/** Günün seferi: UTC gününden tohum; herkese aynı. */
export const gunTohumu = (t = Date.now()) => { const d = new Date(t); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
const sec = (r, L, n) => { const k = [...L], y = []; while (y.length < n && k.length) y.push(...k.splice(Math.floor(r.bir() * k.length), 1)); return y; };

/**
 * @param V {deste, olay}  @returns {hayvan, kusur, olay: [ad...] (sırayla oynanır, zorlar sonda), huy: {yolcuNo: huy}}
 */
export function cekilis(tohum, V) {
  const D = V.deste, r = new Rasgele((tohum >>> 0) * 2654435761 % 4294967296 + 17); for (let i = 0; i < 4; i++) r.bir();
  const hayvan = ['inek', ...sec(r, D.yanHayvan, D.yanSay[0] + Math.floor(r.bir() * (D.yanSay[1] - D.yanSay[0] + 1)))], kusur = r.sec(Object.keys(D.kusur)), K = Object.keys(V.olay).filter(k => !V.olay[k].gerek || hayvan.includes(V.olay[k].gerek)), olay = [...sec(r, K.filter(k => !V.olay[k].zor), 4), ...sec(r, K, 99)].filter((k, i, L) => L.indexOf(k) === i);
  const huy = {}, H = sec(r, Object.keys(D.huy), D.huySay[0] + Math.floor(r.bir() * (D.huySay[1] - D.huySay[0] + 1))), no = sec(r, Array.from({ length: 12 }, (_, i) => i + 1), H.length); H.forEach((h, i) => { huy[no[i]] = h; });
  // rıhtım: bu sefer yüklenebilecekler (tohumla değişir)
  const rh = ['inek', ...sec(r, D.yanHayvan, 3)], ry = [5, 6, 7, 8, 9, 10, 11, 12], HK = sec(r, Object.keys(D.huy), 7); ry.forEach((n, i) => { if (HK[i]) huy[n] = HK[i]; else delete huy[n]; }); for (const n of [1, 2, 3, 4]) delete huy[n]; const rihtim = { hayvan: rh, yolcu: ry.map(n => ({ no: n, huy: huy[n] ?? null })), mal: ['yakit', 'yakit', 'yiyecek', 'yiyecek', 'tohum', ...(r.bir() < .5 ? ['parca'] : ['tohum'])] };
  return { hayvan, kusur, olay, huy, rihtim };
}
/** Seyir defterindeki toplam kart sayısı. */
export const kartlar = V => ({ durak: Object.keys(V.rota.durak), gelisim: Object.keys(V.gelisim.liste), son: SONLAR, hayvan: V.deste.hayvan, kusur: Object.keys(V.deste.kusur), huy: Object.keys(V.deste.huy), olay: Object.keys(V.olay) });
