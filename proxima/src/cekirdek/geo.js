// Saf geometri: kutular, çarpışma, ışın, yol bulma. DOM/Three/Rapier yok.
export const kis = (x, a, b) => (x < a ? a : x > b ? b : x);
export const uz2 = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const uz3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const aciFark = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
export const aciYakla = (a, b, k) => a + aciFark(a, b) * k;

/** Yarıçaplı bir küreyi/silindiri kutulardan dışarı iter. duz=true: yalnız yatay (yürürken). */
export function it(p, r, kutular, duz, y0, y1) {
  let carp = false; const oy = (y0 + y1) / 2 - p[1];
  for (let tur = 0; tur < 2; tur++) for (let n = 0; n < kutular.length; n++) {
    const k = kutular[n], c = k.c, h = k.h, dz = p[2] - c[2], az = Math.abs(dz) - h[2]; if (az >= r) continue;
    const dx = p[0] - c[0], ax = Math.abs(dx) - h[0]; if (ax >= r || k.kapali === false) continue;
    if (duz) {
      if (y1 < c[1] - h[1] || y0 > c[1] + h[1]) continue;
      if (ax <= 0 && az <= 0) { if (ax > az) p[0] = c[0] + (dx < 0 ? -1 : 1) * (h[0] + r); else p[2] = c[2] + (dz < 0 ? -1 : 1) * (h[2] + r); carp = true; continue; }
      const ex = Math.max(ax, 0), ez = Math.max(az, 0), m = Math.hypot(ex, ez); if (m >= r) continue;
      p[0] += Math.sign(dx) * ex / m * (r - m); p[2] += Math.sign(dz) * ez / m * (r - m); carp = true;
    } else {
      const dy = p[1] + oy - c[1], ay = Math.abs(dy) - h[1]; if (ay >= r) continue;
      const ex = Math.max(ax, 0), ey = Math.max(ay, 0), ez = Math.max(az, 0), m = Math.hypot(ex, ey, ez); if (m >= r) continue; carp = true;
      if (m === 0) { if (ax >= ay && ax >= az) p[0] += (dx < 0 ? -1 : 1) * (r - ax); else if (ay >= az) p[1] += (dy < 0 ? -1 : 1) * (r - ay); else p[2] += (dz < 0 ? -1 : 1) * (r - az); }
      else { const q = (r - m) / m; p[0] += Math.sign(dx) * ex * q; p[1] += Math.sign(dy) * ey * q; p[2] += Math.sign(dz) * ez * q; }
    }
  }
  return carp;
}

/** Işın-kutu: en yakın uzaklık ya da Infinity. */
export function isin(o, d, kutular, enCok = 1e9, pay = 0) {
  let en = enCok;
  for (const k of kutular) {
    if (k.kapali === false) continue;
    let t0 = 0, t1 = en;
    for (let i = 0; i < 3 && t0 <= t1; i++) {
      const a = k.c[i] - k.h[i] - pay, b = k.c[i] + k.h[i] + pay;
      if (Math.abs(d[i]) < 1e-9) { if (o[i] < a || o[i] > b) t1 = -1; continue; }
      let x = (a - o[i]) / d[i], y = (b - o[i]) / d[i]; if (x > y) [x, y] = [y, x];
      if (x > t0) t0 = x; if (y < t1) t1 = y;
    }
    if (t0 <= t1 && t0 < en && t0 > 0) en = t0;
  }
  return en;
}

const ADIM = 0.25;
/** Yatay ızgarada A*. Kutular yarıçapla şişirilir; sonuç köşe listesi. */
export class Izgara {
  constructor(sinir, kutular, r) {
    this.x0 = sinir[0]; this.z0 = sinir[2]; this.nx = Math.ceil((sinir[1] - sinir[0]) / ADIM) + 1; this.nz = Math.ceil((sinir[3] - sinir[2]) / ADIM) + 1;
    this.dolu = new Uint8Array(this.nx * this.nz); this.r = r;
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const x = this.x0 + i * ADIM, z = this.z0 + j * ADIM;
      if (x < sinir[0] + r - .01 || x > sinir[1] - r + .01 || z < sinir[2] + r - .01 || z > sinir[3] - r + .01) this.dolu[j * this.nx + i] = 1;
    }
    for (const k of kutular) this.isle(k, 1);
  }
  isle(k, v) {
    if (k.c[1] - k.h[1] > 1.2 || k.c[1] + k.h[1] < .12) return;
    const r = this.r - .02, a = i => Math.max(0, Math.ceil(i)), b = (i, n) => Math.min(n - 1, Math.floor(i));
    for (let j = a((k.c[2] - k.h[2] - r - this.z0) / ADIM); j <= b((k.c[2] + k.h[2] + r - this.z0) / ADIM, this.nz); j++)
      for (let i = a((k.c[0] - k.h[0] - r - this.x0) / ADIM); i <= b((k.c[0] + k.h[0] + r - this.x0) / ADIM, this.nx); i++) {
        const x = this.x0 + i * ADIM, z = this.z0 + j * ADIM, ex = Math.max(0, Math.abs(x - k.c[0]) - k.h[0]), ez = Math.max(0, Math.abs(z - k.c[2]) - k.h[2]);
        if (Math.hypot(ex, ez) < r) this.dolu[j * this.nx + i] = v;
      }
  }
  hucre(p) { return [kis(Math.round((p[0] - this.x0) / ADIM), 0, this.nx - 1), kis(Math.round((p[2] - this.z0) / ADIM), 0, this.nz - 1)]; }
  bosYakin(i, j) {
    if (!this.dolu[j * this.nx + i]) return [i, j];
    let en = null, eu = 1e9;
    for (let r = 1; r < 14 && !en; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const x = i + a, y = j + b;
      if (x < 0 || y < 0 || x >= this.nx || y >= this.nz || this.dolu[y * this.nx + x]) continue; const u = a * a + b * b; if (u < eu) { eu = u; en = [x, y]; }
    }
    return en ?? [i, j];
  }
  gorur(a, b) { // iki hücre arası düz çizgi boş mu
    const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * 2;
    for (let t = 0; t <= n; t++) { const i = Math.round(a[0] + (b[0] - a[0]) * t / n), j = Math.round(a[1] + (b[1] - a[1]) * t / n); if (this.dolu[j * this.nx + i]) return false; }
    return true;
  }
  yol(p, h) {
    const n = this.nx, A = this.bosYakin(...this.hucre(p)), B = this.bosYakin(...this.hucre(h)), s = A[1] * n + A[0]; let g = B[1] * n + B[0];
    if (s === g) return [[h[0], 0, h[2]]];
    const G = new Float32Array(this.dolu.length).fill(1e9), ON = new Int32Array(this.dolu.length).fill(-1), kap = [[0, s]], son = new Uint8Array(this.dolu.length); G[s] = 0;
    const koy = (f, k) => { let i = kap.length; kap.push([f, k]); while (i) { const u = (i - 1) >> 1; if (kap[u][0] <= f) break; kap[i] = kap[u]; i = u; } kap[i] = [f, k]; };
    const al = () => { const c = kap[0], e = kap.pop(); if (kap.length) { let i = 0; for (;;) { let q = 2 * i + 1; if (q >= kap.length) break; if (q + 1 < kap.length && kap[q + 1][0] < kap[q][0]) q++; if (kap[q][0] >= e[0]) break; kap[i] = kap[q]; i = q; } kap[i] = e; } return c; };
    const uzk = k => { const dx = Math.abs(k % n - B[0]), dz = Math.abs((k / n | 0) - B[1]); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
    let enU = 1e9, enK = s; // hedef kapalı bir cepteyse ulaşılabilen en yakın yere git
    while (kap.length) {
      const [, k] = al(); if (son[k]) continue; son[k] = 1; const hu = uzk(k); if (hu < enU) { enU = hu; enK = k; } if (k === g) break; const i = k % n, j = k / n | 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        if (!a && !b) continue; const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= n || y >= this.nz) continue; const q = y * n + x;
        if (this.dolu[q] || son[q] || (a && b && (this.dolu[j * n + x] || this.dolu[y * n + i]))) continue;
        const c = G[k] + (a && b ? 1.414 : 1); if (c < G[q]) { G[q] = c; ON[q] = k; koy(c + uzk(q), q); }
      }
    }
    if (ON[g] < 0) g = enK;
    const h2 = []; for (let k = g; k >= 0; k = ON[k]) h2.push([k % n, k / n | 0]); h2.reverse();
    if (h2.length < 2) return [];
    const kose = []; let i = 0; while (i < h2.length - 1) { let q = h2.length - 1; while (q > i + 1 && !this.gorur(h2[i], h2[q])) q--; kose.push(h2[q]); i = q; }
    return kose.map(([a, b]) => [this.x0 + a * ADIM, 0, this.z0 + b * ADIM]);
  }
}
