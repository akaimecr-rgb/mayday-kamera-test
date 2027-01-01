// Dokuz durak: yerleşim (tohumla değişir), kural, doruk anı, komik kazalar. Yerler durak ekseninde: +Z gemiden uzağa, kapı z = -12.
import { Rasgele } from '../rasgele.js';
import { art, bir, boy, cik, ic, kis, orta, uz, yuvar } from './vek.js';
import { dunya, enYakin, govde, isin, noktaHiz, noktaYer, noktaYerel, yenile, yerele, yon } from './cisim.js';
import { V, coz, disarida, firlat, ganEkle, ganSal, ganYer, ganimetler, getir, hayvanlar, kaydir, makara, sac, tut } from './durum.js';

export const DURAKLAR = ['mezarlik', 'kuyruklu', 'istasyon', 'tohum', 'karadelik', 'gunes', 'kargo', 'benzin', 'halkalar'];
const TAU = Math.PI * 2;
const de = (O, ne, x = {}) => { O.de('eva_durak', { ne, d: O.s.eva.id, ...x }); O.mesaj('eva_' + O.s.eva.id + '_' + ne, x); };
const veri = O => V(O).durak[O.s.eva.id];

/** Yerleşim yardımcısı. */
function kurucu(O) {
  const E = O.s.eva, r = new Rasgele(E.tohum * 7 + 13), eks = () => bir([r.ara(-1, 1), r.ara(-1, 1), r.ara(-1, 1)]);
  const yuz = c => { if (c.r) { const n = eks(); return n.map(x => x * (c.r + .05)); } const k = c.k ? r.sec(c.k) : { c: [0, 0, 0], h: c.h }, i = r.bir() < .5 ? 1 : Math.floor(r.ara(0, 2.99)), q = k.h.map(h => r.ara(-.75, .75) * h); q[i] = (r.sans(.5) ? 1 : -1) * (k.h[i] + .08); return q.map((x, j) => x + k.c[j]); };
  const cis = (b, p, x = {}) => { const c = { id: E.cis.length + 1, b, p: p.map(x => Math.round(x * 100) / 100), e: yuvar(x.e ?? eks()), a: yuvar([x.a ?? r.ara(0, TAU)])[0], w: 0, ...x }; c.e = yuvar(c.e); E.cis.push(c); return c; };
  const gan = (ne, c, x = {}) => { const q = yuvar(x.q ?? yuz(c), 100); E.top[ne] = (E.top[ne] ?? 0) + (x.m ?? 1); const n = ganEkle(O, ne, { ...x, c: c.id, q }); if (!c.r || c.r > 1.2) (c.tut ??= []).push(yuvar(q, 100)); return n; };
  const tutlar = (c, n, gevsek = 0) => { c.tut ??= []; for (let i = 0; i < n; i++) c.tut.push([...yuvar(yuz(c), 100), i < gevsek ? 1 : 0]); };
  const dagit = (D, L) => { // ilk parçalar yakına, sonrakiler uzağa
    const k = Math.max(1, Math.min(4, O.kisiSay())), P = V(O).parca[k - 1], y = c => c.p[2]; L = [...L].sort((a, b) => y(a) - y(b)); for (let i = 0; i < P; i++) gan('parca', L[Math.min(L.length - 1, i < 3 ? (i < 2 ? 0 : Math.min(1, L.length - 1)) : Math.floor((i - 2) / (P - 2) * L.length))]);
    const uzak = L.slice(Math.floor(L.length / 2)); for (let i = 0; i < (D.yiyecek ?? 0); i++) gan('yiyecek', r.sec(L)); for (let i = 0; i < (D.tohum ?? 0); i++) gan('tohum', r.sec(uzak)); for (let i = 0; i < (D.su ?? 0); i++) gan('su', r.sec(L), { sure: 1.6 }); for (let i = 0; i < (D.yakit ?? 0); i++) gan('yakit', uzak[i % uzak.length], { b: true, sure: 1.2 });
  };
  return { E, r, eks, yuz, cis, gan, tutlar, dagit, D: veri(O) };
}
const R = (r, p, d) => p.map((x, i) => x + r.ara(-d, d) * (i === 1 ? .7 : 1));

const DUR = {
  // ---- Gemi mezarlığı: dönen enkaz; yanlış tutamak elinde kalır ----
  mezarlik: {
    kur(O, K) {
      const { r, cis, tutlar, dagit, D } = K, z = O.s.eva.zor ?? 0, A = cis('enkaz1', R(r, [-3, .5, 3], 1.2), { h: [3.2, 1.6, 2.2], w: r.ara(.05, .09) }), B = cis('enkaz4', R(r, [-9, -3, 10], 1.5), { h: [1.6, 1.6, 1.6], w: r.ara(.25, .4) }), C = cis('enkaz3', R(r, [3, 4, 14], 1.5), { h: [2, 2, 4.5], w: r.ara(.12, .22) }), F = cis('enkaz2', R(r, [-4, -5, 20], 1.5), { h: [5, .9, 1.4], w: r.ara(.3, .45) * (1 + z * .1) }), G = cis('enkaz4', R(r, [-12, 4, 23], 1.5), { h: [1.6, 1.6, 1.6], w: .5 }), H = cis('enkaz3', R(r, [2, -3, 30], 1.5), { h: [2, 2, 4.5], w: .2 });
      for (const c of [A, B, C, F, G, H]) tutlar(c, 4, 1); dagit(D, [A, B, C, F, G, H]); O.s.eva.dr = { puf: 0 };
      // ilk üçü elle alınır; gerisi iki ikiye büyük makine: cıvata aç, çek, kopar
      const E = O.s.eva, L = E.gan.filter(n => n.ne === 'parca').slice(3), YR = [A, B, C, F, H]; for (let i = 0; i + 1 < L.length; i += 2) { E.gan.splice(E.gan.indexOf(L[i + 1]), 1); const c = YR[(i >> 1) % YR.length], q = yuvar(K.yuz(c), 100); Object.assign(L[i], { m: 2, b: true, kg: 60, c: c.id, q, sok: { c: 2, g: 0 }, mk: 1 }); c.tut.push(q); }
    },
    doruk(O) { const E = O.s.eva, D = veri(O), r = O.r; for (const c of [...E.cis]) yenile(O, c, { w: Math.round(c.w * D.buyu * 100) / 100 }); const c = { id: E.cis.length + 1, b: 'reaktor', p: [-26, 2, 16], e: [0, 1, 0], a: 0, w: .8, t0: E.t, v: [2.1, -.1, .2], r: 1.25, tut: [[0, 1.25, 0], [0, -1.25, 0]] }; E.cis.push(c); E.sur++; for (const q of [[0, 1.3, 0], [0, -1.3, 0]]) { ganEkle(O, 'yakit', { b: true, c: c.id, q, sure: .8 }); E.top.yakit = (E.top.yakit ?? 0) + 1; } de(O, 'doruk'); },
    /** Parça sökülünce enkazın içinde kalan hava püskürür. */
    alindi(O, n, o) { const d = O.s.eva.dr; if (n.ne !== 'yiyecek' || n.c == null || d.puf > 1) return; d.puf++; const g = govde(O, n.c), p = ganYer(O, n), v = bir(cik(p, g.p)); firlat(O, o, v.map(x => x * 4.6), 'puf'); O.de('eva_puf', { p, v }); de(O, 'puf', { i: o.i }); },
    adim(O, dt) { for (const o of disarida(O)) for (const el of ['tutu', 'sag']) { const t = o[el]; if (t?.t !== 'cis') continue; const c = govde(O, t.id)?.c; if (!c) continue; const i = (c.tut ?? []).findIndex(q => q[3] && uz(q, t.q) < 1); if (i < 0) continue; t.gt = (t.gt ?? 0) + dt; if (t.gt > 1.3) { c.tut = c.tut.filter((_, k) => k !== i); const g = govde(O, t.id); o[el] = null; o.tutB = .8; for (let k = 0; k < 3; k++) o.v[k] += bir(cik(orta(o), g.p))[k] * 2.4; O.de('eva_kulp_koptu', { i: o.i, p: orta(o) }); de(O, 'kulp', { i: o.i }); } } },
  },
  // ---- Buz kuyruklusu: kristal kır, püskürmeler fırlatır, eldiven buza yapışır ----
  kuyruklu: {
    kur(O, K) {
      const { r, cis, gan, tutlar, D, eks } = K, E = O.s.eva, c = cis('cekirdek', [-4, -2.5, 12], { r: 8, e: [.2, 1, .1], w: .02 }), k = V(O).parca[Math.min(4, O.kisiSay()) - 1], n = eks; const yz = () => { let q; do q = n(); while (false); return q.map(x => x * 8.05); };
      for (let i = 0; i < k; i++) { const q = i < 3 ? bir([r.ara(-.7, .5), r.ara(-.1, .8), -1]).map(x => x * 8.05) : yz(); gan('parca', c, { q: noktaYerel(govde(O, c.id), dunya(O, art(c.p, i < 3 ? q : yz()))), sure: 1.6 }); } for (let i = 0; i < D.su; i++) gan('su', c, { q: yz(), sure: 2.2 }); for (let i = 0; i < D.yakit; i++) gan('yakit', c, { q: yz(), b: true, sure: 2 }); for (let i = 0; i < D.yiyecek; i++) gan('yiyecek', c, { q: yz(), sure: 1.6 }); tutlar(c, 10);
      E.dr = { gz: Array.from({ length: D.gayzer }, () => ({ q: yuvar(yz(), 100), per: Math.round(r.ara(...D.ara) * 10) / 10, f: Math.round(r.ara(0, 20) * 10) / 10 })), c: c.id };
    },
    doruk(O) { const E = O.s.eva; for (const g of E.dr.gz) { g.per = Math.round(g.per * 5) / 10; } const g = ganEkle(O, 'yakit', { m: 2, b: true, kg: 190, kristal: true }), P = govde(O, E.dr.c), q = bir([-.3, .6, -.7]).map(x => x * 8.6); ganSal(O, g, art(P.p, yon(q)), yon(bir(q)).map(x => x * .55)); E.top.yakit = (E.top.yakit ?? 0) + 2; de(O, 'doruk'); },
    adim(O, dt) {
      const E = O.s.eva, D = veri(O), P = govde(O, E.dr.c); for (const [i, g] of E.dr.gz.entries()) { const f = gayzer(E, g); if (f === 1 && g.s !== 1) O.de('eva_gayzer_uyari', { p: noktaYer(P, g.q) }); g.s = f; if (f < 2) continue; const p = noktaYer(P, g.q), n = bir(cik(p, P.p)); void i; for (const r of oynarlar(O)) { const d = cik(r.p, p), h = ic(d, n), y = boy(art(d, n, -h)); if (h < -.4 || h > 11 || y > .9 + h * .16) continue; for (let k = 0; k < 3; k++) r.v[k] += n[k] * D.itme * (1 - h / 13) * dt; if (r.o && !(r.o.gzT > E.t)) { r.o.gzT = E.t + 6; firlat(O, r.o, n.map(x => x * 2.5), 'gayzer', .7); de(O, 'fisk', { i: r.o.i }); } } }
      for (const o of disarida(O)) { const b = [o.tutu, o.sag].find(t => t?.t === 'cis' && t.id === E.dr.c); if (!b) { o.buzT = 0; continue; } o.buzT = (o.buzT ?? 0) + dt; if (o.buzT > D.yapis && !o.yapis) { o.yapis = 2.6; O.de('eva_yapisti', { i: o.i, p: orta(o) }); de(O, 'yapisti', { i: o.i }); } }
    },
  },
  // ---- Ölü istasyon: karanlık tüp, toplayıcı robot, kapanan kapı ----
  istasyon: {
    kur(O, K) {
      const { r, cis, tutlar, dagit, D } = K, E = O.s.eva, T = .25, a = 1.9, L = 12, c = cis('koridor', [-3.5, -.5, 15], { e: [0, 1, 0], a: Math.round(r.ara(-.12, .12) * 100) / 100, k: [{ c: [0, a, 0], h: [a + T, T, L] }, { c: [0, -a, 0], h: [a + T, T, L] }, { c: [a, 0, 0], h: [T, a + T, L] }, { c: [-a, 0, 0], h: [T, a + T, L] }, { c: [.9, -.9, r.ara(-4, 0)], h: [.75, .75, .6] }, { c: [-.9, .9, r.ara(3, 7)], h: [.75, .75, .6] }] }), ic_ = () => { const y = r.sans(.5), q = [0, 0, r.ara(-L + 2, L - 1)]; q[y ? 0 : 1] = (r.sans(.5) ? 1 : -1) * (a - T - .1); q[y ? 1 : 0] = r.ara(-1.1, 1.1); return q; };
      const ek = cis('enkaz1', R(r, [-9, 3, 4], 1), { h: [3.2, 1.6, 2.2], w: .05 }); tutlar(ek, 3); const P = V(O).parca[Math.min(4, O.kisiSay()) - 1]; for (let i = 0; i < P; i++) i < 2 ? K.gan('parca', ek) : K.gan('parca', c, { q: ic_() }); for (const [ne, x] of [['yiyecek', {}], ['tohum', {}], ['yakit', { b: true, sure: 1.2 }]]) for (let i = 0; i < (D[ne] ?? 0); i++) K.gan(ne, c, { q: ic_(), ...x }); void dagit;
      c.tut = Array.from({ length: 12 }, (_, i) => [(i & 1 ? 1 : -1) * (a - T), 0, -L + 1 + i * 2]); E.dr = { c: c.id, isik: false, rob: { q: [0, -1.1, L - 2], hal: 'uyur', t: 0, kim: null, al: null } };
    },
    adaylar(O, o, ek) { const E = O.s.eva, d = E.dr; if (!d.kapali) return; const g = govde(O, d.c), p = noktaYer(g, [0, 0, -12]); ek('eva_manivela', p, ['et_ev_manivela'], 2.6, 'pull_lever', () => { const c = g.c; c.k = c.k.slice(0, -1); d.kapali = false; d.kap = 0; yenile(O, c, {}); O.de('eva_kapi_acildi', { i: o.i, p }); }, { erisim: 2.7, yakin: 1.6, onem: .2 }); },
    doruk(O) { const d = O.s.eva.dr; d.isik = true; d.kap = O.s.eva.t + veri(O).kapan; O.de('eva_isik', {}); de(O, 'doruk'); },
    adim(O, dt) {
      const E = O.s.eva, d = E.dr, D = veri(O), g = govde(O, d.c), b = d.rob; b.t += dt; if (d.kap && !d.kapali && E.t > d.kap) { d.kapali = true; const c = g.c; c.k = [...c.k, { c: [0, 0, -12], h: [2.1, 2.1, .2] }]; yenile(O, c, {}); de(O, 'kapandi'); O.de('eva_kapi_indi', { p: noktaYer(g, [0, 0, -12]) }); for (const o of disarida(O)) { const q = noktaYerel(g, orta(o)); if (Math.abs(q[0]) < 2 && Math.abs(q[1]) < 2 && Math.abs(q[2]) < 12) for (const x of E.ip) if (x.tur === 'gemi' && x.b.i === o.i) x.kopN = 'kapi'; if (Math.abs(q[0]) < 2 && Math.abs(q[1]) < 2 && Math.abs(q[2] + 12) < 1) { for (let i = 0; i < 3; i++) o.p[i] += noktaYer(g, [0, 0, 1])[i] - g.p[i]; firlat(O, o, [0, 0, 0], 'kapi', .5); } } }
      const P = disarida(O).map(o => [o, noktaYerel(g, orta(o))]).filter(([, q]) => Math.abs(q[0]) < 1.8 && Math.abs(q[1]) < 1.8 && Math.abs(q[2]) < 12); const git = (h, v) => { const f = cik(h, b.q), u = boy(f); if (u > .05) b.q = yuvar(art(b.q, f, Math.min(1, v * dt / u)), 100); return u; };
      const git2 = (h, v) => { b.qq ??= [...b.q]; const f = cik(h, b.qq), u = boy(f); if (u > .05) b.qq = art(b.qq, f, Math.min(1, v * dt / u)); b.q = yuvar(b.qq, 50); return u; }; void git;
      switch (b.hal) { // toplayıcı: yabancı gördü mü gelir, sarılır, "çöpü" (torbanı) yerine kaldırır
        case 'uyur': if (P.some(([, q]) => uz(q, b.q) < 9) || d.isik) { b.hal = 'gel'; b.t = 0; O.de('eva_robot', { ne: 'uyandi', p: noktaYer(g, b.q) }); de(O, 'robot'); } break;
        case 'gel': { let en = null, eu = 99; for (const [o, q] of P) { const u = uz(q, b.q) - (b.son === o.i ? -4 : 0); if (u < eu) { eu = u; en = [o, q]; } } if (!en) { git2([0, -1.1, 9], D.robot * .5); break; } if (git2(en[1], D.robot) < 1.05) { b.hal = 'saril'; b.t = 0; b.kim = b.son = en[0].i; en[0].v.fill(0); O.de('eva_robot', { ne: 'sarildi', i: b.kim, p: orta(en[0]) }); de(O, 'sarildi', { i: b.kim }); } break; }
        case 'saril': { const o = O.s.oy[b.kim]; if (!o || o.yer !== 'dis' || o.olu > 0) { b.hal = 'gel'; break; } git2([0, .2, 8], 1.1); const h = noktaYer(g, b.q); for (let i = 0; i < 3; i++) o.v[i] += ((h[i] - orta(o)[i]) * 6 - o.v[i]) * Math.min(1, dt * 7); if (b.t > 3.4) { const k = Object.keys(o.torba ?? {}).find(k => o.torba[k] > 0); if (k) { o.torba[k]--; if (!o.torba[k]) delete o.torba[k]; const n = ganEkle(O, k, { c: g.c.id, q: yuvar([O.r.ara(-1, 1), 1.5, 9 + O.r.ara(-1, 1)], 100) }); void n; O.de('eva_robot', { ne: 'kaldirdi', i: o.i, k, p: orta(o) }); } for (let i = 0; i < 3; i++) o.v[i] += g.M[i * 3 + 2] * -2.2; b.hal = 'dinlen'; b.t = 0; b.kim = null; } break; }
        case 'dinlen': git2([0, -1.1, 9], D.robot); if (b.t > 17) b.hal = 'gel'; break;
      }
    },
  },
  // ---- Tohum bankası: kırılgan kapsüller, elden ele ----
  tohum: {
    kur(O, K) {
      const { r, cis, gan, tutlar, dagit, D } = K, E = O.s.eva, A = cis('enkaz4', R(r, [-7, 2, 3], 1), { h: [1.6, 1.6, 1.6], w: .08 }), U = cis('uydu', R(r, [-2, 0, 13], 1.2), { h: [2.4, 3, 1.4], e: [0, 1, .15], a: 0, w: .06 }), F = cis('enkaz2', R(r, [-10, -4, 20], 1.5), { h: [5, .9, 1.4], w: .15 }); for (const c of [A, U, F]) tutlar(c, 6); dagit({ yakit: D.yakit }, [A, F]);
      for (let i = 0; i < D.tohum + D.yiyecek; i++) gan(i < D.tohum ? 'tohum' : 'yiyecek', U, { q: [-1.5 + (i % 3) * 1.5, 1.2 - Math.floor(i / 3) * 1.5, -1.62], b: true, kg: 14, kir: D.kir, sure: .9, kps: 1 }); E.dr = { c: U.id };
    },
    doruk(O) { const E = O.s.eva, c = govde(O, E.dr.c); yenile(O, c.c, { w: .55 }); for (const n of E.gan) if (n.c === c.c.id && n.kps) { const p = ganYer(O, n), v = bir(cik(p, c.p)); ganSal(O, n, art(p, v, .4), v.map(x => x * O.r.ara(.35, .7))); } for (let i = 0; i < 3; i++) { const n = ganEkle(O, i ? 'yiyecek' : 'tohum', { b: true, kg: 14, kir: veri(O).kir, kps: 1 }), v = bir([O.r.ara(-1, 1), O.r.ara(-.6, .8), O.r.ara(-1, 1)]); ganSal(O, n, art(c.p, v, 3.4), v.map(x => x * O.r.ara(.3, .6))); E.top[n.ne] = (E.top[n.ne] ?? 0) + 1; } de(O, 'doruk'); },
    adim(O, dt) { const D = veri(O); for (const o of disarida(O)) { const n = [o.tutu, o.sag].map(t => t?.t === 'gan' && O.s.eva.gan.find(x => x.id === t.id)).find(x => x?.kps); if (!n) { o.kapT = 0; continue; } o.kapT = (o.kapT ?? 0) + dt; if (o.kapT > D.filiz && !o.filiz) { o.filiz = 1; O.de('eva_filiz', { i: o.i, p: orta(o) }); de(O, 'filiz', { i: o.i }); } } },
  },
  // ---- Kara delik: her şey tek yöne düşer, yaklaşan yaşlanır ----
  karadelik: {
    kur(O, K) {
      const { r, cis, tutlar, dagit, D } = K, E = O.s.eva, L = [[-3, 1, 2, 1.5], [-8, -2, 8, 1.7], [2, 3, 12, 1.4], [-5, 4, 18, 1.8], [-1, -3, 23, 1.5], [-9, 1, 27, 1.9]].map(([x, y, z, q], i) => { const c = cis(i % 2 ? 'kaya' : 'enkaz', R(r, [x, y, z], 1), i % 2 ? { r: q, w: .05 } : { h: [2.5, 1.2, 3], w: .04 }); tutlar(c, 6); return c; }); dagit(D, L);
      const A = cis('kaya', R(r, [-3, 0, 34], 1), { r: 2, w: .03 }); tutlar(A, 5); K.gan('sapan', A, { q: [0, 2.3, 0], b: true, kg: 110, sure: 1.6 }); E.dr = { gel: 0 };
    },
    ivme(O, p) { const D = veri(O), z = yerele(O, p)[2], g = (D.cek + Math.max(0, z) / 36 * D.cekDerin) * (O.s.eva.dr.gel > O.s.eva.t ? D.gel : 1) * (z < -9 ? .3 : 1); return yon([.1 * g, -.16 * g, .98 * g]); },
    doruk(O) { const E = O.s.eva; E.dr.gel = E.t + veri(O).gelSure; E.cis.push({ id: E.cis.length + 1, b: 'enkaz', p: [-30, 9, -6], e: [.3, .8, .5], a: 0, w: .9, t0: E.t, v: [2.2, -.9, 3.1], h: [2.5, 1.2, 3], tut: [] }); E.sur++; de(O, 'doruk'); for (const n of ganimetler(O)) if (n.c == null) ganSal(O, n, ganYer(O, n), n.v); },
    adim(O, dt) {
      const E = O.s.eva, D = veri(O); for (const o of disarida(O)) { const z = yerele(O, orta(o))[2]; if (z > D.yut) { O.de('eva_yutuldu', { i: o.i }); O.olum(o, 'karadelik'); continue; } const zam = zaman(O, orta(o)); o.zam = Math.round(zam * 100) / 100; if (zam < .97) { o.hava = Math.min(O.d.eva.hava, o.hava + dt * (1 - zam)); const y0 = o.yasT ?? 0; o.yasT = y0 + dt * (1 - zam) * 2.4; const s = Math.min(1, o.yasT / 40); if (Math.round(s * 50) !== Math.round((o.sakal ?? 0) * 50)) o.sakal = Math.round(s * 50) / 50; if (Math.floor(o.yasT / 4) > Math.floor(y0 / 4)) { O.yaslan?.(o.i, 1); if (o.yasT < 4.1 || o.yasT > 20 && y0 <= 20) de(O, 'yas', { i: o.i }); } } }
      for (const h of hayvanlar(O)) if (yerele(O, h.p)[2] > D.yut) h.v = h.v.map((x, i) => x - yon([0, 0, 1])[i] * 9 * dt); // hayvan yutulmaz, hep son anda döner
    },
  },
  // ---- Güneş kıyısı: yalnız gölgede durulur ----
  gunes: {
    kur(O, K) {
      const { r, cis, gan, tutlar, dagit, D } = K, E = O.s.eva, L = [cis('tank', R(r, [-4, 0, 3], 1), { h: [1.5, 1.5, 2.6], w: .04 }), cis('golgelik', R(r, [-2, 2, 10], 1), { h: [6, 5, .25], e: [0, 0, 1], a: r.ara(-.3, .3), sal: [3, 2, 0, .09, r.ara(0, 6)] }), cis('tank', R(r, [-9, -3, 15], 1), { h: [1.5, 1.5, 2.6], w: .05 }), cis('golgelik', R(r, [0, -3, 22], 1), { h: [6, 5, .25], e: [0, 0, 1], a: r.ara(-.3, .3), sal: [5, 2, 0, .075, r.ara(0, 6)] }), cis('tank', R(r, [-4, 2, 28], 1.5), { h: [1.5, 1.5, 2.6], w: .05 })]; for (const c of L) tutlar(c, 6);
      dagit(D, L); const P = cis('tank', R(r, [-7, 0, 34], 1), { h: [1.5, 1.5, 2.6], w: .03 }); tutlar(P, 5); gan('pil', P, { b: true, kg: 60, sure: 1.2 }); E.dr = { f: Math.round(r.ara(0, 60)), pat: 0 };
    },
    doruk(O) { const E = O.s.eva; E.dr.pat = E.t + veri(O).uyar; de(O, 'doruk'); O.de('eva_patlama_uyari', { sn: veri(O).uyar }); },
    adim(O, dt) {
      const E = O.s.eva, D = veri(O), pat = E.dr.pat && E.t > E.dr.pat && E.t < E.dr.pat + D.patla; if (pat && !E.dr.p1) { E.dr.p1 = true; O.de('eva_patlama', {}); } if (E.dr.pat && E.t > E.dr.pat + D.patla && E.dr.p1) { E.dr.pat = E.t + 60; E.dr.p1 = false; }
      for (const o of disarida(O)) { o.golT = (o.golT ?? 0) - dt; if (o.golT <= 0) { o.golT = .2; o.gunesT = golgede(O, orta(o)) ? 0 : 1; } const e = o.isi ?? 0; o.isi = kis(e + (o.gunesT ? dt / D.pis * (pat ? 4 : 1) : -dt / D.sogu), 0, 1.02); if (e < .55 && o.isi >= .55) de(O, 'pisiyor', { i: o.i }); if (o.isi >= 1) { O.yarala(o, 9 * dt, 'pisti'); if (!o.pisD) { o.pisD = true; O.de('eva_pisti', { i: o.i, p: orta(o) }); } } else if (o.isi < .4) o.pisD = false; }
      for (const x of E.ip) { x.gT = (x.gT ?? 0) - dt; if (x.gT > 0) continue; x.gT = .5; const a = coz(O, x.a), b = coz(O, x.b); if (!a || !b) continue; let n = 0; for (const t of [.2, .4, .6, .8]) if (!golgede(O, art(a.p, cik(b.p, a.p), t))) n++; x.can = Math.round(kis((x.can ?? 1) + (n ? -n / 4 * (pat ? 3 : 1) * .5 / D.eri : .5 / 30), 0, 1) * 100) / 100; if (x.can <= 0) { x.kopN = 'eridi'; de(O, 'eridi'); } else if (x.can < .35 && !x.uy) { x.uy = true; O.de('eva_ip_eriyor', { id: x.id, p: b.p }); } }
      for (const h of hayvanlar(O)) if (h.tur === 'tavuk' && !h.pis && !golgede(O, h.p)) { h.gT = (h.gT ?? 0) + dt; if (h.gT > 16) { h.pis = true; O.de('eva_tavuk_pisti', { p: [...h.p] }); de(O, 'tavuk'); } }
    },
  },
  // ---- Kargo treni: aç, ne çıkarsa ----
  kargo: {
    kur(O, K) {
      const { r, cis, gan, tutlar, D } = K, E = O.s.eva, y0 = r.ara(-2, 2), f = r.ara(0, 6), L = []; for (let i = 0; i < D.say; i++) L.push(cis('konteyner', [-4 + (i % 2 ? 2.1 : -2.1), y0 + (i % 2 ? .8 : -.8), 1 + i * 4.1], { h: [1.3, 1.3, 2.4], e: [0, 0, 1], a: Math.round(r.ara(-.3, .3) * 100) / 100, sal: [2.2, 1.3, 0, .32, f + i * .8] })); const B = cis('lokomotif', [-4, y0, 1 + D.say * 4.1 + 1.6], { h: [1.6, 1.6, 3], e: [0, 0, 1], a: 0, sal: [2.2, 1.3, 0, .32, f + D.say * .8] }); for (const c of [...L, B]) tutlar(c, 6);
      const P = V(O).parca[Math.min(4, O.kisiSay()) - 1]; E.top.parca = P; const ic_ = ['parca', 'tavuk', 'yumruk', 'parca']; let kalan = P; const M = L.map((c, i) => ({ c: c.id, ac: false, ne: i < 1 ? 'parca' : ic_[Math.floor(r.ara(0, ic_.length))] })); if (!M.some(m => m.ne === 'tavuk')) M[1].ne = 'tavuk'; if (!M.some(m => m.ne === 'yumruk')) M[2].ne = 'yumruk'; for (const m of M) m.p = 0; const PL = M.filter(m => m.ne === 'parca').length ? M : M; for (let i = 0; kalan > 0; i++, kalan--) PL[i < 3 ? 0 : i % PL.length].p++; M[3].y = 1; M[4].y = 1; M[5].k = 1; E.top.yiyecek = 2; E.top.yakit = 1; E.dr = { kon: M, lok: B.id }; gan('yakit', B, { b: true, sure: 1.2, q: [0, 1.7, 1] });
    },
    adaylar(O, o, ek) { const E = O.s.eva; for (const m of E.dr.kon) { if (m.ac) continue; const g = govde(O, m.c), p = noktaYer(g, [0, 0, -2.5]); if (uz(p, orta(o)) > 3.4) continue; ek('eva_kap_' + m.c, p, ['et_ev_kapak'], veri(O).ac, 'pull_lever', () => konAc(O, m, o), { erisim: 2.7, yakin: 1.6, onem: .15 }); } },
    doruk(O) { const E = O.s.eva; for (const c of E.cis) yenile(O, c, { v: [0, 0, .16] }); E.dr.kac = E.t + 22; de(O, 'doruk'); },
    adim(O) { const E = O.s.eva; if (E.dr.kac && E.t > E.dr.kac && !E.dr.gitti) { E.dr.gitti = true; for (const c of E.cis) yenile(O, c, { v: [0, 0, 1.5] }); O.de('eva_tren_kalkti', {}); de(O, 'kalkti'); } },
  },
  // ---- Uzay benzinliği: hurda ver, mal al; hortumu boş bırakma ----
  benzin: {
    kur(O, K) {
      const { r, cis, gan, tutlar, dagit, D } = K, E = O.s.eva, P = cis('platform', [-4, -2.5, 8], { e: [0, 1, 0], a: 0, k: [{ c: [0, 0, 0], h: [5, .3, 4] }, { c: [-3, 1.4, 2.6], h: [.6, 1.1, .5] }, { c: [2.6, 1.3, 2.4], h: [.5, 1, .5] }, { c: [0, 5.2, 1], h: [4, .15, 3] }, { c: [-3.6, 2.7, -1.4], h: [.12, 2.5, .12] }, { c: [3.6, 2.7, -1.4], h: [.12, 2.5, .12] }] }); P.tut = [[-5, 0, -4], [0, .3, -4], [5, 0, -4], [-5, .3, 0], [5, .3, 0], [-3, 1.5, 2], [2.6, 1.5, 1.9], [0, .3, 0], [0, 5, -2], [0, .3, 3.5]];
      const H = [[-12, 3, 4], [5, 4, 12], [-11, -5, 18], [3, -6, 22]].map(p => { const c = cis('kaya', R(r, p, 1), { r: r.ara(.9, 1.5), w: .1 }); tutlar(c, 4); return c; }); for (let i = 0; i < D.hurda; i++) gan('hurda', H[i % H.length]); dagit({}, [P, ...H]); for (const n of E.gan) if (n.ne === 'parca' && n.c === P.id) n.q = yuvar([r.ara(-4, 4), .42, r.ara(-3.4, 1)], 100); E.top.yakit = D.yakit; E.top.yiyecek = D.yiyecek; E.dr = { c: P.id, satis: 0, hor: 0, dol: 0, rob: { q: [0, .3, 2.6], hal: 'bekle', t: 0 }, kud: 0 };
    },
    adaylar(O, o, ek) {
      const E = O.s.eva, d = E.dr, g = govde(O, d.c), ot = noktaYer(g, [-3, 1.7, 1.9]), po = noktaYer(g, [2.6, 1.6, 1.7]), var_ = o.torba?.hurda > 0; ek('eva_otomat', ot, [var_ ? 'et_ev_otomat' : 'et_ev_hurda_gerek'], .7, 'push_button', var_ ? () => otomat(O, o) : null, { erisim: 2.6, yakin: 1.5, onem: .1 });
      const hor = E.ip.find(x => x.tur === 'hortum'); if (!hor && d.dol < veri(O).yakit) ek('eva_hortum', po, ['et_ev_hortum'], .5, 'pull_lever', () => { E.ip.push({ id: ++E.no, tur: 'hortum', a: { t: 'cis', id: d.c, q: [2.6, 1.9, 1.6] }, b: { t: 'oy', i: o.i }, L: 30, can: 1 }); O.de('eva_hortum', { ne: 'aldi', i: o.i, p: po }); }, { erisim: 2.6, yakin: 1.5, onem: .1 });
      if (hor?.b.t === 'gemi') ek('eva_hortum_sok', hor.b.q, ['et_ev_hortum_sok'], .4, 'pull_lever', () => { E.ip.splice(E.ip.indexOf(hor), 1); d.tas = 0; O.de('eva_hortum', { ne: 'sokuldu', i: o.i, p: hor.b.q }); }, { erisim: 3, yakin: 1.6, onem: .2 });
    },
    /** Otomat ikramiyesi: tepsisinden her şey boşalır. */
    doruk(O) { const E = O.s.eva, g = govde(O, E.dr.c), p = noktaYer(g, [-3, 1, 1.6]); for (const ne of ['parca', 'yiyecek', 'parca', 'yiyecek', 'tohum', 'yiyecek']) { const n = ganEkle(O, ne, {}); E.top[ne] = (E.top[ne] ?? 0) + 1; ganSal(O, n, art(p, [O.r.ara(-.3, .3), O.r.ara(-.3, .3), 0]), dvz(g, [O.r.ara(-.9, .9), O.r.ara(.1, .9), -O.r.ara(.6, 1.6)])); } O.de('eva_otomat', { ne: 'ikramiye', p }); de(O, 'doruk'); },
    adim(O, dt) {
      const E = O.s.eva, d = E.dr, D = veri(O), g = govde(O, d.c), hor = E.ip.find(x => x.tur === 'hortum'), kapi = makara(O);
      if (hor?.b.t === 'oy') { const b = coz(O, hor.b); if (!b) { hor.b = { t: 'gemi', q: yuvar(noktaYer(g, [2.6, .5, -3])) }; E.ip.splice(E.ip.indexOf(hor), 1); } else if (uz(b.p, kapi) < 3.4) { hor.b = { t: 'gemi', q: yuvar(art(kapi, [.3, -1, 1.5]), 100) }; O.de('eva_hortum', { ne: 'takildi', i: b.o.i, p: kapi }); de(O, 'takildi'); } }
      if (hor?.b.t === 'gemi') { if (d.dol < D.yakit) { d.akT = (d.akT ?? 0) + dt; if (d.akT >= D.dol) { d.akT = 0; d.dol++; getir(O, 'yakit', 1, null); } } else { d.tas = (d.tas ?? 0) + dt; if (!d.tasD) { d.tasD = true; de(O, 'dolu'); } if (d.tas > D.tas) { E.ip.splice(E.ip.indexOf(hor), 1); d.kud = E.t + D.kud; O.de('eva_hortum', { ne: 'kudurdu', p: kapi }); de(O, 'kudurdu'); } } }
      if (d.kud > E.t) for (const o of disarida(O)) if (uz(orta(o), kapi) < 9 && !(o.hrT > E.t)) { o.hrT = E.t + 2.4; o.kopuk = 1; firlat(O, o, bir([O.r.ara(.3, 1), O.r.ara(-.7, .7), O.r.ara(-.7, .7)]).map(x => x * 5), 'hortum', .6); O.de('eva_hortum', { ne: 'carpti', i: o.i, p: orta(o) }); }
      const b = d.rob; b.t += dt; for (const o of disarida(O)) if (o.kopuk > 0) o.kopuk = Math.max(0, Math.round((o.kopuk - dt / 7) * 1000) / 1000); const L = disarida(O).map(o => [o, noktaYerel(g, orta(o))]).filter(([, q]) => boy(q) < 7); // pompacı: müşterinin vizörünü siler
      if (b.hal === 'bekle' && b.t > 5 && L.length) { const k = L.find(([o]) => o.i !== b.son) ?? L[0]; b.hal = 'sil'; b.kim = b.son = k[0].i; b.t = 0; } else if (b.hal === 'sil') { const k = L.find(([o]) => o.i === b.kim); if (!k || b.t > 9) { b.hal = 'don'; b.t = 0; } else { const f = cik(k[1], b.q), u = boy(f); if (u > 1) b.qq = art(b.qq ?? b.q, f, Math.min(1, 1.9 * dt / u)); b.q = yuvar(b.qq ?? b.q, 50); if (u < 1.35) { k[0].kopuk = 1; O.de('eva_robot', { ne: 'sildi', i: b.kim, p: orta(k[0]) }); de(O, 'sildi', { i: b.kim }); b.hal = 'don'; b.t = 0; } } } else if (b.hal === 'don') { const f = cik([0, .3, 2.6], b.qq ?? b.q), u = boy(f); if (u > .1) b.qq = art(b.qq ?? b.q, f, Math.min(1, 1.5 * dt / u)); else if (b.t > 14) { b.hal = 'bekle'; b.t = 0; } b.q = yuvar(b.qq ?? b.q, 50); }
    },
  },
  // ---- Halkalı gezegen: kaya seli dalgaları, aralarda koş ----
  halkalar: {
    kur(O, K) {
      const { r, cis, tutlar, dagit, D } = K, E = O.s.eva, L = [[-3, 0, 2, 1.9], [-9, 3, 8, 2.2], [1, -3, 11, 2.1], [-5, -1, 17, 2.7], [2, 4, 22, 2], [-10, -4, 25, 2.5], [-3, 2, 31, 3]].map(([x, y, z, q]) => { const c = cis('kaya', R(r, [x, y, z], 1.2), { r: q, w: r.ara(.02, .07) }); tutlar(c, 7); return c; }); dagit(D, L); E.dr = { f: Math.round(r.ara(0, 8)), yon: r.sans(.5) ? 1 : -1, dev: null };
    },
    doruk(O) { const E = O.s.eva, d = E.dr, c = { id: E.cis.length + 1, b: 'kaya', p: [-34 * d.yon, 1, 13], e: [0, .2, 1], a: 0, w: .12, t0: E.t, v: [1.25 * d.yon, 0, .05], r: 3.4, tut: Array.from({ length: 8 }, (_, i) => [Math.cos(i * TAU / 8) * 3.4, Math.sin(i * TAU / 8) * 3.4, 0]) }; E.cis.push(c); E.sur++; d.dev = c.id; for (const q of [[0, 0, 3.5], [0, 3.5, 0]]) ganEkle(O, 'yakit', { b: true, c: c.id, q, sure: .8 }); ganEkle(O, 'su', { c: c.id, q: [-2.5, 2.4, 0] }); E.top.yakit += 2; E.top.su += 1; de(O, 'doruk'); },
    adim(O, dt) {
      const E = O.s.eva, d = E.dr, f = sel(O); if (f !== (d.h ?? 0)) { d.h = f; if (f === 1) { O.de('eva_sel_uyari', {}); de(O, 'uyari'); } if (f === 2) O.de('eva_sel', { ac: true }); if (f === 0) O.de('eva_sel', { ac: false }); } if (f !== 2) return; const u = selYon(O);
      for (const o of disarida(O)) { if (o.selT > E.t) continue; o.selT = E.t + O.r.ara(.5, 1.1); if (isin(O, orta(o), u.map(x => -x), 13)[0] < 13) { O.de('eva_cakil', { i: o.i, p: orta(o) }); continue; } o.selT = E.t + 6.5; firlat(O, o, art(u.map(x => x * O.r.ara(3.2, 4.6)), [O.r.ara(-1, 1), O.r.ara(-1, 1), O.r.ara(-1, 1)]), 'kaya', .7); O.de('eva_kaya_vurdu', { i: o.i, p: orta(o) }); }
      for (const h of hayvanlar(O)) if (O.r.sans(dt * .6)) for (let i = 0; i < 3; i++) h.v[i] += u[i] * 1.1;
    },
  },
};
/** Konteyner açılır. */
function konAc(O, m, o) {
  const E = O.s.eva, g = govde(O, m.c); m.ac = true; E.sur++; const d = art([0, 0, 0], g.M.filter((_, i) => i % 3 === 2), -1), p = noktaYer(g, [0, 0, -2.9]), at = (ne, x, hiz = .8) => { const n = ganEkle(O, ne, x); ganSal(O, n, art(p, [O.r.ara(-.5, .5), O.r.ara(-.5, .5), O.r.ara(-.5, .5)]), d.map(q => q * hiz * O.r.ara(.6, 1.3) + O.r.ara(-.25, .25))); };
  for (let i = 0; i < m.p; i++) at('parca', {}); if (m.y) at('yiyecek', {}); if (m.k) at('yakit', { b: true }, .4); O.de('eva_konteyner', { i: o.i, ne: m.ne, p });
  if (m.ne === 'tavuk') { for (let i = 0; i < 6; i++) O.s.disHayvan.push({ id: 'kt' + m.c + i, tur: 'tavuk', yeni: true, p: art(p, [O.r.ara(-.6, .6), O.r.ara(-.6, .6), O.r.ara(-.6, .6)]), v: d.map(q => q * O.r.ara(1.2, 2.6) + O.r.ara(-.8, .8)), yaw: O.r.ara(-3, 3), hal: 'suz', t: 0 }); de(O, 'tavuk', { i: o.i }); O.de('eva_tavuk_yagmuru', { p }); }
  if (m.ne === 'yumruk') { firlat(O, o, d.map(q => q * 6.5), 'yumruk', 1); O.de('eva_yumruk', { i: o.i, p }); de(O, 'yumruk', { i: o.i }); }
}
/** Otomat: hurda yutar, tepsisinden hızla bir şey fırlatır. */
function otomat(O, o) { const E = O.s.eva, d = E.dr, g = govde(O, d.c); if (!(o.torba?.hurda > 0)) return; o.torba.hurda--; if (!o.torba.hurda) delete o.torba.hurda; const ne = ['yiyecek', 'parca', 'yiyecek', 'tohum', 'yiyecek', 'parca'][d.satis++ % 6], p = noktaYer(g, [-3, .9, 1.7]), y = dvz(g, [O.r.ara(-.25, .25), .28, -1]), n = ganEkle(O, ne, {}); if (ne !== 'yiyecek') E.top[ne] = (E.top[ne] ?? 0) + 1; ganSal(O, n, p, y.map(x => x * (d.satis % 3 === 2 ? 4.5 : 1.1))); O.de('eva_otomat', { i: o.i, ne, p }); if (d.satis % 3 === 2) { firlat(O, o, y.map(x => x * 3.4), 'konserve', .7); de(O, 'konserve', { i: o.i }); } }
const dvz = (g, v) => [0, 1, 2].map(i => g.M[i * 3] * v[0] + g.M[i * 3 + 1] * v[1] + g.M[i * 3 + 2] * v[2]);

// ---- görüntünün de sorduğu saf işlevler ----
/** Gayzer: 0 uyur, 1 gümbürder, 2 püskürür. */
export const gayzer = (E, g) => { const t = (E.t + g.f) % g.per; return t < 1.7 ? 1 : t < 3.3 ? 2 : 0; };
/** Kaya seli: 0 sakin, 1 uyarı, 2 sel. */
export const sel = O => { const E = O.s.eva, D = veri(O), t = (E.t + E.dr.f) % D.ara; return t < D.ara - D.uyar - D.sel ? 0 : t < D.ara - D.sel ? 1 : 2; };
export const selYon = O => bir(yon([O.s.eva.dr.yon, -.12, .1]));
/** Güneşe doğru yön (dünya). Gemi kendi ekseninde yavaşça salınır, gölgesi kayar. */
export const gunesYon = O => { const E = O.s.eva, D = V(O).durak.gunes, a = (E.t + (E.dr.f ?? 0)) / D.kay * TAU; return bir(yon([.1 + Math.sin(a * .5) * .16, Math.sin(a) * .25, -1])); };
export const golgede = (O, p) => isin(O, p, gunesYon(O), 75)[0] < 75;
/** Kara deliğe yakınken zamanın hızı (1 olağan). */
export const zaman = (O, p) => (O.s.eva.id === 'karadelik' ? 1 / (1 + Math.max(0, yerele(O, p)[2] - 2) / 13) : 1);
function oynarlar(O) { const L = disarida(O).map(o => ({ o, p: orta(o), v: o.v })); for (const h of hayvanlar(O)) L.push({ p: h.p, v: h.v }); return L; }

export function durakKur(O, id) { const K = kurucu(O); DUR[id].kur(O, K); O.s.eva.top.parca ??= 0; }
export const durakIvme = O => { const f = DUR[O.s.eva.id]?.ivme; return f ? p => f(O, p) : null; };
export const durakAdaylar = (O, o, ek) => DUR[O.s.eva.id]?.adaylar?.(O, o, ek);
export const durakAlindi = (O, n, o) => DUR[O.s.eva.id]?.alindi?.(O, n, o);
export function durakAdim(O, dt) { const E = O.s.eva, d = DUR[E.id]; if (!d) return; if (!E.doruk && d.doruk && (E.t > veri(O).doruk || E.t > 35 && (E.al.parca ?? 0) >= (E.top.parca ?? 9) * (veri(O).pay ?? .5))) { E.doruk = true; d.doruk(O); O.de('eva_doruk', { d: E.id }); } d.adim?.(O, dt); void [kaydir, sac, tut, enYakin, noktaHiz]; }
