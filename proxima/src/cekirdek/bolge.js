// Bölge kuralları ve gemi kusurları. Her bölgenin kendi mekaniği var; sayılar bolge.json `kural`, kusurlar deste.json.
import { kis, uz2 } from './geo.js';
import { ariza, bozukMu, calisir, firtinaGel, sars, suc, salter, yercekimsiz, SISLER } from './sistemler.js';
import { gurultu, yabanciGel } from './yolcu.js';

const KARISAN = ['isik', 'yercekimi', 'oksijen', 'kriyo', 'kalkan'];
export const bolgeKural = O => O.s.bolge && O.V.bolge[O.s.bolge]?.kural;
/** Panodaki kolun gerçekte neyi açıp kapattığı (kusur ya da manyetik bulut karıştırır). */
export const kolNe = (O, k) => O.s.karisik?.[k] ?? k;
/** İstenen sistemi oynatan kolun adı. */
export const neKol = (O, k) => { const K = O.s.karisik; return K ? Object.keys(K).find(a => K[a] === k) ?? k : k; };
export function karistir(O, tam = true) {
  const s = O.s, L = [...KARISAN]; if (tam) { const e = JSON.stringify(s.karisik); do for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(O.r.bir() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } while (L.filter((k, i) => k !== KARISAN[i]).length < 3 || JSON.stringify(Object.fromEntries(KARISAN.map((k, i) => [k, L[i]]))) === e); s.karisik = Object.fromEntries(KARISAN.map((k, i) => [k, L[i]])); O.de('karisti', {}); } else s.karisik = null;
  if (!s.karisik && s.kusur === 'ters_pano') s.karisik = { isik: 'kalkan', kalkan: 'isik' };
}
/** Gövdede delik: hava kaçar. Bant, tabak ya da eldeki herhangi bir şeyle kapanır. */
export function delikAc(O, oda) {
  const s = O.s, H = O.h; if (s.delik.length >= 5) return null; const L = H.odalar.filter(o => !oda || o.id === oda), o = O.r.sec(L);
  for (let i = 0; i < 24; i++) { const x = O.r.sans(.5) ? 1 : -1, z = O.r.ara(o.a + 1, o.b - 1), dur = [x * 3.9, 0, z], y = H.izInsan.yol([0, 0, (o.a + o.b) / 2], dur); if (o.id === 'ahir' && x > 0 && z < 18.6 || o.id === 'gecit' && x > 0 && z < .3) continue; if (!y?.length || uz2(y.at(-1), dur) > .6 || s.delik.some(d => uz2(d.p, [x * 4.86, 0, z]) < 1.4) || Object.values(H.v.paneller).some(p => uz2(p, [x * 4.86, 0, z]) < 1.1)) continue;
    const d = { id: ++s.sayac, p: [x * 4.86, O.r.ara(.7, 1.6), z], t: 0 }; s.delik.push(d); O.de('delik', { id: d.id, p: d.p }); return d; } return null;
}
const olcek = O => [1, 1.35, 1.7, 2][Math.min(3, Math.max(0, O.kisiSay() - 1))];

export function bolgeKurKural(O) { const s = O.s, K = bolgeKural(O); s.bkural = { t: K?.ara ? O.r.ara(...K.ara) * .8 : 60, t2: K?.karis ? O.r.ara(...K.karis) : 0 }; if (s.bolge !== 'manyetik') karistir(O, false); s.temiz = Math.max(s.temiz, .85); }
export function bolgeAdim(O, dt) {
  const s = O.s, D = O.d; kusurAdim(O, dt);
  for (const d of s.delik) { d.t += dt; s.govde -= D.delik.govde * dt; }
  const K = bolgeKural(O), B = s.bkural; if (s.evre !== 'bolge' || !K) { s.sic = Math.min(20, s.sic + dt * .5); return; } const sakin = ['nefes', 'pencere'].includes(s.gorev?.tip) && !s.doruk;
  if (s.bolge !== 'karanlik') s.sic = Math.min(20, s.sic + dt * .5);
  switch (s.bolge) {
    case 'enkaz': { // sağanak: kalkan tutar ama pil yer, yoksa gövde delinir
      if (sakin) break; const e = B.t; B.t -= dt * (s.doruk ? 1 : Math.min(1.3, olcek(O))); if (e > 4 && B.t <= 4) O.de('moloz_uyari', { yan: B.yan = O.r.sans(.5) ? 1 : -1 });
      if (B.t <= 0) { B.t = s.doruk ? K.doruk * O.r.ara(.8, 1.2) : O.r.ara(...K.ara); const kal = calisir(O, 'kalkan'); O.de('moloz', { kalkan: kal, yan: B.yan ?? 1 }); if (kal) { s.pil = Math.max(1, s.pil - K.kalkanPil * (s.doruk ? .5 : 1)); s.sarsinti = Math.max(s.sarsinti, .25); } else { s.govde -= K.govde * (s.doruk ? 1.6 : 1); s.sarsinti = Math.max(s.sarsinti, .5); if (O.r.sans(K.delikSans * (s.doruk ? .8 : .55)) && s.delik.length < 1 + O.kisiSay()) delikAc(O); for (const y of s.yolcu) if (y.hal !== 'uyur') { y.uyan += .25; y.uyanKim = 'uzay'; } } } break; }
    case 'firtina': // düzenli dalgalar; aralarda güneş bol
      if (s.firtina || s.gorev?.tip === 'firtina' || sakin) break; if ((B.t -= dt) <= 0) { B.t = O.r.ara(...K.ara); firtinaGel(O, O.r.ara(...K.sure), K.uyari); O.mesaj('fir_dalga'); } break;
    case 'buz': // paneller sürekli buzlanır; kazımak için dışarı çıkılır
      if (O.s.oy.some(o => o.kul?.id?.startsWith('eva_panel'))) break; s.temiz = Math.max(K.enAz, s.temiz - (s.doruk ? K.doruk : K.buz) * dt); if (s.temiz < K.isle && !s.eva.panel_temizle && !s.eva.panel_temizle2) { s.eva[O.r.sans(.5) ? 'panel_temizle' : 'panel_temizle2'] = { tamam: false }; O.de('buzlandi', {}); O.mesaj('buz_yine'); } break;
    case 'karanlik': { // güneş yok; kabini yalnız motorun ısısı ısıtır
      const sicak = Math.max(0, (s.isi - 15) / 60); const e = s.sic; s.sic = kis(s.sic + (sicak * K.isit - K.sogu * (s.mak.reaktor.bozuk ? 1.8 : 1)) * dt, K.alt, 22); if (e >= K.usume && s.sic < K.usume) O.mesaj('kar_usume');
      if (s.sic < K.usume) for (const o of s.oy) if (o.yer === 'ic' && !(o.olu > 0) && !(o.kahve > 0) && !(!s.mak.reaktor.bozuk && uz2(o.p, O.yer('reaktor')) < 4.5) /* reaktörün başı sıcak */ && o.can > (s.sic > -8 ? 25 : 0)) O.yarala(o, K.zarar * kis((K.usume - s.sic) / 10, .3, 1.3) * dt, 'dondu'); break; }
    case 'istasyon': // ölü istasyonun imdat çağrısı uyuyanları kaldırır; yanaşınca içeriden biri gelir
      if (s.ist) { if (!s.ist.geldi && s.ist.sure - s.ist.t > K.yabanci) { s.ist.geldi = true; yabanciGel(O); if (O.kisiSay() > 2) yabanciGel(O); } if (s.ist.t <= 0 && !s.ist.bitti) { s.ist.bitti = true; O.ayril(); } break; }
      if (sakin || s.cagriBitti) break; if ((B.t -= dt) <= 0) { B.t = O.r.ara(...K.ara); O.cagri(); } break;
    case 'manyetik': { // pano karışır; kalkan yıldırımı çeker
      if ((B.t2 -= dt) <= 0) { B.t2 = O.r.ara(...K.karis) * (s.doruk ? .35 : 1); karistir(O); O.mesaj('man_karisti'); }
      if (sakin) break; const e = B.t; B.t -= dt; if (e > 5 && B.t <= 5) O.de('simsek_uyari', {}); if (B.t <= 0) { B.t = s.doruk ? K.doruk * O.r.ara(.85, 1.2) : O.r.ara(...K.ara); const ters = calisir(O, 'kalkan'); O.de('simsek', { ters }); if (ters) { s.govde -= K.govde; suc(O, 'uzay', 'simsek'); sars(O, .8, 'simsek'); const L = SISLER.filter(k => k !== 'kalkan' && !bozukMu(O, k)); if (L.length) ariza(O, O.r.sec(L), 'sigorta', null); } else s.sarsinti = Math.max(s.sarsinti, .3); if (O.r.sans(s.doruk ? .85 : K.atla)) { const k = O.r.sec(s.doruk ? ['kalkan', 'kalkan', 'yercekimi', 'isik', 'oksijen'] : KARISAN); salter(O, k, k === 'kalkan' ? true : !s.sis[k].acik, 'gemi'); O.de('salter_atladi', { k }); } } break; }
  }
}
function kusurAdim(O, dt) {
  const s = O.s, D = O.V?.deste.kusur[s.kusur]; if (!D || s.evre === 'istasyon' || s.evre === 'kalkis') return; const z = (s.kusurT = (s.kusurT ?? O.r.ara(...(D.ara ?? [99, 100]))) - dt);
  if (s.kusur === 'gevsek') { if (s.gevsek > 0) { s.gevsek -= dt; if (s.gevsek <= 0) s.gevsek = 0; } else if (z <= 0) { s.kusurT = O.r.ara(...D.ara); if (calisir(O, 'yercekimi') && s.evre !== 'uyku') { s.gevsek = D.sure; O.de('kusur', { k: 'gevsek' }); O.mesaj('ku_gevsek_o'); } } }
  if (s.kusur === 'gicirti' && z <= 0) { s.kusurT = O.r.ara(...D.ara); O.de('kusur', { k: 'gicirti' }); O.mesaj('ku_gicirti_o'); gurultu(O, [0, 0, 0], D.ses, 60, 'uzay'); if (s.evre === 'bolge' && s.baski < 2) O.yolcuKaldir('gicirti'); }
}
export { yercekimsiz };
