// MİSAFİR: girdi yollar, durum alır. Kendi kişisini beklemeden yürütür (tahmin + düzeltme), ötekileri ~100 ms geriden, ara değerle gösterir.
// `O` sıradan bir Oyun nesnesidir; görüntü katmanı farkı bilmez. Kurallar burada çalışmaz (O.tahmin).
import { oyuncuTahmin, } from '../cekirdek/oyun.js';
import { birakVektor, koyYeri } from '../cekirdek/oyuncu.js';
import { aciFark, kis } from '../cekirdek/geo.js';
import { girdiNic, girdiYaz, klon, nisanEkle, Okur, Yazar } from './kod.js';
import { PAKET, SAKLA } from './ev.js';
const DT = 1 / 60, KARISIK = new Set(['oy', 'yolcu', 'inek', 'esya']), uzak3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export class Misafir {
  constructor(O, ben, seans, yolla) {
    this.O = O; this.ben = ben; this.seans = seans; this.yolla = yolla; this.g = new Map(); this.son = null; this.seq = 0; this.bekleyen = []; this.hata = [0, 0, 0]; this.ofs = null; this.sapma = 0; this.gecikme = .1; this.olay = []; this.hazirOlay = []; this.uc = new Map(); this.duz = 0; this.duzSay = 0;
    O.tahmin = true; O.de = () => {}; O.sersemlet = () => {}; O.bitir = () => {}; O.s.esya = []; this.esyaM = new Map(); this.kay = {};
  }
  hazir() { return !!this.son; }
  olayAl(L, tik) { for (const e of L) if (e.i === this.ben || e.tip === 'kazandi' || e.tip === 'kaybetti') this.hazirOlay.push(e); else this.olay.push({ tik, e }); }
  al(veri, simdi) {
    const r = new Okur(veri); if (r.u8() !== PAKET.durum || r.u8() !== this.seans) return; const tik = r.v(), a = r.v(), ack = r.v(); if (this.g.has(tik)) return; const t = a ? this.g.get(a)?.s : {}; if (!t) return; const s = r.fark(t); this.g.set(tik, { tik, s, ack });
    const en = Math.max(...this.g.keys()); for (const k of this.g.keys()) if (k < en - (SAKLA + 10) * 3) this.g.delete(k);
    const d = tik * DT - simdi; if (this.ofs === null || Math.abs(d - this.ofs) > .6) this.ofs = d; else { this.sapma += (Math.abs(d - this.ofs) - this.sapma) * .06; this.ofs += (d - this.ofs) * .06; } this.gecikme = kis(.1 + (this.sapma - .012) * 2, .1, .25);
    if (!this.son || tik > this.son.tik) { this.son = this.g.get(tik); this.yeniDurum(simdi); }
  }
  yeniDurum() {
    const N = this.son.s, s = this.O.s; for (const k in N.s) s[k] = klon(N.s[k]); for (const k in s) if (!KARISIK.has(k) && !(k in N.s)) delete s[k]; s.kasten ??= []; this.O.h.ahirKapi.kapali = !s.kapi.ahir; this.uzlas();
  }
  /** Ev sahibinin bildiği yerden, henüz işlenmemiş girdileri yeniden yürüt; farkı yumuşat. */
  uzlas() {
    const N = this.son, O = this.O, b = N.s.oy[this.ben]; if (!b) return; const e = O.s.oy[this.ben], o = klon(b); this.bekleyen = this.bekleyen.filter(x => x.s > N.ack); if (this.elT && N.ack >= this.elT.s) this.elT = null;
    if (e) { o.inekT = e.inekT; o.hedef = e.hedef; o.tutAday = e.tutAday; o.verAday = e.verAday; o.yaw = e.yaw; o.pitch = e.pitch; o.goz = e.goz; o.bak = e.bak; } O.s.oy[this.ben] = o; this.elTahmini(o); O.tahminYer = N.s.oy.map((q, i) => (i === this.ben ? null : [...q.p])); this.hizlar = N.s.oy.map(q => q.v); for (const x of this.bekleyen) { this.otekiler(); oyuncuTahmin(O, o, x.g, DT, false); }
    if (e && this.kuruldu) { const d = uzak3(e.p, o.p); if (e.yer !== o.yer || d > 1.5 || e.beden !== o.beden) this.hata = [0, 0, 0]; else { for (let i = 0; i < 3; i++) this.hata[i] += e.p[i] - o.p[i]; if (Math.hypot(...this.hata) > 1.5) this.hata = [0, 0, 0]; if (this.once) for (let i = 0; i < 3; i++) this.once[i] += o.p[i] - e.p[i]; } if (!o.cek && !(o.sersem > 0) && !(o.olu > 0)) { this.duz += d; this.duzSay++; this.duzEn = Math.max(this.duzEn ?? 0, d); } } this.kuruldu = true;
  }
  /** Tahminde ötekiler son bilinen hızlarıyla ilerler; yoksa yan yana koşanlar birbirine takılır. */
  otekiler() { const T = this.O.tahminYer; if (T) for (let i = 0; i < T.length; i++) if (T[i]) { const v = this.hizlar[i]; T[i][0] += v[0] * DT; T[i][2] += v[2] * DT; } }
  elTahmini(o) { if (this.elT && !(o.sersem > 0) && !(o.olu > 0)) o.el = this.elT.id; }
  /** Yerel sabit adım (60 Hz). */
  tik(g0) {
    const O = this.O, o = O.s.oy[this.ben]; if (!o || !this.son) return; const g = girdiNic(g0); nisanEkle(g, g.goz ?? g0.goz); this.once = [...o.p]; this.seq++; this.bekleyen.push({ s: this.seq, g }); if (this.bekleyen.length > 120) this.bekleyen.shift();
    const el = o.el, aday = o.tutAday, ser = o.sersem > 0 || o.olu > 0; // al/bırak: sonucu beklemeden göster, ev sahibi karar verince ona uy
    if (!ser && g.tut && !el && aday && aday.tur !== 'tablet' && !o.kilavuz && !o.cek) this.elT = { id: aday.id, s: this.seq }; else if (!ser && el && (g.tut || g.firlat) && !(g.firlat && !g.tut && O.esya(el)?.tur === 'sondurucu')) { this.elT = { id: null, s: this.seq }; const { p, v } = birakVektor(o, g.firlat && !g.tut ? g.guc ?? 1 : 0, koyYeri(O, o)); if (!(g.tut && o.verAday != null)) this.uc.set(el, { p, v, s: this.seq, t: 0 }); }
    this.otekiler(); oyuncuTahmin(O, o, g, DT); this.elTahmini(o); const k = Math.exp(-DT * 9); for (let i = 0; i < 3; i++) this.hata[i] *= k;
    for (const u of this.uc.values()) { u.t += DT; if (!u.ofs) { u.v[1] -= 9.8 * O.s.g * DT; for (let i = 0; i < 3; i++) u.p[i] += u.v[i] * DT; if (u.p[1] < .1) { u.p[1] = .1; u.v = u.v.map(x => x * .3); } u.p[0] = kis(u.p[0], -4.8, 4.8); } else u.ofs = u.ofs.map(x => x * Math.exp(-DT * 9)); }
    if (this.seq % 2 === 0) this.girdiYolla();
  }
  girdiYolla(bos) { if (!this.son) return; const w = new Yazar(160), L = bos ? [] : this.bekleyen.slice(-9), z = this.O.s.oy[this.ben]?.goz ?? [0, 0, 0]; w.u8(PAKET.girdi); w.u8(this.seans); w.v(this.son.tik); w.v(this.seq); w.u8(L.length); for (let i = 0; i < 3; i++) w.i16(z[i] * 200); for (const x of L) girdiYaz(w, x.g); this.yolla(w.al(), false); }
  /** Her çizimden önce: ötekiler, hayvanlar, eşyalar ara değerle yerleşir. Zamanı gelen olaylar döner. */
  kare(simdi) {
    if (!this.son) return []; const O = this.O, s = O.s, rt = (simdi + this.ofs - this.gecikme) / DT, N = this.son; let A = null, B = null; for (const x of this.g.values()) { if (x.tik <= rt) { if (!A || x.tik > A.tik) A = x; } else if (!B || x.tik < B.tik) B = x; } A ??= B ?? N; B ??= A; const a = B.tik > A.tik ? kis((rt - A.tik) / (B.tik - A.tik), 0, 1) : 0; this.rt = rt;
    s.t = N.s.s.t + kis(simdi + this.ofs - N.tik * DT, 0, .3); const yeniA = this.kay.A !== A, yeniN = this.kay.N !== N; this.kay = { A, N };
    const yer = (h, x, y) => { if (!x.p) return; const q = y?.p, at = q && uzak3(x.p, q) > 1.6; for (let i = 0; i < 3; i++) h.p[i] = q ? (at ? (a < .5 ? x : y).p[i] : x.p[i] + (q[i] - x.p[i]) * a) : x.p[i]; for (const k of ['yaw', 'govde', 'pitch']) if (typeof x[k] === 'number') h[k] = y && typeof y[k] === 'number' ? x[k] + aciFark(x[k], y[k]) * a : x[k]; };
    const gec = (eski, x) => (yeniA || !eski ? Object.assign(klon(x), eski ? { inekT: eski.inekT } : {}) : eski);
    A.s.oy.forEach((x, i) => { if (i === this.ben) return; const h = s.oy[i] = gec(s.oy[i], x), y = B.s.oy[i]; yer(h, x, y && y.yer === x.yer ? y : null); }); for (let i = A.s.oy.length; i < N.s.oy.length; i++) if (i !== this.ben) s.oy[i] = klon(N.s.oy[i]); s.oy.length = Math.max(N.s.oy.length, this.ben + 1);
    s.inek = gec(s.inek, A.s.inek); yer(s.inek, A.s.inek, B.s.inek); A.s.yolcu.forEach((x, i) => { if (yeniA) s.yolcu[i] = klon(x); if (x.hal !== 'uyur') yer(s.yolcu[i], x, B.s.yolcu[i]); });
    // eşyalar: benim elimdeki en yeni bilgiyle, gerisi gecikmeli
    const o = s.oy[this.ben], M = this.esyaM; if (yeniA || yeniN) { for (const [id] of M) if (!(id in A.s.esya)) M.delete(id); for (const id in A.s.esya) { const x = A.s.esya[id]; let e = M.get(id); if (!e) M.set(id, e = { id, p: [0, 0, 0], v: [0, 0, 0] }); e.tur = x.tur; e.dolu = (N.s.esya[id] ?? x).dolu; e.el = x.el; e.kemer = x.kemer; e.dis = x.dis; e.kir = x.kir; if (x.q) { e.q ??= {}; } } for (const id in N.s.esya) if (!M.has(id) && N.s.esya[id].el === this.ben + 1) M.set(id, { id, p: [0, 0, 0], v: [0, 0, 0], ...klon(N.s.esya[id]) }); s.esya = [...M.values()]; }
    for (const e of s.esya) {
      const x = A.s.esya[e.id], y = B.s.esya[e.id], n = N.s.esya[e.id], bn = this.ben + 1, u = this.uc.get(e.id); if (x) { e.el = x.el; e.kemer = x.kemer; }
      if (n?.kemer === bn) { e.kemer = bn; e.el = null; } else if (e.kemer === bn) e.kemer = null; if (o?.el === e.id) { e.el = bn; e.kemer = null; } else if (e.el === bn) { e.el = null; if (!u && n?.p) for (let i = 0; i < 3; i++) e.p[i] = n.p[i]; }
      if (e.el || e.kemer) { const h = s.oy[(e.el || e.kemer) - 1]; if (h) { e.p[0] = h.p[0] + Math.sin(h.govde) * .4; e.p[1] = h.p[1] + .75; e.p[2] = h.p[2] + Math.cos(h.govde) * .4; } if (u && (o?.el === e.id || e.el !== bn && e.el)) this.uc.delete(e.id); continue; }
      const birakildi = x?.p && !x.el; if (u) { if (!birakildi) { if (u.t > .8 && !(N.ack < u.s)) this.uc.delete(e.id); for (let i = 0; i < 3; i++) e.p[i] = u.p[i]; continue; } u.ofs ??= u.p.map((q, i) => q - x.p[i]); if (Math.hypot(...u.ofs) < .01 || u.t > 2) this.uc.delete(e.id); }
      if (birakildi) { yer(e, x, y?.p ? y : null); if (u?.ofs) for (let i = 0; i < 3; i++) e.p[i] += u.ofs[i]; if (x.q) { const q = y?.q ?? x.q, t = x.q.reduce((t, v, i) => t + v * q[i], 0) < 0 ? -1 : 1, w = x.q.map((v, i) => v + (q[i] * t - v) * a), m = Math.hypot(...w) || 1; e.q.x = w[0] / m; e.q.y = w[1] / m; e.q.z = w[2] / m; e.q.w = w[3] / m; } }
    }
    const L = this.hazirOlay; this.hazirOlay = []; while (this.olay.length && this.olay[0].tik <= rt + 1) L.push(this.olay.shift().e); return L;
  }
}
