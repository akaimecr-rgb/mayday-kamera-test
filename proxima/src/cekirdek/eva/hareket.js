// Dışarıdaki oyuncu: itici, tutunma, zıplama, kement, eller. `oyuncu.js` hareketin yerine bunu çağırır.
import { art, bakisV, bir, boy, cik, gozu, ic, kis, orta, uz, yuvar } from './vek.js';
import { disla, enYakin, govdeler, isin, noktaHiz } from './cisim.js';
import { V, ayni, birakEl, coz, disarida, evaDurum, firlat, ganHiz, ganSal, ganYer, ganimetler, getir, hayvanlar, kaydir, makara, sac, torbaSay, tut, tutamak, yuzeyRef } from './durum.js';
import { montajAdaylar, montajGan, sokAdaylar } from './montaj.js';
import { durakAdaylar, durakAlindi } from './durak.js';

/** Dönen: true = bu oyuncuyu ben yürüttüm. Tüketilen tuşlar girdiden silinir (tut, firlat, kemer). */
export function evaHareket(O, o, g, dt) {
  if (o.yer !== 'dis') return false; const E = evaDurum(O), D = V(O), s = O.s; if (o.itici == null) cikti(O, o);
  o.yaw = g.yaw ?? o.yaw; o.pitch = g.pitch ?? o.pitch; o.goz = g.goz ?? null; o.bak = g.bak ?? null; o.kullan = !!g.kullan; o.kahve = Math.max(0, o.kahve - dt); o.kosIstek = false; o.kosuyor = false; o.yerde = false;
  if (o.sersem > 0) { o.sersem -= dt; o.kul = null; if (o.sersem <= 0) o.sersemTur = null; } const ser = o.sersem > 0; for (const k of ['tutB', 'itT', 'kemT', 'yapis']) if (o[k] > 0) o[k] = Math.max(0, o[k] - dt);
  let f = ser ? 0 : g.ileri ?? 0, y = ser ? 0 : g.yan ?? 0, d = ser ? 0 : g.dikey ?? 0; const n = Math.hypot(f, y, d); if (n > 1) { f /= n; y /= n; d /= n; }
  const si = Math.sin(o.yaw), co = Math.cos(o.yaw), sp = Math.sin(o.pitch), cp = Math.cos(o.pitch), is = [-si * cp * f + co * y, sp * f + d, -co * cp * f - si * y], ist = boy(is), v = o.v, bak = bakisV(o), T = o.tutu, yz = T && (T.t === 'cis' || T.t === 'gemi'), mg = montajGan(O), mon = !!mg?.sab && [o.tutu, o.sag].some(r => r?.t === 'gan' && r.id === mg.id); (O._evaGir ??= {})[o.i] = ser ? 0 : g.ileri ?? 0;
  if (T && !o.kullan && !(o.yapis > 0)) { o.tutu = null; if (!O.tahmin) O.de('eva_birakti', { i: o.i }); }
  // ---- inek sırtı ----
  if (o.bin) { const h = hayvanlar(O).find(x => x.id === o.bin); if (!h || ser) { o.bin = null; } else { o.v[0] = h.v[0]; o.v[1] = h.v[1]; o.v[2] = h.v[2]; const t = art(h.p, [-Math.sin(h.yaw) * .12, .08, -Math.cos(h.yaw) * .12]); for (let i = 0; i < 3; i++) o.p[i] += (t[i] - o.p[i]) * Math.min(1, dt * 12) + h.v[i] * dt; o.govde = h.yaw; o.hiz = 0; if (!O.tahmin) { h.sur = ist > .1 ? yuvar(is, 100) : null; if (g.zipla) { o.bin = null; h.sur = null; for (let i = 0; i < 3; i++) o.v[i] += bak[i] * 2.6 + (i === 1 ? 1.2 : 0); O.de('eva_indi', { i: o.i }); } tuslar(O, o, g, dt, ser); } return true; } }
  // ---- yüzeyde sürünme ve zıplama ----
  if (yz && o.tutu && !ser) {
    if (g.zipla) { const kn = coz(O, T); o.tutu = null; o.tutB = .5; o.yapis = 0; const g2 = sapma(O, o, bak), kat = D.it * (T.kay ? .7 : 1); for (let i = 0; i < 3; i++) v[i] = (kn?.v[i] ?? 0) + g2[i] * kat; if (!O.tahmin) O.de('eva_zipladi', { i: o.i, p: orta(o) }); }
    else if (ist > .1 && !O.tahmin) { const k = coz(O, T); if (k) { const e0 = enYakin(O, k.p, .4); let m = is; if (e0) m = art(is, e0.n, -ic(is, e0.n)); const e = enYakin(O, art(k.p, m, D.surun * dt), .6); if (e && (!e.g ? T.t === 'gemi' : true)) { const r = yuzeyRef(e.g, e.p); o.surQ = art(o.surQ ?? [0, 0, 0], m, D.surun * dt); if (boy(o.surQ) > .06) { const e2 = enYakin(O, art(k.p, o.surQ), .6); if (e2) { Object.assign(T, yuzeyRef(e2.g, e2.p)); T.kay = !tutamak(O, e2).saglam; } o.surQ = [0, 0, 0]; } void r; } } }
  }
  // ---- itici ----
  const sirt = O.yeni?.('sirtlik') ? D.itici.sirtlik : 1, tek = O.kisiSay() === 1 ? D.itici.tek : 1, guc = D.itici.ivme * sirt * tek; let yak = 0;
  if (mon) { const k = Math.exp(-dt * 3); for (let i = 0; i < 3; i++) v[i] *= k; } // parçayı tutarken W yalnız onu iter
  if (!(yz && o.tutu) && !mon) {
    if (o.itici > 0 && !(o.itT > 0) && !ser) {
      if (ist > .1) { for (let i = 0; i < 3; i++) v[i] += is[i] * guc * dt; yak = ist; }
      else if (g.kos) { const e = enYakin(O, orta(o), 7), hv = e?.g ? noktaHiz(e.g, e.p) : [0, 0, 0], r = cik(v, hv), u = boy(r); if (u > .05) { const a = Math.min(D.itici.fren * sirt * tek * dt, u); for (let i = 0; i < 3; i++) v[i] -= r[i] / u * a; yak = Math.min(1, u * 2); } }
    }
    if (yak) { o.itici = Math.max(0, o.itici - D.itici.harca / sirt * yak * dt); if (!o.itici) { o.itT = .9; if (!O.tahmin && !(o.itU > s.t)) { o.itU = s.t + 12; O.de('eva_itici_bitti', { i: o.i }); } } } }
  if (!yak) o.itici = Math.min(100, o.itici + D.itici.dol * sirt * (uz(o.p, O.h.v.dis.giris) < 5 ? 5 : yz ? 2 : 1) * dt); o.itYan = yak > .1; o.itiyor = ist > .1;
  const e0 = o.el && O.esya(o.el); if (e0?.tur === 'sondurucu' && o.kullan && !o.tutu && !ser && (e0.gaz ?? 1) > 0) { e0.gaz = Math.max(0, (e0.gaz ?? 1) - dt / 9); for (let i = 0; i < 3; i++) v[i] -= bak[i] * 5.2 * dt; o.puf = true; if (!O.tahmin) O.de('puskurt', { p: art(orta(o), bak, 1.4), i: o.i }); } else o.puf = false;
  const iv = O._evaIvme?.(orta(o)); if (iv && !(yz && o.tutu)) for (let i = 0; i < 3; i++) v[i] += iv[i] * dt;
  if (o.ucus && boy(v) > D.ucus.yavas && uz(o.p, O.h.v.dis.giris) > 24) { const k = Math.exp(-dt * .45); for (let i = 0; i < 3; i++) v[i] *= k; }
  const h = boy(v); if (h > D.sinirHiz) for (let i = 0; i < 3; i++) v[i] *= D.sinirHiz / h; else if (!iv) { const k = Math.exp(-dt * .03); for (let i = 0; i < 3; i++) v[i] *= k; }
  // ---- yürüt, çarp ----
  for (let i = 0; i < 3; i++) o.p[i] += v[i] * dt; const c = orta(o), c0 = [...c], [cw, ck] = disla(O, c, v, D.yaricap); for (let i = 0; i < 3; i++) o.p[i] += c[i] - c0[i];
  if (!O.tahmin) { if (cw > D.carpis) { O.de('eva_tosla', { i: o.i, hiz: cw, p: ck.p }); O.sersemlet(o, Math.min(1.5, cw * .16), 'carpti'); if (cw > 6) { sac(O, o); O.yarala(o, (cw - 6) * 5, 'carpti'); } } else if (cw > 1.4) O.de('eva_degdi', { i: o.i, hiz: cw, p: ck.p }); }
  for (const q of s.oy) { if (q === o || q.yer !== 'dis') continue; const w = O.tahminYer?.[q.i] ?? q.p, x = cik(o.p, w), u = boy(x); if (u >= .84 || u < 1e-3) continue; const m = (.84 - u) / 2; for (let i = 0; i < 3; i++) { o.p[i] += x[i] / u * m; if (!O.tahmin) q.p[i] -= x[i] / u * m; } if (!O.tahmin) { const r = ic(cik(v, q.v), x) / u; if (r < 0) { for (let i = 0; i < 3; i++) { v[i] -= x[i] / u * r * .6; q.v[i] += x[i] / u * r * .6; } if (r < -2.6) O.de('eva_kafa', { i: o.i, kim: q.i, hiz: -r, p: orta(o) }); } } }
  if (!isFinite(o.p[0] + o.p[1] + o.p[2] + v[0] + v[1] + v[2])) { const q = O.h.v.dis.giris; o.p = [q[0] + 1, q[1], q[2]]; o.v = [0, 0, 0]; }
  const an = E.an && E.t - E.an.t < 1.6 && E.an.b === o.i ? s.oy[E.an.a] : null, sonT = o.tutu; if (an) o.govde = yakla(o.govde, Math.atan2(an.p[0] - o.p[0], an.p[2] - o.p[2]), dt * 6); else if (ist < .1 && (!sonT || sonT.t !== 'oy') && s.oy.some(q => q !== o && q.yer === 'dis' && [q.tutu, q.sag].some(r => r?.t === 'oy' && r.i === o.i))) { const q = s.oy.find(q => q !== o && [q.tutu, q.sag].some(r => r?.t === 'oy' && r.i === o.i)); o.govde = yakla(o.govde, Math.atan2(q.p[0] - o.p[0], q.p[2] - o.p[2]), dt * 4); } else if (sonT?.t === 'oy') { const q = s.oy[sonT.i], w = cik(q.p, o.p); o.govde = yakla(o.govde, Math.atan2(w[0], w[2]), dt * 7); } else o.govde = yakla(o.govde, o.yaw + Math.PI, dt * 6); o.hiz = Math.hypot(v[0], v[2]);
  if (!O.tahmin) tuslar(O, o, g, dt, ser); return true;
}
const yakla = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * Math.min(1, k); };
/** Zıplayınca baktığın yere gidersin; yüzeyin içine bakıyorsan dışarı sekersin. */
function sapma(O, o, d) { const e = enYakin(O, orta(o), 1.6); if (!e) return d; const k = ic(d, e.n); return k > .15 ? d : bir(art(d, e.n, .25 - k)); }
/** İlk kez dışarı çıktı. */
export function cikti(O, o) { Object.assign(o, { itici: 100, itT: 0, tutu: null, sag: null, bin: null, torba: {}, isi: 0, ucT: 0, kemT: 0, yapis: 0, kopuk: 0 }); o.sakal ??= 0; }

/** Sol tık: al / elinle tut / bırak. Sağ tık: fırlat ya da kement. Q: kemendi çöz ya da arkadaşına ip bağla. E (boşta): ipi çek. */
function tuslar(O, o, g, dt, ser) {
  const E = O.s.eva, D = V(O), bak = bakisV(o); if (ser) { g.tut = g.firlat = g.kemer = false; o.ceken = null; return; }
  if (g.tut && !o.el) { if (o.sag) { const r = o.sag; o.sag = null; g.tut = false; O.de('eva_birakti', { i: o.i, sag: true }); if (r.t === 'gan') birak(O, r, coz(O, { t: 'oy', i: o.i }).v); } else { const a = sagAday(O, o); if (a) { g.tut = false; a.yap(); } } }
  if (g.firlat) {
    const guc = g.guc ?? 1; if (o.el) { const e = O.esya(o.el); if (e) { const k = .55 + 1.1 * guc; for (let i = 0; i < 3; i++) o.v[i] -= bak[i] * k; O.de('eva_tepki', { i: o.i }); } } // eşyayı çekirdek fırlatır, tepkisi burada
    else if (o.sag) { const b = coz(O, o.sag), m = 1 / 100, t = (1.5 + 4 * guc) / (m + (b?.w ?? 0)); const r = o.sag; o.sag = null; g.firlat = false; if (b?.w) { const d = bak.map(x => x * t); if (b.n) { const v1 = art(b.v, d, b.w); ganSal(O, b.n, b.p, v1); } else for (let i = 0; i < 3; i++) b.v[i] += d[i] * b.w; for (let i = 0; i < 3; i++) o.v[i] -= d[i] * m; O.de('eva_firlatti', { i: o.i, kim: r.t === 'oy' ? r.i : null, t: r.t, p: b.p }); } }
    else { g.firlat = false; kementAt(O, o, guc); }
  }
  if (g.kemer && !o.el) { g.kemer = false; const k = kemendi(E, o); if (k) kementCoz(O, k); else if (E.kem.some(x => x.i === o.i)) E.kem = E.kem.filter(x => x.i !== o.i); else { const r = [o.sag, o.tutu].find(r => r && (r.t === 'oy' || r.t === 'hay' || r.t === 'gan')); if (r) ipBagla(O, o, r, 3.5); else { const e = enYakin(O, orta(o), 1.5); if (e) ipBagla(O, o, yuzeyRef(e.g, e.p), 6); else if (uz(orta(o), makara(O)) < 4 && !o.ip) { o.ip = true; O.de('ip_takildi', { i: o.i }); } } } }
  // boşta E: en çok baktığın ipi çek
  o.ceken = null; if (o.kullan && !o.tutu && !o.kul && !(o.hedef?.ok) && !(o.el && O.esya(o.el)?.tur === 'sondurucu')) { let en = null, ek = -2; const c = orta(o); for (const x of E.ip) { const r = ayni(x.a, { t: 'oy', i: o.i }) ? x.b : ayni(x.b, { t: 'oy', i: o.i }) && x.tur !== 'hortum' ? x.a : null; if (!r) continue; const q = coz(O, r); if (!q) continue; const k = ic(bir(cik(q.p, c)), bak) + (x.tur === 'kement' ? .5 : 0); if (k > ek) { ek = k; en = x; } } if (en) o.ceken = en.id; } void dt;
}
export const kemendi = (E, o) => E.ip.find(x => x.tur === 'kement' && x.a.t === 'oy' && x.a.i === o.i);
export function ipBagla(O, o, r, L) { const E = O.s.eva, b = coz(O, r); if (!b) return; E.ip.push({ id: ++E.no, tur: 'kement', a: { t: 'oy', i: o.i }, b: ref(r), L: Math.round(Math.max(L, uz(orta(o), b.p) + .3) * 100) / 100, can: 1 }); O.de('eva_baglandi', { i: o.i, t: r.t, kim: r.t === 'oy' ? r.i : null, p: b.p }); }
const ref = r => { const { g, L, kay, gt, ...x } = r; void [g, L, kay, gt]; return x; };
export function kementCoz(O, k) { const E = O.s.eva, i = E.ip.indexOf(k); if (i < 0) return; E.ip.splice(i, 1); birak(O, k.b); O.de('eva_kement_cozuldu', { i: k.a.i }); }
/** Elden ya da ipten bırakılan büyük ganimet artık serbest süzülür. */
export function birak(O, r, v) { if (r?.t !== 'gan') return; const n = O.s.eva.gan.find(x => x.id === r.id); if (!n || n.c != null) return; ganSal(O, n, ganYer(O, n), v ?? ganHiz(O, n)); }
function kementAt(O, o, guc) {
  const E = O.s.eva, D = V(O).kement, k = kemendi(E, o); if (k) { kementCoz(O, k); return; } if (o.kemT > 0 || E.kem.some(x => x.i === o.i)) return; let d = bakisV(o); const g = gozu(o), L = kementHedef(O, o); let en = null, ek = Math.cos(D.nisan); // hafif nişan yardımı: önde gidene göre
  for (const h of L) { const u = uz(h.p, g); if (u > D.menzil + 2) continue; const t = u / D.hiz, p = art(h.p, cik(h.v, o.v), t), w = bir(cik(p, g)), c = ic(w, d); if (c > ek) { ek = c; en = w; } } if (en) d = en;
  E.kem.push({ i: o.i, p0: yuvar(art(orta(o), d, .5)), v0: yuvar(art(d.map(x => x * D.hiz * (.55 + .45 * guc)), o.v)), t0: E.t }); O.de('eva_kement', { i: o.i, p: orta(o) });
}
export function kementHedef(O, o) { const L = []; for (const q of disarida(O)) if (q !== o) L.push({ p: orta(q), v: q.v, r: { t: 'oy', i: q.i }, R: .5 }); for (const h of hayvanlar(O)) L.push({ p: h.p, v: h.v, r: { t: 'hay', id: h.id }, R: h.tur === 'inek' ? .7 : .2 }); for (const n of ganimetler(O)) if (n.b && !n.sok && !n.sab && !tutulu(O, n)) L.push({ p: ganYer(O, n), v: ganHiz(O, n), r: { t: 'gan', id: n.id }, R: .25 }); return L; }
const tutulu = (O, n) => O.s.oy.some(q => [q.tutu, q.sag].some(r => r?.t === 'gan' && r.id === n.id));

// ---- etkileşim adayları ----
const SURE = { parca: .7, yiyecek: .6, tohum: .6, su: 2, hurda: .5, yakit: 1.2 };
/** Ganimeti alır: küçükse torbaya, büyükse eline. */
export function ganAl(O, o, n) {
  const E = O.s.eva, D = V(O), i = E.gan.indexOf(n); if (i < 0) return; if (!n.b) { if (torbaSay(o) >= D.torba) { O.de('red', { neden: 'torba_dolu', i: o.i }); O.mesaj('eva_torba_dolu'); return; } durakAlindi(O, n, o); E.gan.splice(i, 1); (o.torba ??= {})[n.ne] = (o.torba[n.ne] ?? 0) + 1; O.de('eva_aldi', { i: o.i, ne: n.ne, say: torbaSay(o), p: orta(o) }); return; }
  durakAlindi(O, n, o); if (n.c != null) ganSal(O, n, ganYer(O, n), ganHiz(O, n)); const el = o.sag || o.el ? 'tutu' : 'sag'; tut(O, o, { t: 'gan', id: n.id }, el); O.de('eva_aldi', { i: o.i, ne: n.ne, b: true, p: orta(o) });
}
function elAdaylari(O, o) {
  const E = O.s.eva, D = V(O).el, c = orta(o), L = []; for (const q of disarida(O)) { if (q === o) continue; const u = uz(orta(q), c), R = q.ucus ? D.ucan : D.erisim; if (u < R && !ayni(o.tutu, { t: 'oy', i: q.i }) && !ayni(o.sag, { t: 'oy', i: q.i })) L.push({ k: 'oy', p: orta(q), R, r: { t: 'oy', i: q.i }, m: [q.ucus ? 'et_ev_yakala' : 'et_ev_el', { i: q.i }], onem: q.ucus ? .5 : .12 }); }
  for (const h of hayvanlar(O)) { const R = h.tur === 'inek' ? 2.7 : 2; if (uz(h.p, c) < R) L.push({ k: 'hay', p: h.p, R, r: { t: 'hay', id: h.id }, m: [h.tur === 'inek' ? 'et_ev_inek' : 'et_ev_hayvan', { k: h.tur }], onem: h.tur === 'inek' ? .1 : .16 }); }
  for (const n of E.gan) { if (n.sok || n.ne === 'montaj' && E.montaj?.vinc && E.montaj.faz === 'hizala' || n.b && n.ne !== 'montaj' && tutulu(O, n) || [o.tutu, o.sag].some(r => r?.t === 'gan' && r.id === n.id)) continue; const p = ganYer(O, n); if (uz(p, c) < D.erisim) L.push({ k: 'gan', p, R: D.erisim, n, m: n.ne === 'montaj' ? ['et_ev_parca'] : ['et_ev_al', { k: n.ne }], onem: .14 }); } return L;
}
const sec = (o, L) => { const g = gozu(o), d = bakisV(o); let en = null, ep = -9; for (const a of L) { const w = cik(a.p, g), u = boy(w) || 1, k = ic(w, d) / u; if (k < .35 && u > 1.3) continue; const x = k - u * .05 + (a.onem ?? 0); if (x > ep) { ep = x; en = a; } } return en; };
/** Sol tıkla tutulacak şey. */
export function sagAday(O, o) { const L = elAdaylari(O, o).filter(a => a.k !== 'gan' || a.n.c == null || a.n.b === false && (SURE[a.n.ne] ?? .6) <= .7 || o.tutu), a = sec(o, L); if (!a) return null; return { ...a, yap: () => (a.k === 'gan' ? ganAl(O, o, a.n) : elTut(O, o, a.r, 'sag')) }; }
/** El tutma: savrulan birini tuttuysan kurtarma sayılır. */
export function elTut(O, o, r, el) {
  const E = O.s.eva, q = r.t === 'oy' ? O.s.oy[r.i] : null, h = r.t === 'hay' ? hayvanlar(O).find(x => x.id === r.id) : null, hz = q ? boy(cik(q.v, o.v)) : h ? boy(cik(h.v, o.v)) : 0; if (!tut(O, o, r, el)) return; const p = q ? art(orta(o), cik(orta(q), orta(o)), .5) : h ? h.p : orta(o);
  if (q && (q.ucus && q.ucT > .6 || q.ucK > 0) && !(q.kurT > E.t) || h && !h.yeni && h.uzT > 0 && !(h.kurT > E.t)) { if (h) h.kurT = E.t + 20; if (q) q.kurT = E.t + 8; const k = q ? { i: o.i, kim: q.i } : { i: o.i, hay: h.id, tur: h.tur }, x = E.kurtar.find(x => x.i === k.i && x.kim === k.kim && x.hay === k.hay); if (x) x.n++; else E.kurtar.push({ ...k, n: 1 }); if (q) { q.ucK = 0; } else h.uzT = 0; E.an = { t: E.t, a: o.i, ...(q ? { b: q.i } : { h: h.id }) }; O.s.evaKurtar = [...(O.s.evaKurtar ?? []).filter(y => !(y.i === k.i && y.kim === k.kim && y.hay === k.hay)), { ...k, n: ((O.s.evaKurtar ?? []).find(y => y.i === k.i && y.kim === k.kim && y.hay === k.hay)?.n ?? 0) + 1 }]; O.de('yakaladi', { ...k, hiz: hz, p }); if (q) O.de('yakalandi', { i: o.i, kim: q.i }); }
  else O.de('eva_tuttu', { i: o.i, t: r.t, kim: q ? q.i : null, tur: h?.tur, p });
  if (h?.tur === 'inek' && !h.tekT && hz > 1.2) { h.tekT = 4; firlat(O, o, bir(cik(orta(o), h.p)).map(x => x * V(O).inek.tekme), 'inek_tekme', .5); O.de('eva_inek', { ne: 'tekme', i: o.i, p: [...h.p] }); }
}
/** Çekirdeğin `etkilesim`ine verilecek adaylar (hem dışarıdaki hem içerideki oyuncu). */
export function evaAdaylar(O, no) {
  const o = O.s.oy[no], E = evaDurum(O), D = V(O), L = [], ek = (id, p, m, sure, tur, yap, x) => L.push({ id, p, m, sure, tur, yap, ...x }); if (o.yer === 'ic') { icAdaylar(O, o, ek); return L; } if (o.yer !== 'dis') return L;
  if (o.itici == null) cikti(O, o); if (o.tutu || o.bin || o.tutB > 0) return L; const su = o.el && O.esya(o.el)?.tur === 'sondurucu';
  for (const a of elAdaylari(O, o)) { const x = { erisim: a.R + .2, yakin: a.R * .75, onem: a.onem }; if (a.k === 'gan') { const n = a.n, t = n.c == null ? 0 : n.sure ?? SURE[n.ne] ?? .6; ek('eva_g' + n.id, a.p, a.m, t, t ? 'repair' : 'push_button', () => ganAl(O, o, n), x); } else ek('eva_t' + (a.r.i ?? a.r.id), a.p, a.m, 0, 'push_button', () => elTut(O, o, a.r, 'tutu'), x); }
  for (const h of hayvanlar(O)) if (h.tur === 'inek' && uz(h.p, orta(o)) < D.inek.bin && !O.s.oy.some(q => q.bin === h.id)) ek('eva_bin', art(h.p, [0, .75, 0]), ['et_ev_bin'], .45, 'push_button', () => { o.bin = h.id; o.sag = null; h.uzT = 0; O.de('eva_bindi', { i: o.i, p: [...h.p] }); }, { erisim: 2.9, yakin: 1.6, onem: .1 });
  durakAdaylar(O, o, ek); montajAdaylar(O, o, ek); sokAdaylar(O, o, ek); if (!su) { const e = enYakin(O, orta(o), 1.35); if (e) { const t = tutamak(O, e), b = { ...yuzeyRef(e.g, e.p) }; ek('eva_yuzey', e.p, [t.saglam || t.gevsek ? 'et_ev_tutun' : 'et_ev_tutun_kaygan'], 0, 'push_button', () => { tut(O, o, b, 'tutu'); O.de('eva_tutundu', { i: o.i, p: e.p }); }, { erisim: 1.9, yakin: .7, onem: -.45 }); } } void E; return L;
}
function icAdaylar(O, o, ek) {
  const E = O.s.eva, D = V(O), P = disarida(O), I = D.ic; if (!P.length && !E.id) return; const bagli = P.filter(q => q.ip);
  if (bagli.length) ek('eva_makara', I.makara, ['et_ev_makara'], 0, 'pull', null, { erisim: 1.9, yakin: 1.3, onem: .12, surekliYap: () => { const q = [...bagli].sort((a, b) => (b.ucus - a.ucus) || uz(b.p, makara(O)) - uz(a.p, makara(O)))[0]; E.mak = { i: o.i, kim: q.i, t: E.t }; } });
  if (P.length) ek('eva_isik', I.isik, ['et_ev_isik'], 0, 'push_button', () => { const k = P.findIndex(q => q.i === E.isik); E.isik = k + 1 < P.length ? P[k + 1].i : k >= 0 && P.length > 1 ? P[0].i : k >= 0 ? null : P[0].i; O.de('eva_isildak', { i: o.i, kim: E.isik }); }, { erisim: 1.9, yakin: 1.2, onem: .1 });
  if (E.id && (E.of ?? 0) < D.gemi.enCok) ek('eva_yaklas', I.yaklas, ['et_ev_yaklas'], 0, 'push_button', null, { erisim: 1.9, yakin: 1.1, onem: .05, surekliYap: () => { E.yak = E.t; } });
}
/** Ekranın altındaki ipuçları: [tuş, metin anahtarı, x]. */
export function evaIpucu(O, no) {
  const o = O.s.oy[no], E = O.s.eva; if (o?.yer !== 'dis' || o.itici == null || o.olu > 0) return []; const L = [], k = kemendi(E, o); const M = E.montaj; if (M?.faz === 'hizala' && [o.tutu, o.sag].some(r => r?.t === 'gan' && r.id === M.gan)) return [['W', 'ip_ev_it'], ['S', 'ip_ev_geri'], ['LMB', 'ip_ev_birak']]; if (o.bin) return [['WASD', 'ip_ev_sur'], ['Space', 'ip_ev_in']]; const yz = o.tutu && (o.tutu.t === 'cis' || o.tutu.t === 'gemi');
  if (yz) L.push(['Space', 'ip_ev_zipla'], ['WASD', 'ip_ev_surun']); if (o.sag) L.push(['LMB', 'ip_ev_birak'], ['RMB', o.sag.t === 'oy' ? 'ip_ev_arkadas' : 'ip_ev_at']); else if (!o.el) { const a = sagAday(O, o); if (a && o.tutu) L.push(['LMB', ...a.m]); } if (k) L.push(['E', 'ip_ev_cek'], ['Q', 'ip_ev_coz']); else if (!o.sag && !o.el) { const g = gozu(o), d = bakisV(o); if (kementHedef(O, o).some(h => { const w = cik(h.p, g), u = boy(w); return u > 2.6 && u < V(O).kement.menzil && ic(w, d) > u * .9; })) L.push(['RMB', 'ip_ev_kement']); } if (!yz && boy(o.v) > 1.6 && o.itici > 5) L.push(['Shift', 'ip_ev_fren']); if (o.itici < 25) L.unshift(['E', 'ip_ev_dol']); if (!yz && !o.sag && uz(o.p, O.h.v.dis.giris) < 6 && !torbaSay(o)) L.unshift(['WASD', 'ip_ev_uc'], ['Space C', 'ip_ev_dikey']); return L.slice(0, 4);
}
void [birakEl, kaydir, getir, isin, govdeler, kis];
