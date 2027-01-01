// Dışarısı (uzay yürüyüşü): dışa açık işlevler. Kural saf JS, durum `s.eva` + `s.disHayvan` + oyuncudaki birkaç alan.
// Sıra: oyuncu.js → evaHareket (kişi başına) · oyun.js adim → evaAdim (bir kez) · aday listesi → evaAdaylar.
import { art, bakisV, bir, boy, cik, ic, kis, orta, uz } from './vek.js';
import { enYakin, govde, noktaHiz, noktaYer, yerele, yon } from './cisim.js';
import { bagCoz, ipYolu, zincirAdim, zincirKur } from './ip.js';
import { V, ayni, bagliKume, coz, disarida, evaDurum, firlat, ganHiz, ganSal, ganYer, getir, hayvanlar, kaydir, makara, sac, torbaSay, tutan } from './durum.js';
import { birak, cikti, elTut, evaAdaylar, evaHareket, evaIpucu, kementCoz, kementHedef } from './hareket.js';
import { burun, hayvanDisAdim } from './hayvan.js';
import { DURAKLAR, durakAdim, durakIvme, durakKur, gayzer, golgede, gunesYon, sel, selYon, zaman } from './durak.js';
import { evaMontaj, montajAd, montajAdim, montajGan, montajSil } from './montaj.js';
import { evaBot } from './bot.js';
export { evaHareket, evaAdaylar, evaIpucu, evaBot, DURAKLAR, gayzer, golgede, gunesYon, sel, selYon, zaman, makara, ganYer, ganHiz, coz as evaCoz, burun, orta, yerele, hayvanlar };
export { evaMontaj, montajAd, montajGan, civataYer } from './montaj.js';
export { govdeler, koken, dunya, enYakin, noktaYer } from './cisim.js';
export { zincirAdim, zincirKur } from './ip.js';

/** Durağa varıldı. durak: {id, tohum, tehlike, zor} ya da kimlik. */
export function evaKur(O, durak) {
  const a = typeof durak === 'string' ? { id: durak } : durak, s = O.s, ip = (s.eva?.ip ?? []).filter(x => x.a?.t === 'mak'); const mon = s.eva?.montaj?.id; s.eva = null; const E = evaDurum(O); O._ev = {}; O._evaZ = new Map(); Object.assign(E, { id: a.id, tohum: a.tohum ?? 1, zor: a.zor ?? 0, tehlike: a.tehlike ?? [], sure: V(O).sure, sur: 0, doruk: false, gec: false, ip, no: 50 });
  O._evaIvme = null; durakKur(O, a.id); O._evaIvme = durakIvme(O); for (const o of s.oy) { o.ucT = 0; o.torba ??= {}; } if (mon) evaMontaj(O, mon); O.de('eva_basladi', { d: a.id }); O.mesaj('eva_' + a.id + '_basla'); return E;
}
/** Duraktan ayrılınca: kalan ganimet (gemideki geçide süzülmüş olanlar dahil) ve özeller. */
export function evaBitir(O) {
  const E = evaDurum(O), R = { yakit: 0, parca: 0, yiyecek: 0, tohum: 0, su: 0, ozel: [], kurtar: E.kurtar, al: { ...E.al } }; for (const k of ['sapan', 'pil']) if (E.al[k]) R.ozel.push(k); for (const o of O.s.oy) { if (o.yer !== 'dis') { bosalt(O, o); } o.tutu = o.sag = o.bin = null; }
  const ip = E.ip.filter(x => x.a.t === 'mak'); const mon = E.montaj?.id; O.s.eva = null; const Y = evaDurum(O); Y.ip = ip; if (mon) evaMontaj(O, mon); O._evaIvme = null; O._ev = {}; O.de('eva_bitti', { al: R.al, ozel: R.ozel }); return R;
}
const bosalt = (O, o) => { for (const [k, m] of Object.entries(o.torba ?? {})) if (m > 0) getir(O, k, m, o.i); o.torba = {}; };
/** Kapı önünde (büyük ganimet, hayvan) gemiye alınan yer. */
const kapida = (O, p, R = V(O).gemi.kapi) => { const g = O.h.v.dis.giris; return uz(p, [g[0] + .4, g[1] + 1, g[2]]) < R; };

export function evaAdim(O, dt) {
  const E = evaDurum(O), D = V(O), s = O.s; if (O.tahmin) return; O._evaZ ??= new Map(); E.t += dt; if (E.id && !O._evaIvme) O._evaIvme = durakIvme(O);
  // gemi yaklaşıyor: gemi dışındaki her şey ona doğru kayar
  if (E.yak && E.t - E.yak < .2) { const k = Math.min(D.gemi.yaklas * dt, D.gemi.enCok - E.of); if (k > 0) { E.of = Math.round((E.of + k) * 1e4) / 1e4; E.sur++; const kay = yon([0, 0, -k]); for (const o of disarida(O)) if (!(o.tutu?.t === 'gemi')) for (let i = 0; i < 3; i++) o.p[i] += kay[i]; for (const h of hayvanlar(O)) for (let i = 0; i < 3; i++) h.p[i] += kay[i]; for (const n of E.gan) if (n.c == null) n.p = art(n.p, kay); if (!E.yakD) { E.yakD = true; O.de('eva_yaklasiyor', {}); } } } else E.yakD = false;
  durakAdim(O, dt); hayvanDisAdim(O, dt); kementler(O, dt); oyuncular(O, dt); baglar(O, dt); montajAdim(O, dt); ganimet(O, dt); ucanlar(O, dt);
  if (E.id) { if (!E.uyari && E.t > E.sure - D.uyar) { E.uyari = true; O.mesaj('eva_don'); O.de('eva_don', { sn: D.uyar }); } if (E.t > E.sure) { if (!E.gec) { E.gec = true; O.mesaj('eva_gec'); O.de('eva_gec', {}); } s.govde -= D.gecGovde * dt; } }
}
/** Gemi dışına çıkan/giren, tek kişilik yardım, geçersiz eller. */
function oyuncular(O, dt) {
  const E = O.s.eva, D = V(O); for (const o of O.s.oy) {
    if (o.yer !== 'dis') { if (o.itici != null) { o.itici = null; o.tutu = o.sag = o.bin = null; o.ucus = false; o.zam = 1; if (o.yer === 'ic' && !(o.olu > 0)) { const n = torbaSay(o); bosalt(O, o); if (n) O.de('eva_bosaltti', { i: o.i, n }); } else o.torba = {}; for (const x of [...E.ip]) if ([x.a, x.b].some(r => r.t === 'oy' && r.i === o.i)) { E.ip.splice(E.ip.indexOf(x), 1); if (x.tur === 'kement') birak(O, x.b); O._evaZ.delete(x.id); } o.isi = 0; o.kopuk = 0; o.filiz = 0; } continue; }
    if (o.itici == null) cikti(O, o); if (o.olu > 0) { o.tutu = o.sag = o.bin = null; continue; } if (o.itici != null && O.kisiSay() === 1 && !o.ip && !o.ipV) { o.ip = true; } o.ipV = 1;
    const m = E.ip.find(x => x.tur === 'gemi' && x.b.i === o.i); if (o.ip && !m) E.ip.push({ id: ++E.no, tur: 'gemi', a: { t: 'mak' }, b: { t: 'oy', i: o.i }, L: uz(orta(o), makara(O)) + .8, can: 1 }); else if (!o.ip && m) { E.ip.splice(E.ip.indexOf(m), 1); O._evaZ.delete(m.id); }
    if (torbaSay(o) && kapida(O, orta(o), 2.4)) { const n = torbaSay(o); bosalt(O, o); O.de('eva_bosaltti', { i: o.i, n }); }
    if (o.tutu?.t === 'hay' && o.ceken == null || o.sag?.t === 'hay') { /* hayvanı kapıya getirdi mi: ganimet() bakar */ } void dt; void D;
  }
}
/** Havadaki kementler. */
function kementler(O, dt) {
  const E = O.s.eva, D = V(O).kement; for (const k of [...E.kem]) {
    const o = O.s.oy[k.i], t = E.t - k.t0, sil = bos => { E.kem.splice(E.kem.indexOf(k), 1); if (bos && o) { o.kemT = D.don; O.de('eva_kement_bos', { i: k.i }); } }; if (!o || o.yer !== 'dis' || o.olu > 0) { sil(); continue; } const p = art(k.p0, k.v0, t); if (uz(p, orta(o)) > D.menzil) { sil(true); continue; }
    let en = null, eu = D.yakala; for (const h of kementHedef(O, o)) { const u = Math.max(0, uz(h.p, p) - h.R); if (u < eu) { eu = u; en = h.r; } } let yz = null; if (!en) { yz = enYakin(O, p, .3); if (yz && t > .05) en = yz.g ? { t: 'cis', id: yz.g.c.id, q: noktaYerelS(yz) } : { t: 'gemi', q: yz.p.map(x => Math.round(x * 100) / 100) }; } if (!en) continue; sil();
    const b = coz(O, en); if (!b) continue; E.ip.push({ id: ++E.no, tur: 'kement', a: { t: 'oy', i: k.i }, b: en, L: Math.round((uz(orta(o), b.p) + .25) * 100) / 100, can: 1 }); if (en.t === 'gan' && b.n.c != null && !(b.n.ne === 'sapan')) { ganSal(O, b.n, b.p, [...b.v]); }
    const q = en.t === 'oy' ? O.s.oy[en.i] : null; if (q) q.sersem = Math.min(q.sersem, .2); O.de('eva_kement_tuttu', { i: k.i, t: en.t, kim: q ? q.i : null, tur: b.h?.tur, ucan: !!q?.ucus, p: b.p }); if (q?.ucus) q.ucK = 20; if (b.h) b.h.uzT = Math.max(b.h.uzT ?? 0, .01);
  } void dt;
}
const noktaYerelS = e => { const d = cik(e.p, e.g.p), M = e.g.M; return [M[0] * d[0] + M[3] * d[1] + M[6] * d[2], M[1] * d[0] + M[4] * d[1] + M[7] * d[2], M[2] * d[0] + M[5] * d[1] + M[8] * d[2]].map(x => Math.round(x * 100) / 100); };

/** Eller ve ipler: bir arada, kuvveti sınırlı çözüm. */
function baglar(O, dt) {
  const E = O.s.eva, D = V(O), K = [], B = new Map(), al = r => { const k = r.t === 'oy' ? 'o' + r.i : r.t === 'hay' ? 'h' + r.id : r.t === 'gan' ? 'g' + r.id : null; if (k && B.has(k)) return B.get(k); const b = coz(O, r); if (b && k) B.set(k, b); return b; };
  for (const o of O.s.oy) {
    if (o.yer !== 'dis' || o.olu > 0) continue; for (const el of ['tutu', 'sag']) {
      const t = o[el]; if (!t) continue; const A = al({ t: 'oy', i: o.i }), b = al(t); if (!b) { o[el] = null; continue; } const d = cik(b.p, A.p), u = boy(d) || 1e-6, n = d.map(x => x / u), sbt = t.t === 'cis' || t.t === 'gemi', R = sbt ? .8 : t.t === 'hay' && b.h.tur === 'inek' ? 1.55 : t.t === 'gan' ? .85 : D.el.boy, kars = t.t === 'oy' && [b.o.tutu, b.o.sag].some(r => r?.t === 'oy' && r.i === o.i); t.L = Math.max(R, t.L - dt * (o.ceken == null ? 1.5 : .6)); // çekip kendine yaklaştırır
      if (u > D.el.kop + (t.t === 'hay' ? .8 : 0)) { kaydir(O, o, el); continue; } if (b.w > .009 && !b.n?.sab && (t.t === 'gan' || t.t === 'hay') && el === 'sag') { const bk = bakisV(o), h = [A.p[0] + bk[0] * .95, A.p[1] + .18 + bk[1] * .8, A.p[2] + bk[2] * .95], mr = (1 / b.w) / (1 / b.w + 100); for (let i = 0; i < 3; i++) { const a = ((h[i] - b.p[i]) * 5 - (b.v[i] - o.v[i])) * Math.min(1, dt * 7); b.v[i] += a * (1 - mr); o.v[i] -= a * mr; } }
      K.push({ A, B: b, ua: n, ub: n.map(x => -x), C: u - t.L, F: D.el.kuvvet * (kars ? D.el.iki : 1) * (sbt ? 1.3 : 1), o, el, t }); if (sbt) { const yv = b.v; for (let i = 0; i < 3; i++) o.v[i] += (yv[i] - o.v[i]) * Math.min(1, dt * 3.2); }
    }
  }
  for (const x of [...E.ip]) {
    const A = al(x.a), b = al(x.b); if (!A || !b) { E.ip.splice(E.ip.indexOf(x), 1); O._evaZ.delete(x.id); if (x.a.t === 'oy') birak(O, x.b); continue; } let Z = O._evaZ.get(x.id); if (!Z) O._evaZ.set(x.id, Z = zincirKur(A.p, b.p)); zincirAdim(O, Z, A.p, b.p, Math.min(x.L, uz(A.p, b.p) * 1.5 + 2), dt, O._evaIvme); const [L, ua, ub] = ipYolu(Z, A.p, b.p); let F = D.kement.kuvvet, it = 0;
    if (x.tur === 'gemi') {
      const o = b.o, M = D.makara, ust = M.boy * (O.yeni?.('uzun_ip') ? M.uzunKat : 1), icer = E.mak && E.mak.kim === o.i && E.t - E.mak.t < .15, cek = icer || o.ceken === x.id || x.oto; F = M.kuvvet; const v = icer ? M.iceriden : x.oto ? 3 : M.hiz; if (cek) { x.L = Math.max(1, Math.min(x.L, L + .3) - v * Math.min(1, .25 + L / 6) * dt); x.cek = 1; } else { x.cek = 0; if (L > x.L - .5) x.L = Math.min(ust, L + .5); else if (x.L > L + 1.6) x.L -= M.topla * dt; } x.L = Math.min(ust, x.L); if (x.oto && L < 2.4) x.oto = false; o.ipU = Math.round(L / ust * 50) / 50;
      if (L >= ust * .995) { if (!x.ger_) { x.ger_ = true; O.de('ip_gerildi', { i: o.i }); } } else if (L < ust * .95) x.ger_ = false;
    } else if (x.tur === 'kement') { const o = A.o; x.cek = 0; if (o.ceken === x.id || b.o?.ceken === x.id) { x.L = Math.max(D.kement.kisa, Math.min(x.L, L + .2) - D.kement.cek * dt); x.cek = 1; } } else F = 2200;
    x.L = Math.round(x.L * 1000) / 1000; K.push({ A, B: b, ua, ub, C: L - x.L, F, it, x });
  }
  bagCoz(K, dt); const sars = O.s.sarsinti ?? 0;
  for (const k of K) {
    if (k.o) { const t = k.t, yuk = k.T > D.el.yuk ? (k.T - D.el.yuk) / D.el.kuvvet : 0; t.g = kis(t.g + dt * ((yuk ? -yuk * D.el.yor : D.el.dinlen) - (t.kay ? D.el.kaygan + D.el.dinlen : 0) - sars * .25), 0, 1); t.T = Math.round(k.T / 50) * 50; if (t.g <= 0) kaydir(O, k.o, k.el); }
    else { const x = k.x, ger = Math.round(Math.min(1, k.T / k.F) * 20) / 20; if (ger > .55 && !((x.ger ?? 0) > .55)) O.de('eva_ip_gerildi', { id: x.id, p: k.B.p }); x.ger = ger; x.doyT = k.doy ? (x.doyT ?? 0) + dt : Math.max(0, (x.doyT ?? 0) - dt * 2); if (x.doyT > D.makara.kop) x.kopN = 'gerildi'; }
    for (const b of [k.A, k.B]) if (b.n && b.w) { b.n.p = art(b.p, [0, 0, 0]); b.n.v = b.v; b.n.t0 = E.t; b.n.a = null; b.n.elde = E.t; }
  }
  for (const n of E.gan) if (n.elde === E.t) { const iv = O._evaIvme?.(n.p); for (let i = 0; i < 3; i++) { if (iv) n.v[i] += iv[i] * dt; n.v[i] *= Math.exp(-dt * .12); n.p[i] = Math.round((n.p[i] + n.v[i] * dt) * 1000) / 1000; n.v[i] = Math.round(n.v[i] * 1000) / 1000; } } else if (n.elde) { n.elde = 0; }
  for (const x of [...E.ip]) if (x.kopN) ipKop(O, x, x.kopN);
}
function ipKop(O, x, neden) {
  const E = O.s.eva; E.ip.splice(E.ip.indexOf(x), 1); O._evaZ.delete(x.id); const b = coz(O, x.b); if (x.tur === 'gemi') { const o = O.s.oy[x.b.i]; o.ip = false; if (!o.tutu && !o.sag) { o.ucus = true; O.de('ipsiz', { i: o.i }); } } else birak(O, x.b); O.de('eva_ip_koptu', { id: x.id, neden, i: x.tur === 'gemi' ? x.b.i : x.a.i ?? null, p: b?.p }); O.mesaj('eva_ip_' + neden);
}
/** Serbest ganimet: kapıya varan gemiye girer, çok uzaklaşan kaybolur; kırılgan kapsül çarpınca patlar. Hayvanlar da kapıdan girer. */
function ganimet(O, dt) {
  const E = O.s.eva, g0 = O.h.v.dis.giris; E.ganT = (E.ganT ?? 0) + 1;
  for (const n of [...E.gan]) {
    if (n.c != null || n.sab) continue; const p = ganYer(O, n); if (n.ne !== 'montaj' && kapida(O, p)) { const o = O.s.oy.find(o => [o.tutu, o.sag].some(r => r?.t === 'gan' && r.id === n.id)) ?? O.s.oy[E.ip.find(x => x.b.t === 'gan' && x.b.id === n.id)?.a.i]; E.gan.splice(E.gan.indexOf(n), 1); for (const q of O.s.oy) for (const k of ['tutu', 'sag']) if (q[k]?.t === 'gan' && q[k].id === n.id) q[k] = null; getir(O, n.ne, n.m, o?.i ?? null); continue; }
    const uzk = uz(p, g0); if (uzk > 110) { E.gan.splice(E.gan.indexOf(n), 1); O.de('eva_kayboldu', { ne: n.ne }); continue; } if ((E.ganT + n.id) % 4) continue; const e = enYakin(O, p, n.b ? .35 : .18); if (!e) continue; const v = ganHiz(O, n), yv = e.g ? noktaHiz(e.g, e.p) : [0, 0, 0], r = cik(v, yv), vn = ic(r, e.n); if (vn >= -.02) { if (n.a) ganSal(O, n, art(e.p, e.n, n.b ? .35 : .2), yv); continue; } const hz = -vn;
    if (n.kir && hz > n.kir) { E.gan.splice(E.gan.indexOf(n), 1); O.de('eva_kirildi', { ne: n.ne, p }); O.mesaj('eva_tohum_kirildi'); continue; } const y = cik(v, e.n.map(x => x * vn * 1.45)); if (n.elde === E.t) { n.v = y; n.p = art(e.p, e.n, n.b ? .35 : .18); } else ganSal(O, n, art(e.p, e.n, n.b ? .36 : .2), y.map(x => x * .8)); if (hz > .6) O.de('eva_tin', { ne: n.ne, hiz: hz, p });
  }
  for (const h of [...hayvanlar(O)]) if (kapida(O, h.p, h.tur === 'inek' ? 3.2 : 2.4) && (h.uzT === 0 || h.t > 4) && (h.tur !== 'inek' || tutan(O, { t: 'hay', id: h.id }).length || E.ip.some(x => x.b.t === 'hay' && x.b.id === h.id) || O.s.oy.some(o => o.bin === h.id))) { O.s.disHayvan.splice(O.s.disHayvan.indexOf(h), 1); for (const o of O.s.oy) { if (o.bin === h.id) o.bin = null; for (const k of ['tutu', 'sag']) if (o[k]?.t === 'hay' && o[k].id === h.id) o[k] = null; } for (const x of E.ip.filter(x => x.b.t === 'hay' && x.b.id === h.id)) E.ip.splice(E.ip.indexOf(x), 1); if (h.yeni) getir(O, 'yiyecek', 1, null); else O.hayvanIceri?.(h.id); O.de('eva_hayvan', { tur: h.tur, ne: 'girdi', p: [...h.p] }); O.mesaj(h.tur === 'inek' ? 'eva_inek_dondu' : 'eva_hayvan_dondu', { k: h.tur }); } void dt;
}
/** Kim savruluyor: bağı yok, tutunacak yer uzakta, hızı var ya da iticisi boş. */
function ucanlar(O, dt) {
  const E = O.s.eva, D = V(O).ucus, g0 = O.h.v.dis.giris, K = bagliKume(O); for (const o of O.s.oy) {
    if (o.yer !== 'dis' || o.olu > 0) { o.ucus = false; o.ucT = 0; continue; } const bagli = K.has('o' + o.i); o.bag = bagli; if (o.ucK > 0) o.ucK = Math.max(0, o.ucK - dt); let u = false; const dost = !bagli && O.s.oy.some(q => q !== o && q.yer === 'dis' && !(q.olu > 0) && q.itici > 8 && !(q.itT > 0) && !(q.sersem > 0) && ([o.tutu, o.sag].some(r => r?.t === 'oy' && r.i === q.i) || [q.tutu, q.sag].some(r => r?.t === 'oy' && r.i === o.i))); if (!bagli && !dost) { const e = enYakin(O, orta(o), D.bos), hz = boy(o.v), us = e ? e.u : 99; u = us > 2.4 && hz > D.hiz && (o.itT > 0 || o.sersem > 0 || o.itici < 6 || o.ucus) || us > D.bos - .5 && uz(o.p, g0) > 16; if (o.ucus && !u && us > 2 && hz > .5) u = true; }
    if (u && !o.ucus) { o.ucus = true; O.de('ipsiz', { i: o.i, p: orta(o) }); O.mesaj('eva_ucuyor', { i: o.i }); } else if (!u && o.ucus) { o.ucS = (o.ucS ?? 0) + dt; if (bagli && o.ucS > .15 || o.ucS > 1.2) { o.ucus = false; o.ucS = 0; if (bagli) O.de('kurtuldu', { i: o.i }); } } else o.ucS = 0;
    o.ucT = o.ucus ? (o.ucT ?? 0) + dt : Math.max(0, (o.ucT ?? 0) - dt * 3); const tek = disarida(O).length + O.s.oy.filter(q => q.yer === 'ic' && !(q.olu > 0)).length <= 1;
    if (tek && !o.ip && o.ucT > D.kanca && !E.kanca) { E.kanca = true; o.ip = true; O.de('eva_kanca', { i: o.i, p: orta(o) }); O.mesaj('eva_kanca'); E.ip.push({ id: ++E.no, tur: 'gemi', a: { t: 'mak' }, b: { t: 'oy', i: o.i }, L: uz(orta(o), makara(O)) + .5, can: 1, oto: true }); }
    if (o.ucT > D.sure && uz(o.p, g0) > D.uzak || uz(o.p, g0) > 150) { O.de('eva_kayip', { i: o.i }); O.olum(o, 'uzay'); }
  }
}
export function evaSorunlar(O) {
  const E = O.s.eva, D = V(O), L = [], I = O.h.v.istasyonlar.hava_kilidi.p; if (!E?.cis) return L; for (const o of disarida(O)) { if (o.ucus) L.push({ id: 'ucuyor_' + o.i, onem: 96, p: I, m: ['so_ev_ucuyor', { i: o.i, sn: Math.max(0, Math.ceil(D.ucus.sure - (o.ucT ?? 0))) }] }); if ((o.isi ?? 0) > .6) L.push({ id: 'pis_' + o.i, onem: 70, p: null, m: ['so_ev_pis', { i: o.i }] }); }
  const M = E.montaj; if (M) L.push({ id: 'montaj', onem: 42, p: I, m: [M.faz === 'getir' ? 'so_ev_montaj' : 'so_ev_civata', { k: montajAd(M.id), n: M.civ.filter(c => c >= 1).length }] });
  for (const h of hayvanlar(O)) if (h.tur === 'inek') L.push({ id: 'dis_inek', onem: 80, p: I, m: ['so_ev_inek'] }); const n = hayvanlar(O).filter(h => h.tur !== 'inek' && !h.yeni).length; if (n) L.push({ id: 'dis_hayvan', onem: 55, p: I, m: ['so_ev_hayvan', { n }] }); if (E.id && E.t > E.sure - D.uyar) L.push({ id: 'eva_don', onem: E.gec ? 85 : 62, p: I, m: [E.gec ? 'so_ev_gec' : 'so_ev_don', { sn: Math.max(0, Math.ceil(E.sure - E.t)) }] }); return L;
}
/** Telsiz: dinleyen ile konuşan arasındaki kısıklık 0..1 ve cızırtı 0..1 (sesli sohbet süzgeci için). */
export function evaTelsiz(O, a, b) { const A = O.s.oy[a], B = O.s.oy[b]; if (!A || !B || A.yer !== 'dis' && B.yer !== 'dis') return null; const p = o => (o.yer === 'dis' ? o.p : O.h.v.dis.giris), u = uz(p(A), p(B)), k = kis(1 - (u - 12) / 70, .12, 1); return { ses: k, cizirti: kis((u - 15) / 50, 0, .8) * (A.ucus || B.ucus ? 1.25 : 1) }; }
void [montajGan, montajSil, ayni, bir, elTut, firlat, govde, hayvanDisAdim, kementCoz, noktaYer, sac];
/** Ağa gitmesi gerekmeyen alan adları (kod.js GIZLI'ye eklenir). */
export const EVA_GIZLI = ['golT', 'gzT', 'selT', 'hrT', 'cT', 'gT', 'sesT', 'tekT', 'uzT', 'itT', 'itU', 'ucS', 'kurT', 'tutB', 'kemT', 'kapT', 'buzT', 'yasT', 'surQ', 'ucK', 'doyT', 'akT', 'ganT', 'ipT', 'gazT', 'elde', 'kpT', 'qq', 'ipV', 'ger_', 'uy', 'gt', 'pisD', 'tasD', 'yakD', 'yak', 'R', 'tehlike', 'yT', 'yp', 'bek', 'don', 'otur'];
