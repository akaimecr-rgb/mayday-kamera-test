// Hayvanların ortak araçları. Asıl durum O.hy.L (yalnız ev sahibinde, düz JSON); s.hayvan bunun seyrek ve yuvarlanmış kopyasıdır (ağ, görüntü).
import { it, kis, uz2, uz3 } from '../geo.js';
import { yuru, don } from '../yuru.js';
import { yercekimsiz } from '../sistemler.js';
import { D } from './veri.js';
export { D, it, kis, uz2, uz3, don, yercekimsiz };

export const de = (O, ne, n, x = {}) => O.de('hayvan', { ne, id: n?.id, tur: n?.tur, p: n ? [...n.p] : undefined, ...x, i: x.i ?? null });
export const kl = (n, k, bastan) => { if (n.klip !== k || bastan) { n.klip = k; n.kNo = (n.kNo + 1) % 100; } };
export const gec = (n, hal, klip, bastan) => { n.hal = hal; n.t = 0; n.yol = null; n.yolT = 0; n.kapida = 0; n.asama = 0; n.bk = null; if (klip) kl(n, klip, bastan); };
export const tur = (O, t) => O.hy.L.filter(n => n.tur === t);
export const bul = (O, id) => O.hy.L.find(n => n.id === id);
/** Şu an yerde ve kendi başına mı (taşınmıyor, sıkışmamış, uçmuyor) */
export const serbest = n => n && !n.tas && !n.bin && !n.atla && !['uc', 'ucus', 'sikis'].includes(n.hal);

// ---- oyuncular ----
export const oyuncular = O => O.s.oy.filter(o => o.yer === 'ic' && !(o.olu > 0) && o.koltuk == null && o.kapsul == null);
export function yakinOy(O, p, uzak = 1e9, uygun) { let en = null, eu = uzak; for (const o of oyuncular(O)) { const u = uz2(o.p, p); if (u < eu && Math.abs(o.p[1] - p[1]) < 2.4 && (!uygun || uygun(o))) { eu = u; en = o; } } return en; }
/** Bela kime gitsin: yakındaki, işi olan, son zamanda az uğraşılmış oyuncu. */
export function kurban(O, p, uygun) { let en = null, ep = 1e9; for (const o of oyuncular(O)) { if (uygun && !uygun(o)) continue; const x = (O.hy.yuk[o.i] ?? 0) * 14 + uz2(o.p, p) * .3 - (o.kul ? 5 : 0) - (o.el ? 2 : 0); if (x < ep) { ep = x; en = o; } } return en; }
export const yukle = (O, o, k = 1) => { if (o) O.hy.yuk[o.i] = (O.hy.yuk[o.i] ?? 0) + k; };
/** Oyuncu buna bakıyor mu */
export function bakiyor(o, p, uzak = 5) { const dx = p[0] - o.p[0], dz = p[2] - o.p[2], u = Math.hypot(dx, dz) || 1; return u < uzak && (-Math.sin(o.yaw) * dx - Math.cos(o.yaw) * dz) / u > .86; }

// ---- hareket ----
export function bosYer(O, p) { const g = O.h.izInsan, [i, j] = g.bosYakin(...g.hucre(p)); return [g.x0 + i * .25, 0, g.z0 + j * .25]; }
export const kapali = (O, z0, z1) => O.h.kapilar.find(k => (O.s.kapi[k.id] ?? 1) < .5 && (z0 - k.z) * (z1 - k.z) <= 0);
export function atla(O, n, b, T = .7, klip) { n.atla = { a: [...n.p], b: [...b], t: 0, T, y: Math.max(.35, (b[1] - n.p[1]) * .3 + .25) }; if (uz2(n.p, b) > .05) n.yaw = Math.atan2(b[0] - n.p[0], b[2] - n.p[2]); if (klip) kl(n, klip); }
/** Hedefe yürür/koşar. true: vardı. Klip hıza ve ağızdaki/eldeki eşyaya göre seçilir. */
export function git(O, n, h, hiz, dt, dur = .3, klip) {
  if (n.p[1] > .06) { atla(O, n, bosYer(O, n.p), .45, KOS(n)); return false; }
  const z = n.p[2]; if (yuru(O, n, h, hiz, dt, O.h.izInsan, dur)) { if (n.klip !== 'idle' && /walk|run|sneak/.test(n.klip)) kl(n, 'idle'); return true; }
  const k = kapali(O, z, n.p[2] + Math.sign(n.p[2] - z) * .3); if (k && n.p[2] !== z) { n.p[2] = z; n.hiz = 0; n.kapida = (n.kapida ?? 0) + dt; if (n.tur !== 'tavuk') O.s.kapi[k.id] = Math.min(1, (O.s.kapi[k.id] ?? 0) + dt * 3.4); }
  if (n.hiz > .02) kl(n, klip ?? (hiz > HIZLI[n.tur] ? KOS(n) : n.el && (n.tur === 'maymun' || n.tur === 'kopek') ? KOS(n) : 'walk')); else if (/walk|run|sneak/.test(n.klip)) kl(n, 'idle'); return false;
}
const HIZLI = { tavuk: .9, maymun: 1.2, kedi: 1.3, kopek: 1.7 }, KOS = n => (n.el ? { maymun: 'run_carry', kopek: 'carry_run' }[n.tur] : null) ?? 'run';
/** Odalar arasında rastgele yürünebilir nokta; ort çevresinde en çok uzak metre (z boyunca). */
export function rastYer(O, ort, uzak = 9) { const r = O.r; for (let i = 0; i < 9; i++) { const p = bosYer(O, [r.ara(-3.2, 3.2), 0, kis(ort + r.ara(-uzak, uzak), -26, 45)]); if (!O.h.bolmede(p, .3) && !kapali(O, ort, p[2])) return p; } return bosYer(O, [0, 0, kis(ort, -26, 45)]); }
/** Kaçış: oyuncudan uzaklaştıran nokta */
export function kacYer(O, n, o, az = 5, cok = 11) { let en = null, ep = -1e9; for (let i = 0; i < 8; i++) { const p = rastYer(O, n.p[2], cok), u = uz2(p, o.p), x = u - Math.max(0, az - uz2(p, n.p)) * 2 - ((p[2] - n.p[2]) * (o.p[2] - n.p[2]) > 0 ? 6 : 0); if (x > ep) { ep = x; en = p; } } return en; }

// ---- eşya: hayvanın ağzındaki/elindeki şey s.esya'dan çıkar, n.el olur; bırakınca aynı kimlikle döner ----
export function kap(O, n, e) { if (e.el) { const o = O.s.oy[e.el - 1]; o.el = null; o.kul = null; } if (e.kemer) O.s.oy[e.kemer - 1].kemer = null; n.el = { id: e.id, tur: e.tur, dolu: !!e.dolu, ...(e.tur === 'tablet' ? { pil: e.pil, kir: !!e.kir } : {}) }; O.esyaSil(e); return n.el; }
export function birak(O, n, v = [0, 1, 0], p) {
  const e = n.el; if (!e) return null; n.el = null; p ??= [n.p[0] + Math.sin(n.yaw) * .35, n.p[1] + .35, n.p[2] + Math.cos(n.yaw) * .35];
  if (e.tur === 'tavuk') { const t = bul(O, e.id); if (t) { t.tas = null; t.p = [...p]; ucur(O, t, v); } return t; }
  return O.esyaEkle({ id: e.id, tur: e.tur, dolu: e.dolu, ...(e.tur === 'tablet' ? { pil: e.pil, kir: e.kir } : {}), p: [...p], v: [...v], havada: true, atan: null });
}
/** Eşyayı (ya da tavuğu) oyuncunun eline verir. */
export function eleVer(O, n, o) { const e = n.el; if (!e) return; if (o.el || o.tasi) { birak(O, n, [0, 1, 0], [o.p[0], o.p[1] + .8, o.p[2]]); return; } n.el = null; if (e.tur === 'tavuk') { const t = bul(O, e.id); if (t) kucakla(O, t, o); return; } if (e.tur === 'tablet' && !o.tablet) { o.tablet = { pil: e.pil ?? 60, kir: !!e.kir }; O.de('tablet_alindi', { i: o.i }); return; } const q = O.esyaEkle({ id: e.id, tur: e.tur, dolu: e.dolu, p: [...o.p] }); q.el = o.i + 1; o.el = q.id; O.de('aldi', { i: o.i, id: q.id, tur: q.tur }); }
export function yemBul(O, p, uzak, turler) { let en = null, eu = uzak; for (const e of O.s.esya) if (turler.includes(e.tur) && !e.el && !e.kemer) { const u = uz2(e.p, p); if (u < eu) { eu = u; en = e; } } return en; }

// ---- kucak ve uçuş ----
export function kucakla(O, n, o) { if (n.el) birak(O, n); n.tas = o.i + 1; n.bin = null; n.atla = null; o.tasi = n.id; o.kul = null; gec(n, 'kucakta', 'held'); de(O, 'kucakta', n, { i: o.i }); }
export function kucaktan(O, n, v) { const o = O.s.oy[n.tas - 1]; n.tas = null; if (o) o.tasi = null; const y = o?.govde ?? n.yaw, p = o ? [o.p[0] + Math.sin(y) * .45, o.p[1] + .62, o.p[2] + Math.cos(y) * .45] : n.p; n.p = [...p]; n.yaw = y; it(n.p, .15, O.h.kutular, false, n.p[1], n.p[1] + .3); ucur(O, n, v ?? [Math.sin(y) * .6, .6, Math.cos(y) * .6]); return o; }
/** Havada serbest: yere değince 'kondu' işlenir. */
export function ucur(O, n, v) { n.v = [...v]; n.atla = null; n.bin = null; gec(n, yercekimsiz(O) ? 'uc' : 'ucus', yercekimsiz(O) ? 'float' : n.tur === 'tavuk' ? 'flap' : 'panic'); }
export const gurul = (O, n, siddet, uzak) => { for (const y of O.s.yolcu) { if (['uyur', 'panik', 'yat'].includes(y.hal)) continue; const u = uz2(n.p, y.p); if (u < uzak) { y.uyan += siddet * (1 - u / uzak * .6); y.uyanKim = n.tur; y.uyanI = null; } } };

// ---- bela yönetmeni: aynı anda tek bela, aynı bela iki kez üst üste gelmez ----
export function belaBasla(O, n, ne) { O.hy.aktif = { id: n.id, tur: n.tur, ne, t: 0 }; O.hy.say.push({ tur: n.tur, ne, t: O.s.t }); }
export function belaBit(O, tur) { const y = O.hy; if (y.aktif && (!tur || y.aktif.tur === tur)) { y.aktif = null; y.bosluk = D.bela.bosluk; } }
export const belaVar = (O, tur, ne) => O.hy.aktif?.tur === tur && (!ne || O.hy.aktif.ne === ne);
/** İneği dışarıdan yürütür (kovalanan, binilen, yeme gelen inek). */
export function inekSur(O, h, hiz, dt, dur = 1.2) { const n = O.s.inek; if (!['gezin', 'saskin', 'takip'].includes(n.hal)) return false; n.hal = 'takip'; n.t = 0; return yuru(O, n, h, hiz, dt, O.h.izInek, dur); }
