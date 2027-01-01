// Bir oyuncu ötekini nasıl duyar: uzaklık, duvar, telsiz. Saf hesap; sesi konusma.js uygular.
import { isin, kis } from '../cekirdek/geo.js';
export const TAM_MESAFE = 2, SESSIZ_MESAFE = 14;
/** @returns {guc 0..1, bogukluk 0..1, telsiz} */
export function duyma(O, ben, o) {
  const yok = { guc: 0, bogukluk: 0, telsiz: false }; if (!ben || !o || o.yer === 'yok' || ben.yer === 'yok' || o.olu > 0) return yok; if (ben.yer === 'dis' || o.yer !== ben.yer) { const T = O.M?.eva.evaTelsiz?.(O, O.s.oy.indexOf(ben), O.s.oy.indexOf(o)); return { guc: .75 * (T?.ses ?? 1), bogukluk: 0, telsiz: true }; } // uzaklaşanın telsizi kısılır
  const a = [ben.p[0], ben.p[1] + 1.1, ben.p[2]], b = [o.p[0], o.p[1] + 1.1, o.p[2]], d = b.map((x, i) => x - a[i]), u = Math.hypot(...d); if (u >= SESSIZ_MESAFE) return yok;
  let g = u <= TAM_MESAFE ? 1 : ((SESSIZ_MESAFE - u) / (SESSIZ_MESAFE - TAM_MESAFE)) ** 1.5, k = 0; if (u > .5 && ben.yer === 'ic') { const y = d.map(x => x / u), D = (O.h.duvarKutu ??= O.h.kutular.filter(k => k.ad === 'duvar')); if (isin(a, y, D, u) < u) k = .75; else for (const q of O.h.kapilar) if ((O.s.kapi[q.id] ?? 1) < .4 && (a[2] - q.z) * (b[2] - q.z) < 0) k = 1; }
  return { guc: kis(g * (1 - k * .45), 0, 1), bogukluk: k, telsiz: false };
}
