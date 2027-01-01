// Az sayıda gerçek ışık: en yakın lambalara yumuşakça taşınır. Gölge tek ışıkta. Sayı sabit kalır (gölgelendirici yeniden derlenmez).
import * as T from 'three';
import { SICAK, ALARM } from './gemi.js';
export class Isik {
  constructor(sahne, kalite) {
    this.g = new T.Group(); sahne.add(this.g); this.yer = new T.Vector3(); this.kat = 1;
    this.hemi = new T.HemisphereLight(0x3f7f92, 0x2c1a10, .62); this.g.add(this.hemi);
    this.sicak = Array.from({ length: kalite.isik }, () => this.yuva(new T.PointLight(SICAK, 0, 9.5, 1.7))); this.kir = Array.from({ length: 2 }, () => this.yuva(new T.PointLight(ALARM, 0, 9, 1.6)));
    const s = new T.SpotLight(SICAK, 0, 9, 1.12, .75, 1.3); s.castShadow = kalite.golge; s.shadow.mapSize.set(kalite.golgeBoy, kalite.golgeBoy); s.shadow.camera.near = .2; s.shadow.camera.far = 8; s.shadow.bias = -.0006; s.shadow.normalBias = .03; s.shadow.radius = 5; this.spot = this.yuva(s); this.g.add(s.target);
    this.arka = new T.PointLight(0x4fb4c8, 0, 6, 1.6); this.g.add(this.arka); this.fener = new T.SpotLight(0xffe9c4, 0, 14, .5, .6, 1.2); this.g.add(this.fener, this.fener.target);
  }
  yuva(l) { l.position.set(0, 3, 0); this.g.add(l); return { l, h: null, k: 0 }; }
  ata(Y, L, dt, guc) {
    const bos = new Set(L); for (const y of Y) { if (y.h && bos.has(y.h)) bos.delete(y.h); else y.sonra = true; } const B = [...bos];
    for (const y of Y) { const kal = y.h && L.includes(y.h); y.k = T.MathUtils.damp(y.k, kal ? 1 : 0, kal ? 5 : 11, dt); if (!kal && y.k < .04) { y.h = B.shift() ?? null; if (y.h) { y.l.position.copy(y.h.p); if (y.h.tavan) y.l.position.y -= .28; else y.l.position.x -= Math.sign(y.h.p.x) * .55; } } y.l.intensity = y.h ? y.k * guc(y.h) * this.kat * (y.l.isPointLight ? T.MathUtils.clamp((y.l.position.distanceTo(this.kamP) - .4) / 2.4, .12, 1) : 1) : 0; }
  }
  guncelle(gemi, odak, kam, dt) {
    this.kamP = kam; // kameranın dibindeki lamba duvarı patlatmasın
    const u = l => { const dx = l.p.x - odak.x, dz = l.p.z - odak.z; return Math.abs(dz) * 1 + Math.abs(dx) * .35 + (l.tavan ? 0 : 1.2) + (l.p.z > kam.z === odak.z > kam.z ? 0 : .8); };
    const L = [...gemi.lamba].sort((a, b) => u(a) - u(b)), tav = L.find(l => l.tavan), ic = L.filter(l => l !== tav).slice(0, this.sicak.length); this.ata(this.sicak, ic, dt, l => (l.tavan ? 13 : 7.5) * l.oda.guc);
    const A = gemi.alarm.filter(l => l.oda.alarm > .05).sort((a, b) => u(a) - u(b)).slice(0, 2); this.ata(this.kir, A, dt, l => 26 * l.oda.vur);
    if (tav) { this.ata([this.spot], [tav], dt, l => 32 * l.oda.guc); const s = this.spot; if (s.h) { s.l.position.set(s.h.p.x, s.h.p.y - .12, s.h.p.z); s.l.target.position.set(s.h.p.x * .6 + odak.x * .4, 0, s.h.p.z * .55 + odak.z * .45); } }
    let g = 0; for (const o of Object.values(gemi.oda)) if (odak.z >= o.a && odak.z < o.b) g = o.guc; this.g_ = T.MathUtils.damp(this.g_ ?? g, g, 4, dt || 1); /* güç varken oda rahat görülür; kesilince karanlık ama yol seçilir */ this.hemi.intensity = (1.1 + 2.6 * this.g_) * (this.hemiK ?? 1); const d = this.yer.copy(odak).sub(kam).setY(0).normalize(); this.arka.position.set(T.MathUtils.clamp(odak.x + d.x * 1.7, -4.4, 4.4), 2.3, odak.z + d.z * 1.7); this.arka.intensity = 7 + 3 * this.g_;
  }
}
