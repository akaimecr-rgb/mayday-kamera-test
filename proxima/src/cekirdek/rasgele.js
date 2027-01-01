// Tohumlu rastgele sayı (belirlenimci). Durum tek sayıdır, kayda girer.
export class Rasgele {
  constructor(tohum = 1) { this.s = tohum >>> 0 || 1; }
  bir() { let t = (this.s = (this.s + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  ara(a, b) { return a + this.bir() * (b - a); }
  sec(d) { return d[Math.floor(this.bir() * d.length)]; }
  sans(p) { return this.bir() < p; }
}
