// Tablet: herkeste bir tane. `o.tablet` = {pil, kir} (cepte), `o.tabAc` elde açık, `o.sayfa`. Düşünce `s.esya`da sıradan eşyadır (tur 'tablet', pil, kir). Geçitteki raf `s.raf` şarj eder, kırığı yavaşça onarır.
import { uz3 } from './geo.js';
import { kayit, kilitliSis, salter, suc, motorYak, SISLER } from './sistemler.js';
import { kolNe } from './bolge.js';
import { kilitIste } from './kilit.js';
import { hatBirak } from './istasyon.js';
import { oyVer } from './rota.js';

/** Girdideki `tb` sayısı bu listenin sırasıdır (ağdan bir bayt gider). */
export const KOMUT = ['', 'ac', 'kapat', 'sayfa0', 'sayfa1', 'sayfa2', 'sayfa3', 'sayfa4', 'sayfa5', ...SISLER.map(k => 'sis_' + k), 'ahir', 'hk_ic', 'hk_dis', 'hk_zor', ...['rota', 'gelisim', 'kirilma'].flatMap(t => [0, 1, 2, 3].map(i => `oy_${t}_${i}`))];
export const SAYFA = ['rota', 'guc', 'gelisim', 'harita', 'kapi', 'kayit'];
export const yeniTablet = (pil = 100) => ({ pil, kir: false });
export const calisan = o => !!o.tablet && !o.tablet.kir && o.tablet.pil > 0;
const IRI = { sondurucu: 1, kutu: 1, kablo_makara: 1, saman: 1, goze: 1, levha: 1 };
export const iriMi = t => !!IRI[t];

export function tabletKur(O) { const s = O.s, D = O.d.tablet; s.kayit = []; s.raf = [0, 1, 2, 3].map(i => (i < D.yedek ? yeniTablet() : null)); }
/** Açık tableti tutabilir mi (elinde iri bir şey, iş, uyku yok). */
export function tutabilir(O, o) { const e = o.el && O.esya(o.el); return !(e && IRI[e.tur]) && !o.hat && !o.cek && !o.kilavuz && !o.tasi && o.kapsul == null && !(o.olu > 0) && !(o.sersem > 0); }
export function tabletKomut(O, o, kod) {
  const k = KOMUT[kod]; if (!k || O.tahmin) return; const red = neden => O.de('red', { neden, i: o.i }), s = O.s;
  if (k === 'kapat') { o.tabAc = false; return; }
  if (k === 'ac') { if (!o.tablet) return red('tablet_yok'); if (o.hat) hatBirak(O, o); if (!tutabilir(O, o)) return red('tablet_el'); o.tabAc = true; o.tabT = s.t; o.sayfa ??= 0; O.de('tablet_ac', { i: o.i }); return; }
  if (!o.tabAc) return; if (k.startsWith('sayfa')) { o.sayfa = +k[5]; return; }
  if (!calisan(o)) return red(o.tablet?.kir ? 'tablet_kirik' : 'tablet_bitik'); if (s.t - (o.tabB ?? -9) < O.d.tablet.islem) return; o.tabB = s.t; o.tabT = s.t;
  if (s.evre === 'istasyon' || s.evre === 'kalkis') return red('tablet_kalkis');
  if (k.startsWith('oy_')) { const [, t, n] = k.split('_'); oyVer(O, o, t, +n); return; } if (k.startsWith('sis_')) { const a = k.slice(4), q = kolNe(O, a); if (s.sis[q].bozuk) { red('sis_bozuk'); return; } salter(O, q, !s.sis[q].acik); if (q !== a) O.de('yanlis_kol', { k: a, q }); if (q === 'motor' && !s.sis.motor.acik && s.motor.yan) motorYak(O, false); }
  else if (k === 'ahir') O.ahirCevir(); else kilitIste(O, k.slice(3));
}
/** Cepteki ya da eldeki tablet düşer, eşya olur. */
export function tabletDusur(O, o, v) {
  const t = o.tablet; o.tabAc = false; if (!t || O.tahmin) return null; o.tablet = null; if (o.yer === 'ist') { o.tablet = t; return null; } // salonda eşya yok
  const e = O.esyaEkle({ id: 'tablet_' + (++O.s.sayac), tur: 'tablet', pil: t.pil, kir: t.kir, sahip: o.i, p: [o.p[0] + Math.sin(o.govde) * .3, o.p[1] + .8, o.p[2] + Math.cos(o.govde) * .3], v: v ?? [O.r.ara(-1, 1), 1, O.r.ara(-1, 1)], havada: true }); if (o.yer === 'dis') e.dis = true; else if (e.p[0] > 4.7) { e.p[0] = 4.5; } O.de('tablet_dustu', { i: o.i, id: e.id, p: [...e.p] }); return e;
}
/** Yerden tablet almak: doğrudan cebe girer; kendi tabletin varsa yer değiştirir. */
export function tabletTak(O, o, e) { const b = o.tablet, y = { pil: e.pil ?? 100, kir: !!e.kir }; if (b) { e.pil = b.pil; e.kir = b.kir; e.sahip = o.i; } else O.esyaSil(e); o.tablet = y; O.de('tablet_alindi', { i: o.i, takas: !!b }); }
export function tabletKir(O, t, p, i) { if (t.kir || O.tahmin) return; t.kir = true; O.de('tablet_kirildi', { p: [...p], i: i ?? null }); }
/** Dökülen kahve yakındaki açık ya da yerdeki tableti bozar. */
export function tabletIslat(O, p) { for (const o of O.s.oy) if (o.tablet && o.tabAc && o.yer === 'ic' && uz3([o.p[0], o.p[1] + .8, o.p[2]], p) < 1.1) tabletKir(O, o.tablet, o.p, o.i); for (const e of O.s.esya) if (e.tur === 'tablet' && !e.dis && uz3(e.p, p) < .9) tabletKir(O, e, e.p); }

export function tabletAdim(O, dt, L) {
  const s = O.s, D = O.d.tablet;
  for (const o of s.oy) { if (o.tablet === true) o.tablet = yeniTablet(); const t = o.tablet; if (!t) { o.tabAc = false; continue; } if (o.tabAc && !tutabilir(O, o)) o.tabAc = false; const e = t.pil; if (s.evre !== 'istasyon') t.pil = Math.max(0, t.pil - (o.tabAc ? D.acik : D.cep) * dt); if (e > 15 && t.pil <= 15) O.de('tablet_az', { i: o.i }); if (e > 0 && t.pil <= 0) O.de('tablet_bitti', { i: o.i }); }
  for (const t of s.raf) if (t) { if (t.kir) { t.on = (t.on ?? 0) + dt; if (t.on > D.tamir) { t.kir = false; t.on = 0; } } else t.pil = Math.min(100, t.pil + D.sarj * dt); }
  // yeni bir dert çıktı: cepteki tabletler öter
  if (L) { const y = L.filter(x => x.onem >= D.bipOnem).map(x => x.id), yeni = y.filter(k => !s.bipL?.includes(k)); s.bipL = y; if (yeni.length && !(s.t - (s.bipT ?? -99) < D.bip)) { s.bipT = s.t; const x = L.find(x => yeni.includes(x.id)); for (const o of s.oy) if (calisan(o) && o.yer !== 'yok' && !(o.olu > 0) && !o.tabAc) O.de('tablet_bip', { i: o.i, m: x.m }); } }
  // maymunun elindeki tablet: rastgele basar
  for (const n of O.hy?.L ?? []) { if (n.tur !== 'maymun' || n.el?.tur !== 'tablet' || n.el.kir) { n.tbT = null; continue; } n.tbT = (n.tbT ?? O.r.ara(...D.maymun) * .5) - dt; if (n.tbT > 0 || s.evre !== 'yol') continue; n.tbT = O.r.ara(...D.maymun);
    const K = ['isik', 'yercekimi', 'oksijen', 'kriyo', 'kalkan', 'motor'].filter(k => !s.sis[k].bozuk && !kilitliSis(O, k) && !(s.kasten ?? []).includes(k)); if (!K.length) continue; const k = O.r.sec(K); salter(O, k, !s.sis[k].acik, 'maymun'); suc(O, 'maymun', 'maymun_basti', { k }); O.de('hayvan', { ne: 'maymun_basti', id: n.id, tur: n.tur, p: [...n.p], k, i: null }); }
}
/** Rafta: bitik ya da kırık tableti bırak, dolusunu al. */
export function rafAday(O, o, ek) {
  const s = O.s, p = O.h.v.istasyonlar.raf?.p; if (!p || s.evre === 'istasyon') return; const t = o.tablet, dolu = s.raf.map((x, n) => (x && !x.kir ? n : -1)).filter(n => n >= 0).sort((a, b) => s.raf[b].pil - s.raf[a].pil)[0];
  if (!t) { if (dolu != null) ek('raf', p, ['et_raf_al', { n: Math.round(s.raf[dolu].pil) }], .7, 'push_button', () => { o.tablet = { pil: s.raf[dolu].pil, kir: false }; s.raf[dolu] = null; O.de('tablet_alindi', { i: o.i }); }, { yakin: 1.4, onem: .04 }); else ek('raf', p, ['et_raf_bos'], 0, null, null, { yakin: 1.4 }); return; }
  if (t.kir || t.pil < 70) { if (dolu != null && (t.kir || s.raf[dolu].pil > t.pil + 8)) ek('raf', p, [t.kir ? 'et_raf_degis' : 'et_raf_sarj', { n: Math.round(s.raf[dolu].pil) }], .9, 'push_button', () => { const y = s.raf[dolu]; s.raf[dolu] = t; t.on = 0; o.tablet = { pil: y.pil, kir: false }; O.de('tablet_alindi', { i: o.i, takas: true }); }, { yakin: 1.4, onem: .04 }); else { const b = s.raf.findIndex(x => !x); if (b >= 0) ek('raf', p, ['et_raf_koy'], .7, 'push_button', () => { s.raf[b] = t; t.on = 0; o.tablet = null; O.de('tablet_raf', { i: o.i }); }, { yakin: 1.4 }); } }
}
export { kayit };
