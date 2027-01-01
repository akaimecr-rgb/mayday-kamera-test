// Eşya fiziği (Rapier). Çekirdekteki eşya konumlarını o yazar; çarpmaları çekirdeğe bildirir.
import RAPIER from 'rapier';
const BOY = { anahtar: [.05, .03, .16, 2], bant: [.07, .035, .07, .4], sigorta: [.05, .05, .11, .3], terlik: [.06, .05, .14, .3], saman: [.3, .2, .2, 6], kutu: [.24, .2, .24, 9], sondurucu: [.1, .25, .1, 7], tornavida: [.025, .025, .13, .3], fener: [.045, .045, .12, .6], kablo_makara: [.17, .13, .17, 6], tabak: [.12, .015, .12, .3], elma: [.05, .05, .05, .2], kova: [.15, .16, .15, 1.2], kupa: [.055, .06, .055, .35] };
export class Fizik {
  static async yukle() { await RAPIER.init(); }
  constructor(O, boylar = {}) {
    this.O = O; this.boy = { ...BOY, ...boylar }; const w = this.w = new RAPIER.World({ x: 0, y: -9.8, z: 0 }); this.c = new Map(); w.integrationParameters.numSolverIterations = 6; const sab = w.createRigidBody(RAPIER.RigidBodyDesc.fixed()), K = (c, h, f = .75) => w.createCollider(RAPIER.ColliderDesc.cuboid(...h).setTranslation(...c).setFriction(f).setRestitution(.18), sab);
    const [x0, x1, z0, z1] = O.h.sinir, T = O.h.v.tavan, m = (z0 + z1) / 2, d = (z1 - z0) / 2; K([0, -.5, m], [6, .5, d + 1]); K([0, T + .5, m], [6, .5, d + 1]); K([x0 - .5, T / 2, m], [.5, T, d + 1]); K([x1 + .5, T / 2, m], [.5, T, d + 1]); K([0, T / 2, z0 - .5], [6, T, .5]); K([0, T / 2, z1 + .5], [6, T, .5]);
    for (const k of O.h.kutular) if (k !== O.h.ahirKapi) K(k.c, k.h); this.kapi = K(O.h.ahirKapi.c, O.h.ahirKapi.h);
    const kin = (h, r) => { const b = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()); w.createCollider(RAPIER.ColliderDesc.capsule(h, r).setFriction(.3), b); return b; }; this.oy = O.s.oy.map(() => kin(.32, .32)); this.inek = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()); w.createCollider(RAPIER.ColliderDesc.cuboid(.34, .5, .85).setTranslation(0, .9, 0), this.inek); this.yol = O.s.yolcu.map(() => kin(.55, .26));
    O.fizik = this; this.uc = null; this.r = 11;
  }
  rnd(a, b) { this.r = (this.r * 48271) % 2147483647; return a + this.r / 2147483647 * (b - a); }
  govde(e) { let k = this.c.get(e.id); if (k) return k; const [x, y, z, m] = this.boy[e.tur] ?? [.1, .1, .1, 1], D = RAPIER.RigidBodyDesc.dynamic().setTranslation(...e.p).setLinearDamping(.05).setAngularDamping(.25).setCcdEnabled(m < 3); const b = this.w.createRigidBody(D), yuv = /bant|kova|kupa|makara|sondurucu|tabak/.test(e.tur); const c = this.w.createCollider((yuv ? RAPIER.ColliderDesc.cylinder(y, x) : e.tur === 'elma' ? RAPIER.ColliderDesc.ball(x) : RAPIER.ColliderDesc.cuboid(x, y, z)).setMass(m).setFriction(.8).setRestitution(.22), b); if (e.q) b.setRotation(e.q, true); k = { b, c, v: [0, 0, 0], m }; this.c.set(e.id, k); return k; }
  boyY(e) { return (this.boy[e.tur] ?? [.1, .1])[1]; }
  sil(id) { const k = this.c.get(id); if (k) { this.w.removeRigidBody(k.b); this.c.delete(id); } }
  adim(dt) {
    const O = this.O, s = O.s, w = this.w, uc = s.g < .02; w.timestep = dt; w.gravity = { x: 0, y: -9.8 * s.g, z: s.kalkis ? 3.4 * Math.min(1, s.kalkis.t / 4) : 0 };
    this.kapi.setEnabled(O.h.ahirKapi.kapali); s.oy.forEach((o, i) => this.oy[i].setNextKinematicTranslation(o.yer === 'ic' ? { x: o.p[0], y: o.p[1] + .66, z: o.p[2] } : { x: 0, y: -50, z: 0 })); const n = s.inek; this.inek.setNextKinematicTranslation({ x: n.p[0], y: n.p[1], z: n.p[2] }); this.inek.setNextKinematicRotation({ x: 0, y: Math.sin(n.yaw / 2), z: 0, w: Math.cos(n.yaw / 2) }); s.yolcu.forEach((y, i) => this.yol[i].setNextKinematicTranslation(y.hal === 'uyur' || y.yer === 'ist' ? { x: 0, y: -50, z: 0 } : { x: y.p[0], y: y.p[1] + .85, z: y.p[2] }));
    for (const id of [...this.c.keys()]) if (!s.esya.some(e => e.id === id)) this.sil(id); const uyan = uc !== this.uc; this.uc = uc;
    for (const e of s.esya) { const k = this.govde(e), tut = !!(e.el || e.kemer || e.yolcu || e.dis); if (tut !== k.tut) { k.tut = tut; k.b.setEnabled(!tut); if (!tut) { k.b.setTranslation({ x: e.p[0], y: e.p[1], z: e.p[2] }, true); k.b.setLinvel({ x: e.v[0], y: e.v[1], z: e.v[2] }, true); if (e.q) k.b.setRotation(e.q, true); if (e.nazik) { e.nazik = undefined; k.b.setAngvel({ x: 0, y: 0, z: 0 }, true); k.b.setTranslation({ x: e.p[0], y: e.p[1] - .14 + this.boyY(e) + .03, z: e.p[2] }, true); } else k.b.setAngvel({ x: this.rnd(-3, 3), y: this.rnd(-3, 3), z: this.rnd(-3, 3) }, true); k.v = [...e.v]; } } if (uyan && !tut) { k.b.wakeUp(); if (uc) { k.b.applyImpulse({ x: this.rnd(-.25, .25) * k.m, y: this.rnd(.15, .55) * k.m, z: this.rnd(-.25, .25) * k.m }, true); k.b.setAngvel({ x: this.rnd(-1, 1), y: this.rnd(-1, 1), z: this.rnd(-1, 1) }, true); } } }
    w.step();
    for (const e of s.esya) { const k = this.c.get(e.id); if (!k || k.tut) continue; const p = k.b.translation(), q = k.b.rotation(), v = k.b.linvel(); if (!isFinite(p.x) || p.y < -1 || p.y > 4.5 || Math.abs(p.x) > 6) { k.b.setTranslation({ x: 0, y: 1.2, z: T(e.p[2]) }, true); k.b.setLinvel({ x: 0, y: 0, z: 0 }, true); continue; } e.p[0] = p.x; e.p[1] = p.y; e.p[2] = p.z; e.q = { x: q.x, y: q.y, z: q.z, w: q.w }; const d = Math.hypot(v.x - k.v[0], v.y - k.v[1], v.z - k.v[2]); if (d > 2.4 && !k.sus) { O.carpma(e.id, d); k.sus = 12; } k.sus = Math.max(0, (k.sus ?? 0) - 1); k.v = [v.x, v.y, v.z]; if (k.b.isSleeping()) e.atan = null; }
  }
  yok() { this.w.free(); this.O.fizik = null; }
}
const T = z => Math.max(-28, Math.min(44, isFinite(z) ? z : 0));
