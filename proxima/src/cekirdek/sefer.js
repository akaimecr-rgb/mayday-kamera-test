// Yönetmen: evreler (istasyon → kalkis → yorunge → 4 bölge + uyku → varis), adımlar, hedef koşulları, arka plan arızaları, kalan ışık yılı.
import { kis, uz2 } from './geo.js';
import { ariza, bozukMu, calisir, firtinaGel, goktasiGel, salter, yanginCikar } from './sistemler.js';
import { ayakta, gurultu, kapsulu, yolcuKaldir } from './yolcu.js';
import { inekAgiz } from './inek.js';
import { bolgeKurKural, delikAc, karistir, neKol } from './bolge.js';
import { evaAc, evaSec, evaYol } from './dis.js';
import { odada } from './kilit.js';
import { ayril, canli, istKur, kabloDogru, RENK, sag, yakitEtiket, yanas } from './istasyon.js';

export function olayYap(O, e) {
  const [ad, a, b, c] = e, s = O.s;
  switch (ad) {
    case 'ariza': return ariza(O, a, b ?? 'sigorta', c ?? null, c ? 'eski_gemi' : undefined);
    case 'kapat': return salter(O, a, false, 'gemi'); case 'ac': return !s.sis[a].bozuk && salter(O, a, true, 'gemi');
    case 'uyan': { for (let i = 0; i < (a ?? 1); i++) { const y = yolcuKaldir(O, 'ruya'); if (y && b) y.zorla = b; } return; }
    case 'aclik': if (!s.inek.yok) s.inek.aclik = Math.max(s.inek.aclik, a); return;
    case 'goktasi': return goktasiGel(O);
    case 'firtina': return firtinaGel(O, a, b);
    case 'toz': case 'buz': s.temiz = Math.min(s.temiz, a); O.de(ad, {}); return;
    case 'bobin': s.bobin = false; O.de('ariza', { k: 'bobin', tip: 'bobin', p: O.h.v.dis.hedefler.bobin }); return;
    case 'eva': evaAc(O, a); return; case 'eva_sec': evaSec(O, a); return;
    case 'yangin': return yanginCikar(O, a ?? [0, 0, 40], null);
    case 'pil': s.pil = Math.min(s.pil, a); return;
    case 'delik': for (let i = 0; i < (a ?? 1); i++) delikAc(O, b); return;
    case 'kacak': if (!s.kilit) { s.kilit = { hal: 'kacak', t: 0 }; O.de('kilit_kacak', {}); } return;
    case 'kapi_kir': if (!s.kapi.ahir) O.kapiAhir(true, 'inek'); s.inek.kapiKim = 'sen'; return;
    case 'karart': for (const k in s.sis) if (k !== 'motor') s.sis[k].acik = false; O.de('salterler_atti', { kendi: true }); return;
    case 'karistir': return karistir(O);
    case 'soguk': s.sic = Math.min(s.sic, a); return;
    case 'cagri': return O.cagri();
    case 'yanas': return yanas(O);
    case 'alarm': s.alarm = a; O.de('tatbikat', {}); return;
    case 'sonra': s.sefer.sonra.push({ t: a, e: e.slice(2) }); return;
    case 'mesaj': O.mesaj(a); return;
  }
}
const YP = O => O.h.v.istasyonlar, bas = (g, x, ek) => Math.min(1, (g.sayac = (g.sayac ?? 0) + (x ? ek : 0)));
export const kopuk = (O, k) => (k === 'kopan' ? O.s.kopan : k), panelHedef = O => YP(O).rota;
/** Hedef koşulu: 0..1 ilerleme döndürür (1 = tamam). */
export function ilerleme(O, g, dt) {
  const s = O.s, S = s.ist, L = sag(O);
  switch (g.tip) {
    case 'ist_pano': return bas(g, s.oy.some(o => o.yer === 'ist' && uz2(o.p, O.h.v.ist.pano.p) < 3), dt / 1.5) >= 1 || s.oy.some(o => o.hat || o.yer === 'ic') ? 1 : 0;
    case 'ist_hortum': return S.hat.yakit.yuva != null ? 1 : 0; case 'ist_vana': return S.vana ? 1 : 0;
    case 'ist_kablo': { g.n = RENK.filter(r => S.hat[r].yuva != null).length; return g.n / 3; }
    case 'ist_giysi': return L.length && L.every(o => o.giysi && o.tablet || o.yer === 'ic') ? 1 : 0;
    case 'ist_hazirlik': { const n = [S.hat.yakit.yuva != null, S.vana, ...RENK.map(r => S.hat[r].yuva != null), ...L.map(o => o.giysi && o.tablet || o.yer === 'ic')]; g.n = n.filter(x => x).length; g.top = n.length; return g.n / g.top; }
    case 'ist_bin': return L.length && L.every(o => o.yer === 'ic') ? 1 : 0;
    case 'ist_otur': return 0; case 'kalkis': return s.kalkis ? Math.min(.99, s.kalkis.t / O.sefer.kalkis.sure) : 1;
    case 'panel_ac': return s.panelAcik ? 1 : 0;
    case 'nefes': return bas(g, true, dt / g.sn); case 'dayan': return bas(g, true, dt / g.sn);
    case 'seyir': return kis(s.sefer.bt / (s.sefer.sure || 1), 0, 1);
    case 'pencere': return bas(g, s.oy.some(o => o.yer === 'ic' && uz2(o.p, YP(O).pencere.dur) < 2.1 && o.hiz < .4), dt / g.sn);
    case 'sis_ac': return s.sis[g.k].acik && !s.sis[g.k].bozuk ? 1 : 0;
    case 'sis_kapat': return s.sis[g.k].acik ? 0 : 1;
    case 'besle': return s.inek.aclik < 28 || (g.sayac = Math.max(g.sayac ?? 0, s.yemlik > 0 ? 1 : 0)) ? 1 : 0;
    case 'inek_ahir': return s.inek.hal === 'ahir' && O.h.bolmede(s.inek.p, -.3) && !s.kapi.ahir ? 1 : 0;
    case 'yak': return bas(g, s.motor.yan, dt / (g.sn * yakKat(O)));
    case 'isit': return bas(g, s.motor.yan, dt / (g.sn * yakKat(O))) >= 1 || s.sic >= 15 ? 1 : g.sayac;
    case 'yak_kalkan': return bas(g, s.motor.yan && calisir(O, 'kalkan'), dt / (g.sn * yakKat(O)));
    case 'kahve': g.ilk ??= s.kahveIcildi; return s.kahveIcildi > g.ilk ? 1 : 0;
    case 'tamir': return !bozukMu(O, kopuk(O, g.k)) ? 1 : 0;
    case 'kalici': return !bozukMu(O, g.k) && !((s.sis[g.k] ?? s.mak[g.k]).gecici > 0) ? 1 : 0;
    case 'yolcu': return ayakta(O).length === 0 ? 1 : 0; case 'yabanci': return !s.yolcu.some(y => y.yabanci && !y.gitti) ? 1 : 0;
    case 'delik': return s.delik.length ? 0 : 1; case 'yangin': return s.yangin.length ? 0 : 1; case 'kilit': return s.kilit ? 0 : 1; case 'pil': return kis(s.pil / Math.min(g.n, s.pilEn ?? 99), 0, 1);
    case 'goktasi': return s.goktasi ? 0 : 1;
    case 'firtina': return s.firtina ? Math.max(0, Math.min(.99, s.firtina.t / s.firtina.sure)) : 1;
    case 'eva': return s.eva[g.k]?.tamam ? 1 : 0;
    case 'don': return s.oy.every(o => o.yer !== 'dis') ? 1 : 0;
    case 'parca': return !S ? 1 : (g.n = S.say ?? 0, g.top = S.parca.length, S.t < 25 ? 1 : g.n / g.top);
    case 'ayril': return S ? 0 : 1;
    case 'rota': case 'inis': return g.ilerleme ?? 0;
    case 'inise_hazir': return ayakta(O).length === 0 && calisir(O, 'kalkan') && s.sis.motor.acik && !s.sis.motor.bozuk && s.yangin.length === 0 ? 1 : 0;
    case 'uyku': return s.uyku ? .5 : 0;
  }
  return 1;
}
/** Az yakıtla aynı itiş daha uzun sürer. */
export const yakKat = O => (O.s.yakit === 'az' ? O.d.tempo.yakAz : 1);
const pk = (O, k) => O.h.panoKol(O.h.v.pano.sira.indexOf(neKol(O, k)));
const istYer = (O, o, g) => { // istasyonda bu oyuncunun sıradaki işi
  const S = O.s.ist, I = O.h.v.ist; if (S.mod === 'terk') { if (o.hat || S.t < 25) return I.tunelAgzi; let en = null, eu = 1e9; for (const p of S.parca) if (p.kim == null && !p.alindi) { const u = uz2(p.p, o.p); if (u < eu) { eu = u; en = p.p; } } return en ?? I.tunelAgzi; }
  if (o.hat === 'yakit') return I.yuva[S.ilk && g?.hat ? S.yer.fuel : 1].p; if (o.hat) return I.soket[S.ilk && g?.hat ? S.soket[o.hat] : 1].p; /* doğrusunu okuyup bulsun; öğreticide ipucundan sonra gösterilir */ const L = S.ilk ? g?.tip : null;
  if (L === 'ist_pano') return I.pano.p; if (S.hat.yakit.yuva == null && S.hat.yakit.kim == null && (!L || L === 'ist_hortum')) return I.hortum.p; if (!S.vana && (!L || L === 'ist_vana')) return I.vana.p;
  if (!L || L === 'ist_kablo') for (const r of RENK) if (S.hat[r].yuva == null && S.hat[r].kim == null) return I.kablo[r].p;
  if (!o.giysi) { const n = I.dolap.findIndex((_, n) => S.giysi[n] == null); if (n >= 0) return I.dolap[n].p; } if (!o.tablet) { const n = I.tablet.findIndex((_, n) => S.tablet[n] == null); if (n >= 0) return I.tablet[n].p; } return I.kapi.c;
};
/** Hedefin gösterileceği yer (oyuncunun bulunduğu mekânda). */
export function gorevYeri(O, g, o = O.s.oy[0]) {
  const I = YP(O), D = O.h.v.dis, s = O.s; if (o.yer === 'ist' && s.ist) return istYer(O, o, g); if (!g) return null;
  if (o.yer === 'dis') return g.tip === 'eva' && !s.eva[g.k]?.tamam ? D.hedefler[g.k] : D.giris; if (odada(o)) return g.tip === 'eva' ? evaYol(O, o, g.k).p : I.kilit_oda.p;
  switch (g.tip) {
    case 'ist_otur': case 'kalkis': case 'ist_bin': return o.koltuk != null ? null : bosKoltuk(O, o); case 'ist_hazirlik': return o.koltuk != null ? null : s.ist?.t < 40 ? bosKoltuk(O, o) : I.hava_kilidi.p;
    case 'panel_ac': return panelHedef(O).p; case 'uyku': { const k = bosKapsul(O, o); return o.kapsul != null || !k ? null : [k.dur[0], 1, k.dur[2]]; }
    case 'pencere': return I.pencere.p; case 'sis_ac': case 'sis_kapat': return pk(O, g.k);
    case 'besle': { const e = o.el && O.esya(o.el); return e?.tur === 'saman' ? (s.kapi.ahir || O.h.bolmede(o.p, -.2) ? I.yemlik.p : I.ahir_kapi.p) : I.saman.p; }
    case 'inek_ahir': return s.inek.hal === 'ahir' && O.h.bolmede(s.inek.p, -.3) ? I.ahir_kapi.p : inekAgiz(s.inek);
    case 'yak': case 'isit': case 'yak_kalkan': return !s.sis.motor.acik ? pk(O, 'motor') : I.motor_kol.p; case 'kahve': return I.kahve.p;
    case 'tamir': case 'kalici': return O.yer(kopuk(O, g.k)); case 'yolcu': case 'yabanci': { const y = ayakta(O).find(y => g.tip === 'yolcu' || y.yabanci); return y ? (o.kilavuz ? kapsulu(O, s.yolcu[o.kilavuz - 1]).p : [y.p[0], y.p[1] + 1.2, y.p[2]]) : null; }
    case 'delik': return s.delik[0]?.p ?? null; case 'yangin': return s.yangin[0] ? [s.yangin[0].p[0], .6, s.yangin[0].p[2]] : null; case 'kilit': return I.hava_kilidi.p;
    case 'goktasi': return s.goktasi ? I.kacis.p : null; case 'eva': return evaYol(O, o, g.k)?.p ?? pk(O, 'yercekimi'); case 'parca': return I.hava_kilidi.p; case 'rota': case 'ayril': return I.rota.p; case 'inis': return I.inis.p;
    case 'inise_hazir': return pk(O, 'kalkan');
  } return null;
}
export function bosKoltuk(O, o) { const K = O.h.v.ist.koltuk, n = [o.i, 0, 1, 2, 3].find(n => K[n] && !O.s.oy.some(q => q !== o && q.koltuk === n)); return n == null ? null : [K[n].p[0], .9, K[n].p[2]]; }
export function bosKapsul(O, o) { let en = null, eu = 1e9; for (const k of O.h.kapsuller) { if (O.s.oy.some(q => q.kapsul === k.no)) continue; const u = uz2(k.dur, o.p); if (u < eu) { eu = u; en = k; } } return en; }
/** Açık sorunlar, önem sırasıyla: HUD ve bot aynı listeyi kullanır. */
export function sorunlar(O) {
  const s = O.s, L = [], ek = (id, onem, p, m, x) => L.push({ id, onem, p, m, ...x }), I = YP(O); if (s.evre === 'istasyon' || s.evre === 'uyku' && s.uyku?.hal === 'gec') return L;
  if (s.motor.yan && s.isi > O.d.isi.uyari) ek('isi', 100, I.motor_kol.p, ['so_isi']);
  if (s.kilit) ek('kilit', 95, I.hava_kilidi.p, [s.kilit.hal === 'sayim' ? 'so_kilit' : 'so_kacak', { sn: Math.ceil(s.kilit.t) }]);
  if (s.hk?.zor) ek('kilit_zor', 97, I.hava_kilidi.p, ['so_zor']); for (const o of s.oy) if (o.yer === 'dis' && o.ucus && !(o.olu > 0)) ek('ucuyor_' + o.i, 89, I.hava_kilidi.p, ['so_ucuyor', { i: o.i }]);
  for (const f of s.yangin) ek('yangin_' + f.id, 90, [f.p[0], .6, f.p[2]], ['so_yangin', { oda: f.oda }]);
  if (s.goktasi && !s.goktasi.kacti && !calisir(O, 'kalkan')) ek('goktasi', 88, I.kacis.p, ['so_goktasi', { sn: Math.ceil(s.goktasi.t) }]);
  if (s.asiri > 0) ek('asiri', 86, pk(O, 'isik'), ['so_asiri', { sn: Math.max(0, Math.ceil(O.d.enerji.asiriSure * (s.kusur === 'hassas' ? O.V.deste.kusur.hassas.sure : 1) - s.asiri)) }]);
  if (s.inek.hal === 'ye' || s.inek.hal === 'cek' || s.inek.hal === 'panel_ac') ek('inek_yiyor', 85, inekAgiz(s.inek), ['so_inek_yiyor', { k: s.inek.hedef }]);
  if (s.bolge === 'manyetik' && s.sis.kalkan.acik && !s.sis.kalkan.bozuk) ek('kalkan_ters', 84.5, pk(O, 'kalkan'), ['so_kalkan_ters']);
  for (const d of s.delik) ek('delik_' + d.id, 83, d.p, ['so_delik', { oda: O.h.oda(d.p[2]) }], { d: d.id });
  if (s.bolge === 'karanlik' && s.sic < 8) ek('soguk', s.sic < 2 ? 82 : 68, s.sis.motor.acik ? I.motor_kol.p : pk(O, 'motor'), ['so_soguk', { n: Math.round(s.sic) }]);
  const f = s.firtina; if (f && !calisir(O, 'kalkan')) ek('firtina', s.bobin ? 84 : 40, s.sis.kalkan.bozuk ? O.yer('kalkan') : pk(O, 'kalkan'), [f.t < 0 ? 'so_firtina_geliyor' : 'so_firtina', { sn: Math.ceil(-f.t) }]);
  for (const y of ayakta(O)) if (y.hal !== 'yat' && y.hal !== 'yonlen' && y.hal !== 'kalk') ek('yolcu_' + y.no, y.hal === 'panik' ? 60 : y.hal === 'is' ? 75 : y.yabanci ? 63 : 62, [y.p[0], y.p[1] + 1.2, y.p[2]], [y.yabanci ? 'so_yabanci' : y.hal === 'panik' ? 'so_panik' : 'so_yolcu', { no: y.no }], { no: y.no });
  for (const k of ['oksijen', 'yercekimi', 'isik', 'kriyo', 'kalkan', 'motor']) { const x = s.sis[k], on = { oksijen: 80, kriyo: 66, yercekimi: 64, isik: 45, kalkan: 38, motor: 36 }[k]; if (x.bozuk) ek('bozuk_' + k, on, O.yer(k), ['so_bozuk', { k }], { k }); else if (!x.acik && ['oksijen', 'yercekimi', 'kriyo', 'isik'].includes(k) && !(s.kasten ?? []).includes(k)) ek('kapali_' + k, on - 1, pk(O, k), ['so_kapali', { k }], { k }); }
  for (const k of ['halka', 'oks_makine', 'sogutucu', 'motor_kol', 'reaktor']) if (s.mak[k].bozuk) ek('mak_' + k, { halka: 65, oks_makine: 81, sogutucu: 67, motor_kol: 35, reaktor: 70 }[k], O.yer(k), ['so_bozuk', { k }], { k });
  if (s.yakit !== 'iyi' && s.evre !== 'kalkis' && s.panelAcik) ek('yakit', 35, I.reaktor.p, ['so_yakit_' + s.yakit]);
  if (s.bolge && s.temiz < .55 && Object.entries(s.eva).some(([k, x]) => k.startsWith('panel') && !x.tamam)) ek('buz', 55, I.hava_kilidi.p, [s.bolge === 'buz' ? 'so_buz' : 'so_toz', { n: Math.round(s.temiz * 100) }]);
  for (const k of ['bobin', 'levha', 'goze', 'anten', 'meme']) if (s.eva[k] && !s.eva[k].tamam) ek('eva_' + k, 41, I.hava_kilidi.p, ['so_eva', { k: 'i_' + k }], { eva: k }); if ((s.yama?.length ?? 0) > 1 && !s.eva.levha) ek('yama', 20, s.yama[0].p, ['so_yama', { n: s.yama.length }]);
  if (!s.inek.yok) { if (['gezin', 'saskin', 'takip'].includes(s.inek.hal)) ek('inek_disarida', 50, inekAgiz(s.inek), ['so_inek']); else if (s.inek.hal === 'ahir' && s.kapi.ahir) ek('kapi_acik', 34, I.ahir_kapi.p, ['so_kapi']);
    else if (s.inek.hal === 'ahir' && s.inek.aclik > 85) ek('inek_ac', 33, I.saman.p, ['so_inek_ac']); }
  if (O.hm) L.push(...(O.hm.hayvanSorunlar(O) ?? []));
  return L.sort((a, b) => b.onem - a.onem);
}

// ---- evreler ----
/** Bir evrenin adımlarını kurar: O.L düz listedir, durumda yalnız sırası (s.sefer.i) durur. */
export function evreGec(O, evre, bi = O.s.bi) {
  const s = O.s, V = O.sefer, ilk = !!O.ilk, once = s.sefer ?? {}; s.evre = evre; s.doruk = false; s.gorev = null; s.kasten = []; let L = [], B = null, dolgu = null, sure = 0;
  const kart = a => { const ad = s.deste.olay[bi]?.[a.kart]; return ad ? O.V.olay[ad].adimlar.map((x, i) => ({ bekle: i ? 2 : 9, ...x, ...(a.kasten ? { kasten: [...new Set([...a.kasten, ...(x.kasten ?? [])])] } : {}), ...(i ? {} : { ad }) })) : []; };
  if (evre === 'istasyon') L = V.istasyon[ilk ? 'ilk' : 'kisa']; else if (evre === 'kalkis') { L = [...V.kalkisAdim]; } else if (evre === 'yorunge') { L = V.yorunge[ilk ? 'ilk' : 'kisa']; dolgu = V.yorungeDolgu; }
  else if (evre === 'bolge') { s.bi = bi; s.bolge = s.deste.bolge[bi]; B = O.V.bolge[s.bolge]; L = B.adimlar.flatMap(a => (a.kart != null ? kart(a) : [a])); if (L.some(a => a.ad && a.tip !== 'uyku' && O.V.olay[a.ad].eva)) { const i = L.findIndex(a => a.k === 'sec'); if (i >= 0) L.splice(i, 1 + (L[i + 1]?.tip === 'don') + (L[i + 2]?.tip === 'sis_ac')); } /* bölgede çekilen dışarı işi varsa sabit olanı atlanır */ L.push({ bekle: 2, tip: 'yolcu', mesaj: 'uy_yolcu' }, { bekle: 1, tip: 'uyku', mesaj: 'uy_gir' }); dolgu = B.dolgu; sure = B.sure; O.gor('bolge', s.bolge); O.de('bolge', { k: s.bolge, n: bi + 1 }); bolgeKurKural(O); }
  else if (evre === 'varis') { s.bolge = null; s.bkural = null; karistir(O, false); B = V.varis; L = B.adimlar; dolgu = B.dolgu; sure = B.sure; O.de('varis', {}); }
  if (evre === 'yorunge' && s.kusur) { O.gor('kusur', s.kusur); if (s.kusur === 'ters_pano') karistir(O, false); }
  const n = O.kisiSay(), z = evre === 'bolge' ? bi : evre === 'varis' ? 4 : 0; O.L = L.filter(a => !(a.gerek && !s.deste.hayvan.includes(a.gerek)) && !(s.inek.yok && ['besle', 'inek_ahir'].includes(a.tip)));
  s.sefer = { i: 0, say: O.L.length, bekle: O.L[0]?.bekle ?? 3, dolgu: dolgu?.ilk ?? 1e9, bt: 0, sure, sonra: [], enCokYolcu: evre === 'istasyon' || evre === 'kalkis' || evre === 'yorunge' && ilk ? 0 : evre === 'yorunge' ? 1 : Math.min(4, 1 + (z >= 2) + (n > 2)), aclikKat: evre === 'yorunge' ? .5 : .55 + .08 * z + .06 * n, isYasak: [], tur: (once.tur ?? 0) + 1 };
  O.dolgu = dolgu; s.ye = { yasak: [] };
}
export function seferKur(O, a) {
  const s = O.s, d = a.atla; Object.assign(s, { bi: 0, bolge: null, ly: O.sefer.ly.bas, uyku: null, ist: null, kalkis: null });
  if (d == null) { s.evre = 'istasyon'; for (const k in s.sis) s.sis[k].acik = k === 'isik' || k === 'kriyo'; s.sis.yercekimi.acik = false; istKur(O, O.ilk); evreGec(O, 'istasyon'); return; }
  s.panelAcik = true; for (const k in s.sis) s.sis[k].acik = !['kalkan', 'motor'].includes(k);
  if (d === 'gemi') { s.evre = 'bolge'; O.L = []; O.dolgu = null; s.sefer = { i: 0, say: 0, bekle: 1e9, dolgu: 1e9, bt: 0, sure: 0, sonra: [], enCokYolcu: a.enCokYolcu ?? 1, aclikKat: .9, isYasak: [], tur: 0 }; s.gorev = null; s.ye = { yasak: [] }; if (a.bolge) { s.bolge = a.bolge; bolgeKurKural(O); } if (s.kusur === 'ters_pano') karistir(O, false); return; }
  if (d === 'yorunge') { s.panelAcik = false; s.sis.yercekimi.acik = false; s.g = 0; s.kopan = 'isik'; ariza(O, 'isik', 'kablo', null); }
  if (typeof d === 'number') { s.ly = O.sefer.ly.bolge[d][0]; evreGec(O, 'bolge', d); } else { if (d === 'varis') s.ly = O.sefer.ly.varis[0]; evreGec(O, d); }
}
/** Evre bitti: sıradaki. */
export function siradaki(O) {
  const s = O.s; switch (s.evre) {
    case 'yorunge': return evreGec(O, 'bolge', 0); case 'varis': return O.kazan();
    case 'uyku': return s.bi + 1 < s.deste.bolge.length ? evreGec(O, 'bolge', s.bi + 1) : evreGec(O, 'varis');
  }
}
function uykuBasla(O) { const s = O.s, Y = O.sefer.ly, son = s.bi + 1 < s.deste.bolge.length ? Y.bolge[s.bi + 1][0] : Y.varis[0]; s.uyku = { hal: 'bekle', t: O.sefer.uyku.bekle, son, yil: Math.max(1, Math.round((s.ly - son) / O.sefer.uyku.yilHiz)) }; s.evre = 'uyku'; }

export function seferAdim(O, dt) {
  const s = O.s, S = s.sefer, L = O.L; if (s.bitti || !L) return; S.bt += dt;
  for (const x of [...S.sonra]) if ((x.t -= dt) <= 0) { S.sonra.splice(S.sonra.indexOf(x), 1); olayYap(O, x.e); }
  if (s.gorev) {
    const g = s.gorev, tr = s.evre; g.t += dt; g.oran = ilerleme(O, g, dt); if (g.t > 55 && !g.hat && g.ipucu) { g.hat = 1; O.mesaj(g.ipucu); }
    const az = O.sefer.adimAzami * (g.tip === 'eva' ? 1.5 : 1); if (g.oran < 1 && g.t > az * (1 + (g.gec ?? 0)) && !SURESIZ.has(g.tip)) { g.gec = (g.gec ?? 0) + 1; s.govde -= O.sefer.gecCeza * (g.zorunlu ? 1.6 : 1); O.de('gec_kaldi', { tip: g.tip, k: g.k }); suc(O, g); if (!g.zorunlu) g.oran = 1; }
    if (g.oran >= 1 && g.t > .5 && s.evre === tr) { O.de('gorev_bitti', { tip: g.tip, k: g.k }); s.gorev = null; S.i++; S.bekle = L[S.i]?.bekle ?? 1; if (!L[S.i]?.doruk) s.doruk = false; }
  } else if (S.i < L.length) {
    S.bekle -= dt * (s.oy.some(o => o.yer === 'dis') ? .5 : 1); if (S.bekle <= 0) { const a = L[S.i]; if (a.doruk && !s.doruk) { s.doruk = true; O.de('doruk', {}); if (s.bkural) s.bkural.t = Math.min(s.bkural.t, 8); } if (a.ad) O.gor('olay', a.ad); for (const e of a.olay ?? []) olayYap(O, e); const { olay, bekle, ...g } = a; void olay; void bekle; if (g.k === 'kopan') g.k = s.kopan; if (g.k === 'sec') g.k = s.evaSec; s.gorev = { ...g, t: 0, oran: 0 }; s.kasten = a.kasten ?? []; if (a.mesaj ?? a.k === 'sec') O.mesaj(a.mesaj ?? 'ev_' + s.evaSec, { k: s.gorev.k }); O.de('gorev', { tip: a.tip, k: s.gorev.k }); if (a.tip === 'uyku') uykuBasla(O); }
  } else if (s.evre !== 'istasyon' && s.evre !== 'uyku') siradaki(O);
  lyAdim(O, dt); dolgu(O, dt);
}
const SURESIZ = new Set(['ist_pano', 'ist_hortum', 'ist_vana', 'ist_kablo', 'ist_giysi', 'ist_hazirlik', 'ist_bin', 'ist_otur', 'kalkis', 'nefes', 'dayan', 'seyir', 'firtina', 'goktasi', 'uyku', 'parca']);
function suc(O, g) { const u = O.s.suc; u.sen++; u.liste.push({ kim: 'sen', neden: 'gec', t: Math.round(O.s.bt), b: O.s.bi, i: null }); void g; }
/** Işık yılı: bölge içinde yavaş yavaş, uykuda bir anda düşer. Hiç artmaz. */
function lyAdim(O, dt) { const s = O.s, S = s.sefer, Y = O.sefer.ly, a = s.evre === 'bolge' ? Y.bolge[s.bi] : s.evre === 'varis' ? Y.varis : null; if (!a) return; const h = a[0] + (a[1] - a[0]) * kis((S.i + (s.gorev?.oran ?? 0)) / S.say * .5 + kis(S.bt / (S.sure || 1), 0, 1) * .5, 0, 1); if (h < s.ly) s.ly = Math.max(h, s.ly - .004 * dt); }
/** Arka plan arızaları: yalnız ortalık yeterince sakinse. Kişi sayısı ve bölge ilerledikçe sıklaşır, aynı anda daha çok sorun kaldırır. */
function dolgu(O, dt) {
  const s = O.s, S = s.sefer, d = O.dolgu; if (!d || (s.evre !== 'bolge' && s.evre !== 'varis')) return; const n = Math.min(4, Math.max(1, O.kisiSay())), T = O.d.tempo, z = s.evre === 'varis' ? 4 : s.bi, en = T.enCok[n - 1] + (z >= 2 ? 1 : 0), acik = s.baskiL ?? 0;
  if (acik > en || s.goktasi && n < 3 || s.firtina && n < 2 || n < 2 && (s.oy.some(o => o.yer !== 'ic' && o.yer !== 'yok') || ['nefes', 'pencere', 'uyku'].includes(s.gorev?.tip))) return; if (s.gorev?.tip === 'uyku') return;
  S.dolgu -= dt * T.olcek[n - 1] * (.8 + .12 * z); if (S.dolgu <= 0) { S.dolgu = O.r.ara(...d.aralik); for (let i = 0; i < 4; i++) if (olayYap(O, O.r.sec(d.liste)) !== false) break; }
}
/** Bu arıza için elde uygun alet yoksa nereden alınacağı: {p, tur}. Elde varsa null. */
export function aletYeri(O, k, o = O.s.oy[0]) {
  const s = O.s, el = o.el && O.esya(o.el)?.tur, kem = o.kemer && O.esya(o.kemer)?.tur, var_ = L => L.includes(el) || L.includes(kem), I = YP(O), yakin = L => { let en = null, eu = 1e9; for (const e of s.esya) { if (e.el || e.kemer || !L.includes(e.tur)) continue; const u = uz2(e.p, o.p); if (u < eu) { eu = u; en = { p: e.p, tur: e.tur }; } } return en; };
  if (k === 'yangin') return var_(['sondurucu']) ? null : yakin(['sondurucu']); if (k === 'delik') return el || var_(YAMA) ? null : yakin(YAMA);
  const x = s.sis[k] ?? s.mak[k]; if (!x?.bozuk || k === 'reaktor') return null; const kalici = s.gorev?.tip === 'kalici' && s.gorev.k === k;
  if (s.sis[k]) { if (x.bozuk === 'sigorta') return var_(['sigorta', 'bant']) ? null : { p: I.sigorta.p, tur: 'sigorta' }; if (x.kabloGeri && !kalici) return null; const L = kalici ? ['kablo_makara'] : ['kablo_makara', 'bant']; return var_(L) ? null : yakin(L); }
  return var_(k === 'motor_kol' ? ['anahtar', 'bant'] : ['anahtar']) ? null : yakin(['anahtar']);
}
/** Deliği kapatan şeyler: bant ve tabak kalıcı, gerisi bir süre dayanır. */
export const YAMA = ['bant', 'tabak', 'terlik', 'elma', 'kutu', 'kova', 'kupa'];
export { gurultu, canli, kabloDogru, yakitEtiket, ayril };
