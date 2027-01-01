// İkili anlar: aynı seferdeki iki türün birlikte çıkardığı iş. Her çift için bir tane; aralıklarla, bela yokken.
import { D, de, kl, gec, git, atla, bosYer, rastYer, yakinOy, kurban, tur, bul, birak, ucur, serbest, inekSur, uz2, don, yemBul } from './ortak.js';
import { suc } from '../sistemler.js';
import { dagil } from './tavuk.js';
import { kacir } from './maymun.js';
import { havla } from './kopek.js';
const Z = D.ozel, bir = (O, t) => tur(O, t)[0], bos = n => serbest(n) && ['bos', 'suru', 'iste'].includes(n.hal) && !n.el;
const son = (O, ...L) => { for (const n of L) if (n && !n.tas) { n.bin = null; if (n.p[1] > .06 && !['uc', 'ucus'].includes(n.hal)) atla(O, n, bosYer(O, n.p), .45); if (n.hal === 'ozel') gec(n, n.tur === 'tavuk' ? 'suru' : 'bos', 'idle'); } O.hy.ozel = null; };
const oz = (n, klip) => gec(n, 'ozel', klip, true), dus = (O, a) => { a.bin = null; a.atla = null; ucur(O, a, [0, 2, 0]); de(O, 'ozel_jokey_dustu', a); };
function tasit(t, n) { t.tas = 'h' + n.id; n.el = { id: t.id, tur: 'tavuk', dolu: false }; gec(t, 'kucakta', 'held'); }

export const OZEL = {
  // Köpek kediyi kovalar; kedi yükseğe çıkıp tıslar, köpek altta havlar.
  'kedi+kopek': { ad: 'kovalamaca', uygun: O => bos(bir(O, 'kedi')) && bos(bir(O, 'kopek')), bas(O, z) { const k = bir(O, 'kedi'), d = bir(O, 'kopek'); oz(k, 'hiss'); oz(d, 'bark'); havla(O, d); z.n = 0; de(O, 'ozel_kovalamaca', k); },
    adim(O, z, dt) { const k = bir(O, 'kedi'), d = bir(O, 'kopek'); if (k.hal !== 'ozel' || d.hal !== 'ozel' || z.t > Z.kovalaSure + 12) return son(O, k, d);
      if (z.t > 1 && !k.atla && k.p[1] < .06) { if (z.t < Z.kovalaSure) { z.h ??= rastYer(O, k.p[2], 10); if (git(O, k, z.h, D.kedi.kos, dt, .5)) z.h = null; } else { z.te ??= D.tepe.filter(t => !t.asil).sort((a, b) => uz2(a.p, k.p) - uz2(b.p, k.p))[0]; if (git(O, k, bosYer(O, z.te.p), D.kedi.kos, dt, .4)) atla(O, k, z.te.p, .45, 'run'); } } else if (k.p[1] > .06 && !k.atla) { don(k, d.p, dt); kl(k, 'hiss'); }
      if (z.t > 1.2) { if (uz2(d.p, k.p) > 1.3) git(O, d, bosYer(O, k.p), D.kopek.kos * .9, dt, .5); else don(d, k.p, dt); if (k.p[1] > .5 && Math.floor(z.t / 2) > z.n) { z.n = Math.floor(z.t / 2); havla(O, d); } } } },
  // Kedi sürüye pusu kurar, üstlerine atlar.
  'kedi+tavuk': { ad: 'pusu', uygun: O => bos(bir(O, 'kedi')) && tur(O, 'tavuk').filter(bos).length > 2 && !O.hy.suru.kork, bas(O) { oz(bir(O, 'kedi'), 'walk'); de(O, 'ozel_pusu', bir(O, 'kedi')); },
    adim(O, z, dt) { const k = bir(O, 'kedi'), m = O.hy.suru.m; if (k.hal !== 'ozel' || z.t > 30) return son(O, k); if (!z.v) { if (git(O, k, bosYer(O, m), uz2(k.p, m) > 4 ? 1.6 : .5, dt, 1.7)) { z.v = z.t; kl(k, 'loaf'); } } else if (z.t - z.v > 1.2) { if (!z.a) { z.a = 1; atla(O, k, bosYer(O, m), .45, 'run'); dagil(O, m, 9, 'kedi'); O.hy.suru.kork = 9; } else if (!k.atla) { kl(k, 'sit'); if (z.t - z.v > 4) son(O, k); } } } },
  // Köpek bir tavuğu ağzında getirip gururla ayağına bırakır.
  'kopek+tavuk': { ad: 'hediye', uygun: O => bos(bir(O, 'kopek')) && tur(O, 'tavuk').some(bos) && kurban(O, bir(O, 'kopek').p, o => !o.el && !o.tasi), bas(O, z) { const d = bir(O, 'kopek'), t = tur(O, 'tavuk').filter(bos).sort((a, b) => uz2(a.p, d.p) - uz2(b.p, d.p))[0]; oz(d, 'run'); z.id = t.id; z.i = kurban(O, d.p, o => !o.el && !o.tasi).i; },
    adim(O, z, dt) { const d = bir(O, 'kopek'), t = bul(O, z.id), o = O.s.oy[z.i]; if (d.hal !== 'ozel' || z.t > 35 || o.yer !== 'ic') { if (d.el) birak(O, d); return son(O, d); }
      if (!d.el) { if (!serbest(t) || z.al) return son(O, d); if (git(O, d, t.p, D.kopek.kos, dt, .5)) { z.al = 1; tasit(t, d); de(O, 'ozel_hediye', d, { i: z.i }); dagil(O, d.p, 5, 'kopek'); } } else if (git(O, d, o.p, D.kopek.kos * .8, dt, 1)) { birak(O, d, [Math.sin(d.yaw) * .8, 1.6, Math.cos(d.yaw) * .8]); gec(d, 'iste', 'beg'); d.sahip = o.i; de(O, 'ozel_hediye_verdi', d, { i: o.i }); O.hy.ozel = null; } } },
  // Maymun tavuğu rehin alır, yüksekte sallar; elma ister.
  'maymun+tavuk': { ad: 'rehine', uygun: O => bos(bir(O, 'maymun')) && !bir(O, 'maymun').tok && tur(O, 'tavuk').some(bos), bas(O, z) { const a = bir(O, 'maymun'); oz(a, 'run'); z.id = tur(O, 'tavuk').filter(bos).sort((x, y) => uz2(x.p, a.p) - uz2(y.p, a.p))[0].id; },
    adim(O, z, dt) { const a = bir(O, 'maymun'), t = bul(O, z.id); if (a.hal !== 'ozel' || z.t > 25 || !serbest(t)) return son(O, a); if (git(O, a, t.p, D.maymun.kos, dt, .45)) { tasit(t, a); a.kacis = 0; kacir(O, a, yakinOy(O, a.p)); de(O, 'ozel_rehine', a); suc(O, 'maymun', 'maymun_tavuk'); dagil(O, a.p, 5, 'maymun'); O.hy.ozel = null; } } },
  // Maymun kedinin kuyruğunu çeker; bu kez o kovalanır, tırmalanır.
  'kedi+maymun': { ad: 'kuyruk', uygun: O => bos(bir(O, 'kedi')) && bos(bir(O, 'maymun')), bas(O, z) { oz(bir(O, 'maymun'), 'sneak'); z.a = 0; },
    adim(O, z, dt) { const a = bir(O, 'maymun'), k = bir(O, 'kedi'); if (a.hal !== 'ozel' || z.t > 45 || !serbest(k) && !k.atla || z.a && k.hal !== 'ozel') return son(O, a, k);
      if (!z.a) { const u = uz2(a.p, k.p); if (git(O, a, k.p, u > 4 ? 2.4 : 1, dt, .55, u > 4 ? undefined : 'sneak')) { z.a = 1; z.b = z.t; kl(a, 'steal', true); oz(k, 'sit'); de(O, 'ozel_kuyruk', a); } } else if (z.a === 1) { don(a, k.p, dt, 12); if (z.t - z.b > .9) { z.a = 2; kl(k, 'hiss', true); de(O, 'kedi_tisliyor', k); } } else if (z.a === 2) { don(k, a.p, dt, 12); if (z.t - z.b > 2) { z.a = 3; z.h = rastYer(O, a.p[2], 9); } }
      else if (z.a === 3) { git(O, k, a.p, D.kedi.kos * .97, dt, .4); if (git(O, a, z.h, D.maymun.kos, dt, .4)) z.h = rastYer(O, a.p[2], 9); if (uz2(a.p, k.p) < .7 && z.t - z.b > 5 || z.t - z.b > 14) { z.a = 4; z.b = z.t; kl(k, 'scratch'); kl(a, 'panic'); de(O, 'kedi_tirmaladi', k); } } else if (z.t - z.b > 1.6) { son(O, a, k); gec(a, 'urk', 'panic'); } } },
  // Maymun köpeğe biner; önüne çıkanı devirirler. Eşya at: köpek ona koşar, maymun düşer.
  'kopek+maymun': { ad: 'jokey', uygun: O => bos(bir(O, 'kopek')) && bos(bir(O, 'maymun')), bas(O, z) { oz(bir(O, 'maymun'), 'sneak'); z.a = 0; },
    adim(O, z, dt) { const a = bir(O, 'maymun'), d = bir(O, 'kopek'); if (a.hal !== 'ozel' || z.t > 60 || !serbest(d) || z.a && d.hal !== 'ozel') { const v = a.bin; if (v) dus(O, a); return son(O, a, d); }
      if (!z.a) { if (git(O, a, d.p, 1.8, dt, .7)) { z.a = 1; z.b = z.t; oz(d, 'run'); a.bin = d.id; kl(a, 'taunt'); de(O, 'ozel_jokey', a); havla(O, d); } } else { z.h ??= rastYer(O, d.p[2], 14); if (z.t - z.b > .8 && git(O, d, z.h, D.kopek.kos, dt, .5)) z.h = null; if (z.t - z.b > 1) for (const o of O.s.oy) if (o.yer === 'ic' && !(o.sersem > 0) && !(o.olu > 0) && o.p[1] < .5 && uz2(o.p, d.p) < .6 && !(O.hy.carp?.[o.i] > O.s.t)) { (O.hy.carp ??= {})[o.i] = O.s.t + 9; O.sersemlet(o, 1, 'carpti'); de(O, 'ozel_jokey_carpti', a, { i: o.i }); } if (z.t - z.b > Z.binSure) { dus(O, a); son(O, d); } } } },
  // Maymun ahırı açar, ineğe biner.
  'inek+maymun': { ad: 'rodeo', uygun: O => bos(bir(O, 'maymun')) && ['ahir', 'saskin', 'gezin'].includes(O.s.inek.hal) && !(O.s.yemlik > 0), bas(O, z) { oz(bir(O, 'maymun'), 'walk'); z.a = 0; de(O, 'ozel_rodeo_geliyor', bir(O, 'maymun')); },
    adim(O, z, dt) { const a = bir(O, 'maymun'), n = O.s.inek, I = O.h.v.istasyonlar.ahir_kapi; if (a.hal !== 'ozel' || z.t > 80) { if (a.bin) dus(O, a); return son(O, a); }
      if (!z.a) { if (O.s.kapi.ahir || n.hal !== 'ahir') { z.a = 2; return; } if (git(O, a, I.dur, D.maymun.basHiz, dt, .3)) { z.a = 1; z.b = z.t; kl(a, 'press_button', true); a.h = .4; } } else if (z.a === 1) { don(a, I.p, dt, 10); if (z.t - z.b > 1.36) { z.a = 2; O.kapiAhir(true, 'maymun'); n.aclik = Math.max(n.aclik, 72); de(O, 'ozel_rodeo_kapi', a); suc(O, 'maymun', 'maymun_kapi'); } }
      else if (z.a === 2) { if (n.hal === 'ahir') { if (z.t - (z.b ?? 0) > 2.2) kl(a, 'taunt'); if (z.t > 45) son(O, a); return; } if (['ye', 'cek', 'panel_ac', 'uc'].includes(n.hal)) return son(O, a); if (git(O, a, n.p, D.maymun.kos, dt, .9)) { z.a = 3; z.b = z.t; a.bin = 'inek'; kl(a, 'taunt'); de(O, 'ozel_rodeo', a); } }
      else { z.h ??= rastYer(O, n.p[2], 14); if (!['gezin', 'saskin', 'takip'].includes(n.hal) || z.t - z.b > Z.binSure) { dus(O, a); O.hy.ozel = null; } else if (inekSur(O, z.h, 2.2, dt)) z.h = null; } } },
  // Köpek kaçak ineği güder: çoğu zaman ahıra, bazen tam tersine.
  'inek+kopek': { ad: 'coban', uygun: O => bos(bir(O, 'kopek')) && ['gezin', 'saskin'].includes(O.s.inek.hal), bas(O, z) { const d = bir(O, 'kopek'); oz(d, 'bark'); havla(O, d); z.n = 0; z.dogru = O.s.kapi.ahir && O.r.sans(.65); z.h = z.dogru ? O.h.v.ahirBolme.yer : bosYer(O, [0, 0, O.s.inek.p[2] > 10 ? -24 : 40]); de(O, 'ozel_coban', d); },
    adim(O, z, dt) { const d = bir(O, 'kopek'), n = O.s.inek; if (d.hal !== 'ozel' || z.t > 32 || !['gezin', 'saskin', 'takip'].includes(n.hal)) return son(O, d); inekSur(O, z.h, 1.7, dt, .6); if (z.dogru && O.h.bolmede(n.p, -.5)) { n.hal = 'ahir'; n.t = 0; n.yol = null; n.aclik = Math.min(n.aclik, 58); de(O, 'ozel_coban_oldu', d); return son(O, d); } const y = Math.atan2(z.h[0] - n.p[0], z.h[2] - n.p[2]); if (z.t - z.n > 2.6) { z.n = z.t; havla(O, d); } else if (z.t - z.n > 1.1) git(O, d, bosYer(O, [n.p[0] - Math.sin(y) * 1.9, 0, n.p[2] - Math.cos(y) * 1.9]), 2.2, dt, .5); } },
  // Kedi ineğin sırtında uyur; inek sakinleşir, acıkmaz.
  'inek+kedi': { ad: 'yatak', uygun: O => bos(bir(O, 'kedi')) && ['ahir', 'saskin', 'gezin'].includes(O.s.inek.hal), bas(O, z) { oz(bir(O, 'kedi'), 'walk'); z.a = 0; },
    adim(O, z, dt) { const k = bir(O, 'kedi'), n = O.s.inek; if (k.hal !== 'ozel' || z.t > 85 || n.hal === 'uc' || n.hal === 'cek') return son(O, k); if (!z.a) { if (git(O, k, n.p, 1.2, dt, 1.2)) { z.a = 1; z.b = z.t; k.bin = 'inek'; de(O, 'ozel_yatak', k); } } else { kl(k, 'loaf'); n.aclik = Math.max(0, n.aclik - O.d.inek.aclikHiz * 1.4 * dt); if (z.t - z.b > Z.sut) son(O, k); } } },
  // Tavuklar ineğin yemini bitirir.
  'inek+tavuk': { ad: 'yem_hirsizi', uygun: O => O.s.yemlik > .1 && tur(O, 'tavuk').some(bos) && !O.hy.suru.kork, bas(O) { const S = O.hy.suru; S.h = [3.4, 0, 15.4]; S.t = 40; S.kos = 1; },
    adim(O, z, dt) { const y = [3.7, 0, 15.2], k = tur(O, 'tavuk').filter(n => bos(n) && uz2(n.p, y) < 2).length; if (z.t > 40 || O.hy.suru.kork || O.s.yemlik <= 0) { O.hy.suru.t = 0; O.hy.ozel = null; return; } if (k > 1) { if (!z.a) { z.a = 1; de(O, 'ozel_yem', tur(O, 'tavuk')[0], { p: y }); suc(O, 'tavuk', 'tavuk_yem'); } O.s.yemlik = Math.max(0, O.s.yemlik - dt * k / 45); } } },
};
export const anahtar = O => [...O.hy.turler].sort().join('+');
export function ozelBas(O) { const t = OZEL[anahtar(O)]; if (!t || O.hy.ozel || !t.uygun(O)) return false; O.hy.ozel = { ad: t.ad, t: 0 }; O.hy.say.push({ tur: anahtar(O), ne: 'ozel_' + t.ad, t: O.s.t }); t.bas(O, O.hy.ozel); return true; }
export function ozelAdim(O, dt) {
  const y = O.hy, t = OZEL[anahtar(O)]; if (!t) return; if (y.ozel) { y.ozel.t += dt; t.adim(O, y.ozel, dt); return; }
  if (!O.s.sabit) return; if ((y.ozelT -= dt * (O.s.baski >= D.bela.baskiSinir ? .4 : 1)) > 0 || y.aktif || y.bosluk > 0 || !yakinOy(O, [0, 0, 0])) return; if (ozelBas(O)) y.ozelT = O.r.ara(...D.bela.ozelAra);
}
/** Köpek atılan eşyaya kapıldı: ikili an dağılır */
export function ozelBit(O, n) { if (!O.hy.ozel || n.hal !== 'ozel') return; for (const x of O.hy.L) if (x.hal === 'ozel' && x.bin) dus(O, x); son(O, ...O.hy.L.filter(x => x.hal === 'ozel')); }
/** Ahırdan çıkmış inek, yere atılmış samanı kaçırmaz (tavuk yemi de olsa) */
export function inekYem(O, dt) { const n = O.s.inek; if (!['gezin', 'saskin', 'takip'].includes(n.hal) || O.hy.ozel) return; const e = yemBul(O, n.p, 7, ['saman']); if (!e) { O.hy.inekYe = 0; return; } if (inekSur(O, [e.p[0], 0, e.p[2]], O.d.inek.yuru * 1.2, dt, 1.3)) { if ((O.hy.inekYe = (O.hy.inekYe ?? 0) + dt) > 3) { O.hy.inekYe = 0; O.esyaSil(e); n.aclik = Math.max(0, n.aclik - O.d.inek.elDoyur); O.de('inek_elden_yedi', { p: [...n.p] }); } } }
