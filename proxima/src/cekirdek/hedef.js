// HEDEF: bu oyuncunun şu an yapacağı tek iş, durumdan türetilir (liste ve sıra yok, kilitlenmez). Dönen: {id, m: [metin, alan], n: neden ya da null, p: yer, dur, aday: etkileşim kimliği, oran}
import { uz2 } from './geo.js';
import { bozukMu } from './sistemler.js';
import { ayakta, kapsulu } from './yolcu.js';
import { neKol } from './bolge.js';
import { sag } from './istasyon.js';
import { doluYer } from './yuk.js';
import { odada } from './kilit.js';
import { onarAday, onarYeri } from './dis.js';
import { bosKapsul, bosKoltuk, sorunlar } from './sefer.js';
import { bedel, gelYer } from './gelisim.js';
import { depoYeri, fidanYeri, yatakDur, yatakYeri } from './sera.js';
import { alan, zemin } from './inis.js';

const H = (id, m, n, p, dur, aday, x) => ({ id, m, n, p, dur: dur ?? p, aday: aday ?? id, ...x });
const kol = (O, k) => { const i = O.h.v.pano.sira.indexOf(neKol(O, k)); return [O.h.panoKol(i), O.h.panoDur(i), 'salter_' + neKol(O, k)]; };
export const ROTA_EKRAN = O => O.h.v.istasyonlar.rota;
export function hedef(O, o = O.s.oy[0]) {
  const s = O.s, I = O.h.v.istasyonlar; if (!o || o.olu > 0 || o.yer === 'yok') return null;
  const ac = acil(O, o); if (ac) return ac;
  switch (s.evre) {
    case 'istasyon': return ist(O, o, I);
    case 'kalkis': return o.koltuk != null ? H('kalkis', ['h_kalkis'], null, null) : koltuk(O, o);
    case 'yorunge': {
      if (o.koltuk != null) return H('kalk', ['h_kalk'], ['hn_yuz'], null); const fid = fidanIs(O, o); if (fid) return fid;
      return H('bekle', ['h_yorunge'], ['hn_yorunge'], null);
    }
    case 'yol': {
      if (s.oylama.kirilma) return oy(O, o, 'kirilma', 'h_kirilma', 'hn_kirilma', { sn: Math.ceil(s.oylama.kirilma.sure) }); if (s.atilacak) return s.atilacak.id === 'kargo' ? H('at', ['h_at', { k: 'kargo', sn: Math.ceil(s.atilacak.t) }], null, null) : H('at', ['h_at_kurtar', { k: s.atilacak.id, sn: Math.ceil(s.atilacak.t) }], ['hn_at'], [0, 1, s.atilacak.id === 'ahir' ? 11.5 : 1.5]);
      if (o.koltuk != null) return H('kalk', ['h_kalk'], ['hn_yuz'], null); if (s.ucus?.dumen !== o.i && (o.el === 'fidan' || s.fidan.hal === 'esya' && !s.oy.some(q => q.el === 'fidan'))) { const fid = fidanIs(O, o); if (fid) return fid; } if (s.insa && !s.insa.dis) return insa(O); const m = motorIs(O, I); if (m) return m; const u = s.ucus, D = O.M.ucus.DUMEN; if (u && u.dumen === o.i) return H('ucur', ['h_ucur', { k: 'du_' + s.etap.id }], [s.isi > O.d.isi.uyari * .85 ? 'hn_ucur_isi' : s.etap.no === 0 && u.kalan > s.etap.uzak * .45 ? 'hn_ucur_tus' : 'hn_ucur'], null, null, null, { oran: 1 - u.kalan / s.etap.uzak });
      if (u && u.dumen == null) return H('dumen', ['h_dumen'], [O.yeni('dumen_kilit') ? 'hn_dumen_kilit' : 'hn_dumen'], D?.p ?? I.motor_kol.p, D?.dur ?? I.motor_kol.dur, 'ucus_dumen', { oran: 1 - u.kalan / s.etap.uzak }); const gun = gunluk(O, o); if (gun) return gun; return H('yolda', ['h_yolda', { k: 'du_' + s.etap.id }], ['hn_yolda'], null, null, null, { oran: u ? 1 - u.kalan / s.etap.uzak : 0 });
    }
    case 'durak': return durak(O, o, I);
    case 'uyku': { if (o.kapsul != null) return H('uyu', ['g_uyku_ic', { sn: Math.ceil(s.uyku?.t ?? 0) }], null, null); const k = bosKapsul(O, o); return k ? H('kapsul', ['g_uyku', { sn: Math.ceil(s.uyku?.t ?? 0) }], ['hn_uyku'], [k.dur[0] + (k.p[0] - k.dur[0]) * .5, 1, k.p[2]], k.dur, 'kapsul_' + k.no) : null; }
    case 'inis': { const m = motorIs(O, I); if (m) return m; const u = s.ucus, D = O.M.ucus.DUMEN; if (u?.dumen === o.i) return H('ucur', ['h_in_ucur'], ['hn_in_ucur'], null); if (u && u.dumen == null) return H('dumen', ['h_in_dumen'], ['hn_in_dumen'], D?.p, D?.dur, 'ucus_dumen'); return o.koltuk != null ? H('otur', ['h_in_bekle'], null, null) : koltuk(O, o, 'hn_in_otur'); }
    case 'varis': {
      if (s.dikildi) return H('son', ['h_son'], null, null); const A = alan(O), d = [A.dikme[0], zemin(O, A.dikme[0], A.dikme[2]) + .5, A.dikme[2]], Y = fidanYeri(O), ben = o.el === 'fidan', F = s.fidan; if (!ben && F.hal === 'askida' && o.yer === 'ic') return H('fidan_al', ['h_fidan_gotur'], ['hn_dik'], Y.p, Y.dur, 'fidan_al'); const e = F.hal === 'esya' && s.esya.find(e => e.tur === 'fidan' && !e.el); if (e && !ben && o.yer === 'ic' && !e.px) return H('fidan_tut', ['h_fidan_gotur'], ['hn_dik'], e.p); if (o.yer === 'ic') return H('cik', ['h_cik'], [ben || F.hal !== 'oldu' ? 'hn_cik' : 'hn_cik_agacsiz'], I.hava_kilidi.p, [9, 0, -2], null); if (ben || F.hal === 'oldu') return H('dik', [F.hal === 'oldu' ? 'h_dik_yok' : 'h_dik'], null, d, [d[0], 0, d[2]]); return H('bekle', ['h_dik_bekle'], null, d);
    }
  } return null;
}
/** Bağıran iş (s.acil) elle çözülüyorsa hedef satırı da onu söyler. Kalabalıkta dümenci dümende kalır. */
function acil(O, o) {
  const s = O.s; if (!s.acil || !/^(kilit|yangin_|goktasi|asiri|inek_yiyor)/.test(s.acil) || o.yer !== 'ic' || s.atilacak || s.oylama.kirilma || s.evre !== 'yol' && s.evre !== 'durak' || s.ucus?.dumen === o.i && O.kisiSay() > 1) return null;
  const x = sorunlar(O).find(x => x.id === s.acil); return x?.p ? H('acil', x.m, null, x.p, null, null, { acil: 1, k: x.k }) : null;
}
const koltuk = (O, o, n = 'hn_otur') => { const k = bosKoltuk(O, o), q = k != null && O.h.v.ist.koltuk[k].p; return q ? H('koltuk', ['g_ist_otur'], [n], [q[0], .9, q[2]], [Math.sign(q[0]) * .85, 0, q[2]], 'koltuk_' + k) : null; };
function fidanIs(O, o) { const F = O.s.fidan, Y = fidanYeri(O); if (F.hal !== 'esya') return null; if (o.el === 'fidan') return H('fidan_as', ['h_fidan_as'], ['hn_fidan_as'], Y.p, Y.dur); const e = O.s.esya.find(e => e.tur === 'fidan' && !e.el && !e.dis); return e ? H('fidan_tut', ['h_fidan_tut'], ['hn_fidan_as'], e.p) : null; }
/** Gemiyi durduran şey varsa önce o: bozuk motor, kapalı şalter, çekilmemiş kol. */
function motorIs(O, I) {
  const s = O.s, x = s.sis.motor; if (s.motor.yan) return null; for (const k of ['motor', 'motor_kol']) if (bozukMu(O, k)) return H('tamir', ['h_tamir', { k }], ['hn_motor'], O.yer(k), null, null, { k }); if (!x.acik) { const [p, d, a] = kol(O, 'motor'); return H('motor_salter', ['h_motor_salter'], ['hn_motor'], p, d, a, { tab: 'guc' }); } if (s.isi > O.d.isi.uyari * .9) for (const k of ['kriyo', 'sogutucu']) if (bozukMu(O, k)) return H('tamir', ['h_tamir', { k }], ['hn_sogutma'], O.yer(k), null, null, { k }); if (s.isi > O.d.isi.uyari * .9) return H('sogu', ['h_sogu', { n: Math.round(s.isi) }], ['hn_sogu'], null); return H('motor_yak', ['h_motor'], ['hn_motor2'], I.motor_kol.p, I.motor_kol.dur, 'motor_kol');
}
/** Yolda acil iş yokken geminin olağan işi: yem, su, yemek, sera, yama. Yalnız var olan işler; aynı işi iki kişiye vermez. */
export function gunluk(O, o) {
  const s = O.s, I = O.h.v.istasyonlar, F = s.fidan, n = s.inek, el = o.el && O.esya(o.el)?.tur, L = [], ek = (id, m, ne, p, dur, aday, x) => L.push(H('gun_' + id, m, [ne], p, dur, aday, { gunluk: 1, ...x })), D = depoYeri(O), Y = fidanYeri(O);
  if (s.acil || o.yer !== 'ic' || s.ucus?.dumen === o.i) return null; const digeri = s.oy.filter(q => q !== o && q.yer === 'ic' && !(q.olu > 0) && s.ucus?.dumen !== q.i && q.i < o.i).length;
  if (o.tok < 50 && s.depo.yemek > 0) return H('gun_ye', ['h_gun_ye', { oda: O.h.oda(D.p[2]) }], ['hn_gun_ye'], D.p, D.dur, 'ye', { gunluk: 1 });
  const kapi = !s.kapi.ahir && !O.h.bolmede(o.p, .1);
  if (!n.yok && n.hal === 'ahir' && s.g > .5 && s.yemlik <= 0 && n.aclik > 40 && s.atilan !== 'ahir') el === 'saman' && kapi ? ek('yem', ['h_gun_yem'], 'hn_gun_yem', I.ahir_kapi.p, I.ahir_kapi.dur, 'ahir_kapi') : el === 'saman' ? ek('yem', ['h_gun_yem'], 'hn_gun_yem', I.yemlik.p, I.yemlik.dur, 'yemle') : ek('yem', ['h_gun_saman'], 'hn_gun_yem', I.saman.p, I.saman.dur, 'saman');
  if (F.hal === 'askida' && F.su < 60) ek('su', ['h_gun_su'], 'hn_gun_su', Y.p, Y.dur, 'sula');
  s.sera.forEach((q, i) => { const m = q.bocek > 0 ? 'bocek' : q.ek && q.b >= 1 ? 'hasat' : !q.ek && s.tohumS > 0 ? 'ek' : q.ek && q.su < 45 ? 'ysu' : null; if (m) ek('sera' + i, ['h_gun_' + m], 'hn_gun_sera', yatakYeri(O, i), yatakDur(O, i), 'yatak_' + i); });
  if (s.parca > 0 && s.govde < 85 && !s.insa) ek('yama', ['h_gun_yama', { n: Math.round(s.govde) }], 'hn_gun_yama', I.levha_al.p, I.levha_al.dur, 'yamala');
  if (!n.yok && n.hal === 'ahir' && s.g > .5 && s.t > (n.sutT ?? 0) && n.aclik < 70 && !el) kapi ? ek('sag', ['h_gun_sag'], 'hn_gun_sag', I.ahir_kapi.p, I.ahir_kapi.dur, 'ahir_kapi') : ek('sag', ['h_gun_sag'], 'hn_gun_sag', [n.p[0], .7, n.p[2]], null, 'sag');
  return L[digeri] ?? null;
}
const insa = O => { const id = O.s.insa.id, y = gelYer(O, id); return H('insa', ['h_insa', { k: 'gel_' + id }], ['gn_' + id], y.p, y.dur, 'insa', { oran: O.s.insa.t }); };
function oy(O, o, tur, m, n, x) { const s = O.s, Y = s.oylama[tur]; if (!Y) return null; const I = O.h.v.istasyonlar, e = Y.oy[o.i] != null; return H('oy_' + tur, [e ? 'h_oy_bekle' : m, x], e ? null : [n], e ? null : I.rota.p, I.rota.dur, 'oy_' + tur, { tab: tur === 'gelisim' ? 'gelisim' : 'rota', oy: tur, verdi: e }); }
/** Montajın o anki adımı; tek kişide vinç tuttuğu için söz ve işaret doğrudan sıradaki cıvataya gider. */
const montaj = O => { const M = O.s.eva?.montaj, id = O.s.insa?.id ?? M.id, on = id.startsWith('onar:'), yuvada = M?.faz === 'hizala', n = M ? M.civ.filter(c => c >= 1).length : 0, tek = O.kisiSay() < 2, c = yuvada && tek && M.vinc && O.M.eva.civataYer ? O.M.eva.civataYer(M, M.civ.findIndex(c => c < 1)) : M?.faz === 'getir' && O.M.eva.ganYer && !O.s.oy.some(q => [q.tutu, q.sag].some(r => r?.t === 'gan' && r.id === M.gan)) ? (g => g && O.M.eva.ganYer(O, g))(O.s.eva.gan.find(n => n.id === M.gan)) ?? null : null; /* önce parçanın kendisi, tutunca çerçeve */ return [[yuvada ? (tek ? 'h_mon_tek' : 'h_mon_sik') : tek ? 'h_mon_gotur_tek' : 'h_mon_gotur', { k: on ? 'yd_' + id.slice(5) : 'gel_' + id, n }], [on ? 'hn_onar_al' : 'gn_' + id], c ?? M?.p ?? null, { oran: yuvada ? .4 + n * .15 : .1 }]; };
function durak(O, o, I) {
  const s = O.s, E = s.eva, top = E?.top?.parca ?? 0, al = E?.al?.parca ?? 0, b = bedel(O), bitti = s.durak.yapildi && !s.oylama.gelisim && !s.insa, kal = top - al, disi = s.oy.some(q => q.yer === 'dis' && !(q.olu > 0)), gidis = s.ayril;
  if (!gidis && s.insa?.dis && s.oylama.gelisim == null) { const [m, n, p, x] = montaj(O); return o.yer === 'dis' ? H('montaj', m, n, p, null, null, x) : disariYol(O, o, I, m, n); } if (o.yer === 'dis' && s.oylama.gelisim && s.oylama.gelisim.oy[o.i] == null) return H('oy_gelisim', ['h_gelisim_dis'], ['hn_gelisim'], null, null, null, { tab: 'gelisim', oy: 'gelisim' });
  if (!gidis && o.yer === 'dis' && !s.insa && E?.montaj?.id.startsWith('onar:')) { const [m, n, p, x] = montaj(O); return H('montaj', m, n, p, null, null, x); } const oa = !gidis && o.yer === 'dis' && s.durak.yapildi ? onarAday(O) : null; if (oa) return H('onar_al', ['h_onar_al', { k: 'yd_' + oa }], ['hn_onar_al'], onarYeri(O));
  if (gidis && o.yer === 'dis') return H('don', ['h_don', { sn: Math.ceil(gidis.t) }], ['hn_don'], O.h.v.dis.giris); if (o.yer === 'dis' && s.durak.yapildi && s.yakitD < 17 && (E?.top?.yakit ?? 0) > (E?.al?.yakit ?? 0)) return H('topla', ['h_topla_yakit'], ['hn_yakit_az', { n: Math.round(s.yakitD) }], null);
  if (o.yer === 'dis') { const G = tasinan(O, o); if (G && !s.durak.yapildi) return H('getir', ['h_getir', { n: G }], ['hn_getir'], O.h.v.dis.giris, null, null, { oran: Math.min(1, (s.parca + G) / b), ad: 'hava_kilidi' }); }
  if (o.yer === 'dis') return kal > 0 && s.parca < b && !s.durak.yapildi ? H('topla', ['h_topla', { n: Math.max(1, b - s.parca - (o.torba?.parca ?? 0)) }], ['hn_topla' + (s.gel.halka ? '' : '_halka')], enYakinParca(O, o), null, null, { oran: Math.min(1, (s.parca + (o.torba?.parca ?? 0)) / b) }) : H('topla', [kal > 0 ? 'h_topla_fazla' : 'h_don_bos', { n: kal }], ['hn_fazla'], kal > 0 ? null : O.h.v.dis.giris);
  if (s.oylama.gelisim && s.oylama.gelisim.oy[o.i] == null) return oy(O, o, 'gelisim', 'h_gelisim', 'hn_gelisim'); if (s.insa) return insa(O); if (!bitti && kal > 0 && !gidis || s.oylama.gelisim) { if (s.oylama.gelisim) return oy(O, o, 'gelisim', 'h_gelisim', 'hn_gelisim'); return disariYol(O, o, I, ['h_disari', { n: Math.max(1, b - s.parca) }], ['hn_topla' + (s.gel.halka ? '' : '_halka')]); }
  if (!gidis && s.yakitD < 17 && (E?.top?.yakit ?? 0) > (E?.al?.yakit ?? 0) && E.t < (E.sure ?? 300) - 60) return o.yer === 'dis' ? H('topla', ['h_topla_yakit'], ['hn_yakit_az', { n: Math.round(s.yakitD) }], null) : disariYol(O, o, I, ['h_topla_yakit'], ['hn_yakit_az', { n: Math.round(s.yakitD) }]);
  if (gidis) return H('ayrilma', [disi ? 'h_bekle_dis' : 'h_ayrilma', { sn: Math.ceil(Math.max(0, gidis.t)) }], null, null); return oy(O, o, 'rota', s.rota.yol.length >= 5 ? 'h_rota_son' : 'h_rota', s.rota.yol.length >= 5 ? 'hn_rota_son' : 'hn_rota') ?? H('bekle', ['h_rota_az'], null, null);
}
/** Dışarıda elindeki ve torbandaki parça: yeniliğe yetiyorsa, torba doluysa ya da elde büyük parça varsa gemiye götürülecek sayı; değilse 0. */
function tasinan(O, o) { const E = O.s.eva, t = o.torba?.parca ?? 0, g = [o.sag, o.tutu].filter(r => r?.t === 'gan').map(r => E?.gan?.find(n => n.id === r.id)).find(n => n?.b && n.ne === 'parca'), dolu = Object.values(o.torba ?? {}).reduce((a, x) => a + x, 0) >= (O.V.eva?.torba ?? 4); return g ? t + (g.m ?? 1) : t && (dolu || O.s.parca + t >= bedel(O)) ? t : 0; }
/** En yakın sökülecek parça (kapıdan değil, oyuncudan); küçükler önce. */
function enYakinParca(O, o) { const E = O.s.eva, yer = O.M.eva?.ganYer; if (!yer || !E?.gan) return null; let p = null, eu = 1e9; for (const n of E.gan) { if (n.ne !== 'parca' || O.s.oy.some(q => q !== o && [q.tutu, q.sag].some(r => r?.t === 'gan' && r.id === n.id))) continue; const q = yer(O, n), u = Math.hypot(q[0] - o.p[0], q[1] - o.p[1], q[2] - o.p[2]) + (n.sok ? 9 : 0); if (u < eu) { eu = u; p = q; } } return p; }
/** Dışarı çıkış sırası: giysi, ip, kilit. */
export function disariYol(O, o, I, m, n) { const K = O.s.hk; if (odada(o)) return H('cikis', K.dis > .8 ? ['h_kapidan'] : m, n, K.dis > .8 ? [7.9, 1, -2] : I.kilit_oda.p, null, 'kilit_oda', { ad: K.dis > .8 ? 'cik' : 'kilit_oda' }); if (!o.giysi) return H('cikis', m, n, I.giysi.p, I.giysi.dur, 'giysi', { ad: 'giysi' }); if (!o.ip) return H('cikis', m, n, I.ip.p, I.ip.dur, 'ip', { ad: 'ip' }); return H('cikis', m, n, K.ic > .6 ? [5.9, 1, -2] : I.hava_kilidi.p, I.hava_kilidi.dur, 'kilit', { ad: K.ic > .6 ? 'oda' : 'hava_kilidi' }); }
/** Kalkış salonu: ağaç → yakıt → yük → giysi ve tablet → bin → otur. */
function ist(O, o, IG) {
  const S = O.s.ist, I = O.h.v.ist; if (!S) return null; const agac = S.yuk.find(y => y.tur === 'agac'), dolu = doluYer(O), hepsi = O.V.yuk.sinir, yuz = { n: dolu, top: hepsi }, BANT = [I.tunelX - 1.8, 1.2, -2], hazir = o.giysi && o.tablet;
  if (o.yer === 'ic') return o.koltuk != null ? H('otur', ['h_ist_bekle'], null, null) : agac && agac.kim == null ? H('geri', ['h_geri_fidan'], ['hn_fidan'], IG.hava_kilidi.p, IG.hava_kilidi.dur, 'istasyona') : S.t > 25 && (!(o.giysi && o.tablet) || S.hat.yakit.yuva == null && S.hat.yakit.kim == null) ? H('geri', ['h_geri'], [o.giysi && o.tablet ? 'hn_yakit' : 'hn_geri_giysi'], IG.hava_kilidi.p, IG.hava_kilidi.dur, 'istasyona') : koltuk(O, o);
  if (o.hat === 'y_agac') return H('fidan_gotur', ['h_fidan_tasi'], ['hn_fidan'], BANT, [I.tunelX - 1.6, 0, -2], null); if (o.hat?.startsWith('y_')) return H('yuk_gotur', ['h_yuk_gotur'], ['hn_yuk_at'], BANT, [I.tunelX - 1.6, 0, -2], null, { oran: dolu / hepsi }); if (o.hat === 'yakit') { const y = I.yuva[S.ilk ? S.yer.fuel : 1]; return H('tak', ['h_hortum_tak'], ['hn_yakit'], y.p, y.dur, 'tak_'); }
  if (agac && agac.kim == null) return H('fidan_al', ['h_fidan_al'], ['hn_fidan'], [agac.p[0], agac.p[1] + .3, agac.p[2]], [agac.p[0] + .8, 0, agac.p[2] - .3], 'yuk_agac'); const geri = S.t < 24;
  if (!geri && S.hat.yakit.yuva == null && S.hat.yakit.kim == null) return H('hortum', ['g_ist_hortum'], ['hn_yakit'], I.hortum.p, I.hortum.dur, 'hat_yakit');
  if (S.t > 75 && dolu < hepsi && (hazir || dolu < 5)) { let en = null, eu = 1e9; for (const y of S.yuk) if (y.kim == null && y.tur !== 'agac' && O.V.yuk.tur[y.tur].yer + dolu <= hepsi) { const u = uz2(y.p, o.p); if (u < eu) { eu = u; en = y; } } if (en) return H('yukle', ['h_yukle', yuz], [hazir && S.hat.yakit.yuva != null ? 'hn_yukle_bin' : 'hn_yukle'], [en.p[0], .7, en.p[2]], [en.p[0], 0, en.p[2]], 'yuk_' + en.id, { oran: dolu / hepsi, yuk: en.id }); }
  if (!geri) { if (!o.giysi) { const n = I.dolap.findIndex((_, n) => S.giysi[n] == null); if (n >= 0) return H('giysi', ['h_giysi_al'], ['hn_giysi'], I.dolap[n].p, I.dolap[n].dur, 'giysi_' + n); } if (!o.tablet) { const n = I.tablet.findIndex((_, n) => S.tablet[n] == null); if (n >= 0) return H('tablet', ['h_tablet'], ['hn_tablet'], I.tablet[n].p, I.tablet[n].dur, 'tablet_' + n); } }
  return H('bin', ['g_ist_bin'], ['hn_bin'], I.kapi.c, I.tunelAgzi, null);
}
export { ayakta, kapsulu, sag, uz2 };
