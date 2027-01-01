// Küçük vektör yardımcıları ([x,y,z] dizileri).
export const art = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const cik = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const ic = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const boy = a => Math.hypot(a[0], a[1], a[2]);
export const uz = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const car = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const bir = a => { const m = boy(a) || 1; return [a[0] / m, a[1] / m, a[2] / m]; };
export const cap = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const ekle = (a, b, k = 1) => { a[0] += b[0] * k; a[1] += b[1] * k; a[2] += b[2] * k; return a; };
export const kis = (x, a, b) => (x < a ? a : x > b ? b : x);
export const yuvar = (a, n = 1000) => a.map(x => Math.round(x * n) / n);
export const bakisV = o => { const c = Math.cos(o.pitch); return [-Math.sin(o.yaw) * c, Math.sin(o.pitch), -Math.cos(o.yaw) * c]; };
/** Gövde merkezi (kalça) ve göz. */
export const orta = o => [o.p[0], o.p[1] + .8, o.p[2]];
export const gozu = o => o.bak && o.goz ? o.goz : [o.p[0], o.p[1] + 1.15, o.p[2]];
/** Eksen-açı → 3x3 (satır satır). */
export function donme(e, a) { const c = Math.cos(a), s = Math.sin(a), t = 1 - c, [x, y, z] = e; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; }
export const dv = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
export const dvT = (M, v) => [M[0] * v[0] + M[3] * v[1] + M[6] * v[2], M[1] * v[0] + M[4] * v[1] + M[7] * v[2], M[2] * v[0] + M[5] * v[1] + M[8] * v[2]];
