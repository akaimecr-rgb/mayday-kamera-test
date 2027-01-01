// Dışarısı: tamir işleri (s.eva), savrulma, ip, süzülen eşya. Sayılar denge.json `eva`.
import { uz3 } from './geo.js';
import { kayit, suc, yercekimsiz } from './sistemler.js';
import { odada } from './kilit.js';

/** gerek: elde olması gereken parça. iki: ikinci kişi çok hızlandırır. hizli: elde bu varsa yarı süre. */
export const ISLER = { panel_temizle: {}, panel_temizle2: {}, bobin: { hizli: 'anahtar' }, goze: { gerek: 'goze', iki: 1 }, levha: { gerek: 'levha', iki: 1 }, anten: { cevir: 1 }, meme: { hizli: 'anahtar' } };
export const DEGISEN = ['goze', 'levha', 'anten', 'meme', 'panel_temizle2'];
/** Bu dış parça şu an bozuk mu (etkisi sürer). */
export const disBozuk = (O, id) => !!O.s.eva[id] && !O.s.eva[id].tamam;
export function evaAc(O, id) {
  const s = O.s; if (s.eva[id] && !s.eva[id].tamam) return; s.eva[id] = { tamam: false, t: 0 }; s.sonEva = id;
  if (id === 'anten') Object.assign(s.eva.anten, { aci: 0, hedef: Math.round(O.r.ara(95, 300)), dur: 0 }); if (id === 'bobin') s.bobin = false; if (id === 'panel_temizle2' && s.temiz > .7) s.temiz = .6;
  O.de('eva_acildi', { id });
}
/** Üst üste aynı iş gelmesin diye listeden seçer. */
export function evaSec(O, L = DEGISEN) { const kart = [O.s.bi, O.s.bi + 1].flatMap(b => O.s.deste.olay[b] ?? []).map(a => O.V.olay[a]?.eva), B = L.filter(k => k !== O.s.sonEva && !disBozuk(O, k) && !kart.includes(k)), k = O.r.sec(B.length ? B : L); O.s.evaSec = k; evaAc(O, k); return k; }
/** Antenin sinyali, yüzde. Yalnız tabletten okunur. */
export function sinyal(O) { const x = O.s.eva.anten; if (!x || x.tamam) return 100; const d = Math.abs(((x.aci - x.hedef) % 360 + 540) % 360 - 180); return Math.round(Math.max(3, 100 - d * 1.15)); }
const bitti = (O, id) => { const s = O.s, x = s.eva[id]; x.tamam = true; x.t = 1; if (id.startsWith('panel')) s.temiz = Math.min(1, s.temiz + .35); else if (id === 'bobin') { s.bobin = true; O.de('onarildi', { k: 'bobin', p: O.h.v.dis.hedefler[id] }); } else if (id === 'levha') { s.govde = Math.min(100, s.govde + O.d.eva.levhaGovde); s.yama = []; } O.de('eva_tamam', { id }); };

export function disAdaylar(O, o, ek) {
  const s = O.s, H = O.h.v.dis, D = O.d.eva, e = o.el && O.esya(o.el), t = e?.tur;
  for (const q of s.oy) if (q !== o && q.yer === 'dis' && !(q.olu > 0) && q.ucus) ek('tut_' + q.i, [q.p[0], q.p[1] + .8, q.p[2]], ['et_yakala'], 0, 'push_button', () => { q.ucus = false; q.v = [...o.v]; q.sersem = 0; O.de('yakalandi', { i: o.i, kim: q.i }); }, { erisim: 3.2, yakin: 3.2, onem: .3 });
  for (const [id, x] of Object.entries(s.eva)) {
    if (x.tamam) continue; const J = ISLER[id] ?? {}, p = H.hedefler[id]; if (!p) continue; const yer = { erisim: D.erisim, yakin: D.erisim };
    if (J.gerek && t !== J.gerek && !s.oy.some(q => q !== o && q.kul?.id === 'eva_' + id)) { ek('eva_' + id, p, ['et_gerek_' + J.gerek], 0, null, null, yer); continue; }
    const m = id.startsWith('panel') ? [s.bolge === 'buz' ? 'et_kazi' : 'et_temizle'] : ['et_eva_' + id];
    ek('eva_' + id, p, m, 0, 'repair', null, { ...yer, surekliYap: dt => {
      if (id === 'anten') { x.aci = (x.aci + D.anten * dt) % 360; x.dur = 0; o.kul = { id: 'eva_anten', t: x.aci / 360, sure: 1, tur: 'repair' }; return; }
      if (id === 'bobin' && s.sis.kalkan.acik && !s.sis.kalkan.bozuk && x.t > .12) { savrul(O, o, [1.5, 1, 0]); suc(O, 'sen', 'bobin_carpti', { i: s.sonSalter?.k === 'kalkan' ? s.sonSalter.i : o.i }); O.de('carpildi', { k: 'kalkan', p }); return; }
      const n = s.oy.filter(q => q.yer === 'dis' && q !== o && q.kul?.id === 'eva_' + id).length; x.t += dt / (D.is[id] ?? 10) * (J.hizli && t === J.hizli ? 1.8 : 1) * (o.kahve > 0 ? 1.25 : 1) * (J.iki && n ? D.iki / (n + 1) : 1);
      o.kul = { id: 'eva_' + id, t: Math.min(1, x.t), sure: 1, tur: 'repair' }; if (x.t >= 1) { o.kul = null; o.basiliydi = true; if (J.gerek) { const w = t === J.gerek ? o : s.oy.find(q => q.el && O.esya(q.el)?.tur === J.gerek && q.yer === 'dis'); if (w) { O.esyaSil(O.esya(w.el)); w.el = null; } } O.de('bitti', { id: 'eva_' + id, tur: 'repair' }); bitti(O, id); }
    } });
  }
}
/** Tek kişiyi savurur; ipsizse kontrolsüz uçar. */
export function savrul(O, o, v) { for (let i = 0; i < 3; i++) o.v[i] += v[i]; O.sersemlet(o, 1.1, 'savruldu'); if (!o.ip) { o.ucus = true; O.de('ipsiz', { i: o.i }); } }
/** İçeride motor ya da halka çalıştı: dışarıdakiler savrulur. */
export function savur(O, neden, i) {
  const L = O.s.oy.filter(o => o.yer === 'dis' && !(o.olu > 0)); if (!L.length || O.tahmin) return; const g = O.d.eva.savur;
  for (const o of L) { if (neden === 'motor') savrul(O, o, [O.r.ara(-1, 1), O.r.ara(-.5, 1.2), g]); else { const m = Math.hypot(o.p[0], o.p[1]) || 1; savrul(O, o, [o.p[0] / m * g * .8 - o.p[1] / m * g * .4, o.p[1] / m * g * .8 + o.p[0] / m * g * .4, O.r.ara(-1.5, 1.5)]); } }
  suc(O, 'sen', 'savurdu', { i: i ?? null }); kayit(O, 'savurdu', { i: i ?? null, h: L[0].i }); O.de('savurdu', { neden, i: i ?? null, kisi: L.length });
}
export function disAdim(O, dt) {
  const s = O.s, D = O.d.eva, g = O.h.v.dis.giris; if (O._motorB) { O._motorB = false; if (s.motor.yan) savur(O, 'motor', s.motor.i); }
  for (const o of s.oy) {
    if (o.ip && o.yer === 'ic' && !odada(o) && o.p[0] < 2) { o.ip = false; O.de('ip_cozuldu', { i: o.i }); } if (o.yer !== 'dis') { o.ucus = false; if (o.yer !== 'ic') o.ip = false; continue; } if (o.olu > 0) continue;
    if (s.motor.yan) { o.v[2] += D.motorIvme * dt;  if (disAlev(o)) O.yarala(o, 45 * dt, 'yandi'); }
    if (o.ucus && Math.hypot(...o.v) < 1.1) { o.ucus = false; } if (uz3(o.p, g) > D.kayip) { o.olumUzak = true; suc(O, 'sen', 'uzaya', { i: o.i }); O.olum(o, 'uzay'); }
  }
  const A = s.eva.anten; if (A && !A.tamam) { A.dur += dt; if (A.dur > 2 && sinyal(O) >= 88) bitti(O, 'anten'); }
  for (const y of [...(s.yama ?? [])]) if ((y.t -= dt) <= 0) { s.yama.splice(s.yama.indexOf(y), 1); if (s.delik.length < 5 && !s.uyku) { const d = { id: ++s.sayac, p: y.p, t: 0 }; s.delik.push(d); O.de('delik', { id: d.id, p: d.p }); O.mesaj('o_yama_atti'); } }
  if ((s.yama?.length ?? 0) >= D.yamaSinir && !s.eva.levha && s.evre === 'bolge') { evaAc(O, 'levha'); O.mesaj('o_yama_cok'); }
}
const disAlev = o => o.p[2] > 94 && Math.hypot(o.p[0], o.p[1]) < 9;
/** Dışarıda süzülen eşya: sürtünme yok, uzaklaşınca kaybolur. */
export function disEsya(O, e, dt) { for (let i = 0; i < 3; i++) e.p[i] += e.v[i] * dt; const k = Math.exp(-dt * .05); e.v = e.v.map(x => x * k); if (uz3(e.p, O.h.v.dis.giris) > O.d.eva.kayip) O.esyaSil(e); }
/** Dışarı işine giden yol, sırayla: giysi, parça, ip, kilit. {p, k} (k: işaretin yanında yazan ad) */
export function evaYol(O, o, id) {
  const I = O.h.v.istasyonlar, s = O.s, e = o.el && O.esya(o.el), J = ISLER[id] ?? {}; if (odada(o)) return { p: s.hk.dis > .8 ? [7.9, 1, -2] : I.kilit_oda.p, ad: s.hk.dis > .8 ? 'cik' : 'kilit_oda' }; if (!o.giysi) return { p: I.giysi.p, ad: 'giysi' };
  if (J.gerek && e?.tur !== J.gerek && !s.oy.some(q => q.el && O.esya(q.el)?.tur === J.gerek)) return { p: I[J.gerek + '_al'].p, ad: J.gerek + '_al' }; if (!o.ip) return { p: I.ip.p, ad: 'ip' }; if (!yercekimsiz(O)) return null; return { p: s.hk.ic > .6 ? [5.9, 1, -2] : I.hava_kilidi.p, ad: s.hk.ic > .6 ? 'oda' : 'hava_kilidi' };
}
