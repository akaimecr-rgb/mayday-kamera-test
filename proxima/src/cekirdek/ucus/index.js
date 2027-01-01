// UÇUŞ modülü (saf JS). Dışa verilen: ucusKur, ucusAdim, ucusAdaylar, ucusSorunlar, ucusBot, ucusTahmin, ucusUyari, DUMEN. Ayrıntı: OKU.md
import { Rasgele } from '../rasgele.js';
import { A, DESEN, TEHLIKE } from './ayar.js';
import { ac, bosluk, cekim, yeri } from './desen.js';
import { inisAdim, inisKur } from './inis.js';
import { ucusBot } from './pilot.js';
import { calisir, motorYak } from '../sistemler.js';
export { ucusBot }; export { A as UCUS_AYAR } from './ayar.js'; export { inisAtes, inisHat } from './inis.js'; export { yeri } from './desen.js';
/** Dümenin yeri (p) ve dümencinin durduğu yer (dur): cekirdek3 dümendekini `dur`a koyar. */
export const DUMEN = A.dumen;
const C = (x, a, b) => Math.max(a, Math.min(b, x)), BOS = { yan: 0, ileri: 0, dikey: 0, kos: false }, K = [0, 0], Y = [0, 0];
const tek = O => (O.kisiSay?.() ?? O.s.oy?.length ?? 1) <= 1;

export function ucusKur(O, etap = {}) {
  const t = (etap.tohum ?? O.s.tohum ?? 1) >>> 0, r = new Rasgele(t * 7 + 13), u = { tur: 'yol', x: 0, y: 0, vx: 0, vy: 0, z: 0, sn: 0, gaz: .7, hiz: 0, yatis: 0, yunus: 0, by: 0, bp: 0, ivme: [0, 0, 0], it: [0, 0, 0], uzak: etap.uzak ?? .8, kalan: etap.uzak ?? .8, sure: etap.sure ?? 300, engel: [], dumen: null, bant: Math.round(r.ara(...A.bant)), gevsek: 0, kalkan: 1, odul: 0, carpN: 0, carpG: 0, carpY: 'on', yakN: 0, yakY: 1, tohum: t, rs: 0, sira: 0, torba: [], sonraki: 0, durak: etap.durak ?? etap.tehlike?.[0] ?? null, zor: etap.zor ?? C((O.s.bi ?? 0) / 4, 0, 1), indi: null };
  const H = [...new Set((etap.tehlike ?? []).flatMap(x => TEHLIKE[x] ?? (DESEN.includes(x) ? [x, x] : [])))]; u.havuz = H.length ? H : ['yagmur', 'enkaz', 'gecit'];
  if (etap.inis || etap.tur === 'inis') { inisKur(u, etap); u.havuz = []; u.hiz = 1; } u.sonraki = A.HIZ * 9; u.rs = r.s; O.s.ucus = u; O._ucE = null; O._ucT = null; O._ucB = null; return u;
}
/** Dümen + gövde: ağır, biraz fazla yatan gemi. Ev sahibi, misafir tahmini ve bot aynı işlevi kullanır. c: dış ivme [x,y]. */
export function dumenAdim(u, yan, dik, dt, c) {
  const W = A.yat, k = W.w * W.w, s = 2 * W.z * W.w, hx = yan * W.en, hy = dik * W.en * A.dikey; u.by += ((hx - u.yatis) * k - u.by * s) * dt; u.yatis += u.by * dt; u.bp += ((hy - u.yunus) * k - u.bp * s) * dt; u.yunus += u.bp * dt;
  let ax = A.it * u.yatis + (c?.[0] ?? 0), ay = A.it * u.yunus + (c?.[1] ?? 0); const [X, YY] = A.sinir; if (Math.abs(u.x) > X) ax -= Math.sign(u.x) * (Math.abs(u.x) - X) * 3; if (Math.abs(u.y) > YY) ay -= Math.sign(u.y) * (Math.abs(u.y) - YY) * 3;
  ax -= u.vx * A.surt; ay -= u.vy * A.surt; u.vx += ax * dt; u.vy += ay * dt; u.x += u.vx * dt; u.y += u.vy * dt; Y[0] = ax; Y[1] = ay; return Y;
}
/** Canlı parçaların düz listesi (önbellekli). */
export function parcalar(O) { const u = O.s.ucus, h = (O._ucE ??= { m: new Map(), L: [], i: '' }), i = u.engel.map(p => p.id + ':' + p.t).join(); if (h.i !== i) { h.i = i; const m = new Map(); h.L = []; for (const p of u.engel) { const a = p.id + ':' + p.t, q = h.m.get(a) ?? ac(p); m.set(a, q); h.L.push(...q); } h.m = m; h.L.son = Math.max(0, ...u.engel.map(p => m.get(p.id + ':' + p.t).son)); } return h.L; }
/** En yakın tehdit: {d, sn, x, y, tur, k} (gemiye göre yön) ya da null. Yalnız bu gidişle çarpacak / kıl payı geçecek olan. */
export function ucusUyari(O, bak = ucusBak(O)) {
  const u = O.s.ucus; if (!u || u.tur === 'inis') return null; const V = Math.max(.25, u.hiz) * A.HIZ, L = parcalar(O); let en = null, dd = 1e9; for (const e of L) { const d = e.z - bak.z; if (d < 0 || d > dd || e.k === 'delik') continue; const t = d / V; if (bosluk(e, bak.x + bak.vx * Math.min(t, 1) * .6, bak.y + bak.vy * Math.min(t, 1) * .6, 0, A.R) < 3) { en = e; dd = d; } }
  if (!en) return null; yeri(en, 0, K); return { e: en, d: dd, sn: dd / V, x: K[0] - bak.x, y: K[1] - bak.y, k: en.k, tur: u.engel.find(p => en.no.startsWith(p.id + '.'))?.tur };
}
/** Çizilecek uçuş durumu: dümendeki misafirde yerel tahmin, ötekilerde ağdan gelen. */
export const ucusBak = O => O._ucT ?? O.s.ucus;
/** Misafirde dümenci: her karede kendi tuşlarıyla çağrılır; gecikmesiz hisseder, ev sahibine yumuşakça yaklaşır. */
export function ucusTahmin(O, no, g, dt) {
  const u = O.s.ucus; if (!u || u.dumen !== no) { O._ucT = null; return; } const q = (O._ucT ??= { ...u }); for (const k of ['hiz', 'gaz', 'kalan', 'ivme', 'tur', 'h', 'v', 'isi', 'fren']) q[k] = u[k]; cekim(parcalar(O), q.z, q.x, q.y, K); if (u.tur === 'inis') { K[0] += u.rx; K[1] += u.ry; } dumenAdim(q, g.yan ?? 0, g.ileri ?? 0, dt, K); q.z += u.hiz * A.HIZ * dt; const k = 1 - Math.exp(-dt * 1.3); for (const a of ['x', 'y', 'vx', 'vy']) q[a] += (u[a] - q[a]) * k; q.z += (u.z - q.z) * k; if (u.carpN !== q.cn) { q.cn = u.carpN; for (const a of ['x', 'y', 'vx', 'vy', 'by', 'bp']) q[a] = u[a]; }
}
function desenKur(O, u, r) {
  if (!u.torba.length) { u.torba = [...u.havuz]; for (let i = u.torba.length - 1; i > 0; i--) { const j = Math.floor(r.bir() * (i + 1)); [u.torba[i], u.torba[j]] = [u.torba[j], u.torba[i]]; } } const tur = u.torba.pop(), T = tek(O), V = A.HIZ * Math.max(.6, u.hiz), on = (T ? A.ondenTek : A.onden) + (O.yeni?.('kubbe') ? A.kubbe : 0), g = C(u.zor * .75 + (1 - u.kalan / u.uzak) * .25, 0, 1);
  const p = { id: 'd' + (++u.sira), tur, z: Math.round(u.z + on * V), x: Math.round(C(u.x, -30, 30)), y: Math.round(C(u.y, -16, 16)), g: Math.round(g * 100) / 100, t: Math.floor(r.bir() * 1e6) + 1 }; u.engel.push(p); const L = ac(p); u.sonraki = Math.round(L.son + A.HIZ * r.ara(...(T ? A.araTek : A.ara)) * (1 - .25 * g) - (on - 4) * V); u.sonraki = Math.max(u.sonraki, u.z + V * 6); O.de?.('ucus_engel', { tur, sn: Math.round(on) });
}
function carp(O, u, guc, x, y, kaynak) {
  const yer = Math.abs(x) > 3.5 && Math.abs(x) > Math.abs(y) * .8 ? (x > 0 ? 'sag' : 'sol') : 'on', h = Math.hypot(x, y) || 1; u.ca = A.carpAra; if (O.yeni?.('kalkan') && u.kalkan >= 1) { u.kalkan = 0; u.carpG = .25; u.carpY = yer; u.carpN++; u.it = [-x / h * 3, -y / h * 2, 1.5]; O.de?.('ucus_kalkan', { yer }); return; }
  guc = C(guc, .12, 1); u.vx -= x / h * 15 * guc; u.vy -= y / h * 11 * guc; u.by -= x / h * 2.6 * guc; u.bp -= y / h * 1.6 * guc; u.hiz *= 1 - .55 * guc; u.it = [x / h * 9 * guc, 2 * guc + y / h * 5 * guc, -9 * guc * (yer === 'on' ? 1 : .5)]; u.odul = 0; u.carpN++; u.carpG = Math.round(guc * 100) / 100; u.carpY = yer; u.carpK = kaynak; O.de?.('ucus_carpti', { guc: u.carpG, yer, k: kaynak }); O.ucusCarpti?.(u.carpG, yer);
}
export function ucusAdim(O, dt) {
  const s = O.s, u = s.ucus; if (!u || O.tahmin) return; u.sn += dt; const r = new Rasgele(1); r.s = u.rs; const o = u.dumen != null ? s.oy[u.dumen] : null; if (u.dumen != null && (!o || o.yer !== 'ic' || o.olu > 0 || o.sersem > 1.2)) birak(O, false);
  let g = BOS; if (u.dumen != null) { g = s.oy[u.dumen].gir ?? BOS; u.gevsek = 0; }
  else if (O.yeni?.('dumen_kilit')) { u.bant = 60; const tk = O.kisiSay?.() < 2; g = ucusBot(O, 'kilit', !tk); const k = tk ? .9 : .8; g = { ...g, yan: g.yan * k, ileri: g.ileri * k }; /* tek başına oynayana iyi pilot */ }
  else if (u.bant > 0) { const e = u.bant; u.bant = Math.max(0, u.bant - dt); if (e >= A.bantUyari && u.bant < A.bantUyari) O.de?.('ucus_bant_uyari', { sn: A.bantUyari, p: DUMEN.p }); if (e > 0 && u.bant <= 0) O.de?.('ucus_bant_acildi', { p: DUMEN.p }); }
  else { u.gevsek += dt; const k = Math.min(1, u.gevsek / 7), w = Math.sin(u.sn * .43 + u.tohum % 7); g = { yan: (w * .55 + .35 * Math.sign(Math.sin(u.tohum + 1))) * k, ileri: Math.sin(u.sn * .61 + 2) * .6 * k, dikey: 0 }; }
  if (u.tur === 'inis') { if (!u.indi) { inisAdim(O, u, g, dt, r); K[0] = u.rx; K[1] = u.ry; if (!u.indi) { const a = dumenAdim(u, g.yan ?? 0, g.ileri ?? 0, dt, K); ivme(u, a, (u.frende ? -2.4 : .3), dt, inisDeprem(u)); u.z += u.v * A.HIZ * dt; } } else ivme(u, [0, 0], 0, dt, 0); u.rs = r.s; return; }
  const yan = s.motor ? !!s.motor.yan : true, kat = O.hizKat?.() ?? 1; if (g.dikey || g.kos) u.gaz = C(u.gaz + (g.dikey < 0 ? -1 : 1) * A.gazHiz * dt, .15, 1);
  u.odul = Math.max(0, u.odul - dt * .07); const h0 = u.hiz, hed = yan ? u.gaz / .7 * kat + u.odul : Math.min(u.hiz, A.motorsuz); u.hiz += (hed - u.hiz) * (1 - Math.exp(-dt / (yan ? A.motorTau : 5))); if (u.gevsek > 7) u.hiz = Math.min(u.hiz, .8);
  const L = parcalar(O); cekim(L, u.z, u.x, u.y, K); const a = dumenAdim(u, g.yan ?? 0, g.ileri ?? 0, dt, K); ivme(u, a, (u.hiz - h0) / dt * 4.5, dt, 0); const z0 = u.z; u.z += u.hiz * A.HIZ * dt; if (yan) u.kalan = Math.max(0, u.kalan - u.uzak / u.sure * u.hiz * dt); if (u.kalkan < 1) u.kalkan = Math.min(1, u.kalkan + dt / A.kalkanDol);
  // çarpma ve kıl payı
  u.ca = Math.max(0, (u.ca ?? 0) - dt); const R = A.R * (O.yeni?.('gunes_kanadi') ? 1.15 : 1); for (const e of L) { const d = e.z - u.z; if (d > e.r + 4 || d < -e.r - 2 || e.k === 'delik') { continue; } const ic = e.L ? 0 : d, rr = e.L ? 0 : e.r - Math.sqrt(Math.max(0, e.r * e.r - ic * ic)), b = e.L && Math.abs(d) > 4 ? 99 : bosluk(e, u.x, u.y, d, R) + rr; if (b < 0) { if (u.ca <= 0 && !(u.vur === e.no && u.sn - u.vurT < 25) /* yavaş süzülürken aynı kaya durmadan vurmasın */) { u.vur = e.no; u.vurT = u.sn; yeri(e, d, Y); let X = Y[0] - u.x, YY = Y[1] - u.y; if (e.L) { const n = e.a + e.w * d; const sgn = Math.sign(-X * Math.sin(n) + YY * Math.cos(n)) || 1; X = -Math.sin(n) * sgn * 5; YY = Math.cos(n) * sgn * 5; } carp(O, u, (e.k === 'plazma' ? .55 : e.k === 'kuyu' ? .6 : e.k === 'kiris' ? .5 : .2 + e.r * .04) * Math.sqrt(C(u.hiz, .1, 1.8)), X, YY, e.k); } } else if (z0 < e.z && u.z >= e.z && b < A.yakin && u.ca <= 0 && e.r >= 3) { u.odul = Math.min(A.yakinTop, u.odul + A.yakinOdul); u.yakN++; if (yan) u.kalan = Math.max(0, u.kalan - u.uzak * A.kestirme); /* kıl payı = kısa yol ve hız; risk dümencinin */ yeri(e, 0, Y); u.yakY = Y[0] > u.x ? 1 : -1; O.de?.('ucus_yakin', { yon: u.yakY, b: Math.round(b * 10) / 10 }); } }
  // desenler: kalan yolun son 8 sn'si boş (durağa yaklaşma)
  if (u.engel.length && parcalar(O).length) u.engel = u.engel.filter(p => O._ucE.m.get(p.id + ':' + p.t).son > u.z - 130); const kalanSn = u.kalan / (u.uzak / u.sure * Math.max(.3, u.hiz)); if (yan && u.hiz > .3 && u.z > u.sonraki && u.engel.length < 2 && kalanSn > 30) desenKur(O, u, r); u.rs = r.s;
}
const inisDeprem = u => u.isi * 1.2;
function ivme(u, a, boy, dt, ek) { const s = Math.exp(-dt * 4.5); for (let i = 0; i < 3; i++) u.it[i] = Math.abs(u.it[i]) < .01 ? 0 : u.it[i] * s; u.ivme = [C(-a[0] * .22, -3, 3) + u.it[0] + Math.sin(u.sn * 31) * ek, C(-a[1] * .14, -2, 2) + u.it[1] + Math.sin(u.sn * 37) * ek * .6, C(boy, -3, 3) + u.it[2]]; }
function birak(O, bantla) { const u = O.s.ucus, i = u.dumen; u.dumen = null; if (bantla) { const r = new Rasgele(u.rs); u.bant = Math.round(r.ara(...A.bant)); u.rs = r.s; } else u.bant = 0; u.gevsek = 0; O.de?.('ucus_birakti', { i, bant: bantla }); }
/** Etkileşimler. Kimlikler: ucus_dumen (geç), ucus_bantla_birak (dümende: bantla ve bırak), ucus_bantla (boş dümene bant), ucus_gaz (gaz kolu). */
export function ucusAdaylar(O, no) {
  const u = O.s.ucus, o = O.s.oy[no], L = []; if (!u || u.indi || o.yer !== 'ic') return L; const D = DUMEN.p;
  if (u.dumen === no) { L.push({ id: 'ucus_bantla_birak', p: [D[0], D[1], D[2]], m: [O.yeni?.('dumen_kilit') ? 'et_ucus_kilit' : 'et_ucus_birak'], sure: O.yeni?.('dumen_kilit') ? .3 : .9, tur: 'repair', yakin: 9, onem: 2, yap: () => birak(O, true) }); if (u.tur !== 'inis' && O.s.sis && !O.s.motor.yan && !O.s.oylama?.kirilma && calisir(O, 'motor')) L.push({ id: 'motor_kol', p: [D[0], D[1], D[2]], m: ['et_motor'], sure: 0, tur: 'pull_lever', yakin: 9, onem: 3, yap: () => motorYak(O, true) }); return L; } /* motor kolu dümenin yanındadır: dümenci kalkmadan çeker */
  if (Math.hypot(o.p[0] - D[0], o.p[2] - D[2]) > 2.4) return L;
  if (u.dumen == null) { L.push({ id: 'ucus_dumen', p: [D[0], D[1] + .06, D[2]], m: ['et_ucus_dumen'], sure: .25, tur: 'push_button', onem: .12, yap: () => { if (u.dumen == null) { u.dumen = no; u.bant = 0; u.gevsek = 0; O.de?.('ucus_gecti', { i: no }); } } }); if (u.tur !== 'inis' && u.bant < 25 && !O.yeni?.('dumen_kilit')) L.push({ id: 'ucus_bantla', p: [D[0] - .42, D[1] - .1, D[2] + .05], m: ['et_ucus_bantla'], sure: 1.1, tur: 'repair', yap: () => { const r = new Rasgele(u.rs); u.bant = Math.round(r.ara(...A.bant)); u.rs = r.s; u.gevsek = 0; O.de?.('ucus_bantlandi', { i: no }); } }); }
  if (u.tur !== 'inis') L.push({ id: 'ucus_gaz', p: [D[0] + .42, D[1] - .02, D[2] - .2], m: [u.gaz > .9 ? 'et_ucus_gaz_kis' : 'et_ucus_gaz_ac'], sure: .2, tur: 'pull_lever', yap: () => { u.gaz = u.gaz > .9 ? .4 : u.gaz > .6 ? 1 : .7; O.de?.('ucus_gaz', { i: no, gaz: u.gaz }); } }); return L;
}
export function ucusSorunlar(O) {
  const u = O.s.ucus, L = []; if (!u || u.indi) return L; const p = DUMEN.p, ek = (id, onem, m, x) => L.push({ id, onem, p, m, ...x }); if (u.tur === 'inis') { if (u.dumen == null) ek('ucus_bos', 99, ['so_ucus_inis']); else if (u.isi > .6) ek('ucus_isi', 90, ['so_ucus_isi']); return L; }
  if (u.dumen != null || !O.s.motor?.yan && u.hiz < .35) return L; /* gemi duruyorken dümenin acelesi yok */ const e = u.engel.find(p => p.z - u.z > -50), sn = e ? Math.max(0, (e.z - u.z) / (A.HIZ * Math.max(.25, u.hiz))) : 99, kl = O.yeni?.('dumen_kilit'); if (u.bant <= 0 && !kl) ek('ucus_bos', 96, ['so_ucus_bos']); else if (e && !kl) ek('ucus_engel', sn < 9 ? 94 : 70, [sn > 1 ? 'so_ucus_engel' : 'so_ucus_icinde', { sn: Math.ceil(sn), k: 'uc_' + e.tur }]); else if (u.bant < A.bantUyari && !kl) ek('ucus_bant', 60, ['so_ucus_bant', { sn: Math.ceil(u.bant) }]); return L;
}
