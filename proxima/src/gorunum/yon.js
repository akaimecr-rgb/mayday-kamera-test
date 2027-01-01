// Hedef işaretinin yolu: hedef doğrudan görünmüyorsa yoldaki sıradaki geçit (kapı, köşe, gövdenin kenarı) ve yol boyu uzaklık.
import { isin, uz2, uz3 } from '../cekirdek/geo.js';
const KILIT = [4.35, 0, -2];
export class Yon {
  constructor() { this.t = 0; this.h = null; this.s = null; }
  /** Oyuncunun gözünden nokta görünüyor mu (pay: hedefin üstünde durduğu duvar sayılmasın). */
  gorur(K, e, p, pay = .4) { const d = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], u = Math.hypot(...d); return u < pay + .05 || isin(e, d.map(x => x / u), K, u - pay, .02) >= u - pay - .001; }
  /** Dönen: {p: işaretin yeri, u: yol boyu uzaklık, ara: ara geçit mi}. */
  hesap(O, o, p, dt) {
    this.t -= dt; const yeni = !this.h || uz3(this.h, p) > .7 || this.yer !== o.yer; if (!yeni && this.t > 0) { if (!this.s.ara) { this.s.p = p; this.s.u = uz3(o.p, p); } return this.s; }
    this.t = .22; this.h = [...p]; this.yer = o.yer; return this.s = this.bul(O, o, p);
  }
  bul(O, o, p) {
    const e = [o.p[0], o.p[1] + 1.2, o.p[2]], duz = { p, u: uz3(o.p, p), ara: false }; if (o.yer === 'dis') return this.disari(O, o, p, e, duz); if (o.yer !== 'ic' && o.yer !== 'ist') return duz; const ist = o.yer === 'ist', K = ist ? O.h.istKutular : O.h.kutular, iz = ist ? O.h.istIz : O.h.izInsan; duz.u = uz2(o.p, p);
    const b = o.p[0] > 5 && !ist, h = p[0] > 5 && !ist; /* hava kilidi odası ızgaranın dışında: oraya tek kapıdan girilir */ if (b && h || this.gorur(K, e, p) && b === h) return duz; if (!iz) return duz;
    let L = b ? [KILIT, ...iz.yol(KILIT, p)] : h ? [...iz.yol(o.p, KILIT), [5.6, 0, -2]] : iz.yol(o.p, p); if (!L?.length) return duz; L = [...L, [p[0], 0, p[2]]];
    let u = uz2(o.p, L[0]), son = null, bitti = false, a = [o.p[0], 0, o.p[2]]; for (let i = 0; i < L.length; i++) { const q = L[i], m = uz2(a, q); if (i) u += m; if (!bitti) for (let n = 1, N = Math.max(1, Math.ceil(m / .3)); n <= N; n++) { const k = n / N, w = [a[0] + (q[0] - a[0]) * k, o.p[1] + 1.15, a[2] + (q[2] - a[2]) * k]; if (this.gorur(K, e, w, .02)) son = w; else if (son) { bitti = true; break; } } a = q; }
    if (!son) son = [L[0][0], 1.15, L[0][2]]; if (uz2(son, p) < .7) return { ...duz, u }; if (uz2(son, o.p) < .9 && L.length > 1) { const q = L.find(q => uz2(q, o.p) > 1.1); if (q) son = [q[0], o.p[1] + 1.15, q[2]]; } return { p: son, u, ara: true };
  }
  /** Dışarıda gövde araya girerse kutuların köşelerinden dolanır. */
  disari(O, o, p, e, duz) {
    const K = O.h.v.dis.kutular, G = this.ag ??= (() => { const N = []; for (const k of K) for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const q = [k.c[0] + x * (k.h[0] + 1.1), k.c[1] + y * (k.h[1] + 1.1), k.c[2] + z * (k.h[2] + 1.1)]; if (!K.some(b => b.c.every((c, i) => Math.abs(q[i] - c) < b.h[i] + .5))) N.push(q); } return { N, E: N.map((a, i) => N.map((b, j) => (i !== j && this.gorur(K, a, b, .02) ? uz3(a, b) : 1e9))) }; })();
    e = [o.p[0], o.p[1] + .8, o.p[2]]; if (this.gorur(K, e, p, 1.2)) return duz; const n = G.N.length, D = G.N.map(q => (this.gorur(K, e, q, .02) ? uz3(e, q) : 1e9)), on = Array(n).fill(-1), b = Array(n).fill(false); let en = -1, eu = 1e9; for (;;) { let i = -1; for (let j = 0; j < n; j++) if (!b[j] && D[j] < (i < 0 ? 1e8 : D[i])) i = j; if (i < 0) break; b[i] = true; if (this.gorur(K, G.N[i], p, 1.2)) { const u = D[i] + uz3(G.N[i], p); if (u < eu) { eu = u; en = i; } } for (let j = 0; j < n; j++) if (D[i] + G.E[i][j] < D[j]) { D[j] = D[i] + G.E[i][j]; on[j] = i; } }
    if (en < 0) return duz; while (on[en] >= 0) en = on[en]; return { p: G.N[en], u: eu, ara: true };
  }
}
