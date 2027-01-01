// ODA: kim var, adı, rengi, hazır mı; sefer başlatma, düşen oyuncunun yerini 2 dk saklama, konuşma sinyallerini aktarma. DOM yok.
import { EvSahibi } from './ev.js';
import { Misafir } from './misafir.js';
export const AG_SURUM = 5, EN_COK = 4, YER_SAKLA = 120, SESSIZLIK = 15;
/** İlk dördü herkese açık (turuncu, petrol, hardal, mor); gerisi seyir defteri doldukça açılır. Güç vermez. */
export const RENKLER = ['#D9561E', '#2FA39A', '#E0A526', '#7B4FB0', '#C2334A', '#4C78C9', '#7FA63A', '#E8E1D0', '#2B3236'], RENK_ACIK = 4, RENK_ESIK = [8, 16, 26, 38, 52];
const adTemiz = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14) || 'Crew', coz = s => { try { const x = JSON.parse(s); return x && typeof x === 'object' ? x : null; } catch { return null; } };
export { adTemiz };

export class EvOdasi {
  /** @param t taşıma  @param a {ad, renk, jeton()}  @param C {degisti(), geldi(i), sinyal(i, veri)} */
  constructor(t, a, C = {}) {
    this.t = t; this.ev_ = true; this.C = C; this.ben = 0; this.jeton = a.jeton ?? (() => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)); this.k = [{ i: 0, kim: null, ad: adTemiz(a.ad), renk: a.renk ?? 0, hazir: true, bagli: true }]; this.seans = 0; this.ev = null; this.O = null; this.zaman = 0; this.bas = null;
    t.gelince = () => {}; t.alinca = (kim, v) => this.al(kim, v); t.ayrilinca = kim => this.gitti(kim);
  }
  async kur() { return (this.kod = await this.t.kur()); }
  kimden(kim) { return this.k.find(x => x.kim === kim && x.bagli); }
  json(kim, x) { this.t.yolla(kim, JSON.stringify(x), true); }
  herkese(x) { const s = JSON.stringify(x); for (const k of this.k) if (k.kim && k.bagli) this.t.yolla(k.kim, s, true); }
  liste() { return this.k.map(({ i, ad, renk, hazir, bagli }) => ({ i, ad, renk, hazir, bagli })); }
  duyur() { this.herkese({ t: 'lobi', L: this.liste() }); this.C.degisti?.(); }
  bosRenk(r, haric) { const d = new Set(this.k.filter(x => x !== haric && (x.bagli || this.O)).map(x => x.renk)); return Number.isInteger(r) && r >= 0 && r < RENKLER.length && !d.has(r) ? r : [0, 1, 2, 3].find(q => !d.has(q)) ?? 0; }
  al(kim, v) {
    if (typeof v !== 'string') { const k = this.kimden(kim); if (k) { k.t = this.zaman; this.ev?.al(k.i, v); } return; } const x = coz(v), k = this.kimden(kim); if (!x) return; if (k) k.t = this.zaman;
    if (x.t === 'merhaba') { if (!k) this.katil(kim, x); return; } if (!k) return;
    if (x.t === 'hazir') { k.hazir = !!x.x; this.duyur(); } else if (x.t === 'renk' && !this.O) { k.renk = this.bosRenk(x.r, k); this.duyur(); } else if (x.t === 'ad' && !this.O) { k.ad = adTemiz(x.ad); this.duyur(); }
    else if (x.t === 'sinyal') { if (x.kime === 0) this.C.sinyal?.(k.i, x.veri); else { const h = this.k.find(q => q.i === x.kime && q.bagli && q.kim); if (h) this.json(h.kim, { t: 'sinyal', kimden: k.i, veri: x.veri }); } } else if (x.t === 'hoscakal') this.t.at(kim), this.gitti(kim);
  }
  katil(kim, x) {
    const red = n => { this.json(kim, { t: 'red', neden: n }); setTimeout(() => this.t.at(kim), 600); }; if (x.surum !== AG_SURUM) return red('ag_surum');
    const es = x.jeton && this.k.find(q => q.i && q.jeton === x.jeton); if (es?.bagli && this.zaman - es.t > 2.5) { const q = es.kim; this.gitti(q); this.t.at(q); } // sayfasını yeniledi, eski bağlantısı daha düşmedi
    let k = es && !es.bagli && this.k.includes(es) && this.zaman - es.kopT < YER_SAKLA ? es : null, yeni = false; // aynı kişi iki dakika içinde döndü
    if (!k) { yeni = true; if (this.k.length < EN_COK) { k = { i: this.k.length }; this.k.push(k); } else if (!(k = this.k.find(q => !q.bagli && this.zaman - q.kopT >= YER_SAKLA))) return red('ag_dolu'); Object.assign(k, { jeton: this.jeton(), ad: adTemiz(x.ad), hazir: false }); k.renk = this.bosRenk(x.renk, k); }
    k.kim = kim; k.bagli = true; k.t = this.zaman; this.json(kim, { t: 'hosgeldin', i: k.i, jeton: k.jeton, oyunda: !!this.O }); this.duyur();
    if (this.O) { if (k.i >= this.O.s.oy.length) while (this.O.s.oy.length <= k.i) this.O.oyuncuEkle(); else this.O.oyuncuDon(k.i, yeni); this.ev.ekle(k.i); this.json(kim, this.basMesaj()); } this.C.geldi?.(k.i);
  }
  gitti(kim) {
    const k = this.kimden(kim); if (!k) return; k.bagli = false; k.kopT = this.zaman; k.kim = null; this.C.gitti?.(k.i);
    if (this.O) { this.O.oyuncuAyril(k.i); this.ev.cikar(k.i); this.duyur(); } else { this.k = this.k.filter(q => q !== k); this.k.forEach((q, i) => { if (q.i !== i) { q.i = i; this.json(q.kim, { t: 'sira', i }); } }); this.duyur(); }
  }
  hazirlar() { return this.k.length > 1 && this.k.every(k => k.hazir); }
  basMesaj() { return { t: 'basla', n: this.seans, a: this.a, oy: this.O.s.oy.length }; }
  /** Yeni sefer: O ev sahibinde kuruldu; herkes aynı ayarla kendi kopyasını kurar. */
  sefer(O, a) {
    this.O = O; this.a = { tohum: a.tohum, gunluk: a.gunluk, ilk: a.ilk, atla: a.atla, deste: a.deste }; this.seans = this.seans % 250 + 1; this.ev = new EvSahibi(O, this.seans, (i, v, g) => { const k = this.k[i]; if (k?.bagli && k.kim) this.t.yolla(k.kim, v, g); });
    for (const k of this.k) if (k.i) { if (k.bagli) this.ev.ekle(k.i); else O.oyuncuAyril(k.i); } this.herkese(this.basMesaj());
  }
  renk(r) { if (!this.O) { this.k[0].renk = this.bosRenk(r, this.k[0]); this.duyur(); } } ad(s) { this.k[0].ad = adTemiz(s); this.duyur(); }
  sinyal(i, veri) { const h = this.k.find(q => q.i === i && q.bagli && q.kim); if (h) this.json(h.kim, { t: 'sinyal', kimden: 0, veri }); }
  /** Saniyede birkaç kez: canlılık denetimi. */
  nabiz(dt) { this.zaman += dt; if ((this.nT = (this.nT ?? 0) - dt) <= 0) { this.nT = 2; this.herkese({ t: 'n' }); } for (const k of [...this.k]) if (k.kim && k.bagli && this.zaman - k.t > SESSIZLIK) { const q = k.kim; this.gitti(q); this.t.at(q); } }
  kapat() { this.herkese({ t: 'bitti' }); this.t.kapat(); }
}

export class MisafirOdasi {
  /** C: {degisti(), basla(a, oy, n), koptu(neden), sinyal(i, veri)} */
  constructor(t, a, C = {}) { this.t = t; this.ev_ = false; this.C = C; this.a = a; this.ben = null; this.k = []; this.m = null; this.zaman = 0; this.t0 = 0; this.bitti = false; t.gelince = () => {}; t.alinca = (_, v) => this.al(v); t.ayrilinca = () => this.kop('ag_koptu'); }
  async katil(kod) { this.kod = kod; await this.t.katil(kod); this.json({ t: 'merhaba', surum: AG_SURUM, ad: this.a.ad, renk: this.a.renk, jeton: this.a.eskiJeton ?? null }); return new Promise((ok, red) => { this.ok = ok; this.red = red; }); }
  json(x) { this.t.yolla('ev', JSON.stringify(x), true); }
  al(v) {
    this.t0 = this.zaman; if (typeof v !== 'string') { this.m?.al(v, this.simdi()); return; } const x = coz(v); if (!x) return;
    switch (x.t) {
      case 'hosgeldin': this.ben = x.i; this.jeton = x.jeton; this.oyunda = x.oyunda; this.ok?.(this); this.ok = null; break; case 'red': this.bitti = true; this.red?.(Object.assign(new Error(x.neden), { kod: x.neden })); break; case 'sira': this.ben = x.i; break;
      case 'lobi': this.k = x.L.map(k => ({ ...k, ad: adTemiz(k.ad) })); this.C.degisti?.(); break; case 'basla': this.m = null; this.seans = x.n; this.oyunda = true; this.C.basla?.(x.a, x.oy, x.n); break;
      case 'olay': if (x.n === this.seans) this.m?.olayAl(x.L, x.k); break; case 'sinyal': this.C.sinyal?.(x.kimden, x.veri); break; case 'bitti': this.kop('ag_ev_gitti'); break;
    }
  }
  /** Görüntü tarafı Oyun kopyasını kurunca çağırır. */
  sefer(O) { this.O = O; return (this.m = new Misafir(O, this.ben, this.seans, (v, g) => this.t.yolla('ev', v, g))); }
  simdi() { return this.saat ? this.saat() : performance.now() / 1000; }
  hazirDe(x) { this.json({ t: 'hazir', x }); } renk(r) { this.json({ t: 'renk', r }); } ad(s) { this.json({ t: 'ad', ad: s }); } sinyal(i, veri) { this.json({ t: 'sinyal', kime: i, veri }); }
  nabiz(dt) { this.zaman += dt; if ((this.nT = (this.nT ?? 0) - dt) <= 0) { this.nT = 2; this.json({ t: 'n' }); } if (this.ben !== null && this.zaman - this.t0 > SESSIZLIK) this.kop('ag_koptu'); }
  kop(n) { if (this.bitti) return; this.bitti = true; this.red?.(Object.assign(new Error(n), { kod: n })); this.t.kapat(); this.C.koptu?.(n); }
  kapat() { if (this.bitti) return; this.bitti = true; this.json({ t: 'hoscakal' }); setTimeout(() => this.t.kapat(), 150); }
}
