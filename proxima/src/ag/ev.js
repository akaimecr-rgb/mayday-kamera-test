// EV SAHİBİ: çekirdek yalnız burada çalışır (60 Hz). Misafir girdilerini sıraya koyar, durumu 20 Hz fark olarak yollar.
import { goruntu, girdiOku, nisanEkle, KENAR, Okur, Yazar } from './kod.js';
export const PAKET = { durum: 1, girdi: 2 }, DURUM_ARA = 3, TAM_ARA = 600, SAKLA = 50;
export class EvSahibi {
  /** yolla(i, veri, guvenilir): oyuncu sırasına yollar */
  constructor(O, seans, yolla) { this.O = O; this.seans = seans; this.yolla = yolla; this.tik = 0; this.g = new Map(); this.m = new Map(); this.olay = []; this.bayt = 0; }
  ekle(i) { this.m.set(i, { L: [], islenen: 0, son: null, bos: 0, ack: 0, enAz: 9, enAzT: 0, tamT: 0 }); }
  cikar(i) { this.m.delete(i); }
  al(i, veri) {
    const m = this.m.get(i); if (!m) return; const r = new Okur(veri); if (r.u8() !== PAKET.girdi || r.u8() !== this.seans) return; const ack = r.v(), son = r.v(), n = r.u8(); if (n > 16) return; if (ack > m.ack && this.g.has(ack)) m.ack = ack; const goz = [r.i16() / 200, r.i16() / 200, r.i16() / 200];
    for (let k = 0; k < n; k++) { const s = son - n + 1 + k, g = girdiOku(r); if (s <= m.islenen || m.L.some(x => x.s === s)) continue; nisanEkle(g, goz); m.L.push({ s, g }); } m.L.sort((a, b) => a.s - b.s); if (m.L.length > 90) m.L.splice(0, m.L.length - 30);
  }
  sirada(m) {
    if (!m.L.length) { m.enAz = 0; if (!m.son || ++m.bos > 18) return { yaw: m.son?.yaw, pitch: m.son?.pitch }; const g = { ...m.son }; for (const k of KENAR) g[k] = false; return g; }
    m.bos = 0; m.enAz = Math.min(m.enAz, m.L.length); const x = m.L.shift(), g = x.g; m.islenen = x.s; const cok = m.L.length > 14 ? 2 : 0; // birikme: ağ ya da saat farkı; fazlasını iki girdiyi bir adımda yiyerek erit
    if (++m.enAzT >= 60) { m.fazla = m.enAz > 3; m.enAz = 99; m.enAzT = 0; } for (let k = 0; k < (cok || (m.fazla ? 1 : 0)) && m.L.length; k++) { const y = m.L.shift(); m.islenen = y.s; for (const a of KENAR) y.g[a] ||= g[a]; Object.assign(g, y.g); } m.fazla = false;
    m.son = g; return g;
  }
  /** Bu adımın girdileri: [kendi, misafirler...] */
  girdiler(ben) { return this.O.s.oy.map((o, i) => (i === 0 ? ben : this.m.has(i) ? this.sirada(this.m.get(i)) : {})); }
  /** Çekirdek adımından sonra. olaylar: olayAl() çıktısı (ev sahibi de aynı listeyi kullanır). */
  adimSonu(olaylar) {
    this.tik++; for (const e of olaylar) { if (e.tip === 'puskurt' && (this.pus = (this.pus ?? 0) + 1) % 6) continue; this.olay.push(e); }
    if (this.tik % DURUM_ARA) return; this.durumYolla();
  }
  durumYolla() {
    if (this.olay.length) { const s = JSON.stringify({ t: 'olay', n: this.seans, k: this.tik, L: this.olay }, (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v)); this.olay = []; for (const i of this.m.keys()) this.yolla(i, s, true); }
    if (!this.m.size) return; const y = goruntu(this.O, this.tik); this.g.set(this.tik, y); for (const k of this.g.keys()) if (k < this.tik - SAKLA * DURUM_ARA) this.g.delete(k); const onbellek = new Map();
    for (const [i, m] of this.m) {
      const tam = this.tik - m.tamT >= TAM_ARA, eski = tam ? null : this.g.get(m.ack), a = eski ? m.ack : 0; if (!a) { if (!tam && m.tamT && this.tik - m.tamT < 30) continue; m.tamT = this.tik; }
      let gv = onbellek.get(a); if (!gv) { const w = new Yazar(); w.fark(eski ?? {}, y); onbellek.set(a, gv = w.al()); }
      const w = new Yazar(gv.length + 24); w.u8(PAKET.durum); w.u8(this.seans); w.v(this.tik); w.v(a); w.v(m.islenen); const b = w.al(), p = new Uint8Array(b.length + gv.length); p.set(b); p.set(gv, b.length); this.yolla(i, p, !a);
    }
  }
}
