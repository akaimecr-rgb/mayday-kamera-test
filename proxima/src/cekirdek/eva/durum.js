// s.eva'nın kuruluşu, başvurular (kim/ne tutuluyor), ganimet ve ortak yardımcılar.
import { art, boy, cik, kis, orta, uz, yuvar } from './vek.js';
import { dunya, enYakin, govde, noktaHiz, noktaYer, noktaYerel } from './cisim.js';

export const V = O => O.V.eva;
export const disarida = O => O.s.oy.filter(o => o.yer === 'dis' && !(o.olu > 0));
/** Durak olmadan da (uçuşta tamir) çalışan boş durum. */
export function evaDurum(O) { const s = O.s; if (!s.eva || !s.eva.cis) s.eva = { t: 0, id: null, of: 0, cis: [], gan: [], ip: [], kem: [], top: {}, al: {}, kurtar: [], mak: null, isik: null, sure: 1e6, dr: {}, no: 0 }; s.disHayvan ??= []; return s.eva; }
export const hayvanlar = O => O.s.disHayvan ?? [];
export const ganimetler = O => O.s.eva.gan;
export const makara = O => { const g = O.h.v.dis.giris; return [g[0] - .2, g[1] + 1.9, g[2]]; };

// ---- ganimet ---- {id, ne, m, b: büyük, c: gövde kimliği, q: yerel yer, p,v,t0,a: serbest (balistik), kir: kırılma hızı, sure: sökme süresi}
export function ganYer(O, n) { if (n.c != null) { const g = govde(O, n.c); if (g) return noktaYer(g, n.q); } const t = O.s.eva.t - n.t0, a = n.a; return [0, 1, 2].map(i => n.p[i] + n.v[i] * t + (a ? a[i] * t * t / 2 : 0)); }
export function ganHiz(O, n) { if (n.c != null) { const g = govde(O, n.c); return g ? noktaHiz(g, noktaYer(g, n.q)) : [0, 0, 0]; } const t = O.s.eva.t - n.t0; return n.a ? n.v.map((x, i) => x + n.a[i] * t) : [...n.v]; }
/** Serbest bırakır: bundan sonra yalnız başlangıç yeri ve hızıyla yaşar. */
export function ganSal(O, n, p, v) { n.p = yuvar(p); n.v = yuvar(v); n.t0 = O.s.eva.t; n.c = null; n.q = null; n.a = O._evaIvme?.(p) ?? null; }
export function ganEkle(O, ne, x) { const E = O.s.eva, n = { id: ++E.no, ne, m: 1, b: false, c: null, q: null, p: null, v: null, t0: E.t, ...x }; E.gan.push(n); return n; }
export const ganKutle = (O, n) => (n.kg ?? V(O).kutle[n.b ? 'buyuk' : 'kucuk']);
export const torbaSay = o => Object.values(o.torba ?? {}).reduce((a, b) => a + b, 0);

// ---- başvurular ---- {t: 'oy', i} {t: 'hay', id} {t: 'gan', id} {t: 'cis', id, q} {t: 'gemi', q} {t: 'mak'}
export const ayni = (a, b) => a && b && a.t === b.t && (a.t === 'oy' ? a.i === b.i : a.t === 'mak' || a.id === b.id);
/** Başvurunun yeri, hızı (oynar olanlarda aynı dizi) ve 1/kütlesi. Yoksa null. */
export function coz(O, r) {
  if (!r) return null; const K = V(O).kutle;
  switch (r.t) {
    case 'oy': { const o = O.s.oy[r.i]; if (!o || o.yer !== 'dis') return null; return { p: orta(o), v: o.v, w: 1 / (K.oyuncu + 8 * torbaSay(o)), o }; }
    case 'hay': { const h = hayvanlar(O).find(x => x.id === r.id); return h ? { p: [h.p[0], h.p[1], h.p[2]], v: h.v, w: 1 / (K[h.tur] ?? 30), h } : null; }
    case 'gan': { const n = O.s.eva.gan.find(x => x.id === r.id); if (!n) return null; const p = ganYer(O, n), v = ganHiz(O, n); return { p, v, w: n.c != null || n.sab ? 0 : 1 / ganKutle(O, n), n }; }
    case 'cis': { const g = govde(O, r.id); if (!g) return null; const p = noktaYer(g, r.q); return { p, v: noktaHiz(g, p), w: 0, g }; }
    case 'gemi': return { p: [...r.q], v: [0, 0, 0], w: 0 };
    case 'mak': return { p: makara(O), v: [0, 0, 0], w: 0 };
  } return null;
}
/** Yüzey noktasından başvuru. */
export const yuzeyRef = (g, p) => (g ? { t: 'cis', id: g.c.id, q: yuvar(noktaYerel(g, p), 100) } : { t: 'gemi', q: yuvar(p, 100) });
/** Yakındaki tutamak (gövdelerde c.tut, gemide her yer tutamaklı sayılır). */
export function tutamak(O, e) { if (!e?.g) return { saglam: true }; const q = noktaYerel(e.g, e.p); for (const [i, t] of (e.g.c.tut ?? []).entries()) if (uz(t, q) < 1) return { saglam: !t[3], gevsek: !!t[3], i }; return { saglam: false }; }

/** Eli bir şeye bağlar. el: 'tutu' (E basılı) | 'sag' (tıkla tut/bırak). */
export function tut(O, o, r, el = 'tutu') { const b = coz(O, r); if (!b) return false; o[el] = { ...r, g: 1, L: Math.round(Math.max(V(O).el.boy, uz(orta(o), b.p)) * 100) / 100 }; if (b.g || r.t === 'gemi') { const e = enYakin(O, b.p, .3); o[el].kay = !tutamak(O, e).saglam; } return true; }
export const birakEl = (o, el) => { o[el] = null; };
export const tutan = (O, r) => O.s.oy.filter(o => ayni(o.tutu, r) || ayni(o.sag, r));
export const iplerNe = (O, r) => O.s.eva.ip.filter(x => ayni(x.a, r) || ayni(x.b, r));

/** Sabit bir yere (gemi, enkaz, makara) el ya da ip zinciriyle bağlı olanlar. */
export function bagliKume(O) {
  const E = O.s.eva, ad = r => (r.t === 'oy' ? 'o' + r.i : r.t === 'hay' ? 'h' + r.id : r.t === 'gan' ? 'g' + r.id : 'S'), K = new Map(), bag = (a, b) => { (K.get(a) ?? K.set(a, []).get(a)).push(b); (K.get(b) ?? K.set(b, []).get(b)).push(a); };
  for (const o of O.s.oy) if (o.yer === 'dis') for (const k of ['tutu', 'sag']) if (o[k]) bag('o' + o.i, ad(o[k])); for (const o of O.s.oy) if (o.bin && o.yer === 'dis') bag('o' + o.i, 'h' + o.bin);
  for (const x of E.ip) if (!x.kop) bag(ad(x.a), ad(x.b)); for (const n of E.gan) if ((n.c != null || n.sab) && K.has('g' + n.id)) bag('g' + n.id, 'S'); const G = new Set(['S']), L = ['S']; while (L.length) for (const y of K.get(L.pop()) ?? []) if (!G.has(y)) { G.add(y); L.push(y); } return G;
}
/** Sert savurma: ellerini gevşetir, iticiyi kısa süre tıkar. */
export function firlat(O, o, v, neden = 'savruldu', sers = .9) { if (o.yer !== 'dis' || o.olu > 0) return; for (let i = 0; i < 3; i++) o.v[i] += v[i]; const h = boy(v); o.itT = Math.max(o.itT ?? 0, Math.min(V(O).itici.tikan, h * .4)); for (const k of ['tutu', 'sag']) if (o[k]) { o[k].g -= h * .11; if (o[k].g <= 0) kaydir(O, o, k); } O.de('eva_firladi', { i: o.i, neden, hiz: h, p: orta(o) }); if (sers > 0) { O.sersemlet(o, sers, 'savruldu'); if (h > 4) sac(O, o); } }
export function kaydir(O, o, el) { const r = o[el]; if (!r) return; o[el] = null; o.tutB = V(O).el.birak; O.de('kaydi_el', { i: o.i, kim: r.t === 'oy' ? r.i : null, t: r.t, p: orta(o) }); }
/** Torbadan bir şey saçılır. */
export function sac(O, o, n = 1) { for (const k of Object.keys(o.torba ?? {})) { if (n <= 0) return; if (!(o.torba[k] > 0)) continue; o.torba[k]--; if (!o.torba[k]) delete o.torba[k]; n--; const g = ganEkle(O, k, {}); ganSal(O, g, art(orta(o), [0, .3, 0]), o.v.map(x => x * .5 + O.r.ara(-1, 1))); O.de('eva_sacildi', { i: o.i, ne: k, p: orta(o) }); } }
/** Ganimet gemiye girdi. */
export function getir(O, ne, m, i) { const E = O.s.eva; E.al[ne] = (E.al[ne] ?? 0) + m; if (!['sapan', 'pil', 'hurda'].includes(ne)) O.ganimet?.(ne, m, i); O.de('eva_getirdi', { ne, m, i, al: E.al[ne], top: E.top[ne] ?? 0 }); }
export const yerelden = dunya, sikis = kis, fark = cik;
