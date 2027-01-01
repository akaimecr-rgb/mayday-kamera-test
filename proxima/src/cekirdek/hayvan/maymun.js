// Maymun: gözetler → sinsice yaklaşır (bakınca donar) → uyarır → kapar → yüksekte sallar. Elmaya takas eder; yakalanırsa bırakır ama hıncını şalterden alır.
import { D, de, kl, gec, git, atla, bosYer, rastYer, kacYer, yakinOy, kurban, yukle, bakiyor, kap, birak, eleVer, yemBul, bul, belaBasla, belaBit, uz2, uz3, don, serbest } from './ortak.js';
import { salter, suc, calisir, motorYak } from '../sistemler.js';
const M = D.maymun, YER_ONCE = ['tablet', 'anahtar', 'bant', 'kablo_makara', 'sigorta', 'fener', 'tornavida', 'sondurucu'];
const elinde = (O, o, t) => o.el && O.esya(o.el)?.tur === t;

export const BELA = {
  cal: { uygun: O => hedefBul(O, null), bas(O, n) { const h = hedefBul(O, n); if (h.o) { n.ku = h.o.i; n.he = null; yukle(O, h.o); } else { n.ku = null; n.he = h.e.id; } gec(n, 'gozet', 'idle'); de(O, 'maymun_gozetliyor', n); } },
  dugme: { uygun: O => dugmeSec(O), bas(O, n) { dugmeye(O, n); } },
};
/** Kurban: elinde bir şey olan oyuncu; yoksa yerdeki alet. */
function hedefBul(O, n) { const p = n?.p ?? [0, 0, 8], o = kurban(O, p, o => (o.el && !elinde(O, o, 'elma')) || O.tabletVar?.(o)); if (o && (!n || O.r.sans(.7))) return { o }; const L = O.s.esya.filter(e => YER_ONCE.includes(e.tur) && !e.el && !e.kemer && !e.havada && e.p[1] < 1.4 && !O.h.bolmede(e.p)); if (!L.length) return o ? { o } : null; L.sort((a, b) => uz2(a.p, p) - uz2(b.p, p)); return { e: L.find(e => e.tur === 'tablet') ?? O.r.sec(L.slice(0, 3)) }; }
function dugmeSec(O) { const s = O.s, L = []; for (const [k, w] of Object.entries(M.dugme)) if (!s.sis[k].bozuk && !(s.kasten ?? []).includes(k) && k !== O.hy.sonDugme && (s.sis[k].acik || k === 'kalkan')) for (let i = 0; i < w; i++) L.push(k); if (calisir(O, 'motor') && !s.mak.motor_kol.bozuk && !s.motor.yan) L.push('motor_kol', 'motor_kol'); return L.length ? O.r.sec(L) : null; }
export function dugmeye(O, n, yakin) { let k = dugmeSec(O); if (!k) { gec(n, 'bos', 'idle'); belaBit(O, 'maymun'); return; } void yakin; n.k = k; gec(n, 'dugme_git', 'idle'); de(O, 'maymun_dugmeye', n, { k }); }
const dugmeYer = (O, k) => (k === 'motor_kol' ? { p: O.h.v.istasyonlar.motor_kol.p, dur: O.h.v.istasyonlar.motor_kol.dur } : { p: O.h.panoKol(O.h.v.pano.sira.indexOf(k)), dur: O.h.panoDur(O.h.v.pano.sira.indexOf(k)) });
export function tepeSec(O, n, o) { const L = D.tepe.map(t => ({ t, u: uz2(t.p, n.p), k: o ? uz2(t.p, o.p) : 9 })).filter(x => x.u > 2.5 && x.t !== n.te && !O.h.kapilar.some(k => (O.s.kapi[k.id] ?? 1) < .5 && Math.abs(k.z - x.t.p[2]) < .4)); L.sort((a, b) => a.u + Math.max(0, 6 - a.k) * 3 - b.u - Math.max(0, 6 - b.k) * 3); return O.r.sec(L.slice(0, 3)).t; }
/** Elindekiyle kaçışa başlar */
export function kacir(O, n, o) { n.te = tepeSec(O, n, o); n.kacis = n.kacis ?? 0; gec(n, 'kac', 'run_carry'); }
/** Vuruldu, yakalandı ya da düştü: elindekini bırakır */
export function dusur(O, n, neden, hinc) { const v = n.el; birak(O, n, [O.r.ara(-1, 1), 1.6, O.r.ara(-1, 1)]); de(O, 'maymun_birakti', n, { neden, k: v?.tur }); n.hinc = hinc; if (n.p[1] > .06) atla(O, n, bosYer(O, n.p), .5, 'panic'); gec(n, 'urk', 'panic'); }
export function elmaVer(O, n) { n.tok = M.mutlu; belaBit(O, 'maymun'); O.hy.bekle.maymun += M.mutlu; }

const yuz = n => n.te.asil ? 'hang' : 'taunt';
export const HAL = {
  bos(O, n, dt) {
    n.tok = Math.max(0, (n.tok ?? 0) - dt); if (!n.he2) { if (n.t < (n.sure ?? 3)) return; n.sure = O.r.ara(3, 8); const o = yakinOy(O, n.p, 30); n.he2 = rastYer(O, (o ?? n).p[2], 7); }
    if (git(O, n, n.he2, M.yuru, dt, .3) || n.t > 22) { n.he2 = null; n.t = 0; kl(n, n.tok > 25 ? 'sleep' : 'idle'); }
    const e = !n.tok && yemBul(O, n.p, M.elma, ['elma']); if (e) { n.he = e.id; gec(n, 'elmaya', 'run'); }
  },
  gozet(O, n, dt) { const h = hedefP(O, n); if (!h) return vaz(O, n); n.bk = n.ku; if (uz2(n.p, h) > 6.5) { git(O, n, h, M.kos * .8, dt, 6); if (n.t > 25) vaz(O, n); return; } n.asama += dt; don(n, h, dt); kl(n, 'idle'); if (n.asama > 1.8) { gec(n, 'sin', 'sneak'); n.gor = 0; de(O, 'maymun_sinsi', n, { i: n.ku }); } },
  sin(O, n, dt) {
    const h = hedefP(O, n); if (!h || n.t > 26) return vaz(O, n); const o = n.ku != null ? O.s.oy[n.ku] : null; n.bk = n.ku; const u = uz2(n.p, h);
    // Göz göze gelince donar, masum rolü yapar. Uzun bakarsan vazgeçebilir.
    if (o && u > M.kapUzak + .15 && bakiyor(o, n.p, 5.5)) { kl(n, 'idle'); n.gor += dt; n.yol = null; if (n.gor > M.bakis) { n.gor = 0; if (O.r.sans(M.vazgec)) { de(O, 'maymun_vazgecti', n, { i: n.ku }); return vaz(O, n); } } return; }
    if (git(O, n, h, o && o.hiz > 1 ? M.sinsiKos : u > 3.5 ? M.sinsiKos * .8 : M.sinsi, dt, M.kapUzak, 'sneak') || u < M.kapUzak) { if (o) { gec(n, 'uyar', 'sneak'); n.bk = n.ku; de(O, 'maymun_uyari', n, { i: n.ku }); } else { gec(n, 'kap', 'steal', true); n.aldi = false; } }
  },
  uyar(O, n, dt) { const h = hedefP(O, n); if (!h) return vaz(O, n); const y = uz2(n.p, h); don(n, h, dt, 10); kl(n, 'idle'); if (y > M.kacir) { gec(n, 'sin', 'sneak'); n.gor = 0; return; } if (n.t > M.uyari) { gec(n, 'kap', 'steal', true); n.aldi = false; } },
  kap(O, n, dt) {
    const h = n.aldi ? null : hedefP(O, n); if (h) don(n, h, dt, 12);
    if (!n.aldi && n.t > .86) { n.aldi = true; const o = n.ku != null ? O.s.oy[n.ku] : null; let e = o ? o.el && O.esya(o.el) : O.esya(n.he); const t = o && !e && O.tabletVar?.(o); if (h && uz2(n.p, h) < M.kacir + .1 && (e || t)) { if (t) n.el = O.tabletAl(o); else kap(O, n, e); if (o) o.kul = null; de(O, 'maymun_caldi', n, { i: o?.i ?? null, k: n.el.tur }); suc(O, 'maymun', 'maymun_caldi', { k: n.el.tur }); } else de(O, 'maymun_iska', n, { i: n.ku }); }
    if (n.t > 1.85) { if (n.el) { n.kacis = 0; kacir(O, n, yakinOy(O, n.p)); } else { gec(n, 'keyif', 'taunt', true); n.sonra = 'bit'; } }
  },
  kac(O, n, dt) {
    const o = yakinOy(O, n.p, 3), dip = bosYer(O, n.te.p); n.bk = o?.i ?? null; if (yakalandi(O, n, o, dt)) return;
    if (git(O, n, dip, M.kos, dt, .35) || n.t > 25) { if (n.t > 25 && uz2(n.p, dip) > 1.6) { dusur(O, n, 'yoruldu'); return; } gec(n, 'salla', yuz(n)); atla(O, n, n.te.p, .6, 'run_carry'); n.yaw = Math.atan2(n.te.p[0] - n.p[0], n.te.p[2] - n.p[2]); de(O, 'maymun_tepede', n); }
  },
  salla(O, n, dt) {
    const o = yakinOy(O, n.p, 9); n.bk = o?.i ?? null; kl(n, yuz(n)); if (o && !n.te.asil) don(n, o.p, dt, 4); else { const y = n.te.asil ? (o && o.p[2] < n.p[2] ? Math.PI : 0) : n.te.yon; n.yaw += Math.atan2(Math.sin(y - n.yaw), Math.cos(y - n.yaw)) * Math.min(1, dt * 4); }
    n.top = (n.top ?? 0) + dt; if (n.t > 1 && Math.floor(n.t / 7) > n.asama) { n.asama = Math.floor(n.t / 7); de(O, 'maymun_dalga', n); }
    const e = yemBul(O, n.p, M.elma, ['elma']); if (e) { birak(O, n, [0, .5, 0]); de(O, 'maymun_birakti', n, { neden: 'elma' }); n.he = e.id; gec(n, 'elmaya', 'run'); return; }
    const p = yakinOy(O, n.p, M.elma, o => elinde(O, o, 'elma')); if (p && n.t > .8) { n.ku = p.i; gec(n, 'takas', 'idle'); de(O, 'maymun_takas', n, { i: p.i }); return; }
    if (!n.te.asil && o && uz2(o.p, n.p) < 1.7) { n.sik = (n.sik ?? 0) + dt; if (n.sik > 1.4) { n.sik = 0; if (++n.kacis > 2) dusur(O, n, 'sikisti', true); else { de(O, 'maymun_kacti', n); kacir(O, n, o); } return; } } else n.sik = 0;
    if (n.t > M.salla) { dusur(O, n, 'sikildi'); }
  },
  takas(O, n, dt) {
    const o = O.s.oy[n.ku]; n.bk = n.ku; if (!o || o.yer !== 'ic' || !elinde(O, o, 'elma') || uz2(o.p, n.p) > 7.5 || n.t > M.takasBekle) { kacir(O, n, o); return; }
    if (n.p[1] > .06 || uz2(n.p, o.p) > 1.25) { git(O, n, o.p, M.yuru * 1.5, dt, 1.15); } else { don(n, o.p, dt, 8); kl(n, 'trade'); }
  },
  elmaya(O, n, dt) { const e = O.esya(n.he); if (!e || e.el || n.t > 15) { bit(O, n); return; } if (git(O, n, e.p, M.kos, dt, .5)) { O.esyaSil(e); de(O, 'maymun_yedi', n); elmaVer(O, n); gec(n, 'keyif', 'trade', true); n.sonra = 'bit'; } },
  keyif(O, n, dt) { const o = yakinOy(O, n.p, 6); if (o) don(n, o.p, dt); if (n.t > 3.4) { if (n.sonra === 'dugme') dugmeye(O, n); else bit(O, n); } },
  urk(O, n, dt) { if (n.t < .7) return; const o = yakinOy(O, n.p); n.he2 ??= o ? kacYer(O, n, o) : rastYer(O, n.p[2]); if (git(O, n, n.he2, M.kos, dt, .4) || n.t > 6) { n.he2 = null; if (n.hinc) { n.hinc = false; dugmeye(O, n); } else bit(O, n); } },
  dugme_git(O, n, dt) {
    const y = dugmeYer(O, n.k), o = yakinOy(O, n.p, 1.7); if (n.t > 1.5 && o && o.hiz > 1 && bakiyor(o, n.p, 2.5)) { de(O, 'maymun_vazgecti', n, { i: o.i }); gec(n, 'urk', 'panic'); return; }
    if (git(O, n, y.dur, M.basHiz, dt, .3)) { gec(n, 'bas', 'press_button', true); n.h = Math.max(0, y.p[1] - .455); } else if (n.t > 45) bit(O, n);
  },
  bas(O, n, dt) {
    const y = dugmeYer(O, n.k), dx = y.dur[0] - y.p[0], dz = y.dur[2] - y.p[2], m = Math.hypot(dx, dz) || 1, a = Math.min(1, dt * 5); n.p[0] += (y.p[0] + dx / m * .42 - n.p[0]) * a; n.p[2] += (y.p[2] + dz / m * .42 - n.p[2]) * a; don(n, y.p, dt, 12);
    if (!n.asama && n.t > 1.36) { n.asama = 1; O.hy.sonDugme = n.k; const k = n.k; let ok; if (k === 'motor_kol') ok = motorYak(O, !O.s.motor.yan, 'maymun'); else { ok = true; salter(O, k, !O.s.sis[k].acik, 'maymun'); } if (ok) { suc(O, 'maymun', 'maymun_basti', { k: k === 'motor_kol' ? 'motor' : k }); de(O, 'maymun_basti', n, { k }); } }
    if (n.t > 2.2) { n.p = bosYer(O, n.p); gec(n, 'keyif', 'taunt', true); n.sonra = 'bit'; }
  },
};
const vaz = (O, n) => { gec(n, 'keyif', 'idle'); n.t = 1.5; n.sonra = 'bit'; };
export const bit = (O, n) => { n.ku = n.he = n.he2 = null; n.hinc = false; gec(n, 'bos', 'idle'); belaBit(O, 'maymun'); };
function hedefP(O, n) { if (n.ku != null) { const o = O.s.oy[n.ku]; return o?.yer === 'ic' && !(o.olu > 0) && (o.el || O.tabletVar?.(o)) ? o.p : null; } const e = O.esya(n.he); return e && !e.el && !e.kemer ? e.p : null; }
function yakalandi(O, n, o, dt) { if (o && uz3(o.p, n.p) < M.yakala) { n.sik = (n.sik ?? 0) + dt; if (n.sik > .35) { n.sik = 0; if (O.r.sans(M.birakSans) || n.kacis > 1) dusur(O, n, 'yakalandi', true); else { n.kacis++; de(O, 'maymun_kacti', n); kacir(O, n, o); } return true; } } else n.sik = 0; return false; }

export function aday(O, n, o, e, ek) {
  const p = [n.p[0], n.p[1] + (n.klip === 'hang' ? -.35 : .4), n.p[2]];
  if (n.el && e?.tur === 'elma') ek('h_takas_' + n.id, p, ['et_h_takas', { k: n.el.tur }], M.takas, 'push_button', () => { O.esyaSil(e); o.el = null; eleVer(O, n, o); de(O, 'takas_oldu', n, { i: o.i }); elmaVer(O, n); if (n.p[1] > .06) atla(O, n, bosYer(O, n.p), .5, 'idle'); gec(n, 'keyif', 'idle'); n.sonra = 'bit'; }, { erisim: 2.4, onem: .1 });
  else if (n.el && !e && n.klip !== 'hang' && ['kac', 'salla', 'takas'].includes(n.hal)) ek('h_geri_' + n.id, p, ['et_h_geri', { k: n.el.tur }], M.geriAl, 'pull', () => { if (O.r.sans(M.birakSans)) { eleVer(O, n, o); de(O, 'maymun_birakti', n, { i: o.i, neden: 'yakalandi' }); n.hinc = true; if (n.p[1] > .06) atla(O, n, bosYer(O, n.p), .5, 'panic'); gec(n, 'urk', 'panic'); } else { n.kacis = (n.kacis ?? 0) + 1; de(O, 'maymun_kacti', n, { i: o.i }); kacir(O, n, o); } }, { erisim: 1.9, onem: .06 });
  else if (e?.tur === 'elma' && !n.el && n.hal !== 'kap') ek('h_elma_' + n.id, p, ['et_h_elma'], .6, 'push_button', () => { O.esyaSil(e); o.el = null; de(O, 'maymun_yedi', n, { i: o.i }); elmaVer(O, n); gec(n, 'keyif', 'trade', true); n.sonra = 'bit'; });
}
export const sorun = (O, n, ek) => { if (n.el && !n.tas) ek(n, 48, n.el.tur === 'tavuk' ? 'so_h_maymun_tavuk' : 'so_h_maymun', { k: n.el.tur }); else if (n.hal === 'dugme_git' || n.hal === 'bas') ek(n, 58, 'so_h_dugme', { k: n.k }); };
export { serbest, bul };
export const kacabilir = n => serbest(n) && !n.el;
export const bela = (O, n, ne) => { belaBasla(O, n, ne); BELA[ne].bas(O, n); };
