// Engel desenleri. Durumda yalnız desen kaydı durur ({id,tur,z,x,y,g,t}); parçaları herkes aynı tohumdan açar (ağ yükü yok).
// Parça: {k, r, x, y, z, mx, my, rx, ry..}: z = yol üstündeki yeri; d = z - u.z (önümüzde kaç metre). Yeri yalnız d'nin işlevidir: benzetim hıza ve kareye bağlı değildir.
import { Rasgele } from '../rasgele.js';
import { A } from './ayar.js';
const H = A.HIZ, C = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2;
/** Güvenli şerit: (x,y)'den başlayıp yana kayan yol; içindeki kayalar dışarı itilir. */
function serit(r, x, y) { const a = r.bir() * TAU, u = r.ara(15, 21), sx = C(x + Math.cos(a) * u, -38, 38), sy = C(y + Math.sin(a) * u * .6, -20, 20), b = r.bir() * TAU, e = .035; return d => [C(sx + Math.cos(b) * e * d, -44, 44), C(sy + Math.sin(b) * e * .6 * d, -23, 23)]; }
function it(p, S, dz, ek = 6) { const [sx, sy] = S(dz), ax = p.x - sx, ay = p.y - sy, u = Math.hypot(ax, ay) || .01, m = p.r + A.R + ek; if (u < m) { p.x = sx + ax / u * m; p.y = sy + ay / u * m; } return p; }
export const DESENLER = {
  /** Göktaşı yağmuru: çapraz gelen kayalar; üçte biri tam üstüne. */
  yagmur(r, P) { const L = [], n = Math.round(13 + 9 * P.g), S = serit(r, P.x, P.y), ak = r.ara(-.12, .12), ay = r.ara(-.08, .08); for (let i = 0; i < n; i++) { const dz = i / n * H * 9 + r.ara(0, 30), h = i % 3 === 1, R = r.ara(3, 9), sp = r.bir() < .5 ? -1 : 1; L.push(it({ k: 'kaya', r: R, x: P.x + (h ? r.ara(-5, 5) : sp * r.ara(10, 46)), y: P.y + (h ? r.ara(-4, 4) : r.ara(-28, 28)), dz, mx: ak + r.ara(-.03, .03), my: ay + r.ara(-.03, .03) }, S, dz)); } return L; },
  /** Dönen enkaz: pervane gibi kirişler; dışına kaç. */
  enkaz(r, P) { const L = [], y = r.bir() < .5 ? 1 : -1; for (let i = 0; i < 3; i++) { const dz = i * H * 3.7, cx = C(P.x + (i ? r.ara(-9, 9) : 0), -30, 30), cy = C(P.y + (i ? r.ara(-6, 6) : 0), -16, 16); L.push({ k: 'kiris', r: 3, L: 21 + 5 * P.g, x: cx, y: cy, dz, mx: 0, my: 0, a: r.bir() * Math.PI, w: y * (.008 + .005 * P.g) * (i % 2 ? -1 : 1) }); for (let j = 0; j < 3; j++) { const a = r.bir() * TAU; L.push({ k: 'hurda', r: r.ara(1.5, 2.6), x: cx + Math.cos(a) * 46, y: cy + Math.sin(a) * 30, dz: dz + r.ara(-60, 60), mx: r.ara(-.05, .05), my: 0 }); } } return L; },
  /** Dar geçit: kaya kapıları; boşluk her kapıda biraz kayar. */
  gecit(r, P) { const L = [], dik = r.bir() < .35, b = 11.5 - 2 * P.g; let gx = P.x + (r.bir() < .5 ? -1 : 1) * r.ara(13, 17) * (dik ? 0 : 1), gy = P.y + (dik ? (r.bir() < .5 ? -1 : 1) * r.ara(12, 15) : 0); for (let i = 0; i < 5; i++) { const dz = i * H * 2.3; for (const s of [-1, 1]) for (let j = -1; j < 2; j++) { const R = r.ara(11, 13), u = b + A.R + R, k = j * 21; L.push({ k: 'kaya', r: R, x: dik ? gx + k * 1.15 : gx + s * u, y: dik ? gy + s * u * .96 : gy + k, dz: dz + r.ara(-6, 6), mx: 0, my: 0 }); } gx = C(gx + (dik ? 0 : r.ara(-9, 9)), -32, 32); gy = C(gy + (dik ? r.ara(-7, 7) : 0), -17, 17); } return L; },
  /** Mayın gibi uydu sürüsü: altıgen ağ, üç kat; her katta boşluk başka yerde. */
  uydu(r, P) { const L = [], A_ = 31 - 3 * P.g; for (let i = 0; i < 3; i++) { const ox = P.x + r.ara(-4, 4), oy = P.y + r.ara(-3, 3), dz = i * H * 3.4; for (let j = -1; j < 2; j++) for (let k = -2; k < 3; k++) { const x = ox + (k + (j & 1 ? .5 : 0)) * A_, y = oy + j * A_ * .866; if (Math.abs(y) < 48 && Math.abs(x) < 72) L.push({ k: 'uydu', r: 3, x, y, dz: dz + r.ara(-5, 5), mx: 0, my: 0 }); } } return L; },
  /** Kaya duvarı: tek boşluk var, onu bul. */
  duvar(r, P) { const L = [], a = r.bir() * TAU, u = r.ara(20, 30), hx = C(P.x + Math.cos(a) * u, -36, 36), hy = C(P.y + Math.sin(a) * u * .55, -17, 17), B = 15.5 - 2 * P.g; L.push({ k: 'delik', r: 0, x: hx, y: hy, dz: 0, mx: 0, my: 0, b: B + 7 }); for (let j = -3; j < 4; j++) for (let i = -5; i < 6; i++) { const R = r.ara(8.5, 11.5), x = (i + (j & 1 ? .5 : 0)) * 17.5 + r.ara(-2, 2), y = j * 15 + r.ara(-2, 2), v = Math.hypot(x - hx, y - hy); if (v < B + A.R * .4 + R) { if (v > B * .9) { const m = (B + A.R * .5 + R) / v; L.push({ k: 'kaya', r: R, x: hx + (x - hx) * m, y: hy + (y - hy) * m, dz: r.ara(-5, 5), mx: 0, my: 0 }); } continue; } L.push({ k: 'kaya', r: R, x, y, dz: r.ara(-7, 7), mx: 0, my: 0 }); } return L; },
  /** Güneş püskürmesi: önce ince kızıl çizgi, yaklaşınca plazma sütunu. */
  gunes(r, P) { const L = []; let a = r.bir() * Math.PI; for (let i = 0; i < 3 + (P.g > .6 ? 1 : 0); i++) { const n = [-Math.sin(a), Math.cos(a)], o = i ? r.ara(-6, 6) : 0; L.push({ k: 'plazma', r: 5.5, L: 110, x: P.x + n[0] * o, y: P.y + n[1] * o, dz: i * H * 4.2, mx: 0, my: 0, a, w: 0 }); a += r.ara(.7, 1.6); } return L; },
  /** Çekim kuyusu: yana doğru çeker; karşı dümen tut. */
  kuyu(r, P) { const a = r.bir() * TAU, L = [{ k: 'kuyu', r: 7, x: C(P.x + Math.cos(a) * 13, -34, 34), y: C(P.y + Math.sin(a) * 10, -19, 19), dz: H * 3, mx: 0, my: 0, c: 8 + 3.5 * P.g }]; for (let i = 0; i < 5; i++) { const b = a + Math.PI + r.ara(-1.2, 1.2), u = r.ara(40, 52); L.push({ k: 'kaya', r: r.ara(3, 6), x: L[0].x + Math.cos(b) * u, y: L[0].y + Math.sin(b) * u * .7, dz: H * r.ara(1, 5), mx: 0, my: 0 }); } return L; },
  /** Buz sisi: görüş düşer, buz blokları geç belirir. */
  sis(r, P) { const L = [], S = serit(r, P.x, P.y), n = Math.round(8 + 4 * P.g); for (let i = 0; i < n; i++) { const dz = H * (1 + i / n * 11), h = i % 2 === 0; L.push(it({ k: 'buz', r: r.ara(4, 7.5), x: P.x + (h ? r.ara(-4, 4) : r.ara(-38, 38)), y: P.y + (h ? r.ara(-3, 3) : r.ara(-22, 22)), dz, mx: r.ara(-.02, .02), my: 0 }, S, dz, 5)); } return L; },
  /** Uçan kargo: yandan geçen konteynerler; önüne değil arkasına geç. */
  kargo(r, P) { const L = [], n = 6 + Math.round(3 * P.g), s = r.bir() < .5 ? -1 : 1; for (let i = 0; i < n; i++) L.push({ k: 'kargo', r: 4.6, x: P.x + (i % 2 ? r.ara(-30, 30) : r.ara(-5, 5)), y: P.y + (i % 2 ? r.ara(-20, 20) : r.ara(-4, 4)), dz: i * H * 1.9, mx: s * r.ara(.24, .38) * (i % 3 === 2 ? -1 : 1), my: r.ara(-.05, .05) }); return L; },
};
/** Desen kaydını parçalara açar. */
export function ac(p) { const r = new Rasgele(p.t), L = DESENLER[p.tur](r, p); L.forEach((e, i) => { e.i = i; e.z = p.z + e.dz; e.no = p.id + '.' + i; e.ton = r.bir(); }); let s = 0; for (const e of L) s = Math.max(s, e.z); L.son = s; L.p = p; return L; }
/** Parçanın d metre öndeyken yeri. */
export const yeri = (e, d, c = [0, 0]) => { c[0] = e.x + e.mx * d; c[1] = e.y + e.my * d; return c; };
const Y = [0, 0];
/** Gemiden (x,y) parçaya boşluk (yüzeyden yüzeye, metre); d önümüzde kaç metre. */
export function bosluk(e, x, y, d, R) {
  if (e.k === 'delik') return 999; yeri(e, d, Y); let ax = x - Y[0], ay = y - Y[1]; if (e.L) { const a = e.a + (e.w ?? 0) * d, ca = Math.cos(a), sa = Math.sin(a), u = C(ax * ca + ay * sa, -e.L, e.L); ax -= ca * u; ay -= sa * u; } return Math.hypot(ax, ay) - e.r - R;
}
/** Çekim kuyusunun ivmesi. */
export function cekim(L, z, x, y, c) { c[0] = c[1] = 0; for (const e of L) if (e.k === 'kuyu') { const d = e.z - z; if (Math.abs(d) > 330) continue; yeri(e, d, Y); const ax = Y[0] - x, ay = Y[1] - y, u = Math.hypot(ax, ay), k = e.c * (1 - (d / 330) ** 2) * Math.min(1, u / 6) * Math.min(1, 34 / (u + 8)); c[0] += ax / (u || 1) * k; c[1] += ay / (u || 1) * k; } return c; }
