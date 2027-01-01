// Hayvanlar uzayda: inek çiğner ve tekme atar, tavuklar çırpınır, maymun ip çözer, kedi vizöre yapışır, köpek pedal çevirir.
import { art, bir, boy, cik, kis, orta, uz, yuvar } from './vek.js';
import { disla } from './cisim.js';
import { V, ayni, coz, disarida, ganHiz, ganSal, ganYer, hayvanlar, tutan, iplerNe } from './durum.js';
import { ipYolu } from './ip.js';

const R = { inek: .85, kopek: .4, maymun: .35, tavuk: .22, kedi: .25 };
export function hayvanKurDis(O, h) { h.v ??= [0, 0, 0]; h.yaw ??= O.r.ara(-3, 3); h.hal ??= 'suz'; h.t ??= 0; h.uzT ??= .01; h.sesT = O.r.ara(...V(O).inek.moo); if (h.tur === 'inek') O.de('eva_inek', { ne: 'cikti', p: [...h.p] }); }
export function hayvanDisAdim(O, dt) {
  const E = O.s.eva, D = V(O), P = disarida(O), g0 = O.h.v.dis.giris;
  for (const h of [...hayvanlar(O)]) {
    if (h.tur === 'tavuk') { if (h.qq) h.p = h.qq; }
    if (h.sesT == null) hayvanKurDis(O, h); h.t += dt; if (h.tekT > 0) h.tekT = Math.max(0, h.tekT - dt); const tu = tutan(O, { t: 'hay', id: h.id }), ip = iplerNe(O, { t: 'hay', id: h.id }), bin = O.s.oy.find(o => o.bin === h.id && o.yer === 'dis'), bagli = tu.length || ip.length || bin; if (!bagli && uz(h.p, g0) > 12) h.uzT = (h.uzT ?? 0) + dt;
    const iv = O._evaIvme?.(h.p); if (iv) for (let i = 0; i < 3; i++) h.v[i] += iv[i] * dt; let hed = null, guc = .3;
    switch (h.tur) {
      case 'inek': {
        if ((h.sesT -= dt) <= 0) { h.sesT = O.r.ara(...D.inek.moo); O.de('eva_inek', { ne: 'moo', p: [...h.p] }); }
        if (bin) { h.hal = 'bin'; if (h.sur) { for (let i = 0; i < 3; i++) h.v[i] += h.sur[i] * 1.9 * dt; h.yaw = don(h.yaw, Math.atan2(h.sur[0], h.sur[2]), dt * 1.8); if ((h.gazT = (h.gazT ?? 0) - dt) <= 0) { h.gazT = .55; O.de('eva_inek', { ne: 'gaz', p: art(h.p, [Math.sin(h.yaw), 0, Math.cos(h.yaw)], -1.1) }); } } h.v = h.v.map(x => x * Math.exp(-dt * .25)); break; }
        if (h.hal === 'bin') h.hal = 'suz';
        if (h.hal === 'ye') { const x = h.ye.ip ? E.ip.find(q => q.id === h.ye.ip) : null; if (h.ye.ip && !x || tu.length) { h.hal = 'suz'; h.t = 0; h.ye = null; break; } h.v = h.v.map(v => v * Math.exp(-dt * 2)); if (h.t > D.inek.ye) { if (x) { x.kopN = 'yedi'; O.mesaj('eva_inek_ip_yedi'); } else { O.s.govde -= 2; O.mesaj('eva_inek_panel_yedi'); } O.de('eva_inek', { ne: 'yedi', p: [...h.p] }); h.hal = 'suz'; h.t = -12; h.ye = null; } break; }
        if (!tu.length && h.t > 5) { // burnunun dibindeki ip ya da güneş paneli: yemek
          const b = burun(h); let en = null, eu = D.inek.koku; for (const x of E.ip) { const z = O._evaZ?.get(x.id); if (!z || x.tur === 'hortum') continue; for (let i = 3; i < z.p.length - 3; i += 2) { const u = uz(z.p[i], b); if (u < eu) { eu = u; en = { ip: x.id, p: z.p[i] }; } } } if (!en && uz(D.inek.panel, h.p) < D.inek.koku + 4) en = { p: D.inek.panel }; if (en) { hed = en.p; guc = .55; if (eu < .8 || uz(hed, b) < .9) { h.hal = 'ye'; h.t = 0; h.ye = { ip: en.ip ?? 0 }; O.de('eva_inek', { ne: 'yiyor', p: [...h.p] }); O.mesaj(en.ip ? 'eva_inek_ip' : 'eva_inek_panel'); } } }
        if (!bagli && uz(h.p, g0) > D.inek.uzak) { const g = bir(cik(g0, h.p)); for (let i = 0; i < 3; i++) h.v[i] += g[i] * .5 * dt; } break; // inek kaybolmaz, geniş bir turla geri gelir
      }
      case 'tavuk': if (!bagli && (h.cT = (h.cT ?? 1) - dt) <= 0) { h.cT = O.r.ara(...D.hayvan.cirp); const d = bir([O.r.ara(-1, 1), O.r.ara(-.8, 1), O.r.ara(-1, 1)]), g = uz(h.p, g0) > 22 ? bir(cik(g0, h.p)) : [0, 0, 0]; h.v = h.v.map((x, i) => x * .55 + d[i] * .9 + g[i] * .8); if (O.r.sans(.18)) O.de('eva_hayvan', { tur: 'tavuk', ne: 'gidak', p: [...h.p] }); } break;
      case 'maymun': { // ip gördü mü tırmanır, düğümle oynar
        if (tu.length) { h.hal = 'suz'; h.ipT = 0; break; } const x = E.ip.find(x => x.tur !== 'hortum' && O._evaZ?.has(x.id)); if (!x) break; const z = O._evaZ.get(x.id).p, i = Math.min(z.length - 2, 1 + Math.floor((h.ipT = (h.ipT ?? 0) + dt * .9))); hed = z[i]; guc = 2.4; if (uz(h.p, hed) < .7) h.hal = 'ip'; if (i >= z.length - 2 && h.hal === 'ip') { h.ipT = 0; h.hal = 'suz'; x.kopN = 'maymun'; O.de('eva_hayvan', { tur: 'maymun', ne: 'cozdu', p: [...h.p] }); O.mesaj('eva_maymun_ip'); } break;
      }
      case 'kedi': { if (h.yuz != null) { const o = O.s.oy[h.yuz]; if (!o || o.yer !== 'dis' || o.olu > 0 || h.t > 9 || o.sersem > 0) { h.yuz = null; h.t = -14; if (o) h.v = o.v.map(x => x + O.r.ara(-.8, .8)); } else { h.p = art(orta(o), [Math.sin(o.yaw + Math.PI) * .68, .2, Math.cos(o.yaw + Math.PI) * .68]); h.v = [...o.v]; h.yaw = o.yaw; continue; } } if (tu.length || h.t < 4) break; const o = [...P].sort((a, b) => uz(a.p, h.p) - uz(b.p, h.p))[0]; if (!o || uz(o.p, h.p) > 12) break; hed = art(orta(o), [0, .4, 0]); guc = .9; if (uz(hed, h.p) < .8 && boy(cik(o.v, h.v)) < 2.2 && !hayvanlar(O).some(k => k.yuz === o.i)) { h.yuz = o.i; h.t = 0; O.de('eva_hayvan', { tur: 'kedi', ne: 'yapisti', i: o.i, p: [...h.p] }); O.mesaj('eva_kedi_vizor', { i: o.i }); } break; }
      case 'kopek': { let n = null, eu = 14; for (const x of E.gan) if (x.c == null && !(x.kpT > E.t)) { const u = uz(ganYer(O, x), h.p); if (u < eu) { eu = u; n = x; } } const o = [...P].sort((a, b) => uz(a.p, h.p) - uz(b.p, h.p))[0]; if (n) { hed = ganYer(O, n); guc = D.hayvan.kopek; if (eu < .9 && o) { const d = bir(cik(orta(o), hed)); ganSal(O, n, hed, d.map(x => x * 1.3)); n.kpT = E.t + 6; O.de('eva_hayvan', { tur: 'kopek', ne: 'getirdi', p: [...h.p] }); } } else if (o && uz(o.p, h.p) > 2.2) { hed = orta(o); guc = .7; } break; }
    }
    if (hed) { const d = cik(hed, h.p), u = boy(d) || 1, is = Math.min(2.2, u) * guc; for (let i = 0; i < 3; i++) h.v[i] += (d[i] / u * is - h.v[i]) * Math.min(1, dt * 1.2); h.yaw = don(h.yaw, Math.atan2(d[0], d[2]), dt * 1.6); } else if (!bin && !tu.length) h.yaw += dt * (h.tur === 'inek' ? .13 : .5) * (h.id.length % 2 ? 1 : -1);
    const s = boy(h.v); if (s > 7) h.v = h.v.map(x => x * 7 / s); for (let i = 0; i < 3; i++) h.p[i] += h.v[i] * dt; const [c] = disla(O, h.p, h.v, R[h.tur] ?? .3, .45); if (c > 1.6) O.de('eva_hayvan', { tur: h.tur, ne: 'carpti', hiz: c, p: [...h.p] }); h.yaw = ((h.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    if (!isFinite(h.p[0] + h.p[1] + h.p[2] + h.v[0])) { h.p = art(g0, [5, 0, 0]); h.v = [0, 0, 0]; }
    if (h.tur === 'tavuk') { h.qq = h.p; if ((h.yT = (h.yT ?? 0) - dt) <= 0) { h.yT = .2; h.yp = yuvar(h.p, 50); } }
    for (const o of P) { if (o.bin === h.id) continue; const d = cik(orta(o), h.p), u = boy(d), m = (R[h.tur] ?? .3) + .42; if (u < m && u > .01) { const a = h.tur === 'inek' ? .8 : .2; for (let i = 0; i < 3; i++) { o.p[i] += d[i] / u * (m - u) * a; h.p[i] -= d[i] / u * (m - u) * (1 - a); } } }
    if (h.tur === 'tavuk' && h.yp && !tu.length) h.p = h.yp;
  }
}
export const burun = h => art(h.p, [Math.sin(h.yaw) * 1.15, .3, Math.cos(h.yaw) * 1.15]);
const don = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * Math.min(1, k); };
void [ayni, coz, ganHiz, kis, yuvar, ipYolu];
