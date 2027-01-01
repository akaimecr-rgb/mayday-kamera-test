// Oyuncu: yürüme/koşma/yüzme, tutma-fırlatma, etkileşimler. Girdi dışarıdan gelir (klavye, bot ya da ağ).
import { aciYakla, isin, it, kis, uz2, uz3 } from './geo.js';
import { calisir, dok, kilitliSis, motorYak, onar, salter, suc, yercekimsiz } from './sistemler.js';
import { cekBasla, inekAgiz } from './inek.js';
import { gurultu, uyandir, yonlendir } from './yolcu.js';
import { kolNe } from './bolge.js';
import { hatBirak, istAdaylar, istasyonaGec, itis } from './istasyon.js';
import { emis, kilitBagli, kilitIste, kilitSinir, odada, uzayaAt } from './kilit.js';
import { iriMi, rafAday, tabletKomut, tabletTak } from './tablet.js';
import { disAdaylar } from './dis.js';
import { YAMA } from './sefer.js';
import { gelAdaylar } from './gelisim.js';
import { seraAdaylar } from './sera.js';
import { oyCevir } from './rota.js';
import { yukHiz } from './yuk.js';
import { pxAdaylar, pxSinir } from './inis.js';

export const oyuncuKur = (i, p) => ({ i, p: [...p], v: [0, 0, 0], yaw: 0, pitch: 0, govde: Math.PI, yer: 'ic', el: null, kemer: null, sersem: 0, sersemTur: null, kilavuz: null, cek: false, kosuyor: false, kullan: false, kul: null, kahve: 0, hava: 0, yerde: true, hiz: 0, hedef: null, can: 100, canT: 0, olu: 0, beden: 'murettebat', no: null, bagli: true, giysi: true, tablet: null, tabAc: false, sayfa: 0, ip: false, ucus: false, hat: null, koltuk: null, kapsul: null, tok: 72, yas: 0 });
export const KEMERE_SIGAR = ['anahtar', 'bant', 'sigorta', 'tornavida', 'fener', 'elma', 'terlik'];
const ag = iriMi;

export function oyuncuAdim(O, o, g, dt) {
  if (o.yer === 'yok') return; const D = O.d.olum; if (o.olu > 0) { oluAdim(O, o, dt); return; }
  if ((o.canT -= dt) <= 0) o.can = Math.min(D.can, o.can + D.iyiles * dt);
  if (g.bagir && o.yer === 'ic' && !((o.bagirT = (o.bagirT ?? 0) - dt) > 0)) { o.bagirT = 1.6; gurultu(O, o.p, D.bagirma, D.bagirmaUzak); O.de('bagirdi', { i: o.i, p: [...o.p] }); }
  if (g.tb) tabletKomut(O, o, g.tb); const ser = hareket(O, o, g, dt); if (o.olu > 0) return; if (o.tabAc) { o.kul = null; o.hedef = null; o.tutAday = o.verAday = null; o.basiliydi = true; return; } tutma(O, o, g, ser); etkilesim(O, o, g, dt, ser);
}
/** Misafir bilgisayarın kendi kişisi için tahmini: yalnız yürüme ve nişan; hiçbir kural çalışmaz (O.tahmin). */
export function oyuncuTahmin(O, o, g, dt, nisan = true) { if (O.h.istKapi) O.h.istKapi.kapali = (O.s.ist?.kapi ?? 0) < .5; if (o.yer === 'yok') return; if (o.olu > 0) { oluSur(O, o, dt); return; } const ser = hareket(O, o, g, dt); if (nisan) { o.tutAday = ser || o.el ? null : tutmaAdayi(O, o); o.verAday = ser ? null : verAdayi(O, o); if (ser || o.cek || o.kilavuz) o.hedef = null; else hedefSec(O, o, adaylar(O, o)); } }
function oluSur(O, o, dt) { o.hiz = 0; o.kosuyor = false; if (o.yer === 'dis') { for (let i = 0; i < 3; i++) o.p[i] += o.v[i] * dt * .5; return; } const k = Math.exp(-dt * 4); o.v[0] *= k; o.v[2] *= k; o.v[1] = Math.max(-6, o.v[1] - 9.8 * O.s.g * dt); if (yercekimsiz(O)) o.v[1] *= k; for (let i = 0; i < 3; i++) o.p[i] += o.v[i] * dt; if (o.yer === 'ist') { o.p[1] = 0; return; } O.duvardan(o.p, .34); o.p[1] = kis(o.p[1], 0, 2.2); }
function oluAdim(O, o, dt) { oluSur(O, o, dt); o.olu -= dt; if (o.olu <= 0) O.yolcudanUyan(o); }
/** Dönen değer: sersem mi (o adımda iş yapamaz). */
function hareket(O, o, g, dt) {
  const s = O.s, D = O.d.oyuncu, uc = o.yer === 'dis' || o.yer === 'ic' && yercekimsiz(O); o.yaw = g.yaw ?? o.yaw; o.pitch = g.pitch ?? o.pitch; o.goz = g.goz ?? null; o.bak = g.bak ?? null;
  o.kahve = Math.max(0, o.kahve - dt); o.kullan = !!g.kullan; const e0 = o.el && O.esya(o.el);
  if (o.sersem > 0) { o.sersem -= dt; o.kosuyor = false; o.kul = null; if (o.sersem <= 0) o.sersemTur = null; }
  const dum = s.ucus && s.ucus.dumen === o.i && o.yer === 'ic'; o.gir = dum ? { yan: g.yan ?? 0, ileri: g.ileri ?? 0, dikey: g.dikey ?? 0, kos: !!g.kos } : null; if (dum) { const K = O.M.ucus.DUMEN?.dur; o.v[0] = o.v[1] = o.v[2] = 0; o.hiz = 0; o.kosuyor = false; o.yerde = true; if (K) { const k = Math.min(1, dt * 8); for (let i = 0; i < 3; i++) o.p[i] += (K[i] - o.p[i]) * k; } o.govde = aciYakla(o.govde, Math.PI, Math.min(1, dt * 8)); return o.sersem > 0; }
  if (o.yer === 'dis' && O.M.eva.evaHareket?.(O, o, g, dt)) return o.sersem > 0;
  if (o.koltuk != null || o.kapsul != null) { o.v[0] = o.v[1] = o.v[2] = 0; o.hiz = 0; o.kosuyor = false; o.yerde = true; o.itiyor = false; const K = o.koltuk != null ? O.h.v.ist.koltuk[o.koltuk].p : O.h.kapsuller[o.kapsul - 1].p; o.p[0] = K[0]; o.p[1] = K[1]; o.p[2] = K[2]; o.govde = o.koltuk != null ? Math.PI : K[0] > 0 ? -Math.PI / 2 : Math.PI / 2; return o.sersem > 0; }
  const ser = o.sersem > 0; let f = ser ? 0 : g.ileri ?? 0, y = ser ? 0 : g.yan ?? 0; const n = Math.hypot(f, y); if (n > 1) { f /= n; y /= n; }
  const kos = !!g.kos && (o.tok ?? 99) >= O.d.aclik.ac * .5 && n > .1 && !ser && !o.cek && !o.tabAc; o.kosIstek = kos;
  let hiz = (kos ? D.kos : D.yuru) * (e0 && ag(e0.tur) ? D.agir : 1) * (o.hat ? yukHiz(O, o) : 1) * (o.kahve > 0 ? D.kahveHiz : 1) * (s.oks < 25 ? .75 : 1) * ((o.tok ?? 99) < O.d.aclik.ac ? O.d.aclik.yavas : 1);
  if (o.kilavuz) hiz = kos ? D.yonlendir * 1.8 : D.yonlendir; if (o.tabAc) hiz *= .75; if (o.cek) { f = y = 0; }
  const si = Math.sin(o.yaw), co = Math.cos(o.yaw), v = o.v;
  if (!uc) {
    const hx = (-si * f + co * y) * hiz, hz = (-co * f - si * y) * hiz + (o.yer === 'ic' ? itis(O) : 0), k = 1 - Math.exp(-dt * (o.yerde ? D.ivme : 2.5)); v[0] += (hx - v[0]) * k; v[2] += (hz - v[2]) * k;
    const em = o.yer === 'ic' && emis(O, o.p); if (em) { v[0] += em[0] * dt; v[2] += em[1] * dt; } v[1] -= 9.8 * (o.yer === 'ic' ? s.g : 1) * dt; if (o.yerde && g.zipla && !ser && !o.cek && !o.kilavuz) { v[1] = D.zipla; o.yerde = false; O.de('zipla', { i: o.i }); }
  } else {
    const dis = o.yer === 'dis', hz = dis && !!g.kos && (n > .1 || !!g.dikey) && !ser, iv = (dis ? O.d.eva.ivme * (hz ? 1.7 : 1) : D.yuzIvme) * (o.ucus ? .06 : 1), em = !dis && emis(O, o.p); if (hz && !O.tahmin) o.hava = Math.max(0, o.hava - O.d.eva.hizliHava * dt); if (em) { v[0] += em[0] * dt * .55; v[2] += em[1] * dt * .55; } const sp = Math.sin(o.pitch), cp = Math.cos(o.pitch), d = ser ? 0 : g.dikey ?? 0;
    v[0] += (-si * cp * f + co * y) * iv * dt; v[1] += (sp * f + d) * iv * dt; v[2] += (-co * cp * f - si * y) * iv * dt;
    const m = o.ucus ? 1 : Math.exp(-dt * (dis ? (n < .1 && !d ? .8 : O.d.eva.surtunme) : n < .1 && !d ? D.yuzTutun : D.yuzSurtunme)), ust = o.ucus ? 99 : (dis ? O.d.eva.hiz * (hz ? O.d.eva.hizli : 1) + (o.sersem > 0 || s.motor.yan ? 9 : 0) : D.yuz) * (o.kilavuz ? .4 : 1), h = Math.hypot(...v); const kk = m * (h > ust ? ust / h : 1); v[0] *= kk; v[1] *= kk; v[2] *= kk; o.yerde = false;
  }
  if (o.yer === 'ic' && s.ucus) savrulma(O, o, dt, uc, ser); o.itiyor = n > .1; const once = [...o.p]; for (let i = 0; i < 3; i++) o.p[i] += v[i] * dt;
  if (o.yer === 'dis') disSinir(O, o); else if (o.yer === 'ist') istSinir(O, o); else if (o.yer === 'px') pxSinir(O, o); else { icSinir(O, o, uc, once); const it_ = itis(O); if (it_ > 1) { const h = (o.p[2] - once[2]) / dt; o.itH = Math.max(h, (o.itH ?? 0) - 9 * dt); if (o.itH > 1.6 && h < .5) { o.itH = 0; v[2] *= -.3; O.sersemlet(o, 1.1, 'itildi'); } } }
  o.hiz = Math.hypot(v[0], v[2]); o.kosuyor = kos && o.hiz > (o.kilavuz ? 1.15 : D.yuru * 1.15) && !uc;
  if (uc && o.yer === 'ic' && kos && Math.hypot(...v) > 2.6) o.kosuyor = true;
  // gövde yönü
  if (o.cek) o.govde = aciYakla(o.govde, Math.atan2(s.inek.p[0] - o.p[0], s.inek.p[2] - o.p[2]), 1 - Math.exp(-dt * 8));
  else if (o.kul && o.hedef) o.govde = aciYakla(o.govde, Math.atan2(o.hedef.p[0] - o.p[0], o.hedef.p[2] - o.p[2]), 1 - Math.exp(-dt * 9));
  else if (n > .1 && !ser) o.govde = aciYakla(o.govde, uc ? o.yaw + Math.PI : Math.atan2(-si * f + co * y, -co * f - si * y), 1 - Math.exp(-dt * (o.kilavuz ? 3.5 : 10)));
  // tehlikeler
  if (o.yer === 'ic' && !ser) {
    for (const q of s.yangin) if (uz2(q.p, o.p) < .35 + q.b * .45 && o.p[1] < 1.2) { const m = uz2(q.p, o.p) || 1; v[0] = (o.p[0] - q.p[0]) / m * 4; v[2] = (o.p[2] - q.p[2]) / m * 4; O.sersemlet(o, .9, 'yandi'); break; }
    if (!uc && o.kosuyor) for (const q of s.dokuntu) if (!q.havada && uz2(q.p, o.p) < .55) { O.sersemlet(o, 1.7, 'kaydi'); q.t = 0; suc(O, 'sen', 'kaydi'); break; }
  }
  if (o.kilavuz && (!g.kullan || ser)) { o.kilavuz = null; }
  return ser;
}
/** Gemi savrulunca içindekiler de savrulur: uçuş modülünün ivmesi. Sert çarpmada tutunmayan düşer. */
function savrulma(O, o, dt, uc, ser) { const a = O.s.ucus.ivme; if (!a) return; const h = Math.hypot(a[0], a[2]), k = uc ? .55 : h > 2.2 ? 1 : .25; o.v[0] += a[0] * k * dt; o.v[2] += a[2] * k * dt; if (uc) o.v[1] += a[1] * .4 * dt; if (!uc && !ser && !O.tahmin && h > 6.5 && o.kosuyor) O.sersemlet(o, 1, 'savruldu'); }
function disSinir(O, o) {
  if (!o.ip) { it(o.p, .6, O.h.v.dis.kutular, false, o.p[1] + .1, o.p[1] + 1.2); o.ipU = 0; o.ipDe = 0; return; }
  const H = O.h.v.dis, r = H.ip; it(o.p, .6, H.kutular, false, o.p[1] + .1, o.p[1] + 1.2); const dx = o.p[0] - H.giris[0], dy = o.p[1] - H.giris[1], dz = o.p[2] - H.giris[2], u = Math.hypot(dx, dy, dz); o.ipU = u / r;
  if (u > r) { const k = r / u; o.p[0] = H.giris[0] + dx * k; o.p[1] = H.giris[1] + dy * k; o.p[2] = H.giris[2] + dz * k; const vn = (o.v[0] * dx + o.v[1] * dy + o.v[2] * dz) / u; if (vn > 0) { o.v[0] -= dx / u * vn * 1.4; o.v[1] -= dy / u * vn * 1.4; o.v[2] -= dz / u * vn * 1.4; } if (!o.ipDe) { o.ipDe = 1; O.de('ip_gerildi', { i: o.i }); } } else if (u < r * .95) o.ipDe = 0;
}
/** Kalkış salonu ve tünel. */
function istSinir(O, o) {
  const I = O.h.v.ist, p = o.p, r = O.d.oyuncu.yaricap; it(p, r, O.h.istKutular, true, p[1] + .22, p[1] + O.d.oyuncu.boy - .05); p[0] = kis(p[0], I.sinir[0] + .1, I.sinir[1] - r); p[2] = p[0] < I.tunelX ? kis(p[2], -2.95, -1.05) : kis(p[2], I.sinir[2] + r, I.sinir[3] - r);
  if (p[1] <= 0) { if (!o.yerde && o.v[1] < -2.2) O.de('kondu', { i: o.i, v: -o.v[1] }); p[1] = 0; if (o.v[1] < 0) o.v[1] = 0; o.yerde = true; }
  for (const q of O.s.oy) { const w = O.tahminYer?.[q.i] ?? q.p; if (q.i === o.i || q.yer !== 'ist' || q.olu > 0) continue; const u = uz2(p, w), R = r * 1.84; if (u >= R || u < .001) continue; const m = O.tahmin ? Math.min(.02, (R - u) / 2) : (R - u) / 2; p[0] += (p[0] - w[0]) / u * m; p[2] += (p[2] - w[2]) / u * m; }
  if (!isFinite(p[0] + p[1] + p[2])) { o.p = [...I.baslangic]; o.v = [0, 0, 0]; }
}
function icSinir(O, o, uc, once) {
  const D = O.d.oyuncu, s = O.s, h = O.h, p = o.p, r = D.yaricap, [x0, x1, z0, z1] = h.sinir, T = h.v.tavan;
  it(p, r, h.kutular, !uc, p[1] + .22, p[1] + D.boy - .05);
  if (!kilitSinir(O, o, once)) p[0] = kis(p[0], x0 + r, x1 - r); if (o.yer !== 'ic') return; p[2] = kis(p[2], z0 + r, z1 - r);
  if (p[1] <= 0) { if (!o.yerde && o.v[1] < -2.2) { O.de('kondu', { i: o.i, v: -o.v[1] }); if (o.v[1] < -6.2 || o.dususte) { O.sersemlet(o, O.d.yercekimi.dusmeSersem, 'dustu'); } } o.dususte = false; p[1] = 0; if (o.v[1] < 0) o.v[1] = 0; o.yerde = !uc; }
  if (p[1] > T - D.boy) { p[1] = T - D.boy; if (o.v[1] > 0) o.v[1] *= -.2; }
  // inek ve yolcular katı
  const n = s.inek; let dok = false; for (const k of n.yok || n.disarida ? [] : [-.55, .1, .75]) { const q = [n.p[0] + Math.sin(n.yaw) * k, 0, n.p[2] + Math.cos(n.yaw) * k], u = uz2(p, q), R = (.5 + r) * (o.inekT > 1.2 ? Math.max(.25, 1.6 - o.inekT * .5) : 1); if (u < R && Math.abs(p[1] - n.p[1]) < 1.4 && u > .001) { dok = true; const ax = (p[0] - q[0]) / u, az = (p[2] - q[2]) / u; p[0] += ax * (R - u); p[2] += az * (R - u); if (o.itiyor && !['ye', 'cek', 'panel_ac', 'uc'].includes(n.hal)) { n.p[0] -= ax * .012; n.p[2] -= az * .012; O.duvardan(n.p, .5); } } }
  // öbür mürettebat: ikisi de yarı yarıya yer açar, yürüyen duranı iter
  for (const q of s.oy) { const w = O.tahminYer?.[q.i] ?? q.p; if (q === o || q.i === o.i || q.yer !== 'ic' || q.koltuk != null || q.kapsul != null || q.olu > 0 || Math.abs(p[1] - w[1]) > 1.2) continue; const u = uz2(p, w), R = r * 2 * .92; if (u >= R) continue; let ax = u > .001 ? (p[0] - w[0]) / u : o.i < q.i ? 1 : -1, az = u > .001 ? (p[2] - w[2]) / u : 0; const m = O.tahmin ? Math.min(.02, (R - u) / 2) : (R - u) / 2; p[0] += ax * m; p[2] += az * m; if (!O.tahmin) { q.p[0] -= ax * m; q.p[2] -= az * m; O.duvardan(q.p, r); } }
  o.inekT = dok && o.itiyor ? (o.inekT ?? 0) + 1 / 60 : Math.max(0, (o.inekT ?? 0) - 1 / 30); // sıkışma yok: ısrarla itersen yer açılır
  for (const y of s.yolcu) { if (y.hal === 'uyur' || y.yer === 'ist' || y.no === o.kilavuz) continue; const u = uz2(p, y.p), R = .28 + r; if (u < R && u > .001 && Math.abs(p[1] - y.p[1]) < 1.5) { if (o.kosuyor && !o.carpY && y.hal !== 'panik') { o.carpY = 1; y.uyan += O.d.yolcu.carp * 1.5; y.uyanKim = 'sen'; y.uyanI = o.i; O.de('yolcuya_carpti', { no: y.no, i: o.i }); } p[0] += (p[0] - y.p[0]) / u * (R - u); p[2] += (p[2] - y.p[2]) / u * (R - u); } }
  if (!o.kosuyor) o.carpY = 0;
  // kendiliğinden açılan kapılar: yavaşsa koşan çarpar
  for (const k of h.kapilar) { const a = s.kapi[k.id] ?? 1; if (a > .55) continue; const e = once[2] - k.z, y = p[2] - k.z, pay = r + .12; if (Math.abs(y) < pay || e * y < 0) { p[2] = k.z + Math.sign(e || 1) * pay; if (Math.abs(o.v[2]) > 3) { O.sersemlet(o, 1.4, 'carpti'); O.de('kapiya_carpti', { i: o.i }); gurultu(O, p, .5, 6); } o.v[2] = 0; } }
  if (!isFinite(p[0] + p[1] + p[2])) { o.p = [0, 0, 0]; o.v = [0, 0, 0]; }
}

const bakis = o => { if (o.bak) return [o.goz, o.bak]; const c = Math.cos(o.pitch); return [[o.p[0], o.p[1] + 1.15, o.p[2]], [-Math.sin(o.yaw) * c, Math.sin(o.pitch), -Math.cos(o.yaw) * c]]; };
/** Bakış ışınına en yakın aday. Uzaklık oyuncunun göğsünden, açı gözden/kameradan. */
function secim(o, L, erisim, enAz = -9) {
  const [g, d] = bakis(o), c = [o.p[0], o.p[1] + .9, o.p[2]]; let en = null, ep = -9;
  for (const a of L) { const u = uz3(c, a.p), R = a.erisim ?? erisim; if (u > R) continue; const w = [a.p[0] - g[0], a.p[1] - g[1], a.p[2] - g[2]], m = Math.hypot(...w) || 1, k = (w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / m; let x = k - u * .04 + (a.onem ?? 0); if (k < enAz || o.bak && (k < 0 && u > .5 || k < (a.enAz ?? -9)) || k < .8 && u > (a.yakin ?? 1.1)) continue; if (k < 0) x -= .5; if (x > ep) { ep = x; en = a; } }
  return en;
}
export function tutmaAdayi(O, o) { const dis = o.yer === 'dis'; if (o.yer !== 'ic' && !dis || o.koltuk != null || o.kapsul != null) return null; const L = []; for (const e of O.s.esya) if (!e.kemer && !e.yolcu && !!e.dis === dis && e.el !== o.i + 1 && !(e.el && (O.s.oy[e.el - 1].yer !== o.yer || O.s.oy[e.el - 1].olu > 0))) L.push({ p: [e.p[0], e.p[1] + (o.bak ? .04 : .1), e.p[2]], e, onem: e.el ? -.03 : 0 }); const R = dis ? 2.6 : 1.9; return ((o.bak ? bakilan(o, L, R) : null) ?? secim(o, L, R, o.bak ? .3 : -9))?.e ?? null; }
/** Nişan alarak seçme (gözü olan oyuncu; bot eskisi gibi `secim` kullanır): bakış çevresindeki küreye giren en çok bakılan eşya. Menzil aynı; dibindeki eşya için küre büyür. */
function bakilan(o, L, erisim) {
  const [g, d] = bakis(o), c = [o.p[0], o.p[1] + .9, o.p[2]]; let en = null, ep = 1;
  for (const a of L) { const u = uz3(c, a.p); if (u > erisim) continue; const w = [a.p[0] - g[0], a.p[1] - g[1], a.p[2] - g[2]], m = Math.hypot(...w) || .01, b = w[0] * d[0] + w[1] * d[1] + w[2] * d[2]; if (b < 0) continue; const s = Math.sqrt(Math.max(0, m * m - b * b)), R = .17 + .2 * b, x = s / R + m * .06 - (a.onem ?? 0); if (s < R && x < ep + .2 && (!en || x < ep)) { ep = x; en = a; } }
  return en;
}
/** Elindekini verebileceği arkadaş: yakında, ona bakıyor, eli boş. */
export function verAdayi(O, o) {
  if (!o.el || o.yer !== 'ic' && o.yer !== 'dis' || O.s.oy.length < 2) return null; const [g, d] = bakis(o); let en = null, ek = .93;
  for (const q of O.s.oy) { if (q.i === o.i || q.yer !== o.yer || q.el || q.hat || q.tasi || q.tabAc || q.kilavuz || q.cek || q.olu > 0 || q.sersem > 0 || q.koltuk != null || q.kapsul != null) continue; const p = O.tahminYer?.[q.i] ?? q.p; if (uz3(p, o.p) > 1.9) continue; for (const y of [.55, .95, 1.2]) { const w = [p[0] - g[0], p[1] + y - g[1], p[2] - g[2]], k = (w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / (Math.hypot(...w) || 1); if (k > ek) { ek = k; en = q.i; } } }
  return en;
}
const s_dum = (O, o) => O.s.ucus?.dumen === o.i;
function tutma(O, o, g, ser) {
  o.tutAday = ser || o.el ? null : tutmaAdayi(O, o); o.verAday = ser ? null : verAdayi(O, o); if (ser) return;
  if (O.hm?.hayvanTut?.(O, o, g)) return; if (o.hat) { if (g.tut || g.firlat) hatBirak(O, o, false, g.firlat ? g.guc ?? 1 : 0); return; } if (o.yer === 'px') return; if (s_dum(O, o)) return;
  if (g.tut) { if (o.el && o.verAday != null) ver(O, o, O.s.oy[o.verAday]); else if (o.el) birak(O, o, 0); else if (o.tutAday && !o.kilavuz && !o.cek) { if (o.tutAday.tur === 'tablet') tabletTak(O, o, o.tutAday); else al(O, o, o.tutAday); } }
  if (g.firlat && o.el && O.esya(o.el).tur !== 'sondurucu') birak(O, o, g.guc ?? 1);
  if (g.kemer && !o.kilavuz) { const e = o.el && O.esya(o.el); if (!e || (KEMERE_SIGAR.includes(e.tur) && !e.dolu)) { const k = o.kemer; o.kemer = o.el; o.el = k; if (e) { e.el = null; e.kemer = o.i + 1; } if (k) { const q = O.esya(k); q.kemer = null; q.el = o.i + 1; } if (e || k) O.de('kemer', { i: o.i }); } else O.de('red', { neden: 'kemere_sigmaz' }); }
}
export function al(O, o, e) { if (e.el && e.el !== o.i + 1) { const q = O.s.oy[e.el - 1]; q.el = null; q.kul = null; O.de('kapti', { i: o.i, kimden: q.i, id: e.id, tur: e.tur }); } e.el = o.i + 1; e.dis = o.yer === 'dis' || undefined; o.el = e.id; O.de('aldi', { i: o.i, id: e.id, tur: e.tur }); }
/** Elden ele: arkadaşının eline geçer. */
export function ver(O, o, q) { const e = O.esya(o.el); if (!e || !q) return; o.el = null; o.kul = null; e.el = q.i + 1; q.el = e.id; O.de('verdi', { i: o.i, kime: q.i, id: e.id, tur: e.tur }); }
export const GOZ = { murettebat: 1.2, yolcu: 1.5 };
/** Baktığın yüzey (masa, raf, yer): eşya oraya usulca konur. Yalnız nişan alan oyuncu ve yerçekimi varken; yoksa null. */
export function koyYeri(O, o) {
  if (!o.bak || o.yer !== 'ic' || o.pitch > -.12 || yercekimsiz(O)) return null; const c = Math.cos(o.pitch), d = [-Math.sin(o.yaw) * c, Math.sin(o.pitch), -Math.cos(o.yaw) * c], g = [o.p[0], o.p[1] + GOZ[o.beden], o.p[2]], EN = 2.1; let u = Math.min(EN, isin(g, d, O.h.kutular, EN)); const yer = -g[1] / d[1]; if (yer <= u) return [g[0] + d[0] * yer, 0, g[2] + d[2] * yer]; if (u >= EN) return null;
  const p = d.map((x, i) => g[i] + x * u); for (const k of O.h.kutular) if (k.kapali !== false && Math.abs(p[1] - k.c[1] - k.h[1]) < .02 && Math.abs(p[0] - k.c[0]) <= k.h[0] + .01 && Math.abs(p[2] - k.c[2]) <= k.h[2] + .01) return p; return null;
}
/** Bırakılan/fırlatılan eşyanın ilk yeri ve hızı (misafir de aynısını hemen gösterir). guc: 0 bırak, 0..1 fırlat. yer: konacağı yüzey. */
export function birakVektor(o, guc, yer) {
  if (!guc && yer) return { d: [0, 0, 0], p: [yer[0], yer[1] + .14, yer[2]], v: [0, 0, 0] }; const cp = Math.cos(o.pitch), d = guc ? [-Math.sin(o.yaw) * cp, Math.sin(o.pitch) + .12, -Math.cos(o.yaw) * cp]  : o.bak ? [-Math.sin(o.yaw), 0, -Math.cos(o.yaw)] : [Math.sin(o.govde), 0, Math.cos(o.govde)], h = guc ? 2.4 + 6.1 * guc : .5; return { d, p: [o.p[0] + d[0] * .5, o.p[1] + .85, o.p[2] + d[2] * .5], v: d.map((x, i) => x * h + o.v[i]) }; }
export function birak(O, o, guc) {
  const e = O.esya(o.el); if (!e) { o.el = null; return; } o.el = null; e.el = null; const yer = guc ? null : koyYeri(O, o), { d, p, v } = birakVektor(o, guc, yer); if (yer) { e.q = { x: 0, y: Math.sin(o.yaw / 2), z: 0, w: Math.cos(o.yaw / 2) }; e.nazik = true; }
  e.p = p; e.v = v; e.atan = o.i + 1; e.havada = true; e.dis = o.yer === 'dis' || undefined; if (odada(o)) { if (O.s.hk.dis > .5) uzayaAt(O, e); else e.p[0] = 4.5; }
  O.de(guc ? 'firlatti' : 'birakti', { i: o.i, id: e.id, tur: e.tur }); if (guc && o.ucus) { for (let i = 0; i < 3; i++) o.v[i] -= d[i] * 5; if (Math.hypot(...o.v) < 3.2) { o.ucus = false; O.de('kurtuldu', { i: o.i }); } return; }
  if (guc && yercekimsiz(O)) for (let i = 0; i < 3; i++) o.v[i] -= d[i] * 1.6; // geri tepme
}

function adaylar(O, o) {
  const L = adaylar_(O, o); if (O.hm && o.yer === 'ic' && o.koltuk == null && o.kapsul == null) L.push(...(O.hm.hayvanAdaylar(O, o.i) ?? [])); return L;
}
function adaylar_(O, o) {
  const s = O.s, h = O.h, I = h.v.istasyonlar, T = O.d.tamir, e = o.el && O.esya(o.el), t = e?.tur, L = [], ek = (id, p, m, sure, tur, yap, x) => L.push({ id, p, m, sure, tur, yap, ...x });
  const ben = [o.p[0], o.p[1] + 1, o.p[2]];
  if (o.koltuk != null) { ek('kalk', ben, ['et_kemer_coz'], .5, 'push_button', () => { const z = o.p[2]; o.koltuk = null; o.p = [Math.sign(o.p[0]) * .6, 0, z]; O.de('kemer_cozdu', { i: o.i }); }, { yakin: 9 }); return L; }
  if (o.kapsul != null) { if (s.uyku?.hal !== 'gec') ek('kapsulden', ben, ['et_kapsul_cik'], .6, 'push_button', () => { const k = h.kapsuller[o.kapsul - 1]; o.kapsul = null; o.p = [...k.dur]; }, { yakin: 9 }); return L; }
  if (o.yer === 'ist') { istAdaylar(O, o, ek); return L; }
  if (o.yer === 'px') { pxAdaylar(O, o, ek); return L; }
  if (s.ist || s.evre === 'kalkis' || s.evre === 'inis') { h.v.ist.koltuk.forEach((k, n) => { if (!s.oy.some(q => q.koltuk === n)) ek('koltuk_' + n, [k.p[0], .9, k.p[2]], ['et_koltuk'], O.d.tempo.otur, 'push_button', () => { O.elindekiniBirak(o); o.koltuk = n; O.de('oturdu', { i: o.i }); }, { onem: .06, yakin: 1.4 }); }); if (s.ist) ek('istasyona', I.hava_kilidi.p, ['et_istasyon_geri'], 1, 'push_button', () => istasyonaGec(O, o), { onem: .05 }); }
  if (s.uyku?.hal === 'bekle') for (const k of h.kapsuller) if (!s.oy.some(q => q.kapsul === k.no) && s.yolcu[k.no - 1].hal === 'uyur') ek('kapsul_' + k.no, [k.dur[0] + (k.p[0] - k.dur[0]) * .5, 1, k.p[2]], ['et_kapsul'], O.d.tempo.kapsul, 'push_button', () => { O.elindekiniBirak(o); o.kapsul = k.no; O.de('kapsule_girdi', { i: o.i }); }, { onem: .08, yakin: 1.4 });
  if (o.yer === 'dis') {
    const H = h.v.dis; disAdaylar(O, o, ek); L.push(...(O.M.eva.evaAdaylar(O, o.i) ?? []));
    if (s.hk.dis > .8) ek('iceri', H.giris, ['et_iceri'], .5, 'push_button', () => { if (s.oy.filter(q => odada(q) && !(q.olu > 0)).length >= O.d.kilit.kisi) O.de('red', { neden: 'kilit_dolu' }); else O.iceriGir(o); }, { erisim: 3.4, yakin: 2.6 }); else ek('kilit_cagir', H.giris, [s.hk.is === 'dis' ? 'et_kilit_bekle' : 'et_kilit_cagir'], 0, 'push_button', s.hk.is === 'dis' ? null : () => kilitIste(O, 'dis'), { erisim: 3.4, yakin: 2.6 }); return L;
  }
  if (odada(o)) { const K = s.hk, p = I.kilit_oda.p, dis = K.is === 'ic' || !K.is && K.dis < .5; ek('kilit_oda', p, [K.zor ? 'et_kilit_iptal' : dis ? (o.giysi ? (o.ip ? 'et_kilit_dis' : 'et_kilit_dis_ipsiz') : 'et_kilit_dis_pijama') : 'et_kilit_ic'], .4, 'push_button', () => kilitIste(O, K.zor || !dis ? 'ic' : 'dis'), { yakin: 2.4, erisim: 3 }); return L; }
  if (s.ucus) { const U = O.M.ucus.ucusAdaylar(O, o.i) ?? []; if (s.ucus.dumen === o.i) return U; L.push(...U); }
  L.push(...(O.M.eva.evaAdaylar(O, o.i) ?? [])); gelAdaylar(O, o, ek); seraAdaylar(O, o, ek); if (s.evre === 'varis') return L.filter(a => !['ye', 'sula', 'yaprak'].includes(a.id));
  // pano
  h.v.pano.sira.forEach((k, i) => ek('salter_' + k, h.panoKol(i), s.karisik && s.bolge === 'manyetik' && k !== 'motor' ? ['et_karisik', { k }] : [kilitliSis(O, k) ? 'et_kilitli' : s.sis[k].acik ? 'et_kapat' : 'et_ac', { k }], 0, 'pull_lever', () => { const q = kolNe(O, k); salter(O, q, !s.sis[q].acik); if (q !== k) O.de('yanlis_kol', { k, q }); if (!s.sis[k].acik && k === 'motor' && s.motor.yan) motorYak(O, false); }, { salter: true, erisim: 1.9, yakin: 0 }));
  // paneller
  for (const [k, p] of Object.entries(h.v.paneller)) {
    const x = s.sis[k]; if (!x.bozuk) { if (x.gecici > 0 && t === 'bant') ek('bantla_' + k, p, ['et_bant_tazele', { k }], T.bant, 'repair', () => onarBant(O, k)); else if (x.gecici > 0 && t === 'kablo_makara') ek('kablola_' + k, p, ['et_kablo', { k }], T.kablo, 'repair', () => onar(O, k, 'kablo')); else if (x.gecici > 0 && t === 'sigorta' && x.eskiTip === 'sigorta') ek('sigorta_' + k, p, ['et_sigorta', { k }], T.sigorta, 'repair', () => { harca(O, o); onar(O, k, 'sigorta'); }); else if (x.gecici > 0 && !e && s.parca > 0) ek('degis_' + k, p, ['et_degis', { k, n: s.parca }], 3, 'repair', () => degis(O, k), { onem: -.1 }); continue; }
    if (s.inek.hal === 'ye' && s.inek.hedef === k || s.inek.hal === 'cek' && s.inek.hedef === k) continue;
    const ac = { onem: .05, k };
    if (t === 'bant') ek('bantla_' + k, p, ['et_bant', { k }], T.bant, 'repair', () => onarBant(O, k), ac);
    else if (x.bozuk === 'sigorta') { if (t === 'sigorta') ek('sigorta_' + k, p, ['et_sigorta', { k }], T.sigorta, 'repair', () => { harca(O, o); onar(O, k, 'sigorta'); }, ac); else ek('bozuk_' + k, p, ['et_sigorta_gerek', { k }], 0, null, null, ac); }
    else if (t === 'kablo_makara') ek('kablola_' + k, p, ['et_kablo', { k }], T.kablo, 'repair', () => onar(O, k, 'kablo'), ac);
    else if (!e) ek('elle_' + k, p, [x.kabloGeri ? 'et_el_geri' : 'et_el', { k }], x.kabloGeri ? T.elGeri : T.el, 'repair', () => { if (x.kabloGeri) onar(O, k, 'el_kablo'); else { x.eskiTip = 'kablo'; onar(O, k, 'el', O.r.ara(...O.d.bant.elSure)); } }, { ...ac, carpar: k });
    else ek('bozuk_' + k, p, ['et_kablo_gerek', { k }], 0, null, null, ac);
  }
  // makineler
  for (const k of ['halka', 'oks_makine', 'sogutucu', 'motor_kol']) { const x = s.mak[k]; if (k === 'halka' && !s.gel.halka) continue; if (x.bozuk) { if (t === 'anahtar') ek('anahtar_' + k, I[k].p, ['et_anahtar', { k }], T.anahtar, 'repair', () => onar(O, k, 'anahtar'), { onem: .05 }); else if (t === 'bant' && k === 'motor_kol') ek('bantla_' + k, I[k].p, ['et_bant', { k }], T.bant, 'repair', () => onarBant(O, k), { onem: .05 }); else if (k === 'motor_kol') ek('bozuk_' + k, I[k].p, ['et_kol_gerek'], 0, null, null); else ek('vur_' + k, I[k].p, ['et_vur', { k }], T.vur, 'repair', () => { onar(O, k, 'vur', O.r.ara(...O.d.bant.vurSure)); gurultu(O, o.p, .6, 7); O.de('vurdu', { k }); }, { onem: .05 }); }
    else if (x.gecici > 0 && t === 'anahtar') ek('anahtar_' + k, I[k].p, ['et_anahtar', { k }], T.anahtar, 'repair', () => onar(O, k, 'anahtar')); else if (x.gecici > 0 && !e && s.parca > 0) ek('degis_' + k, k === 'motor_kol' ? [I[k].p[0] + .5, I[k].p[1] - .25, I[k].p[2]] : I[k].p, ['et_degis', { k, n: s.parca }], 3, 'repair', () => degis(O, k), { onem: -.15 }); }
  if (s.mak.reaktor.bozuk) ek('reaktor', I.reaktor.p, ['et_reaktor'], 4, 'push_button', () => onar(O, 'reaktor', 'dugme'), { onem: .12, yakin: 1.5 });
  if (s.yakit === 'kirli' && s.evre !== 'istasyon' && s.evre !== 'kalkis' && !s.mak.reaktor.bozuk) ek('yakit', I.reaktor.p, ['et_yakit_kirli'], O.d.tempo.yakitDuzelt, 'repair', () => { s.yakit = 'iyi'; O.de('yakit_duzeldi', {}); O.mesaj('o_yakit_duzeldi'); }, { onem: .04 });
  for (const d of s.delik) { const y = t === 'bant' ? O.d.delik.bant : t && YAMA.includes(t) ? O.d.delik.yama : 0; ek('delik_' + d.id, d.p, [t === 'bant' ? 'et_delik_bant' : y ? 'et_delik_tika' : 'et_delik', { k: t }], y, y ? 'repair' : null, y ? () => { const i = s.delik.indexOf(d); if (i >= 0) s.delik.splice(i, 1); const kal = t === 'bant' || t === 'tabak'; if (kal && s.evre !== 'istasyon') s.yama.push({ p: [...d.p], t: O.r.ara(...O.d.eva.yamaSure) }); if (t !== 'bant') { harca(O, o); if (!kal) s.sefer.sonra.push({ t: O.r.ara(...O.d.delik.gecici), e: ['delik', 1, h.oda(d.p[2])] }); } O.de('delik_kapandi', { p: d.p, k: t, gecici: !kal }); } : null, { onem: .08, yakin: 1.7, erisim: 2.2 }); }
  // köprü
  if (!s.panelAcik && s.evre === 'yorunge') ek('panel_ac', I.rota.p, ['et_panel_ac'], 2, 'push_button', () => { s.panelAcik = true; O.de('panel_acildi', {}); }, { onem: .06 });
  for (const tur of ['kirilma', 'gelisim', 'rota']) { const Y = s.oylama?.[tur]; if (!Y) continue; const k = Y.oy[o.i], n = k == null ? 0 : (k + 1) % Y.L.length, ad = x => (tur === 'rota' ? (x === 'proxima' ? 'du_proxima' : 'du_' + s.rota.kat[s.rota.yer[0] + 1][x]?.id) : tur === 'gelisim' ? 'gel_' + x : 'kr_' + x); ek('oy_' + tur, I.rota.p, ['et_oy', { k: ad(Y.L[n]) }], .25, 'push_button', () => oyCevir(O, o, tur), { onem: .09, yakin: 1.4 }); break; }
  if (!s.mak.motor_kol.bozuk && !s.motor.yan && (s.evre === 'yorunge' || s.evre === 'durak' || s.evre === 'varis')) ek('motor_kol', I.motor_kol.p, ['et_motor_rotasiz'], 0, null, null, { onem: -.05 }); else if (!s.mak.motor_kol.bozuk) ek('motor_kol', I.motor_kol.p, [s.motor.yan ? 'et_motor_dur' : s.sis.motor.bozuk ? 'et_motor_bozuk' : !s.sis.motor.acik ? 'et_motor_salter' : 'et_motor'], s.motor.yan ? .7 : 0, s.motor.yan || calisir(O, 'motor') ? 'pull_lever' : null, s.motor.yan || calisir(O, 'motor') ? () => motorYak(O, !s.motor.yan) : null, { onem: s.motor.yan && s.isi < O.d.isi.uyari ? -.12 : 0 }); /* dümene uzanırken motor yanlışlıkla kapanmasın */
  if (s.goktasi && !s.goktasi.kacti) ek('kacis', I.kacis.p, ['et_kacis'], O.d.goktasi.kacisSure, 'push_button', () => { if (s.goktasi) { s.goktasi.kacti = true; O.de('kacis', {}); } }, { onem: .14 });
  // hava kilidi
  if (s.evre === 'varis') return L;
  if (s.kilit) ek('kilit_iptal', I.hava_kilidi.p, ['et_kilit_iptal'], 1.6, 'push_button', () => { s.kilit = null; O.de('kilit_kapandi', {}); }, { onem: .14, yakin: 1.5 });
  else if (s.hk.zor) ek('kilit_iptal', I.hava_kilidi.p, ['et_kilit_iptal'], .8, 'push_button', () => kilitIste(O, 'ic'), { onem: .16, yakin: 2, erisim: 2.4 });
  else if (!kilitBagli(O)) { const K = s.hk, dis = K.is === 'ic' || !K.is && K.dis < .5, ici = s.oy.some(q => q !== o && odada(q) && !(q.olu > 0)); ek('kilit', I.hava_kilidi.p, [dis ? (ici ? 'et_kilit_dis_ici' : 'et_kilit_dis') : 'et_kilit_ic'], .4, 'push_button', () => kilitIste(O, dis ? 'dis' : 'ic'), { yakin: 1.2 }); }
  if (s.evre !== 'istasyon') { if (!o.ip) ek('ip', I.ip.p, ['et_ip'], .8, 'push_button', () => { o.ip = true; O.de('ip_takildi', { i: o.i }); }, { yakin: 1.3 }); else ek('ip', I.ip.p, ['et_ip_coz'], .4, 'push_button', () => { o.ip = false; O.de('ip_cozuldu', { i: o.i }); }, { yakin: 1, onem: -.1 }); if (!e) for (const k of ['goze', 'levha']) if (s.disIs[k] && !s.disIs[k].tamam) ek(k + '_al', I[k + '_al'].p, ['et_' + k + '_al'], .6, 'push_button', () => al(O, o, O.esyaKoy(k, o.p)), { yakin: 1.4, erisim: 2.2, onem: .05 }); rafAday(O, o, ek); }
  if ((o.beden === 'yolcu' || !o.giysi) && s.evre !== 'istasyon') ek('giysi', I.giysi.p, ['et_giysi'], O.d.olum.giyin, 'push_button', () => { o.beden = 'murettebat'; o.no = null; o.giysi = true; O.de('giyindi', { i: o.i }); });
  // mutfak
  const mut = s.atilan !== 'yemek', ah = s.atilan !== 'ahir';
  if (!e && mut && !yercekimsiz(O)) ek('kahve', I.kahve.p, ['et_kahve'], 3, 'push_button', () => { const k = O.esyaKoy('kupa', o.p, true); al(O, o, k); O.de('kahve_hazir', {}); });
  if (!e) { if (mut && s.depo.elma > 0) ek('elma', I.elma.p, ['et_elma', { n: s.depo.elma }], .5, 'push_button', () => { s.depo.elma--; al(O, o, O.esyaKoy('elma', o.p)); }); if (ah) ek('saman', I.saman.p, ['et_saman'], .7, 'push_button', () => al(O, o, O.esyaKoy('saman', o.p)), { erisim: 2.2 }); ek('sigortaAl', I.sigorta.p, ['et_sigorta_al'], .5, 'push_button', () => al(O, o, O.esyaKoy('sigorta', o.p))); }
  // ahır
  const b = h.v.ahirBolme, kp = [b.x0, .9, (b.kapi0 + b.kapi1) / 2]; if (ah) ek('ahir_kapi', kp, [s.kapi.ahir ? 'et_kapi_kapat' : 'et_kapi_ac'], 0, 'push_button', () => O.ahirCevir(), { yakin: 1.3 });
  if ((t === 'saman' || t === 'elma') && s.yemlik < .5 && !s.inek.yok && ah) ek('yemle', I.yemlik.p, ['et_yemle'], 1, 'push_button', () => { harca(O, o); s.yemlik = t === 'saman' ? 1 : .5; O.de('yemlendi', {}); }, { onem: .06, yakin: 1.6 });
  // inek
  const n = s.inek; if (n.yok || n.disarida); else if (n.hal === 'ye' || n.hal === 'cek' && s.oy.length > 1) { const a = inekAgiz(n); if (e) ek('cek_dolu', a, ['et_cek_dolu'], 0, null, null, { erisim: 2.3 }); else ek('cek', a, ['et_cek'], 0, 'pull', () => cekBasla(O, o), { erisim: 2.4, yakin: 2.0, onem: .1, basili: true }); }
  else if (!e && (n.hal === 'ahir' || n.hal === 'saskin')) ek('oksa', [n.p[0], n.p[1] + 1.1, n.p[2]], ['et_oksa'], 1.5, 'push_button', () => O.de('oksadi', { p: n.p }), { onem: -.1 });
  // yolcular
  for (const y of s.yolcu) if (['yuru', 'is', 'bekle'].includes(y.hal) && y.yer !== 'ist') ek('yolcu_' + y.no, [y.p[0], y.p[1] + 1.2, y.p[2]], [e && ag(t) ? 'et_yonlendir_dolu' : 'et_yonlendir', { no: y.no }], 0, 'guide', e && ag(t) ? null : () => yonlendir(O, o, y), { basili: true, onem: .08, yakin: 1.5 });
  // yangın, döküntü, kahve içme
  for (const f of s.yangin) if (t === 'sondurucu') ek('yangin_' + f.id, [f.p[0], .5, f.p[2]], ['et_sondur'], 0, 'spray', null, { erisim: 3.6, yakin: 1.4, onem: .12, surekliYap: dt => { f.b -= O.d.yangin.sondur * dt; O.de('puskurt', { p: f.p, i: o.i }); if (yercekimsiz(O)) { o.v[0] += Math.sin(o.yaw) * 3 * dt; o.v[2] += Math.cos(o.yaw) * 3 * dt; } } }); else ek('yangin_' + f.id, [f.p[0], .5, f.p[2]], ['et_sondurucu_gerek'], 0, null, null, { erisim: 2.6 });
  if (!(t === 'kupa' && e.dolu)) for (const q of s.dokuntu) ek('sil_' + q.id, [q.p[0], q.havada ? q.p[1] : .1, q.p[2]], ['et_sil'], 1.6, 'repair', () => { s.dokuntu.splice(s.dokuntu.indexOf(q), 1); O.de('silindi', {}); }, { onem: -.05 });
  if (t === 'kupa' && e.dolu) ek('ic', [o.p[0], o.p[1] + 1, o.p[2]], ['et_ic'], 1.4, 'drink', () => { e.dolu = false; o.kahve = O.d.oyuncu.kahveSure; s.kahveIcildi++; O.de('icti', { i: o.i }); }, { onem: -.45, yakin: 9 });
  return L;
}
/** Bantlı, yumruklanmış parça enkazdan sökülenle değişir: artık kalıcı. */
function degis(O, k) { if (O.s.parca < 1) return; O.s.parca--; onar(O, k, 'parca'); }
function onarBant(O, k) { const x = O.s.sis[k] ?? O.s.mak[k]; if (x.bozuk) x.eskiTip = x.bozuk; onar(O, k, 'bant', O.r.ara(...O.d.bant.sure)); }
function harca(O, o) { const e = O.esya(o.el); O.esyaSil(e); o.el = null; }

function hedefSec(O, o, L) {
  const kb = o.kul && o.kullan ? .12 : 0; if (kb) for (const a of L) if (a.id === o.kul.id) a.onem = (a.onem ?? 0) + kb;
  const a = secim(o, L, O.d.oyuncu.erisim); o.hedef = a ? { id: a.id, p: a.p, m: a.m, sure: a.sure, tur: a.tur, ok: !!(a.yap || a.surekliYap), k: a.k } : null; return a;
}
function etkilesim(O, o, g, dt, ser) {
  if (ser || o.cek || o.kilavuz) { o.kul = null; if (o.cek || o.kilavuz) o.hedef = null; o.basiliydi = o.kullan; return; }
  const a = hedefSec(O, o, adaylar(O, o));
  const yeni = o.kullan && !o.basiliydi; o.basiliydi = o.kullan;
  if (!a || !o.kullan || !(a.yap || a.surekliYap)) { if (yeni && a && !a.yap) O.de('red', { neden: 'gerek', m: a.m }); o.kul = null; return; }
  if (a.surekliYap) { o.kul = { id: a.id, t: 0, sure: 0, tur: a.tur }; a.surekliYap(dt); return; }
  if (a.sure === 0) { if (yeni) { O.de('kullandi', { i: o.i, id: a.id, tur: a.tur, p: a.p }); a.yap(); o.anlik = { tur: a.tur, t: O.s.t }; } return; }
  if (!o.kul || o.kul.id !== a.id) { if (!yeni && !(o.kul)) { return; } o.kul = { id: a.id, t: 0, sure: a.sure, tur: a.tur }; O.de('basladi', { i: o.i, id: a.id, tur: a.tur }); }
  o.kul.t += dt * (o.kahve > 0 ? 1.25 : 1) * ((o.tok ?? 99) < O.d.aclik.ac ? .7 : 1);
  if (a.carpar && O.s.sis[a.carpar].acik && o.kul.t > 1) { O.sersemlet(o, 1.3, 'carpildi'); O.de('carpildi', { k: a.carpar, p: a.p }); suc(O, 'sen', 'salteri_kapatmadi'); o.basiliydi = true; return; }
  if (o.kul.t >= a.sure) { o.kul = null; o.basiliydi = true; O.de('bitti', { i: o.i, id: a.id, tur: a.tur }); a.yap(); }
}
export { uyandir, calisir };
