// Geminin dışındaki tamir işleri (s.disIs): panel, bobin, göze, levha, anten, motor memesi. Hareket, ip, el ele ve ganimet `eva/` modülünde. Sayılar denge.json `eva`.
import { uz3 } from './geo.js';
import { kayit, suc, yercekimsiz } from './sistemler.js';
import { odada } from './kilit.js';

/** gerek: elde olması gereken parça. iki: ikinci kişi çok hızlandırır. hizli: elde bu varsa yarı süre. */
export const ISLER = { panel_temizle: {}, panel_temizle2: {}, bobin: { hizli: 'anahtar' }, goze: { gerek: 'goze', iki: 1 }, levha: { gerek: 'levha', iki: 1 }, anten: { cevir: 1 }, meme: { hizli: 'anahtar' } };
export const DEGISEN = ['goze', 'levha', 'anten', 'meme', 'panel_temizle2'];
/** Bu dış parça şu an bozuk mu (etkisi sürer). */
export const disBozuk = (O, id) => !!O.s.disIs[id] && !O.s.disIs[id].tamam;
export function evaAc(O, id) {
  const s = O.s; if (s.disIs[id] && !s.disIs[id].tamam) return; s.disIs[id] = { tamam: false, t: 0 }; s.sonEva = id;
  if (id === 'anten') Object.assign(s.disIs.anten, { aci: 0, hedef: Math.round(O.r.ara(95, 300)), dur: 0 }); if (id === 'bobin') s.bobin = false; if (id === 'panel_temizle2' && s.temiz > .7) s.temiz = .6;
  O.de('eva_acildi', { id });
}
/** Üst üste aynı iş gelmesin diye listeden seçer. */
export function evaSec(O, L = DEGISEN) { const B = L.filter(k => k !== O.s.sonEva && !disBozuk(O, k)), k = O.r.sec(B.length ? B : L); O.s.evaSec = k; evaAc(O, k); return k; }
/** Antenin sinyali, yüzde. Yalnız tabletten okunur. */
export function sinyal(O) { const x = O.s.disIs.anten; if (!x || x.tamam) return 100; const d = Math.abs(((x.aci - x.hedef) % 360 + 540) % 360 - 180); return Math.round(Math.max(3, 100 - d * 1.15)); }
/** Durakta enkaz parçasıyla değiştirilebilecek bozuk dış parça (yoksa null). Yenilik montajı sürerken sıra ona gelmez. */
export function onarAday(O) { const s = O.s; if (s.evre !== 'durak' || !s.eva?.id || s.ayril || s.insa || s.eva.montaj || !(s.parca > 0) || s.eva.t > (s.eva.sure ?? 300) - 75 /* geç kalınca yeni iş açma */ || s.oylama?.gelisim || !O.M.eva.evaMontaj) return null; return ['meme', 'goze', 'levha', 'anten'].find(k => disBozuk(O, k)) ?? null; }
export const onarYeri = O => { const g = O.h.v.dis.giris; return [g[0] + .5, g[1] + 2, g[2]]; };
export const bitti = (O, id) => { const s = O.s, x = s.disIs[id]; x.tamam = true; x.t = 1; if (id.startsWith('panel')) s.temiz = Math.min(1, s.temiz + .35); else if (id === 'bobin') { s.bobin = true; O.de('onarildi', { k: 'bobin', p: O.h.v.dis.hedefler[id] }); } else if (id === 'levha') { s.govde = Math.min(100, s.govde + O.d.eva.levhaGovde); s.yama = []; } O.de('eva_tamam', { id }); };

export function disAdaylar(O, o, ek) {
  const s = O.s, H = O.h.v.dis, D = O.d.eva, e = o.el && O.esya(o.el), t = e?.tur;
  const oa = onarAday(O); if (oa) ek('onar_al', onarYeri(O), ['et_onar_al', { k: 'yd_' + oa }], .8, 'pull_lever', () => { if (onarAday(O) !== oa) return; s.parca--; O.M.eva.evaMontaj(O, 'onar:' + oa, { kisi: O.kisiSay() }); }, { erisim: 2.9, yakin: 1.5, onem: .1 });
  for (const [id, x] of Object.entries(s.disIs)) {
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
export function savrul(O, o, v) { for (let i = 0; i < 3; i++) o.v[i] += v[i]; O.sersemlet(o, 1.1, 'savruldu'); }
/** İçeride motor ya da halka çalıştı: dışarıdakiler savrulur. */
export function savur(O, neden, i) {
  const L = O.s.oy.filter(o => o.yer === 'dis' && !(o.olu > 0)); if (!L.length || O.tahmin) return; const g = O.d.eva.savur;
  for (const o of L) { if (neden === 'motor') savrul(O, o, [O.r.ara(-1, 1), O.r.ara(-.5, 1.2), g]); else { const m = Math.hypot(o.p[0], o.p[1]) || 1; savrul(O, o, [o.p[0] / m * g * .8 - o.p[1] / m * g * .4, o.p[1] / m * g * .8 + o.p[0] / m * g * .4, O.r.ara(-1.5, 1.5)]); } }
  suc(O, 'sen', 'savurdu', { i: i ?? null }); kayit(O, 'savurdu', { i: i ?? null, h: L[0].i }); O.de('savurdu', { neden, i: i ?? null, kisi: L.length });
}
export function disAdim(O, dt) {
  const s = O.s, D = O.d.eva; if (O._motorB) { O._motorB = false; if (s.motor.yan) savur(O, 'motor', s.motor.i); }
  for (const o of s.oy) { if (o.ip && o.yer === 'ic' && !odada(o) && o.p[0] < 2) { o.ip = false; O.de('ip_cozuldu', { i: o.i }); } if (o.yer === 'dis' && !(o.olu > 0) && s.motor.yan) { o.v[2] += D.motorIvme * dt; if (disAlev(o)) O.yarala(o, 45 * dt, 'yandi'); } }
  const A = s.disIs.anten; if (A && !A.tamam) { A.dur += dt; if (A.dur > 2 && sinyal(O) >= 88) bitti(O, 'anten'); }
  for (const y of [...(s.yama ?? [])]) if ((y.t -= dt) <= 0) { s.yama.splice(s.yama.indexOf(y), 1); if (s.delik.length < 5 && !s.uyku) { const d = { id: ++s.sayac, p: y.p, t: 0 }; s.delik.push(d); O.de('delik', { id: d.id, p: d.p }); O.mesaj('o_yama_atti'); } }
  if ((s.yama?.length ?? 0) >= D.yamaSinir && !s.disIs.levha && s.evre === 'yol') { evaAc(O, 'levha'); O.mesaj('o_yama_cok'); }
}
const disAlev = o => o.p[2] > 94 && Math.hypot(o.p[0], o.p[1]) < 9;
/** Dışarıda süzülen eşya: sürtünme yok, uzaklaşınca kaybolur. */
export function disEsya(O, e, dt) { for (let i = 0; i < 3; i++) e.p[i] += e.v[i] * dt; const k = Math.exp(-dt * .05); e.v = e.v.map(x => x * k); if (uz3(e.p, O.h.v.dis.giris) > O.d.eva.kayip) O.esyaSil(e); }
