// Çok oyunculu arayüz: oda kur / katıl, lobi, konuşma ayarı, ad etiketleri, kopma ekranları. Ağ mantığı src/ag/ içindedir.
import { EvOdasi, MisafirOdasi, RENKLER, adTemiz } from './ag/oda.js';
import { PeerTasima } from './ag/peer.js';
import { kodGecerli, kodTemiz } from './ag/tasima.js';
import { Konusma } from './ag/konusma.js';
import { duyma } from './ag/duyma.js';
import { gunTohumu } from './cekirdek/deste.js';
import { m } from './gorunum/arayuz.js';
const JETON = 'proxima.jeton', AD = 'proxima.ad';
const oku = (k, d = localStorage) => { try { return JSON.parse(d.getItem(k)); } catch { return null; } }, koy = (k, v, d = localStorage) => { try { d.setItem(k, JSON.stringify(v)); } catch { /* gizli pencere */ } };
export const adresKodu = () => { const x = /#oda-([A-Za-z]{5})/.exec(location.hash); return x ? kodTemiz(x[1]) : null; };
const kucuk = (s, d) => s && s[0].toLocaleLowerCase(d) + s.slice(1);
export class Cok {
  /** R: {A, S, ses, ay, ayarKoy(), anaMenu(), basla(a), misafirKur(a, oy), durum(), sahneBas()} */
  constructor(R) { this.R = R; this.oda = null; this.oynuyor = false; this.kon = null; this.no = 0; this.ad = oku(AD) ?? ''; this.renk = 0; this.bagir = false; addEventListener('pagehide', () => this.birak()); }
  get acik() { return !!this.oda; } get ben() { return this.oynuyor ? this.oda.ben : 0; } get ev() { return !!this.oda?.ev_; } get misafir() { return this.oynuyor && !this.oda.ev_ ? this.oda.m : null; } get evNet() { return this.oynuyor && this.oda.ev_ ? this.oda.ev : null; }
  adi(i) { return this.oda?.k.find(k => k.i === i)?.ad ?? '?'; } baskasi(i) { return this.oynuyor && i != null && i !== this.oda.ben; } renkler() { const L = []; for (const k of this.oda?.k ?? []) L[k.i] = RENKLER[k.renk]; return L; }
  suc(e) { return `${this.adi(e.i)} ${kucuk(m('u_' + e.neden), this.R.ay.dil)}.`; }
  link() { return location.href.replace(/#.*$/, '') + '#oda-' + this.oda.kod; }
  // ---- ekranlar ----
  ustEkle(e, x) { const l = e.el('label', 'ust', m('ad')), g = e.el('input'); g.type = 'text'; g.maxLength = 14; g.value = this.ad; g.id = 'gAd'; g.autocomplete = 'off'; g.spellcheck = false; l.htmlFor = 'gAd'; g.oninput = () => { this.ad = g.value; koy(AD, this.ad); }; e.ek(l); e.ek(g); void x; return g; }
  isim() { const a = adTemiz(this.ad); if (this.ad.trim()) return a; return ['Otis', 'Pip', 'Momo', 'Fig'][Math.floor(Math.random() * 4)]; }
  kurEkrani(hata) { this.R.A.ekran(e => { e.h2(m('kur')); if (hata) e.p(m(hata), 'hata'); const g = this.ustEkle(e); const f = () => this.kur(); e.dug(m('kur'), f, 'ana'); e.dug(m('geri'), () => this.R.anaMenu()); g.onkeydown = x => { if (x.key === 'Enter') f(); }; }); }
  katilEkrani(kod = '', hata) {
    let kg; this.R.A.ekran(e => { e.h2(m('katil')); if (hata) e.p(m(hata), 'hata'); this.ustEkle(e); const l = e.el('label', 'ust', m('kod')); l.htmlFor = 'gKod'; kg = e.el('input', 'kodg'); kg.type = 'text'; kg.id = 'gKod'; kg.maxLength = 80; kg.autocomplete = 'off'; kg.spellcheck = false; kg.value = kod; kg.oninput = () => { const t = kodTemiz(kg.value); if (/#oda-/i.test(kg.value) || kg.value.length > 5) kg.value = t; }; const f = () => this.katil(kodTemiz(kg.value)); kg.onkeydown = x => { if (x.key === 'Enter') f(); }; e.ek(l); e.ek(kg); e.dug(m('oda_bul'), f, 'ana'); e.dug(m('geri'), () => { this.adresSil(); this.R.anaMenu(); }); }); if (!kod) kg.focus();
  }
  adresSil() { if (/^#oda-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); }
  bekleEkrani(k) { const no = ++this.no; this.R.A.ekran(e => { e.h2(m(k)); e.dug(m('geri'), () => { this.no++; this.birak(); this.adresSil(); this.R.anaMenu(); }); }); return no; }
  konKur() { const R = this.R; R.ses.ac(); this.kon = new Konusma({ ses: R.ses, ay: R.ay, sinyal: (i, v) => this.oda?.sinyal(i, v) }); }
  async kur() {
    this.birak(); const no = this.bekleEkrani('oda_kuruluyor'); this.konKur(); const kon = this.kon, oda = this.oda = new EvOdasi(new PeerTasima(), { ad: this.isim(), renk: this.renk }, { degisti: () => this.degisti(), sinyal: (i, v) => kon.sinyalAl(i, v), gitti: i => kon.birak(i) });
    try { await oda.kur(); } catch (x) { if (no === this.no) { this.birak(); this.kurEkrani(x.kod ?? 'ag_bulusma'); } return; } if (no !== this.no) { oda.t.kapat(); return; } this.lobi();
  }
  async katil(kod) {
    if (!kodGecerli(kod)) return this.katilEkrani(kod, 'ag_kod'); this.birak(); const no = this.bekleEkrani('oda_araniyor'); this.konKur(); const kon = this.kon, j = oku(JETON, sessionStorage) ?? oku(JETON);
    const oda = this.oda = new MisafirOdasi(new PeerTasima(), { ad: this.isim(), renk: this.renk, eskiJeton: j?.kod === kod ? j.j : null }, { degisti: () => this.degisti(), sinyal: (i, v) => kon.sinyalAl(i, v), koptu: n => { if (this.oda === oda && oda.ben !== null) this.koptu(n); }, basla: (a, oy) => { this.oynuyor = true; kon.ben = oda.ben; this.R.misafirKur(a, oy); this.degisti(); } });
    try { await oda.katil(kod); } catch (x) { if (no === this.no) { this.oda = null; this.birak(); this.katilEkrani(kod, x.kod ?? 'ag_nat'); } return; } if (no !== this.no) { oda.kapat(); return; }
    koy(JETON, { kod, j: oda.jeton }, sessionStorage); koy(JETON, { kod, j: oda.jeton }); history.replaceState(null, '', location.pathname + location.search + '#oda-' + kod); if (!oda.oyunda) this.lobi();
  }
  /** Oyuncu listesi değişti: lobi yenilenir, konuşma bağlantıları güncellenir. */
  degisti() { const o = this.oda; if (!o || !this.kon || o.ben === null) return; if (this.kon.ben !== o.ben) { for (const i of [...this.kon.p.keys()]) this.kon.birak(i); this.kon.ben = o.ben; } this.kon.esler(o.k.filter(k => k.bagli).map(k => k.i)); if (this.oynuyor) this.R.S.renkler = this.renkler(); else if (this.lobide) this.lobi(); }
  lobi() {
    this.lobide = true; const o = this.oda, ben = o.k.find(k => k.i === o.ben), R = this.R; if (!ben) return; R.A.ekran(e => {
      e.h2(m('oda_baslik')); const ks = e.el('div', 'satir'), k = e.el('button', '', m('kopyala')); ks.append(e.el('div', 'kod', o.kod), k); e.ek(ks); k.onclick = async () => { try { await navigator.clipboard.writeText(this.link()); k.textContent = m('kopyalandi'); } catch { const g = e.el('input'); g.type = 'text'; g.readOnly = true; g.value = this.link(); k.replaceWith(e.el('label', 'ust', m('kopya_yok')), g); g.select(); } };
      const L = e.el('div', 'liste'); for (let i = 0; i < Math.min(4, o.k.length + 1); i++) { const x = o.k[i], d = e.el('div', x ? (x.hazir ? 'h' : '') + (this.kon?.konusuyor(x.i) ? ' k' : '') : 'bos'); if (x) { d.dataset.i = x.i; d.style.setProperty('--r', RENKLER[x.renk]); d.append(e.el('i'), x.ad, e.el('small', '', m(x.i === 0 ? 'kuran' : x.hazir ? 'hazir' : 'bekliyor'))); if (x.i !== o.ben) d.append(this.susDug(x.i, e)); } else d.append(m('bos')); L.append(d); } e.ek(L);
      const rn = e.el('div', 'renkler'); RENKLER.slice(0, Math.max(R.renkAcik(), ben.renk + 1)).forEach((r, i) => { const b = e.el('button', i === ben.renk ? 's' : ''); b.style.setProperty('--r', r); b.setAttribute('aria-label', m('renk') + ' ' + (i + 1)); b.disabled = i !== ben.renk && o.k.some(q => q.renk === i); b.onclick = () => { this.renk = i; o.renk(i); }; rn.append(b); }); const mk = this.kon; if (!mk.iz && !mk.yok) { const b = e.el('button', '', m('mik_izin')); b.onclick = async () => { b.disabled = true; await mk.mikrofon(); if (this.lobide) this.lobi(); }; rn.append(b); b.className = 'mik'; } else rn.append(e.el('span', 'kucuk', m(mk.iz ? 'mik_var' : 'mik_yok'))); e.ek(rn);
      e.p(m('mik_not'), 'kucuk');
      if (o.ev_) { const hz = o.hazirlar(), ilk = !oku('proxima.defter')?.ogrendi; e.dug(m('oda_baslat'), () => this.baslat({ tohum: Date.now() % 1e6 | 0, ilk }), 'ana', !hz); e.dug(m('gun_seferi'), () => this.baslat({ tohum: gunTohumu(), gunluk: true, ilk }), '', !hz); e.p(m('oda_not'), 'kucuk'); }
      else { if (!ben.hazir) e.dug(m('hazirim'), () => o.hazirDe(true), 'ana'); else e.p(m('oda_bekle'), 'kural'); } e.dug(m('oda_cik'), () => { this.birak(); this.adresSil(); R.anaMenu(); });
    });
  }
  susDug(i, e) { const b = document.createElement('button'), y = () => { b.textContent = m(this.kon.sus.has(i) ? 'susturuldu' : 'sustur'); }; y(); b.onclick = () => { this.kon.sustur(i); y(); }; void e; return b; }
  /** Duraklat ekranında: kimi susturacağın. */
  listeEkle(e) { const L = e.el('div', 'liste'); for (const x of this.oda.k) { if (x.i === this.oda.ben) continue; const d = e.el('div'); d.style.setProperty('--r', RENKLER[x.renk]); d.append(e.el('i'), x.ad, e.el('small', '', x.bagli ? '' : m('koptu')), this.susDug(x.i)); L.append(d); } if (L.children.length) e.ek(L); if (!this.kon.iz) e.dug(m('mik_izin'), async x => { const b = x?.currentTarget; if (await this.kon.mikrofon()) b?.remove(); else if (b) { b.textContent = m('mik_yok'); b.disabled = true; } }); }
  baslat(a) { this.lobide = false; this.oynuyor = true; this.R.basla(a); }
  /** Ev sahibinde yeni O kurulunca. */
  sefer(O, a) { this.oda.sefer(O, a); this.R.S.renkler = this.renkler(); }
  koptu(n) { const kod = this.oda?.kod, ev = n === 'ag_ev_gitti'; this.birak(); this.R.anaMenu(true); this.adresSil(); this.R.A.ekran(e => { e.h2(m(n)); e.p(m(ev ? 'ag_ev_alt' : 'ag_koptu_alt')); if (!ev) e.dug(m('yeniden_katil', { kod }), () => this.katil(kod), 'ana'); e.dug(m('ana'), () => this.R.anaMenu(), ev ? 'ana' : ''); }); }
  birak() { const o = this.oda, k = this.kon; this.oda = this.kon = null; this.oynuyor = this.lobide = false; this.bagir = false; o?.kapat(); k?.kapat(); }
  // ---- her kare ----
  kare(O, dt) {
    if (!this.oda) return; const B = this.kon.kare(this.oynuyor ? O : null, dt); if (B) this.bagir = true; if (this.lobide && (this.lT = (this.lT ?? 0) - dt) <= 0) { this.lT = .12; for (const d of document.querySelectorAll('#ekran .liste [data-i]')) d.classList.toggle('k', !!this.kon.konusuyor(+d.dataset.i)); }
  }
  etiketler(O, kam, w, h) {
    const b = O.s.oy[this.oda.ben], L = this.oda.k.map(k => { const o = O.s.oy[k.i], x = { i: k.i, ad: k.ad, renk: RENKLER[k.renk], bagli: k.bagli, konus: this.kon.konusuyor(k.i), sus: this.kon.sus.has(k.i), telsiz: false, p: null }; if (k.i !== this.oda.ben && o && b && o.yer === b.yer && o.yer !== 'yok') { const u = Math.hypot(o.p[0] - b.p[0], o.p[1] - b.p[1], o.p[2] - b.p[2]); if (o.yer === 'dis' ? u < 45 : u < 8 && duyma(O, b, { ...o, olu: 0 }).bogukluk === 0) x.p = [o.p[0], o.p[1] + (o.olu > 0 ? .85 : o.beden === 'yolcu' ? 1.98 : 1.56), o.p[2]]; } return x; }); this.R.A.ekip(L, kam, w, h);
  }
}
