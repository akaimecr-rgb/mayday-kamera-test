// Durum kodlama: anlık görüntü (yuvarlanmış düz veri) → ikili fark. Fark, misafirin aldığını bildirdiği görüntüye göre yazılır (kayıp paket zinciri bozmaz).
import { SOZLUK } from './sozluk.js';
import { EVA_GIZLI } from '../cekirdek/eva/index.js';
const SIRA = new Map(SOZLUK.map((s, i) => [s, i])), TE = new TextEncoder(), TD = new TextDecoder();
const BOS = 0, HAYIR = 1, EVET = 2, TAM = 3, KESIR = 4, SOZ = 5, YAZI = 6, DIZI = 7, NESNE = 8, F_NESNE = 9, F_DIZI = 10, SIL = 11, KUCUK = 64;
export class Yazar {
  constructor(n = 4096) { this.b = new Uint8Array(n); this.i = 0; this.ic = 0; }
  yer(n) { if (this.i + n > this.b.length) { const y = new Uint8Array(Math.max(this.b.length * 2, this.i + n)); y.set(this.b); this.b = y; } }
  u8(x) { this.yer(1); this.b[this.i++] = x; }
  i16(x) { x = Math.max(-32768, Math.min(32767, Math.round(x))); this.yer(2); this.b[this.i++] = x & 255; this.b[this.i++] = (x >> 8) & 255; }
  v(x) { this.yer(9); while (x > 127) { this.b[this.i++] = x % 128 | 128; x = Math.floor(x / 128); } this.b[this.i++] = x; }
  z(x) { this.v(x < 0 ? -x * 2 - 1 : x * 2); }
  yazi(s) { const k = SIRA.get(s); if (k !== undefined) { this.v(k + 2); return; } this.ic++; const u = TE.encode(s); this.v(1); this.v(u.length); this.yer(u.length); this.b.set(u, this.i); this.i += u.length; }
  deger(x) {
    if (x === null || x === undefined) this.u8(BOS); else if (x === true) this.u8(EVET); else if (x === false) this.u8(HAYIR);
    else if (typeof x === 'number') { if (Number.isInteger(x)) { if (x >= 0 && x < 128) this.u8(KUCUK * 2 + x); else { this.u8(TAM); this.z(x); } } else { this.u8(KESIR); this.z(Math.round(x * 1000)); } }
    else if (typeof x === 'string') { this.u8(SOZ); this.yazi(x); } else if (Array.isArray(x)) { this.u8(DIZI); this.v(x.length); for (const y of x) this.deger(y); }
    else { this.u8(NESNE); for (const k in x) if (x[k] !== undefined) { this.yazi(k); this.deger(x[k]); } this.v(0); }
  }
  /** a → b farkını yazar; fark yoksa hiçbir şey yazmaz ve false döner. */
  fark(a, b) {
    if (a === b) return false; const A = Array.isArray(b);
    if (b && a && typeof b === 'object' && typeof a === 'object' && Array.isArray(a) === A) {
      const bas = this.i; let var_ = false; this.u8(A ? F_DIZI : F_NESNE);
      if (A) { this.v(b.length); var_ = a.length !== b.length; for (let i = 0; i < b.length; i++) { const g = this.i; this.v(i + 1); if (i < a.length ? this.fark(a[i], b[i]) : (this.deger(b[i]), true)) var_ = true; else this.i = g; } }
      else { for (const k in b) { if (b[k] === undefined) continue; const g = this.i, ic = this.ic; this.yazi(k); if (k in a && a[k] !== undefined ? this.fark(a[k], b[k]) : (this.deger(b[k]), true)) var_ = true; else { this.i = g; this.ic = ic; } } for (const k in a) if (a[k] !== undefined && b[k] === undefined) { this.yazi(k); this.u8(SIL); var_ = true; } }
      if (!var_) { this.i = bas; return false; } this.v(0); return true;
    }
    this.deger(b); return true;
  }
  al() { return this.b.slice(0, this.i); }
}
export class Okur {
  constructor(b) { this.b = b; this.i = 0; }
  u8() { if (this.i >= this.b.length) throw new Error('kisa'); return this.b[this.i++]; }
  i16() { const x = this.u8() | this.u8() << 8; return x > 32767 ? x - 65536 : x; }
  v() { let x = 0, k = 1, c; do { c = this.u8(); x += (c & 127) * k; k *= 128; } while (c & 128); return x; }
  z() { const x = this.v(); return x % 2 ? -(x + 1) / 2 : x / 2; }
  yazi(k = this.v()) { if (k === 1) { const n = this.v(); if (this.i + n > this.b.length) throw new Error('kisa'); const s = TD.decode(this.b.subarray(this.i, this.i + n)); this.i += n; return s; } return SOZLUK[k - 2]; }
  deger(e = this.u8()) {
    if (e >= KUCUK * 2) return e - KUCUK * 2;
    switch (e) { case BOS: return null; case EVET: return true; case HAYIR: return false; case TAM: return this.z(); case KESIR: return this.z() / 1000; case SOZ: return this.yazi();
      case DIZI: { const n = this.v(), L = []; for (let i = 0; i < n; i++) L.push(this.deger()); return L; }
      case NESNE: { const o = {}; for (let k; (k = this.v());) o[anahtar(this.yazi(k))] = this.deger(); return o; } } throw new Error('etiket ' + e);
  }
  /** Farkı a üstüne uygular; a'yı değiştirmez, değişmeyen dallar paylaşılır. */
  fark(a) {
    const e = this.u8(); if (e === F_DIZI) { const n = this.v(), L = (Array.isArray(a) ? a : []).slice(0, n); for (let k; (k = this.v());) L[k - 1] = this.fark(L[k - 1]); return L; }
    if (e === F_NESNE) { const o = { ...a }; for (let k; (k = this.v());) { const s = anahtar(this.yazi(k)); if (this.b[this.i] === SIL) { this.i++; delete o[s]; } else o[s] = this.fark(o[s]); } return o; } return this.deger(e);
  }
}
const anahtar = k => (k === '__proto__' ? '_' : k);

// ---- girdi ----
const BIT = ['kos', 'zipla', 'kullan', 'tut', 'firlat', 'kemer', 'bagir'], TAU = Math.PI * 2; export const KENAR = ['zipla', 'tut', 'firlat', 'kemer', 'bagir', 'tb'];
const sar = a => a - TAU * Math.round(a / TAU), q8 = x => Math.max(-127, Math.min(127, Math.round((x ?? 0) * 127)));
/** Girdiyi telde gideceği duyarlığa indirir: misafirin tahmini ile ev sahibi aynı sayıları kullansın. */
export function girdiNic(g) { const o = { yaw: Math.round(sar(g.yaw ?? 0) * 10000) / 10000, pitch: Math.round((g.pitch ?? 0) * 10000) / 10000, ileri: q8(g.ileri) / 127, yan: q8(g.yan) / 127, dikey: q8(g.dikey) / 127 }; for (const k of BIT) o[k] = !!g[k]; o.tb = g.tb | 0; if (o.firlat && !o.tb && g.guc < 1) o.guc = Math.round(Math.max(0, g.guc) * 20) / 20; if (g.goz) o.goz = g.goz.map(x => Math.round(Math.max(-160, Math.min(160, x)) * 200) / 200); return o; }
/** `tb` baytı 200 ve üstüyse komut değil, fırlatma gücüdür (0..20). */
export function girdiYaz(y, g) { if (g.guc != null && !g.tb) g = { ...g, tb: 200 + Math.round(g.guc * 20) }; y.i16(g.yaw * 10000); y.i16(g.pitch * 10000); for (const k of ['ileri', 'yan', 'dikey']) y.u8(q8(g[k]) & 255); let b = 0; BIT.forEach((k, i) => { if (g[k]) b |= 1 << i; }); if (g.tb) b |= 128; y.u8(b); if (g.tb) y.u8(g.tb); }
export function girdiOku(r) { const s = () => { const x = r.u8(); return (x > 127 ? x - 256 : x) / 127; }, o = { yaw: r.i16() / 10000, pitch: r.i16() / 10000, ileri: s(), yan: s(), dikey: s() }, b = r.u8(); BIT.forEach((k, i) => { o[k] = !!(b & 1 << i); }); o.tb = b & 128 ? r.u8() : 0; if (o.tb >= 200) { o.guc = (o.tb - 200) / 20; o.tb = 0; } return o; }
/** Nişan ışını: kameranın yeri + bakış yönü (yön açılardan çıkar). */
export function nisanEkle(g, goz) { if (goz && (goz[0] || goz[1] || goz[2])) { const c = Math.cos(g.pitch); g.goz = goz; g.bak = [-Math.sin(g.yaw) * c, Math.sin(g.pitch), -Math.cos(g.yaw) * c]; } return g; }

// ---- anlık görüntü ----
/** Yalnız ev sahibinin işine yarayan alanlar yollanmaz. */
const GIZLI = new Set([...EVA_GIZLI, 'yol', 'yolH', 'yolT', 'yolBitti', 'kacT', 'goz', 'bak', 'tutAday', 'verAday', 'nazik', 'basiliydi', 'kosIstek', 'inekT', 'carpY', 'sus', 'sur', 'kudurT', 'baski', 'baskiT', 'ipDe', 'cekB', 'bagirT', 'birak', 'kap', 'uyan', 'uyanKim', 'uyanI', 'kalkti', 'atan', 'dolgu', 'ye', 'canT', 'donus', 'itiyor', 'kusurT', 'bkural', 'baskiL', 'itH', 'havasizT', 'calId', 'onarK', 'sonIs', 'bipL', 'bipT', 'emT', 'tabB', 'tabT', 'doluT', 'sonEva', 'kayitNo']), BIRIM = { p: 500, yaw: 500, govde: 500, q: 200, v: 100, pitch: 200, can: 1, aclik: 10, itici: 1, isi: 50, ucT: 2, hava: 2, gecici: 10, sayac: 1000 };
function nic(x, k) {
  if (typeof x === 'number') { if (Number.isInteger(x)) return x; if (!isFinite(x)) return 0; const b = BIRIM[k] ?? 100; return Math.round(x * b) / b + 0; }
  if (Array.isArray(x)) return x.map(y => nic(y, k)); if (x && typeof x === 'object') { const o = {}; for (const a in x) if (!GIZLI.has(a) && x[a] !== undefined) o[a] = nic(x[a], a); return o; } return x ?? null;
}
const AYRI = new Set(['oy', 'yolcu', 'inek', 'esya']);
export function goruntu(O, tik) {
  const s = O.s, g = { tik, s: {}, oy: [], inek: nic(s.inek), yolcu: nic(s.yolcu), esya: {} }; for (const k in s) if (!AYRI.has(k) && !GIZLI.has(k) && s[k] !== undefined) g.s[k] = nic(s[k], k);
  for (const o of s.oy) { const { hedef, ...q } = o, y = nic(q); y.hedef = hedef && (o.kul || o.anlik && s.t - o.anlik.t < 1) ? { id: hedef.id, p: nic(hedef.p, 'p') } : null; g.oy.push(y); }
  for (const e of s.esya) { const x = { tur: e.tur, el: e.el ?? null, kemer: e.kemer ?? null, dolu: !!e.dolu }; if (e.dis) x.dis = true; if (e.kir) x.kir = true; if (!x.el && !x.kemer) { x.p = nic(e.p, 'p'); if (e.q) x.q = [e.q.x, e.q.y, e.q.z, e.q.w].map(v => Math.round(v * 200) / 200 + 0); } g.esya[e.id] = x; } return g;
}
export const klon = x => (Array.isArray(x) ? x.map(klon) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, klon(v)])) : x);
