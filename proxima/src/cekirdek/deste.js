// Çekiliş: her sefer başında tohumdan 2 hayvan, 4 bölge, 1 gemi kusuru, 10-12 olay, 4-5 yolcu huyu. Aynı tohum = aynı sefer.
import { Rasgele } from './rasgele.js';

/** Günün seferi: UTC gününden tohum; herkese aynı. */
export const gunTohumu = (t = Date.now()) => { const d = new Date(t); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
const sec = (r, L, n) => { const k = [...L], y = []; while (y.length < n && k.length) y.push(...k.splice(Math.floor(r.bir() * k.length), 1)); return y; };

/**
 * @param V {deste, bolge, olay}  @returns {hayvan, bolge, kusur, olay: [bölge başına [ad...]], huy: {yolcuNo: huy}}
 * Uyumsuzlar elenir: bölgenin yasakladığı olaylar, hayvanı bu seferde olmayan olaylar, aynı olay iki kez.
 */
export function cekilis(tohum, V) {
  const D = V.deste, r = new Rasgele((tohum >>> 0) * 2654435761 % 4294967296 + 17); for (let i = 0; i < 4; i++) r.bir();
  const hayvan = sec(r, D.hayvan, D.hayvanSay), bolge = sec(r, Object.keys(V.bolge), D.bolgeSay), kusur = r.sec(Object.keys(D.kusur));
  const say = D.olaySay[0] + Math.floor(r.bir() * (D.olaySay[1] - D.olaySay[0] + 1)), olay = bolge.map(() => []), kul = new Set(); let sakin = 0;
  for (let i = 0; i < say; i++) { // bölgelere sırayla dağıtılır: her bölgeye 2-3 kart
    const b = i % bolge.length, L = Object.keys(V.olay).filter(k => { const o = V.olay[k]; return !kul.has(k) && !(V.bolge[bolge[b]].yasak ?? []).includes(k) && (!o.gerek || hayvan.includes(o.gerek)) && !(o.zor && b === 0) && !(o.sakin && sakin >= D.sakinEnCok); });
    const k = r.sec(L); if (!k) continue; kul.add(k); if (V.olay[k].sakin) sakin++; olay[b].push(k);
  }
  const huy = {}, H = sec(r, Object.keys(D.huy), D.huySay[0] + Math.floor(r.bir() * (D.huySay[1] - D.huySay[0] + 1))), no = sec(r, Array.from({ length: 12 }, (_, i) => i + 1), H.length); H.forEach((h, i) => { huy[no[i]] = h; });
  return { hayvan, bolge, kusur, olay, huy };
}
/** Seyir defterindeki toplam kart sayısı. */
export const kartlar = V => ({ bolge: Object.keys(V.bolge), hayvan: V.deste.hayvan, kusur: Object.keys(V.deste.kusur), huy: Object.keys(V.deste.huy), olay: Object.keys(V.olay) });
