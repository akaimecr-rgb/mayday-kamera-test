// PROXIMA çekirdeği. Durum `s` düz JSON'dur (ağ, kayıt, Unity). Görüntü katmanı yalnız okur; olayları `olayAl()` ile çeker.
import { Rasgele } from './rasgele.js';
import { it, kis, uz2 } from './geo.js';
import { Harita } from './harita.js';
import { sistemKur, sistemAdim, dok, suc, yercekimsiz } from './sistemler.js';
import { inekKur, inekAdim, inekAgiz } from './inek.js';
import { yolcuKur, yolcuAdim, yolcuKaldir, gurultu, ayakta } from './yolcu.js';
import { oyuncuKur, oyuncuAdim } from './oyuncu.js';
import { cekilis } from './deste.js';
import { bolgeAdim } from './bolge.js';
import { kayit, tabletAdim, tabletDusur, tabletIslat, tabletKir, tabletKur, yeniTablet } from './tablet.js';
import { kilitAdim, kilitKur } from './kilit.js';
import { disAdim, disEsya, savur } from './dis.js';
import { gelisimTak, gelVar } from './gelisim.js';
import { teslim } from './yuk.js';
import { zincirEkle } from './zincir.js';
import { tempoBak, tempoOlay } from './tempo.js';
import { seraAc, seraBocek } from './sera.js';
import { gezegeneCik, zemin } from './inis.js';
import { hedef } from './hedef.js';
import * as yedek from './yedek.js';
import { hatBirak, istAdim, kalkisAdim, uykuAdim } from './istasyon.js';
export { oyuncuTahmin } from './oyuncu.js';
import { evreGec, hizKat, sapanaGit, seferAdim, seferKur, siradaki, sorunlar, ucusCarpti } from './sefer.js';

const BOS = { hayvan: ['inek'], kusur: null, olay: [], huy: {} };
export class Oyun {
  /**
   * @param v {harita, denge, sefer, bolge, olay, deste, istasyon, rota, gelisim, eva?, carpisma?, gelModel?, inis?, hayvanM?, ucusM?, evaM?}  ...M: çekirdek modülleri (yoksa sessiz yedek)
   * @param a {tohum, oyuncu, ilk, gunluk, atla, deste}  atla: 'gemi' (durağan gemi; test, menü, video) | 'yorunge' | 0..4 (etap; `durak: id` ile doğrudan o durak) | 'inis'; yoksa istasyondan başlar. deste: çekilişi elle vermek için.
   */
  constructor(v, a = {}) {
    this.V = v; this.d = v.denge; this.sefer = v.sefer; this.h = new Harita(v.harita, v.carpisma, v.istasyon); this.olaylar = []; this.fizik = null; this.aktor = null; this.tahmin = false; this.hm = v.hayvanM ?? null; this.M = { ucus: v.ucusM ?? yedek.ucus, eva: v.evaM ?? yedek.eva }; this.ilk = !!a.ilk;
    const tohum = a.tohum ?? 7; this.r = new Rasgele(tohum + 101); const deste = { ...(a.atla === 'gemi' ? BOS : cekilis(tohum, v)), ...a.deste };
    const s = this.s = { t: 0, bt: 0, tohum, gunluk: !!a.gunluk, deste, kusur: deste.kusur, evre: 'istasyon', bi: 0, bolge: null, sayac: 0, suc: { sen: 0, inek: 0, yolcu: 0, uzay: 0, liste: [] }, tamir: {}, yemlik: 0, kahveIcildi: 0, yatirilan: 0, disIs: {}, eva: null, disHayvan: [], kapi: { ahir: false }, kapak: {}, esya: [], bitti: null, kasten: [], gordu: {} };
    sistemKur(s, this.d); kilitKur(s); tabletKur(this); s.yama = []; s.oy = Array.from({ length: a.oyuncu ?? 1 }, (_, i) => oyuncuKur(i, [0, 0, 0])); s.gitti = []; // bedeni bir oyuncuya geçmiş yolcular
    for (const e of v.harita.esyalar) this.esyaEkle({ ...e, p: [...e.p] });
    inekKur(this); yolcuKur(this); seferKur(this, a); for (const o of s.oy) this.yerles(o); this.hm?.hayvanKur(this, deste.hayvan); for (const h of deste.hayvan) if (h === 'inek' || this.hm) this.gor('hayvan', h);
  }
  /** Seyir defteri: bu seferde görülen kart. */
  gor(tur, id) { this.s.gordu[tur + ':' + id] = 1; }
  kisiSay() { return Math.max(1, this.s.oy.reduce((a, o) => a + (o.yer !== 'yok'), 0)); }
  evreGec(e) { evreGec(this, e); } siradaki() { siradaki(this); } sapanaGit() { sapanaGit(this); } hedef(o) { return hedef(this, o); } gelisimTak(id) { gelisimTak(this, id); } hizKat() { return hizKat(this); } ucusCarpti(guc, yer) { ucusCarpti(this, guc, yer); } seraAc() { seraAc(this); } seraBocek() { return seraBocek(this); }
  /** Bu yenilik gemide kurulu mu. */
  yeni(id) { return gelVar(this, id) || id === 'dumen_kilit' && this.kisiSay() < 2; /* tek başına uçana kaptan bandı açılmaz */ }
  /** Dışarıdan gelen: yakit | parca | yiyecek | tohum | su. i: getiren oyuncu. */
  ganimet(ne, n = 1, i) { const s = this.s; if (ne === 'yakit') s.yakitD = Math.min(this.d.yakit.tank, s.yakitD + n * this.d.yakit.bidon); else if (ne === 'parca') s.parca += n; else if (ne === 'yiyecek') s.depo.yemek += n; else if (ne === 'tohum') s.tohumS += n; else if (ne === 'su') { s.fidan.su = Math.min(100, s.fidan.su + 50 * n); for (const q of s.sera) if (q.ek) q.su = 100; s.oks = Math.min(100, s.oks + 15 * n); } s.toplam = { ...(s.toplam ?? {}), [ne]: (s.toplam?.[ne] ?? 0) + n }; this.de('ganimet', { ne, n, i: i ?? null }); }
  /** Zaman burada yavaş, dışarıda hızlı: kara delikte kalan yaşlanır, fidan büyür. */
  yaslan(i, yil) { const o = this.s.oy[i]; if (!o) return; const e = Math.floor((o.yas ?? 0) / 10); o.yas = (o.yas ?? 0) + yil; if (Math.floor(o.yas / 10) > e) this.de('yaslandi', { i, yas: Math.round(o.yas) }); }
  /** Hayvan dışarı süzülür: içeridekinin kaydı durur, dışarıdaki hareketi eva modülü yürütür. */
  hayvanDisari(id, p, v) { const s = this.s, g = this.h.v.dis.giris; if (s.disHayvan.some(h => h.id === id)) return false; const tur = id === 'inek' ? 'inek' : id.replace(/\d+$/, ''); if (id === 'inek') { if (s.inek.yok) return false; s.inek.disarida = true; s.inek.uzayda = 1; s.inek.yuz = s.inek.bic = null; s.inek.hal = 'dis'; for (const o of s.oy) o.cek = false; } else if (!this.hm?.hayvanDisi?.(this, id, true)) return false; s.disHayvan.push({ id, tur, p: p ?? [g[0] + 1.2, g[1] + 1, g[2]], v: v ?? [this.r.ara(.7, 1.4), this.r.ara(-.1, .3), this.r.ara(-.3, .3)] }); this.de('hayvan_disari', { id, tur }); this.mesaj('hd_' + tur); return true; }
  hayvanIceri(id) { const s = this.s, i = s.disHayvan.findIndex(h => h.id === id); if (i >= 0) s.disHayvan.splice(i, 1); const p = [3.2, 0, -2]; if (id === 'inek') { Object.assign(s.inek, { disarida: false, hal: 'saskin', t: 0, p, hedef: null }); s.inek.aclik = Math.max(s.inek.aclik, 50); } else this.hm?.hayvanDisi?.(this, id, false, p); this.de('hayvan_iceri', { id }); }
  /** Uzayda kaldı, geri gelmeyecek. */
  hayvanGitti(id) { const s = this.s; if (id === 'inek') { s.inek.yok = true; s.inek.disarida = false; suc(this, 'sen', 'inek_uzayda'); } else this.hm?.hayvanAtildi?.(this, (p, n) => n?.id === id); this.mesaj('hd_gitti', { k: 'hy_' + (id === 'inek' ? 'inek' : id.replace(/\d+$/, '')) }); }
  /** Maymun tableti ancak elinde (ya da az önce elinde) görürse çalar. */
  tabletVar(o) { return !!o.tablet && (!!o.tabAc || this.s.t - (o.tabT ?? -99) < this.d.tablet.gorur) && !o.el; }
  tabletAl(o) { const t = o.tablet; o.tablet = null; o.tabAc = false; return t ? { id: 'tablet_' + (++this.s.sayac), tur: 'tablet', pil: t.pil, kir: t.kir, dolu: false } : null; }
  tabletIslat(p) { tabletIslat(this, p); }
  /** Ölü istasyonun imdat çağrısı: her hoparlörden çalar, uyuyan kaldırır. */
  cagri() { this.de('cagri', {}); this.mesaj('ter_cagri_o'); gurultu(this, [0, 0, 0], .3, 60, 'uzay'); yolcuKaldir(this, 'cagri'); }
  /** Olay `i` taşır: hangi oyuncu yaptı (0..3). `kim` ise suçlunun türüdür (sen/inek/yolcu/uzay). */
  de(tip, x = {}) { this.olaylar.push(this.aktor != null && x.i === undefined ? { tip, ...x, i: this.aktor } : { tip, ...x }); if (this.olaylar.length > 400) this.olaylar.splice(0, 200); const e = this.olaylar.at(-1); zincirEkle(this, e); tempoOlay(this, e); }
  olayAl() { const L = this.olaylar; this.olaylar = []; return L; }
  mesaj(k, x) { this.de('mesaj', { k, x }); }
  yer(k) { const I = this.h.v.istasyonlar; return this.h.v.paneller[k] ?? I[k]?.p ?? this.h.v.dis.hedefler[k] ?? [0, 1, 0]; }
  kisiler() { const L = []; for (const o of this.s.oy) if (o.yer === 'ic' && !(o.olu > 0)) L.push(o.p); if (this.s.inek.hal !== 'ahir' && !this.s.inek.disarida) L.push(this.s.inek.p); for (const y of this.s.yolcu) if (y.hal !== 'uyur' && y.yer !== 'ist') L.push(y.p); for (const h of this.s.hayvan ?? []) if (h.p) L.push(h.p); return L; }
  esya(id) { return this.s.esya.find(e => e.id === id); }
  esyaEkle(e) { this.s.esya.push({ v: [0, 0, 0], el: null, kemer: null, ...e }); return this.s.esya.at(-1); }
  esyaKoy(tur, p, dolu) { const L = this.s.esya.filter(e => e.tur === tur && !e.el && !e.kemer); if (L.length > 5) this.esyaSil(L[0]); return this.esyaEkle({ id: tur + '_' + (++this.s.sayac), tur, p: [p[0], p[1] + .9, p[2]], dolu: !!dolu }); }
  esyaSil(e) { const i = this.s.esya.indexOf(e); if (i >= 0) this.s.esya.splice(i, 1); this.de('esya_gitti', { id: e.id }); }
  ahirCevir() { const b = this.h.v.ahirBolme, q = this.s.inek.p; if (this.s.kapi.ahir && !this.s.inek.yok && Math.abs(q[0] - b.x0) < 1.15 && q[2] > b.kapi0 - .6 && q[2] < b.kapi1 + .6) { this.de('red', { neden: 'kapi_dolu' }); return; } this.kapiAhir(!this.s.kapi.ahir, 'sen'); }
  kapiAhir(acik, kim) { this.s.kapi.ahir = acik; kayit(this, acik ? 'ahir_ac' : 'ahir_kapa', { kim }); this.h.ahirKapi.kapali = !acik; if (acik) { this.s.inek.kapiKim = kim === 'inek' ? 'sen' : kim; this.s.inek.kapiI = this.aktor; } this.de('ahir_kapi', { acik, kim, p: this.h.v.istasyonlar.ahir_kapi.p }); }
  yolcuKaldir(neden) { return yolcuKaldir(this, neden); }
  duvardan(p, r) { it(p, r, this.h.kutular, true, .2, 1.4); p[0] = kis(p[0], -4.7, 4.7); }
  sersemlet(o, sure, tur) {
    if (o.olu > 0 || o.sersem > .3 && tur !== 'dustu') return; if (this.yarala(o, this.d.olum.zarar[tur] ?? 0, tur)) return; o.sersem = sure; o.sersemTur = tur; o.kul = null; o.cek = false; o.kilavuz = null; this.de('sersem', { i: o.i, tur }); gurultu(this, o.p, .35, 5, 'sen', o.i); const e = o.el && this.esya(o.el);
    if (o.tablet) { if (o.tabAc) tabletDusur(this, o); else if (tur !== 'kondu' && this.r.sans(this.d.tablet.catlak)) tabletKir(this, o.tablet, o.p, o.i); }
    if (e?.tur === 'kupa' && e.dolu) { e.dolu = false; if (this.r.sans(.35) && o.tablet) tabletKir(this, o.tablet, o.p, o.i); this.de('kahve_dokuldu', { i: o.i }); dok(this, [o.p[0] + Math.sin(o.govde) * .5, o.p[1] + .8, o.p[2] + Math.cos(o.govde) * .5], 'sen', o.i); }
    if (e && tur !== 'carpti' && tur !== 'kondu') { o.el = null; e.el = null; e.p = [o.p[0], o.p[1] + .9, o.p[2]]; e.v = [this.r.ara(-1.5, 1.5), 1.5, this.r.ara(-1.5, 1.5)]; e.havada = true; e.dis = o.yer === 'dis' || undefined; this.de('birakti', { i: o.i, id: e.id, tur: e.tur }); }
  }
  yercekimiGeldi() { savur(this, 'halka', this.s.sonSalter?.k === 'yercekimi' ? this.s.sonSalter.i : null); for (const o of this.s.oy) if (o.yer === 'ic' && o.p[1] > .9) o.dususte = true; for (const y of this.s.yolcu) if (y.hal !== 'uyur' && y.yer !== 'ist' && y.p[1] > .4) { y.uyan += .45; y.uyanKim = 'sen'; y.uyanI = this.s.sonSalter?.i ?? null; } }
  sarsildi(g) { if (g >= .9) for (const o of this.s.oy) if (o.yer === 'ic' && o.koltuk == null && o.kapsul == null && !yercekimsiz(this)) this.sersemlet(o, .8, 'sarsildi'); if (g > .5) { for (const y of ayakta(this)) { y.uyan += this.d.yolcu.sarsUyan * g * .6; y.uyanKim = 'uzay'; } if (this.r.sans(this.d.yolcu.sarsUyan * .6) && this.s.evre === 'yol') this.yolcuKaldir('sarsinti'); } }
  /** Eşya bir yere çarptı (görüntüdeki fizik ya da çekirdeğin basit fiziği bildirir). */
  carpma(id, hiz) {
    const e = this.esya(id); if (!e || hiz < 2.5) return; const i = e.atan ? e.atan - 1 : null; gurultu(this, e.p, Math.min(.6, hiz * .07), 5, 'sen', i); this.de('carpma', { id, tur: e.tur, hiz, p: [...e.p] }); if (e.tur === 'tablet' && hiz > this.d.tablet.kirikHiz && this.r.sans(.6)) tabletKir(this, e, e.p, i);
    if (e.tur === 'kupa' && e.dolu) { e.dolu = false; dok(this, e.p, e.atan ? 'sen' : 'uzay', i); }
    if (e.atan) { for (const y of this.s.yolcu) if (y.hal !== 'uyur' && uz2(y.p, e.p) < .8) { y.uyan += .5; y.uyanKim = 'sen'; y.uyanI = i; } }
  }
  // ---- can, ölüm, yolcu bedeni ----
  /** true dönerse öldü. */
  yarala(o, n, neden) { if (this.tahmin || !(n > 0) || o.olu > 0) return false; o.can -= n; o.canT = this.d.olum.iyilesBekle; if (o.can > 0) return false; this.olum(o, neden); return true; }
  elindekiniBirak(o) { if (o.hat) hatBirak(this, o); for (const k of ['el', 'kemer']) { const e = o[k] && this.esya(o[k]); o[k] = null; if (!e) continue; e.el = e.kemer = null; const p = o.yer === 'ist' ? this.h.v.istasyonlar.hava_kilidi.dur : o.p; e.dis = o.yer === 'dis' || undefined; e.p = [p[0], p[1] + .9, p[2]]; e.v = [this.r.ara(-1, 1), 1, this.r.ara(-1, 1)]; e.havada = true; this.de('birakti', { i: o.i, id: e.id, tur: e.tur }); } o.kul = null; o.cek = false; o.kilavuz = null; o.hedef = null; }
  olum(o, neden) { this.elindekiniBirak(o); tabletDusur(this, o); o.ip = o.ucus = false; o.koltuk = null; o.kapsul = null; o.can = 0; o.sersem = 0; o.sersemTur = null; o.olu = this.d.olum.bekle; o.olumNeden = neden; this.s.olum = (this.s.olum ?? 0) + 1; this.s.olumler = [...(this.s.olumler ?? []), { i: o.i, neden, ly: Math.round(this.s.ly * 100) / 100 }].slice(-24); this.de('oldu', { i: o.i, neden, p: [...o.p] }); }
  /** Geminin ortak canı: henüz kimsenin bedenine girmediği yolcu sayısı. */
  kalanYolcu() { return this.s.yolcu.reduce((a, y) => a + (y.gitti || y.yabanci ? 0 : 1), 0); }
  yolcudanUyan(o) {
    const s = this.s, L = s.yolcu.filter(y => !y.gitti && !y.yabanci), U = L.filter(y => y.hal === 'uyur'), y = this.r.sec(U.length ? U : L); o.olu = 0; if (!y) { this.bitir('yolcu'); return; }
    const k = this.h.kapsuller[y.no - 1], uy = y.hal === 'uyur'; for (const q of s.oy) if (q.kilavuz === y.no) q.kilavuz = null; y.gitti = true; y.hal = 'uyur'; const p = uy ? k.dur : y.p; y.p = [...k.p]; y.el = null; y.is = null; s.gitti.push(y.no);
    Object.assign(o, { yer: 'ic', p: [p[0], 0, p[2]], v: [0, 0, 0], can: this.d.olum.can, canT: 0, beden: 'yolcu', no: y.no, giysi: false, tablet: null, tabAc: false, hava: 0, kahve: 0, yerde: true, sersem: 1.3, sersemTur: 'uyandi', govde: k.p[0] > 0 ? -Math.PI / 2 : Math.PI / 2, dususte: false, tok: 60 });
    const n = this.kalanYolcu(); this.de('yolcudan_uyandi', { i: o.i, no: y.no, kalan: n, p: [...o.p] }); if (n <= 0) this.bitir('yolcu');
  }
  /** Geminin havası bitti: içeridekiler boğulur; ayakta kimse kalmazsa sefer biter (havasız gemide uyanmanın anlamı yok). */
  havasiz(dt) { if (!this.s.acilTup) { this.s.acilTup = true; this.s.oks = this.d.oksijen.tup; this.de('acil_tup', {}); this.mesaj('o_acil_tup'); return; } /* tek yedek tüp: ilk bitişte bir kez */ const L = this.s.oy.filter(o => o.yer !== 'yok'); if (this.s.evre === 'uyku' && this.s.uyku.hal === 'gec' || this.s.evre === 'varis') return; for (const o of L) if (o.yer === 'ic') this.yarala(o, this.d.olum.havasiz * dt, 'havasiz'); if (L.every(o => o.olu > 0)) this.bitir('oksijen'); }
  // ---- oyuncu gelir, gider ----
  oyuncuAyril(i) { const o = this.s.oy[i]; if (!o || o.yer === 'yok') return; this.elindekiniBirak(o); o.sersem = 0; o.bagli = false; o.donus = o.yer; o.yer = 'yok'; o.v = [0, 0, 0]; o.hiz = 0; this.de('ayrildi', { i, p: [...o.p] }); }
  /** yeni: yerini kaybetti ya da başka biri geldi, mürettebat bedeniyle baştan başlar. */
  oyuncuDon(i, yeni) { const o = this.s.oy[i]; if (!o || o.yer !== 'yok') return; if (yeni) { Object.assign(o, oyuncuKur(i, [0, 0, 0])); this.yerles(o); } else { o.bagli = true; o.yer = o.donus === 'ist' && this.s.ist ? 'ist' : 'ic'; if (o.donus === 'dis' || o.donus === 'ist' && !this.s.ist) o.p = [...this.h.v.istasyonlar.hava_kilidi.dur]; delete o.donus; } this.de('geldi', { i }); }
  oyuncuEkle() { const i = this.s.oy.length; this.s.oy.push(oyuncuKur(i, [0, 0, 0])); this.yerles(this.s.oy[i]); this.de('geldi', { i }); return i; }
  /** Başlangıç yeri: istasyon salonu ya da (sefer yoldaysa) köprü. */
  yerles(o) { const i = o.i, B = this.h.v.ist?.baslangic; if (this.s.evre === 'istasyon' && B) { o.yer = 'ist'; o.p = [B[0] - (i % 2) * 1.1, 0, B[2] + (i >> 1) * 1.1]; o.yaw = Math.PI / 2; o.govde = -Math.PI / 2; o.giysi = false; o.tablet = null; } else { o.yer = 'ic'; o.p = [i * .9 - (i > 2 ? 3.6 : 0), 0, -23]; o.giysi = true; o.tablet = yeniTablet(); } }
  disariCik(o) { if (this.s.evre === 'varis') { gezegeneCik(this, o); return; } o.yer = 'dis'; const g = this.h.v.dis.giris; o.p = [g[0], g[1] + .3, g[2] + .8]; o.v = [0, 0, 0]; o.hava = this.d.eva.hava; o.kul = null; o.ucus = false; this.de('disari', { i: o.i, ip: !!o.ip }); if (!o.giysi) { kayit(this, 'vakum', { kim: this.s.hk.kim ?? 'gemi', i: this.s.hk.i, h: o.i }); suc(this, 'sen', this.s.hk.i === o.i ? 'vakum_kendi' : 'vakum', { i: this.s.hk.i ?? o.i }); this.yarala(o, 999, 'vakum'); } else this.M.eva.evaCikti?.(this, o); if (o.giysi && this.s.hk.zor) { o.v = [this.d.eva.savur, 0, 0]; if (!o.ip) { o.ucus = true; this.de('ipsiz', { i: o.i }); } } }
  /** Dışarıdan kilit odasına girer. zorla: doğrudan geçide (oda bağlı değilken, testte). */
  iceriGir(o, zorla) { o.yer = 'ic'; o.ucus = false; o.govde = -Math.PI / 2; o.p = zorla ? [...this.h.v.istasyonlar.hava_kilidi.dur] : [7.45, .1, -2]; for (const k of [o.el, o.kemer]) { const e = k && this.esya(k); if (e) e.dis = undefined; } o.v = [0, 0, 0]; o.kul = null; this.de('iceri', { i: o.i, zorla }); }
  bitir(neden) { if (this.s.bitti) return; this.s.bitti = { neden, kazandi: false }; this.de('kaybetti', { neden }); }
  kazan() { const s = this.s; if (s.bitti) return; s.ly = 0; s.bitti = { neden: 'varis', kazandi: true, son: s.son ?? 'koy' }; this.de('kazandi', {}); }
  sonuc() { const s = this.s, u = s.suc, say = {}, cok = s.oy.length > 1; for (const x of u.liste) { const k = x.kim + ':' + x.neden + ':' + (cok && x.i != null ? x.i : ''); say[k] = (say[k] ?? 0) + 1; } return { ly: Math.round(s.ly * 100) / 100, kazandi: !!s.bitti?.kazandi, teslim: teslim(this), zincir: s.enZincir ?? null, kurtar: s.evaKurtar ?? [], neden: s.bitti?.neden, son: s.bitti?.son ?? null, yol: s.rota?.yol ?? [], gel: Object.keys(s.gel ?? {}), atilan: s.atilan, fidan: { evre: s.fidan.evre, can: Math.round(s.fidan.can), oldu: s.fidan.hal === 'oldu', neden: s.fidan.neden ?? null }, yiyen: s.yiyen, inek: !s.inek.yok, hayvan: (s.hayvan ?? []).map(h => h.tur), toplam: s.toplam ?? {}, tohum: s.tohum, gunluk: s.gunluk, deste: s.deste, bi: s.bi, evre: s.evre, gordu: Object.keys(s.gordu), olumler: s.olumler ?? [], sen: u.sen, inekS: u.inek, yolcu: u.yolcu, uzay: u.uzay, sure: Math.round(s.bt), yatirilan: s.yatirilan, govde: Math.max(0, Math.round(s.govde)), olum: s.olum ?? 0, kalan: this.kalanYolcu(), satirlar: Object.entries(say).sort((a, b) => b[1] - a[1]).map(([k, n]) => { const [kim, neden, i] = k.split(':'); return { kim, neden, n, i: i ? +i : null }; }) }; }
  sorunlar() { return sorunlar(this); } inekAgiz() { return inekAgiz(this.s.inek); }
  /** Bir sabit adım (1/60). girdiler[i] = {ileri,yan,dikey,kos,zipla,yaw,pitch,goz,bak,kullan,tut,firlat,kemer} */
  adim(dt, girdiler = []) {
    const s = this.s; if (s.bitti) return; s.t += dt; s.bt += dt; const gv0 = s.govde; if ((s.baskiT = (s.baskiT ?? 0) - dt) <= 0) { s.baskiT = .5; tempoBak(this, sorunlar(this)); const L = sorunlar(this); s.baski = L.filter(x => x.onem > 35).length; s.baskiL = s.baski; tabletAdim(this, dt, L); } else tabletAdim(this, dt); // baskı: kartopu freni
    s.oy.forEach((o, i) => { this.aktor = i; oyuncuAdim(this, o, girdiler[i] ?? {}, dt); }); this.aktor = null; if (s.bitti) return;
    for (const o of s.oy) if (o.yer === 'dis' && !(o.olu > 0)) { const e = o.hava; o.hava = Math.max(0, o.hava - dt); if (e >= 60 && o.hava < 60) this.de('hava_az', { i: o.i }); if (o.hava <= 0) { if (e > 0) suc(this, 'sen', 'hava_bitti', { i: o.i }); this.yarala(o, this.d.olum.giysiHavasiz * dt, 'hava'); } }
    if (s.evre === 'istasyon' || s.ist) istAdim(this, dt); if (s.kalkis) kalkisAdim(this, dt);
    if (s.uyku) { uykuAdim(this, dt); if (s.uyku?.hal === 'gec') { s.sarsinti = 0; return; } } 
    if (s.ucus) { this.M.ucus.ucusAdim(this, dt); if (s.bitti) return; } bolgeAdim(this, dt); kilitAdim(this, dt); disAdim(this, dt); this.M.eva.evaAdim(this, dt); sistemAdim(this, dt); if (s.evre !== 'istasyon' && s.evre !== 'kalkis' && !s.inek.disarida) inekAdim(this, dt); yolcuAdim(this, dt); this.hm?.hayvanAdim(this, dt); this.esyaAdim(dt); if (s.govde < gv0) s.govde -= (gv0 - s.govde) * (this.d.tempo.zarar[Math.min(4, this.kisiSay()) - 1] * this.d.tempo.bolge[Math.min(5, s.bi)] - 1); /* kalabalık ekipte ve ileri bölgelerde gövde daha çabuk aşınır */ seferAdim(this, dt);
  }
  esyaAdim(dt) {
    const s = this.s, uc = yercekimsiz(this);
    for (const e of [...s.esya]) {
      if (e.el) { const o = s.oy[e.el - 1]; e.p = [o.p[0] + Math.sin(o.govde) * .4, o.p[1] + .75, o.p[2] + Math.cos(o.govde) * .4]; e.dis = o.yer === 'dis' || undefined; e.px = o.yer === 'px' || undefined; if (e.tur === 'kupa' && e.dolu && uc && o.yer === 'ic') { e.dolu = false; this.de('kahve_dokuldu', { i: o.i }); dok(this, e.p, 'sen', o.i); } continue; }
      if (e.kemer) { const o = s.oy[e.kemer - 1]; e.p = [o.p[0], o.p[1] + .5, o.p[2]]; continue; }
      if (e.px) { e.v[1] -= 9.8 * dt; for (let i = 0; i < 3; i++) e.p[i] += e.v[i] * dt; const y = zemin(this, e.p[0], e.p[2]) + .1; if (e.p[1] < y) { e.p[1] = y; e.v = [0, 0, 0]; } continue; } if (e.dis) { disEsya(this, e, dt); continue; } if (this.fizik || e.yolcu) continue;
      if (uc && !e.havada) { e.havada = true; e.v = [this.r.ara(-.2, .2), this.r.ara(.1, .4), this.r.ara(-.2, .2)]; }
      if (!e.havada) continue; const h = Math.hypot(...e.v); e.v[1] -= 9.8 * s.g * dt; for (let i = 0; i < 3; i++) e.p[i] += e.v[i] * dt; const v = [...e.v];
      if (it(e.p, .15, this.h.kutular, false, e.p[1] - .1, e.p[1] + .1)) e.v = e.v.map(x => x * -.3); e.p[0] = kis(e.p[0], -4.8, 4.8); e.p[2] = kis(e.p[2], -29.7, 45.7); if (e.p[1] > 3.4) { e.p[1] = 3.4; e.v[1] *= -.4; }
      if (e.p[1] <= .1) { e.p[1] = .1; if (h > 2.5) this.carpma(e.id, h); e.v = e.v.map(x => x * .4); e.v[1] = Math.abs(v[1]) > 2 ? -v[1] * .25 : 0; if (!uc && Math.hypot(...e.v) < .4) { e.havada = false; e.v = [0, 0, 0]; e.atan = null; } }
    }
  }
}
