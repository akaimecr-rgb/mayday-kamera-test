// Köpek: arızayı havlayıp gösterir (uyuyanı da uyandırır), alet kapıp kaçar, fırlatılan her şeyi getirir.
import { D, de, kl, gec, git, bosYer, rastYer, kacYer, yakinOy, kurban, yukle, kap, birak, eleVer, belaBasla, belaBit, belaVar, gurul, uz2, uz3, don, serbest } from './ortak.js';
import { suc } from '../sistemler.js';
const K = D.kopek;
export const BELA = {
  kap: { uygun: O => kapSec(O, null), bas(O, n) { const e = kapSec(O, n); if (!e) return belaBit(O, 'kopek'); n.he = e.id; gec(n, 'kap_git', 'run'); } },
  deli: { uygun: O => yakinOy(O, [0, 0, 8]), bas(O, n) { const o = kurban(O, n.p); yukle(O, o, .5); n.sahip = o.i; n.he2 = null; gec(n, 'deli', 'run'); n.son = 0; n.carT = 0; de(O, 'kopek_deli', n, { i: o.i }); } },
};
export const bela = (O, n, ne) => { belaBasla(O, n, ne); BELA[ne].bas(O, n); };
function kapSec(O, n) { const p = n?.p ?? [0, 0, 8], L = O.s.esya.filter(e => K.kap.includes(e.tur) && !e.el && !e.kemer && !e.havada && e.p[1] < 1.3 && e.id !== O.hy.sonKap && !O.h.bolmede(e.p)); if (!L.length) return null; L.sort((a, b) => K.kap.indexOf(a.tur) * 3 + uz2(a.p, p) - K.kap.indexOf(b.tur) * 3 - uz2(b.p, p)); return O.r.sec(L.slice(0, 3)); }
/** Yeni arıza, yangın ya da kablo yiyen inek: ilk gören köpektir */
function sorunSec(O) { const s = O.s, G = O.hy.gosterdi, L = []; for (const k in s.sis) if (s.sis[k].bozuk) L.push([k, O.h.v.paneller[k]]); for (const k in s.mak) if (s.mak[k].bozuk) L.push([k, O.yer(k)]); for (const f of s.yangin) L.push(['yangin_' + f.id, f.p]); if (['panel_ac', 'ye'].includes(s.inek.hal)) L.push(['inek', s.inek.p]); for (const k of [...G]) if (!L.some(x => x[0] === k)) G.splice(G.indexOf(k), 1); return L.find(x => !G.includes(x[0])); }
const suruyor = (O, k) => (k === 'inek' ? ['panel_ac', 'ye', 'cek'].includes(O.s.inek.hal) : k.startsWith('yangin_') ? O.s.yangin.some(f => 'yangin_' + f.id === k) : !!(O.s.sis[k] ?? O.s.mak[k])?.bozuk);
export const havla = (O, n) => { kl(n, 'bark', true); gurul(O, n, K.gurultu, K.gurultuUzak); O.hy.gurultu.push([...n.p, 3.5]); de(O, 'havladi', n); };

/** Her adımda: fırlatılan eşya her şeyden ilginçtir */
export function gozle(O, n) {
  if (!serbest(n) || n.hal === 'getir' || n.hal === 'al' || n.getT > O.s.t) return;
  for (const e of O.s.esya) if (e.havada && e.atan && Math.hypot(...e.v) > 4 && uz2(e.p, n.p) < K.getirUzak) { const a = O.s.oy[e.atan - 1]; if (n.el) { const t = n.el.tur; birak(O, n); de(O, 'kopek_birakti', n, { k: t }); } if (belaVar(O, 'kopek')) belaBit(O, 'kopek'); O.hy.ozelBit(O, n); n.sahip = a.i; n.he = e.id; n.getT = O.s.t + 4; gec(n, 'getir', 'run'); de(O, 'kopek_getiriyor', n, { i: a.i }); return; }
}
export const HAL = {
  bos(O, n, dt) {
    const s = O.s.t > (n.gosT ?? 0) && sorunSec(O); if (s) { O.hy.gosterdi.push(s[0]); n.k = s[0]; n.hp = [...s[1]]; gec(n, 'goster_git', 'run'); return; }
    if (n.t > (n.sure ?? 0)) { n.t = 0; n.sure = O.r.ara(9, 20); n.ku = O.r.sans(.7) ? yakinOy(O, n.p)?.i ?? null : null; n.he2 = n.ku == null ? rastYer(O, n.p[2], 9) : null; n.dur = O.r.sec(['sit', 'idle', 'sleep', 'sit']); }
    const o = n.ku != null ? O.s.oy[n.ku] : null, h = o?.yer === 'ic' ? o.p : n.he2; n.bk = n.ku; if (!h) { kl(n, n.dur ?? 'sit'); return; } const u = uz2(h, n.p); n.git = n.git ? u > 1.7 : u > 3;
    if (o ? n.git : n.he2) { if (git(O, n, h, u > 6 ? K.kos : K.yuru, dt, o ? 1.6 : .4) && !o) n.he2 = null; } else kl(n, n.dur ?? 'sit');
  },
  goster_git(O, n, dt) { if (!suruyor(O, n.k) || n.t > 40) return bit(O, n); const x = n.hp[0], h = bosYer(O, [x - Math.sign(x) * 1.7, 0, n.hp[2] + (Math.abs(x) < 1 ? -2 : .9)]); if (git(O, n, h, K.kos, dt, .5)) { gec(n, 'goster', 'bark', true); n.son = -9; } },
  goster(O, n, dt) { don(n, n.hp, dt, 8); n.bk = yakinOy(O, n.p, 9)?.i ?? null; if (!suruyor(O, n.k) || n.t > K.goster) { n.gosT = O.s.t + 8; return bit(O, n); } if (n.t - n.son > K.havAra) { n.son = n.t; if (!n.asama++) de(O, 'kopek_gosteriyor', n, { k: n.k }); havla(O, n); } else if (n.t - n.son > 1.3) kl(n, 'point'); },
  kap_git(O, n, dt) { const e = O.esya(n.he); if (!e || e.el || e.kemer || n.t > 30) return bit(O, n); if (git(O, n, e.p, K.kos, dt, .6) || uz3(e.p, n.p) < .75) { kap(O, n, e); O.hy.sonKap = e.id; de(O, 'kopek_kapti', n, { k: e.tur }); suc(O, 'kopek', 'kopek_kapti', { k: e.tur }); n.he2 = null; gec(n, 'oyun', 'carry_run'); } },
  /** "Yakala beni": yaklaşınca kaçar, uzaklaşınca durup bekler */
  oyun(O, n, dt) {
    const o = yakinOy(O, n.p); n.bk = o?.i ?? null; if (n.t > K.oyun && o && !n.he2) { n.sahip = o.i; gec(n, 'al', 'carry_run'); return; } if (n.t > K.oyun + 12) { birak(O, n); return bit(O, n); }
    if (!n.he2 && (n.t < .1 || o && uz2(o.p, n.p) < 2.7)) n.he2 = o ? kacYer(O, n, o, 5, 10) : rastYer(O, n.p[2]); if (n.he2) { if (git(O, n, n.he2, K.kacis, dt, .5) || n.kapida > 3) { n.he2 = null; n.kapida = 0; de(O, 'kopek_bekliyor', n); } } else { if (o) don(n, o.p, dt); kl(n, 'idle'); }
  },
  /** Coşkun koşu: oyuncunun çevresinde fır döner, önüne geçene çarpar. Eşya atmak ya da sevmek durdurur. */
  deli(O, n, dt) {
    const o = O.s.oy[n.sahip]; n.bk = n.sahip; if (!o || o.yer !== 'ic' || n.t > K.deli) { de(O, 'kopek_duruldu', n); return bit(O, n); }
    if (!n.he2 || git(O, n, n.he2, K.kos * 1.25, dt, .5) || n.kapida > 1) { n.kapida = 0; const u = uz2(n.p, o.p) || 1, y = n.asama++ % 3 === 2 ? -1.6 : O.r.ara(1.5, 3); n.he2 = bosYer(O, [o.p[0] + (o.p[0] - n.p[0]) / u * y + O.r.ara(-.6, .6), 0, o.p[2] + (o.p[2] - n.p[2]) / u * y]); }
    if (n.asama % 4 === 3 && Math.floor(n.t) > n.son) { n.son = Math.floor(n.t) + 3; de(O, 'havladi', n); }
    for (const q of O.s.oy) if (q.yer === 'ic' && !(q.sersem > 0) && !(q.olu > 0) && q.p[1] < .5 && q.hiz > .5 && uz2(q.p, n.p) < .45 && !(n.carT > n.t)) { n.carT = n.t + 5; O.sersemlet(q, .9, 'carpti'); de(O, 'kopek_carpti', n, { i: q.i }); }
  },
  getir(O, n, dt) { const e = O.esya(n.he); if (!e || e.el || e.kemer || n.t > 14) return bit(O, n); if (git(O, n, e.p, K.kos * 1.15, dt, .45) || uz2(e.p, n.p) < .6) { if (e.p[1] > 1.1 && n.t < 9) return; kap(O, n, e); de(O, 'kopek_aldi', n, { k: e.tur }); gec(n, 'al', 'carry_run'); } },
  /** Sahibine götürür, ayağının dibine bırakır */
  al(O, n, dt) { const o = O.s.oy[n.sahip]; n.bk = n.sahip; if (!o || o.yer !== 'ic' || n.t > 25) { birak(O, n); return bit(O, n); } if (git(O, n, o.p, K.kos * .85, dt, 1.05)) { const k = n.el?.tur; birak(O, n, [0, .6, 0]); de(O, 'kopek_getirdi', n, { i: o.i, k }); gec(n, 'iste', 'beg'); n.sahip = o.i; n.getT = O.s.t + 1; } },
  iste(O, n, dt) { const o = O.s.oy[n.sahip]; n.bk = n.sahip; if (o) don(n, o.p, dt); kl(n, 'beg'); if (n.t > 4) bit(O, n); },
};
export const bit = (O, n) => { n.he = n.he2 = n.ku = null; gec(n, 'bos', 'sit'); n.sure = 2; belaBit(O, 'kopek'); };
export function aday(O, n, o, e, ek) {
  const p = [n.p[0], n.p[1] + .4, n.p[2]]; if (n.el && !e) ek('h_agiz_' + n.id, p, ['et_h_agiz', { k: n.el.tur }], K.geriAl, 'pull', () => { const k = n.el?.tur; eleVer(O, n, o); de(O, 'kopek_geri', n, { i: o.i, k }); if (belaVar(O, 'kopek')) belaBit(O, 'kopek'); n.sahip = o.i; gec(n, 'iste', 'beg'); }, { onem: .08, erisim: 2.1 });
  else if (!n.el && !e && ['bos', 'iste', 'goster', 'deli'].includes(n.hal)) ek('h_sev_' + n.id, p, ['et_h_sev'], 1.2, 'push_button', () => { de(O, 'kopek_sevildi', n, { i: o.i }); if (n.hal === 'goster') n.gosT = O.s.t + 10; if (belaVar(O, 'kopek')) belaBit(O, 'kopek'); n.sahip = o.i; gec(n, 'iste', 'beg'); }, { onem: -.14 });
}
export const sorun = (O, n, ek) => { if (n.el && n.hal === 'oyun') ek(n, 46, 'so_h_kopek', { k: n.el.tur }); };
