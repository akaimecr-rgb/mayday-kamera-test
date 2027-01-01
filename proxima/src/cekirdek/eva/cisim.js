// Dışarıdaki gövdeler (enkaz, kaya, konteyner): yeri zamanın işlevidir, ağa yük olmaz. Gemi kutuları da buradan çarpışır.
import { art, bir, boy, cap, cik, donme, dv, dvT, ic, kis } from './vek.js';

/** Durak ekseni: köken kapının 12 m ötesi, +Z gemiden uzağa (dünyada +X), +X dünyada -Z. */
export const koken = O => { const g = O.h.v.dis.giris; return [g[0] + 12, g[1], g[2]]; };
export const yon = l => [l[2], l[1], -l[0]];
export const dunya = (O, l) => art(koken(O), yon(l));
export const yerele = (O, p) => { const d = cik(p, koken(O)); return [-d[2], d[1], d[0]]; };
const D0 = donme([0, 1, 0], Math.PI / 2); // yerel → dünya dönüşü
const carpM = (A, B) => { const R = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return R; };

/** Gövdelerin o anki yeri: {c, p, M, v, w}. Adımda bir kez hesaplanır, `O._ev` içinde saklanır. `p`, `v` dünya; c.p, c.e, c.v durak ekseninde. */
export function govdeler(O) {
  const E = O.s.eva, g = O._ev ??= {}; if (!E?.cis) return []; if (g.t === E.t && g.L0 === E.cis && g.n === E.cis.length && g.sur === E.sur) return g.L;
  g.t = E.t; g.L0 = E.cis; g.n = E.cis.length; g.sur = E.sur; const k = koken(O), of = E.of ?? 0;
  g.L = E.cis.map(c => { const t = E.t - (c.t0 ?? 0), cv = c.v ?? [0, 0, 0], sn = c.sal, l = [c.p[0] + cv[0] * t, c.p[1] + cv[1] * t, c.p[2] + cv[2] * t - of]; let vl = cv; if (sn) { const a = E.t * sn[3] + sn[4], s = Math.sin(a), q = Math.cos(a) * sn[3]; l[0] += sn[0] * s; l[1] += sn[1] * s; l[2] += sn[2] * s; vl = [cv[0] + sn[0] * q, cv[1] + sn[1] * q, cv[2] + sn[2] * q]; } const p = art(k, yon(l)), M = carpM(D0, donme(c.e ?? [0, 1, 0], (c.a ?? 0) + (c.w ?? 0) * t)); return { c, p, M, v: yon(vl), w: yon((c.e ?? [0, 1, 0]).map(x => x * (c.w ?? 0))) }; });
  return g.L;
}
export const govde = (O, id) => govdeler(O).find(g => g.c.id === id);
/** Gemi kutuları + hava kilidinin dışarı taşan kısmı (tutunacak yer olsun). */
const GK = new WeakMap(), gemiKutu = O => { const H = O.h.v.dis; let L = GK.get(H); if (!L) { const g = H.giris; L = [...H.kutular, { c: [g[0] - 2, g[1] + 1.05, g[2]], h: [1.7, 1.45, 1.5] }]; GK.set(H, L); } return L; };
/** Gövdeye bağlı yerel noktanın dünyadaki yeri ve hızı. */
export const noktaYer = (g, q) => art(g.p, dv(g.M, q));
export const noktaHiz = (g, p) => art(g.v, cap(g.w, cik(p, g.p)));
export const noktaYerel = (g, p) => dvT(g.M, cik(p, g.p));
/** Hareketi değişecek gövdenin bugünkü yerini sabitler (sıçrama olmasın), sonra yeni hız verilir. */
export function yenile(O, c, x) { const E = O.s.eva, t = E.t - (c.t0 ?? 0), v = c.v ?? [0, 0, 0]; c.p = c.p.map((a, i) => a + v[i] * t); c.a = ((c.a ?? 0) + (c.w ?? 0) * t) % (Math.PI * 2); c.t0 = E.t; Object.assign(c, x); E.sur = (E.sur ?? 0) + 1; }

/** Kutunun yerel noktasına en yakın yüzey: [uzaklık (içerideyse eksi), yerel nokta, yerel dik]. */
function kutuYuzey(l, h) {
  const q = l.map((x, i) => kis(x, -h[i], h[i])), d = cik(l, q), m = boy(d); if (m > 1e-9) return [m, q, bir(d)];
  let en = 9e9, k = 0; for (let i = 0; i < 3; i++) { const u = h[i] - Math.abs(l[i]); if (u < en) { en = u; k = i; } } const n = [0, 0, 0]; n[k] = l[k] < 0 ? -1 : 1; const y = [...l]; y[k] = n[k] * h[k]; return [-en, y, n];
}
/** Gövdenin parçaları: c.k = [{c,h}] varsa onlar, yoksa tek kutu (c.h) ya da küre (c.r). */
const parcalar = c => c.k ?? (c.h ? [{ c: [0, 0, 0], h: c.h }] : null);
const kaba = c => c.R ??= c.r ?? Math.max(...parcalar(c).map(k => boy(k.c.map((x, i) => Math.abs(x) + k.h[i]))));
/** p'ye en yakın yüzey: {u, p, n, g} (g yoksa gemi). enCok: bu uzaklıktan ötesi sayılmaz. */
export function enYakin(O, p, enCok = 2, gemi = true) {
  let en = null, eu = enCok;
  for (const g of govdeler(O)) {
    const c = g.c; if (c.hayal) continue; const d = cik(p, g.p), m = boy(d), R = kabaOf(c); if (m - R > eu) continue;
    if (c.r) { const u = m - c.r; if (u < eu) { eu = u; const n = bir(d); en = { u, n, p: art(g.p, n, c.r), g }; } continue; }
    const l = dvT(g.M, d); for (const k of parcalar(c)) { const [u, q, n] = kutuYuzey(cik(l, k.c), k.h); if (u < eu) { eu = u; en = { u, n: dv(g.M, n), p: art(g.p, dv(g.M, art(q, k.c))), g }; } }
  }
  if (gemi) for (const k of gemiKutu(O)) { const d = cik(p, k.c); if (Math.abs(d[0]) - k.h[0] > eu || Math.abs(d[1]) - k.h[1] > eu || Math.abs(d[2]) - k.h[2] > eu) continue; const [u, q, n] = kutuYuzey(d, k.h); if (u < eu) { eu = u; en = { u, n, p: art(q, k.c), g: null }; } }
  return en;
}
const KB = new WeakMap(), kabaOf = c => { let r = KB.get(c); if (r == null) { r = c.r ?? Math.max(...parcalar(c).map(k => boy(k.c.map((x, i) => Math.abs(x) + k.h[i])))); KB.set(c, r); } return r; }; void kaba;
/** Küreyi yüzeylerden dışarı iter, hızı düzeltir. Dönen: çarpma hızı (yoksa 0) ve yüzey. */
export function disla(O, p, v, r, sek = .25) {
  let hiz = 0, yz = null; for (let i = 0; i < 2; i++) { const e = enYakin(O, p, r); if (!e) break; const w = r - e.u; p[0] += e.n[0] * w; p[1] += e.n[1] * w; p[2] += e.n[2] * w; const yv = e.g ? noktaHiz(e.g, e.p) : [0, 0, 0], vn = (v[0] - yv[0]) * e.n[0] + (v[1] - yv[1]) * e.n[1] + (v[2] - yv[2]) * e.n[2]; if (vn < 0) { const k = -vn * (1 + sek); v[0] += e.n[0] * k; v[1] += e.n[1] * k; v[2] += e.n[2] * k; if (-vn > hiz) { hiz = -vn; yz = e; } } else yz ??= e; }
  return [hiz, yz];
}
function isinKutu(a, d, h, en) { let t0 = 0, t1 = en; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (Math.abs(a[i]) > h[i]) return en; continue; } let x = (-h[i] - a[i]) / d[i], y = (h[i] - a[i]) / d[i]; if (x > y) [x, y] = [y, x]; if (x > t0) t0 = x; if (y < t1) t1 = y; if (t0 > t1) return en; } return t0; }
/** Işın: ilk çarptığı yere uzaklık ve gövde. */
export function isin(O, a, d, enCok, gemi = true) {
  let en = enCok, kim = null;
  for (const g of govdeler(O)) { const c = g.c; if (c.hayal) continue; const w = cik(a, g.p), b = ic(w, d), R = kabaOf(c), f = ic(w, w) - R * R; if (f > 0 && (b > 0 || b * b < f)) continue; if (c.r) { const k = b * b - f, t = k < 0 ? -1 : -b - Math.sqrt(k); if (t >= 0 && t < en) { en = t; kim = g; } continue; } const l = dvT(g.M, w), e = dvT(g.M, d); for (const k of parcalar(c)) { const t = isinKutu(cik(l, k.c), e, k.h, en); if (t < en) { en = t; kim = g; } } }
  if (gemi) for (const k of gemiKutu(O)) { const t = isinKutu(cik(a, k.c), d, k.h, en); if (t < en) { en = t; kim = 'gemi'; } } return [en, kim];
}
