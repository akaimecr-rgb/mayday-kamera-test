// İp: uçlardaki kuvvet (bağ çözücü) + parçacık zinciri (sarkma, sarma, dolanma). Ağa yalnız iki uç ve boy gider; zinciri herkes kendi çizer.
import { art, boy, cik, ic, uz } from './vek.js';
import { enYakin } from './cisim.js';

export const IP_N = 15;
/** Yeni zincir: iki uç arasında düz. */
export const zincirKur = (a, b, n = IP_N) => { const p = []; for (let i = 0; i < n; i++) { const t = i / (n - 1); p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } return { p, o: p.map(x => [...x]), tem: new Array(n).fill(false) }; };
/** Zinciri bir adım yürütür (verlet). Z.tem: yüzeye değen halkalar = ipin sardığı köşeler. ivme: (p) => [x,y,z] | null */
export function zincirAdim(O, Z, A, B, L, dt, ivme) {
  const P = Z.p, E = Z.o, n = P.length, d = uz(A, B); let bozuk = false; for (const q of P) if (!(Math.abs(q[0]) + Math.abs(q[1]) + Math.abs(q[2]) < 1e4)) bozuk = true;
  if (bozuk || uz(P[0], A) > 6 || uz(P[n - 1], B) > 6) { const y = zincirKur(A, B, n); Z.p = y.p; Z.o = y.o; Z.tem.fill(false); return Z; }
  const s = Math.max(L, .2) / (n - 1), k = Math.exp(-dt * .55); P[0] = [...A]; P[n - 1] = [...B]; E[0] = [...A]; E[n - 1] = [...B];
  for (let i = 1; i < n - 1; i++) { const q = P[i], o = E[i], g = ivme?.(q); for (let j = 0; j < 3; j++) { let v = (q[j] - o[j]) * k; v = Math.max(-.35, Math.min(.35, v)); o[j] = q[j]; q[j] += v + (g ? g[j] * dt * dt : 0); } }
  const gerek = d > L * .985, tur = gerek ? 18 : 10;
  for (let t = 0; t < tur; t++) {
    const ters = t & 1; for (let m = 0; m < n - 1; m++) { const i = ters ? n - 2 - m : m, a = P[i], b = P[i + 1], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = Math.hypot(x, y, z); if (u <= s || u < 1e-9) continue; const f = (u - s) / u, wa = i === 0 ? 0 : i + 1 === n - 1 ? 1 : .5, wb = i + 1 === n - 1 ? 0 : i === 0 ? 1 : .5; a[0] += x * f * wa; a[1] += y * f * wa; a[2] += z * f * wa; b[0] -= x * f * wb; b[1] -= y * f * wb; b[2] -= z * f * wb; }
    if (t === 4 || t === tur - 1) for (let i = 1; i < n - 1; i++) { const e = enYakin(O, P[i], .09); if (t === 4) Z.tem[i] = false; if (e) { const w = .09 - e.u; P[i][0] += e.n[0] * w; P[i][1] += e.n[1] * w; P[i][2] += e.n[2] * w; Z.tem[i] = true; E[i] = art(P[i], cik(E[i], P[i]), .4); } }
  } return Z;
}
/** İpin gerçek yolu: uçlar + değdiği köşeler. Dönen: [boy, A'dan çıkan yön, B'den çıkan yön]. */
export function ipYolu(Z, A, B) {
  const d0 = cik(B, A), u0 = boy(d0) || 1e-6; let L = 0, son = A, ilk = null; if (Z) for (let i = 2; i < Z.p.length - 2; i++) if (Z.tem[i]) { const q = Z.p[i], u = uz(son, q); if (u < .25) continue; L += u; ilk ??= q; son = q; }
  if (!ilk) return [u0, d0.map(x => x / u0), d0.map(x => -x / u0)]; const ua = uz(A, ilk) || 1, ub = uz(son, B) || 1; L += ub; if (L > u0 * 3 + 6) return [u0, d0.map(x => x / u0), d0.map(x => -x / u0)]; return [L, cik(ilk, A).map(x => x / ua), cik(son, B).map(x => x / ub)];
}
/**
 * Bağlar: {A, B: {v, w (1/kütle)}, ua, ub (öteki uca doğru yön), C (fazla uzunluk), F (en çok kuvvet), it (çekme hızı)}.
 * Hız düzeyinde, kuvveti sınırlı ardışık çözüm; dönen k.T = gerilim (N), k.doy = sınıra dayandı.
 */
export function bagCoz(K, dt, tur = 10) {
  for (const k of K) { k.l = 0; k.m = 1 / Math.max(1e-6, k.A.w + k.B.w); k.b = Math.min(2.5, k.C * .18 / dt) + (k.it ?? 0); k.en = k.F * dt; }
  for (let t = 0; t < tur; t++) for (const k of K) { if (k.C < -.02 && !k.it) continue; const ayr = -(ic(k.A.v, k.ua) + ic(k.B.v, k.ub)), l0 = k.l; k.l = Math.max(0, Math.min(k.en, l0 + (ayr + k.b) * k.m)); const d = k.l - l0; if (!d) continue; for (let i = 0; i < 3; i++) { k.A.v[i] += k.ua[i] * d * k.A.w; k.B.v[i] += k.ub[i] * d * k.B.w; } }
  for (const k of K) { k.T = k.l / dt; k.doy = k.l >= k.en * .98; }
}
